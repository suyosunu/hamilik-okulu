// Persona arayüzü. Profil ve başvurular yalnızca bu tarayıcıda (localStorage) durur.
import { DURUMLAR, gunFarki, hatirlatmaVarMi, basvuruEkle, ornekBasvurular } from "./takip.js";

const $ = (id) => document.getElementById(id);
const DEPO = { profil: "persona.profil", basvurular: "persona.basvurular" };
const EN_AZ_ILAN = 30;

const GRUPLAR = [
  { tur: "ders", ad: "Dersler", ipucu: "Hangi derste ne yaptın? \"Yöneylem: doğrusal programlama ile planlama problemleri çözdüm\" gibi." },
  { tur: "proje", ad: "Projeler", ipucu: "Ders projeleri ve ödevler de sayılır. Ne yaptın, hangi araçla, kaç kişiyle?" },
  { tur: "kulup", ad: "Kulüp ve gönüllülük", ipucu: "Kulüp görevleri, etkinlik organizasyonu, gönüllü işler." },
  { tur: "beceri", ad: "Beceriler", ipucu: "Excel'de ne yapabiliyorsun? Pivot tablo, grafik, formül…" },
  { tur: "dil", ad: "Diller", ipucu: "Dil ve seviye: \"İngilizce, B2\"." },
];
const KIMLIK = [
  ["ad", "Ad soyad"], ["okul", "Okul"], ["bolum", "Bölüm"],
  ["sinif", "Sınıf"], ["eposta", "E-posta"], ["telefon", "Telefon"],
];

let ornekler = { profil: null, ilanlar: [], sonuclar: {} };
let seciliIlanId = null;
let acikBasvuru = null;

// ---------- depolama ----------
const oku = (k, varsayilan) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? varsayilan; } catch { return varsayilan; }
};
const yaz = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const bosProfil = () => ({ ornek: false, kimlik: Object.fromEntries(KIMLIK.map(([k]) => [k, ""])), maddeler: [] });
const profil = () => oku(DEPO.profil, null) ?? bosProfil();
const basvurular = () => oku(DEPO.basvurular, []);

