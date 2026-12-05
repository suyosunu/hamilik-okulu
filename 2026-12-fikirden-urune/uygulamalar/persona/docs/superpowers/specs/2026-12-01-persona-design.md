# Persona: Tasarım Belgesi

*Tarih: 1 Aralık 2026 · Durum: Onay bekliyor*

## 1. Ne ve neden

Staj arayan öğrenci, başvuracağı ilanı yapıştırır. Persona onun CV'sini o ilana göre uyarlar ve başvurularını takip eder.

**Kim için:** Endüstri mühendisliği 2. sınıf öğrencisi. CV'si zayıf: iş deneyimi yok; dersler, ders projeleri, kulüp ve gönüllülük var.

**Bugün nasıl yapıyor:** Tek bir CV'yi her ilana aynen gönderiyor. Başvurularını hiçbir yerde tutmuyor. Dönüş alamıyor ve ne yapacağını bilmiyor.

**Ne zaman açıyor:** İlanı gördüğü an. Çoğu zaman telefondan.

**Vaadi:** "Elindeki az şeyi, bu ilanın diliyle, uydurmadan göster. Nereye ne gönderdiğini unutma."

## 2. Temel kural

> **Persona, CV'ye öğrencinin vermediği hiçbir bilgiyi eklemez. Yalnızca seçer, sıralar ve yeniden ifade eder.**

İlanın istediği ama öğrencide olmayan şey CV'ye girmez. **"Eksiklerin"** kutusunda, nasıl kapatılabileceğiyle birlikte gösterilir.

Bu kural yapay zekâya verilen talimatla yetinmez, **kodla denetlenir** (bkz. 6. bölüm) ve testi yazılır.

## 3. Hedefler

- İlanı yapıştırdıktan sonra uyarlanmış CV'ye **1 dakikadan kısa** sürede ulaşmak.
- Farklı ilanlara gözle görülür biçimde farklı CV'ler üretmek.
- Takibi öğrenciye ek iş çıkarmadan tutmak.
- "Ne yapacağım?" sorusuna yol göstermek: eksikler için öneri, sessiz başvurular için hatırlatma.

## 4. Hedef olmayanlar

- **İlan aramaz.** İlanı öğrenci getirir.
- **Başvuru göndermez.** Öğrenci adına hiçbir yere bir şey yollamaz.
- **Ön yazı yazmaz.**
- E-posta entegrasyonu, takvim ve bildirim yok.
- Hesap ya da giriş yok. Veriler öğrencinin tarayıcısında kalır.

## 5. Başarısızlık sayılır

1. **CV'ye uydurma bir şey girerse. (En ağırı bu.)**
2. İki farklı ilana neredeyse aynı CV çıkarsa.
3. İlandan CV'ye ulaşmak 1 dakikayı geçerse.
4. "Eksiklerin" kutusu yol göstermek yerine öğrenciyi yıldırırsa.
5. Sunumda boş ya da hatalı bir ekran çıkarsa.

## 6. Nasıl çalışır

### Ekranlar

**1. Profilim** *(ilk açılışta, bir kez doldurulur)*
- Kimlik: ad, okul, bölüm, sınıf, iletişim.
- Madde grupları: **Dersler, Projeler, Kulüp ve Gönüllülük, Beceriler, Diller.** Her madde bir başlık ve bir ya da iki cümlelik açıklamadan oluşur.
- Formda yol gösteren ipuçları bulunur: "Ders projeleri de sayılır", "Excel'de ne yaptın?" gibi.
- **"Örnek profili yükle"** düğmesi hayali bir öğrenciyi doldurur. Sunumda bu kullanılacak.

