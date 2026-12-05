import { parse } from '@strudel/mini/krill-parser.js';
import type { Channel } from './song';

export const MAX_PATTERN_LENGTH = 200;
export const MAX_TEMPLATE_LENGTH = 2000;
/** *, !, @, / ve (…) içindeki sayılar için üst sınır: devasa tekrarlar sekmeyi dondurur */
export const MAX_REPEAT = 64;

/** Desen alanlarının Türkçe etiketleri */
export const PATTERN_LABELS: Record<string, string> = {
  notes: 'Notalar',
  chords: 'Akor ilerleyişi',
  rhythm: 'Ritim',
};

/** Knob/menü yer tutucularının ne işe yaradığı (kod düzenleyici uyarıları için) */
export const PLACEHOLDER_LABELS: Record<string, string> = {
  filter: 'Filtre knob\'u',
  delay: 'Delay knob\'u',
  fm: 'FM knob\'u',
  detune: 'Detune knob\'u',
  attack: 'Atak ayarı',
  duck: 'Duck (sidechain) knob\'u',
  gain: 'Ses fader\'ı',
  sound: 'Ses menüsü',
  transpose: 'Ton (transpoze)',
};

/**
 * Deseni Strudel'in mini-notation ayrıştırıcısıyla doğrular. Geçerliyse null, değilse Türkçe hata mesajı.
 * Tırnak ve ters bölü yasak: desen koda "..." içinde yerleşir, dışına taşamasın.
 */
export function validatePattern(value: string): string | null {
  if (!value.trim()) return 'Desen boş olamaz';
  if (value.length > MAX_PATTERN_LENGTH) return `Desen en fazla ${MAX_PATTERN_LENGTH} karakter olabilir`;
  if (/["'`\\]/.test(value)) return 'Desende tırnak işareti ya da ters bölü kullanılamaz';
  if (/[\u0000-\u001f\u007f]/.test(value)) return 'Desende satır sonu ya da kontrol karakteri kullanılamaz';
  const repeats = [...value.matchAll(/[*!@/]\s*(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
  const euclid = [...value.matchAll(/\(([^)]*)\)/g)].flatMap((m) => (m[1].match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
  if ([...repeats, ...euclid].some((n) => n > MAX_REPEAT)) return `Tekrar sayıları en fazla ${MAX_REPEAT} olabilir (çok büyük değerler sayfayı dondurur)`;
  try {
    parse(`"${value}"`);
    return null;
  } catch {
    return 'Desen okunamadı (parantezleri ve sözdizimini kontrol et)';
  }
}

const placeholdersIn = (template: string) => [...new Set([...template.matchAll(/\{([a-z_]+)\}/gi)].map((m) => m[1]))];

/** Kanal şablonunda kullanılabilecek yer tutucular */
export function allowedPlaceholders(ch: Channel): string[] {
  return ['transpose', 'sound', ...Object.keys(ch.params), ...Object.keys(ch.patterns).map((n) => `p_${n}`)];
}

/**
 * Düzenlenmiş şablonu kontrol eder:
 * - unknown: kanalın tanımadığı yer tutucular (şablon reddedilir)
 * - missing: varsayılan şablonda olup düzenlenmişte olmayan kontroller (uyarı: o knob/menü artık etki etmez)
 */
export function checkTemplate(template: string, ch: Channel): { unknown: string[]; missing: string[] } {
  const used = placeholdersIn(template);
  const allowed = allowedPlaceholders(ch);
  return {
    unknown: used.filter((p) => !allowed.includes(p)),
    missing: placeholdersIn(ch.template).filter((p) => !used.includes(p)),
  };
}
