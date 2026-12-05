# Vitrin: tasarım belgesi

*Tarih: 2026-12-01 · Durum: onaylandı*

## 1. Neden var?

Mahalle esnafının ürünü iyi ama sesi duyulmuyor. Instagram hesabı var, ama paylaşım yeğen geldiğinde yapılıyor, o da ayda bir. Sorun beceriden çok **süreklilik**: iş başka birine bağlı olduğu için yarım kalıyor.

Vitrin, esnafın her sabah **kendi başına** paylaşım yapabilmesini sağlar. Dükkânın adı ve bugünün menüsü yazılınca gönderi kartı, gönderi metni ve hikâye hazır olur.

Bir öğrenci Vitrin'i esnafa aylık hizmet olarak sunar: kurulumu yapar ve destek verir. Ürünü her gün kullanan esnafın kendisidir.

## 2. Kimin için?

**Selma Hanım** (48, hayali kişi). Pera Köşe Kafe'nin sahibi, tatlıları kendisi yapıyor. Instagram hesabı var ama boş duruyor.

**Kullanım anı:** Sabah, açılıştan önce. Tezgâhta durur, elinde telefon vardır ve ayırabileceği süre bir iki dakikadır.

**Öğrencinin rolü:** İlk kurulum (dükkân adı, türü, rengi) ve aylık destek. Günlük akışta yer almaz.

## 3. Hedefler

- Selma Hanım sabah işini **iki dakikadan kısa** sürede bitirir. *(En kritik ölçü budur; her tasarım kararı buna göre tartılır.)*
- Gönderiler her gün çıkar, ayda bir değil.
- Görselde ve metinde yalnızca gerçek bilgi yer alır.

## 4. Hedef olmayanlar

- Instagram'a otomatik ya da zamanlanmış paylaşım
- Yapay zekâyla yemek fotoğrafı üretmek
- Birden çok dükkânı yöneten bir panel, öğrenci ekranı
- Ödeme, abonelik ve kullanıcı hesabı sistemi
- Gönderi istatistikleri, takipçi analizi

## 5. Başarısızlık sayılır

Uygulama teknik olarak çalışsa bile aşağıdakilerden biri olursa Vitrin başarısız sayılır:

1. Selma Hanım sabah işini iki dakikada bitiremiyor: alan fazla, yazı küçük, adım çok.
2. Metinde Selma Hanım'ın yazmadığı bir ürün, fiyat ya da indirim geçiyor.
3. Selma Hanım yine yeğenine ihtiyaç duyuyor (bir şey kurmak, ayar yapmak, şifre girmek gibi).
4. Gönderiler her gün aynı kalıpla çıkıyor ve takipçi bunun robot işi olduğunu anlıyor.
5. İnternet ya da anahtar yokken boş veya hatalı bir ekran çıkıyor.

## 6. Temel kural: "Uydurma yok"

Kartta, gönderi metninde ve hikâyede **yalnızca Selma Hanım'ın yazdığı ürünler ve fiyatlar** geçer. Yapay zekâ kendiliğinden indirim, kampanya, "bedava", yeni bir ürün ya da farklı bir fiyat ekleyemez.

**Fiyatları yapay zekâ yazmaz.** Yapay zekâ yalnızca rakam içermeyen düz yazıyı üretir. Fiyat listesi doğrudan Selma Hanım'ın girdisinden kodla eklenir (bkz. 8. bölüm). Böylece "sütlaç 160" gibi yanlış eşleşmiş bir fiyat yapısı gereği çıkamaz.

Kural yapay zekâ talimatında yer alır, ama **kod da her çıktıyı denetler**:

