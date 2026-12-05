import { useEffect, useState, type ReactNode } from 'react';
import type { Target } from '../../../midi/mapping';
import { tonicName } from '../notes';
import type { DjController } from '../useDjController';
import { GenrePicker } from './GenrePicker';
import { YzHata } from '../yz/YzHata';

export function TopBar({ dj, midiSlot, onPick, learning }: {
  dj: DjController;
  midiSlot?: ReactNode;
  onPick?: ((t: Target) => void) | null;
  learning?: Target | null;
}) {
  const { state, playing } = dj;
  const root = tonicName(state.transpose, state.root);
  const gliding = Math.round(dj.tempo) !== state.bpm;
  const sign = state.transpose > 0 ? '+' : '';

  // BPM yazarken her tuş vuruşunda tempo değişmesin: taslak tut, Enter/odak kaybında uygula.
  const [draft, setDraft] = useState(String(state.bpm));
  useEffect(() => setDraft(String(state.bpm)), [state.bpm]);
  const commit = () => {
    const bpm = Number(draft);
    if (draft.trim() !== '' && Number.isFinite(bpm)) dj.dispatch({ kind: 'song', action: { type: 'setBpm', bpm }, when: 'now' });
    else setDraft(String(state.bpm));
  };

  // Tempo kaydırma: hedef ve süre
  const [rampTarget, setRampTarget] = useState(String(state.bpm + 4));
  const [rampBars, setRampBars] = useState(8);
  const startRamp = () => {
    const target = Number(rampTarget);
    if (!Number.isFinite(target) || target < 60 || target > 200) return setRampTarget(String(state.bpm + 4));
    dj.dispatch({ kind: 'tempoGlide', target: Math.round(target), bars: rampBars });
  };

  // YZ düğmesi: boşta/bitmişken başlatır, çalarken durdurur (kısılırken tıklama yok sayılır)
  const yzDurum = dj.yz.durum.durum;
  const yzAktif = yzDurum === 'basliyor' || yzDurum === 'caliyor' || yzDurum === 'kisiliyor';
  const yzTikla = () => {
    if (yzDurum === 'bos' || yzDurum === 'bitti') dj.yz.baslat();
    else if (yzDurum === 'basliyor' || yzDurum === 'caliyor') dj.yz.durdur();
  };

  return (
    <header className="topbar">
      <button
        className={`transport ${playing ? 'on' : ''} ${learning?.t === 'transport' ? 'learning' : ''}`}
        onClick={() => (onPick ? onPick({ t: 'transport' }) : dj.dispatch({ kind: 'transport', op: 'toggle' }))}
      >
        {playing ? '■ STOP' : '▶ PLAY'}
      </button>
      <GenrePicker dj={dj} />
      <label className="bpm">
        BPM
        <input
          type="number" min={60} max={200} value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            if (e.key === 'Escape') { setDraft(String(state.bpm)); (e.target as HTMLInputElement).blur(); }
          }}
        />
      </label>
      {/* Tempo kayarken hedef/ölçü/Kaydır yerine kaymanın kendisi görünür: üst çubuk genişlemesin (kaydırma çubuğu çıkmasın) */}
      {gliding ? (
        <span className="tempo-ramp">
          <span className="tempo-glide" title="Tempo yeni değere kayıyor">♩ {Math.round(dj.tempo)} → {state.bpm}</span>
          <button onClick={dj.holdTempo} title="Kaymayı durdur, şu anki tempoda kal">■ Sabitle</button>
        </span>
      ) : (
        <span className="tempo-ramp" title="Tempoyu seçtiğin ölçü sayısı boyunca vuruş vuruş hedefe kaydırır">
          →
          <input
            type="number" min={60} max={200} value={rampTarget}
            onChange={(e) => setRampTarget(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') startRamp(); }}
          />
          <select value={rampBars} onChange={(e) => { setRampBars(Number(e.target.value)); e.currentTarget.blur(); }}>
            {[4, 8, 16, 32].map((b) => <option key={b} value={b}>{b} ölçü</option>)}
          </select>
          <button onClick={startRamp}>⇗ Kaydır</button>
        </span>
      )}
      <span className="key">Ton: {root} {state.mode} ({sign}{state.transpose})</span>
      {playing && dj.latencyMs !== null && (
        <span className="latency" title="Ses çıkışının gecikmesi. Kablolu kulaklık/hoparlör genelde daha düşüktür; Bluetooth yüksektir.">
          {dj.latencyMs} ms
        </span>
      )}
      <button
        className={`yz-btn ${yzAktif ? 'on' : ''}`}
        title="Yapay zekânın hazırladığı performansı çal"
        onClick={yzTikla}
      >
        🤖 YZ
      </button>
      <YzHata durum={dj.yz.durum} />
      <span className="spacer" />
      {midiSlot}
    </header>
  );
}
