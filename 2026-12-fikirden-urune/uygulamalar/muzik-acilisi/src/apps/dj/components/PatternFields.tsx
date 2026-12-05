import { useCallback, useEffect, useRef, useState } from 'react';
import { helpFor, type PatternHelp } from '../../../core/patternHelp';
import { PATTERN_LABELS, validatePattern } from '../../../core/patterns';
import { genreById } from '../../../core/presets/genres';
import type { Channel } from '../../../core/song';
import type { DjController } from '../useDjController';
import { HelpPopover } from './HelpPopover';

/** Kanalın desen alanları: Enter ile uygulanır (ölçü başında), geçersiz desen reddedilir */
export function PatternFields({ ch, dj }: { ch: Channel; dj: DjController }) {
  const defaults = genreById(dj.state.genre)?.song.channels.find((c) => c.id === ch.id)?.patterns ?? {};
  return (
    <div className="pattern-fields">
      {Object.entries(ch.patterns).map(([name, value]) => (
        <PatternField
          key={`${dj.state.genre}-${name}`}
          label={PATTERN_LABELS[name] ?? name}
          value={value}
          defaultValue={defaults[name]}
          help={helpFor(ch.id, name)}
          onApply={(v) => dj.dispatch({ kind: 'song', action: { type: 'setPattern', channelId: ch.id, name, value: v }, when: 'quantized' })}
        />
      ))}
    </div>
  );
}

function PatternField({ label, value, defaultValue, help, onApply }: {
  label: string;
  value: string;
  defaultValue: string | undefined;
  help: PatternHelp | undefined;
  onApply(v: string): void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const helpBtn = useRef<HTMLButtonElement>(null);
  const closeHelp = useCallback(() => setShowHelp(false), []);
  useEffect(() => { setDraft(value); setError(null); }, [value]);
  const edited = defaultValue !== undefined && defaultValue !== value;

  const apply = (v: string) => {
    const err = validatePattern(v);
    setError(err);
    if (!err && v !== value) onApply(v);
    return !err;
  };

  return (
    <div className={`pattern-field ${edited ? 'edited' : ''} ${error ? 'invalid' : ''} ${draft.trim() !== value ? 'dirty' : ''}`}>
      <span className="pattern-label">
        {label}{edited ? ' •' : ''}
        {help && (
          <button
            ref={helpBtn}
            className={`help-btn ${showHelp ? 'on' : ''}`}
            title="Bu alan nasıl yazılır? Örnekler"
            onClick={() => setShowHelp((s) => !s)}
          >
            ?
          </button>
        )}
      </span>
      <input
        value={draft}
        spellCheck={false}
        title={error ?? 'Enter ile uygula (ölçü başında girer), Esc ile vazgeç'}
        onChange={(e) => { setDraft(e.target.value); setError(null); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && apply(draft.trim())) e.currentTarget.blur();
          if (e.key === 'Escape') { setDraft(value); setError(null); e.currentTarget.blur(); }
        }}
      />
      {error && <small className="pattern-error">{error}</small>}
      {showHelp && help && helpBtn.current && (
        <HelpPopover anchor={helpBtn.current} onClose={closeHelp}>
          <strong className="help-title">{label}</strong>
          <p>{help.text}</p>
          <div className="help-examples">
            {help.examples.map((ex) => (
              <button
                key={ex.label}
                className={`help-example ${ex.value === value ? 'active' : ''}`}
                onClick={() => { setDraft(ex.value); apply(ex.value); }}
              >
                <span>{ex.label}</span>
                <code>{ex.value}</code>
              </button>
            ))}
            {edited && defaultValue !== undefined && (
              <button className="help-example original" onClick={() => { setDraft(defaultValue); apply(defaultValue); }}>
                <span>↺ Orijinal</span>
                <code>{defaultValue}</code>
              </button>
            )}
          </div>
          <small className="dim">Örneğe tıklayınca ölçü başında çalar; art arda deneyebilirsin. Daha fazlası: strudel.cc/learn/mini-notation</small>
        </HelpPopover>
      )}
    </div>
  );
}
