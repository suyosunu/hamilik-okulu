import type { FxId } from './fx';
import { checkTemplate, MAX_TEMPLATE_LENGTH, validatePattern } from './patterns';
import { genreById } from './presets/genres';
import type { Channel, ChannelEdits, SongState } from './song';

export type SongAction =
  | { type: 'toggleChannel'; channelId: string }
  | { type: 'setMuted'; channelId: string; muted: boolean }
  | { type: 'setParam'; channelIds: string[]; param: string; value: number }
  | { type: 'setMaster'; key: 'gain' | 'filter'; value: number }
  | { type: 'setTranspose'; semitones: number }
  | { type: 'applyScene'; sceneId: string }
  | { type: 'setBpm'; bpm: number }
  | { type: 'setSound'; channelId: string; sound: string }
  | { type: 'fxOn'; id: FxId; offset?: number }
  | { type: 'fxOff'; id: FxId }
  | { type: 'fxClear' }
  | { type: 'setGenre'; genreId: string }
  | { type: 'setPattern'; channelId: string; name: string; value: string }
  | { type: 'setTemplate'; channelId: string; template: string }
  | { type: 'resetChannelCode'; channelId: string }
  /** İç kullanım: çalışma anında hata veren kod düzenlemesini geri alır */
  | { type: 'restoreTemplate'; channelId: string; template: string | undefined };

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Türün varsayılanından farklı olan desen/kod düzenlemeleri */
function collectEdits(state: SongState): Record<string, ChannelEdits> {
  const defaults = genreById(state.genre)?.song;
  const edits: Record<string, ChannelEdits> = {};
  for (const c of state.channels) {
    const def = defaults?.channels.find((d) => d.id === c.id);
    const patternsChanged = def && JSON.stringify(def.patterns) !== JSON.stringify(c.patterns);
    if (patternsChanged || c.customTemplate !== undefined) {
      edits[c.id] = { patterns: { ...c.patterns }, ...(c.customTemplate !== undefined ? { customTemplate: c.customTemplate } : {}) };
    }
  }
  return edits;
}

const mapChannels = (state: SongState, fn: (c: Channel) => Channel): SongState => ({
  ...state,
  channels: state.channels.map(fn),
});

