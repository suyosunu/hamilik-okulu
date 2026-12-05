// Hayali örnekler. Kişi, okul ve şirketlerin hepsi uydurmadır.

export const ORNEK_CV = `DENİZ ARSLAN
Endüstri mühendisliği 2. sınıf öğrencisi · deniz.arslan@ornek.com · 0500 000 00 00

EĞİTİM
Kuzeykent Üniversitesi, Endüstri Mühendisliği (2024 - devam ediyor), GNO 3,12/4

DENEYİM
Çınar Kafe, yarı zamanlı çalışan (2025 yazı)
- Yoğun saatlerde sipariş ve kasa işlerini yürüttüm.
- Haftalık malzeme sayımına yardım ettim.
Kuzeykent Endüstri Mühendisliği Kulübü, etkinlik ekibi üyesi (2024 - devam ediyor)
- 150 kişilik kariyer gününün kayıt masasını organize ettim.

PROJELER
Yemekhane kuyruk analizi (ders projesi)
- Öğle saatlerinde kuyrukta bekleme süresini ölçtüm ve Excel'de analiz ettim.
- İki kasa yerine üç kasa açılırsa bekleme süresinin yarıya ineceğini gösterdim.

BECERİLER
Excel (pivot tablo, grafik), temel Python, Word, PowerPoint

DİLLER
İngilizce (B2), Türkçe (anadil)`;

const ILAN_DEPO = `Demirkaya Lojistik - Depo Operasyonları Stajyeri (Yaz 2026)

Demirkaya Lojistik olarak Gebze deposunda 8 hafta sürecek yaz stajı için endüstri mühendisliği öğrencileri arıyoruz.

Neler yapacaksın:
- Günlük envanter sayımı ve stok takibine destek olmak
- Depo içi süreçlerde darboğazları bulup iyileştirme önerileri hazırlamak
- Haftalık operasyon raporlarını Excel'de hazırlamak

Aradıklarımız:
- Endüstri mühendisliği 2. veya 3. sınıf öğrencisi
- İyi derecede Excel bilgisi
- SAP bilgisi tercih sebebidir
- İngilizce okuma ve yazma
- Takım çalışmasına yatkınlık`;

const ILAN_URETIM = `Ekinova Gıda - Üretim Planlama Stajyeri

Ekinova Gıda üretim planlama ekibine katılacak stajyer arkadaş arıyoruz.

Görevler:
- Haftalık üretim planının hazırlanmasına destek
- Hat verimliliği ve duruş sürelerinin analizi
- Kapasite ve bekleme süresi hesapları

Aranan nitelikler:
- Endüstri mühendisliği öğrencisi
- Excel'de veri analizi
- Minitab veya benzeri bir istatistik programı bilgisi
- Analitik düşünme, düzenli çalışma`;

const ILAN_VERI = `Mavikuş Perakende - Veri Analizi Stajyeri

Mavikuş Perakende mağaza verilerini analiz edecek bir stajyer arıyor.

Sorumluluklar:
- Mağaza satış ve müşteri verilerini temizlemek ve analiz etmek
- Haftalık satış raporları ve grafikler hazırlamak
- Bulguları ekibe sunmak

Aranan özellikler:
- Excel'de pivot tablo ve grafik
- Python ile veri analizi
- Power BI deneyimi tercih sebebidir
- İyi derecede İngilizce`;

// Hazır demo sonuçları. Hepsi uydurma denetiminden geçmek zorundadır (test/denetim.test.js).
const satir = (metin, neden = "") => ({ metin, degisti: Boolean(neden), neden });

