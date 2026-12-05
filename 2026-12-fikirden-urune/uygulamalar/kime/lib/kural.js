// Kime?'nin temel kuralı: her öneri, öğrencinin yazdığı metinden birebir bir alıntıya dayanır.
// Ek kural: hiçbir öneri bütçeyi aşmaz. Bu denetimler yanıt tarayıcıya gitmeden önce uygulanır.

export const MOTIFLER = ["kahve", "kitap", "muzik", "doga", "oyun", "spor", "evcil", "mutfak", "sanat", "film"];
export const NEREDEN = ["dukkan", "kargo", "kendin-yap"];
export const EN_AZ_KELIME = 3;
export const EN_FAZLA_ONERI = 3;
export const KART_MESAJ_MAKS = 200;

// Karşılaştırma için sadeleştirir: Unicode NFC, Türkçe küçük harf, kesme işareti silinir,
// harf ya da rakam olmayan her şey (tırnak, noktalama, sembol, boşluk) tek boşluğa döner.
export function normalize(s) {
  return String(s ?? "")
    .normalize("NFC")
    .toLocaleLowerCase("tr")
    .replace(/['’‘`´′]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function dayanakGecerli(dayanak, anlatim) {
  if (typeof dayanak !== "string") return false;
  const d = normalize(dayanak);
  if (!d || d.split(" ").length < EN_AZ_KELIME) return false;
  // Kelime sınırlarında eşleşmeli: kelime ortasından kesilmiş parçalar sayılmaz.
  return ` ${normalize(anlatim)} `.includes(` ${d} `);
}

export function butceUygun(oneri, butce) {
  const { fiyatMin, fiyatMax } = oneri ?? {};
  if (typeof fiyatMin !== "number" || typeof fiyatMax !== "number") return false;
  if (!Number.isFinite(fiyatMin) || !Number.isFinite(fiyatMax)) return false;
  return fiyatMin >= 0 && fiyatMin <= fiyatMax && fiyatMax <= butce;
}

const doluMetin = (s) => typeof s === "string" && s.trim().length > 0;

function bicimDogru(o) {
  return o && doluMetin(o.ad) && doluMetin(o.neden) && NEREDEN.includes(o.nereden);
}

export function denetle(ham, { anlatim, butce }) {
  const reddedilen = { dayanak: 0, butce: 0 };
  const oneriler = [];
  for (const o of Array.isArray(ham?.oneriler) ? ham.oneriler : []) {
    if (!bicimDogru(o)) continue;
    if (!dayanakGecerli(o.dayanak, anlatim)) {
      reddedilen.dayanak++;
      continue;
    }
    if (!butceUygun(o, butce)) {
      reddedilen.butce++;
      continue;
    }
    if (oneriler.length < EN_FAZLA_ONERI) {
      const { ad, neden, dayanak, fiyatMin, fiyatMax, nereden } = o;
      oneriler.push({
        ad: ad.trim(),
        neden: neden.trim(),
        dayanak: dayanak.trim(),
        fiyatMin,
        fiyatMax,
        nereden,
        kart: kartDenetle(o.kart),
      });
    }
  }
  return { oneriler, reddedilen };
}

// Her önerinin kartı, o önerinin denetimden geçmiş dayanağına bağlıdır;
// burada yalnızca motif ve mesaj biçimi denetlenir.
function kartDenetle(k) {
  const kart = k && typeof k === "object" ? k : {};
  const motif = MOTIFLER.includes(kart.motif) ? kart.motif : "kahve";
  const mesajGecerli = doluMetin(kart.mesaj) && kart.mesaj.trim().length <= KART_MESAJ_MAKS;
  return { motif, mesaj: mesajGecerli ? kart.mesaj.trim() : null };
}

export const MESAJLAR = {
  dayanak: "Onu biraz daha anlatır mısın? Bir alışkanlığı ya da ortak bir anınız iyi olur.",
  butce: "Bu bütçeye uyan bir şey bulamadım. Bütçeyi biraz artırır mısın?",
};

export function bilgiOlustur(reddedilen, oneriSayisi) {
  if (oneriSayisi > 0) return null;
  const tur = reddedilen.butce > reddedilen.dayanak ? "butce" : "dayanak";
  return { tur, mesaj: MESAJLAR[tur] };
}
