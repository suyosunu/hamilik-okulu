# MusicAI DJ: Nasıl Açılır, Nasıl Kapatılır

## Kısa yol

| Ne yapacaksın | Nasıl |
|---|---|
| **Aç** | `C:\Claude\musicai` klasöründe **`baslat.cmd`**'ye çift tıkla. Siyah bir pencere açılır, birkaç saniye sonra DJ sayfası **Chrome**'da açılır (varsayılan tarayıcın Firefox olsa bile; MiniLab yalnızca Chrome ve Edge'de çalışır). |
| **Kapat** | O siyah pencereyi kapat (sağ üstteki X). Ya da pencerenin içine tıklayıp **Ctrl+C**'ye bas. |

Siyah pencere açık kaldığı sürece uygulama çalışır. Pencere kapanınca her şey durur, müzik de susar.

> İpucu: `baslat.cmd`'ye sağ tıklayıp **Gönder → Masaüstü (kısayol oluştur)** dersen masaüstünden açabilirsin.

## Terminalden açmak (aynı şey)

```bash
cd C:\Claude\musicai
npm run dev
```

Sonra **Chrome**'da (ya da Edge) **http://localhost:5173** adresini aç. MIDI (MiniLab) yalnızca Chrome ve Edge'de çalışır.

Kapatmak için terminalde **Ctrl+C**.

## Açıldıktan sonra

1. **MiniLab 3**'ü USB'ye tak. Tarayıcı MIDI izni sorarsa **İzin ver**. Sağ üstte `MIDI: ● Minilab3` görünmeli.
2. **▶ PLAY**'e bas ya da klavyede **Boşluk** tuşuna bas.
3. **Yapay zekâ asistanı** (isteğe bağlı): Klasördeki `.env.example` dosyasını kopyalayıp adını `.env.local` yap. İçine `ANTHROPIC_API_KEY=` satırının sonuna anahtarını yaz, sonra uygulamayı kapatıp yeniden aç. Anahtar yoksa komut paneli kendi kurallarıyla yine çalışır.

## iPad kumandası

Bu bilgisayardaki kurumsal güvenlik duvarı, iPad'in Wi-Fi üzerinden doğrudan bağlanmasını engelliyor. Bu yüzden iPad **Tailscale** üzerinden bağlanıyor.

**Her seferinde:**
1. Bilgisayarda uygulamayı aç (yukarıdaki gibi).
2. iPad'de **Tailscale** uygulamasını aç, bağlı olduğundan emin ol.
3. iPad ana ekranındaki **DJ Kumanda** simgesine dokun.
4. Bilgisayarda DJ sayfasının üst çubuğundaki **📱** düğmesinin yanındaki nokta yeşilse bağlantı tamam.

**İlk kurulum ya da simge bozulursa:**
1. DJ sayfasında **📱**'ye tıkla, anahtarı **aç**.
2. **"Ağ:"** menüsünden **bilgisayarının Tailscale adı (… .ts.net)** seçeneğini seç.
3. QR kodu iPad kamerasıyla okut. Safari'de **Paylaş → Ana Ekrana Ekle**.

**İsteğe bağlı:** iPad'de Ayarlar → Ekran ve Parlaklık → Otomatik Kilit → Hiçbir Zaman (çalarken ekran kararmasın).

## Sunum (açılış gösterisi)

| Ne yapacaksın | Nasıl |
|---|---|
| **Aç** | `C:\Claude\musicai` klasöründe **`sunum-baslat.cmd`**'ye çift tıkla. Siyah pencere açılır, birkaç saniye sonra Chrome'da **yeni bir pencere** açılır ve içinde yalnızca iki sekme olur: solda **DJ aracı**, sağda **sunum**. Sunum sekmesi önde olmalı; değilse sunum sekmesine tıkla. (DJ aracı yalnızca `baslat.cmd` ile de açılabilir; sunum için `sunum-baslat.cmd` kullan.) |
| **Kapat** | O siyah pencereyi kapat ya da içinde **Ctrl+C**'ye bas. |

İki sekme birbirinden bağımsızdır: sunum kendi sesini çalar, DJ aracı kendi sesini. Sunumdan DJ sekmesine geçmek için **Ctrl+Shift+Tab** (soldaki sekme). Sunum adresi: **http://localhost:5173/sunum.html**

### Tuşlar

| Tuş | Ne yapar |
|---|---|
| **→**, **Sayfa Aşağı**, **Boşluk** (ya da kumanda) | İleri. Kod sayfalarında önce sıradaki kod adımını gösterip çalar, sonra sonraki sayfaya geçer. Kapı sayfasında (0. sayfa) ilk ileri döngüyü başlatır: ses, tarayıcı kuralı gereği ancak bir tuşa basılınca başlar. Canlı ses başlayamazsa ekranda "Ses başlatılamadı — yedek düğmesini kullan" yazar ve sonraki ileri sayfayı geçer (yedek çalarken de ileri sayfayı geçer). |
| **←**, **Sayfa Yukarı** | Geri |
| **Ctrl+Enter** | Koddaki sesi çal |
| **Esc** | Sustur (ve kod düzenleyicisinden çık). Tam ekrandayken de susturur, tam ekrandan çıkarmaz. |
| **f** | Tam ekran aç/kapa. Tam ekrandan çıkmak için **f**'ye bas (ya da **Esc**'i basılı tut). |

