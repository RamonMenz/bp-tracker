import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AppModal } from './AppModal';
import { setNavigationBarTheme } from './navigation-bar';

let mockScheme = 'dark';
jest.mock('@/theme/useColorScheme', () => ({ useColorScheme: () => mockScheme }));
jest.mock('./navigation-bar', () => ({ setNavigationBarTheme: jest.fn() }));

test.each([['dark', true], ['light', false]])('ao abrir no tema %s, pinta a faixa dos botões conforme o app', async (scheme, isDark) => {
  mockScheme = scheme;
  await render(<AppModal testID="dialogo" visible><Text>Conteúdo</Text></AppModal>);
  await fireEvent(screen.getByTestId('dialogo'), 'show');
  expect(setNavigationBarTheme).toHaveBeenLastCalledWith(isDark);
});
