# DJ Aracı — Deneme ve Kontrol Listesi

## 1. Çalıştırma

```bash
npm install
npm run dev
```

**Chrome** ya da **Edge** ile `http://localhost:5173` adresini aç. Firefox ve Safari Web MIDI desteklemez. Tarayıcı MIDI izni isterse **İzin ver**'e tıkla.

**PLAY**'e (ya da `Space`'e) bas. Ses ilk tıklamada başlar.

| Kısayol | İşlev |
|---|---|
| `1`–`6` | Kanal aç/kapa (Arp, Pad, Kick, Clap, Hats, Noise) |
| `Q W E R T` | Sahneler: Intro, Breakdown, Build-up, Drop, Outro |
| `Space` | Play/Stop |
| `M` | Tuş modu: Transpoze ↔ Lead |

## 2. MiniLab 3 düzeni (cihazdan ölçüldü, 2026-09-27)

İlk kez sesi başlatmak için ekrandaki **PLAY**'e fareyle tıkla. Tarayıcılar MIDI ile ses başlatmaya izin vermiyor, sonrasında pad ile durdurup başlatabilirsin.

| Pad | Bank 36–43 | Bank 44–51 (Shift + Pad 2 ile geçilir) |
|---|---|---|
| 1 | Arp aç/kapa | Davul: Kick |
| 2 | Pad aç/kapa | Davul: Clap |
| 3 | Kick aç/kapa | Davul: Snare |
| 4 | Clap aç/kapa | Davul: Kapalı hat |
| 5 | Hats aç/kapa | Davul: Açık hat |
| 6 | Noise aç/kapa | Davul: Rim |
| 7 | Tuş modu | Tempo −4 (8 ölçüde) |
| 8 | Play/Stop | Tempo +4 (8 ölçüde) |

- **Knob 1–8:** Arp filtre, Arp delay, Arp FM, Pad filtre, Pad detune, Noise sesi, Kick duck, Master filtre
- **Fader 1–4:** Arp sesi, Pad sesi, Davullar, Master ses
- **Tuşlar:**
  - *Transpoze modu:* basılan tuşun adı yeni ton olur (Re → Re minör), değişim sonraki ölçüde gelir.
  - *Sahne modu:* Do3 Intro, Re3 Breakdown, Mi3 Build-up, Fa3 Drop, Sol3 Outro.
  - *Lead modu:* tuş basılı kaldıkça nota çalar. Ses menüsünden Trance Lead, Pluck, Acid ve Soft Pad seçilebilir.

## 3. Müzikal kontroller (kulakla)

Her maddeye ✅ / ❌ ve kısa bir not yaz:

- [ ] **Genel ses:** Parça videodakine benziyor mu? En çok neresi farklı?
- [ ] **Sahne geçişleri:** Sahne butonuna basınca değişiklik ölçü başında mı geliyor? Geçiş akıcı mı, yoksa "tık"/kesilme var mı?
- [ ] **Geçiş ayarları:** "hemen", "sonraki ölçü" ve "4 ölçü sonra" seçenekleri beklendiği gibi mi?
- [ ] **Filtre knob'u:** Arp filtresini yavaşça çevirirken ses **pürüzsüz** mü, yoksa **basamaklı** mı (adım adım atlıyor mu)? *(Tasarımdaki 1 numaralı risk.)*
- [ ] **Sidechain:** Kick vurunca arp ve pad "pompalıyor" mu? Kick duck knob'u bunu değiştiriyor mu?
- [ ] **Transpoze modu:** Bir tuşa basınca ton sonraki ölçüde değişiyor mu? G tuşu (mor çizgili) orijinal ton mu?
- [ ] **Lead modu:** Tuşa basınca ses hemen geliyor mu? Gecikme hissediliyor mu? Sesi beğendin mi?
- [ ] **Ses seviyeleri:** Kanallar arasında aşırı yüksek ya da kaybolan var mı?
- [ ] **Master filtre:** Tüm parçayı kısıp açınca build-up hissi veriyor mu?