export function songReducer(state: SongState, action: SongAction): SongState {
  switch (action.type) {
    case 'toggleChannel':
      return mapChannels(state, (c) => (c.id === action.channelId ? { ...c, muted: !c.muted } : c));
    case 'setMuted': {
      const target = state.channels.find((c) => c.id === action.channelId);
      if (!target || target.muted === action.muted) return state;
      return mapChannels(state, (c) => (c.id === action.channelId ? { ...c, muted: action.muted } : c));
    }
    case 'setParam':
      return mapChannels(state, (c) =>
        // Kanalda olmayan parametre eklenmez (ör. yapay zekâ "kick delay" derse)
        action.channelIds.includes(c.id) && action.param in c.params
          ? { ...c, params: { ...c.params, [action.param]: clamp01(action.value) } }
          : c,
      );
    case 'setMaster':
      return { ...state, master: { ...state.master, [action.key]: clamp01(action.value) } };
    case 'setTranspose':
      return { ...state, transpose: Math.min(12, Math.max(-12, Math.round(action.semitones))) };
    case 'setBpm':
      if (!Number.isFinite(action.bpm)) return state;
      return { ...state, bpm: Math.min(200, Math.max(60, Math.round(action.bpm))) };
    case 'setSound': {
      const target = state.channels.find((c) => c.id === action.channelId);
      if (!target || !target.soundOptions.some((o) => o.id === action.sound)) return state;
      return mapChannels(state, (c) => (c.id === action.channelId ? { ...c, sound: action.sound } : c));
    }
    case 'fxOn': {
      // Basılı tüm tuşlar basış sırasıyla tutulur; zincir her gruptan son basılanı çalar.
      // Böylece son tuş bırakılınca aynı gruptaki önceki basılı efekte geri dönülür.
      const kept = state.fx.filter((f) => f.id !== action.id);
      return { ...state, fx: [...kept, action.offset === undefined ? { id: action.id } : { id: action.id, offset: action.offset }] };
    }
    case 'fxOff':
      if (!state.fx.some((f) => f.id === action.id)) return state;
      return { ...state, fx: state.fx.filter((f) => f.id !== action.id) };
    case 'setGenre': {
      // Yeni türün parçası; master korunur, transpoze sıfırlanır.
      // Basılı efektler korunur: tuşa bağlıdırlar, tuş bırakılınca kalkarlar.
      // Zaten seçili tür tekrar seçilirse karışım sıfırlanmaz.
      const genre = genreById(action.genreId);
      if (!genre || action.genreId === state.genre) return state;
      // Bu türün desen/kod düzenlemelerini hatırla, yeni türün hatırlananlarını geri getir
      const memory = { ...(state.memory ?? {}), [state.genre]: collectEdits(state) };
      const remembered = memory[genre.id] ?? {};
      const channels = genre.song.channels.map((c) => {
        const e = remembered[c.id];
        return e ? { ...c, patterns: { ...c.patterns, ...e.patterns }, ...(e.customTemplate !== undefined ? { customTemplate: e.customTemplate } : {}) } : c;
      });
      return { ...genre.song, channels, master: state.master, fx: state.fx, transpose: 0, memory };
    }
    case 'setPattern': {
      const target = state.channels.find((c) => c.id === action.channelId);
      if (!target || !(action.name in target.patterns) || validatePattern(action.value) !== null) return state;
      if (target.patterns[action.name] === action.value) return state;
      return mapChannels(state, (c) => (c.id === action.channelId ? { ...c, patterns: { ...c.patterns, [action.name]: action.value } } : c));
    }
    case 'setTemplate': {
      const target = state.channels.find((c) => c.id === action.channelId);
      const t = action.template;
      if (!target || !t.trim() || t.length > MAX_TEMPLATE_LENGTH || checkTemplate(t, target).unknown.length) return state;
      if (t === target.template) {
        // Varsayılan kodu uygulamak düzenleme sayılmaz
        if (target.customTemplate === undefined) return state;
        return mapChannels(state, (c) => {
          if (c.id !== action.channelId) return c;
          const { customTemplate: _drop, ...rest } = c;
          return rest;
        });
      }
      if (t === target.customTemplate) return state;
      return mapChannels(state, (c) => (c.id === action.channelId ? { ...c, customTemplate: t } : c));
    }
    case 'restoreTemplate':
      return mapChannels(state, (c) => {
        if (c.id !== action.channelId) return c;
        const { customTemplate: _drop, ...rest } = c;
        return action.template === undefined ? rest : { ...rest, customTemplate: action.template };
      });
    case 'resetChannelCode': {
      const def = genreById(state.genre)?.song.channels.find((c) => c.id === action.channelId);
      const cur = state.channels.find((c) => c.id === action.channelId);
      if (!def || !cur) return state;
      if (cur.customTemplate === undefined && JSON.stringify(cur.patterns) === JSON.stringify(def.patterns)) return state;
      return mapChannels(state, (c) => {
        if (c.id !== action.channelId) return c;
        const { customTemplate: _drop, ...rest } = c;
        return { ...rest, patterns: { ...def.patterns } };
      });
    }
    case 'fxClear':
      return state.fx.length ? { ...state, fx: [] } : state;
    case 'applyScene': {
      const scene = state.scenes.find((s) => s.id === action.sceneId);
      if (!scene) return state;
      return mapChannels({ ...state, scene: scene.id }, (c) => {
        const patch = scene.channels[c.id];
        if (!patch) return c;
        return {
          ...c,
          muted: patch.muted ?? c.muted,
          params: patch.params ? { ...c.params, ...patch.params } : c.params,
        };
      });
    }
  }
}
