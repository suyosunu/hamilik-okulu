const $ = (id) => document.getElementById(id);
const sonucAlani = $("sonuc");
let sonSonuc = null;

// Metni güvenli biçimde HTML'e çevirir.
function kacir(metin) {
  const d = document.createElement("div");
  d.textContent = metin ?? "";
  return d.innerHTML;
}

// ---- Sekmeler ----
for (const dugme of document.querySelectorAll(".sekme")) {
  dugme.addEventListener("click", () => sekmeAc(dugme.dataset.sekme));
}
function sekmeAc(ad) {
  for (const d of document.querySelectorAll(".sekme")) d.classList.toggle("etkin", d.dataset.sekme === ad);
  for (const b of document.querySelectorAll(".bolum")) b.classList.toggle("etkin", b.id === ad);
  if (ad === "basvurular") window.dispatchEvent(new Event("basvurular-ac"));
}

// ---- Örnekler ----
async function ornekleriYukle() {
  try {
    const veri = await (await fetch("/api/ornekler")).json();
    const kap = $("ornekler");
    for (const ilan of veri.ilanlar) {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "ornek";
      d.textContent = "Örnek: " + ilan.baslik;
      d.addEventListener("click", () => {
        $("cv").value = veri.cv;
        $("ilan").value = ilan.metin;
        $("hata").hidden = true;
      });
      kap.append(d);
    }
  } catch {
    // Örnekler yüklenemezse kutular yine de kullanılabilir.
  }
}

// ---- Uyarla ----
$("form").addEventListener("submit", async (olay) => {
  olay.preventDefault();
  const govde = { cv: $("cv").value, ilan: $("ilan").value, onYazi: $("onYazi").checked };
  const hata = $("hata");
  hata.hidden = true;

  if (!govde.cv.trim() || !govde.ilan.trim()) {
    hata.textContent = !govde.cv.trim() ? "CV metni boş. Önce CV'ni yapıştır." : "İlan metni boş. Başvuracağın ilanı yapıştır.";
    hata.hidden = false;
    return;
  }

  const dugme = $("uyarlaDugmesi");
  dugme.disabled = true;
  dugme.textContent = "Uyarlanıyor…";
  sonucAlani.innerHTML = `<div class="kart bekliyor"><span class="donen"></span> CV'n ilana göre uyarlanıyor. Bu birkaç saniye sürebilir.</div>`;

  try {
    const yanit = await fetch("/api/uyarla", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(govde),
    });
    const veri = await yanit.json();
    if (!yanit.ok) {
      hata.textContent = veri.hata || "Bir sorun oldu, tekrar dene.";
      hata.hidden = false;
      sonucAlani.innerHTML = `<div class="bos"><p>${kacir(hata.textContent)}</p></div>`;
      return;
    }
    sonSonuc = veri;
    sonucuGoster(veri);
    if (window.innerWidth < 900) sonucAlani.scrollIntoView({ behavior: "smooth", block: "start" });
    window.dispatchEvent(new CustomEvent("uyarlandi", { detail: veri }));
  } catch {
    sonucAlani.innerHTML = `<div class="bos"><p>Sunucuya ulaşılamadı. <code>baslat.cmd</code> penceresinin açık olduğundan emin ol.</p></div>`;
  } finally {
    dugme.disabled = false;
    dugme.textContent = "Uyarla";
  }
});

const KAYNAK_ADI = { claude: "Yapay zekâ ile uyarlandı", demo: "Demo modu", yedek: "Yedek sonuç" };

function sonucuGoster(s) {
  const degisenSayisi = s.cv.filter((x) => x.degisti).length;
  const baslik = [s.sirket, s.pozisyon].filter(Boolean).join(" · ");

  const cvSatirlari = s.cv
    .map((x) =>
      x.degisti
        ? `<p class="cv-satir degisti">${kacir(x.metin)}<span class="neden">Neden: ${kacir(x.neden)}</span></p>`
        : `<p class="cv-satir">${kacir(x.metin)}</p>`
    )
    .join("");

  const eksikler = s.eksikler.length
    ? `<ul class="eksikler">${s.eksikler.map((e) => `<li><strong>${kacir(e.beceri)}</strong>${kacir(e.oneri)}</li>`).join("")}</ul>`
    : `<p class="aciklama">İlanın istediği her şey CV'nde görünüyor.</p>`;

  sonucAlani.innerHTML = `
    <div class="kart">
      <div class="kart-baslik">
        <h2>${kacir(baslik || "Uyarlanmış CV")}</h2>
        <span class="etiket ${kacir(s.kaynak)}">${kacir(KAYNAK_ADI[s.kaynak] || s.kaynak)}</span>
      </div>
      ${s.not ? `<p class="not">${kacir(s.not)}</p>` : ""}
      <div id="sonucDugmeleri"></div>
    </div>
    <div class="kart">
      <h2>Uyarlanmış CV</h2>
      <p class="aciklama">${degisenSayisi} satır değişti. Değişen satırlar sarı, altında nedeni yazıyor. CV'nde olmayan hiçbir şey eklenmedi.</p>
      <div class="cv-metni">${cvSatirlari}</div>
    </div>
    <div class="kart">
      <h2>İlanın isteyip CV'nde görünmeyenler</h2>
      <p class="aciklama">Bunlar CV'ne eklenmedi. Gerçekten varsa sen ekle.</p>
      ${eksikler}
    </div>
    ${s.onYazi ? `<div class="kart"><h2>Ön yazı</h2><p class="on-yazi">${kacir(s.onYazi)}</p></div>` : ""}
  `;
  window.dispatchEvent(new CustomEvent("sonuc-gosterildi", { detail: s }));
}

