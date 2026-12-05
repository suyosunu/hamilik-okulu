import { useEffect, useState } from 'react';
import { parseCommand, type CommandAction } from '../../../core/commands/parser';
import { COMMAND_PRESETS } from '../../../core/commands/presets';
import { toCommandActions, type AssistantOutput } from '../../../core/commands/schema';
import type { AppAction } from '../../../midi/mapping';
import type { DjController } from '../useDjController';

interface HistoryItem {
  text: string;
  result: string;
  tone: 'ok' | 'warn' | 'ai' | 'err';
}

const HISTORY_SIZE = 8;

const toAppAction = (a: CommandAction): AppAction => a;

/** Yapay zekâya "zaten yapıldı" diye bildirilecek kısa açıklama */
const describe = (a: CommandAction): string => {
  if (a.kind === 'transport') return a.op === 'play' ? 'başlatıldı' : 'durduruldu';
  if (a.kind === 'tempoGlide') return `tempo ${a.bars} ölçüde → ${a.target ?? (a.delta! > 0 ? `+${a.delta}` : a.delta)}`;
  const x = a.action;
  switch (x.type) {
    case 'setMuted': return `${x.channelId} ${x.muted ? 'kapatıldı' : 'açıldı'}`;
    case 'setSound': return `${x.channelId} sesi → ${x.sound}`;
    case 'setParam': return `${x.channelIds.join('+')} ${x.param} → ${x.value}`;
    case 'setMaster': return `master ${x.key} → ${x.value}`;
    case 'setBpm': return `tempo → ${x.bpm}`;
    case 'setTranspose': return `transpose → ${x.semitones}`;
    case 'applyScene': return `sahne → ${x.sceneId}`;
    default: return x.type;
  }
};

export function CommandPanel({ dj }: { dj: DjController }) {
  const [text, setText] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/assistant')
      .then((r) => r.json())
      .then((d: { available?: boolean }) => setAiAvailable(Boolean(d.available)))
      .catch(() => setAiAvailable(false));
  }, []);

  const log = (item: HistoryItem) => setHistory((h) => [item, ...h].slice(0, HISTORY_SIZE));

  const askAssistant = async (sentence: string, applied: string[]) => {
    setBusy(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // Tam cümle + kuralların zaten yaptıkları + güncel durum (bu olayda yapılan değişiklikler dahil)
        body: JSON.stringify({ text: sentence, applied, song: dj.getSong() }),
      });
      const data = (await res.json()) as AssistantOutput & { dropped?: number; error?: string; message?: string };
      if (!res.ok) {
        const why = data.error === 'no-key' ? 'yapay zekâ kapalı (API anahtarı yok)' : `yapay zekâ hatası: ${data.message ?? data.error}`;
        log({ text: sentence, result: why, tone: 'err' });
        return;
      }
      toCommandActions(data.actions).forEach((a) => dj.dispatch(toAppAction(a)));
      const skipped = data.dropped ? `, ${data.dropped} geçersiz öneri atlandı` : '';
      log({ text: sentence, result: `🤖 ${data.reply}${data.actions.length ? ` (${data.actions.length} değişiklik${skipped})` : skipped}`, tone: 'ai' });
    } catch {
      log({ text: sentence, result: 'yapay zekâya ulaşılamadı', tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const run = (input: string) => {
    const t = input.trim();
    if (!t || busy) return;
    const { actions, unknown } = parseCommand(t, dj.getSong());
    actions.forEach((a) => dj.dispatch(toAppAction(a)));
    if (unknown.length === 0) {
      log({ text: t, result: `✓ ${actions.length} değişiklik`, tone: 'ok' });
      return;
    }
    if (aiEnabled && aiAvailable) {
      if (actions.length) log({ text: t, result: `✓ ${actions.length} değişiklik; kalanı yapay zekâya soruluyor…`, tone: 'ok' });
      void askAssistant(t, actions.map(describe));
      return;
    }
    log({
      text: t,
      result: `${actions.length ? `✓ ${actions.length} değişiklik, ` : ''}⚠ anlaşılmadı: ${unknown.join(' | ')}`,
      tone: 'warn',
    });
  };

  return (
    <section className="commandpanel">
      <div className="command-row">
        <span className="label">KOMUT</span>
        <input
          className="command-input"
          value={text}
          placeholder='ör. "davulları 808 yap ve drop", "ton re", "arp filtre %40"'
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !busy) {
              run(text);
              setText('');
            }
          }}
        />
        <button onClick={() => { run(text); setText(''); }} disabled={busy}>
          {busy ? '…' : 'Gönder'}
        </button>
        <label
          className="ai-toggle"
          title={aiAvailable ? 'Anlaşılmayan komutlar yapay zekâya (Claude) gönderilir' : 'Yapay zekâ kapalı: .env.local dosyasına ANTHROPIC_API_KEY ekleyip sunucuyu yeniden başlatın'}
        >
          <input type="checkbox" checked={aiEnabled && Boolean(aiAvailable)} disabled={!aiAvailable} onChange={(e) => setAiEnabled(e.target.checked)} />
          yapay zekâ {aiAvailable === false ? '(kapalı)' : ''}
        </label>
      </div>
      <div className="command-presets">
        {COMMAND_PRESETS.map((p) => (
          <button key={p.label} className="chip" title={p.text} disabled={busy} onClick={() => run(p.text)}>
            {p.label}
          </button>
        ))}
      </div>
      {history.length > 0 && (
        <ul className="command-history">
          {history.map((h, i) => (
            <li key={i} className={h.tone}>
              <span className="cmd">› {h.text}</span> <span className="res">{h.result}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
