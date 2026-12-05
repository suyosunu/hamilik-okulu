// Sunumun kendi kopyası (src/core/sampleSource.ts ile aynı). Sunum DJ kodunu import etmez; bkz. spec §4.
// Davul örnek haritasının kaynağı: önce yerel klasör (internetsiz çalışır), olmazsa internet.
export const LOCAL_DRUM_MAP = '/samples/tidal-drum-machines.json';
// strudel.cc'nin de kullandığı davul makinesi örnek haritası (RolandTR909 vb.)
export const REMOTE_DRUM_MAP = 'https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json';

// Yerel harita varsa onu, yoksa uzak adresi döndürür. Hiçbir durumda hata fırlatmaz.
export async function drumMapUrl(fetchFn: typeof fetch = fetch): Promise<string> {
  try {
    const res = await fetchFn(LOCAL_DRUM_MAP, { method: 'HEAD' });
    // Vite'ın SPA yedeği olmayan dosyaya 200 + text/html döner; bu yüzden içerik türüne de bakılır.
    const tur = res.headers.get('content-type') ?? '';
    if (res.ok && !tur.includes('text/html')) return LOCAL_DRUM_MAP;
  } catch {
    // ağ/yerel hata: uzak adrese düş
  }
  return REMOTE_DRUM_MAP;
}
