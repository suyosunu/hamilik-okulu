// Yapay zekâ yokken (anahtar yok, internet yok, kural ihlali) kullanılan hazır metinler.
// Kurallar: rakam yok, yalnızca girdideki ürün adları, kampanya sözcüğü yok.

const KALIPLAR = {
  kafe: [
    (a, b, d) => `Günaydın! ${d} bugün de kapısını açtı. Vitrinde ${a}${b ? `, yanında ${b}` : ""} sizi bekliyor.`,
    (a, b) => `Bugün tezgâhta ${a} var${b ? `, bir de ${b}` : ""}. Bir mola verip uğrayın, oturup sohbet edelim.`,
    (a, b, d) => `${d} mutfağından taze haber: ${a} hazır${b ? `, ${b} de az önce vitrine girdi` : ""}.`,
    (a, b) => `Güne tatlı bir başlangıç arayanlara: ${a}${b ? ` ve ${b}` : ""} bugün vitrinde. Erken gelen şanslı!`,
    (a, b, d) => `Mahallemizin köşesinde, ${d} masalarında bugün ${a}${b ? ` ile ${b}` : ""} var. Hepinizi bekleriz.`,
  ],
  firin: [
    (a, b, d) => `Fırından yeni çıktı: ${a}${b ? ` ve ${b}` : ""}. ${d} sabahın ilk saatlerinden beri çalışıyor.`,
    (a, b) => `Bugün tezgâhımızda ${a} var${b ? `; ${b} de sıcacık bekliyor` : ""}. Bitmeden uğrayın!`,
    (a, b, d) => `${d} olarak güne erkenden başladık. ${a}${b ? ` ve ${b}` : ""} vitrinde.`,
    (a, b) => `Kokusu sokağa taştı: ${a}${b ? ` ile ${b}` : ""} bugün taze taze sizi bekliyor.`,
    (a, b, d) => `Komşular, günaydın! ${d} vitrininde bugün ${a}${b ? ` ve ${b}` : ""} var.`,
  ],
  bufe: [
    (a, b, d) => `${d} açık! Bugün ${a}${b ? ` ve ${b}` : ""} hazır, yoldan geçerken uğrayın.`,
    (a, b) => `Hızlı ve lezzetli: bugün ${a}${b ? `, yanında ${b}` : ""} var.`,
    (a, b, d) => `Mahallenin büfesi ${d} bugün de yerinde. Vitrinde ${a}${b ? ` ile ${b}` : ""}.`,
    (a, b) => `Acıkan buraya! ${a}${b ? ` ve ${b}` : ""} bugün tezgâhta.`,
    (a, b, d) => `Günaydın mahalle! ${d} bugün ${a}${b ? `, ${b}` : ""} ile sizi bekliyor.`,
  ],
};

const HIKAYE = [
  (a) => `Bugün vitrinde: ${a}`,
  (a) => `${a} hazır, bekliyoruz!`,
  (a) => `Taze haber: ${a}`,
  (a) => `Günaydın! ${a} tezgâhta`,
  (a) => `Uğramadan geçmeyin: ${a}`,
];

const TUR_ETIKETI = { kafe: "#kafe", firin: "#fırın", bufe: "#büfe" };

export function etiketAdi(ad) {
  return "#" + String(ad).toLocaleLowerCase("tr").replace(/[^\p{L}]/gu, "");
}

export function sablonMetin(dukkan, urunler, gun) {
  const tur = KALIPLAR[dukkan.tur] ? dukkan.tur : "kafe";
  const kaliplar = KALIPLAR[tur];
  const g = Math.abs(Math.trunc(gun)) || 0;
  const a = urunler[0]?.ad ?? "lezzetlerimiz";
  const b = urunler[1]?.ad ?? null;
  return {
    gonderi: kaliplar[g % kaliplar.length](a, b, dukkan.ad),
    hikaye: HIKAYE[g % HIKAYE.length](a),
    etiketler: [etiketAdi(dukkan.ad), TUR_ETIKETI[tur], "#günaydın", "#mahalle"],
  };
}
