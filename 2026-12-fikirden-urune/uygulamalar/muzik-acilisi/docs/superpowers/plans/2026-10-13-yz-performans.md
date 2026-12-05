# YZ Performansı ("YZ sahnede") Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** DJ aracının üst çubuğundaki "🤖 YZ" düğmesiyle, ~2 dakikalık önceden yazılmış bir Strudel performansını (Daft Punk havası → Hicaz → kapanış) baştan sona çalmak ve bu sırada strudel.cc gibi tam ekran bir görünüm (piyano rulosu, kod, osiloskop) göstermek.

**Architecture:** Performans, adımlardan oluşan bir veri dosyasıdır (her adım: bölüm, süre (döngü), tam kod). Saf bir zaman çizelgesi modülü hangi döngüde hangi adımın çaldığını hesaplar. Bir oynatıcı, DJ'in paylaşılan `Engine`'ini doğrudan kullanır: DJ durdurulur (performer `playing=false` olunca kendi kodunu göndermez), adımlar ölçü başlarında `engine.apply(kod, 'nextCycle')` ile sırayla uygulanır. DJ denetleyicisi, performans sürerken Play/Stop'u "performansı durdur"a çevirir, pad ve lead vuruşlarını yok sayar. Kısma için `Backend`/`Engine`'e `fadeTo`, osiloskop için `analyser` eklenir.

**Tech Stack:** React 18, TypeScript strict, Vite 8, vitest (node; DOM gerekirse dosya başında `// @vitest-environment jsdom`), `@strudel/web` 1.3.0 (tipleri `any`), `@strudel/draw` (pianoroll; `getDrawContext` `<canvas id="test-canvas">`'ı `body`'nin başına `position:fixed` ile ekler).

**Spec:** `docs/superpowers/specs/2026-10-13-yz-performans-design.md`

## Global Constraints

- MiniLab ve iPad eşleşmeleri, mevcut düğmelerin yeri ve davranışı, kısayollar değişmez. Yeni düğme yalnızca fareyle basılır, kısayolu yoktur.
- Sunum uygulaması (`src/apps/sunum`) değişmez ve import edilmez. DJ tarafı da sunumdan import etmez (`src/apps/sunum/bagimsizlik.test.ts`).
- İnternetsiz çalışır: Yalnızca yerel davul setleri (`RolandTR909`, `RolandTR808`, `RolandTR707`, `LinnDrum`, `AkaiMPC60`, `OberheimDMX`, `EmuDrumulator`) ve Strudel synth'leri kullanılır. Harici yazı tipi ya da CDN yoktur.
- Arayüz metinleri ve kod yorumları Türkçedir.
- Süreler: Başlarken DJ çalıyorsa **2 sn** kısma. Durdururken (Esc / "durdur" / DJ Play-Stop) **3 sn** kısma. Toplam parça **110–130 sn**, 3 bölüm (1 Daft Punk havası, 2 Oryantal/Hicaz, 3 Kapanış), tek tempo **105–110 BPM** (`setcpm(BPM/4)`).
- Üst şerit metni: `● YZ ÇALIYOR · Bölüm {n}/3: {bölüm adı} · {mm:ss} kaldı · ■ durdur`. Bölüm adları: `Giriş`, `Oryantal`, `Kapanış`.
- Bitince: ses kesilir, katman karanlık bir son karede "kapat" düğmesiyle bekler. "kapat" ya da Esc katmanı kapatır. DJ durmuş halde kalır.
- Projeksiyonda (1280×720–1920×1080) taşma olmaz. Ham hata metni ya da URL gösterilmez.
- `fadeTo` sonrası ana kazanç her yolda (bitiş, durdurma, hata) **1'e geri döner**. Aksi halde DJ sessiz kalır.

## Review Focus

