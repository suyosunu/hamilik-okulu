// Tarayıcıdan gelen profili güvenli bir biçime sokar (eksik ya da bozuk alanlar çökertmesin).
const yazi = (x, n) => (typeof x === "string" ? x.trim().slice(0, n) : "");

export function profilTemizle(p) {
  const kimlik = Object.fromEntries(
    ["ad", "okul", "bolum", "sinif", "eposta", "telefon"].map((k) => [k, yazi(p?.kimlik?.[k], 120)])
  );
  const maddeler = (Array.isArray(p?.maddeler) ? p.maddeler : [])
    .map((m) => ({ id: yazi(m?.id, 40), tur: yazi(m?.tur, 20), baslik: yazi(m?.baslik, 120), aciklama: yazi(m?.aciklama, 400) }))
    .filter((m) => m.id && (m.baslik || m.aciklama))
    .slice(0, 60);
  return { ornek: p?.ornek === true, kimlik, maddeler };
}
