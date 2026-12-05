import { validatePattern } from '../patterns';
import { GENRES, genreById } from '../presets/genres';
import type { SongAction } from '../reducer';
import type { SongState } from '../song';

/** Komutların ürettiği eylemler (uygulamanın AppAction'ının alt kümesi) */
export type CommandAction =
  | { kind: 'song'; action: SongAction; when: 'quantized' | 'now' }
  | { kind: 'transport'; op: 'play' | 'stop' }
  /** Tempoyu `bars` ölçüde hedefe (ya da mevcut tempodan delta kadar) kaydır */
  | { kind: 'tempoGlide'; target?: number; delta?: number; bars: number };

export interface ParseResult {
  actions: CommandAction[];
  /** Anlaşılamayan cümle parçaları (orijinal yazımıyla) */
  unknown: string[];
}

// Temel ilke: emin olunamayan her şey "anlaşılmadı" olur; yanlış bir değişiklik yapmaktansa hiç yapmamak.

// Kısa takma adlar (< 4 harf) sadece tam eşleşir; uzunlar Türkçe eklerle de eşleşir ("davulları", "gürültüyü").
const CHANNEL_ALIASES: Array<[string, string[]]> = [
  ['arp', ['arp', 'arpej', 'acid']],
  ['pad', ['pad']],
  ['kick', ['kick', 'tekme']],
  ['clap', ['clap', 'alkış']],
  ['hats', ['hats', 'hat', 'hihat', 'hi-hat']],
  ['noise', ['noise', 'gürültü']],
];
const DRUMS = ['kick', 'clap', 'hats'];

const SOUND_ALIASES: Record<string, string> = {
  kare: 'square', square: 'square',
  testere: 'sawtooth', saw: 'sawtooth', sawtooth: 'sawtooth',
  üçgen: 'triangle', triangle: 'triangle',
  sinüs: 'sine', sine: 'sine',
  supersaw: 'supersaw',
  '909': 'RolandTR909', '808': 'RolandTR808', '707': 'RolandTR707',
  linn: 'LinnDrum', linndrum: 'LinnDrum', mpc: 'AkaiMPC60', mpc60: 'AkaiMPC60',
  dmx: 'OberheimDMX', drumulator: 'EmuDrumulator',
  beyaz: 'white', pembe: 'pink', kahverengi: 'brown',
};

const SCENE_ALIASES: Record<string, string> = {
  intro: 'intro', giriş: 'intro',
  breakdown: 'breakdown',
  buildup: 'buildup', 'build-up': 'buildup', build: 'buildup',
  drop: 'drop',
  outro: 'outro', çıkış: 'outro',
};

const PARAM_ALIASES: Array<[string, string[]]> = [
  ['filter', ['filtre', 'filter']],
  ['delay', ['delay', 'eko', 'ekosu', 'ekoyu', 'yankı']],
  ['fm', ['fm']],
  ['detune', ['detune']],
  ['gain', ['ses', 'sesi', 'sesini', 'sesin', 'sesine', 'volume', 'seviye']],
  ['duck', ['duck', 'sidechain']],
  ['attack', ['atak', 'attack']],
];

const NOTE_NAMES = ['do', 'do#', 're', 're#', 'mi', 'fa', 'fa#', 'sol', 'sol#', 'la', 'la#', 'si'];
const TON_WORDS = ['ton', 'tonu', 'tonunu', 'tonda', 'tona'];
const MODE_WORDS = ['minör', 'minor', 'majör', 'major'];

/** Tür adı → tür kimliği; boşluklu adlar tek sözcüğe birleştirilir ("deep house" → "deephouse") */
const joinWords = (alias: string) => alias.toLocaleLowerCase('tr').replace(/\s+/g, '');
const GENRE_WORDS: Array<[string, string]> = GENRES.flatMap((g) => g.aliases.map((a): [string, string] => [joinWords(a), g.id]))
  // En uzun ad önce: "oryantalhouse" "oryantal"dan önce denenir
  .sort((a, b) => b[0].length - a[0].length);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/** Çok sözcüklü tür adlarını birleştiren düzenli ifadeler */
const GENRE_PHRASES: Array<[RegExp, string]> = GENRES.flatMap((g) => g.aliases)
  .filter((a) => /\s/.test(a))
  .map((a): [RegExp, string] => [
    new RegExp(`(?<![\\p{L}\\d])${a.toLocaleLowerCase('tr').split(/\s+/).map(escapeRe).join('\\s+')}`, 'gu'),
    joinWords(a),
  ]);

