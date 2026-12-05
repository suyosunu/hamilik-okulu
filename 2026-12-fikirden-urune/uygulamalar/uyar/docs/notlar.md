# Uygulama notları

Uygulama sırasında verdiğim kararlar, tasarımdan sapmalar ve bilinen sınırlar.

## Kararlar

1. **Model: Claude Opus 5.5.** Tasarımda Sonnet 5.5 yazıyordu. Claude API rehberinin varsayılanı Opus 5.5 olduğu için onu seçtim, düşük çaba ayarıyla (`effort: low`). Gerçek denemede bir uyarlama ve ön yazı 20,6 saniye sürdü (sınır: 2 dakika).
2. **Ön yazıda ilandaki beceriler de anılamaz.** Ön yazıda şirket ve pozisyon adı ilandan gelebilir. Beceriler ise yalnızca CV'den gelebilir. "İlanda SAP istiyorsunuz, öğrenmeye hazırım" gibi masum cümleler de engellenir. Katı tarafta kalmayı seçtim.
3. **Sayılar da denetleniyor.** "150 kişilik" ifadesi "300 kişilik"e çevrilirse bu da uydurma sayılır.
4. **Yedek sonuç listeye girmez.** CV uyarlanmadıysa "Başvurularım"a eklenmez.
5. **Aynı gün aynı ilana tekrar uyarlama yeni satır açmaz.** Kayıttaki CV güncellenir, durum korunur. Sunumda tekrar tekrar basınca liste şişmesin diye.
6. **`baslat-demo.cmd` eklendi.** Anahtar olsa bile internete çıkmaz, hazır örneklerle çalışır. Sahnede yedek olarak kullanılabilir.

## Bilinen sınırlar

- Denetim, cümle ortasında büyük harfle başlayan ve CV'de geçmeyen her sözcüğü uydurma sayar. Yapay zekâ böyle bir sözcük kullanırsa önce tekrar sorulur, yine olmazsa yedek sonuç (değişmemiş CV) gösterilir. Güvenli taraf bu, ama nadiren gerçek bir uyarlamayı da eleyebilir.
- Beceri sözlüğü (`src/beceriler.js`) sınırlı. Sözlükte olmayan bir araç büyük harfle yazılmışsa özel ad denetimine takılır, küçük harfle yazılmışsa takılmayabilir.
- Hazır demo sonuçları yalnızca örnek CV ve üç örnek ilanla birebir aynı metin için çıkar. Başka girdilerde demo modu, CV'yi olduğu gibi gösterir ve eksikleri sözlükle bulur.

## Prova sırasında olanlar

- Satır sonlarını düzeltirken `baslat.cmd` bir kez yanlışlıkla arka planda çalıştı. Tarayıcınızda `localhost:5312` sekmesi açılmış olabilir, sunucu hemen kapandı.
- Demo denemelerinden `veri/basvurular.json` içinde 2 örnek başvuru kaldı (git'te değil). Temiz liste için dosyayı silmeniz yeterli.
