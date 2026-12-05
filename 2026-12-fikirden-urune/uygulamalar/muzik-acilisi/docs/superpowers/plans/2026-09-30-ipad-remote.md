# iPad Kumandası Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fareyle yapılan canlı işleri (tür, sesler, lead sesi, ton, geçiş zamanı, BPM, sahneler, kanal ayarları) yerel ağdaki iPad'den yapılabilir kılmak. Özellik açılıp kapanabilir.

**Architecture:** Vite eklentisi (`server/remote.ts`) bir kapı ara katmanı ve `/ws/remote` WebSocket aracısı sağlar. Bilgisayardaki DJ sayfası host olarak bağlanır, durumu yayınlar, iPad'den gelen beyaz liste komutlarını `dj.dispatch`'e çevirir. iPad ayrı bir giriş sayfasıdır (`remote.html`).

**Tech Stack:** React 18, TypeScript, Vite 8, vitest, zod 4, `ws`, `qrcode`.

**Spec:** `docs/superpowers/specs/2026-09-30-ipad-remote-design.md`

## Global Constraints

- Özellik varsayılan **kapalı**. Tercih `localStorage` `musicai.remote.enabled`, anahtar `musicai.remote.key` (32 bayt, hex).
- Dışarıdan gelen istek yalnızca özellik açıkken ve geçerli anahtarla geçer (`?key=` veya `musicai_remote` çerezi, `HttpOnly; SameSite=Strict; Path=/`). Aksi halde 403.
- `/api/assistant` ve `/api/remote/info` her zaman yalnızca loopback.
- `RemoteAction` beyaz listesi: `applyScene`, `setGenre`, `setSound`, `setTranspose` (quantized); `setParam`, `setBpm` 60–200 (now); `setQuantize` (`now`|`nextCycle`|`cycles4`); `setLeadPreset`.
- Durum yayını en fazla saniyede 20, fader gönderimi en fazla saniyede 30.
- Avuç içi eşiği: `PointerEvent.width` veya `height` > 40 px.
- Arayüz metinleri Türkçe.

## Review Focus

- iPad özellik kapalıyken tekrar bağlanmaya çalışır → reddedilmeli, müzik etkilenmemeli (Task 3 testi: kapalıyken yükseltme reddi).
- DJ sayfası yenilenir ya da ikinci sekmede açılır → yeni host eskisinin yerini almalı, iPad'ler kopmamalı (Task 3 testi: host değişimi).
- iPad var olmayan kanal/ses/sahne kimliği gönderir (tür az önce değişti) → yok sayılmalı (Task 2 testi: `toAppAction` kimlik kontrolü).
- Fader sürüklenirken bilgisayardan durum gelir → değer zıplamamalı (Task 5 testi: sürüklemede dış değer yok sayılır).
- Tür değişimi beklerken iPad'de bekleyen etiket ve seçilen sesler doğru görünmeli (Task 2 testi: `pendingOf` tür + ses).

---

### Task 1: Şarkı durumu — çalan sahne ve duyulan durum

**Files:** Modify `src/core/song.ts`, `src/core/reducer.ts`, `src/core/performer.ts`, `src/apps/dj/components/SceneBar.tsx`, `src/apps/dj/dj.css`; Test `src/core/reducer.test.ts`, `src/core/performer.test.ts`

**Interfaces — Produces:** `SongState.scene?: string`; `PerformerSnapshot.live: SongState | null` (bir quantized değişiklik beklerken duyulan durum, yoksa `null`).

- [ ] Test: `applyScene` sonrası `state.scene === 'breakdown'`; bilinmeyen sahnede durum aynı nesne; `setGenre` sonrası `scene === undefined`.
- [ ] Test: çalarken quantized `applyScene` sonrası `snapshot.live.scene !== 'breakdown'` ve `snapshot.song.scene === 'breakdown'`; ölçü başı (flush) sonrası `snapshot.live === null`.
- [ ] Uygula: reducer `applyScene` → `{ ...mapped, scene: scene.id }`; performer `notify()` anlık görüntüye `live: engine.pending ? live : null` ekler.
- [ ] SceneBar: `dj.state.scene` ile eşleşen düğmeye `current` sınıfı (yeşil).
- [ ] Testler geçer, commit.

### Task 2: Protokol

**Files:** Create `src/remote/protocol.ts`, Test `src/remote/protocol.test.ts`