- Performans durduktan ya da bittikten sonra kullanıcı DJ'de PLAY'e basar → DJ normal seviyede çalmalı, kazanç 0'da kalmamalı (Task 3 testi `her bitiş yolunda kazanç 1'e döner`).
- Performans sürerken MiniLab play/stop pad'i ya da boşluk tuşu → DJ başlamamalı, performans kısılarak durmalı (Task 4 testi `yzEngeli transport → durdur`).
- Performans sürerken davul pad'i ya da lead tuşu → ses çıkmamalı (Task 4 testi `yzEngeli drumHit/lead → yoksay`). Şarkı ayarları (sahne, tür) ise sessizce DJ durumuna işlenir.
- "🤖 YZ" bir kez basıldıktan sonra kısma sürerken tekrar basılır ya da Esc'e iki kez basılır → ikinci basış bir şey yapmamalı, parça iki kez başlamamalı (Task 3 testi `kısma sürerken baslat/durdur yok sayılır`).
- Ses henüz hiç başlatılmamışken (DJ'de PLAY'e basılmadan) "🤖 YZ" → tıklama sesi başlatmalı, parça baştan çalmalı. `engine.init` reddederse sakin bir hata gösterilmeli, durum `bos`'a dönmeli (Task 3 testi `init reddederse hata ve bos`).

---

### Task 1: Motor: kısma ve osiloskop çıkışı

**Files:**
- Modify: `src/core/engine.ts` (`Backend` ve `Engine` arayüzleri, `createEngine` geçişi)
- Modify: `src/core/strudelBackend.ts` (uygulama)
- Modify: `src/core/engine.test.ts`, `src/core/performer.test.ts` (sahte backend'lere yeni alanlar)

**Interfaces:**
- Produces: `Backend.fadeTo(level: number, seconds: number): void` ve `Backend.analyser(): AnalyserNode | null`. `Engine.fadeTo(level, seconds)` ve `Engine.analyser()` bunları aynen backend'e geçirir.
  - `fadeTo`: Strudel karışımının kazancını (`getSuperdoughAudioController().output.destinationGain.gain`) şimdiki değerinden `level`'a (0..1, sınırlanır) `seconds` saniyede doğrusal kaydırır. `seconds <= 0` → hemen ayarlar. Başlamadıysa bir şey yapmaz.
  - `analyser`: limiter çıkışına bağlı `AnalyserNode` (`fftSize 2048`), başlamadan önce `null`.

- [ ] **Step 1: Failing test** (`engine.test.ts`): `fadeTo ve analyser backend'e geçer` → `engine.fadeTo(0, 2)` sonrası `backend.fadeTo` `(0, 2)` ile çağrılır. `engine.analyser()` backend'in döndürdüğünü döndürür.
- [ ] **Step 2:** `npx vitest run src/core/engine.test.ts` → FAIL
- [ ] **Step 3:** Arayüzleri ve `createEngine` geçişini uygula. `strudelBackend.ts`'de `fadeTo`'yu (`cancelScheduledValues` → `setValueAtTime(şimdiki)` → `linearRampToValueAtTime`) ve init'te limiter çıkışına analyser'ı ekle. Diğer sahte backend'leri (`performer.test.ts` vb.) yeni alanlarla tamamla.
- [ ] **Step 4:** `npm test` → hepsi PASS (mevcut DJ testleri değişmeden), `npx tsc --noEmit` temiz.
- [ ] **Step 5: Commit** `feat(core): engine fadeTo and an analyser on the master output`

### Task 2: Parça ve zaman çizelgesi

**Files:**
- Create: `src/apps/dj/yz/parca.ts`, `src/apps/dj/yz/zaman.ts`
- Test: `src/apps/dj/yz/parca.test.ts`, `src/apps/dj/yz/zaman.test.ts`

**Interfaces:**
- Produces (`parca.ts`):
  ```ts
  export type BolumNo = 1 | 2 | 3;
  export const BOLUM_ADLARI: Record<BolumNo, string>; // { 1: 'Giriş', 2: 'Oryantal', 3: 'Kapanış' }
  export interface YzAdim { bolum: BolumNo; dongu: number; kod: string } // dongu: bu adımın süresi (tam sayı döngü)
  export interface YzParca { bpm: number; adimlar: YzAdim[] }
  export const YZ_PARCA: YzParca;
  ```
  Her adımın `kod`'u **tam** Strudel kodudur (birikimli, `setcpm(bpm/4)` ile başlar), tek başına değerlendirilebilir. Melodik katmanlar strudel.cc gibi görünür `.pianoroll()` çağrısı taşır (ya da kurucu 1.3.0'da çalıştığını doğruladığı eşdeğer bir yol seçer; piyano rulosunun Strudel'in kendisinden gelmesi şarttır).
- Produces (`zaman.ts`):
  - `donguSn(p: YzParca): number` → `240 / p.bpm` (bir döngü = 4 vuruş)
  - `toplamDongu(p): number`, `toplamSn(p): number`
  - `adimBaslangici(p, i: number): number` (döngü)
  - `konum(p, gecenDongu: number): { adim: number; bolum: BolumNo; bolumAdi: string; kalanSn: number; bitti: boolean }`: `gecenDongu < 0` → adım 0. `>= toplamDongu` → `bitti: true`, `kalanSn: 0`, son adım. `kalanSn` yukarı yuvarlanmış tam saniye.
  - `sureMetni(sn: number): string` → `mm:ss` (ör. `72 → "01:12"`).

