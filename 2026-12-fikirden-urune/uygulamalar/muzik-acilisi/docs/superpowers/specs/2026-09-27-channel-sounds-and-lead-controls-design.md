# Kanal Sesleri ve Lead Kontrolleri — Tasarım

**Tarih:** 2026-09-27
**Durum:** Onay bekliyor
**Bağlam:** DJ aracına üç yeni istek geldi, bu doküman birincisini kapsıyor. Sıra: (1) kanal sesleri, (2) klavye efekt modları, (3) chat / hazır komutlar (2. prototip). Lead ses seviyesi ve pitch bend de kullanıcının isteğiyle bu işe eklendi.

## 1. Amaç

- Her kanalın sesini (dalga tipi, davul seti, gürültü tipi) kod yazmadan, kanal kartındaki bir menüden değiştirmek.
- Lead'in ses seviyesini ayarlanabilir yapmak. Şu an parçaya göre fazla yüksek çıkabiliyor.
- MiniLab 3'ün iki dokunmatik şeridini lead'e bağlamak:
  - **Sağ şerit (CC 1):** lead ses seviyesi.
  - **Sol şerit (pitch bend):** lead notalarını büker.

**Başarı ölçütleri**
- Menüden seçilen ses, "geçiş" ayarına uygun zamanda (varsayılan: sonraki ölçü) duyulur.
- Geçersiz bir ses seçimi koda giremez.
- Lead sesi sağ şeritle ve ekrandaki slider'la kısılıp açılabilir, bırakılan değerde kalır.
- Sol şerit kaydırıldıkça çalan ve yeni basılan lead notaları bükülür, bırakınca normale döner.

**Kapsam dışı:** kanal kodunu ekranda düzenleme, seslerin sahnelere kaydedilmesi, kanal başına ek ince ayar knob'ları. Hepsi `docs/backlog.md`'de.

## 2. Cihazdan ölçülen değerler (2026-09-27)

| Kontrol | Mesaj | Davranış |
|---|---|---|
| Sol şerit | Pitch bend, kanal 1, 0–16383 | Bırakınca 8192'ye (ortaya) döner |
| Sağ şerit | CC 1, kanal 1, 0–127 | Son değerde kalır |

## 3. Kanal sesleri

### 3.1 Model

`Channel` iki alan kazanır:

```ts
sound: string;           // seçili ses, ör. 'sawtooth', 'RolandTR808', 'pink'
soundOptions: SoundOption[];   // { id: string; label: string }[]
```

Şablonlarda yeni yer tutucu `{sound}` bulunur:

| Kanal | Şablondaki yer | Seçenekler (id → etiket) |
|---|---|---|
| arp | `.s("{sound}")` | sawtooth → Testere, square → Kare, triangle → Üçgen, sine → Sinüs, supersaw → Supersaw |
| pad | `.s("{sound}")` | supersaw → Supersaw, sawtooth → Testere, square → Kare, triangle → Üçgen |
| kick, clap, hats | `.bank("{sound}")` | Davul setleri (bkz. 3.3) |
| noise | `s("{sound}!4")` | white → Beyaz, pink → Pembe, brown → Kahverengi |

Varsayılanlar mevcut sesle aynı kalır: arp sawtooth, pad supersaw, davullar RolandTR909, noise white.

### 3.2 Eylem, reducer, codegen

- Yeni eylem: `{ type: 'setSound'; channelId: string; sound: string }`.
- Reducer: `sound` kanalın `soundOptions` listesinde değilse durum aynen döner (aynı referans).
- Codegen: `{sound}` yer tutucusu kanalın `sound` değeriyle doldurulur.
- Arayüzden gelen `setSound` eylemi `quantized` olarak gönderilir, yani "geçiş" ayarına uyar.

### 3.3 Davul setleri

