# iPad Kumandası Test Listesi (2026-09-30)

Her maddenin yanına ✅ / ❌ ve kısa bir not yaz. Bitince bana "doldurdum" de ya da sonuçları sohbete yaz.

## 0. Kurulum (bir kez)

```bash
npm run dev
```

1. Terminalde `Network: http://192.168.…:5173` satırı görünmeli. Sunucu artık yerel ağa da açık, ama özellik kapalıyken ağdan gelen her istek reddediliyor.
2. Windows Güvenlik Duvarı izin isterse **Özel ağlar**'a izin ver. Node için izin zaten var görünüyor.
3. **VPN açıksa kapat.** Bilgisayarda 10.59.… adresli ikinci bir ağ (Ethernet 2) var, muhtemelen iş VPN'i. Gece bu bilgisayarın kendi Wi-Fi adresine yaptığı bağlantılar zaman aşımına uğradı. VPN iPad'in bağlanmasını da engelliyor olabilir.
4. Chrome'da `http://localhost:5173`'ü aç. Üst çubukta sağda **📱 iPad kapalı** düğmesi olmalı.

- [ ] Düğme görünüyor, uygulama eskisi gibi çalışıyor.

## 1. Bağlanma

1. **📱 iPad**'e tıkla → açılan kutuda anahtarı aç. QR kod ve adres görünmeli. Adres 192.168.… ile başlamalı. Birden fazla ağ varsa "Ağ:" menüsünden Wi-Fi adresini seç.
2. iPad aynı Wi-Fi'da olsun. Kamera uygulamasıyla QR'ı okut → Safari'de kumanda açılmalı.
3. Bilgisayardaki düğme **bağlı (1)** göstermeli, noktası yeşile dönmeli.

- [ ] QR ile kumanda açıldı ve bilgisayar "bağlı" gösteriyor.
- [ ] Açılmadıysa iPad'de ne yazıyor? (not düş)

## 2. Ana ekrana ekleme

1. Safari'de **Paylaş → Ana Ekrana Ekle**.
2. Ana ekrandaki **DJ Kumanda** simgesinden aç. Adres çubuğu olmadan tam ekran açılmalı.
3. Sarı ipucu kartlarını **Tamam** ile kapat. Bir daha çıkmamalı.
4. iPad'de **Ayarlar → Ekran ve Parlaklık → Otomatik Kilit → Hiçbir Zaman** seç.

- [ ] Simgeden tam ekran açılıyor.
- [ ] (İsteğe bağlı) Rehberli Erişim ile kilitledim, kenar hareketleri çalışmıyor.

## 3. Ekranlar (PLAY'e basıp müzik çalarken dene)

- [ ] **Kanal aç/kapa:** Ana ekrandaki kanal düğmesi geçiş zamanında açıp kapatıyor; beklerken kesikli sarı.
- [ ] **Sahneler:** Basınca ölçü başında değişiyor. Beklerken düğme kesikli sarı çerçeveli, üst şeritte "⏳ Sırada: Drop" yazıyor, sonra yeşile dönüyor.
- [ ] **Parmağı kaydırınca iptal:** Bir sahneye bas, parmağını düğmeden dışarı kaydırıp kaldır. Hiçbir şey olmamalı.
- [ ] **Geçiş zamanı:** hemen / sonraki ölçü / 4 ölçü sonra. Bilgisayardaki seçim de değişiyor.
- [ ] **BPM ✎:** Tuş takımıyla 128 yaz → Uygula. 59 veya 201 yazınca Uygula pasif kalıyor.
- [ ] **Ton − / +:** Ton değişiyor, üst şerit güncelleniyor.
- [ ] **Tür değiştir:** Türe dokunmak sadece seçiyor (alt satırda BPM ve ton görünüyor). "Uygula" ile geçiyor, seçici kapanıyor.
- [ ] **Sesler:** Bir kanal sesine dokununca kesikli sarı olup ölçü başında yeşile dönüyor. Lead satırı hemen değişiyor, sonraki notada duyuluyor.
- [ ] **Desenler:** ? kutusundaki hazır örnekler ve Orijinal. Dokununca geçiş zamanında değişiyor (beklerken kesikli sarı), elle yazılmış desen "özel" görünüyor.
- [ ] **Kanal ayarları:** Fader'a sadece dokununca değer **zıplamıyor**. Sürükleyince akıcı değişiyor, bilgisayardaki slider da hareket ediyor. Susturulmuş kanal soluk görünüyor.

## 4. MiniLab ve iPad birlikte

- [ ] MiniLab'den kanal mute'u veya knob çevirince iPad'deki mikser anında güncelleniyor.
- [ ] Klavyenin Sahne modunda sahne değiştirince iPad'de yeşil düğme değişiyor.
- [ ] iPad kullanırken MiniLab tuşları, pad'leri ve lead normal çalışıyor.

## 5. Güvenlik ve kopma

- [ ] Bilgisayarda özelliği **kapat** → iPad "Bağlantı koptu" gösteriyor. Tekrar aç → birkaç saniyede kendiliğinden bağlanıyor.
- [ ] Özellik kapalıyken telefondan aynı adresi aç → "Erişim yok" (403).
- [ ] Telefonda adresi anahtarsız yaz (`http://192.168.…:5173/remote.html`) → "Erişim yok".
- [ ] **Yeni anahtar** → iPad'deki eski simge artık bağlanamıyor. QR'ı yeniden okutunca bağlanıyor. Ana ekrandaki eski simgeyi silip yenisini ekle.
- [ ] iPad'in Wi-Fi'ını kapat/aç → kumanda yeniden bağlanıyor, müzik hiç kesilmiyor.
- [ ] DJ sayfasını yenile (F5) → iPad kısa süre "Bağlantı koptu" gösterip yeniden bağlanıyor.

## 6. His

- [ ] Avuç içini ekrana koyunca bir şey tetiklenmiyor. (Tetikleniyorsa ya da normal dokunuşlar yok sayılıyorsa not düş: eşik 70 px, ayarlanabilir.)
- [ ] Düğmeler yeterince büyük, yanlış basma az.
- [ ] Gecikme hissi: sahne ve sesler ölçü başında, fader akıcı.
- [ ] Değiştirilmesini istediğin yerleşim veya renk (not düş).
- [ ] İki DJ sekmesi açıkken son açılan kumandayı alıyor, eskisi "başka sekmede" yazıyor. Eskisine geri almak için 📱 iPad anahtarını kapatıp aç.
