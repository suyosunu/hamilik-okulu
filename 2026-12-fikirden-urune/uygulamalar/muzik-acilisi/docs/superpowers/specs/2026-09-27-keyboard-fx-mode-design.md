# Klavye Efekt Modu — Tasarım

**Tarih:** 2026-09-27
**Durum:** Kullanıcı tasarımı sohbette onayladı. Kullanıcı uyurken uygulanacak, sabah test edilecek.

## 1. Amaç

Transpoze ve lead'in yanına üçüncü bir tuş modu, **Efekt**. Bu modda her beyaz tuş bir performans efektine karşılık gelir: tuş basılı tutulduğu sürece efekt çalışır, bırakınca parça normale döner. Efektler **kick hariç** tüm kanallara uygulanır, böylece kick ritmi tutmaya devam eder.

## 2. Tuş düzeni (beyaz tuşlar, Do3'ten itibaren)

| MIDI | Tuş | Efekt id | Grup | Strudel karşılığı (kick dışındaki her kanala) |
|---|---|---|---|---|
| 48 | Do3 | `stutter4` | stutter | `.ribbon(o, 1/4)` |
| 50 | Re3 | `stutter8` | stutter | `.ribbon(o, 1/8)` |
| 52 | Mi3 | `stutter16` | stutter | `.ribbon(o, 1/16)` |
| 53 | Fa3 | `stutter32` | stutter | `.ribbon(o, 1/32)` |
| 55 | Sol3 | `lowpass` | filter | `.lpf(400).lpq(6)` |
| 57 | La3 | `highpass` | filter | `.hpf(1500)` |
| 59 | Si3 | `reverb` | reverb | `.room(0.9).roomsize(8)` |
| 60 | Do4 | `echo` | echo | `.delay(0.8).delaytime(0.326).delayfeedback(0.7)` |
| 62 | Re4 | `gate8` | gate | `.segment(16).mask("[1 0]*4")` |
| 64 | Mi4 | `gate16` | gate | `.segment(32).mask("[1 0]*8")` |
| 65 | Fa4 | `octaveUp` | pitch | synth: `.transpose(12)`, örnek: `.speed(2)` |
| 67 | Sol4 | `octaveDown` | pitch | synth: `.transpose(-12)`, örnek: `.speed(0.5)` |
| 69 | La4 | `tapeStop` | pitch | `.slow(2)` + synth `.transpose(-12)` / örnek `.speed(0.5)` + `.lpf(800)` |

- **Stutter (beat repeat):** Basış anındaki döngü konumu `o`, efekt uzunluğunun ızgarasına aşağı yuvarlanır. Örneğin 1/8 için `o = floor(now·8)/8`. `ribbon(o, len)` bu dilimi sonsuz döngüye alır, yani çalan an tekrar eder.
- **Gürültü (noise) kanalı:** Perde grubundaki efektlerden (`transpose`/`speed`) etkilenmez, diğer efektler uygulanır.
- **Tape stop:** Strudel'de gerçek kaset yavaşlaması yok. Yaklaşım: yarı hız, bir oktav aşağı ve kısılan filtre. Kulakla değerlendirilmesi gerekir.

## 3. Birleştirme kuralları

- Farklı gruplardaki efektler aynı anda çalışabilir, örneğin stutter + low-pass + echo.
- Aynı gruptan yeni bir tuşa basılırsa aynı gruptaki eski efekt kalkar, son basılan geçerli olur.
- Tuş bırakılınca sadece o efekt kalkar.
- Mod değiştirilince ya da parça durdurulunca tüm efektler kalkar.

## 4. Model ve akış

- `SongState.fx: ActiveFx[]`, `ActiveFx = { id: FxId; offset?: number }`. Varsayılan `[]`.
- Eylemler:
  - `{ type: 'fxOn'; id: FxId; offset?: number }`: aynı gruptakileri kaldırır.
  - `{ type: 'fxOff'; id: FxId }`
  - `{ type: 'fxClear' }`
- `src/core/fx.ts`: efekt tanımları (id, ad, grup, tuş) ve `fxChain(channel, fx): string`.
- Codegen: kick hariç her kanal bloğunda efekt zinciri `.gain()`'den önce eklenir.
- **Performer:** `fxOn` stutter ise `offset`'i `engine.nowCycle()`'dan hesaplayıp eyleme ekler. Efektler "now" yolundan gider: hemen uygulanır, bekleyen quantized değişiklik varsa çalan duruma da uygulanır.
- **Tuş modları:** `KeyMode = 'transpose' | 'lead' | 'fx'`. M tuşu ve Pad 7 sırayla döner: transpoze → lead → efekt → transpoze.
- **MIDI:** Efekt modunda klavye kanalındaki noteon → `fxOn`, noteoff → `fxOff`. Efekt atanmamış tuşlar yok sayılır.
- **Ekran klavyesi:** Efekt modunda beyaz tuşlarda kısa efekt adları yazar, açık efektlerin tuşu yanar.

## 5. Test

- **fx.ts:** her efekt doğru zinciri üretir. Kick'e hiçbir zaman uygulanmaz. Noise pitch efekti almaz.
- **Reducer:** grup dışlaması, `fxOff`, `fxClear`.
- **Codegen:** efekt yokken çıktı eskisiyle aynı. Stutter `ribbon(ofs, len)` üretir.
- **Mapping:** efekt modunda 48 → `stutter4`, noteoff → `fxOff`, atanmamış tuş → null.
- **Performer:** stutter ofseti ızgaraya yuvarlanır (3.3 döngü, 1/8 → 3.25), `stop` efektleri temizler.
- **Kullanıcı (kulakla):** her efektin müzikal etkisi, özellikle tape stop ve gate.

## 6. Kapsam dışı

Efekt miktarını knob'la ayarlamak, efekt kaydı/otomasyonu, kanal bazında efekt seçimi.
