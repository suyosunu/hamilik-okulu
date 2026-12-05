import type { QuantizeId, RemoteAction, RemoteState } from '../../../remote/protocol';
import { Tap } from './Tap';

export type SheetId = 'genre' | 'sounds' | 'patterns' | 'mixer' | 'bpm';

export const QUANTIZE_LABELS: Record<QuantizeId, string> = { now: 'hemen', nextCycle: 'sonraki ölçü', cycles4: '4 ölçü sonra' };

/** Ana ekran: sık kullanılanlar büyük; ara sıra yapılan seçimler tam ekran seçicilerde */
export function MainScreen({ state, send, open }: { state: RemoteState; send(a: RemoteAction): void; open(s: SheetId): void }) {
  const waitingScene = state.pending.find((p) => p.kind === 'scene')?.id;
  const gliding = Math.round(state.tempo) !== state.bpm;
  return (
    <main className="main-screen">
      <section className="scenes">
        {state.scenes.map((s) => (
          <Tap
            key={s.id}
            className={`scene ${s.id === state.sceneId ? 'on' : ''} ${s.id === waitingScene ? 'waiting' : ''}`}
            onTap={() => send({ type: 'applyScene', sceneId: s.id })}
          >
            {s.name}
          </Tap>
        ))}
      </section>

      <section className="channels">
        {state.channels.map((c) => (
          <Tap
            key={c.id}
            className={`channel ${c.heardMuted ? 'off' : 'on'} ${c.muted !== c.heardMuted ? 'waiting' : ''}`}
            onTap={() => send({ type: 'setMuted', channelId: c.id, muted: !c.muted })}
          >
            <span className="channel-name">{c.name}</span>
            <small>{c.muted ? 'KAPALI' : 'AÇIK'}</small>
          </Tap>
        ))}
      </section>

      <section className="controls">
        <div className="group quantize">
          <span className="group-label">geçiş</span>
          {(Object.keys(QUANTIZE_LABELS) as QuantizeId[]).map((q) => (
            <Tap key={q} className={state.quantize === q ? 'on' : ''} onTap={() => send({ type: 'setQuantize', value: q })}>
              {QUANTIZE_LABELS[q]}
            </Tap>
          ))}
        </div>
        <div className="group">
          <span className="group-label">tempo</span>
          <Tap className="bpm" onTap={() => open('bpm')}>
            {gliding ? `${Math.round(state.tempo)} → ${state.bpm}` : state.bpm} BPM ✎
          </Tap>
        </div>
        <div className="group transpose">
          <span className="group-label">ton</span>
          <Tap label="Ton aşağı" disabled={state.transpose <= -12} onTap={() => send({ type: 'setTranspose', semitones: state.transpose - 1 })}>−</Tap>
          <span className="key-name">{state.keyLabel}<small>{state.transpose > 0 ? '+' : ''}{state.transpose}</small></span>
          <Tap label="Ton yukarı" disabled={state.transpose >= 12} onTap={() => send({ type: 'setTranspose', semitones: state.transpose + 1 })}>+</Tap>
        </div>
      </section>

      <section className="sheets">
        <Tap className="sheet-btn" onTap={() => open('genre')}>🎛 Tür değiştir</Tap>
        <Tap className="sheet-btn" onTap={() => open('sounds')}>🔊 Sesler</Tap>
        <Tap className="sheet-btn" onTap={() => open('patterns')}>🎼 Desenler</Tap>
        <Tap className="sheet-btn" onTap={() => open('mixer')}>🎚 Kanal ayarları</Tap>
      </section>
    </main>
  );
}
