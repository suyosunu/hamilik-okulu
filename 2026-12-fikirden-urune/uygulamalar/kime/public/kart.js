// Doğum günü kartı: tek çerçeve + 10 motif. Tarayıcıda canvas ile çizilir; yardımcılar Node testlerinde de çalışır.

export const KART = { genislik: 1080, yukseklik: 1920, kenar: 90 };
const YAZI = '"Segoe UI", system-ui, -apple-system, sans-serif';

// ---- Metin yerleşimi -------------------------------------------------------

// Metni, her satırı maksGenislik'i aşmayacak şekilde kelime kelime böler.
export function satirlaraBol(metin, genislikOlc, maksGenislik) {
  const satirlar = [];
  let satir = "";
  for (const kelime of String(metin).split(/\s+/).filter(Boolean)) {
    const aday = satir ? `${satir} ${kelime}` : kelime;
    if (genislikOlc(aday) <= maksGenislik) {
      satir = aday;
      continue;
    }
    if (satir) satirlar.push(satir);
    satir = "";
    // Tek başına sığmayan kelimeyi harf harf böl.
    let parca = "";
    for (const harf of kelime) {
      if (parca && genislikOlc(parca + harf) > maksGenislik) {
        satirlar.push(parca);
        parca = "";
      }
      parca += harf;
    }
    satir = parca;
  }
  if (satir) satirlar.push(satir);
  return satirlar;
}

// Yazı boyutunu büyükten küçüğe deneyerek metni en fazla maksSatir satıra sığdırır.
export function yaziSigdir(metin, genislikOlc, maksGenislik, maksSatir, buyuk, kucuk) {
  for (let boyut = buyuk; boyut >= kucuk; boyut -= 2) {
    const satirlar = satirlaraBol(metin, (s) => genislikOlc(s, boyut), maksGenislik);
    if (satirlar.length <= maksSatir) return { boyut, satirlar };
  }
  // Hâlâ sığmıyorsa en küçük boyutta kes ve "…" ekle.
  const olc = (s) => genislikOlc(s, kucuk);
  const satirlar = satirlaraBol(metin, olc, maksGenislik).slice(0, maksSatir);
  let son = satirlar.at(-1) ?? "";
  while (son && olc(son + "…") > maksGenislik) son = son.slice(0, -1);
  satirlar[satirlar.length - 1] = son.trimEnd() + "…";
  return { boyut: kucuk, satirlar };
}

// ---- Çizim yardımcıları ----------------------------------------------------

function yuvarlakDikdortgen(c, x, y, g, y2, r) {
  c.beginPath();
  c.roundRect(x, y, g, y2, r);
}

function cizgi(c, renk, kalinlik) {
  c.strokeStyle = renk;
  c.lineWidth = kalinlik;
  c.lineCap = "round";
  c.lineJoin = "round";
}

function buhar(c, x, y, s, renk) {
  cizgi(c, renk, s * 0.035);
  for (const dx of [-0.15, 0, 0.15]) {
    c.beginPath();
    c.moveTo(x + dx * s, y);
    c.bezierCurveTo(x + (dx - 0.06) * s, y - 0.08 * s, x + (dx + 0.06) * s, y - 0.14 * s, x + dx * s, y - 0.22 * s);
    c.stroke();
  }
}

// ---- Motifler ---------------------------------------------------------------
// Her motif: arka (zemin), on (yazı), vurgu (başlık ve süs) ve cizim(c, x, y, s, palet).

