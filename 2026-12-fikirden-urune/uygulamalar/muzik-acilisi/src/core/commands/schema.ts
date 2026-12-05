import { z } from 'zod';
import { GENRES } from '../presets/genres';
import { DRUM_KITS, SYNTH_WAVES } from '../presets/trance';
import type { SongState } from '../song';
import type { CommandAction } from './parser';

const CHANNEL = z.enum(['arp', 'pad', 'kick', 'clap', 'hats', 'noise']);
const PARAM = z.enum(['filter', 'delay', 'fm', 'detune', 'gain', 'duck', 'attack']);
const SCENE = z.enum(['intro', 'breakdown', 'buildup', 'drop', 'outro']);
const GENRE = z.enum(GENRES.map((g) => g.id) as [string, ...string[]]);
const FIELD = z.enum(['notes', 'chords', 'rhythm']);
const NOTE_NAMES_TR = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

// Claude'a verilen şema: sayı aralıkları açıklamada (yapılandırılmış çıktı şemasında sınır desteği sınırlı);
// dönen çıktı aşağıdaki katı şemayla ayrıca doğrulanır.
export const AssistantWire = z.object({
  reply: z.string().describe('Kullanıcıya kısa Türkçe yanıt: ne yapıldı ya da neden yapılamadı'),
  actions: z.array(
    z.discriminatedUnion('type', [
      z.object({ type: z.literal('setMuted'), channelId: CHANNEL, muted: z.boolean() }),
      z.object({
        type: z.literal('setParam'),
        channelIds: z.array(CHANNEL),
        param: PARAM,
        value: z.number().describe('0 ile 1 arası'),
      }),
      z.object({ type: z.literal('setMaster'), key: z.enum(['gain', 'filter']), value: z.number().describe('0 ile 1 arası') }),
      z.object({ type: z.literal('setTranspose'), semitones: z.number().describe('-12 ile 12 arası tam sayı, 0 = türün kendi tonu') }),
      z.object({ type: z.literal('applyScene'), sceneId: SCENE }),
      z.object({ type: z.literal('setBpm'), bpm: z.number().describe('60 ile 200 arası') }),
      z.object({ type: z.literal('setSound'), channelId: CHANNEL, sound: z.string() }),
      z.object({ type: z.literal('setGenre'), genreId: GENRE }),
      z.object({
        type: z.literal('setPattern'),
        channelId: CHANNEL,
        name: FIELD,
        value: z.string().describe('Strudel mini-notation deseni, tırnaksız; ör. <0 3 5 4>*2'),
      }),
    ]),
  ),
});

const unit = z.number().min(0).max(1);
export const AssistantAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('setMuted'), channelId: CHANNEL, muted: z.boolean() }),
  z.object({ type: z.literal('setParam'), channelIds: z.array(CHANNEL).min(1), param: PARAM, value: unit }),
  z.object({ type: z.literal('setMaster'), key: z.enum(['gain', 'filter']), value: unit }),
  z.object({ type: z.literal('setTranspose'), semitones: z.number().int().min(-12).max(12) }),
  z.object({ type: z.literal('applyScene'), sceneId: SCENE }),
  z.object({ type: z.literal('setBpm'), bpm: z.number().min(60).max(200) }),
  z.object({ type: z.literal('setSound'), channelId: CHANNEL, sound: z.string() }),
  z.object({ type: z.literal('setGenre'), genreId: GENRE }),
  z.object({ type: z.literal('setPattern'), channelId: CHANNEL, name: FIELD, value: z.string().min(1).max(200) }),
]);
export type AssistantAction = z.infer<typeof AssistantAction>;

export const AssistantOutput = z.object({ reply: z.string(), actions: z.array(AssistantAction).max(20) });
export type AssistantOutput = z.infer<typeof AssistantOutput>;

