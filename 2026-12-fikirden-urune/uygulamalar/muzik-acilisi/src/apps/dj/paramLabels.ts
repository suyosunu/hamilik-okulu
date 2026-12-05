/** Kanal parametrelerinin ekranda görünen adları (DJ sayfası ve iPad kumandası) */
export const PARAM_LABELS: Record<string, string> = {
  gain: 'ses', filter: 'filtre', delay: 'delay', fm: 'FM', detune: 'detune', duck: 'duck', attack: 'atak',
};

/** Ses (gain) her zaman en sonda */
export const sortParams = (keys: string[]) => [...keys].sort((a, b) => (a === 'gain' ? 1 : b === 'gain' ? -1 : 0));
