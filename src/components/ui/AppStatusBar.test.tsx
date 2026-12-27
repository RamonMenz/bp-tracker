import { act, cleanup, render } from '@testing-library/react-native';
import { StatusBar } from 'react-native';

import { AppStatusBar } from './AppStatusBar';
import { setNavigationBarTheme } from './navigation-bar';

jest.mock('./navigation-bar', () => ({ setNavigationBarTheme: jest.fn(async () => undefined) }));

describe('AppStatusBar', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    // Antes de voltar ao relógio real: o StatusBar cancela, ao sair, um temporizador do simulado.
    await cleanup();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('refaz o pedido passando pelo valor contrário e termina no do tema atual', async () => {
    const setBarStyle = jest.spyOn(StatusBar, 'setBarStyle');
    const { rerender } = await render(<AppStatusBar isDark={false} />);
    await rerender(<AppStatusBar isDark />);
    await act(async () => jest.advanceTimersByTime(5000));

    expect(setBarStyle.mock.calls).toEqual([['dark-content'], ['light-content']]);
  });

  it('avisa a faixa dos botões na troca de tema, e de novo quando a troca termina', async () => {
    const { rerender } = await render(<AppStatusBar isDark={false} />);
    jest.mocked(setNavigationBarTheme).mockClear();
    await rerender(<AppStatusBar isDark />);
    expect(jest.mocked(setNavigationBarTheme).mock.calls).toEqual([[true]]);
    await act(async () => jest.advanceTimersByTime(5000));
    expect(jest.mocked(setNavigationBarTheme).mock.calls).toEqual([[true], [true]]);
  });
});