function kacir(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ---------- sekmeler ----------
function sekmeAc(ad) {
  for (const b of document.querySelectorAll(".sekme")) b.classList.toggle("aktif", b.dataset.sekme === ad);
  for (const s of document.querySelectorAll(".bolum")) s.hidden = s.id !== `sekme-${ad}`;
  if (ad === "basvurular") listeyiCiz();
  if (ad === "profil") profiliCiz();
  window.scrollTo({ top: 0 });
}

// ---------- CV görünümü (sonuç ve başvuru ayrıntısında ortak) ----------
function cvHtml(s, p) {
  const baslik = (id) => p.maddeler.find((m) => m.id === id)?.baslik ?? "";
  const k = p.kimlik;
  const demo = s.kaynak !== "claude"
    ? `<span class="rozet-demo" title="Yapay zekâ kullanılmadı; hazır örnek ya da yerel eşleştirme">Demo modu</span>` : "";
  const kural = s.reddedilen > 0
    ? `<p class="kural-notu">Kural denetimi: ${s.reddedilen} madde, profilinde olmayan bilgi içerdiği için senin kendi cümlene döndürüldü ya da çıkarıldı.</p>` : "";
  return `
    <article class="kart cv">
      ${demo}
      <h2>${kacir(k.ad) || "Adın"}</h2>
      <p class="kimlik">${[k.bolum, k.sinif, k.okul].filter(Boolean).map(kacir).join(" · ")}<br>
        ${[k.eposta, k.telefon].filter(Boolean).map(kacir).join(" · ")}</p>
      <p class="hedef">Başvuru: <strong>${kacir(s.pozisyon)}</strong>, ${kacir(s.sirket)}</p>
      <ul class="maddeler">
        ${s.maddeler.map((m) => `<li>${kacir(m.metin)}<span class="kaynak">Kaynak: ${kacir(baslik(m.profilId))}</span></li>`).join("")}
      </ul>
      ${kural}
    </article>
    <article class="kart eksikler">
      <h2>Eksiklerin</h2>
      ${s.eksikler.length
        ? `<p class="not">İlan bunları istiyor ama profilinde yok. CV'ye eklemedik. Şöyle kapatabilirsin:</p>
           <ul>${s.eksikler.map((e) => `<li><strong>${kacir(e.konu)}</strong>: ${kacir(e.oneri)}</li>`).join("")}</ul>`
        : `<p>Bu ilanın istediği her şey profilinde var. Güzel!</p>`}
    </article>`;
}

function cvMetni(s, p) {
  const k = p.kimlik;
  return [
    k.ad, [k.bolum, k.sinif, k.okul].filter(Boolean).join(" · "), [k.eposta, k.telefon].filter(Boolean).join(" · "),
    "", `Başvuru: ${s.pozisyon}, ${s.sirket}`, "",
    ...s.maddeler.map((m) => `• ${m.metin}`),
  ].join("\n");
}

async function kopyala(s, dugme) {
  try {
    await navigator.clipboard.writeText(cvMetni(s, profil()));
    dugme.textContent = "Kopyalandı ✓";
  } catch {
    dugme.textContent = "Kopyalanamadı";
  }
  setTimeout(() => (dugme.textContent = "Kopyala"), 1800);
}

function eylemler(s) {
  const kap = document.createElement("div");
  kap.className = "eylemler";
  kap.innerHTML = `<button class="ikincil" data-e="kopyala">Kopyala</button><button class="ikincil" data-e="yazdir">Yazdır / PDF</button>`;
  kap.addEventListener("click", (e) => {
    if (e.target.dataset.e === "kopyala") kopyala(s, e.target);
    if (e.target.dataset.e === "yazdir") window.print();
  });
  return kap;
}

// ---------- yeni ilan ----------
function uyari(metin, dugmeMetni, sekme) {
  $("sonuc").innerHTML = `<div class="kart uyari"><p>${kacir(metin)}</p>${dugmeMetni ? `<button class="ikincil" id="uyariDugme">${kacir(dugmeMetni)}</button>` : ""}</div>`;
  if (sekme) $("uyariDugme").addEventListener("click", () => sekmeAc(sekme));
}

async function uyarla() {
  const p = profil();
  const ilan = $("ilan").value.trim();
  if (!p.maddeler.length) return uyari("Önce profilini doldur: en az bir ders, proje ya da beceri ekle.", "Profilime git", "profil");
  if (ilan.length < EN_AZ_ILAN) return uyari("İlan metni çok kısa. İlanın tamamını kopyalayıp yapıştır.");

  const dugme = $("uyarla");
  dugme.disabled = true;
  dugme.textContent = "CV'n hazırlanıyor…";
  $("sonuc").innerHTML = `<div class="kart yukleniyor"><span class="donen"></span> İlanı okuyorum, profilinden en uygun maddeleri seçiyorum…</div>`;
  try {
    const yanit = await fetch("/api/uyarla", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profil: p, ilan, ilanId: seciliIlanId }),
    });
    const s = await yanit.json();
    if (s.hata) return uyari(s.hata);

    yaz(DEPO.basvurular, basvuruEkle(basvurular(), s, ilan));
    sayaciGuncelle();
    $("sonuc").innerHTML = cvHtml(s, p);
    $("sonuc").querySelector(".cv").append(eylemler(s));
    $("sonuc").insertAdjacentHTML("beforeend",
      `<p class="not ortala">Bu başvuru <a href="#" id="listeyeGit">Başvurularım</a> listesine "Gönderdim" olarak eklendi.</p>`);
    $("listeyeGit").addEventListener("click", (e) => { e.preventDefault(); sekmeAc("basvurular"); });
    $("sonuc").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch {
    uyari("Sunucuya ulaşılamadı. baslat.cmd penceresinin açık olduğundan emin ol.");
  } finally {
    dugme.disabled = false;
    dugme.textContent = "CV'mi uyarla";
  }
}

