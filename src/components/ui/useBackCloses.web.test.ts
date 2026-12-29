import { act, renderHook } from '@testing-library/react-native';

import { useBackCloses } from './useBackCloses.web';

class FakeWatcher {
  static open: FakeWatcher[] = [];
  onclose: (() => void) | null = null;
  constructor() { FakeWatcher.open.push(this); }
  destroy() { FakeWatcher.open = FakeWatcher.open.filter((watcher) => watcher !== this); }
  /** Como no navegador: depois de avisar, este não avisa mais. */
  back() { this.destroy(); this.onclose?.(); }
}
const globals = globalThis as { CloseWatcher?: unknown; document?: unknown };
const document = { addEventListener: jest.fn(), removeEventListener: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  FakeWatcher.open = [];
  globals.CloseWatcher = FakeWatcher;
  globals.document = document;
});
afterEach(() => { delete globals.CloseWatcher; delete globals.document; });

test('o Voltar pede para fechar o diálogo, e só enquanto ele está aberto', async () => {
  const onClose = jest.fn();
  const { rerender } = await renderHook(({ isOpen }: { isOpen: boolean }) => useBackCloses(isOpen, onClose), { initialProps: { isOpen: false } });
  expect(FakeWatcher.open).toHaveLength(0);

  await rerender({ isOpen: true });
  await act(() => FakeWatcher.open[0]!.back());
  expect(onClose).toHaveBeenCalledTimes(1);

  // O diálogo não fechou (operação em andamento): o Voltar seguinte continua sendo dele.
  expect(FakeWatcher.open).toHaveLength(1);
  await act(() => FakeWatcher.open[0]!.back());
  expect(onClose).toHaveBeenCalledTimes(2);

  await rerender({ isOpen: false });
  expect(FakeWatcher.open).toHaveLength(0);
});

test('sem a API no navegador, nada acontece', async () => {
  delete globals.CloseWatcher;
  await renderHook(() => useBackCloses(true, jest.fn()));
  expect(document.addEventListener).not.toHaveBeenCalled();
});
