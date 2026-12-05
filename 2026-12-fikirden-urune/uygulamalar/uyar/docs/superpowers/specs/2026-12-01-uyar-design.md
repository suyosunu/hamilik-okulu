# Uyar: tasarım belgesi

Tarih: 2026-12-01 · Durum: onaylandı

## Ne ve neden

Uyar, staj arayan bir öğrencinin elindeki CV'yi başvuracağı ilana göre uyarlar ve başvurularını listeler.

**Kim için:** 2. sınıf endüstri mühendisliği öğrencisi. Elinde bir CV var, ilan görünce başvuruyor.

**Bugün ne oluyor:** Her ilana aynı CV'yi gönderiyor. Her seferinde değiştirmeye üşeniyor, nasıl değiştireceğini de tam bilmiyor. Genelde dönüş alamıyor.

**Ürünün kalbi uyarlama.** Takip, uyarlamanın yan ürünü olarak kendiliğinden gelir.

## Temel kural

> **Uyar, CV'de olmayan bir şeyi uydurmaz.**

- Uyarlanmış CV'de ve ön yazıda geçen şirket, okul ve beceri adları ya orijinal CV'de ya da ilanda geçmeli. İlandaki adlar yalnızca ön yazıda kabul edilir. CV'de yalnızca orijinal CV'deki adlar kabul edilir.
- Bu kural yalnızca yapay zekâya verilen talimatta yazmaz, **sunucu kodu da denetler**. Denetimi geçemeyen sonuç öğrenciye gösterilmez.
- Eksikler CV'ye eklenmez, CV'nin dışında **ayrı bir listede** söylenir: "İlan Minitab istiyor, CV'nde görünmüyor. Varsa ekle."

## Nasıl kullanılır

1. Öğrenci CV metnini ve ilan metnini yapıştırır. İsterse "Ön yazı da yaz" kutusunu işaretler.
2. **Uyarla** düğmesine basar.
3. Ekranda şunlar çıkar: değişiklikleri işaretli uyarlanmış CV, ilana özgü eksik listesi, istenmişse ön yazı.
4. **Word olarak indir** ile `.docx` dosyasını alır, son dokunuşu yapar, kendisi gönderir.
5. Uyarlanan her CV kendiliğinden **Başvurularım** listesine düşer: şirket, pozisyon, tarih, gönderilen CV. Öğrenci yalnızca durumu değiştirir: Başvurdum / Görüşme / Red / Dönüş yok.

## Hedef olmayanlar

1. CV'de olmayan deneyim, beceri veya şirket eklemez.
2. Öğrencinin yerine başvurmaz.
3. İlanı linkten çekmez, metin yapıştırılır.
4. İlan aramaz, önermez.
5. CV'yi sıfırdan yazmaz.
6. Hesap, giriş, bulut yok. Veriler öğrencinin bilgisayarında kalır.
7. Ön yazıyı yalnızca istenirse yazar.
8. Bildirim ya da hatırlatma göndermez.

## Başarısızlık sayılır

1. Tek bir uydurma bile ekrana çıkarsa.
2. Uyarlanmış CV orijinalinden ayırt edilemiyorsa.
3. Eksik listesi genel geçer kalırsa ("iletişim becerilerini geliştir").
4. Bir uyarlama 2 dakikadan uzun sürerse.
5. Sunumda boş ya da hatalı bir ekran çıkarsa.

## Yaklaşımlar

| | Yol | Karar |
|---|---|---|
| **A** | Node.js sunucu + sade HTML/CSS/JS, derleme adımı yok | **Seçildi.** Tek dil, en az parça, hızlı açılış. |
| B | Python (Flask) + sade HTML | İki dil, Windows'ta sanal ortam zahmeti. |
| C | React / Next.js | Derleme adımı, bu boyut için ağır. |

## Teknik kararlar

- **Port:** 5312 (prova). `baslat.cmd` sunucuyu açar ve tarayıcıyı `http://localhost:5312` adresinde açar.
- **Anahtar:** Önce `.env.local`, yoksa `C:\Claude\hamilik\anahtar.env` (`ANTHROPIC_API_KEY`). Anahtar tarayıcıya gitmez.
- **Demo modu:** Anahtar yoksa, ağ hatası olursa ya da denetim geçilemezse hazır örnek sonuç gösterilir ve ekranda "Demo modu" etiketi çıkar. Örnek öğrenci, okul ve şirketler hayalidir.
- **Başvurular:** Sunucu klasöründe `veri/basvurular.json`.
- **Görünüm:** Büyük yazı, yüksek kontrast. 1920×1080'de taşma yok, telefonda tek sütun.

## Kurucuya kalanlar (benim kararlarım)

- Model: Claude Opus 5.5, düşük çaba ayarıyla (`effort: low`). Böylece 2 dakika sınırına rahat sığar.
- Yapay zekâ sonucu yapılandırılmış JSON olarak döndürür: uyarlanmış CV satırları (değişenler işaretli), eksikler ve istenmişse ön yazı.
- **Denetim yapay zekâya güvenmez, adları kendisi çıkarır:** (1) bir beceri/araç sözlüğündeki terimler (Excel, Minitab, SAP, Python…), (2) cümle başında olmayan büyük harfli sözcük grupları (şirket, okul, özel ad). Karşılaştırma büyük/küçük harf ve Türkçe karakter farkını gözetmez.
- Denetim geçilemezse yapay zekâya bir kez, yasak adlar söylenerek tekrar sorulur. Yine geçilemezse **yedek sonuç** gösterilir: orijinal CV olduğu gibi kalır, eksik listesini sözlükle kod çıkarır, ekranda nedeni yazar. Uydurma hiçbir koşulda ekrana çıkmaz.
- Anahtar yoksa ya da ağ yoksa: örnek girdilerle hazır demo sonucu, başka girdilerle aynı yedek sonuç gösterilir.
