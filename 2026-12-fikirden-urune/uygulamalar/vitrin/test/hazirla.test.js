import { test } from "node:test";
import assert from "node:assert/strict";
import { hazirla } from "../lib/hazirla.js";

const dukkan = { ad: "Pera Köşe Kafe", tur: "kafe", renk: "#8B2E3C" };
const urunler = [
  { ad: "Sütlaç", fiyat: "90" },
  { ad: "San Sebastian", fiyat: "160" },
];

const temiz = {
  gonderi: "Sütlacımız bu sabah hazır, San Sebastian da vitrinde.",
  hikaye: "Sütlaç hazır!",
  etiketler: ["#peraköşekafe", "#tatlı"],
  urunler: ["Sütlaç", "San Sebastian"],
};
const kirli = { ...temiz, gonderi: "Sütlaç bugün sadece 50 TL!" };

// Sahte istemci: verilen cevapları sırayla döndürür, çağrıları sayar.
function sahteIstemci(...cevaplar) {
  const istemci = { cagri: 0, istekler: [] };
  const create = async (istek) => {
    istemci.istekler.push(istek);
    const cevap = cevaplar[istemci.cagri++];
    if (cevap instanceof Error) throw cevap;
    if (cevap === "ret") return { stop_reason: "refusal", content: [] };
    return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(cevap) }] };
  };
  istemci.messages = { create };
  istemci.beta = { messages: { create } };
  return istemci;
}

const calistir = (client, sonMetinler = []) => hazirla({ dukkan, urunler, sonMetinler, client, gun: 3 });

test("kurala uyan yapay zekâ metni kullanılır ve fiyatı uygulama ekler", async () => {
  const c = sahteIstemci(temiz);
  const s = await calistir(c);
  assert.equal(s.kaynak, "yz");
  assert.equal(c.cagri, 1);
  assert.ok(s.gonderiMetni.startsWith(temiz.gonderi));
  assert.match(s.gonderiMetni, /#peraköşekafe #tatlı/);
  assert.match(s.gonderiMetni, /Bugün vitrinde:\n• Sütlaç 90 TL\n• San Sebastian 160 TL$/);
  assert.equal(s.hikayeMetni, "Sütlaç hazır!");
});

test("ilk metin kuralı çiğnerse bir kez daha üretilir", async () => {
  const c = sahteIstemci(kirli, temiz);
  const s = await calistir(c);
  assert.equal(s.kaynak, "yz");
  assert.equal(c.cagri, 2);
  assert.doesNotMatch(s.gonderiMetni, /50 TL/);
});

test("iki metin de kuralı çiğnerse şablona geçilir", async () => {
  const c = sahteIstemci(kirli, kirli);
  const s = await calistir(c);
  assert.equal(s.kaynak, "sablon");
  assert.equal(c.cagri, 2);
  assert.doesNotMatch(s.gonderiMetni, /50 TL/);
  assert.ok(s.sorunlar.length > 0);
});

test("yapay zekâ hata verirse şablona geçilir", async () => {
  const s = await calistir(sahteIstemci(new Error("bağlantı yok")));
  assert.equal(s.kaynak, "sablon");
  assert.match(s.gonderiMetni, /Bugün vitrinde:/);
});

test("yapay zekâ reddederse şablona geçilir", async () => {
  const s = await calistir(sahteIstemci("ret", "ret"));
  assert.equal(s.kaynak, "sablon");
});

test("bozuk cevap gelirse şablona geçilir", async () => {
  const s = await calistir(sahteIstemci({ gonderi: 42 }, { selam: "x" }));
  assert.equal(s.kaynak, "sablon");
});

test("yapay zekâ toplam süre içinde cevap vermezse şablona geçilir", async () => {
  const create = () => new Promise(() => {}); // hiç cevap vermez
  const client = { messages: { create }, beta: { messages: { create } } };
  const bas = Date.now();
  const s = await hazirla({ dukkan, urunler, client, gun: 1, sureSiniri: 200 });
  assert.equal(s.kaynak, "sablon");
  assert.ok(Date.now() - bas < 1000);
});

test("ikinci deneme için yeterli süre kalmadıysa yeniden denenmez", async () => {
  const c = sahteIstemci(kirli, temiz);
  const s = await hazirla({ dukkan, urunler, client: c, gun: 1, sureSiniri: 5000, enAzIkinciDeneme: 10_000 });
  assert.equal(s.kaynak, "sablon");
  assert.equal(c.cagri, 1);
});

test("dükkân adını anan yapay zekâ metni reddedilmez", async () => {
  const kahveci = { ad: "Kahve Durağı", tur: "kafe" };
  const c = sahteIstemci({ ...temiz, gonderi: "Kahve Durağı'nda sütlaç hazır.", etiketler: ["#kahvedurağı"] });
  const s = await hazirla({ dukkan: kahveci, urunler, client: c, gun: 1 });
  assert.equal(s.kaynak, "yz");
});

test("istemci yoksa doğrudan şablon kullanılır", async () => {
  const s = await calistir(null);
  assert.equal(s.kaynak, "sablon");
  assert.match(s.gonderiMetni, /Sütlaç/);
});

test("son metinler tekrar etmemesi için yapay zekâya gönderilir", async () => {
  const c = sahteIstemci(temiz);
  await calistir(c, ["Dünkü metin burada."]);
  assert.match(JSON.stringify(c.istekler[0].messages), /Dünkü metin burada\./);
});
