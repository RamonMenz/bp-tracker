import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';
import { SETTLE_MS } from './useIsSettled';

it('deixa livres o relógio e os botões do sistema', async () => {
  await render(
    <SafeAreaInsetsContext.Provider value={{ top: 24, right: 0, bottom: 48, left: 0 }}>
      <ConfirmDialog visible title="Excluir medição?" message="Sintética" confirmLabel="Excluir" onConfirm={jest.fn()} onCancel={jest.fn()} />
    </SafeAreaInsetsContext.Provider>,
  );

  const margins = screen.container
    .queryAll(({ type }) => type === 'View')
    .map(({ props }) => StyleSheet.flatten(props.style))
    .filter((style) => style?.paddingTop === 24 && style.paddingBottom === 48);
  expect(margins).toHaveLength(1);
});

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

it('o segundo toque de um toque duplo não confirma uma ação destrutiva', async () => {
  await render(dialog());
  await wait(SETTLE_MS - 1);
  await confirm();
  expect(onConfirm).not.toHaveBeenCalled();

  await wait(1);
  await confirm();
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

it('ao trocar de etapa com o diálogo aberto, a espera recomeça', async () => {
  const { rerender } = await render(dialog());
  await wait(SETTLE_MS);
  await rerender(dialog({ title: 'Tem certeza?', confirmLabel: 'Excluir definitivamente' }));
  await confirm('Excluir definitivamente');
  expect(onConfirm).not.toHaveBeenCalled();

  await wait(SETTLE_MS);
  await confirm('Excluir definitivamente');
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

it('reaberto para outra medição, com o mesmo título, também espera', async () => {
  const { rerender } = await render(dialog());
  await wait(SETTLE_MS);
  await rerender(dialog({ visible: false }));
  await rerender(dialog());
  await confirm();
  expect(onConfirm).not.toHaveBeenCalled();
});

it('uma ação que não é destrutiva responde na hora', async () => {
  await render(dialog({ isDestructive: false, confirmLabel: 'Exportar mesmo assim' }));
  await confirm('Exportar mesmo assim');
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
