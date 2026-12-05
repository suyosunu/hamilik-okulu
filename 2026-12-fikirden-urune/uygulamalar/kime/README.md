# Kime?

Yakın arkadaşının doğum gününe 1–2 gün kalmış bir öğrenci için: arkadaşını anlat, bütçeni yaz; **o arkadaşa özel** 3 hediye önerisi ve paylaşılabilir bir doğum günü kartı al.

## Başlatma

`baslat.cmd` dosyasına çift tıkla. Tarayıcı `http://localhost:5311` adresinde açılır.

- **`baslat-demo.cmd`**: İnternet ya da anahtar olmadan, hazır örneklerle (Deniz, Ece, Mert) açar.
- Anahtar şu sırayla aranır: önce bu klasördeki `.env.local`, yoksa `C:\Claude\hamilik\anahtar.env` (`ANTHROPIC_API_KEY`). İkisi de yoksa uygulama demo modunda açılır.
- Testler: `npm test`

## Temel kural

Her öneri, öğrencinin yazdığı metinden **birebir bir alıntıya (dayanak)** dayanır. Bu, yapay zekâya verilen talimatla yetinilmeden **sunucuda kodla denetlenir** (`lib/kural.js`). Alıntı metinde geçmiyorsa öneri gösterilmez. Bütçeyi aşan öneri de gösterilmez.

## Belgeler

- Tasarım: [docs/superpowers/specs/2026-12-01-kime-design.md](docs/superpowers/specs/2026-12-01-kime-design.md)
- Plan: [docs/superpowers/plans/2026-12-01-kime.md](docs/superpowers/plans/2026-12-01-kime.md)