// ---------- başvurularım ----------
function sayaciGuncelle() {
  const n = basvurular().length;
  $("basvuruSayisi").textContent = n ? String(n) : "";
}

function gunYazisi(n) {
  return n <= 0 ? "bugün" : n === 1 ? "dün" : `${n} gün önce`;
}

function listeyiCiz() {
  const liste = basvurular();
  const kap = $("basvuruListesi");
  if (!liste.length) {
    kap.innerHTML = `<div class="kart"><h2>Henüz başvuru yok</h2><p>Bir ilan için CV uyarladığında burada otomatik olarak görünür.</p>
      <button class="ikincil" id="ilanaGit">İlk ilanını yapıştır</button></div>`;
    $("ilanaGit").addEventListener("click", () => sekmeAc("ilan"));
    return;
  }
  const p = profil();
  kap.innerHTML = liste.map((b) => {
    const gun = gunFarki(b.tarih);
    const acik = acikBasvuru === b.id;
    return `
    <div class="kart basvuru durum-${DURUMLAR.indexOf(b.durum)}" data-id="${kacir(b.id)}">
      <div class="basvuru-ust">
        <div>
          <h3>${kacir(b.sirket)}</h3>
          <p class="not">${kacir(b.pozisyon)} · ${gunYazisi(gun)}</p>
        </div>
        <div class="durumlar" role="group" aria-label="Durum">
          ${DURUMLAR.map((d) => `<button class="durum${d === b.durum ? " secili" : ""}" data-durum="${d}" aria-pressed="${d === b.durum}">${d}</button>`).join("")}
        </div>
      </div>
      ${hatirlatmaVarMi(b) ? `<p class="hatirlatma">${gun} gün geçti, ses yok gibi. Durumu "Ses yok" yap ve sıradaki ilana geç.</p>` : ""}
      <div class="basvuru-alt">
        ${b.sonuc ? `<button class="metin-dugme" data-e="ac">${acik ? "Gönderdiğim CV'yi gizle" : "Gönderdiğim CV'yi gör"}</button>` : ""}
        <button class="metin-dugme sil" data-e="sil">Sil</button>
      </div>
      ${acik && b.sonuc ? `<div class="ayrinti">${cvHtml(b.sonuc, p)}
        ${b.ilan ? `<details class="kart"><summary>İlan metni</summary><pre>${kacir(b.ilan)}</pre></details>` : ""}</div>` : ""}
    </div>`;
  }).join("");
}

function listeTiklama(e) {
  const kart = e.target.closest(".basvuru");
  if (!kart) return;
  const id = kart.dataset.id;
  const liste = basvurular();
  const b = liste.find((x) => x.id === id);
  if (e.target.dataset.durum) {
    b.durum = e.target.dataset.durum;
    yaz(DEPO.basvurular, liste);
  } else if (e.target.dataset.e === "ac") {
    acikBasvuru = acikBasvuru === id ? null : id;
  } else if (e.target.dataset.e === "sil") {
    if (!confirm(`${b.sirket} başvurusu listeden silinsin mi?`)) return;
    yaz(DEPO.basvurular, liste.filter((x) => x.id !== id));
    sayaciGuncelle();
  } else return;
  listeyiCiz();
}

