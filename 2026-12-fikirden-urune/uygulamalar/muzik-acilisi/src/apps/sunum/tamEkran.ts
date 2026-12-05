// Tam ekran (f tuşu). Fullscreen API ile tam ekrandayken Chrome Esc'i "tam ekrandan çık" için ayırır;
// sunumda Esc susturur. Bu yüzden tam ekrana geçince Esc Keyboard Lock ile sayfaya bırakılır
// (tam ekrandan çıkmak için f, ya da Esc'i basılı tut). Keyboard Lock yoksa sessizce geçilir.

/** Keyboard Lock API'nin kullandığımız kısmı (her tarayıcıda yok) */
interface Klavye {
  lock?: (tuslar: string[]) => Promise<void>;
  unlock?: () => void;
}

const klavye = (): Klavye | undefined => (navigator as Navigator & { keyboard?: Klavye }).keyboard;

function escKilitle() {
  try {
    void klavye()
      ?.lock?.(['Escape'])
      ?.catch(() => {});
  } catch {
    /* desteklenmiyor: Esc tam ekrandan çıkarır */
  }
}

/** Tam ekrana geçer ya da çıkar */
export function tamEkranDegistir(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else
    void document.documentElement
      .requestFullscreen()
      .then(escKilitle)
      .catch(() => {});
}

/** `fullscreenchange` olayında çağrılır: tam ekrandan çıkılınca (f, ya da basılı Esc) kilit açılır */
export function tamEkranDegisti(): void {
  if (document.fullscreenElement) return;
  try {
    klavye()?.unlock?.();
  } catch {
    /* yok say */
  }
}
