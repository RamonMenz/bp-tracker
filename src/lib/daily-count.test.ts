import { countLastSevenDays } from './daily-count';

const at = (...parts: [number, number, number, number?, number?]) => ({ measuredAt: new Date(...parts) });
const summary = (readings: { measuredAt: Date }[], now: Date) =>
  countLastSevenDays(readings, now).map(({ date, count }) => [date.getDate(), count]);

test('conta por dia local, do mais antigo até hoje, sem pular dia vazio', () => {
  const now = new Date(2026, 11, 24, 15, 0);
  expect(summary([at(2026, 11, 24, 8), at(2026, 11, 24, 14), at(2026, 11, 22, 20), at(2026, 11, 18, 9)], now)).toEqual([
    [18, 1], [19, 0], [20, 0], [21, 0], [22, 1], [23, 0], [24, 2],
  ]);
});

test('bordas da meia-noite e da janela de sete dias', () => {
  const now = new Date(2026, 11, 24, 0, 1);
  expect(summary([
    at(2026, 11, 24, 0, 0), // primeiro minuto de hoje
    at(2026, 11, 23, 23, 59), // último minuto de ontem
    at(2026, 11, 18, 0, 0), // primeiro minuto da janela
    at(2026, 11, 17, 23, 59), // um minuto antes: fora
  ], now)).toEqual([[18, 1], [19, 0], [20, 0], [21, 0], [22, 0], [23, 1], [24, 1]]);
});

test('virada de mês e de ano', () => {
  expect(summary([at(2026, 11, 31, 22), at(2027, 0, 1, 7)], new Date(2027, 0, 2, 10))).toEqual([
    [27, 0], [28, 0], [29, 0], [30, 0], [31, 1], [1, 1], [2, 0],
  ]);
});

test('mais de três no dia não é cortado, e sem medições são sete zeros', () => {
  const now = new Date(2026, 11, 24, 23, 0);
  const four = [7, 12, 18, 22].map(hour => at(2026, 11, 24, hour));
  expect(countLastSevenDays(four, now).at(-1)?.count).toBe(4);
  expect(countLastSevenDays([], now).map(day => day.count)).toEqual([0, 0, 0, 0, 0, 0, 0]);
});
