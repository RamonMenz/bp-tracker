import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';
import { SETTLE_MS } from './useIsSettled';

const onConfirm = jest.fn();
const dialog = (props: Partial<ConfirmDialogProps> = {}) => (
  <ConfirmDialog visible title="Excluir?" message="Mensagem" confirmLabel="Excluir" isDestructive onConfirm={onConfirm} onCancel={jest.fn()} {...props} />
);
const confirm = (name = 'Excluir') => fireEvent.press(screen.getByRole('button', { name }));
const wait = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

beforeEach(() => {
  jest.useFakeTimers();
  onConfirm.mockClear();
});
afterEach(() => jest.useRealTimers());

test('o segundo toque de um toque duplo não confirma uma ação destrutiva', async () => {
  await render(dialog());
  await wait(SETTLE_MS - 1);
  await confirm();
  expect(onConfirm).not.toHaveBeenCalled();

  await wait(1);
  await confirm();
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('ao trocar de etapa com o diálogo aberto, a espera recomeça', async () => {
  const { rerender } = await render(dialog());
  await wait(SETTLE_MS);
  await rerender(dialog({ title: 'Tem certeza?', confirmLabel: 'Excluir definitivamente' }));
  await confirm('Excluir definitivamente');
  expect(onConfirm).not.toHaveBeenCalled();

  await wait(SETTLE_MS);
  await confirm('Excluir definitivamente');
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('reaberto para outra medição, com o mesmo título, também espera', async () => {
  const { rerender } = await render(dialog());
  await wait(SETTLE_MS);
  await rerender(dialog({ visible: false }));
  await rerender(dialog());
  await confirm();
  expect(onConfirm).not.toHaveBeenCalled();
});

test('uma ação que não é destrutiva responde na hora', async () => {
  await render(dialog({ isDestructive: false, confirmLabel: 'Exportar mesmo assim' }));
  await confirm('Exportar mesmo assim');
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
