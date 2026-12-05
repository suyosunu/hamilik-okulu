import { test } from "node:test";
import assert from "node:assert/strict";
import { istekOlustur, yanitAyristir, claudeIste } from "../lib/claude.js";
import { MOTIFLER, NEREDEN } from "../lib/kural.js";

const GIRDI = { ad: "Can", anlatim: "Can her sabah kahvesini kendi demliyor.", butce: 500 };

test("istekOlustur: model, düşük effort ve JSON şeması ayarlı", () => {
  const i = istekOlustur(GIRDI);
  assert.equal(i.model, "claude-opus-5-5");
  assert.equal(i.output_config.effort, "low");
  assert.equal(i.output_config.format.type, "json_schema");
  const s = i.output_config.format.schema;
  const oneri = s.properties.oneriler.items;
  assert.deepEqual(oneri.properties.nereden.enum, NEREDEN);
  // Her önerinin kendi kartı var; üst düzeyde ayrı bir kart yok.
  assert.deepEqual(oneri.properties.kart.properties.motif.enum, MOTIFLER);
  assert.ok(oneri.required.includes("kart"));
  assert.deepEqual(s.required, ["oneriler"]);
});

test("istekOlustur: anlatım, ad ve bütçe kullanıcı mesajında yer alır", () => {
  const metin = istekOlustur(GIRDI).messages[0].content;
  assert.match(metin, /her sabah kahvesini kendi demliyor/);
  assert.match(metin, /Can/);
  assert.match(metin, /500/);
});

test("istekOlustur: ikinci çağrıda eksik sayısı ve ret nedeni iletilir", () => {
  const metin = istekOlustur(GIRDI, { eksik: 2, ret: "Dayanak birebir değildi." }).messages[0].content;
  assert.match(metin, /2 yeni öneri/);
  assert.match(metin, /Dayanak birebir değildi\./);
});

test("yanitAyristir: metin bloğundaki JSON'u çözer", () => {
  const y = yanitAyristir({ stop_reason: "end_turn", content: [{ type: "text", text: '{"oneriler":[],"kart":{}}' }] });
  assert.deepEqual(y, { oneriler: [], kart: {} });
});

test("yanitAyristir: ret (refusal) ya da metin yoksa hata fırlatır", () => {
  assert.throws(() => yanitAyristir({ stop_reason: "refusal", content: [] }));
  assert.throws(() => yanitAyristir({ stop_reason: "end_turn", content: [] }));
});

test("istekOlustur: kabul edilen öneriler tekrar edilmesin diye iletilir", () => {
  const metin = istekOlustur(GIRDI, { eksik: 1, ret: "x", kabul: ["Kahve çekirdeği", "Matara"] }).messages[0].content;
  assert.match(metin, /tekrarlama/);
  assert.match(metin, /Kahve çekirdeği/);
  assert.match(metin, /Matara/);
});

// Sahte SDK: gönderilen istekleri kaydeder, istenirse ilk çağrıda hata fırlatır.
function sahteSdk(ilkHata) {
  const istekler = [];
  return {
    istekler,
    beta: {
      messages: {
        create: async (istek) => {
          istekler.push(istek);
          if (ilkHata && istekler.length === 1) throw ilkHata;
          return { stop_reason: "end_turn", content: [{ type: "text", text: '{"oneriler":[]}' }] };
        },
      },
    },
  };
}

test("claudeIste: istek hız modunda (speed: fast) gönderilir", async () => {
  const sdk = sahteSdk();
  await claudeIste(GIRDI, { anahtar: "sahte", sdk });
  assert.equal(sdk.istekler.length, 1);
  assert.equal(sdk.istekler[0].speed, "fast");
});

test("claudeIste: hız modu sınırına takılırsa (429) normal hızda yeniden dener", async () => {
  const sdk = sahteSdk(Object.assign(new Error("hız sınırı"), { status: 429 }));
  const y = await claudeIste(GIRDI, { anahtar: "sahte", sdk });
  assert.deepEqual(y, { oneriler: [] });
  assert.equal(sdk.istekler.length, 2);
  assert.equal(sdk.istekler[1].speed, undefined);
});

test("claudeIste: başka hatalarda yeniden denemez, hatayı iletir", async () => {
  const sdk = sahteSdk(Object.assign(new Error("sunucu"), { status: 500 }));
  await assert.rejects(claudeIste(GIRDI, { anahtar: "sahte", sdk }));
  assert.equal(sdk.istekler.length, 1);
});
