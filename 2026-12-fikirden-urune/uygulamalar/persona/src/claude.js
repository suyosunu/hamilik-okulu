// Claude ile CV uyarlama. Cevap yapılandırılmış JSON'dur; kural denetimi ayrıca kodda yapılır (kural.js).
export const MODEL = "claude-opus-5-5";
export const ZAMAN_ASIMI_MS = 20_000;

const SISTEM = `Sen Persona'sın: staj arayan üniversite öğrencilerinin CV'sini bir ilana göre uyarlarsın.

TEMEL KURAL: Öğrencinin vermediği hiçbir bilgiyi ekleme. Yalnızca profildeki maddeleri SEÇ, SIRALA ve YENİDEN İFADE ET.
- Her CV maddesi tek bir profil maddesine dayanır ve onun id'sini profilId olarak taşır.
- Profilde olmayan beceri, araç, sayı, sonuç, unvan ya da rol ekleme. "Yönettim", "liderlik ettim" gibi rolü büyüten ifadeler kullanma.
- İlanın istediği ama profilde olmayan şeyleri CV'ye yazma; "eksikler" listesine koy ve her biri için öğrenciyi cesaretlendiren, somut bir "şöyle kapatabilirsin" önerisi yaz.
- İlana en uygun 5-8 maddeyi seç, en uygundan başla. Maddeleri ilanın kelimelerine yakın, kısa ve Türkçe yaz.
- Şirket ve pozisyon adını ilandan al; yoksa kısa bir tanım yaz.`;

const SEMA = {
  type: "object",
  additionalProperties: false,
  required: ["sirket", "pozisyon", "maddeler", "eksikler"],
  properties: {
    sirket: { type: "string" },
    pozisyon: { type: "string" },
    maddeler: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["profilId", "metin"],
        properties: { profilId: { type: "string" }, metin: { type: "string" } },
      },
    },
    eksikler: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["konu", "oneri"],
        properties: { konu: { type: "string" }, oneri: { type: "string" } },
      },
    },
  },
};

export async function claudeIleUyarla(profil, ilan, anahtar) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk"); // paket yoksa hata → demo modu
  const istemci = new Anthropic({ apiKey: anahtar, timeout: ZAMAN_ASIMI_MS, maxRetries: 0 });
  const maddeler = profil.maddeler.map(({ id, tur, baslik, aciklama }) => ({ id, tur, baslik, aciklama }));

  const yanit = await istemci.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: SISTEM,
    output_config: { effort: "low", format: { type: "json_schema", schema: SEMA } },
    messages: [{
      role: "user",
      content: `PROFİL MADDELERİ (JSON):\n${JSON.stringify(maddeler)}\n\nİLAN:\n${ilan}`,
    }],
  });

  if (yanit.stop_reason !== "end_turn") throw new Error(`Beklenmeyen bitiş: ${yanit.stop_reason}`);
  const metin = yanit.content.find((b) => b.type === "text")?.text;
  if (!metin) throw new Error("Boş cevap");
  return JSON.parse(metin);
}