export const MOTIFLER = {
  kahve: {
    arka: "#3b2418", on: "#fff4e6", vurgu: "#f0b46a",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      yuvarlakDikdortgen(c, x - 0.3 * s, y - 0.15 * s, 0.6 * s, 0.5 * s, 0.08 * s);
      c.fill();
      cizgi(c, p.on, 0.06 * s);
      c.beginPath();
      c.arc(x + 0.32 * s, y + 0.08 * s, 0.11 * s, -Math.PI / 2, Math.PI / 2);
      c.stroke();
      c.fillStyle = p.vurgu;
      c.fillRect(x - 0.42 * s, y + 0.38 * s, 0.84 * s, 0.05 * s);
      buhar(c, x, y - 0.22 * s, s, p.vurgu);
    },
  },
  kitap: {
    arka: "#1e3a5f", on: "#f8f4ea", vurgu: "#f2c14e",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      for (const yon of [-1, 1]) {
        c.beginPath();
        c.moveTo(x, y - 0.18 * s);
        c.quadraticCurveTo(x + yon * 0.2 * s, y - 0.28 * s, x + yon * 0.42 * s, y - 0.22 * s);
        c.lineTo(x + yon * 0.42 * s, y + 0.25 * s);
        c.quadraticCurveTo(x + yon * 0.2 * s, y + 0.18 * s, x, y + 0.28 * s);
        c.closePath();
        c.fill();
        cizgi(c, p.arka, 0.018 * s);
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(x + yon * 0.08 * s, y - 0.1 * s + i * 0.09 * s);
          c.lineTo(x + yon * 0.34 * s, y - 0.13 * s + i * 0.09 * s);
          c.stroke();
        }
      }
      cizgi(c, p.vurgu, 0.03 * s);
      c.beginPath();
      c.moveTo(x, y - 0.18 * s);
      c.lineTo(x, y + 0.28 * s);
      c.stroke();
    },
  },
  muzik: {
    arka: "#2b1b4a", on: "#fdf2ff", vurgu: "#ff7ab6",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      for (const dx of [-0.2, 0.2]) {
        c.beginPath();
        c.ellipse(x + dx * s - 0.06 * s, y + 0.25 * s, 0.11 * s, 0.08 * s, -0.4, 0, Math.PI * 2);
        c.fill();
        c.fillRect(x + dx * s + 0.02 * s, y - 0.3 * s, 0.04 * s, 0.56 * s);
      }
      c.fillStyle = p.vurgu;
      c.beginPath();
      c.moveTo(x - 0.16 * s, y - 0.3 * s);
      c.lineTo(x + 0.26 * s, y - 0.38 * s);
      c.lineTo(x + 0.26 * s, y - 0.26 * s);
      c.lineTo(x - 0.16 * s, y - 0.18 * s);
      c.closePath();
      c.fill();
    },
  },
  doga: {
    arka: "#1f4d3a", on: "#f1fbf3", vurgu: "#f6c453",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.vurgu;
      c.beginPath();
      c.arc(x + 0.25 * s, y - 0.25 * s, 0.1 * s, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = p.on;
      c.beginPath();
      c.moveTo(x - 0.45 * s, y + 0.3 * s);
      c.lineTo(x - 0.15 * s, y - 0.2 * s);
      c.lineTo(x + 0.05 * s, y + 0.1 * s);
      c.lineTo(x + 0.18 * s, y - 0.05 * s);
      c.lineTo(x + 0.45 * s, y + 0.3 * s);
      c.closePath();
      c.fill();
      c.fillStyle = p.vurgu;
      c.beginPath();
      c.moveTo(x - 0.1 * s, y + 0.3 * s);
      c.lineTo(x + 0.02 * s, y + 0.12 * s);
      c.lineTo(x + 0.14 * s, y + 0.3 * s);
      c.closePath();
      c.fill();
    },
  },
  oyun: {
    arka: "#14213d", on: "#ffffff", vurgu: "#4cc9f0",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      yuvarlakDikdortgen(c, x - 0.42 * s, y - 0.18 * s, 0.84 * s, 0.4 * s, 0.2 * s);
      c.fill();
      c.fillStyle = p.arka;
      c.fillRect(x - 0.3 * s, y - 0.015 * s, 0.16 * s, 0.05 * s);
      c.fillRect(x - 0.245 * s, y - 0.07 * s, 0.05 * s, 0.16 * s);
      c.fillStyle = p.vurgu;
      for (const [dx, dy] of [[0.22, -0.05], [0.3, 0.03], [0.14, 0.03], [0.22, 0.11]]) {
        c.beginPath();
        c.arc(x + dx * s, y + dy * s, 0.035 * s, 0, Math.PI * 2);
        c.fill();
      }
    },
  },
  spor: {
    arka: "#7a1f1f", on: "#fff8f0", vurgu: "#ffd166",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      c.beginPath();
      c.arc(x, y, 0.32 * s, 0, Math.PI * 2);
      c.fill();
      cizgi(c, p.arka, 0.025 * s);
      c.beginPath();
      c.arc(x, y, 0.32 * s, 0, Math.PI * 2);
      c.moveTo(x - 0.32 * s, y);
      c.lineTo(x + 0.32 * s, y);
      c.moveTo(x, y - 0.32 * s);
      c.lineTo(x, y + 0.32 * s);
      c.stroke();
      c.beginPath();
      c.arc(x - 0.42 * s, y, 0.3 * s, -0.75, 0.75);
      c.stroke();
      c.beginPath();
      c.arc(x + 0.42 * s, y, 0.3 * s, Math.PI - 0.75, Math.PI + 0.75);
      c.stroke();
      cizgi(c, p.vurgu, 0.03 * s);
      for (const dy of [-0.12, 0, 0.12]) {
        c.beginPath();
        c.moveTo(x - 0.62 * s, y + dy * s);
        c.lineTo(x - 0.42 * s, y + dy * s);
        c.stroke();
      }
    },
  },
  evcil: {
    arka: "#fde7d3", on: "#3a2418", vurgu: "#e76f51",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      for (const yon of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + yon * 0.3 * s, y - 0.05 * s);
        c.lineTo(x + yon * 0.28 * s, y - 0.4 * s);
        c.lineTo(x + yon * 0.08 * s, y - 0.22 * s);
        c.closePath();
        c.fill();
      }
      c.beginPath();
      c.ellipse(x, y + 0.02 * s, 0.33 * s, 0.28 * s, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = p.arka;
      for (const yon of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + yon * 0.12 * s, y - 0.03 * s, 0.04 * s, 0.06 * s, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = p.vurgu;
      c.beginPath();
      c.moveTo(x - 0.04 * s, y + 0.07 * s);
      c.lineTo(x + 0.04 * s, y + 0.07 * s);
      c.lineTo(x, y + 0.12 * s);
      c.closePath();
      c.fill();
      cizgi(c, p.arka, 0.012 * s);
      for (const yon of [-1, 1]) {
        for (const dy of [0.08, 0.14]) {
          c.beginPath();
          c.moveTo(x + yon * 0.1 * s, y + dy * s);
          c.lineTo(x + yon * 0.28 * s, y + (dy - 0.02) * s);
          c.stroke();
        }
      }
    },
  },
  mutfak: {
    arka: "#8c2f1b", on: "#fff6ea", vurgu: "#ffc857",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      yuvarlakDikdortgen(c, x - 0.32 * s, y - 0.08 * s, 0.64 * s, 0.38 * s, 0.06 * s);
      c.fill();
      yuvarlakDikdortgen(c, x - 0.36 * s, y - 0.16 * s, 0.72 * s, 0.08 * s, 0.04 * s);
      c.fill();
      c.fillRect(x - 0.05 * s, y - 0.22 * s, 0.1 * s, 0.07 * s);
      cizgi(c, p.on, 0.05 * s);
      for (const yon of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + yon * 0.32 * s, y + 0.02 * s);
        c.lineTo(x + yon * 0.44 * s, y + 0.02 * s);
        c.stroke();
      }
      c.fillStyle = p.vurgu;
      c.fillRect(x - 0.32 * s, y + 0.06 * s, 0.64 * s, 0.05 * s);
      buhar(c, x, y - 0.26 * s, s, p.vurgu);
    },
  },
  sanat: {
    arka: "#fff3d6", on: "#222222", vurgu: "#3a86ff",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      c.beginPath();
      c.ellipse(x, y, 0.4 * s, 0.3 * s, -0.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = p.arka;
      c.beginPath();
      c.arc(x + 0.18 * s, y + 0.1 * s, 0.06 * s, 0, Math.PI * 2);
      c.fill();
      const renkler = ["#ff595e", "#ffca3a", "#8ac926", p.vurgu, "#ff924c"];
      renkler.forEach((renk, i) => {
        const a = -2.6 + i * 0.55;
        c.fillStyle = renk;
        c.beginPath();
        c.arc(x + Math.cos(a) * 0.24 * s, y + Math.sin(a) * 0.16 * s, 0.055 * s, 0, Math.PI * 2);
        c.fill();
      });
    },
  },
  film: {
    arka: "#111111", on: "#f5f5f5", vurgu: "#e63946",
    cizim(c, x, y, s, p) {
      c.fillStyle = p.on;
      c.fillRect(x - 0.42 * s, y - 0.22 * s, 0.84 * s, 0.44 * s);
      c.fillStyle = p.arka;
      for (let i = 0; i < 8; i++) {
        const dx = -0.37 + i * 0.105;
        c.fillRect(x + dx * s, y - 0.19 * s, 0.05 * s, 0.05 * s);
        c.fillRect(x + dx * s, y + 0.14 * s, 0.05 * s, 0.05 * s);
      }
      c.fillStyle = p.vurgu;
      for (const dx of [-0.26, 0.02]) c.fillRect(x + dx * s, y - 0.1 * s, 0.24 * s, 0.2 * s);
    },
  },
};

