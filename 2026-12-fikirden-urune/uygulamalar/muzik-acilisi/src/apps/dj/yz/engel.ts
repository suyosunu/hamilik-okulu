import type { AppAction } from '../../../midi/mapping';
import type { YzDurumAdi } from './oynatici';

/**
 * YZ performansı sürerken DJ girdilerinin akıbeti:
 * - 'durdur': transport (PLAY/STOP) performansı kısıp bitirir
 * - 'yoksay': vuruş padleri ve lead tuşları sessizce düşer (parça üstüne ses binmesin)
 * - 'gecir': olduğu gibi işlenir (`leadOff` de geçer, takılı nota kalmasın)
 */
export function yzEngeli(durum: YzDurumAdi, a: AppAction): 'gecir' | 'durdur' | 'yoksay' {
  if (durum !== 'basliyor' && durum !== 'caliyor' && durum !== 'kisiliyor') return 'gecir';
  if (a.kind === 'transport') return 'durdur';
  if (a.kind === 'drumHit' || a.kind === 'lead') return 'yoksay';
  return 'gecir';
}
