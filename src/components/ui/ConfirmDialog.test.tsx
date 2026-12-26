import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ConfirmDialog } from './ConfirmDialog';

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
