# Desen Alanları ve Kanal Kodu Düzenleme — Tasarım

**Tarih:** 2026-09-27
**Durum:** Tasarım sohbette onaylandı. Kullanıcı ek olarak her türün kendi düzenlemelerini hatırlamasını istedi.

## 1. Amaç

Videodaki gibi `.add("<7 _ _ 6 5 _ _ 6>*2")` türü değişiklikleri yapabilmek. İki katman var:

1. **Desen alanları:** Kanal kartında adlandırılmış desenler, örneğin "Notalar", "Akor ilerleyişi", "Ritim". Sadece desen değişir, kodun geri kalanı bozulamaz.
2. **Kod düzenleyici (gelişmiş):** Kanalın Strudel kodunu serbestçe düzenlemek.

Her tür kendi düzenlemelerini hatırlar: House'ta yaptığın desen değişikliği Techno'ya geçip geri dönünce yerinde durur.

**Başarı ölçütleri**
- Geçersiz bir desen ya da kod **asla** çalan müziği bozmaz. Uyarı gösterilir, eski hali çalmaya devam eder.
- Değişiklik "geçiş" ayarındaki anda girer (varsayılan: ölçü başı).
- Knob, menü ve efektler düzenlenmiş kodla da çalışmaya devam eder. Kullanıcı yer tutucuyu silerse bu açıkça uyarılır.

## 2. Model

- `Channel.patterns: Record<string, string>`: adlandırılmış desenler, örneğin `{ notes: '<0 4 0 9 7>*16', chords: '<7 _ _ 6 5 _ _ 6>*2' }`.
- Şablonlarda yeni yer tutucular: `{p_<ad>}`, örneğin `n("{p_notes}".add("{p_chords}"))`. Codegen bunları desen metniyle doldurur.
- `Channel.customTemplate?: string`: kod düzenleyiciden gelen şablon. Varsa `template` yerine bu kullanılır. Yer tutucular (`{filter}`, `{sound}`, `{p_notes}`...) içinde kalabilir.
- `SongState.memory: Record<genreId, Record<channelId, { patterns: Record<string,string>; customTemplate?: string }>>`: tür değişiminde mevcut türün düzenlemeleri buraya kaydedilir, yeni tür yüklenirken onun kayıtlı düzenlemeleri uygulanır. Knob ayarları hatırlanmaz, sadece desen ve kod düzenlemeleri.

### Desen alanları (türlere göre)

| Tür | Kanal | Alanlar |
|---|---|---|
| Trance | arp | notalar, akor ilerleyişi |
| Trance | pad | akor ilerleyişi |
| House | arp (Bas) | notalar, akor ilerleyişi |
| House | pad (Piyano) | akorlar, ritim |
| Techno | arp (Acid Bas) | notalar, akor ilerleyişi |
| Techno | pad (Stab) | akor, ritim |
| Hepsi | kick, clap, hats | ritim |
| Hepsi | noise | ritim (`x*4` gibi; ses menüden) |

Etiketler Türkçe olur ("Notalar", "Akor ilerleyişi", "Ritim"). Alan kimlikleri: `notes`, `chords`, `rhythm`.

## 3. Doğrulama ve güvenlik

- **Desen:**
  - Strudel'in mini-notation ayrıştırıcısıyla kontrol edilir (`@strudel/mini/krill-parser.js`).
  - Tırnak işareti (`"`, `'`, `` ` ``) ve ters bölü (`\`) yasaktır, koddan kaçış olmasın.
  - En fazla 200 karakter.
  - Geçersizse reducer değişikliği reddeder (aynı durum döner), arayüz hatayı gösterir.
- **Kod düzenleyici:**
  1. Uygulamadan önce sözdizimi kontrolü: Strudel transpiler'ı ile ayrıştırma (tarayıcıda).
  2. Çalışma anı hatasına karşı performer geri alma yapar. Kod değişikliği uygulandığında motor hata verirse (örn. olmayan bir fonksiyon), o kanalın kodu önceki haline döner, hata düzenleyicide gösterilir, müzik eski kodla devam eder.
  3. En fazla 2000 karakter.
  4. Şablonda eksik kalan yer tutucular (örn. `{filter}` silinmiş) uyarı olarak listelenir: "Filtre knob'u artık bu kanalı etkilemiyor".
- **"Varsayılana dön":** Kanalın desenlerini ve kodunu türün orijinaline döndürür.

## 4. Eylemler

- `{ type: 'setPattern'; channelId; name; value }`: geçersiz desen, bilinmeyen kanal ya da alan → aynı durum.
- `{ type: 'setTemplate'; channelId; template }`: boş ya da 2000 karakterden uzun → aynı durum.
- `{ type: 'resetChannelCode'; channelId }`
- Hepsi quantized (ölçü başında).
- `setGenre` artık `memory`'yi günceller ve yeni türün kayıtlı düzenlemelerini uygular.

## 5. Arayüz

- **Kanal kartı:** Ses menüsünün altında desen alanları.
  - Tek satırlık metin kutusu, Enter ile uygulanır.
  - Değişmiş alan vurgulanır.
  - Geçersizse kırmızı çerçeve ve kısa bir mesaj çıkar.
- **"{ } kod" butonu** kod düzenleyici panelini açar:
  - Çok satırlı metin kutusu, "Uygula", "İptal" ve "Varsayılana dön" butonları.
  - Hata ve uyarı listesi.
  - Yer tutucuların ne işe yaradığını anlatan kısa bir not.
- Metin kutuları odaktayken kısayollar zaten devre dışı.

## 6. Komutlar ve yapay zekâ

- **Komut:** `<kanal> <alan> <desen>`. Örnekler: `arp akor "<5 _ _ 3>*2"`, `kick ritim bd*4 ~ bd`, `pad akor <0 3 4>`.
  - Alan adları: akor/akorlar/ilerleyiş → `chords`; nota/notalar/melodi → `notes`; ritim → `rhythm`.
  - Desen, alan adından sonraki metnin tamamıdır. Tırnak varsa içi alınır.
  - Tırnak içindeki `ve`, virgül ve noktalı virgül cümleyi bölmez.
- **Yapay zekâ:** Şemaya `setPattern` eklenir. Parça özetine her kanalın desen alanları ve mevcut değerleri eklenir. Sunucu da deseni aynı ayrıştırıcıyla doğrular.

## 7. Test

- **Codegen:** `{p_*}` doldurulur. `customTemplate` öncelikli. Eksik desen yer tutucusu açıkta kalmaz.
- **Reducer:**
  - `setPattern` geçerli ve geçersiz desenler (ayrıştırma hatası, tırnak, uzunluk).
  - `setTemplate` sınırları.
  - `resetChannelCode`.
- **Hafıza:**
  - House'ta desen değiştir, Techno'ya geç ve geri dön: desen yerinde.
  - Techno'nun kendi düzenlemesi ayrı tutulur.
- **Performer:** Hatalı kod uygulanınca kanal kodu geri döner, hata kaydedilir. Sonraki değişiklikler çalışır.
- **Tür sözleşmesi:** Her türde desen alanları geçerli desenler, şablon yer tutucuları desen alanlarıyla eşleşir.
- **Parser:** Desen komutları, tırnaklar, virgüllü desenler.
- **Tarayıcı:** Desen alanı ve kod düzenleyici gerçek Strudel'de. Hatalı kodda müzik susmuyor.

## 8. Kapsam dışı

Görseller (piano roll/scope; backlog'da), kod düzenleyicide sözdizimi renklendirme, kanal ekleme/silme.
