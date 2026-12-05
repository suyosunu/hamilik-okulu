// İlanlarda sık geçen beceri ve araç adları. Kural denetimi ve "Eksiklerin" kutusu bunu kullanır.
export const BECERI_SOZLUGU = [
  "SAP", "ERP", "WMS", "Excel", "VBA", "Python", "SQL", "Power BI", "Tableau", "Minitab",
  "MATLAB", "AutoCAD", "SolidWorks", "Java", "Lean", "Six Sigma", "Kaizen", "5S", "Kanban",
  "Simülasyon", "Arena", "GAMS", "İngilizce", "Almanca", "Fransızca", "Ehliyet",
];

const ONERILER = {
  "İngilizce": "Seviyeni bir çevrimiçi sınavla ölç ve profiline ekle; mülakatta kısa bir tanıtımı İngilizce hazırla.",
  "Ehliyet": "Bu bir zorunluluksa ilana başvurmadan önce şirkete sorabilirsin.",
};

export function eksikOnerisi(terim) {
  return ONERILER[terim] ??
    `${terim} için ücretsiz bir başlangıç eğitimi bitir ve küçük bir ders projesinde kullan; sonra profiline ekle.`;
}
