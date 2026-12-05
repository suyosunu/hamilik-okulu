# Gelecek Listesi

İleride ele alınacak fikirler. Sıra kesin değil.

## DJ aracı
- **Görseller (videodaki gibi):** Kanal kartlarında kayan piano roll (çalan notalar) ve ses dalgası (scope). Strudel'in `_pianoroll`/`_scope`'u editöre özel; kendi canvas çizimimizle yapılacak. Kullanıcının isteği, 2026-09-27.
- **Pad'lerde 2. sayfa (canlı davul çalma):** Bir tuşla pad'ler başka bir "sayfaya" geçsin; o sayfada pad'e basınca kick/clap/hat gibi sesler anında çalsın (finger drumming). Kullanıcının fikri, 2026-09-27.
- **Kanal kodunu ekranda düzenleme:** Her kanalın Strudel kodunu, videodaki gibi doğrudan düzenleyebilme.
- **Seslerin sahnelere kaydedilmesi:** Örneğin Drop'ta farklı bir arp sesi.
- **Kanal başına ince ayar knob'ları:** reverb, distortion, attack/release.
- **Pad detune knob'u:** Sadece Supersaw'da etkili olabilir; Kare/Üçgen'de kulakla kontrol edilmeli.
- **Tape stop gerçekçiliği:** Şu an yarı hız + oktav aşağı + filtre; gerçek kaset yavaşlaması (süzülen perde) değil.
- **Yapay zekâ için refusal fallback:** Asistan isteği reddederse şimdilik sadece mesaj gösteriliyor.
- **Komut dili:** efektleri komutla tetikleme ("reverb at"); "drop'tan sonra pad aç" gibi zaman sıralı cümleler (şu an ikisi de hemen uygulanır); İngilizce klavyeden büyük harfle yazılan "INTRO" (Türkçe küçültmede "ıntro" oluyor, anlaşılmıyor); "el" (clap) takma adı; "supersaw'ı kapat" (pad kanalının adı Supersaw ama "supersaw" bir ses adı).
- **Kod düzenleyici:** Çalma sırasında ortaya çıkan (sorgu anı) hatalar geri alınmıyor, ses kesilebilir; Strudel'in zamanlayıcı hata kancası bağlanmalı. Kodda `setcps`, `hush`, `all(`, `$:` kullanılırsa uyarı. JS nesne kısaltması `{cutoff}` yer tutucu sanılıyor. "hemen" geçişte doğrulama yarışı (nadir).
- **Komut paneli paketi:** zod kütüphanesi sadece şema dönüştürme için tarayıcı paketine giriyor; ayrılabilir.
- **Lead gecikmesi:** Kablolu kulaklıkla yeniden ölç. Gerekirse Windows'ta düşük gecikmeli ses sürücüsü seçeneklerine bak.

## Çözüldü (2026-09-27 gece)
- Sönen notalar artık pitch bend'i takip ediyor.
- MIDI Learn açıkken ses menüsü kilitli.
- Lead ses slider'ı her tuş modunda görünüyor.
- MIDI monitöründe aynı knob/şerit tek satırda güncelleniyor.
- Master filtre artık ayrı DJ filtresi (djf): efekt ve kanal filtrelerini ezmiyor.
- Efekt modunda aynı gruptan iki tuş basılıyken sonuncusu bırakılınca öncekine dönülüyor.
- Ton değişimi beklerken echo fırlatma eski tondaki yankıları geri getirmiyor.

## iPad kumandası
- **Faz 1 bitti (2026-10-01):** iPad'de sahneler, kanal aç/kapa, geçiş, BPM, ton, tür, sesler, kanal ayarları. Gerçek iPad'de denendi.
- **Bağlantı yolu:** Bilgisayardaki kurumsal güvenlik duvarı bilgisayara gelen her bağlantıyı kesiyor; iPad Tailscale Serve üzerinden bağlanıyor (iPad'de Tailscale açık olmalı). Serve ayarı kalıcı; kaldırmak için `tailscale serve --http=8080 off`.
- **HTTPS ile ekran uyanık tutma:** Yerel ağda `http://` güvenli sayılmadığı için Screen Wake Lock kullanılamıyor. Şimdilik iPad'de Otomatik Kilit elle kapatılıyor.
- **Avuç içi eşiği (70 px):** iPad'de denenip ayarlanacak.
- **Bilgisayar IP'si değişirse:** QR yeniden okutulmalı. İleride sabit ad (ör. mDNS `bilgisayar.local`) düşünülebilir.

## Sıradaki işler (onaylı sıra)
1. Kanal sesleri + lead ses/pitch bend (tasarım: `superpowers/specs/2026-09-27-channel-sounds-and-lead-controls-design.md`)
2. ✅ Klavye efekt modları (tasarım: `superpowers/specs/2026-09-27-keyboard-fx-mode-design.md`)
3. ✅ Komut paneli + yapay zekâ asistanı (tasarım: `superpowers/specs/2026-09-27-command-assistant-design.md`)
4. ✅ Tür presetleri: House ve Techno (sonra Drum & Bass, Synthwave, Ambient)
4b. ✅ Desen alanları + kod düzenleyici + yardım; tempo kaydırma
4c. ✅ iPad kumandası (tasarım: `superpowers/specs/2026-09-30-ipad-remote-design.md`, test: `ipad-test-listesi.md`)
5. 3. prototip: görsel düzenleyici (henüz tasarlanmadı)
