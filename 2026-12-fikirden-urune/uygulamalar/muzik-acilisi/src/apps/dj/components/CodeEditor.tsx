import { useEffect, useRef, useState } from 'react';
import { transpiler } from '@strudel/web';
import { checkTemplate, MAX_TEMPLATE_LENGTH, PLACEHOLDER_LABELS } from '../../../core/patterns';
import type { Channel } from '../../../core/song';
import type { DjController } from '../useDjController';

/** Sözdizimi kontrolü: yer tutucular örnek değerlerle doldurulup Strudel transpiler'ından geçirilir */
function syntaxError(template: string): string | null {
  const sample = template.replace(/\{p_[a-z]+\}/gi, '0').replace(/\{sound\}/g, 'sine').replace(/\{[a-z_]+\}/gi, '0');
  try {
    transpiler(`$: ${sample}`);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

export function CodeEditor({ ch, dj, onClose }: { ch: Channel; dj: DjController; onClose(): void }) {
  const current = ch.customTemplate ?? ch.template;
  const [draft, setDraft] = useState(current);
  const [error, setError] = useState<string | null>(null);
  // Kod dışarıdan değişince taslağı sadece kullanıcı düzenlemiyorsa güncelle
  // (geri alma olunca yazdığın kod silinmesin, düzeltebilesin)
  const lastCurrent = useRef(current);
  useEffect(() => {
    setDraft((d) => (d === lastCurrent.current ? current : d));
    lastCurrent.current = current;
  }, [current]);

  const check = checkTemplate(draft, ch);
  const apply = () => {
    if (!draft.trim()) return setError('Kod boş olamaz');
    if (draft.length > MAX_TEMPLATE_LENGTH) return setError(`Kod en fazla ${MAX_TEMPLATE_LENGTH} karakter olabilir`);
    if (check.unknown.length) return setError(`Tanınmayan yer tutucu: ${check.unknown.map((u) => `{${u}}`).join(', ')}`);
    const syn = syntaxError(draft);
    if (syn) return setError(`Sözdizimi hatası: ${syn}`);
    setError(null);
    dj.dispatch({ kind: 'song', action: { type: 'setTemplate', channelId: ch.id, template: draft }, when: 'quantized' });
  };

  return (
    <section className="code-editor">
      <header>
        <strong>{ch.name}</strong> kanalının kodu {ch.customTemplate !== undefined && <span className="edited-tag">düzenlendi</span>}
        <span className="spacer" />
        <button onClick={onClose}>Kapat</button>
      </header>
      <textarea value={draft} spellCheck={false} rows={5} onChange={(e) => setDraft(e.target.value)} />
      <p className="hint">
        Yer tutucular knob ve menülere bağlıdır: {'{filter}'}, {'{sound}'}, {'{transpose}'}… Desen alanları: {Object.keys(ch.patterns).map((n) => `{p_${n}}`).join(', ') || '—'}.
        Değişiklik ölçü başında girer; kod yüklenirken hata verirse önceki kod geri yüklenir (yazdığın taslak burada kalır). Bazı hatalar ancak çalarken ortaya çıkıp sesi kesebilir: o durumda "Varsayılana dön".
      </p>
      {check.missing.length > 0 && (
        <ul className="warnings">
          {check.missing.map((m) => (
            <li key={m}>⚠ {PLACEHOLDER_LABELS[m] ?? (m.startsWith('p_') ? `"${m.slice(2)}" desen alanı` : m)} artık bu kanalı etkilemiyor ({`{${m}}`} kodda yok)</li>
          ))}
        </ul>
      )}
      {(error || dj.error) && <div className="error">{error ?? dj.error}</div>}
      <div className="editor-actions">
        <button className="toggle on" onClick={apply} disabled={draft === current}>Uygula</button>
        <button onClick={() => { setDraft(current); setError(null); }} disabled={draft === current}>Vazgeç</button>
        <button onClick={() => { dj.dispatch({ kind: 'song', action: { type: 'resetChannelCode', channelId: ch.id }, when: 'quantized' }); setError(null); }}>
          Varsayılana dön
        </button>
      </div>
    </section>
  );
}
