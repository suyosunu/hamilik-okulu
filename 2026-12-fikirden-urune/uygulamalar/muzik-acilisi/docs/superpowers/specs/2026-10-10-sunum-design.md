# Açılış Sunumu ("Kodla Müzik → YZ ile Ürün") — Tasarım

**Tarih:** 2026-10-10
**Durum:** Akış ve sayfa tarzları sohbette onaylandı. Ekran taslakları görsel olarak gösterildi (`.superpowers/brainstorm/`, git'e girmez).

## 1. Amaç ve neden

- Kullanıcı her yıl yeni bir üniversite öğrencisi grubuna 2 saatlik **"Yapay Zeka ile Pazarlama"** eğitimi veriyor. Her yıl farklı bir **açılış** yapıyor, çünkü ilk dakikalarda dikkat çekilirse öğrenciler eğitimin geri kalanını daha iyi dinliyor.
- Bu yılın açılışı (10–15 dk): kodla müzik yapmayı göstermek (Strudel), "bunu sahnede nasıl çalarım" sorusundan doğan yolculuğu (YZ ile birlikte yapılan prototipler) anlatmak, MiniLab + iPad ile canlı bir **sahne şovu** yapmak ve buradan pazarlamaya **köprü** kurmak.
- **Kitle:** Üniversite öğrencileri. YZ'yi kullanıcı olarak tanıyorlar. Çoğu kod yazmıyor ve müzisyen değil.
- **Asıl mesaj:** Bir eğitmen, yazılımcı olmadan, YZ ile birlikte sahnede çalışan gerçek bir müzik aleti yaptı. "Fikirden ürüne. Bugün aynısını pazarlamada yapacağız."
- Sunum **tekrar kullanılacak** (sonraki yıllarda). DJ aracı da sunumdan **bağımsız** olarak kullanılmaya devam edecek.

## 2. Hedefler / hedef olmayanlar / başarısızlık

**Hedefler**
- Tarayıcıda sayfa sayfa ilerleyen bir sunum sitesi. Kod örnekleri **sayfanın içinde canlı çalar**, pencere değiştirmek gerekmez.
- **İnternetsiz çalışır** (salonda internet varsayılmaz). Kullanıcı kendi bilgisayarını projeksiyona ve ses sistemine bağlar.
- Sahnede hata riski düşük olur: kodlar hazır gelir, tek tuşla çalınır, her kod sayfasında bir yedek ses bulunur.

**Hedef olmayanlar**
- Strudel'i teknik olarak öğretmek. Amaç "vay be" anı ve fikir, ders değil.
- Seyircinin telefonla katılımı (QR ile sahne değiştirme fikri konuşuldu ve **risk nedeniyle çıkarıldı**).
- Genel amaçlı bir sunum motoru. Bu, tek bir sunumdur.

**Başarısızlık sayılır (teknik olarak çalışsa bile)**
- Sahnede ses gelmemesi ya da davulların internet olmadığı için çalmaması.
- Sunumun ve DJ aracının aynı anda ses çıkarması (iki sekme üst üste çalar; bkz. `e1de863`).
- Sunum eklenirken DJ aracının davranışının değişmesi (§5'teki tek izinli değişiklik dışında).
- Koda yabancı öğrencinin ekrana bakıp ne olduğunu anlayamaması (bu yüzden kod sayfalarında solda düz Türkçe bir mesaj var).

## 3. Akış (11 sayfa, ~17 dk)

Tarzlar: **C** = hikâye (açık renk, büyük cümle, kod varsa altta küçük kart), **B** = bölünmüş (solda büyük mesaj, sağda canlı kod ve sesle hareket eden çubuklar), **A** = sahne (karanlık, kod her yerde). Sunum ilerledikçe ekran kararır ve "sahneye" geçilir.

| # | Tarz | Sayfa | Süre | İçerik |
|---|------|-------|------|--------|
| 0 | A | Kapı açık | salon dolarken | Ekranda tek satır kod döngü halinde çalar. Kullanıcı henüz konuşmaz. |
| 1 | C | "Bu müziği kim yaptı?" | 1 dk | Müzik durur. Cevap: "Bir satır kod." Soru: "Bunu kaçınız yazabilir?" |
| 2 | C | Strudel nedir | 1,5 dk | Tarayıcıda çalışır, ücretsizdir, kurulum gerektirmez (strudel.cc). Üç cümle ve bir görsel. |
| 3 | B | Her satır bir enstrüman | 2 dk | Davul → hi-hat → bas, adım adım eklenir. |
| 4 | B | Bir kelime değişir, his değişir | 2 dk | Hız, filtre ve notalar canlı olarak değişir. |
| 4b | B | Kodla bir DJ seti (ÖRNEK 3) | 2 dk | 2026-10-11'de eklendi: kick → hi-hat + clap → acid bas → akorlar → break → yükseliş → drop. `_$:` ile tek karakterde enstrüman girer/çıkar. |
| 5 | C | Kırılma | 1 dk | "Peki bunu sahnede nasıl çalarım?" Kod yazarak çalmak yavaştır. |
| 6 | C | YZ ile birlikte yaptım | 2,5 dk | Prototipler: DJ aracı, Türkçe komut asistanı, görsel editör fikri. Rakamlar: 26 Eylül – 5 Ekim 2026, 68 commit. "Ben fikri ve kararları verdim, YZ kodu yazdı." |
| 6b | C | MIDI kontrol cihazı | 1 dk | 2026-10-11'de eklendi: Arturia MiniLab 3 şeması (8 knob, 4 fader, 8 pad, 25 tuş). "Ses çıkarmaz, komut gönderir." Müzik sürer. |
| 7 | A | Sahne şovu | 3 dk | Sunum susar, DJ aracı açılır. MiniLab + iPad ile sahneler, tür geçişi, tempo artışı. |
| 8 | C | Köprü: fikirden ürüne | 1 dk | "Az önce gördüğünüzü bir yazılımcı yapmadı. Bugün aynısını pazarlamada yapacağız." |

Sayfa metinleri **taslaktır**. Kullanıcı kendi cümleleriyle değiştirecek (bkz. §6.4).

## 4. Yapı (kullanıcının kararları)

- **Aynı projede, birbirine dokunmayan iki uygulama.** Kullanıcı ayrı bir projeyi değerlendirdi ve sahne günü tek bir başlatma (`baslat.cmd`), tek bir sunucu ve tek bir ses klasörü olsun diye aynı projeyi seçti.
- **Bağımsızlık kuralı:**
  - Sunum kendi klasöründe durur: `src/apps/sunum/` ve kökte `sunum.html`.
  - DJ aracı (`src/apps/dj`, `src/core`, `src/midi`, `src/remote`) sunumdan **hiçbir şey import etmez**.
  - Sunum, DJ aracının ve `src/core`'un kodunu **import etmez**. Strudel başlatma kodu, limiter dahil, sunumda **kendi kopyası** olarak bulunur. Böylece DJ aracında ileride yapılacak bir değişiklik sunumu bozmaz.
  - Sunum klasörü silinirse DJ aracı aynen çalışır (`sunum.html` girişi ve varsa başlatıcıdaki satır dışında).
- **DJ aracında izin verilen tek değişiklik:** Davul örnekleri bilgisayarda varsa oradan, yoksa bugünkü gibi internetten (GitHub) yüklenir (§5). Kullanıcı bunu açıkça onayladı. Bu değişiklik DJ aracını tek başına kullanırken de işe yarar.

## 5. İnternetsiz çalışma

- Bugün `src/core/strudelBackend.ts` davul haritasını `https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json` adresinden, sesleri de oradan yüklüyor. Salonda internet yoksa davullar çalmaz.
- **Yapılacak:**
  - Gerekli örnekler projede yerel bir klasöre indirilir (ör. `public/samples/...`) ve hem DJ aracı hem sunum oradan yükler.
  - **Yerel önce, internet yedek:** Yerel dosya yoksa (ör. örnekler hiç indirilmemişse) bugünkü internet adresi kullanılır.
  - Hangi davul setlerinin indirileceği: DJ aracının 25 türünde ve ses menülerinde kullanılan setler ile sunum kodlarının kullandıkları. Tüm `tidal-drum-machines` setini indirmek çok büyük olabilir, gerekli olanlarla sınırlamak kurucunun kararıdır.
  - İndirmeyi tekrarlanabilir yapan küçük bir betik (`tools/` altında), örneklerin git'e girip girmeyeceği ve lisans notu da kurucunun kararıdır (örnekler büyükse betik + `.gitignore` önerilir; sahne bilgisayarında betiğin bir kez çalıştırılmış olması gerekir).
- **Doğrulama:** Ağ tamamen kapalıyken (Wi-Fi kapalı) iki uygulama baştan sona denenir: Sunumun 11 sayfası ve DJ aracında birkaç tür + davul pad'leri. Strudel'in başka bir şeyi (worklet, ses fontu, yazı tipi vb.) internetten yükleyip yüklemediği bu testte ortaya çıkar. Çıkan her şey de yerelleştirilir.

## 6. Sunum uygulaması

### 6.1 Kumanda
- Sonraki/önceki sayfa: **→ / ←**, **PageDown / PageUp**, boşluk. Sunum kumandaları (clicker) PageUp/PageDown gönderdiği için onlar da çalışır.
- Kod sayfalarında: **Ctrl+Enter** çalar/günceller, **Esc** susturur.
- **F** ya da tam ekran düğmesi: tarayıcı tam ekrana geçer.
- Sayfa değişince ses kendiliğinden kesilmez. Kullanıcı müziği bir sonraki sayfaya taşıyabilir. 1. sayfaya ("müzik durur") geçişte ve 7. sayfaya geçişte ses **kesilir**.
- Klavye kısayolları kod düzenleyicisinin içindeyken sayfa değiştirmemelidir (ok tuşları metinde imleci hareket ettirir). Düzenleyiciden çıkmanın yolu Esc'tir ya da düzenleyicinin dışına tıklamaktır. Ayrıntı kurucunun kararıdır.

### 6.2 Kod sayfaları (3 ve 4)
- Kod **adım adım açılır**. Her adım hazır yazılmıştır. Kullanıcı "sonraki adım" tuşuna basar, yeni satır görünür (vurgulanır) ve çalar. Sahnede yazım hatası riski olmaz.
- Kod **düzenlenebilir** de. Kullanıcı canlı olarak bir değeri değiştirip Ctrl+Enter'a basabilir.
- Hatalı kodda ses kesilmez, son çalışan kod çalmaya devam eder. Hata küçük ve sakin bir şekilde gösterilir (seyirciyi korkutmayacak biçimde).
- Sesle hareket eden çubuklar (B tarzındaki görselleştirme) basit tutulur. Strudel'in kendi görselleştiricisi ya da bir analyser kullanılır, seçim kurucuya aittir.
- Kod örnekleri kurucuya bırakılmıştır. Kriterler: kısa olmalı (sayfa başına ≤ 5 satır), koda yabancı biri satırları okuyunca ne olduğunu tahmin edebilmeli, kulağa hoş gelmeli. **Claude sesi duyamaz.** Bu yüzden son karar kullanıcının kulağına aittir ve örnekler kullanıcıya dinletilip onaylatılmalıdır.

### 6.3 Yedek ses
- Her kod sayfasında küçük ve göze batmayan bir "yedek" düğmesi bulunur. Canlı ses bir sebeple çalışmazsa, o adımın önceden kaydedilmiş sesini çalar.
- Kayıtların nasıl üretileceği kurucunun kararıdır. Öneri: Sunumda gizli bir "kayıt" modu, provada her adımı tarayıcının kendi ses çıkışından (MediaRecorder) kaydedip dosyaya indirir. Kayıtlar `src/apps/sunum` altında (ya da `public/`) durur.

### 6.4 İçerik
- Tüm sayfa metinleri ve kod adımları **tek bir dosyada**, düz bir veri yapısında durur (ör. `src/apps/sunum/icerik.ts`). Kullanıcı seneye metni değiştirmek istediğinde yalnızca bu dosyaya dokunur.
- 6. sayfadaki prototip görselleri DJ aracı ve iPad kumandasının ekran görüntüleridir. Görsel editör henüz yapılmadı, "sıradaki fikir" olarak anlatılır.
- Konuşmacı notları kapsam dışıdır.

### 6.5 Sahne şovuna geçiş (7. sayfa) — *Claude'un kararı*
- **DJ sekmesi önceden ısıtılmış olur.** Sahne günü başlatıcı hem sunumu hem DJ aracını Chrome'da açar. Kullanıcı sunumdan önce DJ sekmesinde MiniLab'i ve iPad'i kontrol eder ve DJ aracını susturulmuş halde bırakır. 7. sayfada **yeni DJ sekmesi açılmaz**. Böylece sahnede ses yükleme, MIDI tanıma ve iPad'in yeniden bağlanması beklenmez. İki DJ sekmesi olması (`e1de863`) ve yeni sekmenin iPad'i eski sekmeden koparması (`server/remote.ts`) da önlenir.
- 7. sayfaya gelindiğinde sunum **kendi sesini tamamen susturur** (Strudel'i durdurur). Sayfa büyük harflerle "Sahneye geç" der ve hangi sekmeye geçileceğini gösterir (ör. Ctrl+Tab). Sunum, DJ sekmesine programla odaklanabiliyorsa (ör. DJ sekmesini kendisi `window.open` ile adlandırarak açtıysa) bir düğme de olabilir. Bu mekanizma kurucunun kararıdır, ama DJ aracının kodu değişmez.
- **Sunum sekmesi gizliyken ses çalmaz:** Sekme görünmez olduğunda (Page Visibility) sunum sesini susturur. Böylece kullanıcı DJ sekmesindeyken sunum asla üst üste çalmaz. DJ aracı sunumdan habersizdir, koordinasyon yalnızca sunum tarafında yapılır.
- Şovdan sonra kullanıcı DJ aracını MiniLab'den durdurur, sunum sekmesine döner ve 8. sayfaya geçer. Sunum, DJ'in hâlâ çalıp çalmadığını bilemez. Bu yüzden 7. sayfadan geri dönüp bir kod sayfasında çalmak kullanıcının sorumluluğundadır (kontrol listesinde yazar).

### 6.5b Clicker ile adımlar — *Claude'un kararı*
- 3. ve 4. sayfalarda **ileri** tuşu (→, PageDown, boşluk, clicker) önce bir sonraki kod adımını açıp çalar. Adımlar bitince sonraki sayfaya geçer (PowerPoint animasyonları gibi). **Geri** tuşu önceki adıma döner. Kod düzenleyicisinin içindeyken bu tuşlar sayfa ve adım değiştirmez (§6.1).

### 6.5c iPad ve ağ (salonda internet yok) — *kullanıcının kararı*
- Bugün iPad yalnızca **Tailscale** üzerinden bağlanıyor, çünkü bilgisayardaki kurumsal güvenlik duvarı doğrudan Wi-Fi bağlantısını engelliyor (`NASIL-CALISTIRILIR.md`).
- **Salonda kullanıcı telefonundan hotspot açar.** Bilgisayar ve iPad bu hotspot'a bağlanır.
- Kurucu, provada şunu doğrulamalıdır: Bilgisayar ve iPad aynı hotspot'tayken iPad kumandası çalışıyor mu? Telefonun mobil verisi açıkken Tailscale bağlantı kurabilir. Mobil veri kapalı ya da zayıfsa Tailscale bağlantı kuramayabilir. Hotspot ağında doğrudan bağlantının (Tailscale'siz) güvenlik duvarına takılıp takılmadığı da denenmelidir. Bulgulara göre kontrol listesine "telefonun mobil verisi açık" ya da "Ağ: hotspot adresi" yazılır. **Güvenlik duvarı ayarlarını değiştirmek kapsam dışıdır.** Bu, kullanıcının ya da şirket BT'sinin işidir.
- **Şov yalnızca MiniLab ile de yürür** (*Claude'un kararı*): iPad koparsa şovun temel akışı (sahneler, davul, tempo) MiniLab'den yapılabilir. iPad bir kolaylıktır. Kontrol listesi bunu belirtir.

### 6.6 Görünüm
- Üç tarz (A, B, C) §3'teki tabloya göre kullanılır. Projeksiyonda okunabilirlik önceliklidir: büyük yazı, yüksek kontrast. Kod yazısı arka sıradan okunabilir olmalıdır.
- 16:9 projeksiyon varsayılır. Farklı çözünürlüklerde (1280×720 – 1920×1080) taşma olmamalıdır.
- Sayfa numarası küçük olarak görünür (A taslağındaki gibi "03 / 09").

### 6.7 Başlatma
- `baslat.cmd` bugünkü gibi sunucuyu başlatır. Sunumun nasıl açılacağı (ayrı bir `sunum-baslat.cmd` ya da aynı başlatıcıya ikinci bir sekme) kurucunun kararıdır. Önemli olan, sahne günü tek çift tıklamayla sunum ekranının **ve** DJ aracının (önceden ısıtmak için, §6.5) Chrome'da açılmasıdır. DJ aracını tek başına kullanmak için bugünkü `baslat.cmd` davranışı değişmez.
- `NASIL-CALISTIRILIR.md`'ye sunum bölümü eklenir (Türkçe): başlatma, kısayollar, internetsiz hazırlık (örnek indirme betiği), sahne öncesi kontrol listesi (ses çıkışı, tam ekran, MiniLab bağlı, iPad bağlı).

## 7. Kurucuya bırakılanlar
- Sunumun React ile mi yoksa düz TypeScript ile mi yazılacağı (proje React kullanıyor, tutarlılık için React önerilir).
- Kod düzenleyicisi (basit `textarea` + renklendirme ya da hafif bir düzenleyici). Yeni bağımlılık eklenirse internetsiz çalışmalıdır.
- Görselleştirme yöntemi, yedek ses kayıt yöntemi, örneklerin git'e girip girmemesi.
- Kod örneklerinin kendisi (kullanıcının kulağıyla onaylanmak üzere).

## 8. Test
- Birim testleri: içerik dosyasının yapısı (her sayfanın tarzı, kod adımları), sayfa gezinme mantığı, yerel → internet örnek yükleme sırası (DJ tarafı).
- DJ aracının mevcut testleri değişmeden geçmelidir.
- Elle: Ağ kapalı tam prova (§5), telefon hotspot'uyla iPad kumandası (§6.5c), clicker ile adım ve sayfa gezinme, 7. sayfada iki sekmenin üst üste çalmaması (sunum gizliyken sessiz), yedek ses düğmesi.
