// Uyarlamanın tek giriş noktası. Hangi yoldan gelirse gelsin sonuç kural denetiminden geçer
// ve ekran hiçbir koşulda boş kalmaz.
import { claudeIleUyarla } from "./claude.js";
import { yerelEslestir } from "./eslestir.js";
import { denetle } from "./kural.js";
import { HAZIR_SONUCLAR } from "./hazirSonuclar.js";

function demo(profil, ilan, ilanId) {
  const hazir = profil.ornek === true ? HAZIR_SONUCLAR[ilanId] : undefined;
  if (hazir) return denetle(profil, { ...hazir, kaynak: "hazir" }, ilan);
  return denetle(profil, yerelEslestir(profil, ilan), ilan);
}

export async function uyarla(profil, ilan, { anahtar = null, ilanId = null, cagir = claudeIleUyarla } = {}) {
  if (!anahtar) return demo(profil, ilan, ilanId);
  try {
    const sonuc = denetle(profil, { ...(await cagir(profil, ilan, anahtar)), kaynak: "claude" }, ilan);
    if (sonuc.maddeler.length > 0) return sonuc;
    console.warn("Yapay zekâ geçerli madde döndürmedi; demo moduna geçildi.");
  } catch (hata) {
    console.warn(`Yapay zekâ çağrısı başarısız (${hata?.name ?? "Hata"}); demo moduna geçildi.`);
  }
  return demo(profil, ilan, ilanId);
}
