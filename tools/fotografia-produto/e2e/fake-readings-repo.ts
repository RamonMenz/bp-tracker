// Repositório SIMULADO do harness e2e: registra só metadados da escrita (UID, origem e nomes dos
// campos), nunca os valores, numa variável da página. Sem Firebase, sem rede, sem armazenamento.
import type { ReadingInput } from '@/types/models';

interface E2EWrite { uid: string; source: string; keys: string[] }
const registry = globalThis as typeof globalThis & { __aferiE2E?: { writes: E2EWrite[] } };

export async function addReading(uid: string, input: ReadingInput): Promise<string> {
  registry.__aferiE2E ??= { writes: [] };
  registry.__aferiE2E.writes.push({ uid, source: input.source, keys: Object.keys(input).sort() });
  return `reading-e2e-${registry.__aferiE2E.writes.length}`;
}
