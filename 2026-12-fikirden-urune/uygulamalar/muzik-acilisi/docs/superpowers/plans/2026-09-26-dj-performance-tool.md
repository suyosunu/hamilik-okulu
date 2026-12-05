# DJ Performance Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tek bir trance parçasını butonlar, klavye ve Arturia MiniLab 3 ile canlı yöneten, Strudel tabanlı bir tarayıcı uygulaması.

**Architecture:** UI yalnızca `SongState`'i değiştirir; `codegen` durumdan eksiksiz bir Strudel programı üretir; `engine` bunu `@strudel/web` ile (hemen ya da sonraki döngüde) uygular. `core/` ve `midi/` React'ten bağımsızdır ve sonraki iki prototipte yeniden kullanılacaktır.

**Tech Stack:** Vite 6, React 18, TypeScript 5, `@strudel/web` 1.3.0, Web MIDI API, Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-09-26-dj-performance-tool-design.md`

## Global Constraints

- `@strudel/web` sürümü `1.3.0`'a sabitlenir (API bu sürümden doğrulandı).
- Lisans: Strudel AGPL-3.0-or-later; `package.json` `"license": "AGPL-3.0-or-later"`.
- Üretilen kodda strudel.cc editörüne özel `slider()`, `_pianoroll()`, `_scope()` **kullanılmaz** (`@strudel/web`'de yoklar).
- `core/` ve `midi/` altındaki hiçbir dosya React veya DOM'a bağımlı olmaz (`midi.ts` yalnızca `navigator.requestMIDIAccess` kullanır, enjekte edilebilir).
- Tempo: varsayılan `bpm: 138`; 1 döngü = 1 ölçü (4 vuruş) → kodda `setcpm(bpm / 4)`.
- Parametreler 0..1 normalize tutulur; Hz vb. dönüşümler yalnız `codegen`'de yapılır.
- Transpoze aralığı `-12..+12` yarım ton.
- Arayüz metinleri Türkçe.
- Kanal kimlikleri ve orbit'ler (videodaki gibi): `arp`→3, `pad`→4, `hats`→5, `noise`→6, `clap`→8, `kick`→1.

## Review Focus

1. Bir sahne/aç-kapa değişikliği sonraki ölçüyü beklerken knob çevrilmesi → bekleyen değişiklik kaybolmamalı; ölçü başında en güncel kod uygulanmalı. (Task 4 testi)
2. Tüm synth kanalları kapalıyken kick'in `duck` hedefi boş kalır → `.duck(...)` hiç yazılmamalı (boş/kapalı orbit hatası). (Task 3 testi)
3. MiniLab'de G4'ten çok uzak bir tuşa basmak → transpoze `-12..+12`'ye kırpılmalı. (Task 5 testi)
4. Firefox/Safari ya da MIDI izni reddedildi → uygulama çökmeden `unsupported`/`denied` durumunu göstermeli, fare/klavye çalışmalı. (Task 5 testi)
5. Bir input alanına (BPM) yazarken kısayolların tetiklenmesi → metin girişinde kısayollar yok sayılmalı. (Task 6 testi)

---

### Task 1: Proje iskeleti

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/apps/dj/main.tsx`, `src/apps/dj/App.tsx`, `src/smoke.test.ts`

**Interfaces:**
- Produces: `npm run dev` (Vite, port 5173), `npm test` (vitest run), `npm run build` (tsc --noEmit && vite build).

- [ ] **Step 1:** `package.json` oluştur: `"type": "module"`, `"license": "AGPL-3.0-or-later"`, scripts `dev`, `build`, `test`. Bağımlılıklar: `@strudel/web@1.3.0`, `react@18`, `react-dom@18`; dev: `vite@6`, `@vitejs/plugin-react`, `typescript@5`, `vitest`, `jsdom`, `@types/react`, `@types/react-dom`. `npm install` çalıştır.
- [ ] **Step 2:** `vite.config.ts`: react plugin; `test: { environment: 'jsdom' }`. `tsconfig.json`: `strict: true`, `jsx: react-jsx`, `moduleResolution: bundler`. `@strudel/web` için tip yoksa `src/types/strudel-web.d.ts` içinde `declare module '@strudel/web';`.
- [ ] **Step 3:** `index.html` → `src/apps/dj/main.tsx`; `App.tsx` yalnızca `<h1>MusicAI DJ</h1>` render eder.
- [ ] **Step 4:** `src/smoke.test.ts`: `expect(1 + 1).toBe(2)`. Çalıştır: `npm test` → PASS; `npm run build` → hatasız.
- [ ] **Step 5: Commit** — `git add -A && git commit -m "chore: scaffold Vite + React + TS + Vitest project"`

