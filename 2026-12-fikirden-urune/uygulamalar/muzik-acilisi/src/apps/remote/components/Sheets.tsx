import { useState, type ReactNode } from 'react';
import { LEAD_PRESETS } from '../../../core/lead/presets';
import { helpFor } from '../../../core/patternHelp';
import { PATTERN_LABELS } from '../../../core/patterns';
import { FAMILIES, GENRES, genreById } from '../../../core/presets/genres';
import { canApplyGenre, targetGenre, type RemoteAction, type RemoteState } from '../../../remote/protocol';
import { NOTE_NAMES_TR } from '../../dj/notes';
import { PARAM_LABELS, sortParams } from '../../dj/paramLabels';
import { bpmValid, pressBpmKey } from '../gestures';
import { Fader } from './Fader';
import { QUANTIZE_LABELS } from './MainScreen';
import { Tap } from './Tap';

interface SheetProps {
  state: RemoteState;
  send(a: RemoteAction): void;
  close(): void;
}

/** Tam ekran seçici çerçevesi: başlık ve sağ üstte büyük ✕ */
function Sheet({ title, close, children, className = '' }: { title: string; close(): void; children: ReactNode; className?: string }) {
  return (
    <div className={`sheet ${className}`}>
      <div className="sheet-head">
        <span className="sheet-title">{title}</span>
        <Tap className="close" label="Kapat" onTap={close}>✕ kapat</Tap>
      </div>
      <div className="sheet-body">{children}</div>
    </div>
  );
}

/** Tür: dokunulan tür yalnızca seçilir, "Uygula" ile gönderilir */
export function GenreSheet({ state, send, close }: SheetProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const target = targetGenre(state);
  const chosen = selected ? genreById(selected) : undefined;
  const when = state.quantize ? QUANTIZE_LABELS[state.quantize] : '';
  return (
    <Sheet title={`Tür seç · çalan: ${genreById(state.genreId)?.name ?? state.genreId}`} close={close} className="genre-sheet">
      {FAMILIES.map((f) => (
        <div key={f.id} className="row">
          <span className="row-name">{f.name}</span>
          <div className="row-items">
            {GENRES.filter((g) => g.family === f.id).map((g) => (
              <Tap
                key={g.id}
                className={`${g.id === selected ? 'on' : ''} ${g.id === state.genreId ? 'heard' : ''} ${g.id === target && target !== state.genreId ? 'waiting' : ''}`}
                onTap={() => setSelected(g.id)}
              >
                {g.id === state.genreId && '▶ '}{g.name}
              </Tap>
            ))}
          </div>
        </div>
      ))}
      <div className="apply-row">
        <span className="apply-info">
          {chosen
            ? <>Seçili: <strong>{chosen.name}</strong> · {chosen.song.bpm} BPM · {NOTE_NAMES_TR[chosen.song.root]} {chosen.song.mode}</>
            : 'Bir tür seçin'}
        </span>
        <Tap
          className="apply"
          disabled={!canApplyGenre(selected, target)}
          onTap={() => {
            if (!selected) return;
            send({ type: 'setGenre', genreId: selected });
            close();
          }}
        >
          Uygula{when && ` (${when})`}
        </Tap>
      </div>
    </Sheet>
  );
}

/** Sesler: tek dokunuş; kanal sesleri geçiş zamanında, lead sesi hemen */
export function SoundsSheet({ state, send, close }: SheetProps) {
  return (
    <Sheet title="Sesler" close={close} className="sounds-sheet">
      {state.channels.map((c) => (
        <div key={c.id} className="row">
          <span className="row-name">{c.name}</span>
          <div className="row-items">
            {c.soundOptions.map((o) => (
              <Tap
                key={o.id}
                className={`${o.id === c.heardSound ? 'on' : ''} ${o.id === c.sound && c.sound !== c.heardSound ? 'waiting' : ''}`}
                onTap={() => send({ type: 'setSound', channelId: c.id, sound: o.id })}
              >
                {o.label}
              </Tap>
            ))}
          </div>
        </div>
      ))}
      <div className="row lead-row">
        <span className="row-name">Lead</span>
        <div className="row-items">
          {LEAD_PRESETS.map((p) => (
            <Tap key={p.id} className={p.id === state.leadPresetId ? 'on' : ''} onTap={() => send({ type: 'setLeadPreset', id: p.id })}>
              {p.name}
            </Tap>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

/** Desenler: bilgisayardaki ? kutusunun hazır örnekleri; tek dokunuş, geçiş zamanında devreye girer */
export function PatternsSheet({ state, send, close }: SheetProps) {
  const rows = state.channels.flatMap((c) =>
    Object.keys(c.patterns).map((name) => ({ c, name, examples: helpFor(c.id, name)?.examples ?? [] })),
  );
  return (
    <Sheet title="Desenler" close={close} className="patterns-sheet">
      {rows.map(({ c, name, examples }) => {
        const heard = c.heardPatterns[name];
        const target = c.patterns[name];
        const original = c.defaultPatterns[name];
        const choices = [
          ...examples,
          ...(original !== undefined ? [{ label: 'Orijinal', value: original }] : []),
        ];
        const custom = !choices.some((x) => x.value === heard);
        return (
          <div key={`${c.id}-${name}`} className="row">
            <span className="row-name">{c.name}<small>{PATTERN_LABELS[name] ?? name}</small></span>
            <div className="row-items wrap">
              {choices.map((x) => (
                <Tap
                  key={x.label}
                  className={`${x.value === heard ? 'on' : ''} ${x.value === target && target !== heard ? 'waiting' : ''} ${x.label === 'Orijinal' ? 'original' : ''}`}
                  onTap={() => send({ type: 'setPattern', channelId: c.id, name, value: x.value })}
                >
                  {x.label}
                </Tap>
              ))}
              {custom && <span className="custom-chip" title={heard}>özel</span>}
            </div>
          </div>
        );
      })}
    </Sheet>
  );
}

/** Kanal ayarları: mikser gibi dikey fader'lar; mute MiniLab'de kalır */
export function MixerSheet({ state, send, close }: SheetProps) {
  return (
    <Sheet title="Kanal ayarları" close={close} className="mixer-sheet">
      <div className="mixer">
        {state.channels.map((c) => (
          <div key={c.id} className={`mix-col ${c.muted ? 'muted' : ''}`}>
            <span className="mix-name">{c.name}{c.muted && ' · OFF'}</span>
            <div className="mix-faders">
              {sortParams(Object.keys(c.params)).map((p) => (
                <Fader
                  key={p}
                  label={PARAM_LABELS[p] ?? p}
                  value={c.params[p]}
                  onChange={(value) => send({ type: 'setParam', channelId: c.id, param: p, value })}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

const BPM_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'];

/** BPM: büyük sayı tuş takımı */
export function BpmSheet({ state, send, close }: SheetProps) {
  const [draft, setDraft] = useState('');
  const valid = bpmValid(draft);
  return (
    <Sheet title="Tempo (BPM)" close={close} className="bpm-sheet">
      <div className="bpm-display">
        <span className={draft ? '' : 'placeholder'}>{draft || state.bpm}</span>
        <small>60–200</small>
      </div>
      <div className="bpm-keys">
        {BPM_KEYS.map((k) => (
          <Tap key={k} onTap={() => setDraft((d) => pressBpmKey(d, k))}>{k}</Tap>
        ))}
        <Tap
          className="apply"
          disabled={!valid}
          onTap={() => {
            send({ type: 'setBpm', bpm: Number(draft) });
            close();
          }}
        >
          Uygula
        </Tap>
      </div>
    </Sheet>
  );
}