const DEMO_DEPO = {
  sirket: "Demirkaya Lojistik",
  pozisyon: "Depo Operasyonları Stajyeri",
  cv: [
    satir("DENİZ ARSLAN"),
    satir("Endüstri mühendisliği 2. sınıf öğrencisi · stok, sayım ve süreç iyileştirmeye ilgi duyuyor", "İlanın odaklandığı stok ve süreç işlerine ilgi baştan görünsün."),
    satir("deniz.arslan@ornek.com · 0500 000 00 00"),
    satir(""),
    satir("EĞİTİM"),
    satir("Kuzeykent Üniversitesi, Endüstri Mühendisliği (2024 - devam ediyor), GNO 3,12/4"),
    satir(""),
    satir("PROJELER", "Proje, ilandaki darboğaz ve iyileştirme işine en yakın deneyim. Bu yüzden deneyimin önüne alındı."),
    satir("Yemekhane kuyruk analizi (ders projesi)"),
    satir("- Öğle saatlerinde kuyruktaki darboğazı ölçtüm, bekleme sürelerini Excel'de analiz ettim.", "İlandaki 'darboğaz' sözcüğüyle aynı dil kullanıldı."),
    satir("- İki kasa yerine üç kasa açılırsa bekleme süresinin yarıya ineceğini gösteren bir iyileştirme önerisi hazırladım.", "'İyileştirme önerisi hazırlamak' ilandaki görevin birebir karşılığı."),
    satir(""),
    satir("DENEYİM"),
    satir("Çınar Kafe, yarı zamanlı çalışan (2025 yazı)"),
    satir("- Haftalık malzeme sayımında görev aldım ve stok takibine destek oldum.", "Sayım deneyimi ilandaki envanter işine en yakın madde. Bu yüzden başa alındı."),
    satir("- Yoğun saatlerde sipariş ve kasa işlerini yürüttüm."),
    satir("Kuzeykent Endüstri Mühendisliği Kulübü, etkinlik ekibi üyesi (2024 - devam ediyor)"),
    satir("- 150 kişilik kariyer gününün kayıt masasını ekip içinde organize ettim.", "İlandaki 'takım çalışması' beklentisine bağlandı."),
    satir(""),
    satir("BECERİLER"),
    satir("Excel (pivot tablo, grafik), temel Python, Word, PowerPoint"),
    satir(""),
    satir("DİLLER"),
    satir("İngilizce (B2), Türkçe (anadil)"),
  ],
  eksikler: [
    { beceri: "SAP", oneri: "İlan SAP bilgisini tercih sebebi sayıyor, CV'nde görünmüyor. Bir derste ya da kursta kullandıysan ekle. Kullanmadıysan mülakatta öğrenmeye açık olduğunu söyleyebilirsin." },
    { beceri: "Depo ya da lojistik deneyimi", oneri: "Doğrudan deneyimin yok. Kafedeki sayım işini bu yüzden öne aldık. Kampüste ya da kulüpte malzeme takibi yaptıysan onu da ekle." },
  ],
  onYazi: `Merhaba,

Demirkaya Lojistik'in Depo Operasyonları Stajyeri ilanını büyük bir ilgiyle okudum. Kuzeykent Üniversitesi'nde endüstri mühendisliği 2. sınıf öğrencisiyim.

Bir ders projesinde yemekhanedeki kuyruğu inceledim. Bekleme sürelerini ölçüp Excel'de analiz ettim ve üç kasa açılırsa bekleme süresinin yarıya ineceğini gösterdim. Darboğaz bulup iyileştirme önerisi hazırlamak, ilanda anlattığınız işe en çok benzeyen deneyimim.

Çınar Kafe'de çalışırken haftalık malzeme sayımında görev aldım. Sayımın ve stok takibinin küçük bir işletmede bile ne kadar önemli olduğunu orada gördüm.

Deponuzda bu deneyimi büyütmek ve sizden öğrenmek isterim. Görüşme fırsatı için teşekkür ederim.

Deniz Arslan`,
};

