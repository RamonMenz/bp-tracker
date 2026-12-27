import { planReminders } from './reminder-plan';

const TIMES = ['08:00', '14:00', '20:00'];
// 24/12/2026 é uma quinta-feira (5, na numeração do Android).
const at = (hour: number, minute = 0, day = 24) => new Date(2026, 11, day, hour, minute);
const keys = (measured: Date[], now: Date, times = TIMES, hasFollowUp = false) =>
  planReminders(times, measured, now, { hasFollowUp }).map(({ key }) => key);
const exceptOn = (key: string, skipped: number) =>
  [1, 2, 3, 4, 5, 6, 7].filter((weekday) => weekday !== skipped).map((weekday) => `${key}-${weekday}`);
const skipping14 = ['08:00', ...exceptOn('14:00', 5), '20:00'];

describe('lembrete seguinte a uma medição', () => {
  test('sem medição, todos repetem todos os dias', () => {
    expect(planReminders(['20:15', '08:00', '08:00', '25:00'], [], at(13))).toEqual([
      { key: '08:00', isFollowUp: false, hour: 8, minute: 0 },
      { key: '20:15', isFollowUp: false, hour: 20, minute: 15 },
    ]);
    expect(planReminders([], [at(13)], at(13))).toEqual([]);
  });

  test('é dispensado até duas horas antes, só naquele dia', () => {
    expect(keys([at(12, 0)], at(12, 0))).toEqual(skipping14);
    expect(keys([at(13, 59)], at(13, 59))).toEqual(skipping14);
    expect(keys([at(11, 59)], at(11, 59))).toEqual(TIMES);
  });

  test('volta quando o horário passa', () => {
    expect(keys([at(13)], at(13, 59))).toEqual(skipping14);
    expect(keys([at(13)], at(14))).toEqual(TIMES);
  });

  test('não é dispensado por quem mediu em resposta ao aviso anterior', () => {
    expect(keys([at(14, 0)], at(14, 0))).toEqual(TIMES);
    const close = ['08:00', '09:00'];
    expect(keys([at(8, 10)], at(8, 10), close)).toEqual(close);
    expect(keys([at(8, 30)], at(8, 30), close)).toEqual(close);
    expect(keys([at(8, 40)], at(8, 40), close)).toEqual(['08:00', ...exceptOn('09:00', 5)]);
  });

  test('atravessa a meia-noite e o fim do ano', () => {
    // Medição na quinta, 31/12; o aviso dispensado é o de sexta, 01/01.
    expect(keys([at(23, 30, 31)], at(23, 30, 31), ['00:15'])).toEqual(exceptOn('00:15', 6));
    expect(keys([at(0, 5, 25)], at(0, 6, 25), ['01:00', '23:50'])).toEqual(['01:00', '23:50']);
  });

  test('considera todas as medições recentes e ignora as futuras', () => {
    expect(keys([at(13), at(8, 5)], at(13, 5))).toEqual(skipping14);
    expect(keys([at(13)], at(12))).toEqual(TIMES);
  });
});

describe('avisar de novo', () => {
  const withFollowUp = (measured: Date[], now: Date, times = ['14:00']) => keys(measured, now, times, true);

  test('30 minutos depois de cada lembrete, inclusive na virada do dia', () => {
    expect(planReminders(['23:45'], [], at(13), { hasFollowUp: true })).toEqual([
      { key: '23:45', isFollowUp: false, hasFollowUp: true, hour: 23, minute: 45 },
      { key: '23:45-again', isFollowUp: true, hour: 0, minute: 15 },
    ]);
  });

  test('medir antes do horário dispensa os dois', () => {
    expect(withFollowUp([at(13)], at(13))).toEqual([...exceptOn('14:00', 5), ...exceptOn('14:00-again', 5)]);
    // Depois das 14:00 o app pode sincronizar de novo: o segundo aviso continua dispensado.
    expect(withFollowUp([at(12, 5)], at(14, 10))).toEqual(['14:00', ...exceptOn('14:00-again', 5)]);
  });

  test('medir em resposta ao aviso dispensa só o segundo', () => {
    expect(withFollowUp([at(14, 0)], at(14, 0))).toEqual(['14:00', ...exceptOn('14:00-again', 5)]);
    expect(withFollowUp([at(14, 29)], at(14, 29))).toEqual(['14:00', ...exceptOn('14:00-again', 5)]);
    expect(withFollowUp([at(14, 29)], at(14, 30))).toEqual(['14:00', '14:00-again']);
  });

  test('o segundo aviso dispensado pode ser o do dia seguinte', () => {
    // Lembrete de quinta às 23:45, medição às 23:50: o segundo aviso seria na sexta, 00:15.
    expect(withFollowUp([at(23, 50)], at(23, 50), ['23:45'])).toEqual(['23:45', ...exceptOn('23:45-again', 6)]);
  });

  test('não se soma a outro lembrete até 30 minutos depois', () => {
    expect(withFollowUp([], at(10), ['14:00', '14:30'])).toEqual(['14:00', '14:30', '14:30-again']);
    expect(withFollowUp([], at(10), ['14:00', '14:45'])).toEqual(['14:00', '14:00-again', '14:45', '14:45-again']);
  });
});
