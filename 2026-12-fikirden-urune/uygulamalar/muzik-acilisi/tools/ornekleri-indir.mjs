// Davul örneklerini internetten bir kez indirir; sonra DJ aracı ve sunum internetsiz çalışır.
// Kullanım: npm run ornekler
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const UZAK_HARITA = 'https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json';
const SETLER = ['RolandTR909', 'RolandTR808', 'RolandTR707', 'LinnDrum', 'AkaiMPC60', 'OberheimDMX', 'EmuDrumulator'];
const YEREL_BASE = '/samples/tidal-drum-machines/';
const EŞZAMANLI = 8;

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const hedefKlasor = join(kok, 'public', 'samples', 'tidal-drum-machines');
const haritaDosyasi = join(kok, 'public', 'samples', 'tidal-drum-machines.json');

async function varMi(yol) {
  try {
    return (await stat(yol)).size > 0;
  } catch {
    return false;
  }
}

async function indir(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  console.log('Davul haritası indiriliyor...');
  const harita = JSON.parse((await indir(UZAK_HARITA)).toString('utf8'));
  const uzakBase = harita._base;
  if (typeof uzakBase !== 'string') throw new Error('Haritada _base alanı yok');

  // Yalnızca istenen 7 setin anahtarları (ör. RolandTR909_bd)
  const suzulmus = { _base: YEREL_BASE };
  const yollar = [];
  for (const [anahtar, deger] of Object.entries(harita)) {
    if (anahtar === '_base' || !SETLER.some((s) => anahtar.startsWith(`${s}_`))) continue;
    const liste = Array.isArray(deger) ? deger : [deger];
    suzulmus[anahtar] = deger;
    yollar.push(...liste);
  }
  const benzersiz = [...new Set(yollar)];
  if (benzersiz.length === 0) throw new Error('Seçilen setler haritada bulunamadı');

  let yeni = 0;
  let sira = 0;
  async function isci() {
    while (sira < benzersiz.length) {
      const yol = benzersiz[sira++];
      const hedef = join(hedefKlasor, ...yol.split('/'));
      if (await varMi(hedef)) continue;
      const veri = await indir(uzakBase + encodeURI(yol));
      await mkdir(dirname(hedef), { recursive: true });
      await writeFile(hedef, veri);
      yeni++;
    }
  }
  await Promise.all(Array.from({ length: EŞZAMANLI }, isci));

  await mkdir(dirname(haritaDosyasi), { recursive: true });
  await writeFile(haritaDosyasi, JSON.stringify(suzulmus, null, 2));
  console.log(`${benzersiz.length} dosya, ${yeni} yeni`);
}

main().catch((e) => {
  console.error(`Örnekler indirilemedi: ${e.message}`);
  console.error('İnternet bağlantısını kontrol edip "npm run ornekler" komutunu tekrar çalıştırın.');
  process.exit(1);
});
