import type { Channel } from '../../../core/song';
import type { Target } from '../../../midi/mapping';
import type { DjController } from '../useDjController';
import { PARAM_LABELS, sortParams } from '../paramLabels';
import { PatternFields } from './PatternFields';


export interface LearnProps {
  learning: Target | null;
  /** MIDI learn modunda bir kontrole tıklanınca çağrılır; null ise learn kapalı */
  onPick: ((t: Target) => void) | null;
}

const isLearning = (l: Target | null, t: Target) => l !== null && JSON.stringify(l) === JSON.stringify(t);

export function ChannelStrip({ ch, index, dj, learn, onEditCode }: { ch: Channel; index: number; dj: DjController; learn: LearnProps; onEditCode(): void }) {
  const toggleTarget: Target = { t: 'toggleChannel', channelId: ch.id };
  const params = sortParams(Object.keys(ch.params));
  return (
    <div className={`strip ${ch.muted ? 'muted' : 'live'}`}>
      <div className="strip-name">
        {ch.name}
        <button className={`code-btn ${ch.customTemplate !== undefined ? 'edited' : ''}`} title="Kanalın kodunu düzenle" onClick={onEditCode}>{'{ }'}</button>
      </div>
      <select
        className="sound-select"
        value={ch.sound}
        disabled={learn.onPick !== null}
        title="Ses (geçiş ayarına göre devreye girer)"
        onChange={(e) => {
          dj.dispatch({ kind: 'song', action: { type: 'setSound', channelId: ch.id, sound: e.target.value }, when: 'quantized' });
          // Seçimden sonra odağı bırak: yoksa Space/harf kısayolları menüye gider (ör. "t" TR-909'u seçer)
          e.currentTarget.blur();
        }}
      >
        {ch.soundOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      <PatternFields ch={ch} dj={dj} />
      <button
        className={`toggle ${ch.muted ? '' : 'on'} ${isLearning(learn.learning, toggleTarget) ? 'learning' : ''}`}
        onClick={() =>
          learn.onPick ? learn.onPick(toggleTarget) : dj.dispatch({ kind: 'song', action: { type: 'toggleChannel', channelId: ch.id }, when: 'quantized' })
        }
      >
        {ch.muted ? 'OFF' : 'ON'} <kbd>{index + 1}</kbd>
      </button>
      {params.map((p) => {
        const target: Target = { t: 'param', channelIds: [ch.id], param: p };
        return (
          <label
            key={p}
            className={`param ${isLearning(learn.learning, target) ? 'learning' : ''}`}
            onClickCapture={(e) => {
              if (learn.onPick) {
                e.preventDefault();
                learn.onPick(target);
              }
            }}
          >
            <span>{PARAM_LABELS[p] ?? p}</span>
            <input
              type="range" min={0} max={1} step={0.01} value={ch.params[p]}
              onChange={(e) => dj.dispatch({ kind: 'song', action: { type: 'setParam', channelIds: [ch.id], param: p, value: Number(e.target.value) }, when: 'now' })}
            />
            <output>{ch.params[p].toFixed(2)}</output>
          </label>
        );
      })}
    </div>
  );
}
