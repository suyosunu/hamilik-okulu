// Demo modu: anahtar ya da internet yokken hazır örneklerle yanıt verir.
import { ORNEKLER } from "./ornekler.js";
import { denetle, bilgiOlustur } from "./kural.js";

const sadelestir = (s) => String(s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();

export const CEVRIMDISI_MESAJ = "Şu an çevrimdışıyız, örnek arkadaşlardan biriyle deneyebilirsin.";

export function ornekBul(anlatim) {
  const aranan = sadelestir(anlatim);
  return ORNEKLER.find((o) => sadelestir(o.anlatim) === aranan) ?? null;
}

export function demoYanit({ anlatim, butce }) {
  const ornek = ornekBul(anlatim);
  if (!ornek) {
    return {
      mod: "demo",
      oneriler: [],
      bilgi: { tur: "cevrimdisi", mesaj: CEVRIMDISI_MESAJ },
    };
  }
  // Hazır yanıtlar da aynı kural ve bütçe denetiminden geçer.
  const { oneriler, reddedilen } = denetle(ornek, { anlatim, butce });
  return { mod: "demo", oneriler, bilgi: bilgiOlustur(reddedilen, oneriler.length) };
}
