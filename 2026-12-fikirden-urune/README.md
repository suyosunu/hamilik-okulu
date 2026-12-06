# Fikirden Ürüne (Aralık 2026)

Bu yılki konu: pazarlamacı bir fikirden yola çıkıp, yazılım bilmeden, yapay zekâyla çalışan bir ürüne nasıl ulaşır?

## Sunum

- [Sunum (PDF)](sunum/fikirden-urune-2026.pdf)
- [Sunum (tarayıcıda açılan hali)](html/sunum.html): indirip çift tıklayın ya da web sayfasından açın.

## Sunumda gösterilen sayfalar

Müzik açılışı dışındakiler tek dosya; indirip çift tıklayarak da açabilirsiniz. Müzik açılışı yalnızca web sayfasından açılır.

| Sayfa | Ne? |
|---|---|
| [Müzik açılışı: Kodla Müzik](https://suyosunu.github.io/hamilik-okulu/2026-12-fikirden-urune/muzik-acilisi/) | Açılıştaki strudel sunumu. Sesli. Bilgisayarda ok tuşlarıyla, telefonda alttaki oklarla ilerler. Kodları strudel.cc'ye yapıştırıp kendiniz de deneyebilirsiniz. |
| [Kerem'in Zaman Makinesi](html/kerem-zaman-makinesi.html) | Bu sunumun tamamen yapay zekâyla yapılmış kısa versiyonu |
| [Yemek Savaşı, eski sürüm](html/yemek-savasi/eski-surum.html) | Daha önce yazdığımız basit uygulama |
| [Yemek Savaşı, 2026 sürümü](html/yemek-savasi/yeni-surum-2026.html) | Aynı fikir, yeni modelle. İkisini yan yana açıp farka bakın. |
| [Persona açılış sayfası](html/lansman/persona.html) | Salonda geliştirdiğimiz ürünün lansman sayfası |
| [Uyar açılış sayfası](html/lansman/uyar.html) | Provadaki aynı fikrin lansman sayfası |

## Uygulamalar

Sunumdaki üç fikir ve salonda canlı geliştirilen ürün. Her klasörde kod, Superpowers ile yazılan tasarım belgesi (`docs/superpowers/specs`) ve uygulama planı (`docs/superpowers/plans`) var. Asıl öğretici olan bu belgeler: Claude Code'un soru sorarak fikri nasıl netleştirdiğini, planı nasıl adım adım uyguladığını görebilirsiniz.

| Uygulama | Fikir |
|---|---|
| [persona](uygulamalar/persona/) | Staj Başvuru Asistanı: salonda canlı geliştirilen sürüm |
| [uyar](uygulamalar/uyar/) | Staj Başvuru Asistanı: prova sürümü |
| [kime](uygulamalar/kime/) | Hediye Bulucu + doğum günü kartı |
| [vitrin](uygulamalar/vitrin/) | Esnaf İçerik Üretici: günlük Instagram gönderisi |
| [muzik-acilisi](uygulamalar/muzik-acilisi/) | Açılıştaki müzik uygulaması (strudel.cc tabanlı) |

Ekran görüntüleri: [ekran-goruntuleri](ekran-goruntuleri/)

### Uygulamaları kendi bilgisayarınızda çalıştırmak

1. [Node.js](https://nodejs.org) kurun (LTS sürümü).
2. Uygulamanın klasöründeki `baslat.cmd` dosyasına çift tıklayın (Windows). İlk açılışta gerekli paketler kurulur.
3. Yapay zekâ anahtarı olmadan da çalışırlar: hazır örneklerle **demo modunda** açılırlar.
4. Gerçek yapay zekâ cevabı için klasörde `.env.local` adında bir dosya oluşturup içine `ANTHROPIC_API_KEY=anahtarınız` yazın. Anahtarı [console.anthropic.com](https://console.anthropic.com) adresinden alabilirsiniz (ücretli). Anahtarınızı kimseyle paylaşmayın, GitHub'a yüklemeyin.

Mac veya Linux kullanıyorsanız klasörde terminal açıp `npm install` ve ardından `npm start` yazın.

## Kendiniz denemek isterseniz

- **Claude Code:** Sunumda kullandığım araç. Claude masaüstü uygulamasındaki **Code** sekmesinden kullanılabiliyor. Bilgi: [claude.com/claude-code](https://claude.com/claude-code)
- **Superpowers eklentisi:** Claude Code'un önce soru sorup sonra plan yapmasını sağlayan eklenti. Kurulum: [github.com/obra/superpowers](https://github.com/obra/superpowers)
- **strudel.cc:** Tarayıcıda kodla müzik yapma aracı: [strudel.cc](https://strudel.cc)

Küçük bir fikirle başlayın. Ne istediğinizi ne kadar iyi anlatırsanız sonuç o kadar iyi olur. Ve unutmayın: bilgimiz yoksa ne yaptığımızı bilemeyiz.

---

Uygulamalardaki tüm kişi, okul, şirket ve ilanlar hayalidir.