const DEMO_URETIM = {
  sirket: "Ekinova Gıda",
  pozisyon: "Üretim Planlama Stajyeri",
  cv: [
    satir("DENİZ ARSLAN"),
    satir("Endüstri mühendisliği 2. sınıf öğrencisi · kapasite ve bekleme süresi analizine ilgi duyuyor", "İlandaki 'kapasite ve bekleme süresi hesapları' görevine doğrudan bağlandı."),
    satir("deniz.arslan@ornek.com · 0500 000 00 00"),
    satir(""),
    satir("EĞİTİM"),
    satir("Kuzeykent Üniversitesi, Endüstri Mühendisliği (2024 - devam ediyor), GNO 3,12/4"),
    satir(""),
    satir("PROJELER", "Bu ilan için en güçlü kanıt proje. Deneyimin önüne alındı."),
    satir("Yemekhane kuyruk analizi (ders projesi)"),
    satir("- Öğle saatlerinde bekleme sürelerini ölçtüm ve verileri Excel'de analiz ettim.", "İlandaki 'Excel'de veri analizi' ifadesiyle aynı dil."),
    satir("- Kasa sayısını kapasite olarak ele aldım: iki kasa yerine üç kasa açılırsa bekleme süresinin yarıya ineceğini gösterdim.", "Proje bir kapasite hesabı olarak anlatıldı. İlanın diliyle aynı."),
    satir(""),
    satir("DENEYİM"),
    satir("Çınar Kafe, yarı zamanlı çalışan (2025 yazı)"),
    satir("- Yoğun saatlerde sipariş ve kasa işlerini düzenli bir şekilde yürüttüm.", "İlandaki 'düzenli çalışma' beklentisine bağlandı."),
    satir("- Haftalık malzeme sayımına yardım ettim."),
    satir("Kuzeykent Endüstri Mühendisliği Kulübü, etkinlik ekibi üyesi (2024 - devam ediyor)"),
    satir("- 150 kişilik kariyer gününün kayıt masasını organize ettim."),
    satir(""),
    satir("BECERİLER"),
    satir("Excel (pivot tablo, grafik, veri analizi), temel Python, Word, PowerPoint", "Excel'i nasıl kullandığın ilana göre açıldı."),
    satir(""),
    satir("DİLLER"),
    satir("İngilizce (B2), Türkçe (anadil)"),
  ],
  eksikler: [
    { beceri: "Minitab", oneri: "İlan Minitab ya da benzeri bir istatistik programı istiyor, CV'nde görünmüyor. Bir istatistik dersinde kullandıysan programın adını ekle." },
    { beceri: "Üretim hattı deneyimi", oneri: "Hat verimliliği ve duruş süresi analizi için doğrudan deneyimin yok. Fabrika gezisi ya da üretimle ilgili bir ders projen varsa ekle." },
  ],
  onYazi: `Merhaba,

Ekinova Gıda'nın Üretim Planlama Stajyeri ilanı için yazıyorum. Kuzeykent Üniversitesi'nde endüstri mühendisliği 2. sınıf öğrencisiyim.

İlanda kapasite ve bekleme süresi hesaplarından söz ediyorsunuz. Bir ders projesinde yemekhanedeki bekleme sürelerini ölçüp Excel'de analiz ettim ve kasa sayısı ikiden üçe çıkarsa bekleme süresinin yarıya ineceğini gösterdim. Aynı bakışı bir üretim hattında denemek isterim.

Ekibinizde öğrenmek ve katkı vermek için görüşme fırsatını çok isterim.

Deniz Arslan`,
};

