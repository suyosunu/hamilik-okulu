import { useState } from 'react';
import { InfoStrip } from './components/InfoStrip';
import { MainScreen, type SheetId } from './components/MainScreen';
import { BpmSheet, GenreSheet, MixerSheet, PatternsSheet, SoundsSheet } from './components/Sheets';
import { Tap } from './components/Tap';
import { useRemoteLink } from './useRemoteLink';
import './remote.css';

const HINTS_KEY = 'musicai.remote.hints';
type HintId = 'home' | 'lock';

const loadHints = (): Record<string, boolean> => {
  try { return JSON.parse(localStorage.getItem(HINTS_KEY) ?? '{}') as Record<string, boolean>; } catch { return {}; }
};

const standalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;

const HINT_TEXT: Record<HintId, string> = {
  home: 'Tam ekran için: Safari\'de Paylaş → Ana Ekrana Ekle. Sonra kumandayı ana ekrandaki simgeden açın.',
  lock: 'Ekran kararmasın: Ayarlar → Ekran ve Parlaklık → Otomatik Kilit → Hiçbir Zaman. Yanlışlıkla uygulamadan çıkmamak için Rehberli Erişim\'i de kullanabilirsiniz (Ayarlar → Erişilebilirlik).',
};

/** Bir kez gösterilen ipucu kartları */
function Hints() {
  const [seen, setSeen] = useState(loadHints);
  const next = (['home', 'lock'] as HintId[]).find((h) => !seen[h] && !(h === 'home' && standalone()));
  if (!next) return null;
  const dismiss = () => {
    const s = { ...seen, [next]: true };
    setSeen(s);
    try { localStorage.setItem(HINTS_KEY, JSON.stringify(s)); } catch { /* yoksay */ }
  };
  return (
    <div className="hint">
      <span>{HINT_TEXT[next]}</span>
      <Tap onTap={dismiss}>Tamam</Tap>
    </div>
  );
}

export function RemoteApp() {
  const { state, status, send } = useRemoteLink();
  const [sheet, setSheet] = useState<SheetId | null>(null);
  const close = () => setSheet(null);

  if (!state) {
    return (
      <div className="remote">
        <div className="overlay">
          <p>{status === 'closed' ? 'Bağlantı yok, yeniden deneniyor…' : 'Bağlanıyor…'}</p>
          <small>Bilgisayarda DJ sayfası açık ve 📱 iPad özelliği açık olmalı. iPad aynı Wi-Fi'da olmalı.</small>
        </div>
      </div>
    );
  }

  const props = { state, send, close };
  return (
    <div className="remote">
      <InfoStrip state={state} status={status} />
      <Hints />
      {sheet === null && <MainScreen state={state} send={send} open={setSheet} />}
      {sheet === 'genre' && <GenreSheet {...props} />}
      {sheet === 'sounds' && <SoundsSheet {...props} />}
      {sheet === 'patterns' && <PatternsSheet {...props} />}
      {sheet === 'mixer' && <MixerSheet {...props} />}
      {sheet === 'bpm' && <BpmSheet {...props} />}
      {status !== 'open' && (
        <div className="overlay">
          <p>Bağlantı koptu, yeniden bağlanıyor…</p>
          <small>Müzik bilgisayarda çalmaya devam ediyor. Bilgisayarda 📱 iPad özelliğinin açık olduğundan emin olun.</small>
        </div>
      )}
    </div>
  );
}