function findGenre(tokens: string[]): string | undefined {
  for (const [word, id] of GENRE_WORDS) if (tokens.some((t) => matches(t, word))) return id;
  return undefined;
}

const PLAY_WORDS = ['başlat', 'oynat', 'çal', 'play', 'start'];
const STOP_WORDS = ['durdur', 'dur', 'stop'];
/** Belirsizlik yaratan sözcükler: istisna, kısıtlama ve "hepsi" gibi niceleyiciler */
const AMBIGUOUS_WORDS = ['hariç', 'haricinde', 'dışında', 'sadece', 'yalnızca', 'her', 'hepsi', 'hepsini', 'herşeyi', 'tümünü', 'bütün'];
const OFF_STEMS = ['kapat', 'kapa', 'sustur', 'sessiz'];
const RAISE_WORDS = ['arttır', 'artır', 'yükselt', 'fazlalaştır'];
const LOWER_WORDS = ['azalt', 'düşür'];
const GENTLE_WORDS = ['biraz', 'az', 'hafif'];
const FULL_WORDS = ['tamamen', 'tam', 'sonuna', 'sıfırla'];
const STEP = 0.2;

/** Desen alanı adları: "arp akor <5 _ _ 3>*2", "kick ritim bd*4" */
const FIELD_WORDS: Array<[string, string[]]> = [
  ['chords', ['akor', 'akorlar', 'akoru', 'akorları', 'ilerleyiş', 'ilerleyişi', 'ilerleyişini']],
  ['notes', ['nota', 'notalar', 'notaları', 'notayı', 'melodi', 'melodiyi']],
  ['rhythm', ['ritim', 'ritmi', 'ritmini']],
];

/** Desen komutu: kanal + alan adı + desen (alan adından sonraki ham metin, tırnaklar soyulur) */
/** Desen gibi görünüyor mu: rakam ya da mini-notation işaretleri içeriyor (düz "kapat" gibi sözcükler desen değil) */
const looksLikePattern = (v: string) => /[0-9~<>[\]*!_.:@(),|?-]/.test(v);

function parsePatternCommand(raw: string, song: SongState): CommandAction[] | null | undefined {
  const words = raw.trim().split(/\s+/);
  const idx = words.findIndex((w) => FIELD_WORDS.some(([, f]) => f.includes(w.toLocaleLowerCase('tr'))));
  if (idx < 1) return undefined; // desen komutu değil
  const field = FIELD_WORDS.find(([, f]) => f.includes(words[idx].toLocaleLowerCase('tr')))![0];
  let value = words.slice(idx + 1).join(' ').trim();
  const quoted = value.length >= 2 && value.startsWith('"') && value.endsWith('"');
  if (quoted) value = value.slice(1, -1);
  // "bas akor kapat", "kick ritmini kapat": desen değil, normal komut
  if (!quoted && !looksLikePattern(value)) return undefined;
  const { ids } = channelsIn(tokenize(words.slice(0, idx).join(' ')), aliasTable(song));
  if (ids.length !== 1) return undefined;
  const channel = song.channels.find((c) => c.id === ids[0]);
  if (!channel || !(field in channel.patterns) || validatePattern(value) !== null) return null;
  return [q({ type: 'setPattern', channelId: ids[0], name: field, value })];
}

