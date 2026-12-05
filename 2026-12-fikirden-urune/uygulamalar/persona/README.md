# Persona

Staj arayan öğrenci ilanı yapıştırır; Persona CV'sini o ilana göre uyarlar ve başvurularını takip eder.
**Temel kural:** CV'ye öğrencinin vermediği hiçbir bilgi girmez. Bu kural kodla denetlenir (`src/kural.js`, `tests/kural.test.js`).

## Başlatma

- `baslat.cmd` → çift tıkla, tarayıcı `http://localhost:5304` adresinde açılır.
- `baslat-demo.cmd` → anahtar olsa bile yapay zekâ kullanılmaz; hazır örnekler ve yerel eşleştirme çalışır.

Anahtar sırasıyla `persona/.env.local` ve `C:\Claude\hamilik\anahtar.env` dosyalarından okunur (`ANTHROPIC_API_KEY`).
Anahtar yoksa, internet yoksa ya da cevap 20 saniyede gelmezse uygulama kendiliğinden demo moduna geçer.

## Sunum akışı

1. **Profilim → Örnek profili yükle** (hayali öğrenci Deniz Arslan + 3 örnek başvuru).
2. **Yeni ilan →** örnek ilanlardan birini seç → **CV'mi uyarla**.
3. Sonuçta: her maddenin altında kaynağı, sağda **Eksiklerin** kutusu.
4. **Başvurularım →** durumları değiştir; 12 gün önceki başvuruda hatırlatma görünür.

## Test

```
npm test
```

Tüm kişi, okul, şirket ve ilanlar hayalidir. Veriler yalnızca tarayıcıda (localStorage) durur.
