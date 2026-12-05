# Komut / Chat Asistanı — Tasarım

**Tarih:** 2026-09-27
**Durum:** Kullanıcı yatmadan önce "diğer geliştirmeleri en uygun çözümle yap" dedi; tasarım kararları geliştiriciye bırakıldı. Sabah test edilecek.
**İlişki:** 2. prototip olan yapay zekâ asistanının ilk sürümü, DJ aracının içinde bir panel olarak.

## 1. Amaç

Parçayı yazarak değiştirmek: "arp'ı kare yap", "davulları 808 yap", "drop'a geç", "tempo 140", "ton re". Tıklanabilir hazır komutlar da olacak. Anlaşılmayan serbest istekler ("daha karanlık yap") yapay zekâya (Claude) gider.

**Başarı ölçütleri**
- Hazır komut listesindeki her komut doğru değişikliği yapar.
- Bir cümlede birden fazla komut verilebilir ("kick 808 ve tempo 140").
- Anlaşılmayan bir kısım açıkça "anlaşılmadı" diye gösterilir. Parçada sessizce yanlış bir şey değişmez.
- API anahtarı yoksa arayüz bunu söyler, kural tabanlı komutlar etkilenmez.
- Yapay zekâ parçayı sadece izinli eylemlerle değiştirebilir, rastgele kod çalıştıramaz.

## 2. Mimari

```
Komut paneli (metin + hazır komutlar)
   │  metin
   ▼
parseCommand(text)  ──►  { actions: AppAction[], unknown: string[] }
   │ unknown doluysa ve yapay zekâ açıksa
   ▼
POST /api/assistant  (Vite dev sunucusu, anahtar sunucuda)
   │  Claude (claude-opus-5), yapılandırılmış çıktı: { reply, actions[] }
   ▼
zod ile doğrulanmış eylemler  ──►  aynı dispatch yolu (reducer yine doğrular)
```

- `src/core/commands/parser.ts`: saf fonksiyon, React'ten bağımsız, tam test edilir.
- `src/core/commands/presets.ts`: hazır komutlar (etiket + metin).
- `src/core/commands/schema.ts`: yapay zekâ eylem şeması (zod) ve sunucuya gidecek parça özeti.
- `server/assistant.ts`: Vite eklentisi, `/api/assistant` uç noktası.
- `src/apps/dj/components/CommandPanel.tsx`: arayüz.

## 3. Komut dili (kural tabanlı)

- **Bölme:** Cümle `ve`, `,`, `;`, `sonra` ile parçalara bölünür. Her parça ayrı çözülür.
- **Normalleştirme:** Türkçe küçük harf, kesme işareti ve ekler temizlenir ("arp'ı" → "arp", "davulları" → "davul").

| Tür | Örnek | Eylem | Zamanlama |
|---|---|---|---|
| Kanal aç/kapat | "arp'ı kapat", "noise aç", "davulları kapat" | `setMuted` (yeni, açık/kapalı durumu doğrudan) | quantized |
| Ses | "arp kare", "arp'ı supersaw yap", "davulları 808 yap", "noise pembe" | `setSound` | quantized |
| Sahne | "drop", "breakdown'a geç", "intro" | `applyScene` | quantized |
| Tempo | "tempo 140", "bpm 128" | `setBpm` | now |
| Ton | "ton re", "la minör", "tonu fa# yap" | `setTranspose` (tuşla aynı kural: en yakın oktav) | quantized |
| Parametre | "arp filtresi %50", "pad filtre aç", "arp delay kıs", "hats ses 0.3" | `setParam` | now |
| Master | "master filtre %30", "genel ses %80" | `setMaster` | now |
| Çalma | "başlat", "durdur" | transport | — |

- **Değer sözcükleri:** "aç" / "tam" = 1, "kapat" / "kıs" = 0 (parametre bağlamında), "arttır" / "azalt" = ±0.2, "%N" = N/100, ondalık sayı = kendisi.
- **Kanal takma adları:** arp/acid/arpej; pad/supersaw; kick/tekme; clap/el; hats/hat/hihat; noise/gürültü; davul(lar) = kick+clap+hats.
- **Ses takma adları:** kare, testere, üçgen, sinüs, supersaw, 909/808/707/linn/mpc/dmx/drumulator, beyaz/pembe/kahverengi. Geçersiz kombinasyon (örn. "arp 808") "anlaşılmadı" olur.

## 4. Yapay zekâ (Claude)

- **Model:** `claude-opus-5`, `client.messages.parse` + `zodOutputFormat`, `max_tokens` 16000, adaptive thinking (varsayılan).
- **Sistem istemi:** Parçanın kısa özeti (kanallar, sesler, parametreler, ton, tempo, sahneler) ve izinli eylemler. Kod üretemez, sadece eylem listesi ve kısa bir Türkçe yanıt döndürür. İstek eylemlerle yapılamıyorsa bunu yanıtta söyler.
- **Anahtar:** Dev sunucusu `ANTHROPIC_API_KEY`'i ortamdan ya da `.env.local`'dan okur (Vite `loadEnv`). Anahtar tarayıcıya hiç gönderilmez. Anahtar yoksa uç nokta `503 { error: 'no-key' }` döner, panel "Yapay zekâ kapalı: .env.local dosyasına ANTHROPIC_API_KEY ekleyin" yazar.
- **Güvenlik:** Dönen eylemler zod ile tekrar doğrulanır, sonra reducer'dan geçer (geçersiz ses ya da kanal zaten reddedilir).
- **Refusal fallback'i eklenmedi.** İstekler zararsız müzik komutları ve beta uç noktası ile `parse` yardımcısını birlikte kullanmak yerelde test edilemedi. İleride eklenebilir.

## 5. Arayüz

- Kod panelinin üstünde **"Komut"** paneli.
- Metin kutusu (Enter ile gönderilir) ve "Gönder" butonu. Metin kutusu odaktayken kısayollar zaten devre dışı.
- **Hazır komutlar:** tıklanabilir çipler (örn. "Drop'a geç", "Davullar 808", "Arp kare", "Tempo 140", "Ton Re", "Build-up + noise").
- **Geçmiş:** son 8 komut ve her birinin sonucu. Örneğin "✓ 2 değişiklik", "⚠ anlaşılmadı: …", "🤖 yanıt…".
- **"Anlamadığımı yapay zekâya sor" anahtarı:** varsayılan açık, anahtar yoksa kilitli.

## 6. Test

- **Parser:** her komut türü, birden fazla komut, ekli yazımlar ("arp'ı", "davulları", "breakdown'a"), geçersiz kombinasyonlar, boş metin, büyük/küçük harf ve Türkçe karakterler (İ/ı).
- **Hazır komutlar:** her hazır komut `unknown` olmadan en az bir eylem üretir.
- **Şema:** geçerli ve geçersiz yapay zekâ çıktıları.
- **Uç nokta:** anahtar yokken 503. Claude çağrısı yerelde anahtar olmadığı için canlı test edilemez. Sahte (mock) istemciyle istek şekli test edilir.

## 7. Kapsam dışı

Kanal kodunu serbestçe düzenleme (videodaki gibi `.pan(rand)` ekleme; backlog'da), çok turlu sohbet belleği, sesli komut.
