# iPad Kumandası — Tasarım

**Tarih:** 2026-09-30
**Durum:** Tasarım sohbette onaylandı. Ekran taslakları görsel olarak gösterildi (`.superpowers/brainstorm/`, git'e girmez).

## 1. Amaç

- Performans sırasında **fareyle yapılan işleri** iPad'in dokunmatik ekranına taşımak. MiniLab'de kolay yapılanlar MiniLab'de kalır.
- Canlı çalarken bilgisayar ekranına bakmadan bir set boyunca çalabilmek. Hazırlık işleri (kod, desen, asistan, MIDI Learn) bilgisayarda kalır.
- Yanlış basma ihtimalini en aza indirmek: büyük düğmeler, kıpırdamayan sayfa, tehlikeli işlerde onay.
- Tablet her zaman yanında olmayabilir: özellik **açılıp kapanabilir**, kapalıyken uygulama bugünkü gibi çalışır.

## 2. Kapsam

**iPad'e gelenler** (bugün yalnızca fareyle yapılabilenler):

1. Tür seçimi (25 tür)
2. Kanal sesi seçimi (6 kanal)
3. Lead sesi (preset) seçimi
4. Ton / transpoze
5. Geçiş zamanı (hemen / sonraki ölçü / 4 ölçü sonra)
6. Tam BPM girme
7. Sahneler (MiniLab'de klavyenin Sahne moduyla da var; iPad'de her zaman erişilebilir)
8. Kanal ayarları (knob'a bağlı olmayanlar dahil tüm kanal parametreleri)

**Kapsam dışı:** iPad'den mute, davul, efekt, lead çalma, başlat/durdur (MiniLab'de); desen alanları, kod editörü, asistan, MIDI Learn (bilgisayarda).

## 3. Mimari

```
 iPad (Safari)                 Vite geliştirme sunucusu              Bilgisayar (DJ sayfası)
 remote.html  ── WebSocket ──▶  server/remote.ts (aracı)  ◀── WebSocket ──  useRemoteHost
              ◀── durum ──────                            ─── komut ──────▶  dj.dispatch(...)
```

- **Bilgisayar tek yetkilidir.** Şarkının durumu yalnızca bilgisayardaki performer'da yaşar. iPad komut gönderir ve gelen durumu gösterir. MiniLab ve iPad komutları aynı `dispatch` yolundan geçtiği için çakışmaz.
- **Aracı**, `/api/assistant` gibi bir Vite eklentisidir (`remotePlugin`). Ek program yoktur. WebSocket için `ws` paketi eklenir.
- Geliştirme sunucusu yerel ağa açılır (`server.host: true`). İlk çalıştırmada Windows Güvenlik Duvarı bir kez izin isteyebilir. Dışarıdan erişim §4'teki kapıyla denetlenir.

### 3.1 Protokol (`src/remote/protocol.ts`, sunucu ve iki uygulama ortak kullanır)

Bağlantı: `ws://<ip>:5173/ws/remote`. Tüm mesajlar JSON, zod ile doğrulanır. Geçersiz mesaj sessizce atılır, sunucu konsoluna yazılır.

**Bilgisayar → aracı** (yalnızca bilgisayarın kendisinden, yani loopback adresinden kabul edilir):

| Mesaj | Anlamı |
|---|---|
| `{ type: 'host' }` | "Ben DJ sayfasıyım." Yeni host eskisinin yerini alır. |
| `{ type: 'enable', key }` | iPad özelliğini aç, bu anahtarı kabul et. |
| `{ type: 'disable' }` | Kapat. Bağlı iPad'lerin bağlantısını kes. |
| `{ type: 'state', state: RemoteState }` | Güncel durum. Aracı son durumu saklar, yeni bağlanan iPad'e hemen yollar. |

**Aracı → bilgisayar:** `{ type: 'remotes', count }` (bağlantı noktası için), `{ type: 'action', action: RemoteAction }`.

**iPad → aracı:** `{ type: 'action', action: RemoteAction }`.
**Aracı → iPad:** `{ type: 'state', state }`, `{ type: 'host', connected: boolean }` (DJ sayfası açık mı).

**`RemoteAction`** bir beyaz listedir. iPad'in gönderebileceği her şey budur:

- `applyScene { sceneId }`, `setGenre { genreId }`, `setSound { channelId, sound }`, `setTranspose { semitones }` → `kind: 'song'`, `when: 'quantized'`
- `setParam { channelId, param, value }`, `setBpm { bpm }` (60–200) → `kind: 'song'`, `when: 'now'`
- `setQuantize { value: 'now' | 'nextCycle' | 'cycles4' }` → `dj.setQuantize`
- `setLeadPreset { id }` → `dj.setLeadPreset`

Aracı ve bilgisayar komutu **ayrı ayrı** doğrular (aracı: şema; bilgisayar: şema + kimliklerin o anki şarkıda var olması).

**`RemoteState`** (bilgisayar, değişince en fazla saniyede 20 kez yollar):
`playing`, `genreId`, `sceneId | null`, `scenes [{id, name}]`, `bpm`, `tempo` (kayarken anlık değer), `transpose`, `keyLabel` (ör. "A minör"), `quantize`, `pending: RemotePending[]`, `channels [{id, name, muted, sound, soundOptions, params}]`, `leadPresetId`.

Tür listesi, türlerin BPM/ton bilgisi ve lead preset listesi değişmez; iPad uygulaması bunları doğrudan `src/core` içinden içe aktarır.

## 4. Açma/kapama ve güvenlik

- Bilgisayardaki üst çubukta **📱 iPad** düğmesi. Varsayılan **kapalı**. Son tercih `localStorage`'da hatırlanır.
- **Açınca:** Bir açılır panel QR kodu ve adresi gösterir (`http://<yerel-ip>:5173/remote.html?key=…`). Düğmenin yanındaki nokta bağlı iPad olup olmadığını gösterir.
- **Anahtar kalıcıdır:** İlk açılışta rastgele üretilir (32 bayt), bilgisayarın `localStorage`'ında saklanır, her açılışta aracıya `enable` ile bildirilir. Böylece iPad'in ana ekranındaki simge özellik kapatılıp açılsa da çalışmaya devam eder. Panelde **"Yeni anahtar"** düğmesi eski anahtarı geçersiz kılar (QR tekrar okutulur).
  - *Tasarım sohbetinde "açınca yeni anahtar üretilir" denmişti. Yazarken şu fark edildi: iOS'ta ana ekrana eklenen sayfa Safari'nin çerezlerini paylaşmaz ve eklendiği adresi saklar. Anahtar her açılışta değişseydi ana ekran simgesi her seferinde bozulurdu.*
- **Yerel IP:** Aracı, yalnızca loopback'ten erişilen `/api/remote/info` ucuyla bilgisayarın özel ağ IPv4 adreslerini ve portu verir. Birden fazla adres varsa panel seçtirir. IP değişirse QR tekrar okutulur.
- **Kapı (her isteğin önündeki ilk ara katman):**
  - Loopback'ten gelen istekler her zaman geçer.
  - Dışarıdan gelen istek yalnızca özellik **açıkken** ve geçerli anahtarla geçer. Anahtar `?key=` ile gelirse `HttpOnly; SameSite=Strict` çereze yazılır, sonraki modül istekleri çerezle geçer.
  - Aksi halde `403`.
  - `/api/assistant` ve `/api/remote/info` **her zaman yalnızca loopback**. Asistan kullanıcının API anahtarıyla çalışır, ağdan kullanılamamalı.
  - WebSocket yükseltmesi (`/ws/remote`) aynı kurala tabidir. Anahtar karşılaştırması sabit zamanlıdır.
  - Bilinen sınır: Vite'ın kendi HMR WebSocket'i bu kapının dışındadır. Bu kanal kontrol taşımaz, yalnızca kod yenileme bildirimleri taşır.
- **Kapatınca:** Aracı iPad bağlantılarını kapatır, dışarıdan gelen tüm istekler `403` olur.

## 5. Şarkı durumuna iki ekleme

1. **Çalan sahne:** `SongState` yeni alan alır: `scene: string | null`. `applyScene` onu ayarlar, `setGenre` `null` yapar. Bilgisayar ekranındaki sahne düğmeleri de çalan sahneyi vurgular.
2. **Bekleyen değişiklikler:** Performer anlık görüntüsü, bugünkü `pending: boolean`'a ek olarak kuyruktaki eylemleri verir. iPad bunlardan `RemotePending` üretir: `{ kind: 'scene' | 'genre' | 'sound' | 'transpose' | 'other', id?, channelId?, label }` (ör. "Drop'a geçiyor"). Bilgisayardaki "⏳ ölçü başını bekliyor…" yazısı da bu etiketi gösterir.

## 6. iPad uygulaması

Ayrı bir giriş sayfası: `remote.html` → `src/apps/remote/`. Yatay iPad için tasarlanır, dikey tutulursa aynı düzen sıkışarak çalışır.

### 6.1 Her ekranda

- **Bilgi şeridi (üstte, ince):** ▶/■, tür, çalan sahne, BPM ("124 → 128" kayarken), ton, bekleyen değişiklik etiketi, bağlantı noktası.
- **Bağlantı koptu katmanı:** "Bağlantı koptu, yeniden bağlanıyor…" (yeniden deneme en fazla 5 sn aralıkla). DJ sayfası kapalıysa: "Bilgisayardaki DJ sayfası açık değil". Katman açıkken hiçbir düğme çalışmaz.

### 6.2 Ana ekran

- **Sahneler:** 5 büyük düğme, ekranın en büyük bölümü. Çalan sahne yeşil, bekleyen sahne kesikli sarı çerçeve.
- **Geçiş zamanı:** 3 düğme, seçili olan vurgulu.
- **BPM ✎:** Dokununca büyük bir sayı tuş takımı açılır: değer, ⌫, İptal, Uygula. 60–200 dışı değerlerde Uygula pasif.
- **Ton:** − / + düğmeleri, ortada ton adı ve transpoze (±12 ile sınırlı).
- **Seçici düğmeleri:** 🎛 Tür değiştir, 🔊 Sesler, 🎚 Kanal ayarları. Her biri tam ekran bir seçici açar.

### 6.3 Tam ekran seçiciler (sağ üstte büyük ✕ kapat)

- **Tür seç:** Aile başına bir satır (House, Techno / Trance, Kırık ritim, Yavaş / chill, Doğu). Çalan tür ▶ ile işaretli. Dokunulan tür yalnızca **seçili** olur. Alt satırda seçilenin BPM ve tonu görünür. Büyük **"Uygula (<geçiş zamanı>)"** düğmesi `setGenre` gönderir ve seçiciyi kapatır. Seçim yokken ya da çalan tür seçiliyken Uygula pasiftir.
- **Sesler:** Kanal başına bir satır, satırda o kanalın ses seçenekleri. **Tek dokunuş** `setSound` gönderir. Çalan ses yeşil, bekleyen ses kesikli sarı. En altta ayrı bir satırda lead presetleri, **tek dokunuş**, hemen etkili.
- **Kanal ayarları:** Mikser düzeni. Her kanal bir sütun, sütunda o kanalın parametreleri dikey fader olarak (türe göre değişir). Susturulmuş kanal soluk gösterilir (mute değiştirilemez).

### 6.4 Dokunma davranışları (`src/apps/remote/gestures.ts`)

- **Parmak kalkınca tetikleme:** Tüm düğmeler, parmak aynı düğmenin üzerinde kalkınca çalışır. Parmak düğmeden kayarsa veya `pointercancel` gelirse iptal. Basılıyken belirgin görsel vurgu (iPad tarayıcıda titreşim yok).
- **Fader: yalnızca sürükleyince değişir.** Dokunmak değeri değiştirmez. Değer, parmağın dikey hareketi kadar göreli değişir (fader boyu = 0..1). Sürükleme sırasında pointer yakalanır. Değer yerel olarak hemen gösterilir ve en fazla saniyede 30 kez gönderilir. Sürüklenen fader'a o sırada gelen durum güncellemeleri uygulanmaz, bırakınca yeniden senkronlanır.
- **Avuç içi:** Temas alanı büyük olan dokunuşlar (`PointerEvent.width/height` > 40 px, ayarlanabilir sabit) yok sayılır. Eşik iPad'de denenerek ayarlanır.
- **Sayfa kıpırdamaz:** `user-scalable=no`, `touch-action: none` (fader'lar) / `manipulation` (düğmeler), `overscroll-behavior: none`, `user-select: none`, `-webkit-touch-callout: none`. Ekran kenarlarında (iPadOS kaydırma hareketleri) ~24 px boşluk bırakılır.

### 6.5 Ana ekrana ekleme ve ekranın kararmaması

- `remote.html`: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent`, simge. Manifest'te `display: standalone` olur, `start_url` olmaz. Böylece iOS, eklendiği adresi (anahtarla birlikte) saklar.
- Safari'de (ana ekrandan değil) açıldığında bir kez gösterilen ipucu kartı: "Paylaş → Ana Ekrana Ekle".
- İlk açılışta bir kez gösterilen ipucu: "Ekran kararmasın: Ayarlar → Ekran ve Parlaklık → Otomatik Kilit → Hiçbir Zaman". Ek olarak Rehberli Erişim önerisi. Screen Wake Lock kullanılmaz, çünkü yerel ağdaki `http://` adresi güvenli bağlam sayılmaz.
- İpuçlarının gösterildiği iPad'in `localStorage`'ında hatırlanır.

## 7. Bilgisayar tarafı

- `useRemoteHost(dj)`: Özellik açıkken aracıya bağlanır, `host` + `enable` yollar, durum değişince `RemoteState` gönderir, gelen `action`'ları doğrulayıp `dj.dispatch` / `dj.setQuantize` / `dj.setLeadPreset`'e çevirir. Bağlı iPad sayısını verir.
- `RemotePanel`: Üst çubuktaki 📱 iPad düğmesi + açılır panel (QR, adres, IP seçimi, "Yeni anahtar", bağlantı durumu). QR, `qrcode` paketiyle tarayıcıda SVG olarak üretilir.
- Bilgisayar ekranındaki sahne düğmeleri çalan sahneyi vurgular, bekleyen değişiklik yazısı etiketi gösterir (§5).

## 8. Dosyalar

| Dosya | Görev |
|---|---|
| `src/remote/protocol.ts` | Mesaj tipleri, zod şemaları, `RemoteAction → AppAction` çevirisi, `RemoteState` üretimi |
| `server/remote.ts` | Vite eklentisi: kapı ara katmanı, `/api/remote/info`, `/ws/remote` aracısı |
| `src/apps/dj/useRemoteHost.ts`, `components/RemotePanel.tsx` | Bilgisayar tarafı |
| `remote.html`, `public/remote.webmanifest`, simge | iPad giriş sayfası |
| `src/apps/remote/` | `main.tsx`, `RemoteApp.tsx`, `useRemoteLink.ts`, `gestures.ts`, `remote.css`, `components/` (InfoStrip, MainScreen, BpmPad, GenreSheet, SoundsSheet, MixerSheet) |
| `src/core/song.ts`, `reducer.ts`, `performer.ts` | §5'teki iki ekleme |
| `vite.config.ts` | `server.host: true`, eklenti, çok sayfalı build (`index.html` + `remote.html`) |

Yeni bağımlılıklar: `ws` (sunucu), `qrcode` (tarayıcı).

## 9. Test

**Otomatik (vitest):**
- Protokol: geçerli/geçersiz mesajlar, beyaz liste dışı komutların reddi, `RemoteAction → AppAction` çevirisi, `RemoteState` üretimi.
- Aracı: loopback / dış adres ayrımı; kapalıyken 403; yanlış ya da eksik anahtarla 403; doğru anahtarla çerez; `/api/assistant`'ın dışarıya her zaman kapalı olması; `disable` ile bağlantıların kapanması; host değişimi; yeni iPad'e son durumun yollanması.
- Şarkı durumu: `scene` alanı (`applyScene`, `setGenre`), bekleyen eylem listesi.
- Dokunma (jsdom): parmak kalkınca tetikleme ve kayınca iptal, göreli fader, sürükleme sırasında gelen durumun yok sayılması, büyük temasın yok sayılması, tür seçicide seç → Uygula ve Uygula'nın pasif olduğu durumlar, BPM tuş takımının sınırları.

**Elle (iPad ile kontrol listesi):**
1. 📱 iPad'i aç → QR'ı iPad kamerasıyla okut → kumanda açılıyor.
2. Ana ekrana ekle → simgeden tam ekran açılıyor.
3. Her ekrandaki her kontrol bilgisayarda doğru değişikliği yapıyor, bilgi şeridi güncelleniyor.
4. MiniLab ile sahne veya ses değişince iPad anında güncelleniyor.
5. Özelliği kapat → iPad "bağlantı koptu" gösteriyor, telefondan aynı adres 403 veriyor. Tekrar aç → iPad kendiliğinden bağlanıyor.
6. "Yeni anahtar" → eski simge artık bağlanamıyor.
7. iPad Wi-Fi'ını kapat/aç → yeniden bağlanıyor, müzik hiç kesilmiyor.
8. Avuç içini ekrana koyunca bir şey tetiklenmiyor, fader'a dokununca değer zıplamıyor.
9. Gecikme hissi: sahne ve ses değişimleri ölçü başında, fader hareketi akıcı.