const round2 = (v: number) => Math.round(v * 100) / 100;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function tokenize(segment: string): string[] {
  let text = segment.toLocaleLowerCase('tr').replace(/[’'`´]/g, ' ');
  for (const [re, joined] of GENRE_PHRASES) text = text.replace(re, joined);
  return text.split(/\s+/).filter(Boolean);
}

const matches = (token: string, alias: string) => token === alias || (alias.length >= 4 && token.startsWith(alias));
const hasWord = (tokens: string[], words: string[]) => tokens.some((t) => words.includes(t));

type Verb = 'on' | 'off' | 'neg';
/** Aç/kapat fiilleri; "kapatma", "açma" gibi olumsuzlar ayrıca işaretlenir */
function verbOf(token: string): Verb | undefined {
  for (const stem of OFF_STEMS) {
    if (token.startsWith(stem)) return /^m[ae]/.test(token.slice(stem.length)) ? 'neg' : 'off';
  }
  if (token.startsWith('aç')) {
    const rest = token.slice(2);
    if (/^m[ae]/.test(rest)) return 'neg';
    if (rest === '' || /^(ık|ıp|ın|ınız|sana|alım|ılsın)$/.test(rest)) return 'on';
  }
  return undefined;
}

/** Genel yuva adları + seçili türün yuva adları */
function aliasTable(song: SongState): Array<[string, string[]]> {
  return CHANNEL_ALIASES.map(([id, aliases]) => {
    const ch = song.channels.find((c) => c.id === id);
    return [id, [...aliases, ...(ch?.aliases ?? [])]];
  });
}

function channelsIn(tokens: string[], table: Array<[string, string[]]>): { ids: string[]; tokens: number } {
  const ids: string[] = [];
  let count = 0;
  for (const t of tokens) {
    if (matches(t, 'davul')) {
      ids.push(...DRUMS);
      count++;
      continue;
    }
    const hit = table.find(([, aliases]) => aliases.some((a) => matches(t, a)));
    if (hit) {
      ids.push(hit[0]);
      count++;
    }
  }
  return { ids: [...new Set(ids)], tokens: count };
}

const findParam = (tokens: string[]) =>
  PARAM_ALIASES.find(([, aliases]) => tokens.some((t) => !verbOf(t) && aliases.some((a) => matches(t, a))))?.[0];

function findSound(tokens: string[]): string | undefined {
  for (const t of tokens) if (t in SOUND_ALIASES) return SOUND_ALIASES[t];
  return undefined;
}

function findScene(tokens: string[]): string | undefined {
  for (const t of tokens) {
    for (const [alias, id] of Object.entries(SCENE_ALIASES)) if (matches(t, alias)) return id;
  }
  return undefined;
}

function findNumber(tokens: string[]): { value: number; percent: boolean } | undefined {
  for (const t of tokens) {
    const m = /^(%)?(\d+(?:[.,]\d+)?)(%)?$/.exec(t);
    if (m) return { value: Number(m[2].replace(',', '.')), percent: Boolean(m[1] || m[3]) };
  }
  return undefined;
}

type Value = { abs: number } | { delta: number } | 'ambiguous' | undefined;

/**
 * Parametre değeri. Sayı: %N ya da 0..1 ya da 10'dan büyük ise yüzde; 1–10 arası belirsiz.
 * arttır/azalt göreli (sayıyla birlikte o kadar, yoksa 0.2). "kıs" ve "biraz" nazik adımdır.
 */
function findValue(tokens: string[]): Value {
  const n = findNumber(tokens);
  let magnitude: number | undefined;
  if (n) {
    if (n.percent || (n.value > 10 && n.value <= 100)) magnitude = n.value / 100;
    else if (n.value <= 1) magnitude = n.value;
    else return 'ambiguous';
  }
  const raise = hasWord(tokens, RAISE_WORDS);
  const lower = hasWord(tokens, LOWER_WORDS);
  if (raise && lower) return 'ambiguous';
  if (raise) return { delta: magnitude ?? STEP };
  if (lower) return { delta: -(magnitude ?? STEP) };
  if (magnitude !== undefined) return { abs: clamp01(magnitude) };
  const gentle = hasWord(tokens, GENTLE_WORDS);
  const full = hasWord(tokens, FULL_WORDS);
  const verbs = tokens.map(verbOf);
  if (verbs.includes('neg')) return 'ambiguous';
  if (verbs.includes('on')) return gentle ? { delta: STEP } : { abs: 1 };
  if (tokens.includes('kıs') || tokens.includes('kısın')) return full ? { abs: 0 } : { delta: -STEP };
  if (verbs.includes('off')) return gentle ? { delta: -STEP } : { abs: 0 };
  return undefined;
}

/** Ton: nota adı "ton"un hemen ardından ya da "minör"ün hemen önünde olmalı ("tonu yükselt mi" ≠ Mi) */
function findTonic(tokens: string[], root: number): number | undefined {
  for (let i = 0; i < tokens.length; i++) {
    const pc = NOTE_NAMES.indexOf(tokens[i]);
    if (pc < 0) continue;
    const afterTon = i > 0 && TON_WORDS.includes(tokens[i - 1]);
    const beforeMode = i + 1 < tokens.length && MODE_WORDS.includes(tokens[i + 1]);
    if (!afterTon && !beforeMode) continue;
    const d = (((pc - root) % 12) + 12) % 12;
    return d > 6 ? d - 12 : d;
  }
  return undefined;
}

const GLIDE_VERBS = ['çık', 'indir', 'kaydır', 'yükselt', 'düşür', 'yavaş', 'artır', 'arttır', 'azalt'];
const DEFAULT_GLIDE_BARS = 8;

/**
 * "tempo 145'e 8 ölçüde çık", "tempoyu 16 ölçüde 128'e indir", "tempo +4 8 ölçüde".
 * Kaydırma değilse undefined; kaydırma ama anlamsız değerlerse null.
 */
function parseTempoGlide(tokens: string[]): CommandAction[] | null | undefined {
  const barsIdx = tokens.findIndex((t) => t.startsWith('ölçü'));
  const verb = tokens.some((t) => GLIDE_VERBS.some((v) => t.startsWith(v)));
  if (barsIdx < 0 && !verb) return undefined;
  let bars = DEFAULT_GLIDE_BARS;
  let barsTokenIdx = -1;
  if (barsIdx > 0 && /^\d+$/.test(tokens[barsIdx - 1])) {
    bars = Number(tokens[barsIdx - 1]);
    barsTokenIdx = barsIdx - 1;
  }
  const other = tokens.map((t, i) => ({ t, i })).find(({ t, i }) => i !== barsTokenIdx && /^[+-]?\d+$/.test(t));
  if (!other || bars < 1 || bars > 64) return null;
  const n = Number(other.t);
  if (/^[+-]/.test(other.t)) {
    return n === 0 || Math.abs(n) > 60 ? null : [{ kind: 'tempoGlide', delta: n, bars }];
  }
  return n < 60 || n > 200 ? null : [{ kind: 'tempoGlide', target: n, bars }];
}

const q = (action: SongAction): CommandAction => ({ kind: 'song', action, when: 'quantized' });
const now = (action: SongAction): CommandAction => ({ kind: 'song', action, when: 'now' });

function paramActions(song: SongState, ids: string[], param: string, value: Value): CommandAction[] | null {
  if (!value || value === 'ambiguous') return null;
  const channel = (id: string) => song.channels.find((c) => c.id === id)!;
  if (ids.some((id) => !(param in channel(id).params))) return null;
  if ('abs' in value) return [now({ type: 'setParam', channelIds: ids, param, value: round2(value.abs) })];
  return ids.map((id) => now({ type: 'setParam', channelIds: [id], param, value: round2(clamp01(channel(id).params[param] + value.delta)) }));
}

function parseSegment(tokens: string[], song: SongState, carried: string[]): CommandAction[] | null {
  if (tokens.some((t) => AMBIGUOUS_WORDS.includes(t) || t.startsWith('hariç') || t.startsWith('dışında'))) return null;
  const verbs = new Set(tokens.map(verbOf).filter(Boolean));
  if (verbs.has('neg') || (verbs.has('on') && verbs.has('off'))) return null;

  const found = channelsIn(tokens, aliasTable(song));
  // "davul" + başka bir kanal adı aynı parçada: niyet belirsiz
  if (tokens.some((t) => matches(t, 'davul')) && found.tokens > 1) return null;
  const channels = [...new Set([...carried, ...found.ids])];

  // Tempo
  if (tokens.some((t) => matches(t, 'tempo') || t === 'bpm')) {
    if (channels.length) return null;
    const glide = parseTempoGlide(tokens);
    if (glide !== undefined) return glide;
    const n = findNumber(tokens);
    return n ? [now({ type: 'setBpm', bpm: n.value })] : null;
  }

  // Ton
  const tonic = findTonic(tokens, song.root);
  if (tonic !== undefined) return channels.length === 0 ? [q({ type: 'setTranspose', semitones: tonic })] : null;

  if (channels.length === 0) {
    // Master / genel: yalnızca kanal adı geçmiyorsa
    if (tokens.some((t) => matches(t, 'master') || matches(t, 'genel'))) {
      const param = findParam(tokens);
      const value = findValue(tokens);
      if ((param !== 'filter' && param !== 'gain') || !value || value === 'ambiguous') return null;
      const next = 'abs' in value ? value.abs : song.master[param] + value.delta;
      return [now({ type: 'setMaster', key: param, value: round2(clamp01(next)) })];
    }
    const genre = findGenre(tokens);
    if (genre) {
      // "house drop" gibi aynı parçada başka bir istek varsa tahmin etme
      const other = findScene(tokens) || hasWord(tokens, [...PLAY_WORDS, ...STOP_WORDS]) || findParam(tokens) || findSound(tokens) || verbs.size > 0;
      return other ? null : [q({ type: 'setGenre', genreId: genre })];
    }
    const scene = findScene(tokens);
    if (scene) return [q({ type: 'applyScene', sceneId: scene })];
    if (hasWord(tokens, PLAY_WORDS)) return [{ kind: 'transport', op: 'play' }];
    if (hasWord(tokens, STOP_WORDS)) return [{ kind: 'transport', op: 'stop' }];
    return null;
  }

  // Parametre
  const param = findParam(tokens);
  if (param) return paramActions(song, channels, param, findValue(tokens));

  // Ses
  const sound = findSound(tokens);
  if (sound) {
    const channel = (id: string) => song.channels.find((c) => c.id === id)!;
    if (channels.some((id) => !channel(id).soundOptions.some((o) => o.id === sound))) return null;
    return channels.map((id) => q({ type: 'setSound', channelId: id, sound }));
  }

  // Aç / kapat
  if (verbs.has('off')) return channels.map((id) => q({ type: 'setMuted', channelId: id, muted: true }));
  if (verbs.has('on')) return channels.map((id) => q({ type: 'setMuted', channelId: id, muted: false }));
  return null;
}

/** Sadece kanal adlarından oluşan parça ("kick, clap ve hats kapat" içindeki "kick") */
function isChannelList(tokens: string[], table: Array<[string, string[]]>): boolean {
  const { tokens: n } = channelsIn(tokens, table);
  const particles = ['ı', 'i', 'u', 'ü', 'yı', 'yi', 'yu', 'yü', 'de', 'da'];
  return n > 0 && tokens.every((t) => particles.includes(t) || channelsIn([t], table).tokens === 1);
}

/** Türkçe komut metnini eylemlere çevirir; anlaşılmayan parçaları ayrıca döndürür. */
export function parseCommand(text: string, initialSong: SongState): ParseResult {
  // Cümle içinde tür değişirse sonraki parçalar yeni türün adlarıyla okunur ("house ve piyano kapat")
  let song = initialSong;
  // Tırnak içleri korunur: içlerindeki virgül ve "ve" cümleyi bölmesin
  const quoted: string[] = [];
  const protectedText = text.replace(/"([^"]*)"/g, (_m, inner: string) => `\u0001${quoted.push(inner) - 1}\u0001`);
  const restore = (seg: string) => seg.replace(/\u0001(\d+)\u0001/g, (_m, i: string) => `"${quoted[Number(i)]}"`);
  const result: ParseResult = { actions: [], unknown: [] };
  // Virgül, rakamlar arasındaysa ondalık ayırıcıdır ("0,8"); ayırıcı değildir.
  const segments = protectedText
    .split(/\s+(?:ve|sonra|ama|fakat|ancak)\s+|;|,(?!\d)|(?<!\d),/i)
    .map((s) => s.trim())
    .filter(Boolean);
  let table = aliasTable(song);
  let carried: string[] = [];
  let carriedText: string[] = [];
  /** Bu parça tek başına anlaşılır bir komut mu (desen komutu, kanal listesi ya da normal komut) */
  const understood = (seg: string) => {
    const pc = parsePatternCommand(seg, song);
    if (pc !== undefined) return pc !== null;
    const t = tokenize(seg);
    return isChannelList(t, table) || parseSegment(t, song, []) !== null;
  };
  for (let i = 0; i < segments.length; i++) {
    const segment = restore(segments[i]);
    const patternActions = parsePatternCommand(segment, song);
    if (patternActions !== undefined) {
      const next = i + 1 < segments.length ? restore(segments[i + 1]) : undefined;
      if (patternActions && carried.length === 0 && next !== undefined && !understood(next)) {
        // Tırnaksız desen virgül ya da "ve" ile bölünmüş olabilir: yarısını uygulama
        result.unknown.push(`${segment}, ${next} (virgül ya da "ve" içeren desenleri tırnak içine al)`);
        i++;
      } else if (patternActions && carried.length === 0) result.actions.push(...patternActions);
      else result.unknown.push([...carriedText, segment].join(', '));
      carried = [];
      carriedText = [];
      continue;
    }
    const tokens = tokenize(segment);
    if (isChannelList(tokens, table)) {
      carried = [...carried, ...channelsIn(tokens, table).ids];
      carriedText.push(segment);
      continue;
    }
    const actions = parseSegment(tokens, song, carried);
    if (actions) {
      result.actions.push(...actions);
      for (const a of actions) {
        const next = a.kind === 'song' && a.action.type === 'setGenre' ? genreById(a.action.genreId) : undefined;
        if (next) {
          song = next.song;
          table = aliasTable(song);
        }
      }
    }
    else result.unknown.push([...carriedText, segment].join(', '));
    carried = [];
    carriedText = [];
  }
  if (carriedText.length) result.unknown.push(carriedText.join(', '));
  return result;
}