const DEMO_VERI = {
  sirket: "Mavikuş Perakende",
  pozisyon: "Veri Analizi Stajyeri",
  cv: [
    satir("DENİZ ARSLAN"),
    satir("Endüstri mühendisliği 2. sınıf öğrencisi · veri analizi ve raporlamaya ilgi duyuyor", "İlanın odağı veri analizi. Baştan görünsün."),
    satir("deniz.arslan@ornek.com · 0500 000 00 00"),
    satir(""),
    satir("BECERİLER", "Bu ilan önce araçlara bakıyor. Beceriler en üste alındı."),
    satir("Excel (pivot tablo, grafik), temel Python, Word, PowerPoint"),
    satir(""),
    satir("EĞİTİM"),
    satir("Kuzeykent Üniversitesi, Endüstri Mühendisliği (2024 - devam ediyor), GNO 3,12/4"),
    satir(""),
    satir("PROJELER"),
    satir("Yemekhane kuyruk analizi (ders projesi)"),
    satir("- Öğle saatlerinde bekleme süresi verisi topladım, Excel'de pivot tablo ve grafiklerle analiz ettim.", "İlandaki 'pivot tablo ve grafik' beklentisine bağlandı. Pivot ve grafik becerileri CV'nde zaten vardı."),
    satir("- Bulguları sundum: iki kasa yerine üç kasa açılırsa bekleme süresinin yarıya ineceğini gösterdim.", "İlandaki 'bulguları ekibe sunmak' görevine bağlandı."),
    satir(""),
    satir("DENEYİM"),
    satir("Çınar Kafe, yarı zamanlı çalışan (2025 yazı)"),
    satir("- Yoğun saatlerde sipariş ve kasa işlerini yürüttüm, müşteriyle doğrudan çalıştım.", "Perakende ve müşteri tarafını gördüğün yer burası."),
    satir("- Haftalık malzeme sayımına yardım ettim."),
    satir("Kuzeykent Endüstri Mühendisliği Kulübü, etkinlik ekibi üyesi (2024 - devam ediyor)"),
    satir("- 150 kişilik kariyer gününün kayıt masasını organize ettim."),
    satir(""),
    satir("DİLLER"),
    satir("İngilizce (B2), Türkçe (anadil)"),
  ],
  eksikler: [
    { beceri: "Power BI", oneri: "İlan Power BI'ı tercih sebebi sayıyor, CV'nde görünmüyor. Ücretsiz sürümüyle yemekhane verinden küçük bir pano yapıp CV'ne proje olarak ekleyebilirsin." },
    { beceri: "Python ile veri analizi", oneri: "CV'nde 'temel Python' yazıyor ama Python'la yaptığın bir analiz yok. Varsa küçük bir örneği projelere ekle." },
  ],
  onYazi: `Merhaba,

Mavikuş Perakende'nin Veri Analizi Stajyeri ilanı için yazıyorum. Kuzeykent Üniversitesi'nde endüstri mühendisliği 2. sınıf öğrencisiyim.

Bir ders projesinde yemekhanedeki bekleme süresi verisini topladım, Excel'de pivot tablo ve grafiklerle analiz ettim ve bulgularımı sundum. Çınar Kafe'de kasada çalışırken de müşteri tarafını yakından gördüm.

Mağaza verileriyle çalışmak ve Python bilgimi gerçek bir işte geliştirmek isterim. Görüşme fırsatı için teşekkür ederim.

Deniz Arslan`,
};

export const ORNEK_ILANLAR = [
  { kimlik: "depo", baslik: "Demirkaya Lojistik · Depo stajı", metin: ILAN_DEPO, demo: DEMO_DEPO },
  { kimlik: "uretim", baslik: "Ekinova Gıda · Üretim planlama", metin: ILAN_URETIM, demo: DEMO_URETIM },
  { kimlik: "veri", baslik: "Mavikuş Perakende · Veri analizi", metin: ILAN_VERI, demo: DEMO_VERI },
];

const sade = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/** Girdi örnek CV + örnek ilanlardan biriyse o ilanı döndürür, değilse null. */
export function ornekEslesmesi(cv, ilan) {
  if (sade(cv) !== sade(ORNEK_CV)) return null;
  return ORNEK_ILANLAR.find((o) => sade(o.metin) === sade(ilan)) ?? null;
}

/** Hazır demo sonucunu Sonuc şekline getirir. */
export function demoSonucu(ornek, onYazi) {
  const d = ornek.demo;
  return {
    kaynak: "demo",
    not: "Demo modu: hazır örnek sonuç gösteriliyor.",
    sirket: d.sirket,
    pozisyon: d.pozisyon,
    cv: d.cv.map((s) => ({ ...s })),
    eksikler: d.eksikler.map((e) => ({ ...e })),
    onYazi: onYazi ? d.onYazi : null,
  };
}
