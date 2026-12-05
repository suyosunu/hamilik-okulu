# Sabah Test Listesi (2026-09-27)

Her maddenin yanına ✅ / ❌ ve kısa bir not yaz. Bitince dosyayı kaydet ve bana "doldurdum" de ya da sonuçları sohbete yaz.

## 0. Başlangıç

```bash
npm run dev
```

1. Chrome'da `http://localhost:5173` adresini aç (sunucu açık bırakıldıysa sadece sayfayı yenile).
2. MiniLab 3 takılı olsun. Sağ üstte `MIDI: ● Minilab3` yazmalı.
3. **PLAY**'e fareyle tıkla ya da komut kutusuna `başlat` yazıp Enter'a bas.

- [ ] Parça çalıyor, sağ üstte MIDI bağlı görünüyor.

## 1. Klavye efekt modu

M tuşuna ya da Pad 7'ye bas. Mod sırası: Transpoze → Lead → **Efekt**. Efekt modunda tuşların üstünde efekt adları görünür. Tuşu **basılı tut**, bırakınca efekt kalkmalı. Kick her efektte çalmaya devam etmeli.

| Tuş | Efekt | Beklenen | Sonuç |
|---|---|---|---|
| Do3 | Rep 1/4 | Çeyrek ölçülük parça tekrar tekrar döner | |
| Re3 | Rep 1/8 | Daha kısa döngü | |
| Mi3 | Rep 1/16 | Hızlı "stutter" | |
| Fa3 | Rep 1/32 | Çok hızlı, neredeyse tını | |
| Sol3 | LP | Her şey boğuklaşır (arp ve pad dahil **boğuklaşmalı**, parlaklaşmamalı) | |
| La3 | HP | Bas gider, incelir | |
| Si3 | Reverb | Büyük yankı odası; bırakınca kuyruk sönerek devam eder | |
| Do4 | Echo | Ritimli yankı (noktalı sekizlik); bırakınca söner | |
| Re4 | Gate 8 | Pad/arp ritmik kesilir; clap iki kere çalmamalı, hi-hat'ler kaybolmamalı | |
| Mi4 | Gate 16 | Daha hızlı kesilme | |
| Fa4 | Okt + | Bir oktav yukarı | |
| Sol4 | Okt − | Bir oktav aşağı | |
| La4 | Tape | Yavaşlama + perde düşmesi (yaklaşık bir "kaset durması"). Nasıl buldun? | |

- [ ] İki farklı efekt aynı anda çalışıyor mu (örn. Rep 1/8 + LP)?
- [ ] Rep 1/4'e basılı tutarken Rep 1/8'e bas, sonra 1/8'i bırak: 1/4'e geri dönmeli.
- [ ] Efektler tuşa bastıktan ne kadar sonra geliyor? Gecikme rahatsız edici mi?
- [ ] Mod değiştirince ya da STOP'a basınca açık efekt kalıyor mu? (Kalmamalı.)

## 2. Komut paneli

Kod panelinin üstündeki **KOMUT** kutusuna yaz ve Enter'a bas.

| Komut | Beklenen | Sonuç |
|---|---|---|
| `davulları 808 yap ve drop` | Ölçü başında 808 davullar + Drop sahnesi | |
| `arp kare` | Arp kare dalgaya geçer | |
| `tempo 128` | Tempo hemen düşer | |
| `ton re` | Sonraki ölçüde Re minör | |
| `arp filtre %30` | Arp boğuklaşır | |
| `pad kapat` | Pad susar | |
| `noise aç ve noise pembe` | Pembe gürültü girer | |
| `master filtre %30` sonra `master filtre aç` | Tüm parça boğuklaşır, sonra açılır | |
| `bana kahve yap` | "⚠ anlaşılmadı" demeli, hiçbir şey değişmemeli | |
| `kick, clap ve hats kapat` | Üç davul da kapanır | |
| `master ses 0,8` | Master ses 0,80 olur (virgüllü ondalık) | |
| `arp filtresini %10 arttır` | Filtre biraz açılır (0,87 → 0,97) | |
| `hats sesini biraz kıs` | Hi-hat biraz kısılır, susmaz | |
| `davul hariç her şeyi kapat` | "anlaşılmadı" demeli (bilerek; tahmin etmesin) | |
| `durdur` | Parça durur | |

- [ ] Hazır komut çiplerine tıkla (Drop, Davullar 808, Ton Re...). Hepsi çalışıyor mu?
- [ ] Komut kutusuna yazarken klavye kısayolları (1–6, Q–T, Space) tetiklenmemeli.
- [ ] Denemek istediğin ama anlaşılmayan komutları buraya yaz, sözlüğe ekleyeyim:
  - …

### Yapay zekâ (isteğe bağlı)

Şu an **kapalı**, çünkü API anahtarı yok. Açmak istersen:

1. Proje klasörüne `.env.local` adında bir dosya oluştur, içine `ANTHROPIC_API_KEY=...` yaz. Anahtarı sen girmelisin. Dosya git'e eklenmez, anahtar tarayıcıya gönderilmez.
2. `npm run dev`'i durdurup yeniden başlat.
3. Komut panelindeki "yapay zekâ" kutusu aktif olmalı.

- [ ] `daha karanlık yap` → 🤖 yanıtı ve birkaç değişiklik
- [ ] `enerjiyi yükselt`
- [ ] `sakinleştir`

## 3. Önceki geceden kalan düzeltmeler

- [ ] Master filtre (Knob 8 ya da Master slider'ı) artık efekt filtrelerini ezmiyor. Knob 8'i kısıkken efekt modunda LP'ye basınca ses daha da boğuklaşmalı.
- [ ] Lead modunda nota bıraktıktan sonra sol şeridi oynat: sönen nota da bükülmeli (en iyi **Soft Pad** sesinde duyulur).
- [ ] "lead ses" slider'ı her modda görünüyor, sağ şerit her modda onu hareket ettiriyor.
- [ ] MIDI Monitörü açıkken şeridi kaydır: tek satır güncellenmeli, liste dolmamalı.
- [ ] MIDI Learn açıkken ses menüleri gri ve kilitli olmalı.
- [ ] Ton değişimini beklerken (Transpoze modunda tuşa bas, hemen Efekt moduna geçip Echo tut) eski tondaki yankılar geri gelmemeli.

## 4. Genel izlenim

- [ ] Hangi özellik en çok işine yaradı?
- [ ] En çok neyi değiştirmek istersin?
- [ ] 3. prototipe (görsel düzenleyici) geçmeye hazır mısın?
