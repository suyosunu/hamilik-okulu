import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anahtariBul } from "./anahtar.js";
import { denetle } from "./denetim.js";
import { ornekEslesmesi, demoSonucu } from "./ornekler.js";
import { yedekSonuc } from "./yedek.js";

export const MODEL = "claude-opus-5-5";
const ZAMAN_ASIMI_MS = 60_000;

const CiktiSemasi = z.object({
  sirket: z.string(),
  pozisyon: z.string(),
  cv: z.array(z.object({ metin: z.string(), degisti: z.boolean(), neden: z.string() })),
  eksikler: z.array(z.object({ beceri: z.string(), oneri: z.string() })),
  onYazi: z.string(),
});

const TALIMAT = `Sen Uyar'sın: staj arayan üniversite öğrencilerinin CV'sini başvurdukları ilana göre uyarlarsın.

TEMEL KURAL: CV'de olmayan hiçbir şeyi uydurmazsın.
- CV'ye orijinal CV'de olmayan beceri, araç, program, dil, şirket, okul, unvan, tarih ya da sayı EKLEME.
- İlandaki şirket, ürün ya da araç adlarını CV'ye yazma. İlan bir beceri istiyorsa ve CV'de yoksa onu yalnızca "eksikler" listesine koy.
- Bu kural kodla da denetlenir: kuralı çiğneyen sonuç öğrenciye hiç gösterilmez.

NE YAPARSIN:
- Var olanı ilana göre yeniden düzenle: bölümlerin ve maddelerin sırasını ilana göre değiştir, maddeleri ilanın diliyle yeniden ifade et, ilgili olanı öne çıkar.
- İstersen ikinci satıra CV'deki gerçeklerden kurulmuş tek satırlık bir ilgi cümlesi ekleyebilirsin.
- Uyarlanmış CV orijinalinden açıkça ayırt edilebilmeli; ama her değişiklik CV'deki bir gerçeğe dayanmalı.
- CV'nin dilini koru (Türkçe CV Türkçe kalır).

ÇIKTI:
- cv: uyarlanmış CV'nin TÜM satırları, sırayla, boş satırlar dahil. Yeni yazılan ya da yeri değişen satırda degisti=true ve "neden" alanında bunun ilandaki hangi beklentiye bağlandığını tek kısa Türkçe cümleyle açıkla. Değişmeyen satırda degisti=false, neden="".
- eksikler: ilanın açıkça isteyip CV'de görünmeyen en fazla 5 şey. Her biri ilana özgü olsun (genel geçer "iletişim becerini geliştir" gibi maddeler yazma). "oneri" alanında öğrenciye ne yapabileceğini söyle: gerçekten varsa nasıl eklesin, yoksa ne yapabilir.
- sirket ve pozisyon: ilandaki şirket adı ve pozisyon adı.
- onYazi: yalnızca istenirse, en fazla 180 sözcük, "Merhaba," ile başlayan sade bir ön yazı. Şirket ve pozisyon adını ilandan alabilirsin; öğrenci hakkındaki her bilgi CV'den gelmeli. CV'de olmayan becerilerden, eksiklerden ya da yeni sayılardan söz etme. İstenmediyse onYazi boş metin olsun.`;

function istemMetni({ cv, ilan, onYazi }, yasakAdlar) {
  let metin = `<cv>\n${cv}\n</cv>\n\n<ilan>\n${ilan}\n</ilan>\n\nÖn yazı isteniyor mu: ${onYazi ? "EVET" : "HAYIR"}`;
  if (yasakAdlar.length) {
    metin += `\n\nÖNCEKİ DENEMEN REDDEDİLDİ. Şunlar kaynakta yoktu, hiçbirini kullanma: ${yasakAdlar.join(", ")}`;
  }
  return metin;
}

/** Claude'a sorar ve şemaya uygun ham çıktıyı döndürür. */
async function claudeyaSor(istemci, girdi, yasakAdlar) {
  const yanit = await istemci.beta.messages.parse(
    {
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: zodOutputFormat(CiktiSemasi) },
      system: TALIMAT,
      messages: [{ role: "user", content: istemMetni(girdi, yasakAdlar) }],
    },
    { timeout: ZAMAN_ASIMI_MS }
  );
  if (yanit.stop_reason === "refusal") throw new Error("Yapay zekâ isteği reddetti.");
  let ham = yanit.parsed_output;
  if (!ham) {
    const metin = (yanit.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("");
    ham = JSON.parse(metin);
  }
  return CiktiSemasi.parse(ham);
}

function sonucaCevir(ham, onYaziIstendi) {
  return {
    kaynak: "claude",
    not: "",
    sirket: ham.sirket.trim(),
    pozisyon: ham.pozisyon.trim(),
    cv: ham.cv.map((s) => ({ metin: s.metin, degisti: s.degisti, neden: s.degisti ? s.neden : "" })),
    eksikler: ham.eksikler.slice(0, 5),
    onYazi: onYaziIstendi && ham.onYazi.trim() ? ham.onYazi.trim() : null,
  };
}

/**
 * CV'yi ilana göre uyarlar. Asla hata fırlatmaz; her durumda gösterilebilir bir Sonuc döndürür.
 * istemci verilmezse anahtar bulunur ve gerçek istemci kurulur.
 */
export async function uyarla(girdi, { istemci, anahtar } = {}) {
  const ornek = ornekEslesmesi(girdi.cv, girdi.ilan);
  const dus = (neden) => {
    if (ornek) return { ...demoSonucu(ornek, girdi.onYazi), not: `Demo modu: ${neden} Hazır örnek sonuç gösteriliyor.` };
    return yedekSonuc(girdi, `${neden} CV'n olduğu gibi gösteriliyor, eksikleri kod buldu.`);
  };

  if (!istemci) {
    if (process.env.UYAR_DEMO === "1") return dus("Uygulama demo modunda başlatıldı.");
    const k = anahtar ?? anahtariBul();
    if (!k) return dus("API anahtarı bulunamadı.");
    istemci = new Anthropic({ apiKey: k, maxRetries: 1 });
  }

  try {
    let yasakAdlar = [];
    for (let deneme = 1; deneme <= 2; deneme++) {
      const sonuc = sonucaCevir(await claudeyaSor(istemci, girdi, yasakAdlar), girdi.onYazi);
      const r = denetle(sonuc, girdi.cv, girdi.ilan);
      if (r.gecti) return sonuc;
      console.warn(`Deneme ${deneme}: uydurma denetimi geçilemedi: ${r.yasakAdlar.join(", ")}`);
      yasakAdlar = [...new Set([...yasakAdlar, ...r.yasakAdlar])];
    }
    return dus(`Yapay zekânın önerisi "uydurmaz" kuralını iki denemede de geçemedi (${yasakAdlar.join(", ")}).`);
  } catch (hata) {
    console.warn("Yapay zekâ çağrısı başarısız:", hata?.constructor?.name ?? "Hata", hata?.status ?? "");
    return dus("Yapay zekâya ulaşılamadı.");
  }
}