**Interfaces — Produces:**
- `RemoteActionSchema`, `type RemoteAction`; `HostMessageSchema` (`host`|`enable{key}`|`disable`|`state{state}`); `RemoteMessageSchema` (`action{action}`); tipler `ServerToHost` (`remotes{count}`|`action{action}`), `ServerToRemote` (`state{state}`|`host{connected}`).
- `type QuantizeId = 'now' | 'nextCycle' | 'cycles4'`; `quantizeId(w: When): QuantizeId | null`; `whenOf(q: QuantizeId): When`.
- `type RemoteCommand = { kind: 'dispatch'; action: AppAction } | { kind: 'quantize'; value: When } | { kind: 'leadPreset'; id: string }`.
- `toCommand(a: RemoteAction, song: SongState, leadPresetIds: string[]): RemoteCommand | null` — o anki şarkıda olmayan kimlikleri reddeder.
- `interface RemotePending { kind: 'scene'|'genre'|'sound'|'transpose'; id?: string; channelId?: string; label: string }`; `pendingOf(song: SongState, live: SongState | null): RemotePending[]`.
- `interface RemoteState` (spec §3.1 alanları); `buildRemoteState(i: { song, live, playing, tempo, quantize, leadPresetId }): RemoteState`.

- [ ] Testler: geçerli/geçersiz şema (`setBpm` 250 reddi, bilinmeyen `type` reddi, `setParam` value 1.5 reddi); `toCommand` scene/genre/sound/transpose → quantized, param/bpm → now, bilinmeyen kanal/ses/sahne/tür/preset → `null`; `pendingOf(live=null)` → `[]`; tür farkı → `[{kind:'genre', id, label:'Techno\'ya geçiyor'}]` benzeri; ses farkı → `{kind:'sound', channelId, id}`; sahne farkı → `{kind:'scene', id}`; `quantizeId({cycles:4}) === 'cycles4'`.
- [ ] Uygula, testler geçer, commit.

### Task 3: Sunucu — kapı ve aracı

**Files:** Create `server/remote.ts`, Test `server/remote.test.ts`; Modify `vite.config.ts`, `package.json` (`ws`, `@types/ws`)

**Interfaces — Produces:**
- `isLoopback(addr: string | undefined): boolean` (`127.*`, `::1`, `::ffff:127.*`).
- `interface Peer { send(data: string): void; close(): void }`.
- `createHub(): { enabled(): boolean; key(): string | null; checkKey(k: string | undefined): boolean; hostConnected(p: Peer): void; hostMessage(p: Peer, raw: string): void; hostClosed(p: Peer): void; remoteConnected(p: Peer): void; remoteMessage(p: Peer, raw: string): void; remoteClosed(p: Peer): void }`.
- `gate(req: { remoteAddress?: string; url: string; cookie?: string }, hub): { ok: true; setCookie?: string } | { ok: false }`.
- `remotePlugin(): Plugin` — `configureServer`: ilk ara katman kapı; `/api/remote/info` → `{ port, addresses: string[] }` (özel IPv4); `httpServer.on('upgrade')` `/ws/remote` için: loopback ise host, değilse `gate` geçerse remote, aksi halde 403 ile soket kapatılır.

- [ ] Testler: `isLoopback`; kapalıyken dış istek reddi; yanlış anahtar reddi; `?key=` doğruyken `setCookie` döner, sonra çerezle geçer; `/api/assistant` ve `/api/remote/info` dışarıdan açıkken de reddedilir; loopback her zaman geçer; host `enable` → remote bağlanınca son `state` alır; remote `action` host'a iletilir, geçersiz olan iletilmez; host'a `remotes{count}`; `disable` → remote'lar `close`; yeni host eskisinin yerini alır, remote'lara `host{connected:true}`; host kapanınca `host{connected:false}`; anahtar karşılaştırması `timingSafeEqual`.
- [ ] `vite.config.ts`: `server: { host: true }`, eklentiler `[react(), remotePlugin(), assistantPlugin(...)]`, `build.rollupOptions.input: { main: 'index.html', remote: 'remote.html' }`.
- [ ] Testler geçer, commit.

### Task 4: Bilgisayar tarafı — host ve panel

**Files:** Create `src/apps/dj/useRemoteHost.ts`, `src/apps/dj/components/RemotePanel.tsx`; Modify `App.tsx`, `TopBar.tsx` (slot), `useDjController.ts` (`live` ve `leadPreset.id` dışa verilir), `dj.css`, `package.json` (`qrcode`, `@types/qrcode`)

**Interfaces — Consumes:** `buildRemoteState`, `toCommand`, `HostMessage` (Task 2). **Produces:** `useRemoteHost(dj): { enabled: boolean; setEnabled(b: boolean): void; remotes: number; connected: boolean; key: string; regenerateKey(): void }`; `DjController.live: SongState | null`.

