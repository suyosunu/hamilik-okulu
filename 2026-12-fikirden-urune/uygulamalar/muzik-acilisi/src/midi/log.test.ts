import { expect, test } from 'vitest';
import { appendLog } from './log';
import type { MidiMsg } from './midi';

const pb = (value: number): MidiMsg => ({ type: 'pitchbend', channel: 0, number: 0, value });
const cc = (number: number, value: number): MidiMsg => ({ type: 'cc', channel: 0, number, value });
const note: MidiMsg = { type: 'noteon', channel: 9, number: 36, value: 100 };

test('a stream from the same continuous control updates one row instead of flooding the log', () => {
  let log: MidiMsg[] = [];
  for (let v = 0; v < 50; v++) log = appendLog(log, pb(v * 100), 20);
  expect(log).toEqual([pb(4900)]);
  log = appendLog(log, cc(74, 10), 20);
  log = appendLog(log, cc(74, 11), 20);
  expect(log).toEqual([cc(74, 11), pb(4900)]);
});

test('notes always get their own row and the log is capped', () => {
  let log: MidiMsg[] = [];
  for (let i = 0; i < 30; i++) log = appendLog(log, note, 20);
  expect(log).toHaveLength(20);
});
