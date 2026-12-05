// Hayali örnek arkadaşlar ve hazır yanıtları (demo modu ve sahnede hızlı başlangıç için).
// Kural: her "dayanak", aynı örneğin "anlatim" metninde birebir geçer. Her önerinin kendi kartı vardır.

export const ORNEKLER = [
  {
    id: "deniz",
    ad: "Deniz",
    butce: 600,
    anlatim:
      "Deniz her sabah kahvesini kendi demliyor, mutfakta küçük bir moka potu var. " +
      "Geçen yaz birlikte Kaş'ta kamp yaptık, gece yıldızlara bakıp sabaha kadar konuştuk. " +
      "Son zamanlarda film fotoğrafçılığına merak sardı, eski bir makine buldu.",
    oneriler: [
      {
        ad: "Taze kavrulmuş kahve çekirdeği",
        neden: "Kahvesini kendi demleyen birine, yakındaki bir kavurucudan taze çekirdek çok kişisel bir jest olur.",
        dayanak: "her sabah kahvesini kendi demliyor",
        fiyatMin: 180,
        fiyatMax: 280,
        nereden: "dukkan",
        kart: {
          motif: "kahve",
          mesaj: "Her sabahın ilk yudumu gibi sıcacık bir yıl diliyorum! Demlediğin her fincanda biraz da beni hatırla.",
        },
      },
      {
        ad: "35 mm renkli film rulosu",
        neden: "Yeni merakına yakıt olur. İlk karelerini sizin için çekebilir.",
        dayanak: "film fotoğrafçılığına merak sardı",
        fiyatMin: 350,
        fiyatMax: 500,
        nereden: "dukkan",
        kart: {
          motif: "film",
          mesaj: "Yeni yaşın kare kare güzel geçsin! Çektiğin her fotoğrafta biraz ışık, biraz da biz olalım.",
        },
      },
      {
        ad: "Kaş gecesinin yıldız haritası",
        neden: "O gecenin tarihine göre gökyüzü haritasını çıkarıp bastırabilir ya da elle çizebilirsin.",
        dayanak: "gece yıldızlara bakıp sabaha kadar konuştuk",
        fiyatMin: 60,
        fiyatMax: 150,
        nereden: "kendin-yap",
        kart: {
          motif: "doga",
          mesaj: "Kaş'taki o gece gibi sabaha kadar süren sohbetlere! Gökyüzü bu yıl da hep bizi izlesin.",
        },
      },
      {
        ad: "Moka pot için yedek conta ve süzgeç",
        neden: "Küçük ama tam ona göre: en çok kullandığı eşyayı yeniler.",
        dayanak: "küçük bir moka potu var",
        fiyatMin: 120,
        fiyatMax: 180,
        nereden: "kargo",
        kart: {
          motif: "mutfak",
          mesaj: "Küçük mutfağın en büyük kahramanına, yani sana! Ocağın hiç sönmesin, kahven hiç taşmasın.",
        },
      },
      {
        ad: "Eski fotoğraf makinesine deri askı",
        neden: "Bulduğu makineyi gezerken boynunda taşıyabilir.",
        dayanak: "eski bir makine buldu",
        fiyatMin: 250,
        fiyatMax: 400,
        nereden: "kargo",
        kart: {
          motif: "sanat",
          mesaj: "Bulduğun o eski makine gibi her yıl daha değerli oluyorsun! Gittiğin her yere anılarını da taşı.",
        },
      },
    ],
  },
  {
    id: "ece",
    ad: "Ece",
    butce: 800,
    anlatim:
      "Ece bir haftadır sadece yeni aldığı plaktan bahsediyor, odası kitaplarla dolu ama rafı yok. " +
      "Sınav haftalarında hep bitki çayı içer. " +
      "Birlikte ilk konserimize gittiğimizde sesi kısılana kadar şarkı söylemişti.",
    oneriler: [
      {
        ad: "Duvara monte kitap rafı",
        neden: "Kitapları sonunda yerden kalkar. Yapı marketten bugün alınıp yarın takılabilir.",
        dayanak: "odası kitaplarla dolu ama rafı yok",
        fiyatMin: 400,
        fiyatMax: 650,
        nereden: "dukkan",
        kart: {
          motif: "kitap",
          mesaj: "Okuyacağın kitaplar, okuduklarından hep fazla olsun! Yeni yaşın sayfa sayfa güzel geçsin.",
        },
      },
      {
        ad: "Plak temizleme fırçası",
        neden: "Yeni plağını uzun yıllar korur, her çalışında seni hatırlar.",
        dayanak: "yeni aldığı plaktan bahsediyor",
        fiyatMin: 150,
        fiyatMax: 250,
        nereden: "dukkan",
        kart: {
          motif: "muzik",
          mesaj: "Bir haftadır anlattığın o plak gibi, bu yıl da hep başa sarmak isteyeceğin günlerle dolsun!",
        },
      },
      {
        ad: "Bitki çayı seçkisi ve demlik süzgeci",
        neden: "Sınav haftalarının küçük kurtarıcısı.",
        dayanak: "hep bitki çayı içer",
        fiyatMin: 200,
        fiyatMax: 350,
        nereden: "dukkan",
        kart: {
          motif: "doga",
          mesaj: "Sınav haftaları kısa, molalar uzun olsun! Yeni yaşın bir fincan çay kadar huzurlu geçsin.",
        },
      },
      {
        ad: "İlk konser biletinizin çerçevesi",
        neden: "Bileti ya da o geceden bir fotoğrafı çerçeveleyip arkasına not yazabilirsin.",
        dayanak: "ilk konserimize gittiğimizde",
        fiyatMin: 80,
        fiyatMax: 180,
        nereden: "kendin-yap",
        kart: {
          motif: "muzik",
          mesaj: "İlk konserdeki gibi sesin kısılana kadar şarkı söyleyeceğin bir yıl olsun! Nice konserlere, birlikte.",
        },
      },
    ],
  },
  {
    id: "mert",
    ad: "Mert",
    butce: 400,
    anlatim:
      "Mert her hafta sonu bisikletiyle sahil yoluna çıkıyor, geçen ay zinciri koptu ve yarı yoldan yürüyerek döndü. " +
      "Evde fesleğen ve biber yetiştiriyor. " +
      "Bizim grubun yemeklerini hep o pişirir, en sevdiği şey acılı makarna.",
    oneriler: [
      {
        ad: "Cep tamir seti ve zincir aleti",
        neden: "Bir daha yarı yoldan yürüyerek dönmesin.",
        dayanak: "geçen ay zinciri koptu",
        fiyatMin: 250,
        fiyatMax: 400,
        nereden: "dukkan",
        kart: {
          motif: "spor",
          mesaj: "Yeni yaşında yolların hep açık, zincirin hep sağlam olsun! Sahil yolunda nice kilometrelere.",
        },
      },
      {
        ad: "Pul biber ve isot seçkisi",
        neden: "Acılı makarnasına yeni tatlar katar. Baharatçıdan hemen alınır.",
        dayanak: "en sevdiği şey acılı makarna",
        fiyatMin: 100,
        fiyatMax: 200,
        nereden: "dukkan",
        kart: {
          motif: "mutfak",
          mesaj: "Grubun şefine nice yıllar! Makarnan hep acılı, sofran hep kalabalık olsun.",
        },
      },
      {
        ad: "Toprak saksı ve yeni tohumlar",
        neden: "Küçük bahçesine bir tür daha eklenir.",
        dayanak: "evde fesleğen ve biber yetiştiriyor",
        fiyatMin: 80,
        fiyatMax: 150,
        nereden: "dukkan",
        kart: {
          motif: "doga",
          mesaj: "Fesleğenlerin gibi büyü, biberlerin gibi biraz acı kal! Yeni yaşın yemyeşil geçsin.",
        },
      },
      {
        ad: "Grubun yemek defteri",
        neden: "Pişirdiği yemekleri ve o akşamlardan notları el yazısıyla bir deftere topla.",
        dayanak: "grubun yemeklerini hep o pişirir",
        fiyatMin: 50,
        fiyatMax: 120,
        nereden: "kendin-yap",
        kart: {
          motif: "mutfak",
          mesaj: "Bizi her seferinde doyuran ellere teşekkürler! Yeni yaşında masan hiç boş kalmasın.",
        },
      },
      {
        ad: "Bisiklet arka lambası",
        neden: "Sahil yolunda akşamüstü dönüşleri daha güvenli olur.",
        dayanak: "bisikletiyle sahil yoluna çıkıyor",
        fiyatMin: 150,
        fiyatMax: 300,
        nereden: "kargo",
        kart: {
          motif: "spor",
          mesaj: "Her hafta sonu sahil yolunda rüzgâr arkandan essin! Yeni yaşın ışıl ışıl geçsin.",
        },
      },
    ],
  },
];
