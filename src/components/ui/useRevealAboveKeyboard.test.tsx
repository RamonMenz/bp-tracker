import { act, render } from '@testing-library/react-native';
import { useRef } from 'react';
import { Keyboard, type ScrollView, TextInput, type View } from 'react-native';

import { offsetToReveal, type ScrollArea } from './revealAboveKeyboard';
import { useRevealAboveKeyboard } from './useRevealAboveKeyboard';

const box = (top: number, bottom: number) => ({ top, bottom });

describe('offsetToReveal', () => {
  // Área à vista: de 100 a 700. A página já rolou 50.
  const area = box(100, 700);
  const content = box(50, 1500);

  it('rola só o que falta para o alvo aparecer, com uma folga', () => {
    expect(offsetToReveal({ area, content, target: box(800, 860), field: box(400, 460) })).toBe(50 + 160 + 16);
  });

  it('não rola se o alvo já aparece', () => {
    expect(offsetToReveal({ area, content, target: box(600, 700), field: box(400, 460) })).toBeNull();
  });

  it('perto do limite, encolhe a folga em vez de deixar o alvo escondido', () => {
    // Medidas da segunda medição no emulador, em que o botão ficava atrás do teclado.
    const popUp = { area: box(87, 534), content: box(87, 682), target: box(574, 622), field: box(235, 315) };
    expect(offsetToReveal(popUp)).toBe(100);
  });

  it('não rola se isso esconderia o campo em uso', () => {
    expect(offsetToReveal({ area, content, target: box(800, 860), field: box(300, 360) })).toBeNull();
  });
});

describe('useRevealAboveKeyboard', () => {
  const measured = (top: number, bottom: number) => ({
    measureInWindow: (done: (x: number, y: number, width: number, height: number) => void) => done(0, top, 300, bottom - top),
  });
  const scrollTo = jest.fn();
  const area = {
    scroll: { current: { getNativeScrollRef: () => measured(100, 700), scrollTo } as unknown as ScrollView },
    content: { current: measured(100, 1500) as unknown as View },
  } satisfies ScrollArea;
  let onShow: (() => void) | undefined;

  function Save({ isReady }: { isReady: boolean }) {
    useRevealAboveKeyboard(area, useRef(measured(800, 860) as unknown as View), isReady);
    return null;
  }
  const settle = () => act(() => jest.advanceTimersByTimeAsync(200));

  beforeEach(() => {
    jest.useFakeTimers();
    scrollTo.mockClear();
    onShow = undefined;
    jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(measured(400, 460) as never);
    jest.spyOn(Keyboard, 'addListener').mockImplementation((_event, listener) => {
      onShow = listener as () => void;
      return { remove: () => { onShow = undefined; } } as never;
    });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('sobe a tela quando a digitação termina com o teclado aberto, e não antes', async () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    const { rerender } = await render(<Save isReady={false} />);
    await settle();
    expect(scrollTo).not.toHaveBeenCalled();

    await rerender(<Save isReady />);
    await settle();
    expect(scrollTo).toHaveBeenCalledWith({ y: 176, animated: true });
  });

  it('com o teclado fechado, espera ele abrir', async () => {
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    await render(<Save isReady />);
    await settle();
    expect(scrollTo).not.toHaveBeenCalled();

    onShow?.();
    await settle();
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