---

### Task 2: Parça modeli, trance preset'i ve reducer

**Files:**
- Create: `src/core/song.ts`, `src/core/presets/trance.ts`, `src/core/reducer.ts`
- Test: `src/core/reducer.test.ts`

**Interfaces:**
- Produces (`song.ts`): spec §3.1'deki `ChannelKind`, `Channel`, `Scene`, `SongState` tipleri; ek olarak `Channel.group: 'synth' | 'drums'` ve `Channel.ducked: boolean` (kick sidechain'ine dahil mi).
- Produces (`reducer.ts`):
  ```ts
  type SongAction =
    | { type: 'toggleChannel'; channelId: string }
    | { type: 'setParam'; channelIds: string[]; param: string; value: number }
    | { type: 'setMaster'; key: 'gain' | 'filter'; value: number }
    | { type: 'setTranspose'; semitones: number }
    | { type: 'applyScene'; sceneId: string }
    | { type: 'setBpm'; bpm: number };
  function songReducer(state: SongState, action: SongAction): SongState;
  const clamp01: (v: number) => number;
  ```
- Produces (`presets/trance.ts`): `export const tranceSong: SongState`.

- [ ] **Step 1: Failing testler yaz** (`reducer.test.ts`):
  - `toggleChannel` → `arp.muted` tersine döner, diğer kanallar değişmez.
  - `setParam` `{channelIds:['kick','clap','hats'], param:'gain', value:0.5}` → üçünün `params.gain === 0.5`.
  - `setParam` değer `1.7` → `1`, `-3` → `0` (clamp).
  - `setTranspose` `15` → `12`; `-20` → `-12`; `2.6` → `3` (yuvarlama).
  - `applyScene('breakdown')` → `kick/clap/hats.muted === true`, `pad.muted === false`; sahnede verilmeyen param'lar korunur.
  - Bilinmeyen `sceneId` → durum aynen döner (aynı referans).
  - Reducer girdiyi mutasyona uğratmaz (`Object.freeze` edilmiş preset ile çağır).
