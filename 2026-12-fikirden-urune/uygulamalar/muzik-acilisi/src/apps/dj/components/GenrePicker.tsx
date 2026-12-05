import { useCallback, useRef, useState } from 'react';
import { FAMILIES, GENRES, genreById } from '../../../core/presets/genres';
import { NOTE_NAMES_TR } from '../notes';
import type { DjController } from '../useDjController';
import { HelpPopover } from './HelpPopover';

/** Üst çubukta tür butonu; tıklayınca ailelere ayrılmış tür kartları yüzen kutuda açılır */
export function GenrePicker({ dj }: { dj: DjController }) {
  const { state } = dj;
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const current = genreById(state.genre);

  const pick = (id: string) => {
    dj.dispatch({ kind: 'song', action: { type: 'setGenre', genreId: id }, when: 'quantized' });
    setOpen(false);
    // Odak butonda kalmasın: klavye kısayolları çalışmaya devam etsin
    btn.current?.blur();
  };

  return (
    <>
      <button
        ref={btn}
        className={`genre-btn ${open ? 'open' : ''}`}
        title="Tür seç. Yeni parça 'geçiş' ayarındaki anda girer, tempo 4 ölçüde kayar"
        onClick={() => setOpen((o) => !o)}
      >
        Tür: <strong>{current?.name ?? state.genre}</strong> ▾
      </button>
      {open && btn.current && (
        <HelpPopover anchor={btn.current} onClose={close} width={640} className="genre-popover">
          <strong className="help-title">Tür seç</strong>
          {FAMILIES.map((f) => (
            <section key={f.id} className="genre-family">
              <h4>{f.name}</h4>
              <div className="genre-grid">
                {GENRES.filter((g) => g.family === f.id).map((g) => (
                  <button
                    key={g.id}
                    className={`genre-card ${g.id === state.genre ? 'active' : ''}`}
                    onClick={() => pick(g.id)}
                  >
                    <span className="genre-name">{g.name}</span>
                    <small>{g.song.bpm} BPM · {NOTE_NAMES_TR[g.song.root]} {g.song.mode}</small>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </HelpPopover>
      )}
    </>
  );
}
