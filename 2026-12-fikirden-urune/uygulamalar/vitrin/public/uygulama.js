// Vitrin sayfası: menüyü alır, sunucudan metni ister, kartları çizer.
import { gonderiKarti, hikayeKarti } from "./kart.js";

const $ = (id) => document.getElementById(id);

const demo = new URLSearchParams(location.search).has("demo");
let dukkan = null;
let foto = null; // yalnızca tarayıcıda kalır, sunucuya gitmez
let sonVeri = null;

function bilgi(metin) {
  $("bilgi").textContent = metin;
  $("bilgi").hidden = !metin;
}

function kartlariCiz() {
  if (!sonVeri) return;
  gonderiKarti($("gonderi-karti"), { dukkan: sonVeri.dukkan, urunler: sonVeri.urunler, foto });
  hikayeKarti($("hikaye-karti"), {
    dukkan: sonVeri.dukkan,
    urunler: sonVeri.urunler,
    hikaye: sonVeri.hikayeMetni,
    foto,
  });
}

function kartDosyasi(tur) {
  const canvas = $(tur === "gonderi" ? "gonderi-karti" : "hikaye-karti");
  const tarih = new Date().toISOString().slice(0, 10);
  return new Promise((coz) =>
    canvas.toBlob((blob) => coz(new File([blob], `vitrin-${tur}-${tarih}.png`, { type: "image/png" })), "image/png"),
  );
}

async function panoyaKopyala(metin) {
  try {
    await navigator.clipboard.writeText(metin);
    return true;
  } catch {
    const alan = document.createElement("textarea");
    alan.value = metin;
    document.body.append(alan);
    alan.select();
    const oldu = document.execCommand("copy");
    alan.remove();
    return oldu;
  }
}

// Paylaş düğmesi yalnızca cihaz dosya paylaşabiliyorsa görünür.
function paylasimDestekleniyor() {
  try {
    const deneme = new File(["x"], "x.png", { type: "image/png" });
    return Boolean(navigator.canShare?.({ files: [deneme] }));
  } catch {
    return false;
  }
}

$("foto").addEventListener("change", () => {
  const dosya = $("foto").files?.[0];
  if (!dosya) return;
  const resim = new Image();
  resim.onload = () => {
    foto = resim;
    $("foto-onizleme").src = resim.src;
    $("foto-onizleme").hidden = false;
    $("foto-kaldir").hidden = false;
    $("foto-yazi").textContent = "📷 Fotoğrafı değiştir";
    kartlariCiz();
  };
  resim.onerror = () => uyar("Bu fotoğraf açılamadı, başka bir fotoğraf deneyin.");
  resim.src = URL.createObjectURL(dosya);
});

$("foto-kaldir").addEventListener("click", () => {
  foto = null;
  $("foto").value = "";
  $("foto-onizleme").hidden = true;
  $("foto-kaldir").hidden = true;
  $("foto-yazi").innerHTML = "📷 Fotoğraf ekle <small>(isteğe bağlı)</small>";
  kartlariCiz();
});

document.addEventListener("click", async (olay) => {
  const indir = olay.target.closest("[data-indir]");
  if (indir) {
    const dosya = await kartDosyasi(indir.dataset.indir);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(dosya);
    a.download = dosya.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  const paylas = olay.target.closest("[data-paylas]");
  if (paylas) {
    const tur = paylas.dataset.paylas;
    const metin = tur === "gonderi" ? sonVeri.gonderiMetni : sonVeri.hikayeMetni;
    const kopyalandi = await panoyaKopyala(metin);
    if (kopyalandi && tur === "gonderi") bilgi("Gönderi metni kopyalandı. Instagram'da açıklamaya yapıştırın.");
    try {
      await navigator.share({ files: [await kartDosyasi(tur)], text: metin, title: sonVeri.dukkan.ad });
    } catch (hata) {
      if (hata?.name !== "AbortError") uyar("Paylaşım açılamadı; kartı indirip Instagram'dan yükleyebilirsiniz.");
    }
  }
});

function uyar(metin) {
  $("uyari").textContent = metin;
  $("uyari").hidden = !metin;
}

function renkUygula(renk) {
  if (/^#[0-9a-f]{6}$/i.test(renk ?? "")) document.documentElement.style.setProperty("--vurgu", renk);
}

async function baslat() {
  try {
    const c = await fetch("/api/dukkan");
    const veri = await c.json();
    dukkan = veri.dukkan;
    $("dukkan-adi").textContent = dukkan.ad;
    document.title = `Vitrin · ${dukkan.ad}`;
    renkUygula(dukkan.renk);
    if (!$("menu").value) $("menu").value = veri.sonMenu ?? "";
  } catch {
    uyar("Sunucuya ulaşılamadı. baslat.cmd açık mı?");
  }
}

function sonucGoster(veri) {
  sonVeri = veri;
  $("gonderi-metni").textContent = veri.gonderiMetni;
  $("hikaye-metni").textContent = veri.hikayeMetni;
  $("sablon-notu").hidden = veri.kaynak !== "sablon";
  const paylasim = paylasimDestekleniyor();
  document.querySelectorAll("[data-paylas]").forEach((d) => (d.hidden = !paylasim));
  bilgi("");
  $("sonuc").hidden = false;
  kartlariCiz();
  if (window.matchMedia("(max-width: 1099px)").matches) {
    $("sonuc").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

$("form").addEventListener("submit", async (olay) => {
  olay.preventDefault();
  uyar("");
  if (!$("menu").value.trim()) {
    uyar("Önce bugünün menüsünü yazın.");
    return;
  }
  const dugme = $("hazirla");
  dugme.disabled = true;
  dugme.textContent = "Hazırlanıyor…";
  try {
    const c = await fetch("/api/hazirla", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menu: $("menu").value, demo }),
    });
    const veri = await c.json();
    if (!c.ok) uyar(veri.hata ?? "Bir şeyler ters gitti, tekrar deneyin.");
    else sonucGoster(veri);
  } catch {
    uyar("Sunucuya ulaşılamadı. baslat.cmd açık mı?");
  } finally {
    dugme.disabled = false;
    dugme.textContent = "Gönderiyi hazırla";
  }
});

document.addEventListener("click", async (olay) => {
  const dugme = olay.target.closest("[data-kopyala]");
  if (!dugme) return;
  await panoyaKopyala($(dugme.dataset.kopyala).textContent);
  const eski = dugme.textContent;
  dugme.textContent = "Kopyalandı ✓";
  setTimeout(() => (dugme.textContent = eski), 1500);
});

baslat();