**2. Yeni ilan** *(ana ekran)*
```
┌──────────────────────────────────┐
│ İlan metnini buraya yapıştır     │
│                                  │
└──────────────────────────────────┘
          [ CV'mi uyarla ]
```
Sonuç ekranında üç şey yer alır:
- **Uyarlanmış CV:** Kimlik kısmı profilden kodla doldurulur, yapay zekâ bu kısma dokunmaz. Seçilen maddeler ilana uygunluk sırasına dizilir. Her maddenin altında küçük bir etiket kaynağını gösterir: "Kaynak: Yöneylem Araştırması projesi".
- **Eksiklerin kutusu:** İlanın isteyip profilde olmayan her şey, yanında bir "şöyle kapatabilirsin" önerisiyle yer alır. Dil cesaretlendirici olur.
- Düğmeler: **Kopyala** ve **Yazdır / PDF** (tarayıcının yazdırma özelliği kullanılır).

Uyarlanan CV, **"Gönderdim"** durumuyla otomatik olarak Başvurularım listesine eklenir. Öğrenci istemezse silebilir.

**3. Başvurularım**
```
Şirket / İlan          Başvuru      Durum
Örnek Lojistik A.Ş.    3 gün önce   ● Gönderdim
Hayali Gıda            12 gün önce  ● Ses yok  ← 10 gün geçti
Kurgu Otomotiv         20 gün önce  ● Mülakat
```
- 4 durum var: **Gönderdim, Ses yok, Mülakat, Olumsuz**. Tek dokunuşla değiştirilir.
- Bir satıra dokununca o şirkete gönderilen CV ve ilan metni açılır.
- "Gönderdim" durumunda 10 gün geçen başvuruya hafif bir hatırlatma eklenir: "Ses yok gibi; sıradaki ilana geç."

### Yapay zekâ çağrısı ve kuralın kodla denetimi

1. Tarayıcı, profili ve ilan metnini sunucuya gönderir. Profildeki her maddenin bir kimliği (`id`) vardır.
2. Sunucu Claude'dan **yapılandırılmış bir cevap** ister: şirket, pozisyon, `maddeler: [{profilId, metin}]` ve `eksikler: [{konu, oneri}]`.
3. **Kural denetimi (kod, `kural.js`):** Her madde için üç kontrol yapılır:
   - `profilId` profilde yoksa madde **reddedilir**.
   - Maddede geçen **beceri ya da araç adı** (sabit bir sözlükten, örneğin SAP, Python, SQL, Power BI, Minitab, AutoCAD; ayrıca ilanda geçip yapay zekânın eksik saydığı terimler) kaynak profil maddesinde yoksa, madde **reddedilir** ve terim "Eksiklerin" kutusuna eklenir.
   - Maddede geçen **her sayı** (yüzde, yıl, adet) kaynak profil maddesinde yoksa madde **reddedilir**.
4. Reddedilen madde CV'ye hiçbir koşulda girmez. Bunun yerine, yapay zekânın elden geçirmediği hâliyle **profildeki orijinal metin** kullanılır. Böylece CV boş kalmaz.
5. Sonuç tarayıcıya gönderilir.

### Demo modu

Anahtar yoksa, internet yoksa ya da çağrı 20 saniye içinde cevap vermezse demo modu devreye girer:
- 3 hayali ilan için önceden hazırlanmış sonuçlar kullanılır. Bu sonuçlar da kural denetiminden geçer.
- Öğrencinin kendi yapıştırdığı ilan için **yerel eşleştirme** yapılır: ilandaki kelimelerle profil maddeleri karşılaştırılır ve madde seçilip sıralanır. Metin yeniden yazılmaz, bu yüzden kuralı tanımı gereği çiğneyemez.
- Ekranın köşesinde küçük bir "Demo modu" rozeti görünür. Ekran hiçbir koşulda boş ya da hatalı kalmaz.
- Sunum için örnek başvuru listesi tarihleri bugüne göre hesaplanır: 3, 12 ve 20 gün önce.

## 7. Kısıtlar

