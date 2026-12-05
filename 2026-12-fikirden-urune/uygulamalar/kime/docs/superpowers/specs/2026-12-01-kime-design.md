# Kime? — Tasarım Belgesi

*Tarih: 1 Aralık 2026 · Durum: Onay bekliyor*

## 1. Neden var?

Üniversite öğrencisi, yakın arkadaşının doğum gününe **1–2 gün kala** hâlâ hediye bulamamış. Bugün WhatsApp gruplarına soruyor, Instagram'da kaydırıyor, sonunda **hediye çeki** alıyor. Çek pratik ama "seni düşündüm" demiyor.

**Kime?** bu anı çözer: Öğrenci arkadaşını birkaç cümleyle anlatır, bütçesini yazar; uygulama ona **o arkadaşa özel** birkaç hediye önerisi ve paylaşılabilir bir doğum günü kartı verir.

**Başarı:** Arkadaş hediyeyi ve kartı görünce *"beni gerçekten tanıyor"* der.

## 2. Kim, ne zaman?

| | |
|---|---|
| **Kullanıcı** | Üniversite öğrencisi |
| **Hediye alınan** | Yakın arkadaşı |
| **Durum** | Doğum günü, 1–2 gün kala, son dakika |
| **Cihaz** | Çoğunlukla telefon (sunumda projeksiyon) |

## 3. Temel kural

> **Her öneri, öğrencinin yazdığı metinden birebir bir alıntıya dayanır.**

- Yapay zekâ her önerinin yanına bir **dayanak** koyar: anlatımdan aynen alınmış bir parça (*"her sabah kahvesini kendi demliyor"*).
- **Kod denetler:** Dayanak anlatımın içinde geçmiyorsa öneri gösterilmez.
- **Kart mesajı** da bu kurala bağlıdır: Her önerinin kendi kartı vardır ve kart, o önerinin denetimden geçmiş dayanağına dayanır. Dayanağı geçmeyen önerinin kartı da gösterilmez.
- **Ek kural, bütçe:** Önerinin tahmini fiyat üst sınırı bütçeyi aşıyorsa öneri gösterilmez.
- İki denetimin de testi yazılır.

**Denetimin ayrıntıları:**
- Karşılaştırma büyük/küçük harfe (Türkçe İ/ı, I/i doğru şekilde), fazla boşluğa ve tırnak işaretlerine duyarsızdır. Bunun dışında birebir olmalıdır.
- Dayanak en az **3 kelime** olmalıdır. Böylece "kahve" gibi tek kelimelik alıntılarla kural delinemez.

## 4. Kullanıcı akışı

**Girdi (tek ekran):**
- **Arkadaşın adı** (karta yazılır; en fazla 20 karakter)
- **Onu anlat** (serbest metin; en az 80, en fazla 800 karakter). Yanında ipucu: *"Ne yapmayı sever, sizin ortak bir anınız, son zamanlarda neyden bahsediyor?"*
- **Bütçe** (TL, 50–3000 arası)
- **Örnek arkadaşlar:** 3 hazır düğme (hayali kişiler: Deniz, Ece, Mert). Basınca form dolar. Sahnede hızlı başlatmak için de kullanılır.

**Çıktı:**
- **3 hediye önerisi.** Her birinde şunlar yer alır:
  - Hediyenin adı
  - Neden ona uygun (1–2 cümle)
  - **Dayanak** (alıntı, görsel olarak vurgulu)
  - Tahmini fiyat aralığı (TL)
  - Nereden bulunur: *yakındaki bir dükkân* / *hızlı kargo* / *kendin yap* (1–2 günde ele geçebilecek şeyler)
- **Doğum günü kartı**, dikey 1080×1920 PNG, "Kartı indir" düğmesiyle.
- **Hediye seçimi:** Öğrenci bir öneriye tıklayınca öneri "Seçildi" diye işaretlenir ve kart **beklemeden** o hediyenin kartına döner. Başta ilk öneri seçili gelir. Klavyeyle de seçilebilir.

