import { useState } from 'react';
import { resolveAction, type Target } from '../../../midi/mapping';
import { MINILAB3_KEYS_CHANNEL } from '../../../midi/minilab3';
import { LEAD_PRESETS } from '../../../core/lead/presets';
import { fxForKey } from '../../../core/fx';
import { SCENE_KEYS, type KeyMode } from '../../../midi/mapping';
import { DRUM_PADS } from '../../../core/drums';
import { noteName } from '../notes';
import type { DjController } from '../useDjController';

// MiniLab 3'ün 25 tuşu: Do3 (48) – Do5 (72)
const FIRST = 48;
const KEYS = Array.from({ length: 25 }, (_, i) => FIRST + i);
const BLACK = new Set([1, 3, 6, 8, 10]);
const WHITES = KEYS.filter((n) => !BLACK.has(n % 12));
/** Siyah tuş genişliği, beyaz tuş genişliğine oranla */
const BLACK_RATIO = 0.6;

const MODES: Array<[KeyMode, string]> = [['transpose', 'Transpoze'], ['lead', 'Lead çal'], ['fx', 'Efekt'], ['scene', 'Sahne']];
const FX_KEY: Record<string, number> = Object.fromEntries(KEYS.map((n) => [fxForKey(n)?.id ?? '', n]).filter(([id]) => id));

/** Siyah tuşun sol kenarı (%): önceki beyaz tuşun sağ kenarına ortalanır */
const blackLeft = (n: number) => {
  const whitesBefore = WHITES.filter((w) => w < n).length;
  const w = 100 / WHITES.length;
  return whitesBefore * w - (w * BLACK_RATIO) / 2;
};

export function KeyPanel({ dj, activeNotes, onPick, learning }: {
  dj: DjController;
  activeNotes: Set<number>;
  onPick?: ((t: Target) => void) | null;
  learning?: Target | null;
}) {
  const [clicked, setClicked] = useState<number | null>(null);
  const activeFx = new Set(dj.state.fx.map((f) => FX_KEY[f.id]));
  // Vurgulanan ton tuşu: en son basılan ya da türün (transpozeli) kök tuşu, Do4–Si4 aralığında
  const tonicKey = dj.tonicKey ?? 60 + ((((dj.state.root + dj.state.transpose) % 12) + 12) % 12);
  const send = (type: 'noteon' | 'noteoff', note: number) => {
    // Ekrandaki klavye, MIDI tuşlarıyla aynı yoldan geçer.
    const action = resolveAction({ type, channel: MINILAB3_KEYS_CHANNEL, number: note, value: type === 'noteon' ? 100 : 0 }, [], dj.keyMode, MINILAB3_KEYS_CHANNEL, dj.state.root);
    if (action) dj.dispatch(action);
  };
  const press = (note: number) => {
    setClicked(note);
    send('noteon', note);
  };
  const lift = () => {
    if (clicked === null) return;
    send('noteoff', clicked);
    setClicked(null);
  };
  return (
    <section className="keypanel">
      <div
        className={`keymode ${learning?.t === 'keyMode' ? 'learning' : ''}`}
        onClickCapture={(e) => {
          if (onPick) {
            e.preventDefault();
            onPick({ t: 'keyMode' });
          }
        }}
      >
        <span className="label">TUŞLAR</span>
        {MODES.map(([mode, label]) => (
          <label key={mode}>
            <input type="radio" checked={dj.keyMode === mode} onChange={() => dj.setKeyMode(mode)} />
            {label}
          </label>
        ))}
        <kbd>M</kbd>
        {dj.keyMode === 'lead' && (
          <label className="lead-preset">
            ses
            <select value={dj.leadPreset.id} onChange={(e) => dj.setLeadPreset(e.target.value)}>
              {LEAD_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        {/* Lead ses her modda görünür: MiniLab'in sağ şeridi her modda onu ayarlar */}
        <label
            className={`lead-volume ${learning?.t === 'leadVolume' ? 'learning' : ''}`}
            title="Lead ses seviyesi (MiniLab: sağ şerit)"
            onClickCapture={(e) => {
              if (onPick) {
                e.preventDefault();
                e.stopPropagation();
                onPick({ t: 'leadVolume' });
              }
            }}
          >
            lead ses
            <input
              type="range" min={0} max={1} step={0.01} value={dj.leadVolume}
              onChange={(e) => dj.dispatch({ kind: 'leadVolume', value: Number(e.target.value) })}
            />
            <output>{Math.round(dj.leadVolume * 100)}</output>
          </label>
      </div>
      <div className="keyboard" onMouseUp={lift} onMouseLeave={lift}>
        {KEYS.map((n) => {
          const black = BLACK.has(n % 12);
          const cls = [
            'pkey', black ? 'black' : 'white',
            activeNotes.has(n) || clicked === n ? 'active' : '',
            dj.keyMode === 'transpose' && n === tonicKey ? 'tonic' : '',
            dj.keyMode === 'fx' && activeFx.has(n) ? 'fxon' : '',
          ].join(' ');
          const fx = dj.keyMode === 'fx' ? fxForKey(n) : undefined;
          const scene = dj.keyMode === 'scene' ? dj.state.scenes.find((sc) => sc.id === SCENE_KEYS[n]) : undefined;
          const style = black ? { left: `${blackLeft(n)}%`, width: `${(100 / WHITES.length) * BLACK_RATIO}%` } : undefined;
          return (
            <button key={n} className={cls} style={style} onMouseDown={() => press(n)} title={`${noteName(n)} (MIDI ${n})`}>
              {!black && (
                <span className={`pkey-label ${fx || scene ? 'fx' : ''}`}>
                  {fx ? fx.label : scene ? scene.name : dj.keyMode === 'fx' || dj.keyMode === 'scene' ? '' : noteName(n)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="drum-pads" title="Canlı davul (MiniLab Bank B, Pad 1–6). Ses ilgili kanalın davul setinden gelir.">
        <span className="label">DAVUL</span>
        {DRUM_PADS.map((p) => (
          <button key={p.id} className="drum-pad" onMouseDown={() => dj.dispatch({ kind: 'drumHit', pad: p.id, velocity: 110 })}>
            {p.label}
          </button>
        ))}
      </div>
    </section>
  );
}
