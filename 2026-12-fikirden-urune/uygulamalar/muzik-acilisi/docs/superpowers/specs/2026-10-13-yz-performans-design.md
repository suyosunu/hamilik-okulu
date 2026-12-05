# Yapay Zekâ Performansı ("YZ sahnede") — Tasarım

**Tarih:** 2026-10-13
**Durum:** Sohbette konuşuldu. Ekran taslağı görsel olarak gösterildi ve A seçildi (`.superpowers/brainstorm/`, git'e girmez).

## 1. Amaç ve neden

- Bu özellik, açılış sunumunun (bkz. `2026-10-10-sunum-design.md`) sahne şovunun hemen ardından gelen ikinci bir gösteri. Kullanıcı kendi canlı performansını bitirir, salona sorar: **"Yapay zekâ müzik yapabilir mi? Duyguları olmayan bir zekâ müzik yaparsa ne olur?"** Sonra DJ aracının ekranında bir düğmeye basar. **Yapay zekânın önceden hazırladığı yaklaşık 2 dakikalık bir performans** kendi kendine baştan sona çalar. Bitince kullanıcı şakayla kapatır: "Yapay zekâ yakında bizi ele geçirecek."
- İki işe yarar:
  1. **Yedek:** Kullanıcının canlı performansı iyi gitmezse sahne boş kalmaz.
  2. **Ders:** Eğitimin konusu olan soruyu öğrencilere yaşatır: Makine yapınca da müzik olur mu?
- **Kitle:** Üniversite öğrencileri, projeksiyon ve ses sistemi var, internet yok.

## 2. Hedefler / hedef olmayanlar / başarısızlık

**Hedefler**
- DJ aracının ekranında, fareyle basılan **küçük bir düğme**. Bir kez basınca performans baştan sona kendi kendine çalar.
- Çalarken DJ aracının üstüne **tam ekran bir görünüm** açılır: strudel.cc gibi kod ve canlı görseller (§5).
- İnternetsiz çalışır: yalnızca yerel davul örnekleri (`public/samples`, 7 set) ve Strudel'in kendi synth'leri kullanılır.

**Hedef olmayanlar**
- MiniLab'e ya da iPad'e yeni bir tuş atamak. Kullanıcı açıkça **istemedi**: "Mevcut düzeni bozmaya gerek yok."
- Gerçek zamanlı yapay zekâ üretimi (Claude API ile anlık müzik). Performans **önceden yazılmış koddur**. Sahnedeki "yapay zekâ" anlatısı, bu kodu yapay zekânın (Claude) yazmış olmasıdır.
- Daft Punk'ın Veridis Quo'sunu çalmak. Parça bu **havada özgün** bir müziktir. Şarkının melodisi ya da akor dizisi birebir kopyalanmaz.

**Başarısızlık sayılır**
- Düğmeye basınca ses gelmemesi ya da ses gelmesi için internet gerekmesi.
- Performans çalarken kullanıcının MiniLab'e, iPad'e ya da DJ kontrollerine yanlışlıkla dokunmasıyla parçanın bozulması ya da DJ'in kendi şarkısının araya girmesi.
- Önceki müzik ile performansın üst üste binmesi ya da ani bir patlamayla başlaması.
- DJ aracının mevcut düzeninin ve kısayollarının değişmesi (yeni düğme dışında).
- Bir bölümün tam ortasında başlaması: performans her basışta **baştan** başlamalıdır.

## 3. Müzik (Claude besteler, kullanıcı kulağıyla onaylar)

**Toplam ~2 dakika** (110–130 sn), üç bölüm, gittikçe derinleşen bir yapı:

1. **Giriş: Daft Punk havası** (~45 sn). Veridis Quo gibi yavaş (~105–110 BPM), karanlık ve minör bir hava. Tekrarlayan bir arpej ya da ostinato, yavaş açılan bir filtre, yumuşak bir bas, sonra hafif bir davul girer. Katmanlar teker teker eklenir.
2. **Orta: Oryantal form** (~45 sn). Aynı tonik üzerinde Hicaz'a (`phrygian:dominant`, projede `src/core/presets/eastern.ts` zaten kullanıyor) geçilir. Oryantal ritim (ör. düm-tek kalıbı, rim/perc ile darbuka hissi) ve makam dizisinde bir melodi gelir. En yoğun yer burası.
3. **Kapanış** (~30 sn). Katmanlar yavaş yavaş çekilir, filtre kapanır, yankı (room) uzar ve parça **sessizlikle** biter.

- Bölüm geçişleri ani değil, birbirine akar (ör. bir katman kalırken diğerleri değişir).
- **Claude sesi duyamaz.** Bestenin son kararı kullanıcının kulağına aittir: Kurucu ilk sürümü yazar, kullanıcı dinler, gerekirse birlikte düzeltilir. Kodun tamamı tek, kolay düzenlenen bir dosyada durur.

## 4. Davranış (Claude'un kararları, kullanıcı "sen olması gerekeni yap" dedi)

- **Düğme:** DJ aracının üst çubuğunda küçük bir düğme (ör. "🤖 YZ"). Mevcut düğmelerin yeri ve davranışı değişmez. Kısayol tuşu yoktur (yanlışlıkla basılmasın).
- **Basınca:**
  - DJ'in müziği çalıyorsa **~2 sn'de yavaşça kısılır** ve durur, ardından performans başlar. Çalmıyorsa performans hemen başlar.
  - Performans her zaman **en baştan** başlar.
  - Ses henüz başlatılmadıysa (DJ'de hiç PLAY'e basılmadıysa) bu tıklama sesi başlatır (tarayıcı kuralı: tıklama bir kullanıcı hareketidir).
- **Çalarken:**
  - DJ aracının kendi kod üretimi **askıya alınır**: MiniLab, iPad ya da ekran kontrolleri DJ'in şarkı durumunu değiştirebilir ama o sırada Strudel'e kod göndermez. Parça bozulmaz.
  - **DJ'in Play/Stop'u** (ekran düğmesi, MiniLab play/stop pad'i, boşluk kısayolu) performansı **durdurur** (yavaşça kısarak). Bu, acil çıkış yoludur.
  - Canlı davul pad'leri ve lead tuşları sesi çalmasın: performans sırasında yok sayılır (yanlışlıkla basılan pad parçanın üstüne vuruş eklemesin).
- **Durdur düğmesi:** Tam ekranın üst şeridinde "■ durdur" düğmesi bulunur. Esc de aynı işi yapar: ~3 sn'de yavaşça kısar ve durdurur.
- **Bitince:**
  - Ses tamamen kesilir, görseller durup kararır.
  - Ekran kendiliğinden kapanmaz. Karanlık bir son karede küçük bir "kapat" düğmesiyle bekler, böylece kullanıcının şakası için sahne boş kalır. "kapat" ya da Esc DJ ekranına döndürür.
  - DJ'in askıya alınan kod üretimi geri gelir, ama DJ **durmuş** halde kalır. Yeniden çalmak için kullanıcı PLAY'e basar.
- **Ses düzeyi:** Performans DJ'in limiter'ından geçer (aynı Strudel örneği ve aynı ana çıkış). Seviyesi DJ'in tipik bir türüyle aynı algılanacak kadar olmalıdır.

## 5. Ekran (kullanıcı A'yı seçti: "strudel.cc gibi")

- DJ aracının üstünde **tam ekran** bir katman açılır, koyu bir zemin (`#07080c` civarı) üzerinde:
  - **Arka plan:** Tüm ekranı kaplayan, notalarla akan bir **piyano rulosu** (Strudel'in `pianoroll` görseli, `@strudel/draw`, projede kurulu). Her katman kendi renginde görünür ve oynatma çizgisi ortadadır.
  - **Kod kutusu:** Sol üstte, yarı saydam bir kutuda **şu an çalan bölümün kodu** görünür. Bölüm değişince kod da değişir, değişen satırlar kısa bir süre vurgulanır. Okunabilir büyüklükte olmalı (projeksiyon, 1280×720–1920×1080).
  - **Alt şerit:** İnce bir **osiloskop** (ses dalgası).
  - **Üst şerit:** "● YZ ÇALIYOR · Bölüm 2/3: Oryantal · 01:12 kaldı · ■ durdur".
- Taslak: `.superpowers/brainstorm/565147-1791872498/content/yz-ekran.html` (A kartı).
- Kullanıcı bu ekranı sahnede projeksiyonda gösterir. Hata mesajı, ham bir hata metni ya da URL görünmemelidir. Bir şey ters giderse kısa ve sakin bir Türkçe satır yeterlidir.

## 6. Yer ve yapı

- Özellik **DJ aracına** aittir (`src/apps/dj` ve DJ'in Strudel arka ucu). Sunum uygulaması (`src/apps/sunum`) bundan etkilenmez, ikisi bağımsız kalır.
- Performans kodu (bölümler ve süreler) tek bir veri dosyasında durur, kullanıcı ya da Claude müziği orada düzeltir.
- Performer'ın kod üretimini askıya almak için `src/core`'da küçük ve testli bir değişiklik gerekebilir. Bu, DJ aracının normal kullanımında davranışı değiştirmemelidir (mevcut testler aynen geçer).

## 6b. Değerlendirici sonrası küçük kararlar (*Claude'un kararı*)

- **"Tam ekran", tarayıcının Fullscreen API'si değil, sayfanın içinde bir katmandır.** Böylece Esc sayfaya ulaşır. Kullanıcı tarayıcıyı ayrıca tam ekrana alabilir.
- **Elle durdurma** (Esc, "durdur" ya da DJ Play/Stop) da doğal bitişle aynı yerde sona erer: karanlık son kare ve "kapat". Kısma sürerken ikinci bir Esc bir şey yapmaz.
- **Tek tempo:** Tonik aynı kaldığı için parça baştan sona tek tempodadır (~105–110 BPM).
- **DJ'in master filtre ve ses kontrolleri** performansı etkilemez (kod üretimi askıda olduğu için zaten uygulanmazlar).

## 7. Kurucuya bırakılanlar

- Bölümlerin baştan ve doğru sırayla çalmasının yolu: Her bölümün kodunu ölçü başında sırayla değerlendiren bir zaman çizelgesi, ya da Strudel'in `arrange`'ı ile tek kod (performansın 0. döngüsü çalma anına hizalanmalı). Hangisi olursa olsun "baştan başlar" ve "bölüm etiketi + kalan süre doğru" testle kanıtlanmalıdır.
- Kısma (fade) mekanizması (ör. limiter girişinde ya da ana çıkışta bir gain rampası).
- Piyano rulosunun ve osiloskobun nasıl bağlanacağı (Strudel'in draw bağlamı tam ekran katmanın içinde olmalı, kapanınca temizlenmeli ve DJ ekranını bozmamalıdır).
- Düğmenin tam etiketi ve stili (küçük, mevcut üst çubuğa uyan).

## 8. Test

- Birim: zaman çizelgesi ya da bölüm hesabı (hangi saniyede hangi bölüm, kalan süre), başlat → durdur → baştan başlat, Play/Stop'un performansı durdurması, performans sırasında DJ kod üretiminin askıya alınıp sonra geri gelmesi, pad ve tuş vuruşlarının yok sayılması.
- DJ aracının mevcut testlerinin hepsi değişmeden geçer.
- Elle (kontrolcü, tarayıcıda): düğme → tam ekran, ses, piyano rulosu ve osiloskop hareket ediyor, bölüm etiketi değişiyor, Esc / durdur yavaşça kısıyor, bitince karanlık son kare ve "kapat", internete istek yok, 1280×720 ve 1920×1080'de taşma yok.
- Kullanıcı: parçayı baştan sona dinler ve onaylar.
