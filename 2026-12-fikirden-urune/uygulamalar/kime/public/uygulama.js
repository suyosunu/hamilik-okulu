// Kime? arayüzü: formu gönderir, önerileri ve kartı gösterir.
import { kartCiz } from "./kart.js";

const $ = (id) => document.getElementById(id);
const form = $("form");
const NEREDEN = { dukkan: "Yakındaki bir dükkân", kargo: "Hızlı kargo", "kendin-yap": "Kendin yap" };

const tl = (n) => n.toLocaleString("tr-TR");

function el(etiket, sinif, metin) {
  const e = document.createElement(etiket);
  if (sinif) e.className = sinif;
  if (metin != null) e.textContent = metin;
  return e;
}

function hataGoster(mesaj) {
  $("hata").textContent = mesaj ?? "";
  $("hata").hidden = !mesaj;
}

let oneriler = [];

// Seçilen hediyeyi işaretler ve kartı beklemeden o hediyenin kartına çevirir.
function hediyeSec(i) {
  const o = oneriler[i];
  if (!o) return;
  document.querySelectorAll(".oneri").forEach((li, j) => {
    const secili = j === i;
    li.classList.toggle("secili", secili);
    li.setAttribute("aria-checked", String(secili));
    li.tabIndex = secili ? 0 : -1;
  });
  kartCiz($("kart"), { ad: sonAd, motif: o.kart.motif, mesaj: o.kart.mesaj });
  $("kart-icin").textContent = `Kart: ${o.ad}`;
}

function onerileriGoster(y) {
  oneriler = y.oneriler;
  const liste = $("oneriler");
  liste.replaceChildren();
  oneriler.forEach((o, i) => {
    const li = el("li", "oneri");
    li.setAttribute("role", "radio");
    const ust = el("div", "oneri-ust");
    ust.append(el("h2", null, o.ad), el("span", "fiyat", `${tl(o.fiyatMin)}–${tl(o.fiyatMax)} ₺`));
    const dayanak = el("blockquote", "dayanak");
    dayanak.append(el("span", "dayanak-etiket", "Dayanak"), el("q", null, o.dayanak));
    const alt = el("div", "oneri-alt");
    alt.append(el("p", "nereden", NEREDEN[o.nereden] ?? ""), el("span", "secildi", "✓ Seçildi"));
    li.append(ust, el("p", "neden", o.neden), dayanak, alt);
    li.addEventListener("click", () => hediyeSec(i));
    li.addEventListener("keydown", (e) => {
      const yon = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        hediyeSec(i);
      } else if (yon) {
        e.preventDefault();
        const j = (i + yon + oneriler.length) % oneriler.length;
        hediyeSec(j);
        liste.children[j].focus();
      }
    });
    liste.append(li);
  });
  $("sec-ipucu").hidden = oneriler.length < 2;
  const bilgi = $("bilgi");
  bilgi.textContent = y.bilgi?.mesaj ?? "";
  bilgi.hidden = !y.bilgi;
  $("karsilama").hidden = true;
  $("demo-etiket").hidden = y.mod !== "demo";
  // Çevrimdışıyken örnek arkadaş düğmelerini öne çıkar.
  document.querySelector(".ornekler").classList.toggle("vurgulu", y.bilgi?.tur === "cevrimdisi");

  // Kart yalnızca en az bir öneri çıktıysa gösterilir.
  const kartVar = oneriler.length > 0;
  $("kart-alani").hidden = !kartVar;
  if (kartVar) hediyeSec(0);
}

let sonAd = "";

$("indir").addEventListener("click", () => {
  $("kart").toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `dogum-gunu-karti-${sonAd || "arkadas"}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
});

let bekliyor = false;

function bekleme(acik) {
  bekliyor = acik;
  $("oner").disabled = acik;
  $("oner").textContent = acik ? "Düşünüyorum…" : "Öner";
  $("bekle").hidden = !acik;
  // Beklerken örnek düğmeleri formu değiştirmesin.
  for (const b of document.querySelectorAll(".ornek")) b.disabled = acik;
  if (acik) {
    $("oneriler").replaceChildren();
    $("sec-ipucu").hidden = true;
    $("bilgi").hidden = true;
    $("karsilama").hidden = true;
    $("kart-alani").hidden = true;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (bekliyor) return;
  hataGoster(null);
  const govde = { ad: $("ad").value, anlatim: $("anlatim").value, butce: Number($("butce").value) };
  bekleme(true);
  try {
    const r = await fetch("/api/oner", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(govde),
    });
    const y = await r.json();
    if (!r.ok) {
      $("karsilama").hidden = false; // sağ taraf boş kalmasın
      return hataGoster(y.hata);
    }
    sonAd = govde.ad.trim();
    onerileriGoster(y);
  } catch {
    hataGoster("Sunucuya ulaşılamadı. baslat.cmd penceresi açık mı?");
  } finally {
    bekleme(false);
  }
});

$("anlatim").addEventListener("input", () => ($("sayac").textContent = $("anlatim").value.length));

async function ornekleriYukle() {
  try {
    const liste = await (await fetch("/api/ornekler")).json();
    for (const o of liste) {
      const b = el("button", "ornek", o.ad);
      b.type = "button";
      b.addEventListener("click", () => {
        $("ad").value = o.ad;
        $("anlatim").value = o.anlatim;
        $("butce").value = o.butce;
        $("sayac").textContent = o.anlatim.length;
        form.requestSubmit();
      });
      $("ornek-dugmeler").append(b);
    }
  } catch {
    /* örnekler yüklenemezse form yine çalışır */
  }
}
ornekleriYukle();

// Demo modunda etiket ilk ekrandan itibaren görünsün.
fetch("/api/durum")
  .then((r) => r.json())
  .then((d) => ($("demo-etiket").hidden = d.mod !== "demo"))
  .catch(() => {});
