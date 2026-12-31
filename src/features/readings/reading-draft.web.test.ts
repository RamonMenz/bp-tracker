import { logError } from '@/lib/logger';

import type { ReadingDraft } from './reading-draft.web';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

const KEY = 'bp-tracker:reading-draft';
const MINUTE = 60_000;
const draft: ReadingDraft = { systolic: '128', diastolic: '8', note: 'sintética' };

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
  repo.newReadingDraft.save('ana', draft);
  reloadPage();
  expect(repo.newReadingDraft.load('ana')).toEqual(draft);
});

it('não entrega a outra conta, e apaga', () => {
  repo.newReadingDraft.save('ana', draft);
  reloadPage();
  expect(repo.newReadingDraft.load('bia')).toBeNull();
  expect(stored.has(KEY)).toBe(false);
});

it('com a página aberta, some 30 minutos depois da última mudança', () => {
  repo.newReadingDraft.save('ana', draft);
  jest.advanceTimersByTime(20 * MINUTE);
  repo.newReadingDraft.save('ana', { ...draft, diastolic: '82' });
  jest.advanceTimersByTime(30 * MINUTE - 1);
  expect(stored.has(KEY)).toBe(true);
  jest.advanceTimersByTime(1);
  expect(stored.has(KEY)).toBe(false);
});

it('com a página fechada, não volta depois de 30 minutos', () => {
  repo.newReadingDraft.save('ana', draft);
  reloadPage();
  jest.setSystemTime(Date.now() + 30 * MINUTE);
  expect(repo.newReadingDraft.load('ana')).toBeNull();
  expect(stored.has(KEY)).toBe(false);
});

it('recarregar sem mudar nada não renova o prazo', () => {
  repo.newReadingDraft.save('ana', draft);
  jest.advanceTimersByTime(20 * MINUTE);
  reloadPage();
  repo.newReadingDraft.save('ana', repo.newReadingDraft.load('ana')!);
  jest.advanceTimersByTime(10 * MINUTE);
  expect(stored.has(KEY)).toBe(false);
});

it('se o relógio voltou, descarta em vez de guardar por mais tempo', () => {
  repo.newReadingDraft.save('ana', draft);
  jest.setSystemTime(Date.now() - MINUTE);
  expect(repo.newReadingDraft.load('ana')).toBeNull();
});

it('sem nada digitado, apaga o que estava guardado', () => {
  repo.newReadingDraft.save('ana', draft);
  repo.newReadingDraft.save('ana', null);
  expect(stored.has(KEY)).toBe(false);
});

it.each([['bia'], [null]])('ao entrar ou sair, com %s, apaga o que era de outra conta', (uid) => {
  repo.newReadingDraft.save('ana', draft);
  repo.clearReadingDraftsExcept('ana');
  expect(stored.has(KEY)).toBe(true);
  repo.clearReadingDraftsExcept(uid);
  expect(stored.has(KEY)).toBe(false);
});

it('nova medição, correção e segunda medição não se misturam, e sair apaga as três', () => {
  const now = Date.now();
  const correction = { readingId: 'm1', systolic: '131' };
  const second = {
    acceptedAt: now,
    first: { id: 'm2', systolic: 120, diastolic: 80, pulse: null, note: null, measuredAt: now },
    typed: { systolic: '12', diastolic: '', pulse: '' },
  };
  repo.newReadingDraft.save('ana', draft);
  repo.correctionDraft.save('ana', correction);
  repo.secondMeasurementDraft.save('ana', second, now + 10 * MINUTE);
  reloadPage();
  repo.clearReadingDraftsExcept('ana');
  expect(repo.newReadingDraft.load('ana')).toEqual(draft);
  expect(repo.correctionDraft.load('ana')).toEqual(correction);
  expect(repo.secondMeasurementDraft.load('ana')).toEqual(second);
  repo.clearReadingDraftsExcept(null);
  expect(stored.size).toBe(0);
});

it('some no prazo mesmo que, depois de recarregar, ninguém volte à tela em que foi digitado', () => {
  repo.newReadingDraft.save('ana', draft);
  reloadPage();
  repo.clearReadingDraftsExcept('ana');
  jest.advanceTimersByTime(30 * MINUTE);
  expect(stored.size).toBe(0);
});

it('a segunda medição some no prazo da sessão, contado do convite aceito, mesmo digitando', () => {
  const acceptedAt = Date.now();
  const first = { id: 'm2', systolic: 120, diastolic: 80, pulse: null, note: null, measuredAt: acceptedAt };
  const save = (systolic: string) =>
    repo.secondMeasurementDraft.save('ana', { acceptedAt, first, typed: { systolic, diastolic: '', pulse: '' } }, acceptedAt + 10 * MINUTE);
  save('12');
  jest.advanceTimersByTime(9 * MINUTE);
  save('128');
  jest.advanceTimersByTime(MINUTE);
  expect(stored.size).toBe(0);
});

it.each([
  ['texto que não é JSON', '128 por 82'],
  ['outro formato', JSON.stringify({ uid: 'ana', changedAt: Date.now(), expiresAt: Date.now() + MINUTE, draft: { ...draft, systolic: 'abc' } })],
])('descarta %s, sem levar o conteúdo para o relatório de erro', (_name, text) => {
  stored.set(KEY, text);
  expect(repo.newReadingDraft.load('ana')).toBeNull();
  expect(stored.has(KEY)).toBe(false);
  expect(JSON.stringify(jest.mocked(logError).mock.calls.map(([scope, error]) => [scope, String(error)]))).not.toMatch(/128|abc/);
});

it('com o armazenamento bloqueado, segue sem guardar e registra o problema uma vez só', () => {
  const blocked = () => { throw new Error('SecurityError'); };
  stubStorage({ getItem: blocked, setItem: blocked, removeItem: blocked });
  expect(repo.newReadingDraft.load('ana')).toBeNull();
  repo.newReadingDraft.save('ana', draft);
  repo.newReadingDraft.save('ana', { ...draft, systolic: '129' });
  repo.clearReadingDraftsExcept(null);
  expect(logError).toHaveBeenCalledTimes(1);
});