// ---- Word olarak indir ----
window.addEventListener("sonuc-gosterildi", () => {
  const kap = $("sonucDugmeleri");
  if (!kap) return;
  kap.innerHTML = `<button type="button" class="ana-dugme word-dugmesi" id="wordDugmesi">Word olarak indir</button>`;
  $("wordDugmesi").addEventListener("click", wordIndir);
});

async function wordIndir() {
  if (!sonSonuc) return;
  const dugme = $("wordDugmesi");
  dugme.disabled = true;
  dugme.textContent = "Hazırlanıyor…";
  try {
    const yanit = await fetch("/api/word", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sonSonuc),
    });
    if (!yanit.ok) throw new Error();
    const blob = await yanit.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `CV - ${(sonSonuc.sirket || "uyarlanmis").replace(/[\\/:*?"<>|]/g, "")}.docx`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    dugme.textContent = "İndirildi ✓";
  } catch {
    dugme.textContent = "İndirilemedi, tekrar dene";
  } finally {
    dugme.disabled = false;
    setTimeout(() => { if (dugme.isConnected) dugme.textContent = "Word olarak indir"; }, 2500);
  }
}

// ---- Başvurularım ----
async function basvurulariYukle() {
  const kap = $("basvuruListesi");
  let veri;
  try {
    veri = await (await fetch("/api/basvurular")).json();
  } catch {
    kap.innerHTML = `<div class="bos"><p>Liste şu an yüklenemedi.</p></div>`;
    return;
  }
  $("basvuruSayisi").textContent = veri.basvurular.length || "";
  if (!veri.basvurular.length) {
    kap.innerHTML = `<div class="bos"><p>Henüz başvuru yok. Uyarladığın her CV buraya kendiliğinden düşer.</p></div>`;
    return;
  }
  const tarih = (iso) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  const secenekler = (secili) =>
    veri.durumlar.map((d) => `<option${d === secili ? " selected" : ""}>${kacir(d)}</option>`).join("");

  kap.innerHTML = `
    <p class="aciklama">Uyarladığın her CV buraya kendiliğinden düştü. Sen yalnızca durumu güncelle.</p>
    <table class="tablo">
      <thead><tr><th>Şirket</th><th>Pozisyon</th><th>Tarih</th><th>Durum</th><th>Gönderilen CV</th></tr></thead>
      <tbody>
        ${veri.basvurular
          .map(
            (b) => `<tr>
              <td data-baslik="Şirket"><strong>${kacir(b.sirket)}</strong></td>
              <td data-baslik="Pozisyon">${kacir(b.pozisyon)}</td>
              <td data-baslik="Tarih">${kacir(tarih(b.tarih))}</td>
              <td data-baslik="Durum"><select data-id="${kacir(b.id)}" aria-label="Durum: ${kacir(b.sirket)}">${secenekler(b.durum)}</select></td>
              <td data-baslik="CV"><a class="indir" href="/api/basvurular/${encodeURIComponent(b.id)}/word">Word${b.onYaziVar ? " + ön yazı" : ""}</a></td>
            </tr>`
          )
          .join("")}
      </tbody>
    </table>`;

  for (const secim of kap.querySelectorAll("select[data-id]")) {
    secim.addEventListener("change", async () => {
      secim.disabled = true;
      try {
        const yanit = await fetch(`/api/basvurular/${encodeURIComponent(secim.dataset.id)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ durum: secim.value }),
        });
        if (!yanit.ok) throw new Error();
      } catch {
        basvurulariYukle();
      } finally {
        secim.disabled = false;
      }
    });
  }
}
window.addEventListener("basvurular-ac", basvurulariYukle);
window.addEventListener("uyarlandi", basvurulariYukle);

export function sonSonucuAl() {
  return sonSonuc;
}

ornekleriYukle();
basvurulariYukle();
