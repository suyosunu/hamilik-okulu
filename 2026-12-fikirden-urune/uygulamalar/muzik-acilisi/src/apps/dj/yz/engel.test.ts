import { describe, expect, it } from 'vitest';
import type { AppAction } from '../../../midi/mapping';
import { yzEngeli } from './engel';
import type { YzDurumAdi } from './oynatici';

const eylemler: Record<string, AppAction> = {
  transport: { kind: 'transport', op: 'toggle' },
  drumHit: { kind: 'drumHit', pad: 'kick', velocity: 100 },
  lead: { kind: 'lead', midi: 60, velocity: 100 },
  leadOff: { kind: 'leadOff', midi: 60 },
  song: { kind: 'song', action: { type: 'setBpm', bpm: 130 }, when: 'now' },
};

describe('yzEngeli', () => {
  for (const durum of ['basliyor', 'caliyor', 'kisiliyor'] as YzDurumAdi[]) {
    it(`${durum}: transport durdurur, vuruş ve lead yok sayılır, gerisi geçer`, () => {
      expect(yzEngeli(durum, eylemler.transport)).toBe('durdur');
      expect(yzEngeli(durum, eylemler.drumHit)).toBe('yoksay');
      expect(yzEngeli(durum, eylemler.lead)).toBe('yoksay');
      expect(yzEngeli(durum, eylemler.leadOff)).toBe('gecir');
      expect(yzEngeli(durum, eylemler.song)).toBe('gecir');
    });
  }
  for (const durum of ['bos', 'bitti'] as YzDurumAdi[]) {
    it(`${durum}: her şey geçer`, () => {
      for (const a of Object.values(eylemler)) expect(yzEngeli(durum, a)).toBe('gecir');
    });
  }
});
