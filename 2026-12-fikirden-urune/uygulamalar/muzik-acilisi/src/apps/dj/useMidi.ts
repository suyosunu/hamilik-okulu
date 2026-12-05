import { useCallback, useEffect, useRef, useState } from 'react';
import { controlOf, followKeyboardChannel, isTriggerTarget, learn, loadMapping, resolveAction, saveMapping, type AppAction, type KeyMode, type Mapping, type Target } from '../../midi/mapping';
import { appendLog } from '../../midi/log';
import { connectMidi, type MidiMsg, type MidiStatus } from '../../midi/midi';
import { MINILAB3_DEFAULT, MINILAB3_KEYS_CHANNEL, MINILAB3_LEGACY, MINILAB3_PADS_CHANNEL } from '../../midi/minilab3';

const LOG_SIZE = 20;

const safeStorage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function useMidi(dispatch: (a: AppAction) => void, keyMode: KeyMode, root = 7) {
  const [status, setStatus] = useState<MidiStatus | 'connecting'>('connecting');
  const [device, setDevice] = useState<string | undefined>();
  const [log, setLog] = useState<MidiMsg[]>([]);
  const [learning, setLearning] = useState<Target | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [mapping, setMapping] = useState<Mapping>(() => {
    const s = safeStorage();
    return s ? loadMapping(s, MINILAB3_DEFAULT, MINILAB3_LEGACY) : MINILAB3_DEFAULT;
  });

  // MIDI callback'i bir kez bağlanır; güncel değerleri ref'lerden okur.
  const live = useRef({ dispatch, keyMode, mapping, learning, root });
  live.current = { dispatch, keyMode, mapping, learning, root };

  const persist = (m: Mapping) => {
    setMapping(m);
    const s = safeStorage();
    if (s) {
      try { saveMapping(s, m); } catch { /* depolama dolu/kapalı: eşleşme bu oturumda geçerli */ }
    }
  };

  useEffect(() => {
    let disconnect = () => {};
    let cancelled = false;
    void connectMidi({
      onStatus: (s, name) => { setStatus(s); setDevice(name); },
      onMessage: (raw) => {
        setLog((l) => appendLog(l, raw, LOG_SIZE));
        const m = followKeyboardChannel(raw, live.current.mapping, MINILAB3_PADS_CHANNEL, MINILAB3_KEYS_CHANNEL);
        if (m.channel === MINILAB3_KEYS_CHANNEL && (m.type === 'noteon' || m.type === 'noteoff')) {
          setActiveNotes((prev) => {
            const next = new Set(prev);
            if (m.type === 'noteon') next.add(m.number); else next.delete(m.number);
            return next;
          });
        }
        const { learning: target, mapping: map, keyMode: mode, dispatch: send, root: key } = live.current;
        if (target) {
          if (m.type === 'noteoff') return;
          // Şeride yanlışlıkla dokunmak bir pad hedefini ele geçirmesin
          if (m.type === 'pitchbend' && isTriggerTarget(target)) return;
          persist(learn(map, controlOf(m), target));
          setLearning(null);
          return;
        }
        const action = resolveAction(m, map, mode, MINILAB3_KEYS_CHANNEL, key);
        if (action) send(action);
      },
    }).then((d) => {
      if (cancelled) d(); else disconnect = d;
    });
    return () => { cancelled = true; disconnect(); };
  }, []);

  const startLearn = useCallback((t: Target) => setLearning(t), []);
  const cancelLearn = useCallback(() => setLearning(null), []);
  const resetMapping = useCallback(() => persist(MINILAB3_DEFAULT), []);

  return { status, device, log, learning, activeNotes, mapping, startLearn, cancelLearn, resetMapping };
}
