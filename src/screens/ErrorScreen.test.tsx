import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { logError } from '@/lib/logger';

import { ErrorScreen } from './ErrorScreen';

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

test('a tela que falha dá lugar ao aviso, e tentar novamente a monta de novo', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const failure = new Error('SENTINELA-CLINICA');
  let isBroken = true;
  const Route = () => {
    if (isBroken) throw failure;
    return <Text>Tela de volta</Text>;
  };
  await renderRouter({ index: { default: Route, ErrorBoundary: ErrorScreen } });

  expect(screen.getByText(/As medições já salvas não foram afetadas/)).toBeOnTheScreen();
  expect(screen.queryByText(/SENTINELA-CLINICA/)).toBeNull();
  expect(logError).toHaveBeenCalledWith('app.render', failure);

  isBroken = false;
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByText('Tela de volta')).toBeOnTheScreen();
  consoleError.mockRestore();
});
