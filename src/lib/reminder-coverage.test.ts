import { findCoveredReminder } from './reminder-coverage';

const TIMES = ['08:00', '14:00', '20:00'];
const at = (hour: number, minute = 0, day = 24) => new Date(2026, 11, day, hour, minute);
const covered = (measured: Date, now = measured, times = TIMES) => findCoveredReminder(times, [measured], now);

test('medição até duas horas antes cobre o lembrete seguinte', () => {
  expect(covered(at(12, 0))).toEqual({ time: '14:00', date: at(14) });
  expect(covered(at(13, 59))).toEqual({ time: '14:00', date: at(14) });
  expect(covered(at(11, 59))).toBeNull();
});

test('medição no horário ou depois responde ao lembrete que já tocou', () => {
  expect(covered(at(14, 0))).toBeNull();
  expect(covered(at(14, 20))).toBeNull();
});

test('com horários próximos, vale o lembrete mais perto da medição', () => {
  const times = ['08:00', '09:00'];
  expect(covered(at(8, 10), undefined, times)).toBeNull();
  expect(covered(at(8, 30), undefined, times)).toBeNull();
  expect(covered(at(8, 40), undefined, times)).toEqual({ time: '09:00', date: at(9) });
});

test('deixa de valer quando o horário passa', () => {
  expect(covered(at(13), at(13, 59))).toEqual({ time: '14:00', date: at(14) });
  expect(covered(at(13), at(14))).toBeNull();
});

test('atravessa a meia-noite, o fim do mês e o do ano', () => {
  expect(covered(at(23, 30, 31), undefined, ['00:15'])).toEqual({ time: '00:15', date: new Date(2027, 0, 1, 0, 15) });
  // O aviso de 23:50 é o mais próximo da medição feita 5 minutos depois dele.
  expect(covered(at(0, 5, 25), at(0, 6, 25), ['23:50', '01:00'])).toBeNull();
});

test('não considera medição futura nem lista vazia', () => {
  expect(covered(at(13), at(12))).toBeNull();
  expect(findCoveredReminder(TIMES, [], at(13))).toBeNull();
  expect(findCoveredReminder([], [at(13)], at(13))).toBeNull();
});

test('procura entre todas as medições recentes', () => {
  expect(findCoveredReminder(TIMES, [at(8, 5), at(13)], at(13, 5))).toEqual({ time: '14:00', date: at(14) });
});