- [ ] **Step 2:** `npx vitest run src/core/reducer.test.ts` → FAIL (modül yok).
- [ ] **Step 3:** `song.ts` tiplerini, `trance.ts` preset'ini ve `songReducer`'ı yaz. Preset kanalları ve şablonları (şablon sözdizimi Task 3'te):

  | id | orbit | group | ducked | params (varsayılan) | template |
  |---|---|---|---|---|---|
  | arp | 3 | synth | true | gain .8, filter .87, delay .6, fm .8 | `n("<0 4 0 9 7>*16".add("<7 _ _ 6 5 _ _ 6>*2")).scale("g:minor").transpose(-12 + {transpose}).s("sawtooth").acidenv({filter}).delay({delay}).pan(rand).fm({fm}).fmwave("white")` |
  | pad | 4 | synth | true | gain .7, filter 1, detune .5 | `n("<7 _ _ 6 5 _ <5 3> <6 4>>*2").scale("g:minor").transpose(-24 + {transpose}).detune(rand.mul({detune})).s("supersaw").acidenv({filter})` |
  | kick | 1 | drums | false | gain .9, duck .8 | `s("bd!4").bank("RolandTR909")` (duck zinciri codegen ekler) |
  | clap | 8 | drums | false | gain .7 | `s("~ cp ~ cp").bank("RolandTR909")` |
  | hats | 5 | drums | true | gain .6 | `s("[~ hh]*4, ~ oh ~ oh").bank("RolandTR909")` |
  | noise | 6 | synth | true | gain .5, attack .4 | `s("white!4").att({attack})` |

  Sahneler (spec §4): intro = kick+hats+arp açık, arp.filter .3; breakdown = kick/clap/hats kapalı, pad açık; buildup = noise açık, arp.filter .7, pad.filter .7; drop = hepsi açık, arp/pad filter 1; outro = arp+kick açık, arp/pad filter .2. Master: `{gain: 1, filter: 1}`, `scale: 'g:minor'`, `transpose: 0`, `bpm: 138`.
- [ ] **Step 4:** `npx vitest run src/core/reducer.test.ts` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(core): song model, trance preset and reducer"`

---

### Task 3: Codegen

**Files:**
- Create: `src/core/codegen.ts`
- Test: `src/core/codegen.test.ts`

**Interfaces:**
- Consumes: `SongState`, `tranceSong` (Task 2).
- Produces: `function generate(state: SongState): string`; `const ACIDENV_PRELUDE: string`.

- [ ] **Step 1: Failing testler yaz:**
  - Çıktı `setcpm(34.5)` içerir (138/4).
  - Çıktı `register('acidenv'` ile başlayan prelude'u içerir.
  - Her kanal için bir satır bloğu; açık kanal `$: ` ile, kapalı kanal `_$: ` ile başlar.
  - `{filter}` vb. yer tutucular kalmaz (`/\{[a-z]+\}/` eşleşmez); `arp` bloğu `.acidenv(0.87)` içerir (3 ondalık, sondaki sıfırlar atılır).
  - `transpose: 3` → arp bloğu `.transpose(-12 + 3)` içerir.
  - Her bloğun sonunda `.gain(<ch.gain * master.gain>)` ve `.o(<orbit>)` bulunur.
  - Kick bloğu: arp ve pad açık, hats ve noise kapalı → `.duck("3:4")`, `.duckdepth(0.8)`, `.duckattack(0.16)` içerir.
  - **Review Focus 2:** tüm `ducked` kanallar kapalı → kick bloğu `.duck(` içermez.
  - `master.filter: 1` → `all(` içermez; `master.filter: 0.5` → `all(x => x.lpf(<hz>))` içerir, hz = `Math.round(200 * 100 ** 0.5)` = 2000.
  - Çıktı `slider(`, `_pianoroll`, `_scope` içermez.
- [ ] **Step 2:** `npx vitest run src/core/codegen.test.ts` → FAIL.
- [ ] **Step 3:** `generate`'i yaz. Yer tutucular: `{<param>}` → `ch.params[param]`, `{transpose}` → `state.transpose`. Sıra: `ACIDENV_PRELUDE`, `setcpm(...)`, kanal blokları, gerekiyorsa `all(...)`. `ACIDENV_PRELUDE`:
  ```js
  register('acidenv', (x, pat) => pat.lpf(100).lpenv(x * 9).lps(.2).lpd(.12))
  ```
  Master filtre eşlemesi: `hz = round(200 * 100 ** filter)` (0→200 Hz, 1→20000 Hz; `filter >= 0.999` ise hiç yazılmaz).
- [ ] **Step 4:** `npx vitest run src/core/codegen.test.ts` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(core): generate Strudel code from song state"`

---

### Task 4: Engine (zamanlama + @strudel/web sarmalayıcısı)

**Files:**
- Create: `src/core/engine.ts`, `src/core/strudelBackend.ts`
- Test: `src/core/engine.test.ts`

**Interfaces:**
- Produces (`engine.ts`, test edilebilir, backend enjekte edilir):
  ```ts
  interface Backend {
    init(): Promise<void>;
    evaluate(code: string): Promise<void>;   // hata fırlatabilir
    stop(): void;
    nowCycle(): number;
    cps(): number;
    playNote(midi: number, velocity: number): void;
  }
  type When = 'now' | 'nextCycle' | { cycles: number };
  interface Engine {
    init(): Promise<void>;
    apply(code: string, when: When): Promise<void>;
    stop(): void;
    playNote(midi: number, velocity: number): void;
    onError(cb: (err: Error) => void): void;
    readonly pending: boolean;
  }
  function createEngine(backend: Backend, timers?: { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout }): Engine;
  function msUntilCycle(nowCycle: number, cps: number, cycles: number): number;
  function throttle<A extends unknown[]>(fn: (...a: A) => void, ms: number): (...a: A) => void;  // trailing call garantili
  ```
- Produces (`strudelBackend.ts`): `function createStrudelBackend(): Backend` — `initStrudel({ prebake })`, prebake'te `samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json')`; `evaluate` → `@strudel/web`'in `evaluate(code)`; `nowCycle` → repl.scheduler.now(); `cps` → repl.scheduler.cps; `playNote` → `superdough({ s: 'supersaw', note: midi, gain: velocity/127 * 0.8, lpf: 3000 }, getAudioContext().currentTime + 0.01, 0.4)`.

- [ ] **Step 1: Failing testler yaz** (`vi.useFakeTimers()`, sahte backend):
  - `msUntilCycle` hedefi, `cycles`'ın katı olan bir sonraki döngü sınırıdır (tam sınırdaysa bir sonraki): `msUntilCycle(3.25, 0.5, 1)` → `1500`; `msUntilCycle(4, 0.5, 1)` → `2000`; `msUntilCycle(3.25, 0.5, 4)` → `1500`; `msUntilCycle(5, 0.5, 4)` → `6000`.
  - `apply(code,'now')` → backend.evaluate hemen çağrılır.
  - `apply(A,'nextCycle')` → evaluate çağrılmaz; `pending === true`; zaman ilerleyince A ile bir kez çağrılır.
  - **Review Focus 1:** `apply(A,'nextCycle')` ardından `apply(B,'now')` → evaluate hemen çağrılmaz; zamanlayıcı dolunca **B** ile bir kez çağrılır.
  - Backend.evaluate hata fırlatır → `onError` callback'i hatayla çağrılır, `apply` reddetmez.
  - `throttle(fn, 100)` 5 hızlı çağrıda: ilk hemen, son argümanla bir trailing çağrı; toplam 2.
- [ ] **Step 2:** `npx vitest run src/core/engine.test.ts` → FAIL.
- [ ] **Step 3:** `engine.ts`'yi yaz: bekleyen quantized uygulama varken her yeni `apply` yalnızca bekleyen kodu günceller; zamanlayıcı en son kodu uygular. `strudelBackend.ts`'yi yaz (birim testi yok; Task 7'de tarayıcıda doğrulanır).
- [ ] **Step 4:** `npx vitest run src/core/engine.test.ts` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(core): engine with quantized apply and Strudel backend"`

