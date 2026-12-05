// Öneri akışı: Claude'a sor, kuralla denetle, eksikse bir kez daha sor, sorun olursa demoya düş.
import { denetle, bilgiOlustur, EN_FAZLA_ONERI } from "./kural.js";
import { demoYanit } from "./demo.js";

// fn(sinyal) çağrısını en fazla ms milisaniye bekler; süre dolarsa iptal edip hata fırlatır.
function sureli(fn, ms) {
  const ac = new AbortController();
  let zamanlayici;
  const sureDoldu = new Promise((_, reddet) => {
    zamanlayici = setTimeout(() => {
      ac.abort();
      reddet(new Error("süre doldu"));
    }, Math.max(0, ms));
  });
  return Promise.race([fn(ac.signal), sureDoldu]).finally(() => clearTimeout(zamanlayici));
}

function retAciklamasi(reddedilen) {
  const parcalar = [];
  if (reddedilen.dayanak)
    parcalar.push(`${reddedilen.dayanak} öneride dayanak anlatımda birebir geçmiyordu`);
  if (reddedilen.butce) parcalar.push(`${reddedilen.butce} öneri bütçeyi aşıyordu`);
  return parcalar.length ? parcalar.join("; ") + "." : "Yeterli sayıda öneri gelmedi.";
}

// Toplam süre 20 sn sınırının altında bir pay bırakır; ikinci çağrı ancak anlamlı süre kaldıysa yapılır.
const VARSAYILAN = { ilkSure: 18_500, toplamSure: 19_000, ikinciMin: 6_000 };

export function onerOlustur({
  istemci,
  anahtar,
  ilkSure = VARSAYILAN.ilkSure,
  toplamSure = VARSAYILAN.toplamSure,
  ikinciMin = VARSAYILAN.ikinciMin,
} = {}) {
  return async function oner(girdi) {
    if (!anahtar || !istemci) return demoYanit(girdi);
    const basla = Date.now();

    let ilk;
    try {
      ilk = denetle(await sureli((sinyal) => istemci(girdi, { anahtar, sinyal }), ilkSure), girdi);
    } catch {
      return demoYanit(girdi);
    }

    let { oneriler } = ilk;
    const reddedilen = { ...ilk.reddedilen };
    const kalan = toplamSure - (Date.now() - basla);

    if (oneriler.length < EN_FAZLA_ONERI && kalan >= ikinciMin) {
      const eksik = EN_FAZLA_ONERI - oneriler.length;
      const ret = `Önceki yanıtta ${retAciklamasi(reddedilen)} Dayanağı anlatımdan birebir kopyala.`;
      const kabul = oneriler.map((o) => o.ad);
      try {
        const ham = await sureli((sinyal) => istemci(girdi, { anahtar, eksik, ret, kabul, sinyal }), kalan);
        const ikinci = denetle(ham, girdi);
        const adlar = new Set(oneriler.map((o) => o.ad.toLocaleLowerCase("tr")));
        for (const o of ikinci.oneriler) {
          if (oneriler.length >= EN_FAZLA_ONERI) break;
          if (adlar.has(o.ad.toLocaleLowerCase("tr"))) continue;
          adlar.add(o.ad.toLocaleLowerCase("tr"));
          oneriler = [...oneriler, o];
        }
        reddedilen.dayanak += ikinci.reddedilen.dayanak;
        reddedilen.butce += ikinci.reddedilen.butce;
      } catch {
        // Süre doldu ya da hata: elde olanla devam.
      }
    }

    return { mod: "canli", oneriler, bilgi: bilgiOlustur(reddedilen, oneriler.length) };
  };
}

onerOlustur.VARSAYILAN = VARSAYILAN;