// ---- Kartın tamamı -----------------------------------------------------------

// Aynı ad her seferinde aynı konfeti dizilimini verir.
function tohumluRastgele(metin) {
  let t = 2166136261;
  for (const h of metin) t = Math.imul(t ^ h.codePointAt(0), 16777619);
  return () => ((t = Math.imul(t ^ (t >>> 15), 2246822507) >>> 0) % 10000) / 10000;
}

export function kartCiz(canvas, { ad, motif, mesaj }) {
  const { genislik: G, yukseklik: Y, kenar: K } = KART;
  canvas.width = G;
  canvas.height = Y;
  const c = canvas.getContext("2d");
  const p = MOTIFLER[motif] ?? MOTIFLER.kahve;
  const olc = (s, boyut, kalin = 700) => {
    c.font = `${kalin} ${boyut}px ${YAZI}`;
    return c.measureText(s).width;
  };

  c.fillStyle = p.arka;
  c.fillRect(0, 0, G, Y);

  // Konfeti
  const r = tohumluRastgele(ad ?? "");
  for (let i = 0; i < 46; i++) {
    c.fillStyle = i % 3 ? p.vurgu : p.on;
    c.globalAlpha = 0.35;
    const x = r() * G;
    const yy = r() < 0.5 ? r() * 260 : Y - r() * 220;
    c.save();
    c.translate(x, yy);
    c.rotate(r() * Math.PI);
    c.fillRect(-10, -4, 20, 8);
    c.restore();
  }
  c.globalAlpha = 1;

  // Çerçeve
  cizgi(c, p.vurgu, 6);
  yuvarlakDikdortgen(c, K / 2, K / 2, G - K, Y - K, 40);
  c.stroke();

  // Motif
  p.cizim(c, G / 2, 560, 680, p);

  // Başlık ve ad
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillStyle = p.vurgu;
  c.font = `700 76px ${YAZI}`;
  c.fillText("İyi ki doğdun,", G / 2, 1020);

  const adYazi = yaziSigdir(`${ad}!`, (s, b) => olc(s, b, 800), G - 2 * K - 40, 1, 150, 56);
  c.fillStyle = p.on;
  c.font = `800 ${adYazi.boyut}px ${YAZI}`;
  c.fillText(adYazi.satirlar[0], G / 2, 1020 + adYazi.boyut + 20);

  // Mesaj
  if (mesaj) {
    const { boyut, satirlar } = yaziSigdir(mesaj, (s, b) => olc(s, b, 500), G - 2 * K - 60, 7, 58, 38);
    const satirAraligi = boyut * 1.35;
    const ust = 1300;
    c.font = `500 ${boyut}px ${YAZI}`;
    c.fillStyle = p.on;
    satirlar.forEach((s, i) => c.fillText(s, G / 2, ust + boyut + i * satirAraligi));
  }
}
