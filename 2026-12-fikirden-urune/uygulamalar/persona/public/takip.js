// Başvuru takibinin saf mantığı (tarayıcı ve testler ortak kullanır).
export const DURUMLAR = ["Gönderdim", "Ses yok", "Mülakat", "Olumsuz"];
export const HATIRLATMA_GUNU = 10;

const GUN = 86_400_000;

export function gunFarki(tarihISO, bugun = new Date()) {
  return Math.floor((bugun.getTime() - new Date(tarihISO).getTime()) / GUN);
}

export function hatirlatmaVarMi(basvuru, bugun = new Date()) {
  return basvuru.durum === "Gönderdim" && gunFarki(basvuru.tarih, bugun) >= HATIRLATMA_GUNU;
}

export function basvuruEkle(liste, sonuc, ilan, bugun = new Date()) {
  const yeni = {
    id: `b${bugun.getTime()}${Math.random().toString(36).slice(2, 6)}`,
    sirket: sonuc.sirket,
    pozisyon: sonuc.pozisyon,
    tarih: bugun.toISOString(),
    durum: "Gönderdim",
    ilan,
    sonuc,
  };
  return [yeni, ...liste];
}

// Sunum için hayali başvurular. "sonuclar" verilirse her başvuruya hazır CV eklenir.
export function ornekBasvurular(bugun = new Date(), sonuclar = {}, ilanlar = []) {
  const kayit = (id, gun, durum) => ({
    id: `ornek-${id}`,
    sirket: sonuclar[id]?.sirket ?? id,
    pozisyon: sonuclar[id]?.pozisyon ?? "Stajyer",
    tarih: new Date(bugun.getTime() - gun * GUN).toISOString(),
    durum,
    ilan: ilanlar.find((i) => i.id === id)?.metin ?? "",
    sonuc: sonuclar[id] ? { ...sonuclar[id], kaynak: "hazir", reddedilen: 0 } : null,
  });
  return [kayit("lojistik", 3, "Gönderdim"), kayit("gida", 12, "Gönderdim"), kayit("otomotiv", 20, "Mülakat")];
}
