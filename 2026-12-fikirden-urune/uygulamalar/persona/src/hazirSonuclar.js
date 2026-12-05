// Demo modu için, örnek profil + üç örnek ilan üzerine önceden hazırlanmış sonuçlar.
// Bunlar da kural denetiminden geçer (bkz. tests/uyarla.test.js).
import { eksikOnerisi } from "./sozluk.js";

const eksik = (konu) => ({ konu, oneri: eksikOnerisi(konu) });

export const HAZIR_SONUCLAR = {
  lojistik: {
    sirket: "Örnek Lojistik A.Ş.",
    pozisyon: "Depo Operasyonları Stajyeri",
    maddeler: [
      { profilId: "p2", metin: "Tesis planlama ödevinde 4 kişilik ekiple bir deponun raf yerleşimini, toplama mesafesini kısaltacak şekilde yeniden tasarladık." },
      { profilId: "k2", metin: "Gıda bankasında gönüllü olarak stok sayımına ve koli hazırlığına yardım ettim." },
      { profilId: "b1", metin: "Excel'de pivot tablo, DÜŞEYARA ve grafiklerle veri özetleri hazırlayabiliyorum." },
      { profilId: "p1", metin: "Kantinde 3 gün boyunca bekleme sürelerini ölçüp Excel'de analiz ettim ve süreç için öneri sundum." },
      { profilId: "d1", metin: "Doğrusal programlama ile kaynak planlama problemleri çözdüm." },
      { profilId: "l1", metin: "İngilizce B2 seviyesi; teknik metinleri okuyabiliyorum." },
    ],
    eksikler: [eksik("SAP")],
  },
  gida: {
    sirket: "Hayali Gıda Sanayi",
    pozisyon: "Üretim Planlama Stajyeri",
    maddeler: [
      { profilId: "d1", metin: "Yöneylem Araştırması dersinde doğrusal programlama ile üretim ve kaynak planlama problemleri çözdüm." },
      { profilId: "d2", metin: "Olasılık ve İstatistik dersinde veri analizi, hipotez testleri ve regresyon öğrendim." },
      { profilId: "p1", metin: "3 gün boyunca kantin bekleme sürelerini ölçüp Excel'de analiz ettim; kasa düzeni için öneri sundum." },
      { profilId: "b1", metin: "Excel'de pivot tablo ve grafiklerle veri özetleyebiliyorum." },
      { profilId: "b2", metin: "Python ile ders kapsamında basit veri okuma ve hesaplama betikleri yazdım." },
      { profilId: "d3", metin: "Mühendislik Ekonomisi dersinde maliyet ve geri dönüş hesapları yaptım." },
    ],
    eksikler: [eksik("Minitab"), eksik("Lean")],
  },
  otomotiv: {
    sirket: "Kurgu Otomotiv",
    pozisyon: "Kalite Güvence Stajyeri",
    maddeler: [
      { profilId: "d2", metin: "Olasılık ve İstatistik dersinde hipotez testleri, regresyon ve veri analizi öğrendim." },
      { profilId: "p1", metin: "3 gün boyunca topladığım bekleme süresi verilerini Excel'de analiz edip sonucu öneri olarak sundum." },
      { profilId: "b3", metin: "Proje sonuçlarını kısa rapor ve sunumlarla anlattım." },
      { profilId: "p2", metin: "4 kişilik bir ekiple depo raf yerleşimini yeniden tasarladık." },
      { profilId: "b1", metin: "Excel'de pivot tablo ve grafiklerle veri özetleme." },
      { profilId: "k1", metin: "Kulübün etkinlik ekibinde gönüllü olarak 2 sektör söyleşisinin duyuru ve kayıtlarını hazırladım." },
    ],
    eksikler: [eksik("Power BI"), eksik("Six Sigma")],
  },
};
