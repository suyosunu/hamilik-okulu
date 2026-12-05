// Gönderi kartı (1080×1350) ve hikâye kartı (1080×1920).
// Kartı yapay zekâ değil, doğrudan Selma Hanım'ın girdisi çizer.

const YAZI_TIPI = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const KREM = "#FBF6EE";
const KOYU = "#1E1A17";

// ---------- Hesap (DOM'suz, test edilir) ----------

export function satirlaraBol(metin, olc, genislik) {
  const satirlar = [];
  let satir = "";
  const parcalar = [];
  for (const sozcuk of String(metin).split(/\s+/).filter(Boolean)) {
    if (olc(sozcuk) <= genislik) {
      parcalar.push(sozcuk);
      continue;
    }
    let parca = "";
    for (const harf of sozcuk) {
      if (parca && olc(parca + harf) > genislik) {
        parcalar.push(parca);
        parca = "";
      }
      parca += harf;
    }
    if (parca) parcalar.push(parca);
  }
  for (const p of parcalar) {
    const aday = satir ? `${satir} ${p}` : p;
    if (satir && olc(aday) > genislik) {
      satirlar.push(satir);
      satir = p;
    } else {
      satir = aday;
    }
  }
  if (satir) satirlar.push(satir);
  return satirlar;
}

export function menuYerlesimi(urunSayisi, alanYuksekligi, { enBuyuk = 64, enKucuk = 34, carpan = 1.6 } = {}) {
  const n = Math.max(1, urunSayisi);
  const boy = Math.max(enKucuk, Math.min(enBuyuk, Math.floor(alanYuksekligi / (n * carpan))));
  const satirAraligi = Math.floor(boy * carpan); // yukarı yuvarlamak son satırı taşırıyordu
  const sigan = n * satirAraligi <= alanYuksekligi ? urunSayisi : Math.max(1, Math.floor(alanYuksekligi / satirAraligi) - 1);
  return { boy, satirAraligi, sigan };
}

export function sigdir(metin, olc, genislik) {
  if (olc(metin) <= genislik) return metin;
  let s = metin;
  while (s.length > 1 && olc(s.trimEnd() + "…") > genislik) s = s.slice(0, -1);
  return s.trimEnd() + "…";
}

// ---------- Çizim (tarayıcıda) ----------

const font = (agirlik, boy) => `${agirlik} ${boy}px ${YAZI_TIPI}`;

function boyuSigdir(c, metin, genislik, boy, agirlik, enKucuk = 36) {
  let b = boy;
  c.font = font(agirlik, b);
  while (b > enKucuk && c.measureText(metin).width > genislik) {
    b -= 2;
    c.font = font(agirlik, b);
  }
  return b;
}

function kapla(c, foto, x, y, g, y2, yaricap = 0) {
  const oran = Math.max(g / foto.naturalWidth, y2 / foto.naturalHeight);
  const sg = g / oran;
  const sy = y2 / oran;
  const sx = (foto.naturalWidth - sg) / 2;
  const syy = (foto.naturalHeight - sy) / 2;
  c.save();
  if (yaricap) {
    c.beginPath();
    c.roundRect(x, y, g, y2, yaricap);
    c.clip();
  }
  c.drawImage(foto, sx, syy, sg, sy, x, y, g, y2);
  c.restore();
}

function fiyatYazisi(u) {
  return u.fiyat ? `${u.fiyat} TL` : "";
}

function menuToplamYukseklik(urunSayisi, alan) {
  const yer = menuYerlesimi(urunSayisi, alan);
  return (yer.sigan + (yer.sigan < urunSayisi ? 1 : 0)) * yer.satirAraligi;
}

function menuCiz(c, urunler, { x, y: ust, genislik, yukseklik, adRengi, fiyatRengi, cizgiRengi }) {
  const yer = menuYerlesimi(urunler.length, yukseklik);
  // Liste alanın ortasına yerleşir; az ürünlü menüde altta boşluk kalmaz.
  const y = ust + Math.max(0, (yukseklik - menuToplamYukseklik(urunler.length, yukseklik)) / 2);
  const olc = (s) => c.measureText(s).width;
  for (let i = 0; i < yer.sigan; i++) {
    const u = urunler[i];
    const taban = y + yer.satirAraligi * i + yer.boy * 1.05;
    const fiyat = fiyatYazisi(u);
    c.font = font(700, yer.boy);
    const fiyatG = fiyat ? olc(fiyat) : 0;
    c.font = font(500, yer.boy);
    const ad = sigdir(u.ad, olc, genislik - fiyatG - (fiyat ? 40 : 0));
    c.fillStyle = adRengi;
    c.textAlign = "left";
    c.fillText(ad, x, taban);
    if (fiyat) {
      const adSonu = x + olc(ad) + 16;
      const fiyatBasi = x + genislik - fiyatG - 16;
      if (fiyatBasi > adSonu) {
        c.strokeStyle = cizgiRengi;
        c.lineWidth = 3;
        c.setLineDash([3, 12]);
        c.beginPath();
        c.moveTo(adSonu, taban - yer.boy * 0.15);
        c.lineTo(fiyatBasi, taban - yer.boy * 0.15);
        c.stroke();
        c.setLineDash([]);
      }
      c.font = font(700, yer.boy);
      c.fillStyle = fiyatRengi;
      c.textAlign = "right";
      c.fillText(fiyat, x + genislik, taban);
    }
  }
  if (yer.sigan < urunler.length) {
    c.font = font("italic 500", Math.round(yer.boy * 0.8));
    c.fillStyle = adRengi;
    c.textAlign = "left";
    c.fillText("ve daha fazlası vitrinde…", x, y + yer.satirAraligi * yer.sigan + yer.boy);
  }
}

