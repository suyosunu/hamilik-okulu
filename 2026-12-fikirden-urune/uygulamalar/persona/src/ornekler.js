// Tüm kişiler, okullar, şirketler ve ilanlar hayalidir.

export const ornekProfil = {
  ornek: true,
  kimlik: {
    ad: "Deniz Arslan",
    okul: "Kuzey Ufuk Üniversitesi",
    bolum: "Endüstri Mühendisliği",
    sinif: "2. sınıf",
    eposta: "deniz.arslan@ornek.edu.tr",
    telefon: "0500 000 00 00",
  },
  maddeler: [
    { id: "d1", tur: "ders", baslik: "Yöneylem Araştırması", aciklama: "Doğrusal programlama ile üretim ve kaynak planlama problemleri çözdüm." },
    { id: "d2", tur: "ders", baslik: "Olasılık ve İstatistik", aciklama: "Veri analizi, hipotez testleri ve regresyon konularını öğrendim." },
    { id: "d3", tur: "ders", baslik: "Mühendislik Ekonomisi", aciklama: "Yatırım projelerinde maliyet ve geri dönüş hesapları yaptım." },
    { id: "p1", tur: "proje", baslik: "Kantin kuyruğu analizi", aciklama: "Okul kantininde 3 gün boyunca bekleme sürelerini ölçtüm, verileri Excel'de analiz ettim ve kasa düzeni için öneri sundum." },
    { id: "p2", tur: "proje", baslik: "Depo yerleşim tasarımı", aciklama: "Tesis planlama ödevinde 4 kişilik ekiple bir deponun raf yerleşimini, toplama mesafesini ve stok akışını iyileştirecek şekilde yeniden tasarladık." },
    { id: "k1", tur: "kulup", baslik: "Endüstri Mühendisliği Kulübü", aciklama: "Etkinlik ekibinde gönüllüyüm; 2 sektör söyleşisinin duyurusunu ve katılımcı kayıtlarını hazırladım." },
    { id: "k2", tur: "kulup", baslik: "Mahalle gıda bankası", aciklama: "Gönüllü olarak stok sayımına ve bağış kolilerinin hazırlanmasına yardım ettim." },
    { id: "b1", tur: "beceri", baslik: "Excel", aciklama: "Pivot tablo, DÜŞEYARA ve grafiklerle veri özetleme." },
    { id: "b2", tur: "beceri", baslik: "Python (temel)", aciklama: "Ders kapsamında basit veri okuma ve hesaplama betikleri yazdım." },
    { id: "b3", tur: "beceri", baslik: "Sunum ve rapor yazma", aciklama: "Proje sonuçlarını kısa rapor ve sunumlarla anlattım." },
    { id: "l1", tur: "dil", baslik: "İngilizce", aciklama: "B2 seviyesi; teknik metinleri okuyabiliyorum." },
  ],
};

export const ornekIlanlar = [
  {
    id: "lojistik",
    baslik: "Depo operasyonları stajı",
    metin: `Şirket: Örnek Lojistik A.Ş.
Pozisyon: Depo Operasyonları Stajyeri

Depo ekibimizde yaz dönemi boyunca çalışacak stajyer arıyoruz.
- Stok takibi ve sayım süreçlerine destek
- Raf yerleşimi ve toplama süreçlerinde iyileştirme önerileri
- Excel ile günlük raporların hazırlanması
- SAP bilgisi tercih sebebidir
- İyi derecede İngilizce`,
  },
  {
    id: "gida",
    baslik: "Üretim planlama stajı",
    metin: `Şirket: Hayali Gıda Sanayi
Pozisyon: Üretim Planlama Stajyeri

Üretim planlama departmanımızda staj imkânı.
- Haftalık üretim planlarının hazırlanmasına destek
- Kapasite ve kaynak planlama analizleri
- Veri analizi ve istatistik bilgisi
- Minitab veya benzeri araç deneyimi artı
- Lean üretim prensiplerine ilgi`,
  },
  {
    id: "otomotiv",
    baslik: "Kalite stajı",
    metin: `Şirket: Kurgu Otomotiv
Pozisyon: Kalite Güvence Stajyeri

Kalite ekibimize katılacak stajyer arıyoruz.
- Hata verilerinin istatistik yöntemlerle analizi
- Power BI ile kalite panolarının güncellenmesi
- Six Sigma projelerine destek
- Raporlama ve sunum becerisi
- Takım çalışmasına yatkınlık`,
  },
];
