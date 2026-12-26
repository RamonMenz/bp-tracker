import { hasSameTimes, slotsFromReminderTimes } from './reminder-slots';

const show = (times: string[], notificationsEnabled = true) =>
  slotsFromReminderTimes(times, notificationsEnabled).map((slot) => `${slot.time} ${slot.enabled ? 'sim' : 'não'}`);

describe('slotsFromReminderTimes', () => {
  it.each([
    [['14:00', '20:00'], ['08:00 não', '14:00 sim', '20:00 sim']],
    [['08:00', '20:00'], ['08:00 sim', '14:00 não', '20:00 sim']],
    [['08:00', '14:00'], ['08:00 sim', '14:00 sim', '20:00 não']],
    [['20:00'], ['08:00 não', '14:00 não', '20:00 sim']],
    [['21:30', '07:15'], ['07:15 sim', '14:00 não', '21:30 sim']],
    [['20:00', '21:00', '22:00'], ['20:00 sim', '21:00 sim', '22:00 sim']],
    [['14:00', '14:15'], ['08:00 não', '14:00 sim', '14:15 sim']],
  ])('%j volta a cada período', (times, expected) => {
    expect(show(times)).toEqual(expected);
  });

  it('o horário desligado nunca repete um ligado', () => {
    const quarters = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);
    for (const a of quarters) {
      for (const b of quarters) {
        const slots = slotsFromReminderTimes(a === b ? [a] : [a, b], true);
        const on = slots.filter((slot) => slot.enabled).map((slot) => slot.time);
        expect(slots.some((slot) => !slot.enabled && on.includes(slot.time))).toBe(false);
      }
    }
  });

  it('sem horários, oferece os três a quem nunca configurou e diz a verdade a quem ligou os avisos', () => {
    expect(show([], false)).toEqual(['08:00 sim', '14:00 sim', '20:00 sim']);
    expect(show([], true)).toEqual(['08:00 não', '14:00 não', '20:00 não']);
  });
});

it('compara só os horários ligados', () => {
  const [a, b] = [slotsFromReminderTimes(['08:00'], true), slotsFromReminderTimes(['08:00'], true)];
  b[1].time = '15:00';
  expect(hasSameTimes(a, b)).toBe(true);
  b[1].enabled = true;
  expect(hasSameTimes(a, b)).toBe(false);
});
