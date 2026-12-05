# Uyar

Staj arayan öğrenci ilanı yapıştırır; Uyar CV'sini o ilana göre uyarlar ve ön yazı hazırlar. Sunumdaki "Staj Başvuru Asistanı" fikrinin prova sürümü. Salonda canlı geliştirilen sürüm için [persona](../persona/) klasörüne bakın.

**Temel kural:** CV'ye öğrencinin vermediği hiçbir bilgi girmez. Bu kural kodla denetlenir.

## Başlatma

- `baslat.cmd`: çift tıklayın, uygulama tarayıcıda açılır.
- `baslat-demo.cmd`: yapay zekâ kullanmadan, hazır örneklerle açar.

Yapay zekâ anahtarı bu klasördeki `.env.local` dosyasından okunur (`ANTHROPIC_API_KEY=...`). Anahtar yoksa uygulama demo modunda çalışır.

## Belgeler

- Tasarım: [docs/superpowers/specs](docs/superpowers/specs/)
- Plan: [docs/superpowers/plans](docs/superpowers/plans/)
- Uygulama notları: [docs/notlar.md](docs/notlar.md)
- Lansman metinleri: [docs/lansman](docs/lansman/)

Testler: `npm test`
