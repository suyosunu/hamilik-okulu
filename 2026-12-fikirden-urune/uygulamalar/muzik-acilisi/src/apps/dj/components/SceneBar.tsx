import type { When } from '../../../core/engine';
import { pendingOf } from '../../../remote/protocol';
import type { Target } from '../../../midi/mapping';
import type { DjController } from '../useDjController';

const QUANTIZE: Array<{ label: string; value: When }> = [
  { label: 'hemen', value: 'now' },
  { label: 'sonraki ölçü', value: 'nextCycle' },
  { label: '4 ölçü sonra', value: { cycles: 4 } },
];
const SCENE_KEYS = ['Q', 'W', 'E', 'R', 'T'];

export function SceneBar({ dj, onPick }: { dj: DjController; onPick?: ((t: Target) => void) | null }) {
  const same = (a: When, b: When) => JSON.stringify(a) === JSON.stringify(b);
  // Duyulan sahne yeşil, ölçü başını bekleyen sahne kesikli çerçeveli
  const heard = dj.live ?? dj.state;
  const current = heard.genre === dj.state.genre ? heard.scene : undefined;
  const waiting = dj.live && dj.state.scene !== current ? dj.state.scene : undefined;
  const pendingText = pendingOf(dj.state, dj.live).map((p) => p.label).join(' · ') || 'ölçü başını bekliyor…';
  return (
    <section className="scenebar">
      <div className="scenes">
        <span className="label">SAHNELER</span>
        {dj.state.scenes.map((s, i) => (
          <button key={s.id} className={`scene ${s.id === current ? 'current' : ''} ${s.id === waiting ? 'waiting' : ''}`} onClick={() =>
            onPick ? onPick({ t: 'scene', sceneId: s.id }) : dj.dispatch({ kind: 'song', action: { type: 'applyScene', sceneId: s.id }, when: 'quantized' })
          }>
            {s.name} <kbd>{SCENE_KEYS[i]}</kbd>
          </button>
        ))}
        {/* Yer her zaman ayrılı: yazı görünüp kaybolunca düzen kaymasın */}
        <span className="pending" style={{ visibility: dj.pending ? 'visible' : 'hidden' }} aria-hidden={!dj.pending}>
          ⏳ {pendingText}
        </span>
      </div>
      <div className="quantize">
        <span className="label">geçiş</span>
        {QUANTIZE.map((q) => (
          <label key={q.label}>
            <input type="radio" name="quantize" checked={same(dj.quantize, q.value)} onChange={() => dj.setQuantize(q.value)} />
            {q.label}
          </label>
        ))}
      </div>
    </section>
  );
}
