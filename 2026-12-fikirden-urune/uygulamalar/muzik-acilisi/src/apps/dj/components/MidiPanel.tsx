import type { MidiMsg, MidiStatus } from '../../../midi/midi';

const STATUS_TEXT: Record<MidiStatus | 'connecting', string> = {
  connecting: 'MIDI: bağlanıyor…',
  unsupported: 'Bu tarayıcı Web MIDI desteklemiyor — Chrome/Edge kullanın',
  denied: 'MIDI izni reddedildi',
  'no-device': 'MIDI: cihaz yok',
  connected: 'MIDI: ●',
};

export function MidiStatusBadge({ status, device }: { status: MidiStatus | 'connecting'; device?: string }) {
  const bad = status === 'unsupported' || status === 'denied';
  return (
    <span className={`midi-status ${status}`} style={bad ? { color: 'var(--err)' } : undefined}>
      {STATUS_TEXT[status]}{status === 'connected' && device ? ` ${device}` : ''}
    </span>
  );
}

export function MidiPanel(props: {
  log: MidiMsg[];
  learnMode: boolean;
  learningSomething: boolean;
  onToggleLearn(): void;
  onReset(): void;
}) {
  return (
    <details className="codepanel midipanel">
      <summary>MIDI Monitör / Learn ▼</summary>
      <div className="midi-actions">
        <button className={props.learnMode ? 'toggle on' : 'toggle'} onClick={props.onToggleLearn}>
          {props.learnMode ? 'MIDI Learn: AÇIK' : 'MIDI Learn'}
        </button>
        <button onClick={props.onReset}>Varsayılana dön</button>
        {props.learnMode && (
          <span className="pending">
            {props.learningSomething
              ? 'Şimdi MiniLab üzerinde bir pad/knob/fader oynat…'
              : 'Ekranda eşlemek istediğin kontrole tıkla (PLAY, ON/OFF, slider, sahne veya tuş modu)'}
          </span>
        )}
      </div>
      <table className="midilog">
        <thead><tr><th>tip</th><th>kanal</th><th>no</th><th>değer</th></tr></thead>
        <tbody>
          {props.log.map((m, i) => (
            <tr key={i}><td>{m.type}</td><td>{m.channel + 1}</td><td>{m.number}</td><td>{m.value}</td></tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