- **Rakam yok:** Yapay zekânın yazdığı metinde hiç rakam bulunamaz: fiyat, adet, yüzde, tarih ya da saat. *(Yapımcının kararı: tarih ve saat de yasak, çünkü denetim basit ve kesin kalır.)*
- **Kampanya sözcükleri:** "indirim", "kampanya", "bedava", "ücretsiz", "hediye", "%", "bir alana bir" gibi ifadeler girdide yoksa çıktıda da olamaz. Sözcük listesi kodda durur ve genişletilebilir.
- **Ürünler, iki katmanda:**
  1. Yapay zekâ metinde andığı ürünleri ayrı bir liste olarak da döndürür. Bu listedeki her ürün girdideki ürünlerle eşleşmelidir.
  2. Kod, yapay zekânın listesine güvenmeden metni bir **ürün sözlüğüyle** de tarar. Sözlükte dükkân türüne göre (kafe / fırın / büfe) sık geçen ürünler yer alır. Sözlükteki bir ürün metinde geçiyor ama girdide yoksa metin reddedilir. Türkçe ekler için sözcüğün başı karşılaştırılır ("sütlacımız" → "sütla…"). *(Yapımcının kararı: sözlük her şeyi yakalamaz ama en olası uydurmaları, örneğin menüde olmayan "simit"i, yakalar. Yanlış reddi az tutmak için yalnızca ürün adlarına bakılır.)*
- **Sonuç:** Kurala uymayan metin bir kez yeniden üretilir. Yine uymazsa hazır şablon metne geçilir. Selma Hanım'a hiçbir zaman kuralı çiğneyen bir metin gösterilmez.
- **Kart:** Kart yapay zekâdan değil, doğrudan girdiden kodla çizilir. Bu yüzden kart kuralı yapısı gereği çiğneyemez.
- **Test:** Kural denetimi için otomatik testler yazılır. Uydurma fiyat, uydurma ürün ve uydurma indirim içeren örnek metinler reddedilmeli, temiz metinler kabul edilmelidir.

## 7. Kullanıcı akışı

**İlk kurulum (öğrenci, bir kez):** Öğrenci, uygulama klasöründeki `dukkan.json` dosyasına dükkânın adını, türünü (kafe / fırın / büfe) ve kart rengini yazar. Ayrı bir kurulum ekranı, şifre ya da hesap yoktur. *(Yapımcının kararı: "öğrenci ekranı" ve "hesap sistemi" hedef olmayanlar arasında.)* Dosya yoksa Pera Köşe Kafe örnek profili kullanılır.

**Her sabah (Selma Hanım):**

```
┌────────────────────────────┐
│  Pera Köşe Kafe            │
│  Bugünün menüsü            │
│ ┌────────────────────────┐ │
│ │ Sütlaç 90              │ │
│ │ San Sebastian 160      │ │
│ │ Türk kahvesi 60        │ │
│ └────────────────────────┘ │
│  [ 📷 Fotoğraf ekle ]      │  ← isteğe bağlı
│                            │
│  [   GÖNDERİYİ HAZIRLA   ] │
└────────────────────────────┘
```

1. Sayfa açılınca **dünün menüsü hazır gelir**; Selma Hanım yalnızca değişenleri düzeltir.
2. Her satıra bir ürün ve fiyat yazılır ("Sütlaç 90").
3. İsterse fotoğraf ekler.
4. "Gönderiyi hazırla"ya dokunur.
5. Sonuç ekranında şunlar görünür: **gönderi kartı**, **gönderi metni** ve **hikâye kartı** (hikâye metni kartın üzerinde).
6. "Paylaş" düğmesi telefonun paylaşım menüsünü açar ve Selma Hanım Instagram'ı seçer. Paylaşım menüsü olmayan cihazlarda "Kartı indir" ve "Metni kopyala" düğmeleri çıkar.

## 8. Çıktılar

