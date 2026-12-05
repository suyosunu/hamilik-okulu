# DJ Tarzı Canlı Performans Aracı — Tasarım

**Tarih:** 2026-09-26
**Durum:** Onay bekliyor
**Kapsam:** 3 prototipin ilki (1: DJ aracı, 2: AI asistan, 3: görsel düzenleyici). Üçü tamamlanınca incelenip yeni bir birleşik tasarıma karar verilecek.

## 1. Amaç

Strudel (`@strudel/web`) üzerinde çalışan, tek bir trance parçasını kod yazmadan butonlar, klavye ve Arturia MiniLab 3 ile canlı yöneten bir tarayıcı uygulaması. Başlangıç içeriği, Switch Angel'ın "Coding Trance Music from Scratch (Again)" videosundan çıkarılan parçadır (`strudel/switchangel_trance.js`).

**Başarı ölçütleri**
- Parça, kanalları açıp kapatarak, filtreleri çevirerek ve sahne geçişleriyle ritim bozulmadan canlı yönetilebiliyor.
- MiniLab 3 ile fare kullanmadan performans yapılabiliyor.
- Tuşlarla canlı ton değiştirme (transpoze) ve lead çalma mümkün.
- Çekirdek (model + codegen + engine), 2. ve 3. prototipte değiştirilmeden yeniden kullanılabilecek şekilde arayüzden bağımsız.

**Kapsam dışı (YAGNI):** parça kaydet/yükle, ses kaydı/dışa aktarma, birden fazla parça/deck, mobil düzen.

## 2. Teknoloji

- Vite + React + TypeScript
- `@strudel/web` (ses motoru ve pattern dili)
- Web MIDI API (Chrome/Edge)
- Vitest (birim testleri)

**Lisans notu:** Strudel AGPL-3.0'dır. Uygulama ağ üzerinden yayınlanırsa kaynak kodu da AGPL uyumlu şekilde açık olmalıdır.

## 3. Mimari

```
musicai/
  src/
    core/                 ← 3 prototipin ortak çekirdeği (UI'dan bağımsız)
      song.ts             parça modeli: kanallar, parametreler, ton, sahneler
      codegen.ts          parça durumu → Strudel kodu (saf fonksiyon)
      engine.ts           @strudel/web sarmalayıcısı
      presets/trance.ts   videodaki parçanın modele çevrilmiş hali
    midi/
      midi.ts             Web MIDI girişi (note on/off, CC)
      mapping.ts          MiniLab 3 varsayılan eşleşmesi + MIDI learn (localStorage)
    apps/
      dj/                 1. prototip: React UI
```

**Temel ilke:** UI asla Strudel koduna doğrudan dokunmaz; yalnızca *parça durumunu* değiştirir. `codegen` durumdan eksiksiz bir Strudel programı üretir, `engine` onu uygular. Strudel yeni kodu çalmayı kesmeden devreye alır.

### 3.1 Parça modeli (`song.ts`)

```ts
type ChannelKind = 'synth' | 'drum';

interface Channel {
  id: string;              // 'arp', 'pad', 'kick', 'clap', 'hats', 'noise'
  name: string;
  kind: ChannelKind;
  template: string;        // parametre yer tutuculu Strudel şablonu
  params: Record<string, number>;   // 0..1 normalize değerler (gain, filter, delay...)
  muted: boolean;
  orbit: number;
}

interface Scene {
  id: string;              // 'intro', 'breakdown', 'buildup', 'drop', 'outro'
  name: string;
  channels: Record<string, Partial<Pick<Channel, 'muted' | 'params'>>>;
}

interface SongState {
  bpm: number;
  scale: string;           // 'g:minor'
  transpose: number;       // yarım ton, -12..+12
  channels: Channel[];
  scenes: Scene[];
  master: { gain: number; filter: number };
}
```

### 3.2 Codegen (`codegen.ts`)