---

### Task 5: MIDI girişi ve eşleme

**Files:**
- Create: `src/midi/midi.ts`, `src/midi/mapping.ts`, `src/midi/minilab3.ts`
- Test: `src/midi/midi.test.ts`, `src/midi/mapping.test.ts`

**Interfaces:**
- Produces (`midi.ts`):
  ```ts
  type MidiMsg = { type: 'noteon' | 'noteoff' | 'cc'; channel: number; number: number; value: number };
  type MidiStatus = 'unsupported' | 'denied' | 'no-device' | 'connected';
  function parseMidiMessage(data: Uint8Array): MidiMsg | null;
  function connectMidi(opts: { onMessage: (m: MidiMsg, deviceName: string) => void; onStatus: (s: MidiStatus, deviceName?: string) => void; nav?: Navigator }): Promise<() => void>;
  ```
- Produces (`mapping.ts`):
  ```ts
  type Control = { type: 'note' | 'cc'; channel: number; number: number };
  type AppAction =
    | { kind: 'song'; action: SongAction; when: 'quantized' | 'now' }
    | { kind: 'transport'; op: 'toggle' }
    | { kind: 'keyMode'; op: 'toggle' }
    | { kind: 'lead'; midi: number; velocity: number };
  type Target =
    | { t: 'toggleChannel'; channelId: string } | { t: 'scene'; sceneId: string }
    | { t: 'param'; channelIds: string[]; param: string } | { t: 'master'; key: 'gain' | 'filter' }
    | { t: 'transport' } | { t: 'keyMode' };
  type Mapping = Array<{ control: Control; target: Target }>;
  type KeyMode = 'transpose' | 'lead';
  function resolveAction(msg: MidiMsg, mapping: Mapping, keyMode: KeyMode, keyboardChannel: number): AppAction | null;
  function learn(mapping: Mapping, control: Control, target: Target): Mapping;   // aynı hedefin/kontrolün eski eşleşmesini değiştirir
  function loadMapping(storage: Storage, fallback: Mapping): Mapping;
  function saveMapping(storage: Storage, mapping: Mapping): void;           // anahtar: 'musicai.midiMapping.v1'
  ```
- Produces (`minilab3.ts`): `export const MINILAB3_DEFAULT: Mapping` ve `export const MINILAB3_KEYS_CHANNEL: number` — spec §4.1 eşleşmesi. **CC/nota numaraları tahmini başlangıç değerleridir**; Task 8'de cihazdan okunan değerlerle güncellenir. Dosyanın başında bu not yorum olarak durur.