Aday setler: RolandTR909, RolandTR808, RolandTR707, RolandTR606, LinnDrum, AkaiMPC60. Bir set listeye ancak şu koşulla girer: `tidal-drum-machines.json` içinde o setin `bd`, `cp`, `hh` ve `oh` seslerinin hepsi bulunmalı. Bu, uygulama sırasında gerçek JSON'dan kontrol edilir ve sonuç test verisine işlenir. Clap sesi olmayan setler listeye konmaz.

### 3.4 Arayüz

Kanal kartında, adın altında bir `<select>`. MIDI Learn açıkken menü eşlenemez. Menü odaktayken klavye kısayolları devre dışı kalır (mevcut `isTextEntry` kuralında `SELECT` zaten var).

## 4. Lead ses seviyesi ve pitch bend

### 4.1 MIDI

- `MidiMsg.type` yeni değer alır: `'pitchbend'`. Değer 14 bit (0–16383), `number` alanı 0 olur.
- `Control.type` de `'pitchbend'` alabilir, böylece MIDI Learn ile başka hedeflere de bağlanabilir.
- Yeni hedefler (`Target`):
  - `{ t: 'leadVolume' }`: CC değeri / 127 → 0..1
  - `{ t: 'leadBend' }`: (değer − 8192) / 8192 → −1..+1
- Yeni eylemler (`AppAction`):
  - `{ kind: 'leadVolume'; value: number }`
  - `{ kind: 'leadBend'; value: number }`
- Varsayılan MiniLab eşleşmesine eklenir: CC 1 (kanal 1) → `leadVolume`, pitch bend (kanal 1) → `leadBend`.

### 4.2 Synth

`LeadSynth` iki yöntem kazanır:

- `setVolume(v: number)`: lead bus çıkış kazancı, 0..1. Varsayılan **0.5**, çünkü kullanıcı lead'i fazla yüksek buldu. Yumuşak geçiş için ~20 ms zaman sabitiyle ayarlanır.
- `setBend(b: number)`: −1..+1 → ±200 cent (±2 yarım ton, standart bükme aralığı).
  - Çalan tüm seslerin osilatörlerinin `detune` değeri, kendi yayılma (spread) değeri + bükme olarak güncellenir.
  - Yeni basılan notalar da o anki bükme değeriyle başlar.

Zincir: `Backend.setLeadVolume/setLeadBend` → `Engine` → `Performer` (çalmıyorsa da değeri saklar ve init sonrası uygular) → controller.

### 4.3 Arayüz

Klavye panelinde, lead modunda ses menüsünün yanında bir **"lead ses"** slider'ı olur. Şeritle ve slider'la aynı değeri gösterir.

## 5. Test

- **Reducer:** `setSound` geçerli seçimi uygular, geçersiz seçimde aynı referansı döner.
- **Codegen:** Arp `square` → `.s("square")`, kick `RolandTR808` → `.bank("RolandTR808")`, noise `pink` → `s("pink!4")`. Hiçbir yer tutucu açıkta kalmaz.
- **Davul setleri:** `DRUM_KITS` listesindeki her setin bd/cp/hh/oh sesleri var. Test, uygulama sırasında kaydedilen JSON anahtar listesinden okur.
- **MIDI:** pitch bend ayrıştırılır (`[0xE0, 0, 64]` → 8192). `leadVolume` ve `leadBend` eşlemeleri doğru değeri üretir. Varsayılan MiniLab eşleşmesi CC 1 ve pitch bend'i içerir.
- **Synth (sahte AudioContext):**
  - `setBend(1)` çalan seslerin detune değerini +200 cent kaydırır.
  - Yeni nota o anki bükmeyle başlar.
  - `setVolume` bus kazancını ayarlar.
- **Performer:** Çalmıyorken verilen ses seviyesi ve bükme saklanır, init sonrasında uygulanır.
- **Tarayıcı (kullanıcıyla):** Menüden ses değişimi ölçü başında duyulur, şeritler beklendiği gibi çalışır.