- `generate(state: SongState): string` — saf fonksiyon.
- Her kanal için şablona parametreleri ve transpozeyi yerleştirir; susturulmuş kanal `_$:` ile yazılır (kod görünür kalır, ses çıkmaz).
- `acidenv` gibi yardımcı `register(...)` tanımlarını ve `setcpm`/tempo satırını başa ekler.
- Kick'in `duck` hedefleri, açık olan synth kanallarının orbit'lerinden üretilir (kapalı orbit'i hedeflemek hataya yol açıyor).

### 3.3 Engine (`engine.ts`)

```ts
init(): Promise<void>                 // ilk kullanıcı etkileşiminde çağrılır
apply(code: string, when: 'now' | 'nextCycle' | { cycles: number }): Promise<void>
stop(): void
playNote(note: number, velocity: number): void   // lead modu, codegen'i atlar
onError(cb): void; onCycle(cb): void
```

- `apply` hata verirse son çalışan kod çalmaya devam eder ve hata bildirilir.
- Sürekli kontroller (knob/fader) için `apply` en fazla ~10 Hz ile çağrılır (throttle). **Risk:** basamaklı filtre sesi; olursa değerler koda gömülmek yerine motorun canlı okuduğu değişkenlere taşınacak.

### 3.4 MIDI (`midi.ts`, `mapping.ts`)

- `midi.ts`: cihaz listesi, bağlan/ayrıl olayları, `{type: 'note'|'cc', channel, number, value}` mesajları.
- `mapping.ts`: MIDI mesajı → uygulama eylemi. Varsayılan MiniLab 3 haritası + kullanıcı eşleşmeleri (MIDI learn), localStorage'da saklanır.
- MiniLab'in gerçek CC/nota numaraları uygulamadaki **MIDI monitör** ile cihazdan okunup varsayılan haritaya işlenecek; tahmini değerlere güvenilmeyecek.

## 4. Arayüz

```
┌──────────────────────────────────────────────────────────────────┐
│ ▶ PLAY  ■ STOP   BPM 138   Ton: G minör (+0)   MIDI: ● MiniLab 3 │
├──────────────────────────────────────────────────────────────────┤
│ SAHNELER:  [Intro] [Breakdown] [Build-up] [DROP] [Outro]         │
│            geçiş: ( ) hemen  (•) sonraki ölçü  ( ) 4 ölçü sonra  │
├──────────┬──────────┬──────────┬──────────┬─────────┬────────────┤
│ ACID ARP │ SUPERSAW │  KICK    │  CLAP    │  HATS   │  NOISE     │
│  [ON]    │  [ON]    │  [ON]    │  [OFF]   │  [ON]   │  [OFF]     │
│ ◯ filtre │ ◯ filtre │ ◯ duck   │          │         │ ◯ atak     │
│ ◯ delay  │ ◯ detune │          │          │         │            │
│ ▮ ses    │ ▮ ses    │ ▮ ses    │ ▮ ses    │ ▮ ses   │ ▮ ses      │
│ ▒▒ aktivite göstergesi ▒▒                                        │
├──────────────────────────────────────────────────────────────────┤
│ TUŞLAR: (•) Transpoze  ( ) Lead çal   [MIDI Learn] [MIDI Monitör]│
│ ║█║█║║█║█║█║║█║█║║█║█║█║║                          [Kod ▼]      │
└──────────────────────────────────────────────────────────────────┘
```

- **[Kod ▼]:** o an üretilen Strudel kodunu canlı gösterir.
- **Sahneler:** kanal durumu hazır ayarları. Varsayılan geçiş: sonraki ölçü başı.
  - Intro: kick + hats + arp (filtre kapalı)
  - Breakdown: kick/clap/hats kapalı, pad açık
  - Build-up: noise açık, filtreler açılıyor
  - Drop: tümü açık, filtreler tam açık
  - Outro: arp + kick, filtreler kapanıyor

### 4.1 MiniLab 3 varsayılan eşleşmesi

| Donanım | İşlev |
|---|---|
| Pad 1–6 (Bank A) | Kanal aç/kapa |
| Pad 7 (Bank A) | Tuş modu: transpoze ↔ lead |
| Pad 8 (Bank A) | Play/Stop |
| Pad 1–5 (Bank B) | Sahneler |
| Fader 1–4 | Arp sesi, Pad sesi, Davullar sesi, Master |
| Knob 1–8 | Arp filtre, Arp delay, Arp FM, Pad filtre, Pad detune, Noise, Kick duck, Master filtre |
| 25 tuş | Transpoze modu: ton değişir (sonraki ölçü). Lead modu: supersaw lead anında çalar |

### 4.2 Klavye kısayolları

`1–6` kanal aç/kapa · `Q W E R T` sahneler · `Space` play/stop · `M` tuş modu

## 5. Veri akışı

```
Fare / Klavye / MIDI → eylem → durum deposu (useReducer) → codegen → engine.apply
                                                      └→ UI yeniden çizim
Lead modunda tuş → engine.playNote (doğrudan)
```

## 6. Hata durumları

| Durum | Davranış |
|---|---|
| Ses kullanıcı etkileşimi olmadan başlamaz | İlk Play tıklaması `engine.init()` çağırır |
| Web MIDI yok (Firefox/Safari) | Üstte uyarı; fare/klavye çalışmaya devam eder |
| MiniLab çıkarıldı/takıldı | Durum göstergesi güncellenir, otomatik yeniden bağlanır |
| Üretilen kod hata verir | Son çalışan kod çalar, hata gösterilir |
| Örnek (909) yüklenemez | Kanal kartında uyarı |

## 7. Test

- **Birim (Vitest):**
  - `codegen`: susturma (`_$:`), parametrelerin koda yerleşmesi, transpoze, duck hedefleri.
  - Sahne reducer'ı: sahne → beklenen kanal durumu.
  - `mapping`: MIDI mesajı → eylem; MIDI learn kaydı.
- **Tarayıcı dumanı:** sayfa açılır, butonlara tıklanır, konsolda hata olmadığı ve üretilen kodun değiştiği doğrulanır.
- **Kullanıcı kontrol listesi:** müzikal sonuç (geçiş akıcılığı, filtre hissi, lead gecikmesi) ve MiniLab 3'ün gerçek davranışı kullanıcı tarafından test edilir.

## 8. Açık riskler

1. Throttle'lı yeniden değerlendirmede filtre çevirirken basamaklı ses → canlı değişken yöntemine geçiş.
2. `@strudel/web`'in "sonraki döngüde uygula" için hazır API sunmaması → zamanlama `onCycle`/scheduler zamanından hesaplanır.
3. `acidenv` tanımı videodan tam okunamadı; tahmini tanım kullanılıyor.