Kod düzenleyicisinin içindeyken yalnızca **Ctrl+Enter** ve **Esc** çalışır; diğer tuşlar yazı yazmak içindir. Sunum sekmesi arka plana geçerse sunum otomatik susar. Sunum sekmesine geri dönünce ses kendiliğinden başlamaz: **Ctrl+Enter**'e bas. Kapı sayfasında **Esc** ile ya da sekme değiştirerek sustuysa ileri tuşu da döngüyü yeniden çalar (sayfayı geçmez; bir ileri daha sayfayı geçer). **F5** ve **Ctrl+R** sunumda sayfayı yenilemez (kumandanın "slayt gösterisi" tuşu sunumu başa sarmasın).

### İnternetsiz hazırlık

Davul sesleri internetten iner. Sahnede internet olmayabilir diye **bir kez, internet varken**, klasörde şunu çalıştır (bunu yapmadan internetsiz davul çalmaz):

```bash
npm run ornekler
```

Sesler `public/samples/` klasörüne iner. `sunum-baslat.cmd` bunlar yoksa uyarı yazar ama yine de açılır. O durumda internetsiz: **sunum davulsuz çalar** (yalnızca synth sesleri; davul satırları sessiz kalır) ve **DJ aracı davulları yükleyemez**.

### Yedek ses kaydı (canlı ses çalışmazsa)

Her kod sayfasının sağ altında küçük bir **yedek** düğmesi var. Canlı ses gelmezse bu düğme önceden kaydedilmiş sesi çalar. Dosya yoksa düğme **yedek yok** yazar; tarayıcı çalmayı geçici olarak reddettiyse **yedek: tekrar dene** yazar, yeniden tıkla. Yedekler `public\sunum\yedek\<sayfaId>-<adım>.webm` dosyalarıdır. Kaydetmek için (sahneden önce, bir kez):

1. `sunum-baslat.cmd` ile aç, sonra adresi **http://localhost:5173/sunum.html?kayit=1** yap.
2. Kod sayfasında bir adıma gel, kodu **Ctrl+Enter** ile çal.
3. **● kaydet 12 sn** düğmesine bas. 12 saniye sonra tarayıcı dosyayı indirir.
4. İnen dosyayı `C:\Claude\musicai\public\sunum\yedek\` klasörüne taşı (adını değiştirme).
5. Her kod sayfasının her adımı için tekrarla.

### Sahne öncesi kontrol listesi

- [ ] Açılınca sunum sekmesinin önde olduğunu kontrol et (pencerede yalnızca iki sekme: solda DJ, sağda sunum).
- [ ] Ses çıkışı projeksiyon ya da hoparlöre ayarlı, ses açık.
- [ ] Wi-Fi'ı kapatıp dene: sunum ve davul sesleri internetsiz çalışıyor mu?
- [ ] Telefonun hotspot'u açık; bilgisayar ve iPad ona bağlı.
- [ ] Telefonda **mobil veri açık** (iPad kumandası Tailscale üzerinden bağlanıyor, mobil veri olmadan bağlanmaz).
- [ ] DJ sekmesinde sağ üstte **MIDI ● Minilab3** yazıyor ve **iPad bağlı** görünüyor.
- [ ] DJ sekmesi **susturulmuş** (şov başlamadan DJ çalmıyor).
- [ ] Sunum sekmesinde **f** ile tam ekrana geçildi.
- [ ] Şovdan sonra, sunum sekmesine dönmeden önce **DJ'i MiniLab'den durdur**.
- [ ] Canlı ses gelmezse: **Esc**, sonra **yedek** düğmesi.

iPad bağlantısı koparsa şov **MiniLab ile** sürer; iPad olmadan da çalar.

## Sorun çıkarsa

| Belirti | Çözüm |
|---|---|
| `Port 5173 is in use` ya da uygulama açılmıyor | Uygulama zaten açık olabilir: açık siyah pencereyi bul ya da tarayıcıda localhost:5173'e git. Bulamazsan bilgisayarı yeniden başlat. |
| Tarayıcıda "Erişim yok" | Bilgisayarda **localhost:5173** adresini kullan, IP adresini değil. |
| iPad'de siyah ekran / "Bağlantı koptu" | Bilgisayarda uygulama açık mı? iPad'de Tailscale açık mı? 📱 anahtarı açık mı? 📱 "başka sekmede" diyorsa anahtarı kapatıp aç. |
| MIDI görünmüyor | MiniLab'i çıkarıp tak, sayfayı yenile (F5). Chrome ya da Edge kullandığından emin ol. |
| Kanallar kapalı ama ritim çalıyor / iki müzik üst üste | İki DJ sekmesi açık kalmış. Başlığında 🔊 olan fazla sekmeyi kapat; sadece bir DJ sekmesi açık kalsın. |
| Ses yok | PLAY'e bastın mı? Bilgisayarın ses çıkışını ve sağ üstteki master ses seviyesini kontrol et. |

## Bir kez yapılmış ayarlar (bilgi için)

- **Tailscale Serve:** Bilgisayardaki Tailscale, iPad için 8080 portunu uygulamaya yönlendiriyor. Bu ayar kalıcı. Kaldırmak istersen terminalde: `tailscale serve --http=8080 off`
- **İlk kurulum (yeni bir bilgisayarda):** [Node.js](https://nodejs.org) kur, sonra klasörde bir kez `npm install` çalıştır. `baslat.cmd` bunu kendisi de yapar.
