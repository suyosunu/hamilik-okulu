// Dokunmatik ekranda yanlış basmayı azaltan saf davranışlar (React'ten bağımsız, test edilebilir).

/**
 * Bu boyuttan büyük temaslar avuç içi sayılır ve yok sayılır (px). Parmak ucu iOS'ta 20–45 px bildirilebilir,
 * avuç içi çok daha büyüktür; parmakları yutmamak için geniş tutuldu. iPad'de denenerek ayarlanır.
 */
export const PALM_PX = 70;

export function isPalm(e: { width: number; height: number }): boolean {
  return e.width > PALM_PX || e.height > PALM_PX;
}

/**
 * "Parmak kalkınca tetikle": düğme yalnızca aynı parmak basıp düğmeden ayrılmadan kalkarsa çalışır.
 * Yanlış düğmeye basıldığı fark edilirse parmak kaydırılarak iptal edilir.
 */
export function createTapTracker() {
  let active: number | null = null;
  return {
    down(pointerId: number) { active = pointerId; },
    leave(pointerId: number) { if (active === pointerId) active = null; },
    cancel(pointerId: number) { if (active === pointerId) active = null; },
    up(pointerId: number): boolean {
      const fire = active === pointerId;
      active = null;
      return fire;
    },
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Göreli fader: değer parmağın dikey hareketi kadar değişir (fader boyu = 0..1) */
export function dragValue(start: number, startY: number, y: number, trackHeight: number): number {
  return clamp01(start + (startY - y) / trackHeight);
}

/** Bırakınca gönderilen değer, bilgisayardan onayı gelene kadar (en fazla bu süre) gösterilir */
export const FADER_HOLD_MS = 1000;

/**
 * Fader'ın sürükleme durumu: dokunmak değeri değiştirmez; sürüklerken dışarıdan gelen değer gösterilmez.
 * Bırakınca da, bilgisayardan aynı değer dönene kadar fader eski değere geri zıplamaz.
 */
export function createFaderState() {
  let drag: { start: number; startY: number; h: number; value: number; moved: boolean } | null = null;
  let held: { value: number; until: number } | null = null;
  return {
    begin(value: number, y: number, h: number) {
      held = null;
      drag = { start: value, startY: y, h: Math.max(1, h), value, moved: false };
    },
    move(y: number): number | null {
      if (!drag) return null;
      drag.value = dragValue(drag.start, drag.startY, y, drag.h);
      drag.moved = true;
      return drag.value;
    },
    end(now = Date.now()) {
      if (drag?.moved) held = { value: drag.value, until: now + FADER_HOLD_MS };
      drag = null;
    },
    dragging: () => drag !== null,
    shown(external: number, now = Date.now()): number {
      if (drag) return drag.value;
      if (held && (Math.abs(external - held.value) < 0.005 || now > held.until)) held = null;
      return held ? held.value : external;
    },
  };
}

/** BPM tuş takımı: en fazla 3 hane, başta sıfır yok, ⌫ siler */
export function pressBpmKey(draft: string, key: string): string {
  if (key === '⌫') return draft.slice(0, -1);
  if (!/^\d$/.test(key) || draft.length >= 3 || (draft === '' && key === '0')) return draft;
  return draft + key;
}

export function bpmValid(draft: string): boolean {
  const n = Number(draft);
  return draft !== '' && Number.isInteger(n) && n >= 60 && n <= 200;
}