- [ ] **Step 1: Failing testler yaz:**
  - `parseMidiMessage([0x90, 60, 100])` → `{type:'noteon', channel:0, number:60, value:100}`; `[0x99, 36, 0]` → `noteoff` kanal 9 (velocity 0 = off); `[0xB0, 74, 64]` → `cc`; `[0xF8]` (clock) → `null`.
  - `connectMidi` `nav` içinde `requestMIDIAccess` yok → `onStatus('unsupported')`, reddetmez. **(Review Focus 4)**
  - `requestMIDIAccess` reddeder → `onStatus('denied')`.
  - Sahte access, giriş yok → `'no-device'`; bir giriş → `'connected', 'Minilab3 MIDI'`; `statechange` ile giriş eklenince yeniden `'connected'`.
  - `resolveAction`: pad notası `toggleChannel arp`'a eşli → `{kind:'song', action:{type:'toggleChannel', channelId:'arp'}, when:'quantized'}`; aynı pad `noteoff` → `null`.
  - CC 64 → `param` hedefi `value: 64/127` ile `when:'now'`.
  - Klavye kanalında `noteon 67`, mod `transpose` → `setTranspose 0`, `quantized`; `noteon 70` → `3`. **Review Focus 3:** `noteon 96` → `12`; `noteon 36` → `-12`.
  - Mod `lead`, `noteon 72 vel 90` → `{kind:'lead', midi:72, velocity:90}`.
  - Eşlenmemiş mesaj → `null`.
  - `learn` aynı kontrolü yeni hedefe bağlar; eski girişi siler (uzunluk artmaz).
  - `loadMapping` bozuk JSON → fallback döner.
- [ ] **Step 2:** `npx vitest run src/midi` → FAIL.
- [ ] **Step 3:** Üç dosyayı yaz. Transpoze: `clamp(round(note - 67), -12, 12)` (G4 = 67 kök).
- [ ] **Step 4:** `npx vitest run src/midi` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(midi): Web MIDI input, MiniLab 3 mapping and MIDI learn"`

---

### Task 6: DJ arayüzü (fare + klavye)

**Files:**
- Create: `src/apps/dj/useDjController.ts`, `src/apps/dj/shortcuts.ts`, `src/apps/dj/components/{TopBar,SceneBar,ChannelStrip,KeyPanel,CodePanel}.tsx`, `src/apps/dj/dj.css`
- Modify: `src/apps/dj/App.tsx`
- Test: `src/apps/dj/shortcuts.test.ts`

**Interfaces:**
- Consumes: `songReducer`, `SongAction` (T2), `generate` (T3), `createEngine`, `createStrudelBackend`, `throttle`, `When` (T4), `AppAction`, `KeyMode` (T5).
- Produces:
  ```ts
  function keyToAction(e: { key: string; target: EventTarget | null; repeat: boolean }): AppAction | null;
  function useDjController(): {
    state: SongState; code: string; playing: boolean; pending: boolean; error: string | null;
    keyMode: KeyMode; quantize: When;
    dispatch(a: AppAction): void; setQuantize(q: When): void;
  };
  ```

- [ ] **Step 1: Failing testler yaz** (`shortcuts.test.ts`):
  - `'1'` → `toggleChannel arp`; `'6'` → `toggleChannel noise` (sıra: arp, pad, kick, clap, hats, noise).
  - `'q'`/`'Q'` → `applyScene intro`; `'t'` → `outro`.
  - `' '` → transport toggle; `'m'` → keyMode toggle.
  - `repeat: true` → `null`.
  - **Review Focus 5:** hedef bir `HTMLInputElement` (jsdom `document.createElement('input')`) → `null`.
