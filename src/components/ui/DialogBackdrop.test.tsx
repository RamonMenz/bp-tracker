import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { DialogBackdrop, OPENING_MS } from './DialogBackdrop';

afterEach(() => jest.useRealTimers());

test('a janela recém-aberta fica com o toque, e depois o deixa chegar aos botões', async () => {
  jest.useFakeTimers();
  await render(<DialogBackdrop><Text>Conteúdo</Text></DialogBackdrop>);
  const [backdrop] = screen.container.queryAll(({ props }) => props.onStartShouldSetResponderCapture !== undefined);
  const takesTouch = () => backdrop.props.onStartShouldSetResponderCapture();

  await act(() => { jest.advanceTimersByTime(OPENING_MS - 1); });
  expect(takesTouch()).toBe(true);
  await act(() => { jest.advanceTimersByTime(1); });
  expect(takesTouch()).toBe(false);
});
