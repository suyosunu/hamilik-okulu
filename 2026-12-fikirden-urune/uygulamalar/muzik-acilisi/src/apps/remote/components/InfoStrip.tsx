import { genreById } from '../../../core/presets/genres';
import type { RemoteState } from '../../../remote/protocol';
import type { LinkStatus } from '../useRemoteLink';

/** Üstteki ince bilgi şeridi: her ekranda görünür */
export function InfoStrip({ state, status }: { state: RemoteState; status: LinkStatus }) {
  const scene = state.scenes.find((s) => s.id === state.sceneId)?.name;
  const gliding = Math.round(state.tempo) !== state.bpm;
  const sign = state.transpose > 0 ? '+' : '';
  return (
    <header className="strip-info">
      <span className={`play ${state.playing ? 'on' : ''}`}>{state.playing ? '▶' : '■'}</span>
      <span className="genre">{genreById(state.genreId)?.name ?? state.genreId}</span>
      {scene && <span className="scene-name">· {scene}</span>}
      <span className="tempo">{gliding ? `♩ ${Math.round(state.tempo)} → ${state.bpm}` : `${state.bpm} BPM`}</span>
      <span className="key">{state.keyLabel} ({sign}{state.transpose})</span>
      <span className="waiting">{state.pending.length > 0 && `⏳ ${state.pending.map((p) => p.label).join(' · ')}`}</span>
      <span className={`link ${status}`} title={status === 'open' ? 'Bağlı' : 'Bağlantı yok'} />
    </header>
  );
}