export function gonderiKarti(canvas, { dukkan, urunler, foto = null }) {
  const G = 1080;
  const Y = 1350;
  canvas.width = G;
  canvas.height = Y;
  const c = canvas.getContext("2d");
  const renk = dukkan.renk || "#8B2E3C";

  c.fillStyle = KREM;
  c.fillRect(0, 0, G, Y);

  // Üst bant: dükkân adı
  c.fillStyle = renk;
  c.fillRect(0, 0, G, 190);
  c.fillStyle = "#FFFFFF";
  c.textAlign = "center";
  boyuSigdir(c, dukkan.ad, G - 120, 80, 800);
  c.fillText(dukkan.ad, G / 2, 125);

  let y = 190;
  if (foto) {
    // Uzun menüde fotoğraf kısalır, liste okunur kalır.
    const fotoYuk = urunler.length > 5 ? 380 : 520;
    kapla(c, foto, 0, 190, G, fotoYuk);
    y = 190 + fotoYuk;
  }

  // Başlık
  c.fillStyle = renk;
  c.textAlign = "center";
  c.font = font(800, foto ? 52 : 64);
  y += foto ? 85 : 120;
  c.fillText("Bugünün menüsü", G / 2, y);
  y += foto ? 35 : 60;

  menuCiz(c, urunler, {
    x: 90,
    y,
    genislik: G - 180,
    yukseklik: Y - 70 - y,
    adRengi: KOYU,
    fiyatRengi: renk,
    cizgiRengi: "#C9BCAB",
  });

  // Alt şerit
  c.fillStyle = renk;
  c.fillRect(0, Y - 24, G, 24);
}

export function hikayeKarti(canvas, { dukkan, urunler, hikaye, foto = null }) {
  const G = 1080;
  const Y = 1920;
  canvas.width = G;
  canvas.height = Y;
  const c = canvas.getContext("2d");
  const renk = dukkan.renk || "#8B2E3C";

  c.fillStyle = renk;
  c.fillRect(0, 0, G, Y);

  c.fillStyle = "#FFFFFF";
  c.textAlign = "center";
  boyuSigdir(c, dukkan.ad, G - 160, 64, 800);
  c.fillText(dukkan.ad, G / 2, 170);

  let y = 240;
  if (foto) {
    const fotoYuk = urunler.length > 5 ? 480 : 720;
    kapla(c, foto, 60, y, G - 120, fotoYuk, 36);
    y += fotoYuk;
  }

  // Hikâye metni
  let boy = foto ? 76 : 96;
  let satirlar;
  for (;;) {
    c.font = font(800, boy);
    satirlar = satirlaraBol(hikaye, (s) => c.measureText(s).width, G - 160);
    if (satirlar.length <= 3 || boy <= 52) break;
    boy -= 6;
  }
  satirlar = satirlar.slice(0, 4);
  y += foto ? 130 : 220;
  c.fillStyle = "#FFFFFF";
  for (const s of satirlar) {
    c.fillText(s, G / 2, y);
    y += Math.round(boy * 1.2);
  }

  // Menü paneli: içerik kadar yüksek, kalan alanda ortalı
  const bosUst = y + 30;
  const bosAlt = Y - 110;
  const enFazlaListe = bosAlt - bosUst - 160;
  const panelYuk = Math.min(bosAlt - bosUst, 160 + menuToplamYukseklik(urunler.length, enFazlaListe) + 30);
  const panelUst = bosUst + Math.round((bosAlt - bosUst - panelYuk) / 2);
  const panelAlt = panelUst + panelYuk;
  c.fillStyle = KREM;
  c.beginPath();
  c.roundRect(60, panelUst, G - 120, panelAlt - panelUst, 40);
  c.fill();

  c.fillStyle = renk;
  c.textAlign = "center";
  c.font = font(800, 52);
  c.fillText("Bugünün menüsü", G / 2, panelUst + 90);

  menuCiz(c, urunler, {
    x: 120,
    y: panelUst + 120,
    genislik: G - 240,
    yukseklik: Math.min(enFazlaListe, panelAlt - panelUst - 150),
    adRengi: KOYU,
    fiyatRengi: renk,
    cizgiRengi: "#C9BCAB",
  });
}