- [ ] **Step 2:** `npx vitest run src/apps/dj/shortcuts.test.ts` → FAIL.
- [ ] **Step 3:** `shortcuts.ts`'i yaz; testler geçsin.
- [ ] **Step 4:** `useDjController`: `useReducer(songReducer, tranceSong)`; her durum değişiminde `code = generate(state)`; oynatılıyorsa `quantized` eylemler `engine.apply(code, quantize)`, `now` eylemler throttle'lı (100 ms) `engine.apply(code,'now')`. İlk play `engine.init()` sonra `apply(code,'now')`. `lead` eylemi → `engine.playNote`. Engine hataları `error`'a yazılır.
- [ ] **Step 5:** Bileşenler (spec §4 düzeni): TopBar (Play/Stop, BPM input, ton göstergesi, MIDI durumu yeri), SceneBar (5 sahne + geçiş seçimi: hemen / sonraki ölçü / 4 ölçü), ChannelStrip ×6 (ON/OFF, kanalın param'ları için `<input type="range">`, bekleyen değişiklik göstergesi), KeyPanel (mod seçimi, 25 tuşluk ekran klavyesi — tıklayınca aynı `resolveAction` yolundan geçen sahte MIDI notası), CodePanel (katlanabilir `<pre>`). Global `keydown` → `keyToAction`.
- [ ] **Step 6:** `npm test` → tümü PASS; `npm run build` → hatasız.
- [ ] **Step 7: Commit** — `git commit -m "feat(dj): performance UI with mouse and keyboard control"`

---

### Task 7: MIDI entegrasyonu, MIDI learn ve monitör

**Files:**
- Create: `src/apps/dj/useMidi.ts`, `src/apps/dj/components/MidiPanel.tsx`
- Modify: `src/apps/dj/App.tsx`, `src/apps/dj/components/TopBar.tsx`

**Interfaces:**
- Consumes: `connectMidi`, `MidiMsg`, `MidiStatus` (T5), `resolveAction`, `learn`, `loadMapping`, `saveMapping`, `MINILAB3_DEFAULT` (T5), `useDjController().dispatch` (T6).
- Produces: `function useMidi(dispatch: (a: AppAction) => void, keyMode: KeyMode): { status: MidiStatus; device?: string; log: MidiMsg[]; learning: Target | null; startLearn(t: Target): void; cancelLearn(): void; resetMapping(): void }`.

- [ ] **Step 1:** `useMidi`'yi yaz: `connectMidi` → her mesaj monitör log'una (son 20) eklenir; `learning` doluysa mesajın `Control`'ü `learn` ile hedefe bağlanır, kaydedilir, learn biter; değilse `resolveAction` → `dispatch`.
- [ ] **Step 2:** `MidiPanel`: durum (`unsupported` → "Bu tarayıcı Web MIDI desteklemiyor — Chrome/Edge kullanın", `denied` → "MIDI izni reddedildi"), monitör listesi (tip, kanal, numara, değer), "MIDI Learn" modu: aktifken ekrandaki bir kontrole tıklamak `startLearn(target)` çağırır ve kontrol vurgulanır; "Varsayılana dön" butonu.
- [ ] **Step 3: Tarayıcı doğrulaması:** `npm run dev`, tarayıcı panelinde `http://localhost:5173` aç. Doğrula: sayfa açılır, konsolda hata yok; Play → konsolda Strudel eval hatası yok, `[sampler] load sound "RolandTR909_bd..."` görünür; `1` tuşu → CodePanel'de arp satırı `_$:` olur (sonraki ölçüde); sahne butonları CodePanel'i beklenen şekilde değiştirir; MidiPanel bir durum metni gösterir. Kasıtlı hata için geçici olarak şablon bozulur → hata mesajı görünür ve müzik (evaluate sırası) durmaz; sonra geri alınır.
- [ ] **Step 4:** `npm test` → PASS; `npm run build` → hatasız.
- [ ] **Step 5: Commit** — `git commit -m "feat(dj): MIDI control, learn mode and monitor"`

---

### Task 8: Kullanıcı kontrol listesi ve MiniLab kalibrasyonu

**Files:**
- Create: `docs/dj-checklist.md`
- Modify (kullanıcı verisiyle): `src/midi/minilab3.ts`

- [ ] **Step 1:** `docs/dj-checklist.md` yaz (Türkçe): çalıştırma (`npm install`, `npm run dev`, Chrome/Edge), MiniLab kalibrasyonu (MIDI Monitör açıkken sırayla Pad 1–8 Bank A, Pad 1–5 Bank B, Knob 1–8, Fader 1–4, bir piyano tuşu; görülen tip/kanal/numarayı listeye yaz), müzikal kontroller: sahne geçişi ölçü başında mı ve akıcı mı; knob çevirirken filtre basamaklı mı (Risk 1); lead gecikmesi hissediliyor mu; transpoze doğru ton mu.
- [ ] **Step 2:** Kullanıcının monitörden okuduğu değerleri `MINILAB3_DEFAULT`'a işle; `npx vitest run src/midi` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "docs: DJ tool checklist; calibrate MiniLab 3 mapping"`
