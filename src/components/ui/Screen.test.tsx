import { render } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/js-tabs';

import { Screen } from './Screen';

const mockSafeAreaView = jest.fn(({ children }: { edges: string[]; children: React.ReactNode }) => children);
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual<object>('react-native-safe-area-context'),
  SafeAreaView: (props: { edges: string[]; children: React.ReactNode }) => mockSafeAreaView(props),
}));

const lastEdges = () => mockSafeAreaView.mock.calls.at(-1)?.[0].edges;

test('fora das abas, o fim da tela fica acima dos botões do sistema', async () => {
  // Medido no emulador: na apresentação, "Próximo" ficava atrás deles e o toque ia para o Android.
  await render(<Screen />);
  expect(lastEdges()).toContain('bottom');
});

test('dentro das abas, a barra de abas já reserva esse espaço', async () => {
  await render(<BottomTabBarHeightContext.Provider value={100}><Screen /></BottomTabBarHeightContext.Provider>);
  expect(lastEdges()).not.toContain('bottom');
});