const clampNum = (v: unknown, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : v;

/**
 * Yapay zekâ çıktısını tek tek doğrular: sayıları aralığa çeker, bozuk eylemleri atar, geçerlileri korur.
 * Tek bir hatalı alan bütün yanıtı düşürmesin.
 */
export function sanitizeAssistantOutput(raw: unknown): { reply: string; actions: AssistantAction[]; dropped: number } {
  const obj = (raw ?? {}) as { reply?: unknown; actions?: unknown };
  const reply = typeof obj.reply === 'string' ? obj.reply : '';
  if (!Array.isArray(obj.actions)) return { reply, actions: [], dropped: 0 };
  const actions: AssistantAction[] = [];
  let dropped = 0;
  for (const a of obj.actions.slice(0, 20)) {
    const x = { ...(a as Record<string, unknown>) };
    if ('value' in x) x.value = clampNum(x.value, 0, 1);
    if ('bpm' in x) x.bpm = clampNum(x.bpm, 60, 200);
    if ('semitones' in x && typeof x.semitones === 'number') x.semitones = Math.round(clampNum(x.semitones, -12, 12) as number);
    const r = AssistantAction.safeParse(x);
    if (r.success) actions.push(r.data);
    else dropped++;
  }
  return { reply, actions, dropped };
}

const QUANTIZED = new Set(['setMuted', 'setSound', 'applyScene', 'setTranspose', 'setGenre', 'setPattern']);

export function toCommandActions(actions: AssistantAction[]): CommandAction[] {
  return actions.map((action) => ({ kind: 'song', action, when: QUANTIZED.has(action.type) ? 'quantized' : 'now' }));
}

/** Claude'a gönderilen parça özeti: kanallar, sesler, parametreler; şablon kodu içermez */
export function songSummary(song: SongState): string {
  const lines = [
    `Tür: ${song.genre} (seçenekler: ${GENRES.map((g) => `${g.id} = ${g.name}`).join(', ')}). Tempo: ${song.bpm} BPM. Ton: ${NOTE_NAMES_TR[song.root]} ${song.mode} + ${song.transpose} yarım ton (transpose).`,
    `Master: ses ${song.master.gain}, filtre ${song.master.filter}.`,
    'Kanallar:',
    ...song.channels.map(
      (c) =>
        `- ${c.id} (${c.name}${c.aliases?.length ? `; diğer adları: ${c.aliases.join(', ')}` : ''}): ${c.muted ? 'kapalı' : 'açık'}, ses=${c.sound} [seçenekler: ${c.soundOptions
          .map((o) => o.id)
          .join(', ')}], parametreler: ${Object.entries(c.params)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')}${Object.keys(c.patterns ?? {}).length ? `, desenler: ${Object.entries(c.patterns).map(([k, v]) => `${k}="${v}"`).join(', ')}` : ''}`,
    ),
    `Sahneler: ${song.scenes.map((s) => s.id).join(', ')}.`,
  ];
  return lines.join('\n');
}

export const ASSISTANT_SYSTEM = `Sen elektronik müzik parçalarını (trance, house, techno) canlı yöneten bir DJ aracının asistanısın. Kullanıcı Türkçe yazar.
Parçayı sadece şu eylemlerle değiştirebilirsin: setMuted, setParam, setMaster, setTranspose, applyScene, setBpm, setSound, setGenre, setPattern.
setPattern bir kanalın desen alanını (notes, chords, rhythm) Strudel mini-notation ile değiştirir; sadece o kanalda var olan alanları kullan, tırnak işareti kullanma.
Kod yazamazsın, yeni kanal ya da yeni efekt ekleyemezsin. Bir isteği bu eylemlerle karşılayamıyorsan actions boş kalsın ve reply'da nedenini kısaca söyle.
Parametre ve master değerleri 0 ile 1 arasıdır; filtre 0 = boğuk/karanlık, 1 = açık/parlak. setSound yalnızca kanalın seçeneklerinden birini kullanabilir.
Tür değiştireceksen setGenre eylemini listenin en başına koy, önce o gelsin: tür değişimi kanalları, sesleri ve sahneleri yeni türün varsayılanına döndürür, sonraki eylemler onun üstüne uygulanır.
Müzikal isteklere ("daha karanlık", "enerjiyi yükselt", "sakinleştir") birkaç uygun eylemle yanıt ver ve reply'da ne yaptığını tek cümleyle anlat.
Geçerli dalga sesleri: ${SYNTH_WAVES.map((w) => w.id).join(', ')}. Davul setleri: ${DRUM_KITS.map((d) => d.id).join(', ')}.`;
