import { useEffect, useState } from 'react';
import type { Target } from '../../midi/mapping';
import { ChannelStrip, type LearnProps } from './components/ChannelStrip';
import { CodeEditor } from './components/CodeEditor';
import { CodePanel } from './components/CodePanel';
import { CommandPanel } from './components/CommandPanel';
import { KeyPanel } from './components/KeyPanel';
import { MidiPanel, MidiStatusBadge } from './components/MidiPanel';
import { RemotePanel } from './components/RemotePanel';
import { SceneBar } from './components/SceneBar';
import { TopBar } from './components/TopBar';
import { keyToAction } from './shortcuts';
import { useDjController } from './useDjController';
import { useMidi } from './useMidi';
import { useRemoteHost } from './useRemoteHost';
import { YzSahne } from './yz/YzSahne';
import './dj.css';

export function App() {
  const dj = useDjController();
  const midi = useMidi(dj.dispatch, dj.keyMode, dj.state.root);
  const remote = useRemoteHost(dj);
  const [learnMode, setLearnMode] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const editingChannel = dj.state.channels.find((c) => c.id === editing);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = keyToAction(e);
      if (!action) return;
      e.preventDefault();
      dj.dispatch(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dj.dispatch]);

  const onPick = learnMode ? (t: Target) => midi.startLearn(t) : null;
  const learn: LearnProps = { learning: midi.learning, onPick };
  const toggleLearn = () => {
    if (learnMode) midi.cancelLearn();
    setLearnMode(!learnMode);
  };

  return (
    <div className="dj">
      <TopBar dj={dj} onPick={onPick} learning={midi.learning} midiSlot={<><RemotePanel remote={remote} /><MidiStatusBadge status={midi.status} device={midi.device} /></>} />
      <SceneBar dj={dj} onPick={onPick} />
      <section className="strips">
        {dj.state.channels.map((ch, i) => (
          <ChannelStrip key={ch.id} ch={ch} index={i} dj={dj} learn={learn} onEditCode={() => setEditing(ch.id)} />
        ))}
        <div className="strip master">
          <div className="strip-name">Master</div>
          {(['filter', 'gain'] as const).map((k) => {
            const target: Target = { t: 'master', key: k };
            const isLearning = midi.learning?.t === 'master' && midi.learning.key === k;
            return (
              <label
                key={k}
                className={`param ${isLearning ? 'learning' : ''}`}
                onClickCapture={(e) => {
                  if (onPick) {
                    e.preventDefault();
                    onPick(target);
                  }
                }}
              >
                <span>{k === 'gain' ? 'ses' : 'filtre'}</span>
                <input
                  type="range" min={0} max={1} step={0.01} value={dj.state.master[k]}
                  onChange={(e) => dj.dispatch({ kind: 'song', action: { type: 'setMaster', key: k, value: Number(e.target.value) }, when: 'now' })}
                />
                <output>{dj.state.master[k].toFixed(2)}</output>
              </label>
            );
          })}
        </div>
      </section>
      {editingChannel && <CodeEditor key={`${dj.state.genre}-${editingChannel.id}`} ch={editingChannel} dj={dj} onClose={() => setEditing(null)} />}
      <KeyPanel dj={dj} activeNotes={midi.activeNotes} onPick={onPick} learning={midi.learning} />
      <MidiPanel
        log={midi.log}
        learnMode={learnMode}
        learningSomething={midi.learning !== null}
        onToggleLearn={toggleLearn}
        onReset={midi.resetMapping}
      />
      <CommandPanel dj={dj} />
      <CodePanel code={dj.code} error={dj.error} />
      {/* "YZ sahnede" tam ekran katmanı; açıkken Esc'i kendisi yakalar (DJ kısayollarına ulaşmaz) */}
      <YzSahne yz={dj.yz} djCaliyor={dj.playing} />
    </div>
  );
}