- **Sade Node sunucusu + tek sayfa** (seçilen yol, bkz. 8. bölüm). Node 24 kurulu.
- Port **5304** kullanılır. Prova kopyası gerekirse 5314. `baslat.cmd` sunucuyu başlatır ve tarayıcıyı `http://localhost:5304` adresinde açar.
- Claude anahtarı sırayla `persona/.env.local` dosyasından, yoksa `C:\Claude\hamilik\anahtar.env` dosyasından okunur (`ANTHROPIC_API_KEY`). Anahtar tarayıcıya gitmez, ekrana yazılmaz, git'e girmez.
- Projeksiyonda okunur olmalı: büyük yazı, yüksek kontrast, 1920×1080'de taşma yok. Telefonda düzgün görünmeli.
- Arayüz Türkçe. Tüm örnek kişi, şirket ve ilanlar hayali.
- Her iş adımı ayrı bir commit olur.

## 8. Yaklaşımlar

| | Artısı | Eksisi |
|---|---|---|
| **A) Sade Node sunucu + tek sayfa** *(seçildi)* | Bağımlılık neredeyse yok, sahnede risk en düşük, kod ekranda okunur | Arayüz elle yazılır |
| B) Next.js / React | Hazır bileşenler | Bu boyut için fazla; kurulum ağır, sahnede derleme riski var |
| C) Python (FastAPI) | Okunur sunucu kodu | İki dil, ek paket kurulumu |

**Neden A:** Ürün iki ekran ve bir listeden ibaret. Sahnede en az şeyin bozulabileceği, öğrencilerin kodu takip edebileceği yol bu.

## 9. Kararlar

**Sabri'nin kararları:** hedef kullanıcı, ilanı görünce açılması, temel kural ve "Eksiklerin" kutusu, tek seferlik profil, 4 durumlu takip, başarısızlık listesi (en ağırı uydurma), yaklaşım A, port 5304.

**Benim önerdiğim ve Sabri'nin itiraz etmediği kararlar:** telefon öncelikli tasarım, verilerin tarayıcıda tutulması, 10 günlük hatırlatma.

**Benim kararlarım (Sabri değiştirebilir):** uyarlanan CV'nin otomatik olarak "Gönderdim" durumuyla listeye düşmesi, Kopyala ve Yazdır/PDF düğmeleri, kimlik kısmının yapay zekâya bırakılmaması, sayı kontrolü, 20 saniyelik zaman aşımı, reddedilen maddenin yerine orijinal metnin kullanılması.

**Okuyucu kontrolünden sonra verdiğim kararlar** (Sabri "takılırsan en basitini seç, not al" dedi):
1. Durum **elle** değişir. 10 gün geçen "Gönderdim" başvurusu kendiliğinden "Ses yok" olmaz, yalnızca hatırlatma görünür.
2. CV her zaman **Türkçe** olur, çünkü profil Türkçe. İngilizce ilanda da CV Türkçe kalır. Bu durumda yerel eşleştirme zayıf kalabilir, bunu kabul ediyorum.
3. Kural denetimine iki kontrol daha ekledim: (a) maddede geçen ve ilanda da bulunan **Latin harfli teknik kelimeler** (sözlükte olmasa bile) kaynakta yoksa madde reddedilir; (b) kaynakta olmayan **iddia fiilleri** ("yönettim", "liderlik", "sorumluydum", "koordine ettim" gibi) maddeyi reddettirir. Rol şişirmenin her türlü yakalanamayacağını not ediyorum.
4. Hazır sonuçlar, **örnek ilan düğmeleriyle** ve yalnızca **örnek profil** yüklüyken kullanılır. İlan, metinle değil kimliğiyle (`ilanId`) tanınır.
5. Yapay zekâ kullanılmadığında şirket ve pozisyon adı ilandaki "Şirket:" ya da "Pozisyon:" satırından alınır. Böyle bir satır yoksa ilanın ilk satırı kullanılır, en fazla 40 karakter.
6. Örnek başvuru listesi **"Örnek profili yükle"** ile birlikte yüklenir.

**Uygulayıcıya kalanlar:** Claude model seçimi (hız öncelikli), beceri sözlüğünün tam içeriği, görsel tasarımın ayrıntıları, test aracı (Node'un yerleşik test aracı önerilir).