**Taslak (masaüstü / projeksiyon):**

```
┌──────────────────────────┬────────────────────────────────────┐
│  Kime?                   │  1  Kahve demleme seti   300–450 ₺ │
│                          │     "her sabah kahvesini kendi     │
│  Adı:   [ Deniz      ]   │      demliyor"                     │
│  Onu anlat:              │  2  ...                            │
│  [                    ]  │  3  ...                            │
│  [                    ]  │                                    │
│  Bütçe: [ 500 ] ₺        │   ┌────────┐                       │
│                          │   │ KART   │  [ Kartı indir ]      │
│  [ Öner ]                │   │ (dikey)│                       │
│  Örnek: Deniz Ece Mert   │   └────────┘                       │
└──────────────────────────┴────────────────────────────────────┘
```

Telefonda form, öneriler ve kart alt alta sıralanır.

**Az öneri çıkarsa:**
- Denetimden geçen öneri sayısı 3'ten azsa yapay zekâya bir kez daha sorulur (eksik sayısı kadar, ne yüzden reddedildiği söylenerek).
- Yine eksik kalırsa geçenler gösterilir.
- Hiçbiri geçmezse hata ekranı çıkmaz. Bunun yerine ret nedenine göre bir mesaj gösterilir:
  - Dayanak yüzünden: *"Onu biraz daha anlatır mısın? Bir alışkanlığı ya da ortak bir anınız iyi olur."*
  - Bütçe yüzünden: *"Bu bütçeye uyan bir şey bulamadım. Bütçeyi biraz artırır mısın?"*
- Bir önerinin kart mesajı geçersizse (boş ya da 200 karakterden uzun) o kartta yalnızca "İyi ki doğdun, {ad}!" yazar, mesaj kısmı boş kalır.

