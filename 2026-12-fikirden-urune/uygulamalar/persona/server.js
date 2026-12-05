// Persona sunucusu: uygulamayı sabit portta başlatır.
import { uygulamaOlustur } from "./src/uygulama.js";

const PORT = 5304;
const DEMO = process.env.PERSONA_DEMO === "1";
const sunucu = uygulamaOlustur();

sunucu.on("error", (hata) => {
  if (hata.code === "EADDRINUSE") {
    console.log(DEMO
      ? `Persona zaten açık (normal modda). Demo modu için önce diğer Persona penceresini kapat, sonra bunu tekrar başlat.`
      : `Persona zaten açık: http://localhost:${PORT} (bu pencereyi kapatabilirsin).`);
    process.exit(0);
  }
  throw hata;
});

sunucu.listen(PORT, "127.0.0.1", () => {
  console.log(`Persona hazır: http://localhost:${PORT}${DEMO ? "  (demo modu)" : ""}`);
});
