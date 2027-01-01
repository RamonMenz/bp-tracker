import { act, fireEvent, render, screen } from '@testing-library/react-native';

import SignInScreen from '../../../app/(auth)/sign-in';

const mockSignIn = jest.fn<Promise<void>, []>();
jest.mock('@/features/auth/useSession', () => ({ useSession: () => ({ signIn: mockSignIn }) }));

const SLOW = /^O login ainda não terminou/;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('se a entrada demora, diz o que conferir, e a mensagem de falha toma o lugar do aviso', async () => {
  let fail = (_error: Error) => undefined as void;
  mockSignIn.mockReturnValueOnce(new Promise<void>((_resolve, reject) => { fail = reject; }));
  await render(<SignInScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar com Google' }));
  await act(() => jest.advanceTimersByTimeAsync(9_000));
  expect(screen.queryByText(SLOW)).toBeNull();
  await act(() => jest.advanceTimersByTimeAsync(1_000));
  expect(screen.getByText(SLOW)).toBeOnTheScreen();

  await act(async () => { fail(new Error('Falha sintética.')); });
  expect(screen.getByText('Falha sintética.')).toBeOnTheScreen();
  expect(screen.queryByText(SLOW)).toBeNull();
});
