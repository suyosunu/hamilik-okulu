// "Uydurma yok" kuralının sözlükleri. Hepsi küçük harf, Türkçe.
// Genişletmek için listeye eklemek yeterli.

// Girdide yoksa çıktıda da olamayacak sözcükler.
export const KAMPANYA_SOZCUKLERI = [
  "indirim",
  "kampanya",
  "bedava",
  "ücretsiz",
  "hediye",
  "ikram",
  "fırsat",
  "promosyon",
  "kupon",
  "yarı fiyat",
  "bir alana bir",
  "iki al bir öde",
  "sınırlı sayıda",
  "bugüne özel",
  "size özel",
];

// Yapay zekâya fiyat verilmiyor; bu sözcükler metinde geçiyorsa fiyat ya da teklif uydurulmuştur.
// Sözcüğün başı eşleşir: "fiyat" → "fiyatı", "fiyatına"; "ikinci" → "ikincisi".
export const FIYAT_SOZCUKLERI = ["lira", "kuruş", "fiyat", "yüzde", "ikinci", "bizden"];

// Yalnızca sözcüğün tamamı eşleşir ("on" ile "ona" karışmasın diye).
export const SAYI_SOZCUKLERI = [
  "tl", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "yirmi", "otuz",
  "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan", "yüz", "bin", "milyon", "yarım",
];

// Ürün sözlüğüyle aynı harflerle başlayan ama ürün olmayan sözcükler.
export const URUN_SANILMAYANLAR = ["pastane", "açmadan", "açmak", "açmay", "açmaz", "açmış"];

// Kısa ürün adlarında ("çay", "kek") yalnızca bu eklerle gelen biçimler ürün sayılır;
// böylece "çayır" çay, "kekik" kek sanılmaz.
export const KISA_SOZCUK_EKLERI = [
  "", "lar", "ler", "ı", "i", "u", "ü", "ın", "in", "un", "ün", "a", "e", "ya", "ye", "da", "de",
  "ta", "te", "la", "le", "yla", "yle", "ımız", "imiz", "umuz", "ümüz", "ımızı", "imizi",
  "ımızla", "imizle", "ını", "ini", "unu", "ünü", "cı", "ci", "çı", "çi",
];

// Metinde geçip girdide olmayan ürünü yakalamak için sık ürünler.
// Not: "kola" (kolay), "pişi" (pişirdik), "su" (sunar) gibi başka sözcüklerin
// başına denk gelen kısa adlar bilerek yok; yanlış ret üretirler.
export const URUN_SOZLUGU = {
  kafe: [
    "kahve", "çay", "latte", "espresso", "americano", "kapuçino", "cappuccino", "mocha",
    "salep", "sahlep", "limonata", "kek", "kurabiye", "cheesecake", "brownie", "tiramisu",
    "pasta", "sütlaç", "kazandibi", "profiterol", "waffle", "krep", "sandviç", "kruvasan",
    "muffin", "magnolia", "trileçe", "baklava", "künefe", "dondurma", "sufle", "makaron",
    "omlet", "menemen",
  ],
  firin: [
    "simit", "poğaça", "açma", "börek", "çörek", "ekmek", "pide", "lahmacun", "gevrek",
    "katmer", "boyoz", "bazlama", "francala", "baget", "galeta", "gözleme", "kete",
  ],
  bufe: [
    "tost", "ayran", "gazoz", "soda", "hamburger", "sosisli", "kumru", "dürüm", "kokoreç",
    "midye", "köfte", "döner", "gofret", "çikolata", "bisküvi", "cips", "meşrubat",
  ],
};