// ---------- profil ----------
function profiliCiz() {
  const p = profil();
  $("karsilama").hidden = p.maddeler.length > 0;
  $("kimlikAlanlari").innerHTML = KIMLIK.map(([k, ad]) =>
    `<label>${ad}<input data-kimlik="${k}" value="${kacir(p.kimlik[k])}" autocomplete="off"></label>`).join("");
  $("gruplar").innerHTML = GRUPLAR.map((g) => {
    const maddeler = p.maddeler.filter((m) => m.tur === g.tur);
    return `
    <div class="kart grup">
      <h2>${g.ad}</h2>
      <p class="ipucu">${kacir(g.ipucu)}</p>
      <ul class="profil-maddeler">
        ${maddeler.map((m) => `<li><div><strong>${kacir(m.baslik)}</strong><br><span>${kacir(m.aciklama)}</span></div>
          <button class="metin-dugme sil" data-sil="${kacir(m.id)}" aria-label="${kacir(m.baslik)} maddesini sil">Sil</button></li>`).join("")}
      </ul>
      <form class="ekle" data-tur="${g.tur}">
        <input name="baslik" placeholder="Başlık" required maxlength="80">
        <input name="aciklama" placeholder="Ne yaptın? Bir iki cümle" required maxlength="300">
        <button class="ikincil">Ekle</button>
      </form>
    </div>`;
  }).join("");
}

function profilKaydet(p) {
  yaz(DEPO.profil, p);
  profiliCiz();
}

function profilOlaylari() {
  $("kimlikAlanlari").addEventListener("input", (e) => {
    const k = e.target.dataset.kimlik;
    if (!k) return;
    const p = profil();
    p.kimlik[k] = e.target.value;
    yaz(DEPO.profil, p);
  });
  $("gruplar").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const baslik = f.baslik.value.trim();
    const aciklama = f.aciklama.value.trim();
    if (!baslik || !aciklama) return;
    const p = profil();
    p.ornek = false; // öğrenci kendi bilgisini girdi: artık örnek profil değil
    p.maddeler.push({ id: `m${Date.now().toString(36)}`, tur: f.dataset.tur, baslik, aciklama });
    profilKaydet(p);
    sayaciGuncelle();
  });
  $("gruplar").addEventListener("click", (e) => {
    const id = e.target.dataset.sil;
    if (!id) return;
    const p = profil();
    p.ornek = false;
    p.maddeler = p.maddeler.filter((m) => m.id !== id);
    profilKaydet(p);
  });
  const ornegiYukle = () => {
    yaz(DEPO.profil, ornekler.profil);
    yaz(DEPO.basvurular, ornekBasvurular(new Date(), ornekler.sonuclar, ornekler.ilanlar));
    acikBasvuru = null;
    $("sonuc").innerHTML = "";
    sayaciGuncelle();
    sekmeAc("ilan");
  };
  $("ornekProfil").addEventListener("click", ornegiYukle);
  $("ornekProfilYeniden").addEventListener("click", () => {
    if (confirm("Örnek profil ve örnek başvurular, bu cihazdaki profilinin ve başvurularının yerine geçsin mi?")) ornegiYukle();
  });
  $("sifirla").addEventListener("click", () => {
    if (!confirm("Profilin ve tüm başvuruların bu cihazdan silinsin mi? Bu geri alınamaz.")) return;
    localStorage.removeItem(DEPO.profil);
    localStorage.removeItem(DEPO.basvurular);
    sayaciGuncelle();
    profiliCiz();
  });
}

// ---------- başlangıç ----------
async function baslat() {
  try {
    ornekler = await (await fetch("/api/ornekler")).json();
  } catch { /* örnekler gelmezse de uygulama çalışır */ }
  $("ornekIlanlar").innerHTML = ornekler.ilanlar
    .map((i) => `<button class="cip" data-id="${kacir(i.id)}">${kacir(i.baslik)}</button>`).join("");
  $("ornekIlanlar").addEventListener("click", (e) => {
    const id = e.target.dataset?.id;
    if (!id) return;
    seciliIlanId = id;
    $("ilan").value = ornekler.ilanlar.find((i) => i.id === id).metin;
  });
  $("ilan").addEventListener("input", () => (seciliIlanId = null));
  $("uyarla").addEventListener("click", uyarla);
  $("basvuruListesi").addEventListener("click", listeTiklama);
  for (const b of document.querySelectorAll(".sekme")) b.addEventListener("click", () => sekmeAc(b.dataset.sekme));
  profilOlaylari();
  sayaciGuncelle();
  sekmeAc(profil().maddeler.length ? "ilan" : "profil");
}

baslat();
