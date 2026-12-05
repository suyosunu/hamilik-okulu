# Müzik Açılışı (MusicAI DJ)

Sunumun açılışında çaldığım müzik uygulaması. Tarayıcıda [strudel.cc](https://strudel.cc) motoruyla kodla müzik üretiyor; MIDI klavye, iPad kumandası ve yapay zekâ komut asistanı var. Tamamı Claude Code ile, yazılım ekibi olmadan geliştirildi.

## Çalıştırma

1. [Node.js](https://nodejs.org) kurun.
2. Windows'ta `baslat.cmd` dosyasına çift tıklayın. Diğer sistemlerde terminalde `npm install`, ardından `npm run dev` yazıp **Chrome**'da `http://localhost:5173` adresini açın.
3. Yapay zekâ asistanı isteğe bağlı: `.env.example` dosyasını `.env.local` olarak kopyalayıp anahtarınızı yazın.

Davul sesleri depoda yok; internet varken kendiliğinden iner. İnternetsiz çalmak için bir kez `npm run ornekler` çalıştırın. Ayrıntılar [NASIL-CALISTIRILIR.md](NASIL-CALISTIRILIR.md) dosyasında.

## Belgeler

Uygulama baştan sona Superpowers ile geliştirildi: tasarımlar [docs/superpowers/specs](docs/superpowers/specs/), planlar [docs/superpowers/plans](docs/superpowers/plans/) klasöründe.

## Teşekkür

Trance hazır ayarı, Switch Angel'ın "Coding Trance Music from Scratch (Again)" videosundaki parçadan esinlenmiştir.
