// Sunumun hata mesajları. Ses başlatılamadığında (ör. ses kartı açılamadı) sahnede ham hata metni ya da adres
// görünmez; yalnızca ne yapılacağını söyleyen kısa bir cümle görünür.

const BASLATMA_HATASI = 'BaslatmaHatasi';

/** Sesin başlatılamadığını bildiren hata; asıl hata `cause` içindedir. */
export function baslatmaHatasi(neden: unknown): Error {
  const e = new Error('Ses başlatılamadı', { cause: neden });
  e.name = BASLATMA_HATASI;
  return e;
}

export const baslatmaHatasiMi = (e: unknown): boolean => e instanceof Error && e.name === BASLATMA_HATASI;

export const BASLATMA_MESAJI = 'Ses başlatılamadı — yedek düğmesini kullan';

/**
 * Ekranda görünecek kısa hata satırı.
 * `calanVar`: hata anında önceki kod hâlâ çalıyor mu (çalmıyorsa "önceki çalmaya devam ediyor" denmez).
 */
export function hataMetni(e: unknown, calanVar: boolean): string {
  if (baslatmaHatasiMi(e)) return BASLATMA_MESAJI;
  const ilkSatir = (e instanceof Error ? e.message : String(e)).split('\n')[0];
  return calanVar ? `Kod çalışmadı, önceki çalmaya devam ediyor: ${ilkSatir}` : `Kod çalışmadı: ${ilkSatir}`;
}
