import type { YzDurum } from './oynatici';

/**
 * "🤖 YZ" düğmesinin yanında kısa, sakin bir hata satırı. Oynatıcı başarısız başlatmayı
 * 'bos' durumunda `hata` ile bitirir; tam ekran katman o sırada kapalıdır, mesaj burada görünür.
 * Sonraki `baslat` hatayı temizler, satır kaybolur.
 */
export function YzHata({ durum }: { durum: YzDurum }) {
  if (durum.durum !== 'bos' || !durum.hata) return null;
  return <span className="yz-hata-satir" role="status">{durum.hata}</span>;
}