**20 saniye sınırı** *(Claude'un kararı)*:
- Sınır, ikinci soru dahil **tüm isteği** kapsar. Kod payı bırakmak için 19 saniyeyle çalışır. İlk çağrı en fazla 18,5 saniye sürebilir (her öneriye ayrı kart eklenince canlı denemelerde 13–16 saniye ölçüldü).
- İkinci çağrı yalnızca en az 6 saniye kaldıysa yapılır ve zaten kabul edilen önerilerin adları modele iletilir ki tekrar etmesin.
- Süre ikinci çağrının ortasında dolarsa o ana kadar denetimden geçmiş öneriler gösterilir.
- İlk çağrı süre içinde yanıt vermezse demo moduna geçilir.

## 5. Kart

- Kodda **tek bir kart çerçevesi** ve **10 motif** bulunur: kahve, kitap, müzik, doğa/kamp, oyun, spor, evcil hayvan, mutfak, sanat, film. Her motifin kendi renk paleti ve basit bir çizimi vardır.
- **Her önerinin kendi kartı vardır.** Yapay zekâ, tek yanıtta her öneri için bir motif ve en fazla 200 karakterlik kişisel bir mesaj yazar.
- Mesaj, o hediyenin dayandığı ayrıntıya (anıya, alışkanlığa) gönderme yapar ama **hediyenin adını söylemez**; kart hediyeyle birlikte verildiğinde sürprizi bozmaz. *(Claude'un kararı)*
- Kartı **tarayıcı çizer** (canvas). Uzun mesajlar taşmaz, yazı boyutu küçülerek sığdırılır.
- Kart üzerinde: "İyi ki doğdun, {ad}!", mesaj, motif çizimi.

**Hediye seçimi için düşünülen yollar** *(1 Aralık, Sabri'nin kararı: A)*

| Yol | Ne | Artısı | Eksisi |
|---|---|---|---|
| **A. Her öneriye kart ✅** | Kartlar ilk yanıtta gelir, tıklayınca anında değişir | Bekleme yok, demo modunda da çalışır | Yanıt birkaç saniye uzayabilir |
| B. Tıklayınca yeniden sor | Seçilen hediye için yeni kart istenir | İlk yanıt kısa kalır | Her tıklamada 5–10 sn bekleme ve ek API çağrısı |
| C. Olduğu gibi | Kart arkadaşı anlatır, hediyeden bağımsız | Değişiklik yok | "Seçtim, kart değişti" anı olmaz |

## 6. Demo modu

Sunumda hiçbir koşulda boş ya da hatalı ekran çıkmamalı.

- **Ne zaman devreye girer:** Anahtar bulunamazsa, API hata verirse ya da 20 saniyede yanıt gelmezse.
- **Ne yapar:** 3 örnek arkadaşın her biri için önceden hazırlanmış öneriler ve kart gösterilir. Bu örnekler de temel kurala uyar ve testlerle denetlenir.
- **Kullanıcı kendi metnini yazdıysa:** Uydurma öneri gösterilmez, çünkü bu temel kuralı çiğnemek olur. Bunun yerine şu mesaj çıkar: *"Şu an çevrimdışıyız, örnek arkadaşlardan biriyle deneyebilirsin."* Örnek düğmeleri öne çıkarılır.
- Ekranın köşesinde küçük ve dürüst bir **"Demo modu"** etiketi görünür.
- **Örnek arkadaş nasıl tanınır** *(Claude'un kararı)*: Anlatım, örneklerden birinin anlatımıyla aynıysa o örnek sayılır. Büyük/küçük harf ve boşluk farkları önemsenmez. Anlatım değiştirildiyse kullanıcının kendi metni sayılır.
- Ad ve bütçe değiştirilebilir. Kartta yazılan ad kullanılır. Hazır öneriler de **aynı bütçe denetiminden** geçer. Böylece sahnede bütçeyi düşürüp bütçe kuralı gösterilebilir. Bunun için her örnekte farklı fiyat seviyelerinde öneriler bulunur (ör. 150 ₺, 400 ₺, 900 ₺ civarı) ve hazır listede 3'ten fazla öneri olabilir.

## 7. Hedef olmayanlar

1. **Satış yapmaz, mağaza linki vermez.** Yalnızca nereden bulunabileceğini söyler.
2. **Fiyat takibi yapmaz.** Fiyatlar tahmini aralıktır.
3. **Hesap açtırmaz, hiçbir şey kaydetmez.** Anlatım sunucuda saklanmaz, loglara yazılmaz.
4. **Yalnızca yakın arkadaş ve doğum günü.** Sevgili, aile, iş arkadaşı ve başka özel günler ilk sürümde yok.
5. **Kartı göndermez.** Kartı indirmeyi sağlar, paylaşmayı öğrenci yapar.

## 8. Başarısızlık sayılır

Ürün teknik olarak çalışsa bile şunlardan biri olursa başarısızdır:

- Öneriler **genel geçer** çıkıyorsa, yani dayanağı olmayan ya da dayanağı uydurulmuş bir öneri ekrana geliyorsa.
- **Bütçeyi aşan** bir öneri ekrana geliyorsa.
- 1–2 günde **ele geçemeyecek** bir şey öneriyorsa (yurt dışından sipariş, el yapımı ve haftalar süren işler vb.).
- Sahnede **boş, hatalı ya da donmuş** bir ekran çıkıyorsa.
- Kart **projeksiyonda okunmuyorsa**, yazı taşıyorsa ya da Türkçe karakterler bozuk çıkıyorsa.
- Öneri **20 saniyeden uzun** sürüyorsa.

## 9. Kısıtlar

- Tarayıcıda açılan web uygulaması. Windows'ta çift tıklayınca açılan `baslat.cmd` olacak.
- Port: **5311** (prova). `baslat.cmd` tarayıcıyı `http://localhost:5311` adresinde açar.
- Yapay zekâ çağrıları **sunucu tarafında** yapılır. Anahtar tarayıcıya gitmez.
- Anahtar şu sırayla okunur: önce klasördeki `.env.local`, yoksa `C:\Claude\hamilik\anahtar.env` (`ANTHROPIC_API_KEY`). Anahtar dosyası açılmaz, ekrana yazdırılmaz, git'e eklenmez. `.env.local` `.gitignore`'da yer alır.
- Projeksiyonda okunur olmalı: büyük yazı, yüksek kontrast, 1920×1080'de taşma yok. Telefonda da düzgün görünmeli.
- **"Telefonda düzgün" ne demek** *(Claude'un kararı)*: Sayfa telefon ekranına uyumlu olacak. Sunucu yalnızca bu bilgisayardan erişilebilir (`localhost`). Dinleyicilerin kendi telefonlarından bağlanması ilk sürümde yok. Bu hem güvenlik duvarı uyarısını hem de sahnedeki ağ riskini ortadan kaldırıyor.
- Örnek kişiler hayali olmalı.
- Her iş adımı ayrı commit olmalı.

## 10. Yaklaşımlar

| Yol | Ne | Artısı | Eksisi |
|---|---|---|---|
| **1. Şablon + yapay zekâ seçer ✅** | Kodda tek kart çerçevesi ve 10 motif. Yapay zekâ motifi seçer ve mesajı yazar, kartı kod çizer | Her seferinde düzgün çıkar, demo modunda da aynı kalitede | Çeşitlilik motif sayısıyla sınırlı |
| 2. Yapay zekâ SVG çizer | Kartı baştan yapay zekâ çizer | Her kart benzersiz | Tutarsız sonuç verebilir, sahnede bozuk kart riski var |
| 3. Görsel üretim servisi | Ayrı bir görsel yapay zekâsı | Zengin görseller | İkinci bir anahtar gerekir, yavaştır, Türkçe yazıyı bozar |

**Seçilen: Yol 1** (Sabri'nin kararı). Gerekçe: Sunumda güvenilirlik benzersizlikten daha önemli. Kişiselliği zaten mesaj ve dayanak sağlıyor.

## 11. Teknik kararlar *(Claude'un kararları)*

- **Sunucu:** Node.js (makinede v24 kurulu). Tek dış bağımlılık resmî Anthropic SDK'sı (`@anthropic-ai/sdk`). `node_modules` klasörü hazır kurulu durur, `baslat.cmd` yalnızca eksikse kurar. SDK yüklenemezse uygulama demo modunda açılır.
- **Hız modu** *(1 Aralık, Sabri'nin kararı)*: İstekler `speed: "fast"` ile gider. Aynı model daha hızlı yanıt verir, fiyatı iki katıdır. Canlı denemelerde yanıt süresi 13–16 sn'den 6–8 sn'ye indi. Hız modunun kullanım sınırına takılırsa (429) istek normal hızda bir kez daha denenir.
- **Demo modunu zorlamak:** `baslat-demo.cmd` (ya da `node server.js --demo`) anahtar olsa bile hazır örneklerle açar.
- **Arayüz:** Framework'süz, sade HTML, CSS ve JavaScript.
- **Yapay zekâ:** Claude API. Yanıt yapılandırılmış JSON olarak alınır (öneriler, dayanaklar, fiyatlar, motif, kart mesajı). Hangi modelin kullanılacağı planda belirlenecek; ölçüt 20 saniye sınırı.
- **Denetim:** Temel kural ve bütçe kontrolü sunucuda, yanıt tarayıcıya gitmeden önce uygulanır.

## 12. Uygulayıcıya bırakılanlar

- Kod düzeni, dosya adları, test aracı.
- Kart çerçevesinin ve 10 motifin görsel tasarımı. Tek şart: projeksiyonda okunur ve yüksek kontrastlı olmaları.
- Yapay zekâya verilecek talimatın metni.
- 3 örnek arkadaşın (Deniz, Ece, Mert) anlatımları ve hazır yanıtları. Hepsi hayali olacak ve temel kurala uyacak.
