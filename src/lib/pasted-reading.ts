export type PastedReading =
  | { kind: 'number'; value: string }
  | { kind: 'pair'; systolic: string; diastolic: string };

const PAIR = /^\D*(\d{2,3})\s*(?:\/|x|×|por)\s*(\d{2,3})\D*$/i;
const SINGLE = /^\D*(\d{2,3})\D*$/;

/** O que há de medição num texto colado: um número só, ou um par como "120/80". Na dúvida, `null`. */
export function parsePastedReading(text: string): PastedReading | null {
  const [, systolic, diastolic] = PAIR.exec(text) ?? [];
  if (systolic && diastolic) return { kind: 'pair', systolic, diastolic };
  const value = SINGLE.exec(text)?.[1];
  return value ? { kind: 'number', value } : null;
}
