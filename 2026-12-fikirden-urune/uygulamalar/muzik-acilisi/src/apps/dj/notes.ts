// Solfej (Do-Re-Mi) nota isimleri; perde sınıfı 0 = Do.
export const NOTE_NAMES_TR = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

const pitchClass = (n: number) => ((n % 12) + 12) % 12;

export const noteName = (midi: number) => NOTE_NAMES_TR[pitchClass(midi)];
/** `root`: türün ton perde sınıfı (varsayılan 7 = Sol) */
export const tonicName = (transpose: number, root = 7) => NOTE_NAMES_TR[pitchClass(root + transpose)];
export const isTonicKey = (midi: number, transpose: number, root = 7) => pitchClass(midi) === pitchClass(root + transpose);
