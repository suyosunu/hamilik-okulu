// Gönderiyi hazırlar: önce yapay zekâ, kuralı çiğnerse (süre kaldıysa) bir kez daha,
// yine olmazsa şablon. Selma Hanım toplamda en fazla `sureSiniri` kadar bekler.
import { yzMetni } from "./yz.js";
import { denetle } from "./kural.js";
import { sablonMetin } from "./sablon.js";
import { fiyatListesi } from "./menu.js";

export const TOPLAM_SURE = 15_000; // ms: iki denemenin toplamı
const EN_AZ_IKINCI_DENEME = 6_000; // ms: ikinci deneme için kalması gereken süre

function paketle(m, urunler, kaynak, sorunlar) {
  return {
    gonderiMetni: `${m.gonderi}\n${m.etiketler.join(" ")}\n\n${fiyatListesi(urunler)}`,
    hikayeMetni: m.hikaye,
    yalinMetin: m.gonderi,
    kaynak,
    sorunlar,
  };
}

function sureyleSinirla(soz, ms) {
  let zamanlayici;
  const sure = new Promise((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new Error("zaman aşımı")), Math.max(0, ms));
  });
  return Promise.race([soz, sure]).finally(() => clearTimeout(zamanlayici));
}

export async function hazirla({
  dukkan,
  urunler,
  sonMetinler = [],
  client,
  gun = 0,
  sureSiniri = TOPLAM_SURE,
  enAzIkinciDeneme = EN_AZ_IKINCI_DENEME,
}) {
  let sorunlar = [];
  if (client) {
    const bitis = Date.now() + sureSiniri;
    for (let deneme = 1; deneme <= 2; deneme++) {
      const kalan = bitis - Date.now();
      if (deneme > 1 && kalan < enAzIkinciDeneme) break;
      try {
        const m = await sureyleSinirla(yzMetni(client, dukkan, urunler, sonMetinler), kalan);
        const sonuc = denetle(m, urunler, dukkan.tur, dukkan.ad);
        if (sonuc.gecti) return paketle(m, urunler, "yz", []);
        sorunlar = sonuc.sorunlar;
        console.warn(`Kural denetimi (deneme ${deneme}):`, sorunlar.join(" | "));
      } catch (hata) {
        sorunlar = [`Yapay zekâya ulaşılamadı: ${hata.message}`];
        console.warn(sorunlar[0]);
        break;
      }
    }
  }
  return paketle(sablonMetin(dukkan, urunler, gun), urunler, "sablon", sorunlar);
}
