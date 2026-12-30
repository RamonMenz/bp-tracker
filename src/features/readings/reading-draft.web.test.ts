import { logError } from '@/lib/logger';

import type { ReadingDraft } from './reading-draft.web';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

const KEY = 'bp-tracker:reading-draft';
const MINUTE = 60_000;
const draft: ReadingDraft = { systolic: '128', diastolic: '8', pulse: '', note: 'sintética', chosenAt: null };

let stored: Map<string, string>;
let repo: typeof import('./reading-draft.web');

/** Uma página nova da mesma aba: o módulo recomeça, e o que está guardado fica. */
function reloadPage(): void {
  const now = Date.now();
  jest.clearAllTimers();
  jest.setSystemTime(now); // Limpar os timers também devolve o relógio do Jest ao início.
  jest.isolateModules(() => { repo = jest.requireActual('./reading-draft.web'); });
}

function stubStorage(overrides: Partial<Storage> = {}): void {
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => { stored.set(key, value); },
      removeItem: (key: string) => { stored.delete(key); },
      ...overrides,
    },
  });
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-29T12:00:00Z') });
  jest.clearAllMocks();
  stored = new Map();
  stubStorage();
  reloadPage();
});
afterEach(() => {
  jest.useRealTimers();
  Reflect.deleteProperty(globalThis, 'sessionStorage');
});

it('devolve à mesma conta o que estava digitado quando a página recarrega', () => {
  repo.saveReadingDraft('ana', draft);
  reloadPage();
  expect(repo.loadReadingDraft('ana')).toEqual(draft);
});

it('não entrega a outra conta, e apaga', () => {
  repo.saveReadingDraft('ana', draft);
  reloadPage();
  expect(repo.loadReadingDraft('bia')).toBeNull();
  expect(stored.has(KEY)).toBe(false);
});

it('com a página aberta, some 30 minutos depois da última mudança', () => {
  repo.saveReadingDraft('ana', draft);
  jest.advanceTimersByTime(20 * MINUTE);
  repo.saveReadingDraft('ana', { ...draft, diastolic: '82' });
  jest.advanceTimersByTime(30 * MINUTE - 1);
  expect(stored.has(KEY)).toBe(true);
  jest.advanceTimersByTime(1);
  expect(stored.has(KEY)).toBe(false);
});

it('com a página fechada, não volta depois de 30 minutos', () => {
  repo.saveReadingDraft('ana', draft);
  reloadPage();
  jest.setSystemTime(Date.now() + 30 * MINUTE);
  expect(repo.loadReadingDraft('ana')).toBeNull();
  expect(stored.has(KEY)).toBe(false);
});

it('recarregar sem mudar nada não renova o prazo', () => {
  repo.saveReadingDraft('ana', draft);
  jest.advanceTimersByTime(20 * MINUTE);
  reloadPage();
  repo.saveReadingDraft('ana', repo.loadReadingDraft('ana')!);
  jest.advanceTimersByTime(10 * MINUTE);
  expect(stored.has(KEY)).toBe(false);
});

it('se o relógio voltou, descarta em vez de guardar por mais tempo', () => {
  repo.saveReadingDraft('ana', draft);
  jest.setSystemTime(Date.now() - MINUTE);
  expect(repo.loadReadingDraft('ana')).toBeNull();
});

it('apagar todos os campos apaga o que estava guardado', () => {
  repo.saveReadingDraft('ana', draft);
  repo.saveReadingDraft('ana', { systolic: '', diastolic: '', pulse: '', note: '', chosenAt: null });
  expect(stored.has(KEY)).toBe(false);
});

it.each([['bia'], [null]])('ao entrar ou sair, com %s, apaga o que era de outra conta', (uid) => {
  repo.saveReadingDraft('ana', draft);
  repo.clearReadingDraftExcept('ana');
  expect(stored.has(KEY)).toBe(true);
  repo.clearReadingDraftExcept(uid);
  expect(stored.has(KEY)).toBe(false);
});

it.each([
  ['texto que não é JSON', '128 por 82'],
  ['outro formato', JSON.stringify({ uid: 'ana', changedAt: Date.now(), draft: { ...draft, systolic: 'abc' } })],
])('descarta %s, sem levar o conteúdo para o relatório de erro', (_name, text) => {
  stored.set(KEY, text);
  expect(repo.loadReadingDraft('ana')).toBeNull();
  expect(stored.has(KEY)).toBe(false);
  expect(JSON.stringify(jest.mocked(logError).mock.calls.map(([scope, error]) => [scope, String(error)]))).not.toMatch(/128|abc/);
});

it('com o armazenamento bloqueado, segue sem guardar e registra o problema uma vez só', () => {
  const blocked = () => { throw new Error('SecurityError'); };
  stubStorage({ getItem: blocked, setItem: blocked, removeItem: blocked });
  expect(repo.loadReadingDraft('ana')).toBeNull();
  repo.saveReadingDraft('ana', draft);
  repo.saveReadingDraft('ana', { ...draft, systolic: '129' });
  repo.clearReadingDraftExcept(null);
  expect(logError).toHaveBeenCalledTimes(1);
});
