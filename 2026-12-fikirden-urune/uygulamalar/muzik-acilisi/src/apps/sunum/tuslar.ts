export type Eylem = 'ileri' | 'geri' | 'cal' | 'sustur' | 'tamEkran' | null;

/**
 * Tuşu sunum eylemine çevirir.
 * Kod düzenleyicisinin içindeyken yalnızca Ctrl+Enter (çal) ve Escape (sustur) geçerlidir;
 * ok tuşları ve boşluk metinde imleci hareket ettirmelidir.
 */
export function tusEylemi(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }, duzenleyicide: boolean): Eylem {
  // Alt+Ok tarayıcıda geri/ileri demektir; Alt'lı hiçbir tuş sunum eylemi değildir
  if (e.altKey) return null;
  const kisayol = e.ctrlKey || e.metaKey;
  if (e.key === 'Enter' && kisayol) return 'cal';
  if (e.key === 'Escape') return 'sustur';
  if (duzenleyicide || kisayol) return null;
  switch (e.key) {
    case 'ArrowRight':
    case 'PageDown':
    case ' ':
      return 'ileri';
    case 'ArrowLeft':
    case 'PageUp':
      return 'geri';
    case 'f':
    case 'F':
      return 'tamEkran';
    default:
      return null;
  }
}

/**
 * Sayfayı yenileyen tuşlar: F5 (Shift/Ctrl ile de) ve Ctrl/Cmd+R. Sunum bunları engeller: kumandaların
 * "slayt gösterisi" düğmesi F5 gönderir, yenileme desteyi başa sarar ve sesi keser.
 */
export function yenilemeTusu(e: { key: string; ctrlKey: boolean; metaKey: boolean }): boolean {
  if (e.key === 'F5') return true;
  return (e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R');
}
