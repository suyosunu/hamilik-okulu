// Claude'dan gönderi ve hikâye metnini ister. Fiyat ve rakam istemez; onları uygulama ekler.

export const MODEL = "claude-opus-5-5";

const SEMA = {
  type: "object",
  properties: {
    gonderi: { type: "string" },
    hikaye: { type: "string" },
    etiketler: { type: "array", items: { type: "string" } },
    urunler: { type: "array", items: { type: "string" } },
  },
  required: ["gonderi", "hikaye", "etiketler", "urunler"],
  additionalProperties: false,
};

const TALIMAT = `Mahalle esnafı için Instagram metni yazıyorsun. Dükkân sahibinin sesiyle yaz: Türkçe, samimi, sıcak, abartısız.

Kurallar:
- Yalnızca kullanıcının verdiği menüdeki ürünleri an. Menüde olmayan hiçbir yiyecek ya da içecek adı yazma.
- Hiç rakam yazma: fiyat, adet, saat, tarih yok. Fiyat listesini uygulama ayrıca ekleyecek.
- İndirim, kampanya, ikram, hediye, bedava, fırsat gibi teklifler uydurma.
- "En iyi", "şehrin en lezzetlisi" gibi iddialarda bulunma.
- Son paylaşımların açılışını ve kalıbını tekrarlama; her gün farklı bir giriş seç.

Alanlar:
- gonderi: 2-4 kısa cümle. En fazla bir emoji.
- hikaye: hikâye kartının üstüne yazılacak, en fazla 8 sözcük.
- etiketler: 3-5 etiket, # ile başlar, boşluksuz, Türkçe. Menüde olmayan ürün adı içeremez.
- urunler: metinde andığın ürünlerin listesi, menüdeki yazımıyla.`;

const TUR_ADI = { kafe: "kafe", firin: "fırın", bufe: "büfe" };

function istekMetni(dukkan, urunler, sonMetinler) {
  const satirlar = [
    `Dükkân: ${dukkan.ad} (${TUR_ADI[dukkan.tur] ?? "kafe"})`,
    "",
    "Bugünün menüsü:",
    ...urunler.map((u) => `- ${u.ad}`),
  ];
  if (sonMetinler.length > 0) {
    satirlar.push("", "Son paylaşımlar (bunları tekrarlama):", ...sonMetinler.map((m) => `- ${m}`));
  }
  return satirlar.join("\n");
}

function dogrula(veri) {
  const metinMi = (x) => typeof x === "string" && x.trim().length > 0;
  const listeMi = (x) => Array.isArray(x) && x.every((e) => typeof e === "string");
  if (!veri || !metinMi(veri.gonderi) || !metinMi(veri.hikaye) || !listeMi(veri.etiketler) || !listeMi(veri.urunler)) {
    throw new Error("Cevap beklenen biçimde değil");
  }
  return {
    gonderi: veri.gonderi.trim(),
    hikaye: veri.hikaye.trim(),
    etiketler: veri.etiketler.map((e) => e.trim()).filter(Boolean).map((e) => (e.startsWith("#") ? e : `#${e}`)),
    urunler: veri.urunler,
  };
}

export async function yzMetni(client, dukkan, urunler, sonMetinler = []) {
  const yanit = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SEMA } },
    system: TALIMAT,
    messages: [{ role: "user", content: istekMetni(dukkan, urunler, sonMetinler) }],
  });
  if (yanit.stop_reason === "refusal") throw new Error("Yapay zekâ isteği reddetti");
  const metin = yanit.content.find((b) => b.type === "text")?.text;
  let veri;
  try {
    veri = JSON.parse(metin ?? "");
  } catch {
    throw new Error("Cevap okunamadı");
  }
  return dogrula(veri);
}
