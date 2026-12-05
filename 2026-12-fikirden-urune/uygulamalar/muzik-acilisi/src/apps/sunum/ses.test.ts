import { afterEach, describe, expect, test, vi } from 'vitest';
import { createSes, type StrudelApi } from './ses';
import { LOCAL_DRUM_MAP } from './ornekler';
import { baslatmaHatasiMi } from './hata';

// Sahte ses düğümü ve bağlamı: yalnızca ses.ts'nin kullandığı yöntemler
function sahteDugum(ekstra: object = {}) {
  return { connect: vi.fn(), disconnect: vi.fn(), ...ekstra };
}
function sahteParam() {
  return { value: 0, setValueAtTime(v: number) { this.value = v; } };
}
function sahteBaglam() {
  return {
    currentTime: 0,
    destination: sahteDugum(),
    createGain: () => sahteDugum({ gain: sahteParam() }),
    createDynamicsCompressor: () =>
      sahteDugum({ threshold: sahteParam(), knee: sahteParam(), ratio: sahteParam(), attack: sahteParam(), release: sahteParam() }),
    createAnalyser: () => sahteDugum({ fftSize: 2048 }),
  };
}

/** `HATA` içeren kod, strudel'deki gibi onEvalError'ı tetikler ama evaluate reject etmez. */
function sahteApi() {
  const ac = sahteBaglam();
  const destinationGain = sahteDugum();
  let onEvalError: ((e: Error) => void) | undefined;
  const api = {
    initStrudel: vi.fn(async (o: { prebake?: () => Promise<unknown>; onEvalError?: (e: Error) => void }) => {
      onEvalError = o.onEvalError;
      await o.prebake?.();
    }),
    initAudio: vi.fn(async () => {}),
    evaluate: vi.fn(async (kod: string) => {
      if (kod.includes('HATA')) onEvalError?.(new Error('bozuk kod'));
    }),
    hush: vi.fn(),
    samples: vi.fn(async () => {}),
    getAudioContext: vi.fn(() => ac),
    getSuperdoughAudioController: vi.fn(() => ({ output: { destinationGain } })),
  };
  return { api, ac, destinationGain };
}

const yerelYanit = () =>
  ({ ok: true, headers: new Headers({ 'content-type': 'application/json' }) }) as unknown as Response;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sunum sesi', () => {
  test('başlatma bir kez', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    await Promise.all([ses.cal('a'), ses.cal('b'), ses.cal('c')]);
    expect(api.initStrudel).toHaveBeenCalledTimes(1);
    expect(api.initAudio).toHaveBeenCalledTimes(1);
  });

  test('cal sırayla değerlendirir', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    await ses.cal('bir');
    await ses.cal('iki');
    await ses.cal('üç');
    expect(api.evaluate.mock.calls.map((c) => c[0])).toEqual(['bir', 'iki', 'üç']);
  });

  test('art arda istenen kodlardan yalnızca sonuncusu çalar, atlananlar hatasız biter', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    // başlatma sürerken üç hızlı basış (clicker)
    const sonuclar = await Promise.allSettled([ses.cal('bir'), ses.cal('iki'), ses.cal('üç')]);
    expect(sonuclar.map((s) => s.status)).toEqual(['fulfilled', 'fulfilled', 'fulfilled']);
    expect(api.evaluate.mock.calls.map((c) => c[0])).toEqual(['üç']);
  });

  test('caldi: yalnızca bir kod hatasız çalındıktan sonra true', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    expect(ses.caldi()).toBe(false);
    await expect(ses.cal('HATA')).rejects.toThrow();
    expect(ses.caldi()).toBe(false);
    const is = ses.cal('iyi');
    ses.sustur(); // başlamadan iptal: çalmadı
    await is;
    expect(ses.caldi()).toBe(false);
    await ses.cal('iyi');
    expect(ses.caldi()).toBe(true);
  });

  test('hatalı kod öncekini durdurmaz', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    await ses.cal('iyi');
    await expect(ses.cal('HATA')).rejects.toThrow('bozuk kod');
    expect(api.hush).not.toHaveBeenCalled();
    // sonraki doğru kod yine çalar (hata bir sonrakine taşınmaz)
    await expect(ses.cal('iyi yine')).resolves.toBeUndefined();
  });

  test('sustur hush çağırır, başlamadıysa çağırmaz', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    ses.sustur();
    expect(api.hush).not.toHaveBeenCalled();
    await ses.cal('a');
    ses.sustur();
    expect(api.hush).toHaveBeenCalledTimes(1);
  });

  test('başlatma sürerken susturulursa bekleyen kod çalmaz', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    const is = ses.cal('a');
    ses.sustur();
    await is;
    expect(api.evaluate).not.toHaveBeenCalled();
  });

  test('prebake yerel önce', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => yerelYanit()));
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    await ses.baslat();
    expect(api.samples).toHaveBeenCalledWith(LOCAL_DRUM_MAP);
  });

  test('limiter karışım ile hoparlör arasına girer, analyser limiter çıkışını dinler', async () => {
    const { api, ac, destinationGain } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    expect(ses.analyser()).toBeNull();
    expect(ses.cikis()).toBeNull();
    await ses.baslat();
    expect(destinationGain.disconnect).toHaveBeenCalledWith(ac.destination);
    const cikis = ses.cikis() as unknown as { connect: ReturnType<typeof vi.fn> };
    expect(cikis.connect).toHaveBeenCalledWith(ac.destination);
    const analyser = ses.analyser() as unknown as { fftSize: number };
    expect(analyser.fftSize).toBe(256);
    expect(cikis.connect).toHaveBeenCalledWith(analyser);
  });

  test('davul örnekleri yüklenemezse (samples hata verir) başlatma sürer, kod yine çalar', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => yerelYanit()));
    const uyari = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { api } = sahteApi();
    api.samples.mockRejectedValue(new Error('harita indirilemedi'));
    const ses = createSes(api as unknown as StrudelApi);
    await expect(ses.cal('synth')).resolves.toBeUndefined();
    expect(api.evaluate).toHaveBeenCalledWith('synth');
    expect(ses.caldi()).toBe(true);
    uyari.mockRestore();
  });

  test('sustur caldi bayrağını indirir: "şu an hatasız çalıyor" demektir', async () => {
    const { api } = sahteApi();
    const ses = createSes(api as unknown as StrudelApi);
    await ses.cal('iyi');
    expect(ses.caldi()).toBe(true);
    ses.sustur();
    expect(ses.caldi()).toBe(false);
    await ses.cal('iyi');
    expect(ses.caldi()).toBe(true);
  });

  test('başlatma hatası kod hatasından ayırt edilir (BaslatmaHatasi)', async () => {
    const { api } = sahteApi();
    api.initAudio.mockRejectedValueOnce(new Error('ses yok'));
    const ses = createSes(api as unknown as StrudelApi);
    const hata = await ses.cal('a').catch((e: unknown) => e);
    expect(baslatmaHatasiMi(hata)).toBe(true);
    const kodHatasi = await ses.cal('HATA').catch((e: unknown) => e);
    expect(baslatmaHatasiMi(kodHatasi)).toBe(false);
  });

  test('başlatma hata verirse yeniden denenebilir', async () => {
    const { api } = sahteApi();
    api.initAudio.mockRejectedValueOnce(new Error('ses yok'));
    const ses = createSes(api as unknown as StrudelApi);
    await expect(ses.cal('a')).rejects.toThrow();
    await expect(ses.cal('a')).resolves.toBeUndefined();
    expect(api.initStrudel).toHaveBeenCalledTimes(2);
  });
});