- [ ] `useRemoteHost`: açıkken `ws://${location.host}/ws/remote`'a bağlanır, `host` + `enable{key}` gönderir; kopunca 2 sn sonra tekrar dener; kapatılınca `disable` gönderip kapatır; durumu 50 ms throttle ile yollar; gelen `action` → `toCommand` → `dj.dispatch` / `dj.setQuantize` / `dj.setLeadPreset`.
- [ ] `RemotePanel`: 📱 iPad düğmesi (açık/kapalı, bağlı iPad noktası); açıkken popover: `/api/remote/info` adresleri (birden fazlaysa seçim), `http://<ip>:<port>/remote.html?key=<key>` QR (SVG) + adres metni, "Yeni anahtar", Otomatik Kilit notu.
- [ ] SceneBar bekleme yazısı `pendingOf` etiketini gösterir.
- [ ] `npm run build` geçer (tip kontrolü), commit.

### Task 5: iPad uygulaması

**Files:** Create `remote.html`, `public/remote.webmanifest`, `public/remote-icon.svg`, `src/apps/remote/{main.tsx, RemoteApp.tsx, useRemoteLink.ts, gestures.ts, remote.css}`, `src/apps/remote/components/{InfoStrip, MainScreen, BpmPad, GenreSheet, SoundsSheet, MixerSheet, Tap}.tsx`; Test `src/apps/remote/gestures.test.ts`, `src/apps/remote/bpm.test.ts`

**Interfaces — Consumes:** `RemoteState`, `RemoteAction`, `ServerToRemote`, `GENRES`, `FAMILIES`, `LEAD_PRESETS`, `tonicName`.
**Produces (gestures.ts, saf fonksiyonlar):**
- `isPalm(e: { width: number; height: number }): boolean` (eşik 40).
- `createTapTracker(): { down(pointerId: number): void; leave(pointerId: number): void; cancel(pointerId: number): void; up(pointerId: number): boolean }` — `up` yalnızca aynı pointer basıp ayrılmadan kaldırıldıysa `true`.
- `dragValue(start: number, startY: number, y: number, trackHeight: number): number` — `clamp01(start + (startY - y) / trackHeight)`.
- `createFaderState(): { begin(value: number, y: number, h: number): void; move(y: number): number | null; end(): void; dragging(): boolean; shown(external: number): number }` — sürüklerken `shown` yerel değeri döner.
- bpm: `pressBpmKey(draft: string, key: string): string` (en fazla 3 hane, `⌫`), `bpmValid(draft: string): boolean` (60–200 tam sayı).

- [ ] Testler: `isPalm` 41 → true, 20 → false; tap: down+up → true, down+leave+up → false, cancel → false, farklı pointer up → false; `dragValue(0.5, 100, 50, 200) === 0.75`, sınırlar 0/1; fader: sürüklerken `shown(0.1)` yerel değeri, `end` sonrası dış değeri döner, dokunup hareket etmeden bırakınca değer değişmez (`move` çağrılmadıysa gönderim yok); bpm: `"12"+"8"="128"`, 4. hane eklenmez, `⌫`, `bpmValid("59")===false`, `("200")===true`.
- [ ] `useRemoteLink()`: `ws://${location.host}/ws/remote` bağlantısı (tarayıcı çerezi taşır; `?key=` ilk istekte çerezi kurar), 0.5→5 sn artan yeniden deneme; `{ state, status: 'connecting'|'open'|'closed', hostConnected, send(a: RemoteAction) }`.
- [ ] Ekranlar spec §6'ya göre: InfoStrip, MainScreen (sahneler / geçiş / BPM ✎ / ton ± / üç seçici düğmesi), GenreSheet (seç → "Uygula (<geçiş>)"; seçim yok ya da çalan türse pasif), SoundsSheet (tek dokunuş; çalan yeşil, bekleyen kesikli sarı; lead satırı), MixerSheet (dikey göreli fader, 30/sn gönderim, susturulmuş soluk), bağlantı katmanı, ipucu kartları (Ana Ekrana Ekle — `navigator.standalone` değilse; Otomatik Kilit), `localStorage` `musicai.remote.hints`.
- [ ] `Tap` bileşeni: `createTapTracker` + `isPalm` ile tüm düğmeler; `pointer-events` + `touch-action: manipulation`.
- [ ] `remote.html` meta: viewport `user-scalable=no, viewport-fit=cover`, `apple-mobile-web-app-capable`, `black-translucent`, manifest (`display: standalone`, `start_url` yok).
- [ ] Testler ve build geçer, commit.

### Task 6: Belgeler, doğrulama, push

**Files:** Modify `docs/backlog.md`; Create `docs/ipad-test-listesi.md`

- [ ] iPad elle test listesi (spec §9) ve kurulum adımları (Güvenlik Duvarı, QR, Ana Ekrana Ekle, Otomatik Kilit, Rehberli Erişim).
- [ ] `npm test` ve `npm run build` tamamen geçer; dev sunucusu tarayıcıda açılır, iPad sayfası ikinci sekmede bağlanır, komut uçtan uca çalışır.
- [ ] Commit, `git push origin main`.
