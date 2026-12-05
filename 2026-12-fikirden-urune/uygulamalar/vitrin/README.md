# Vitrin

Mahalle esnafı için günlük Instagram gönderisi: bugünün menüsünü yazın, gönderi kartı, gönderi metni ve hikâye kartı hazır olsun.

> Bu klasör prova sürümüdür (port **5313**). Sahne sürümü 5303'te çalışır.

## Başlatma

`baslat.cmd` dosyasına çift tıklayın. Tarayıcı `http://localhost:5313` adresinde açılır.

İnternet ya da anahtar yoksa `demo-baslat.cmd` dosyasını açın. Vitrin bu durumda hazır şablon metinlerle çalışır. Açık bir Vitrin'de demo moduna geçmek için adresin sonuna `?demo=1` eklemek de yeterli.

İlk açılışta gerekli paketler kendiliğinden kurulur (Node.js gerekir).

## Dükkânı tanıtmak (öğrenci, bir kez)

`dukkan.json` dosyasını düzenleyin:

```json
{ "ad": "Pera Köşe Kafe", "tur": "kafe", "renk": "#8B2E3C" }
```

`tur` değeri `kafe`, `firin` ya da `bufe` olabilir. `renk` kartların ana rengidir.

## Yapay zekâ anahtarı

Sunucu anahtarı önce bu klasördeki `.env.local` dosyasından, orada yoksa `C:\Claude\hamilik\anahtar.env` dosyasından okur (`ANTHROPIC_API_KEY`). Anahtar tarayıcıya gönderilmez ve git'e eklenmez.

## Temel kural: "Uydurma yok"

Metinlerde yalnızca Selma Hanım'ın yazdığı ürünler ve fiyatlar geçer. Fiyat listesini yapay zekâ değil uygulama yazar. Kod her metni denetler (`lib/kural.js`); kurala uymayan metin bir kez yeniden üretilir, yine uymazsa şablon metin kullanılır.

## Geliştirme

```
npm test
```

Tasarım: `docs/superpowers/specs/2026-12-01-vitrin-design.md` · Plan: `docs/superpowers/plans/2026-12-01-vitrin.md`