Müzik (spec §3, Claude besteler): 3 bölüm (~45 / ~45 / ~30 sn), tek tempo 105–110 BPM, Giriş'te katmanlar teker teker gelir (arpej ya da ostinato, yavaş açılan filtre, yumuşak bas, sonra hafif davul). Oryantal'de aynı tonikte `phrygian:dominant` (Hicaz) dizisinde bir melodi ve düm-tek ritmi (rim/perc ile darbuka hissi) vardır. Kapanış'ta katmanlar çekilir, filtre kapanır, room uzar ve son adım sessizliğe gider. Veridis Quo'nun melodisi ya da akor dizisi **birebir kopyalanmaz**. Satır başına ≤ 48 karakter, adım başına ≤ 14 satır (kod kutusunda okunsun).

- [ ] **Step 1: Failing tests**
  - `zaman.test.ts` (küçük, el yapımı bir parçayla): `donguSn(bpm 120) === 2`, `adimBaslangici`, `konum` sınırları (`-1` → adım 0; bir adımın tam başlangıcı → o adım; `toplamDongu` → `bitti`), `kalanSn` yuvarlaması, `sureMetni(72) === '01:12'`, `sureMetni(5) === '00:05'`.
  - `parca.test.ts` (`YZ_PARCA`): `bpm` 105–110; `toplamSn` 110–130; bölüm sırası azalmaz ve 1, 2, 3'ün hepsi var; her `dongu` pozitif tam sayı; her `kod` `setcpm(` ile başlar; ardışık adımların kodu farklı; satır ≤ 48 karakter, adım ≤ 14 satır; kodda yalnızca izinli `bank(...)` adları (Global Constraints'teki 7 set) var; Oryantal adımlarından en az biri `phrygian:dominant` içerir; son adımda `$:` ile çalan davul satırı yoktur.
- [ ] **Step 2:** FAIL → **Step 3:** uygula (önce `zaman.ts`, sonra besteyi yaz) → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat(yz): AI performance piece and its timeline`

### Task 3: Oynatıcı

**Files:**
- Create: `src/apps/dj/yz/oynatici.ts`, `src/apps/dj/yz/oynatici.test.ts`

**Interfaces:**
- Consumes: `Engine` (`init`, `apply`, `stop`, `nowCycle`, `cps`, `fadeTo`, `onError` — Task 1), `YzParca`, `konum`, `adimBaslangici`, `toplamDongu`, `BOLUM_ADLARI` (Task 2).
- Produces:
  ```ts
  export type YzDurumAdi = 'bos' | 'basliyor' | 'caliyor' | 'kisiliyor' | 'bitti';
  export interface YzDurum { durum: YzDurumAdi; adim: number; bolum: BolumNo; bolumAdi: string; kalanSn: number; kod: string; hata: string | null }
  export interface YzOynatici {
    getSnapshot(): YzDurum; subscribe(cb: () => void): () => void;
    baslat(): Promise<void>; // 'bos' | 'bitti' iken; diğer durumlarda yok sayılır
    durdur(): void;          // 'basliyor' | 'caliyor' iken 3 sn kısar → 'bitti'; diğerlerinde yok sayılır
    kapat(): void;           // 'bitti' → 'bos'
  }
  export const YZ_BASLA_KISMA_SN = 2; export const YZ_DUR_KISMA_SN = 3;
  export function createYzOynatici(d: {
    engine: Pick<Engine, 'init' | 'apply' | 'stop' | 'nowCycle' | 'cps' | 'fadeTo'>;
    djCaliyor(): boolean; djDurdur(): void; parca?: YzParca;
    timers?: { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout; setInterval: typeof setInterval; clearInterval: typeof clearInterval };
  }): YzOynatici;
  ```
- Davranış:
  - `baslat`: durum `basliyor`. DJ çalıyorsa `fadeTo(0, 2)`, 2 sn bekler, `djDurdur()`. Ardından `engine.init()`, `fadeTo(1, 0)`, adım 0'ı `apply(kod, 'nextCycle')` ile uygular. Parçanın döngü 0'ı = uygulamanın düştüğü ölçü başı (`Math.floor(nowCycle()) + 1`). Durum `caliyor`.
  - Bir zamanlayıcı (≤ 100 ms aralık) `gecen = nowCycle() - c0` hesaplar ve snapshot'ı günceller (`adim`, `bolum`, `bolumAdi`, `kalanSn`, `kod` = o an duyulan adımın kodu). Bir sonraki adımın başlangıcına 1 döngüden az kaldığında onu `apply(kod, 'nextCycle')` ile **bir kez** uygular. Böylece adım tam ölçü başında devreye girer.
  - `gecen >= toplamDongu` → `engine.stop()`, `fadeTo(1, 0)`, durum `bitti`.
  - `durdur`: durum `kisiliyor`, `fadeTo(0, 3)`, 3 sn sonra `engine.stop()`, `fadeTo(1, 0)`, durum `bitti`.
  - `init` ya da `apply` reddederse: `engine.stop()`, `fadeTo(1, 0)`, durum `bos`, `hata: 'Ses başlatılamadı'` (ham hata metni yok). Sonraki `baslat` hatayı temizler.

- [ ] **Step 1: Failing tests** (sahte engine + `vi.useFakeTimers`, sahte `nowCycle` ilerletilir):
  - `DJ durmuşken baslat adım 0'ı nextCycle ile uygular ve caliyor olur`
  - `DJ çalıyorsa önce 2 sn kısar, sonra djDurdur, sonra başlar` (sıra: `fadeTo(0,2)` → 2000 ms → `djDurdur` → `fadeTo(1,0)` → `apply`)
  - `adımlar sırayla ve birer kez uygulanır` (döngü ilerledikçe `apply` çağrıları adım sırasıyla, her biri bir kez)
  - `snapshot bölüm, bölüm adı ve kalan süreyi gösterir`
  - `doğal bitişte stop ve bitti`
  - `durdur 3 sn kısar, sonra stop ve bitti`
  - `her bitiş yolunda kazanç 1'e döner` (doğal bitiş, durdur, init hatası: son `fadeTo` çağrısı `(1, 0)`)
  - `kısma sürerken baslat/durdur yok sayılır` (`basliyor` sırasında ikinci `baslat` ve `kisiliyor` sırasında ikinci `durdur` yeni çağrı üretmez)
  - `bitti'den baslat en baştan başlar` (adım 0 yeniden uygulanır)
  - `init reddederse hata ve bos` (`hata === 'Ses başlatılamadı'`)
  - `kapat bitti'den bos'a`
