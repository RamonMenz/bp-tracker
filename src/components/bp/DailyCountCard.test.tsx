import { render, screen } from '@testing-library/react-native';

import { countLastSevenDays } from '@/lib/daily-count';

import { DailyCountCard } from './DailyCountCard';

// Quinta-feira, 24/12/2026.
const NOW = new Date(2026, 11, 24, 21, 0);
const reading = (day: number, hour: number) => ({ measuredAt: new Date(2026, 11, day, hour) });
const show = (...readings: { measuredAt: Date }[]) => render(<DailyCountCard days={countLastSevenDays(readings, NOW)} />);

it('mostra o dia e a semana, e o leitor de tela ouve tudo numa frase só', async () => {
  await show(reading(24, 8), reading(24, 14), reading(23, 9), reading(18, 9));
  expect(screen.getByText('Hoje: 2 de 3 medições')).toBeOnTheScreen();
  expect(screen.getByText('Últimos 7 dias: 4 medições')).toBeOnTheScreen();
  expect(screen.getByLabelText(
    'Hoje: 2 de 3 medições. Últimos 7 dias: 4 medições. sexta-feira, 1; sábado, 0; domingo, 0; segunda-feira, 0; terça-feira, 0; quarta-feira, 1; hoje, 2.',
  )).toBeOnTheScreen();
  expect(screen.getByText('sex')).toBeOnTheScreen();
  expect(screen.getByText('hoje')).toBeOnTheScreen();
});

it('acima do objetivo mostra só a quantidade; uma medição fica no singular', async () => {
  const { unmount } = await show(...[7, 12, 17, 20].map(hour => reading(24, hour)));
  expect(screen.getByText('Hoje: 4 medições')).toBeOnTheScreen();
  await unmount();
  await show(reading(20, 9));
  expect(screen.getByText('Hoje: 0 de 3 medições')).toBeOnTheScreen();
  expect(screen.getByText('Últimos 7 dias: 1 medição')).toBeOnTheScreen();
});

it.each([[[]], [[reading(24, 8)]], [[8, 12, 20].map(hour => reading(24, hour))]])(
  'nunca cobra, elogia nem fala em sequência', async (readings) => {
    const view = await show(...readings);
    expect(JSON.stringify(view.toJSON())).not.toMatch(/faltam?|parab|sequência|seguidos|esquece|meta|perd|atras|deveria|!/i);
  },
);
