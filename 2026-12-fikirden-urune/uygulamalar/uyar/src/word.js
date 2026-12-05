import { Document, Packer, Paragraph, TextRun, PageBreak } from "docx";

const YAZI = "Calibri";
const BUYUK_HARF_BASLIK = /^[\p{Lu}\d\s&/()·.,-]+$/u;

function cvParagrafi(metin, ilkSatir) {
  const temiz = metin.trimEnd();
  if (!temiz.trim()) return new Paragraph({ children: [] });
  if (ilkSatir) {
    return new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: temiz.trim(), bold: true, size: 32, font: YAZI })] });
  }
  if (BUYUK_HARF_BASLIK.test(temiz.trim()) && /\p{L}/u.test(temiz)) {
    return new Paragraph({
      spacing: { before: 160, after: 60 },
      border: { bottom: { style: "single", size: 6, color: "0B3D91", space: 1 } },
      children: [new TextRun({ text: temiz.trim(), bold: true, size: 24, color: "0B3D91", font: YAZI })],
    });
  }
  const madde = temiz.match(/^\s*[-•*·]\s+(.*)$/);
  if (madde) {
    return new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: madde[1], size: 22, font: YAZI })] });
  }
  return new Paragraph({ children: [new TextRun({ text: temiz, size: 22, font: YAZI })] });
}

/** Uyarlanmış CV'yi (ve varsa ön yazıyı) .docx olarak üretir. */
export async function wordOlustur(sonuc) {
  const satirlar = (sonuc.cv ?? []).map((s) => String(s.metin ?? ""));
  const ilkDolu = satirlar.findIndex((s) => s.trim());
  const cocuklar = satirlar.map((s, i) => cvParagrafi(s, i === ilkDolu));

  if (sonuc.onYazi) {
    cocuklar.push(new Paragraph({ children: [new PageBreak()] }));
    for (const s of String(sonuc.onYazi).split(/\r?\n/)) {
      cocuklar.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: s, size: 22, font: YAZI })] }));
    }
  }

  const belge = new Document({
    creator: "Uyar",
    title: `CV - ${sonuc.sirket || "uyarlanmış"}`,
    sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children: cocuklar }],
  });
  return Packer.toBuffer(belge);
}

/** İndirilecek dosyanın adı. */
export function dosyaAdi(sonuc) {
  const sirket = String(sonuc?.sirket ?? "").replace(/[\\/:*?"<>|]/g, "").trim();
  return `CV - ${sirket || "uyarlanmis"}.docx`;
}