- [ ] **Step 2:** FAIL → **Step 3:** uygula → **Step 4:** PASS
- [ ] **Step 5: Commit** `feat(yz): performance player with fades and step timing`

### Task 4: DJ denetleyicisine bağlama ve düğme

**Files:**
- Create: `src/apps/dj/yz/engel.ts`, `src/apps/dj/yz/engel.test.ts`
- Modify: `src/apps/dj/useDjController.ts` (paylaşılan engine, `yz` alanı, dispatch engeli)
- Modify: `src/apps/dj/components/TopBar.tsx` (düğme), `src/apps/dj/dj.css`

**Interfaces:**
- Consumes: `createYzOynatici`, `YzOynatici`, `YzDurum` (Task 3).
- Produces:
  - `yzEngeli(durum: YzDurumAdi, a: AppAction): 'gecir' | 'durdur' | 'yoksay'` (`engel.ts`): `durum` `basliyor | caliyor | kisiliyor` iken `transport` → `'durdur'`, `drumHit | lead` → `'yoksay'`, diğer her şey → `'gecir'` (`leadOff` geçer, takılı nota kalmasın). `bos | bitti` iken her şey `'gecir'`.
  - `DjController.yz: { durum: YzDurum; baslat(): void; durdur(): void; kapat(): void }`.
  - `useDjController.ts`: Paylaşılan `engine` ayrı tutulur (`getShared()` → `{ engine, performer, yz }`, StrictMode'da tek örnek). `yz`, `djCaliyor = () => performer.getSnapshot().playing` ve `djDurdur = () => performer.stop()` ile kurulur. `dispatch` başında `yzEngeli`: `'durdur'` → `yz.durdur()`, `'yoksay'` → return.
  - `TopBar`: Mevcut düğmelerin sonunda küçük bir `🤖 YZ` düğmesi (`title="Yapay zekânın hazırladığı performansı çal"`). `bos | bitti` iken `yz.baslat()`, çalarken `yz.durdur()`. Çalarken "vurgulu" sınıf alır.

- [ ] **Step 1: Failing test** `engel.test.ts`: yukarıdaki tablo, her durum × (`transport`, `drumHit`, `lead`, `leadOff`, `song`) için.
- [ ] **Step 2:** FAIL → **Step 3:** uygula → **Step 4:** `npm test`, `npx tsc --noEmit` PASS
- [ ] **Step 5: Commit** `feat(dj): "🤖 YZ" button wires the AI performance; transport stops it, pads and keys are ignored while it plays`

### Task 5: Tam ekran "YZ sahnede" görünümü

**Files:**
- Create: `src/apps/dj/yz/YzSahne.tsx`, `src/apps/dj/yz/yzSahne.css`, `src/apps/dj/yz/fark.ts`, `src/apps/dj/yz/fark.test.ts`
- Modify: `src/apps/dj/App.tsx` (katmanı göster, Esc)

**Interfaces:**
- Consumes: `DjController.yz` (Task 4), `sureMetni`, `BOLUM_ADLARI` (Task 2), `Engine.analyser()` (Task 1). Erişim `useDjController` üzerinden: `yz` alanına `analyser(): AnalyserNode | null` eklenir.
- Produces: `degisenSatirlar(onceki: string | null, simdiki: string): number[]` (`fark.ts`, sunumdakinin bağımsız eşi: `simdiki`'nin öncekinde birebir bulunmayan satır indeksleri, `null` → `[]`).
- Görünüm (spec §5, taslak A):
  - Durum `bos` değilken `App`'in üstünde tam ekran katman (sayfa içi, Fullscreen API değil) açılır, zemin `#07080c`.
  - **Arka plan:** Strudel'in piyano rulosu tüm ekranı kaplar. `test-canvas` katmanın zemininin üstünde, kod kutusunun altında görünmelidir (z-index'i katman açılınca ayarlanır). Katman kapanınca tuval temizlenir ya da gizlenir, DJ ekranı bozulmaz.
  - **Sol üstte kod kutusu:** yarı saydam, `Consolas, 'Cascadia Mono', monospace`, `clamp(16px, 1.6vw, 30px)`, basit renklendirme (tırnak `#c3e88d`, `ad(` `#82aaff`, `$:`/`setcpm` `#c792ea`). `degisenSatirlar` ile değişen satırlar 2 sn yeşil zeminle vurgulanır.
  - **Alt şerit:** `analyser()`'dan `requestAnimationFrame` ile çizilen ince bir osiloskop (`getFloatTimeDomainData`), `#9cff5c`. Analyser `null` iken düz çizgi çizilir.
  - **Üst şerit:** Global Constraints'teki metin. `■ durdur` bir düğmedir.
  - **`bitti`:** Görseller durur, zemin karanlık kalır, ortada küçük ve soluk bir "kapat" düğmesi.
  - Esc: `basliyor | caliyor` → `yz.durdur()`. `bitti` → `yz.kapat()`. `kisiliyor` → bir şey yapmaz. Katman açıkken Esc DJ'in başka bir işine gitmez.
  - `hata` varsa üst şeritte kısa bir Türkçe satır gösterilir.

- [ ] **Step 1: Failing test** `fark.test.ts`: yeni satır → indeksi; değişen satır → indeksi; aynı → `[]`; `null` → `[]`.
- [ ] **Step 2:** FAIL → **Step 3:** uygula → **Step 4:** `npm test`, `npx tsc --noEmit`, `npx vite build` PASS
- [ ] **Step 5: Commit** `feat(yz): full-screen strudel.cc-style view with pianoroll, code and scope`

### Task 6: Tarayıcıda doğrulama ve kullanıcı onayı

**Files:** Kod değişikliği yalnızca bulunan sorunlar için yapılır.

- [ ] **Step 1 (kontrolcü):** DJ'de "🤖 YZ" → katman açılır, ses gelir, piyano rulosu ve osiloskop hareket eder, bölüm etiketi 1→2→3 değişir, kalan süre azalır. Konsolda Strudel değerlendirme hatası yoktur. Her adım hatasız uygulanır. Ağ isteklerinde `localhost` dışında host yoktur. 1280×720 ve 1920×1080'de taşma yoktur.
- [ ] **Step 2 (kontrolcü):** DJ çalarken "🤖 YZ" → DJ kısılır, sonra parça başlar. Esc → kısılır, `bitti`, "kapat". Kapattıktan sonra DJ'de PLAY → normal seviyede çalar. Parça sürerken boşluk tuşu → parça durur, DJ başlamaz.
- [ ] **Step 3 (kullanıcı):** Parçayı baştan sona dinler. Hoşuna gitmeyen yer `parca.ts`'de birlikte düzeltilir.
- [ ] **Step 4: Commit** (değişiklik varsa) `fix(yz): rehearsal fixes`
