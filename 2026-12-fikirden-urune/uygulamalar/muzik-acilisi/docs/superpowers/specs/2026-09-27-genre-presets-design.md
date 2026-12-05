# Tür Presetleri (House, Techno) ve Tempo Kaydırma — Tasarım

**Tarih:** 2026-09-27
**Durum:** Tasarım sohbette onaylandı.

## 1. Amaç

- Tek tuşla tür seçmek: Trance (mevcut), **House**, **Techno**. Seçince bütün parça değişir: kanal içerikleri, sesler, tempo, ton, sahneler.
- Tür değişirken tempo, 4 ölçü boyunca yeni türün temposuna yumuşakça kaysın.
- Bu "tempo kaydırma" altyapısı, ileride konuşulacak "BPM'i yavaş yavaş artır" özelliğinin de temeli olacak.

## 2. Altı yuva

Her türde aynı 6 yuva vardır. Kimlikler sabittir, adlar ve içerik türe göre değişir. Pad'ler, knob'lar, kısayollar, efekt modu ve komutlar yuva kimliğine bağlı olduğu için tür değişince hiçbiri değişmez.

| Yuva kimliği | Rol | Knob'ların beklediği parametreler |
|---|---|---|
| `arp` | Melodi / bas hattı | gain, filter, delay, fm |
| `pad` | Akor / stab | gain, filter, detune |
| `kick` | Kick (sidechain kaynağı) | gain, duck |
| `clap` | Clap / snare / rim | gain |
| `hats` | Hi-hat | gain |
| `noise` | Ekstra (gürültü, shaker, rumble) | gain, attack |

- Her türde aynı 5 sahne kimliği vardır: `intro`, `breakdown`, `buildup`, `drop`, `outro`. İçerikleri türe özeldir.
- `Channel` yeni alan alır: `aliases: string[]`. Bunlar türe özel komut adlarıdır, örneğin House'ta `pad` yuvası için "piyano", "piano", "akor". Genel adlar ("arp", "pad"...) her türde çalışmaya devam eder.

## 3. Türler

| | Trance | House | Techno |
|---|---|---|---|
| Tempo | 138 | 124 | 132 |
| Ton | Sol minör | La minör | Fa minör |
| `arp` | Acid Arp | **Bas** (ofbit bas hattı) | **Acid Bas** (303 tarzı 16'lık) |
| `pad` | Supersaw pad | **Piyano** (kısa akor stab'ları) | **Stab** (karanlık dub akor) |
| `kick` | 909 dörtlük | 909 dörtlük | 909 dörtlük |
| `clap` | Clap 2 ve 4 | Clap 2 ve 4 | Rim + clap |
| `hats` | Ofbit hat'ler | Açık ofbit + 8'lik kapalı | 16'lık kapalı + açık ofbit |
| `noise` | Gürültü (build-up) | **Shaker** (16'lık yüksek frekanslı gürültü) | **Rumble** (alçak geçiren filtreli, yankılı gürültü) |

İlk sürümler kulağa kaba gelebilir, kullanıcının geri bildirimiyle ayarlanacak.

## 4. Model değişiklikleri

- `SongState` yeni alanlar alır:
  - `genre: string` (tür kimliği)
  - `root: number` (tonun perde sınıfı; 0 = Do, 7 = Sol)
- Tür kaydı: `src/core/presets/genres.ts` → `GENRES: { id, name, song }[]`.
- Yeni eylem: `{ type: 'setGenre'; genreId }`.
  - Reducer yeni türün parçasını yükler.
  - **Korunanlar:** `master`.
  - **Sıfırlananlar:** `fx: []`, `transpose: 0`.
  - Bilinmeyen tür → aynı durum.
- Sol'a sabitlenmiş ton hesapları `root` ile genelleşir:
  - `tonicTranspose(note, root)`
  - `tonicName(transpose, root)`
  - Parser'daki ton komutu
  - Üst çubuktaki "Ton: … minör" yazısı
  - Transpoze modunda varsayılan vurgulanan tuş
- Parser: kanal adları olarak yuvaların `aliases` listesi de okunur. Tür komutları: "house", "house'a geç", "techno", "trance".
- Yapay zekâ şeması `setGenre` eylemini de içerir. Parça özeti tür adını, tonu ve yuva adlarını da gösterir.

## 5. Tempo kaydırma (performer)

- Performer "etkin tempo"yu ayrıca tutar. Kod üretilirken `bpm` yerine etkin tempo kullanılır.
- `setGenre` çalarken gelirse:
  1. Yeni tür, "geçiş" ayarındaki anda eski tempoyla devreye girer.
  2. Sonra 16 vuruş (4 ölçü) boyunca, her vuruşta bir adım olmak üzere etkin tempo eski tempodan yenisine doğrusal olarak kayar.
- Çalmıyorsa tempo doğrudan yeni değere geçer.
- Durdurunca kaydırma iptal edilir.
- Kaydırma sürerken tempo komutu ya da BPM alanı değişirse, kaydırma iptal edilir ve yeni değer geçerli olur.
- Anlık görüntü (`snapshot`) etkin tempoyu içerir. Üst çubuk kaydırma sırasında "124 → 132" gibi gösterir.
- Genel bir `glideTempo(hedef, ölçü)` fonksiyonu olur. "BPM'i yavaş yavaş artır" özelliği bunu kullanacak.

## 6. Arayüz

- Üst çubukta **tür menüsü** (Trance / House / Techno). Seçimden sonra odak bırakılır (kısayollar çalışmaya devam eder).
- Kanal kartlarında yuvanın türe özel adı görünür.
- Komut paneline hazır komut çipleri eklenir: "House", "Techno", "Trance".

## 7. Test

- **Tür sözleşmesi** (her tür için, gelecekteki türler dahil):
  - Kanal kimlikleri tam olarak 6 yuva.
  - Knob parametreleri mevcut.
  - 5 sahne var.
  - Varsayılan ses kanalın seçeneklerinde.
  - Kod üretiminde açık yer tutucu kalmıyor.
  - `root` 0–11, tempo 60–200.
- **Reducer:** `setGenre` master'ı korur, efektleri ve transpozeyi sıfırlar.
- **Ton:** Farklı `root` değerleriyle tuş → ton, ton adları, parser'daki ton komutu.
- **Parser:** Türe özel adlar ("piyanoyu kapat"), tür komutları.
- **Performer:** Tür değişince eski tempoyla girer, 16 vuruşta yeni tempoya ulaşır. Durdurma iptal eder. Elle tempo girilince kaydırma durur.
- **Tarayıcı:** Üç tür de Strudel'de hatasız çalışır (sahneler ve efektlerle birlikte).
- **Kullanıcı:** Kulakla değerlendirir.

## 8. Kapsam dışı

- Drum & Bass, Synthwave, Ambient (sonraki tur).
- Türe özel MIDI eşleşmesi.
- "BPM'i yavaş yavaş artır" kontrolünün arayüzü (ayrı konuşulacak).