| Çıktı | Biçim | Kim üretir |
|---|---|---|
| Gönderi kartı | 1080×1350 PNG | Kod (girdiden) |
| Gönderi metni | 2–4 cümle ve birkaç etiket (#), ardından fiyat listesi | Cümleleri ve etiketleri yapay zekâ yazar, kod denetler. Fiyat listesini kod girdiden ekler |
| Hikâye kartı | 1080×1920 PNG, üzerinde kısa hikâye metni ve menü | Kod; hikâye metnini yapay zekâ yazar (rakamsız), kod denetler |

Gönderi metni örneği:

```
Sabahın ilk sütlaçları fırından yeni çıktı, kahveniz de hazır. Uğramadan geçmeyin. ☕
#perakösekafe #günaydın #evyapımı

Bugün vitrinde:
• Sütlaç 90 TL
• San Sebastian 160 TL
• Türk kahvesi 60 TL
```
*(İlk paragrafı yapay zekâ yazar, "Bugün vitrinde" listesini kod ekler.)*

Fotoğraf eklendiyse iki kartta da yer alır. Fotoğraf yalnızca tarayıcıda işlenir; sunucuya ve yapay zekâya gitmez.

**Tekdüzeliğe karşı:** Yapay zekâya son birkaç günün metinleri de verilir ve aynı kalıbı tekrarlamaması istenir. Şablon metinler de dönüşümlü kullanılır.

## 9. Demo modu

Anahtar yoksa, internet yoksa ya da yapay zekâ birkaç saniye içinde cevap vermezse Vitrin **hazır şablon metinlerle** çalışmaya devam eder. Kartlar her durumda aynı biçimde çizilir. Ekranın köşesinde küçük bir "Şablon metin" etiketi görünür; boş ya da hatalı ekran asla çıkmaz.

Demo için Pera Köşe Kafe profili ve örnek bir menü hazır gelir.

## 10. Teknik yapı

**Seçilen yaklaşım: sade Node sunucusu ve tek sayfa.**

- **Sunucu (Node):** Dükkân profilini saklar, yapay zekâ çağrısını yapar, "uydurma yok" denetimini çalıştırır, gerektiğinde şablona geçer. Tek dış bağımlılık Anthropic SDK'sıdır.
- **Sayfa (HTML + JS):** Telefon için hazırlanmış tek ekran. Kartlar tarayıcıda çizilir ve PNG olarak paylaşılır ya da indirilir.
- **Anahtar:** Önce bu klasördeki `.env.local`, orada yoksa `C:\Claude\hamilik\anahtar.env` (`ANTHROPIC_API_KEY`) okunur. Anahtar tarayıcıya hiç gitmez, git'e eklenmez.
- **Çalışma yeri:** Bu sürüm sunum bilgisayarında (dizüstü) çalışan bir demodur. Telefon görünümü duyarlı tasarımla gösterilir. Gerçek telefondan erişim (aynı Wi-Fi ya da internette barındırma) sonraki aşamadır. "Paylaş" düğmesi cihazda yoksa "Kartı indir" ve "Metni kopyala" kullanılır. *(Sabri'nin kararı.)*
- **Port:** Prova 5313, sahne 5303. `baslat.cmd` sunucuyu başlatır ve tarayıcıyı bu adreste açar.
- **Görünüm:** Projeksiyonda okunur büyük yazı ve yüksek kontrast; 1920×1080'de taşma yok, telefonda düzgün görünüm.
- **Veri:** Bütün kişiler, dükkânlar ve menüler hayalidir.
- **Geçmiş:** Her iş adımı ayrı bir commit olur.

### Düşünülen yaklaşımlar

| Yaklaşım | Artısı | Eksisi | Karar |
|---|---|---|---|
| **A) Sade Node + tek sayfa** | Tek bağımlılık, hızlı açılış, kısa ve gösterilebilir kod, kart demo modunda da aynı | Arayüz elle yazılır | **Seçildi:** iki dakika kuralına ve sahne güvenliğine en iyi uyan |
| B) Next.js / React | Modern, genişlemeye açık | Yüzlerce paket, yavaş açılış, sahnede risk | Tek ekran için fazla |
| C) Python, kart sunucuda (FastAPI + Pillow) | Kart her cihazda birebir aynı | Kurulum ve Türkçe font ayarı, demo modu ayrıca kurulmalı | Gereksiz karmaşıklık |

## 11. Yapımcıya bırakılanlar

- Hangi Claude modelinin kullanılacağı (hız öncelikli)
- Kart tasarımının ayrıntıları: yerleşim, yazı tipi (çevrimdışı çalışması için klasöre eklenen açık lisanslı bir font), renk paleti
- Kampanya sözcük listesinin ve ürün sözlüğünün tam içeriği
- Dünün menüsünün ve son metinlerin saklanma biçimi (sunucuda küçük bir dosya)
- Menü satırının ayrıştırılması ("Sütlaç 90", "Sütlaç - 90 TL", "Sütlaç 90₺" gibi yazımlar)
- Yapay zekâ için bekleme süresinin tam değeri
