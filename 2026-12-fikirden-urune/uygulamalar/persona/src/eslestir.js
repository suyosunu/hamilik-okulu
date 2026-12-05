// Yapay zekâ olmadan çalışan yerel eşleştirme: profil maddelerini seçer ve sıralar, metni değiştirmez.
import { kokler, kucuk, terimGeciyor } from "./metin.js";
import { BECERI_SOZLUGU, eksikOnerisi } from "./sozluk.js";

const EN_FAZLA_MADDE = 8;

export function baslikBilgisi(ilan) {
  const satirlar = String(ilan ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const alan = (ad) => {
    const s = satirlar.find((x) => x.toLocaleLowerCase("tr").startsWith(ad + ":"));
    return s ? s.slice(ad.length + 1).trim() : "";
  };
  const ilk = (satirlar[0] ?? "").slice(0, 40);
  return { sirket: alan("şirket") || ilk || "İsimsiz ilan", pozisyon: alan("pozisyon") || "Staj" };
}

export function profilMetni(madde) {
  return `${madde.baslik} ${madde.aciklama}`;
}

// Öğrencinin kendi cümlesi; adı açıklamada geçmiyorsa başa eklenir ("Excel: Pivot tablo…").
export function orijinalMetin(madde) {
  return kucuk(madde.aciklama).includes(kucuk(madde.baslik))
    ? madde.aciklama
    : `${madde.baslik}: ${madde.aciklama}`;
}

export function yerelEslestir(profil, ilan) {
  const ilanKokleri = kokler(ilan);
  const puanli = profil.maddeler.map((m, sira) => {
    let puan = 0;
    for (const k of kokler(profilMetni(m))) if (ilanKokleri.has(k)) puan++;
    return { m, sira, puan };
  });
  puanli.sort((a, b) => b.puan - a.puan || a.sira - b.sira);

  const tumProfil = profil.maddeler.map(profilMetni).join(" ");
  const eksikler = BECERI_SOZLUGU
    .filter((t) => terimGeciyor(ilan, t) && !terimGeciyor(tumProfil, t))
    .map((t) => ({ konu: t, oneri: eksikOnerisi(t) }));

  return {
    ...baslikBilgisi(ilan),
    maddeler: puanli.slice(0, EN_FAZLA_MADDE).map(({ m }) => ({ profilId: m.id, metin: orijinalMetin(m) })),
    eksikler,
    kaynak: "yerel",
    reddedilen: 0,
  };
}
