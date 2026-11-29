// Módulos SIMULADOS do harness de medição de UX (ver metro.config.js). Substituem sessão, repositório,
// listener de medições, logger e roteador. Não guardam valores: só contam escritas e origem.
import type { User } from 'firebase/auth';

import type { Reading, ReadingInput } from '@/types/models';

// ---- useSession ----
const EPOCH = { id: 1 };
const USER = { uid: 'ux-harness' } as unknown as User;
const SESSION = { user: USER, sessionEpoch: EPOCH, getSessionEpoch: () => EPOCH, isLoading: false,
  signIn: async () => undefined, signOut: async () => undefined };
// Referências estáveis: hooks reais usam estes objetos em dependências de efeito.
export function useSession() { return SESSION; }
export function SessionProvider({ children }: { children: React.ReactNode }) { return <>{children}</>; }

// ---- readings.repo ----
interface UxWrite { source: string; at: number }
const registry = globalThis as typeof globalThis & { __aferiUx?: { writes: UxWrite[] } };
export class ReadingsQueryError extends Error {}
export async function addReading(_uid: string, input: ReadingInput, onSubmitted?: () => void): Promise<string> {
  registry.__aferiUx ??= { writes: [] };
  registry.__aferiUx.writes.push({ source: input.source, at: Date.now() });
  onSubmitted?.();
  await new Promise(resolve => setTimeout(resolve, 300));
  return `reading-ux-${registry.__aferiUx.writes.length}`;
}
export async function updateReading(): Promise<void> { /* sem escrita no harness */ }
export async function deleteReading(): Promise<void> { /* sem escrita no harness */ }
export async function getAllReadings(): Promise<Reading[]> { return []; }

// ---- useReadings ----
const READINGS = { readings: [], isLoading: false, error: null };
export function useReadings() { return READINGS; }

// ---- logger ----
export const FORBIDDEN_LOG_KEY_FRAGMENTS = [] as const;
export function setCrashReporter(): void { /* sem relatório no harness */ }
export function logError(): void { /* sem log no harness */ }

// ---- services/firebase (nunca inicializado no harness) ----
export const app = {};
export const auth = {};
export const firestore = {};

// ---- expo-router ----
export function useIsFocused() { return true; }
const PARAMS = {};
const SEGMENTS: string[] = [];
const ROUTER = { push: () => undefined, replace: () => undefined, back: () => undefined, canGoBack: () => false };
export function useLocalSearchParams() { return PARAMS; }
export function useSegments() { return SEGMENTS; }
export function useRouter() { return ROUTER; }
