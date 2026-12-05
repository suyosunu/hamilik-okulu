import { denetle, eksikleriBul } from "./denetim.js";

/** Orijinal CV'yi değiştirmeden Sonuc satırlarına çevirir. */
export function degismemisCv(cv) {
  return String(cv)
    .split(/\r?\n/)
    .map((metin) => ({ metin, degisti: false, neden: "" }));
}

/**
 * Yedek sonuç: CV olduğu gibi kalır, eksikleri sözlükle kod bulur.
 * Uydurma içeremez, çünkü yalnızca kullanıcının kendi metnini gösterir.
 */
export function yedekSonuc({ cv, ilan }, not) {
  return {
    kaynak: "yedek",
    not,
    sirket: "",
    pozisyon: "",
    cv: degismemisCv(cv),
    eksikler: eksikleriBul(cv, ilan),
    onYazi: null,
  };
}

/** Son kapı: denetimden geçmeyen hiçbir sonuç kullanıcıya gitmez. */
export function sonKapi(sonuc, girdi) {
  const r = denetle(sonuc, girdi.cv, girdi.ilan);
  if (r.gecti) return sonuc;
  return yedekSonuc(
    girdi,
    `Uyarlama, "uydurmaz" kuralını geçemedi (${r.yasakAdlar.join(", ")}). CV'n olduğu gibi gösteriliyor.`
  );
}
