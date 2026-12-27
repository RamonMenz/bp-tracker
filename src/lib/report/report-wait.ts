/** Até aqui o PDF sai em poucos segundos mesmo num celular lento, e os prazos são os de sempre. */
const QUICK_REPORT_READINGS = 500;

const beyondQuick = (readingCount: number) => Math.max(0, readingCount - QUICK_REPORT_READINGS);

/**
 * Prazo da preparação inteira. Num Android lento, 2.990 medições levam cerca de 30 s: com um prazo só, o
 * relatório era descartado quase pronto.
 */
export function reportTimeoutMs(readingCount: number): number {
  return 30_000 + beyondQuick(readingCount) * 25;
}

/** Quanto esperar o `expo-print` antes de outra tentativa: cedo demais, as duas disputam o aparelho. */
export function printRetryMs(readingCount: number): number {
  return 8_000 + beyondQuick(readingCount) * 10;
}
