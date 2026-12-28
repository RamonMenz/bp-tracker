import { computeBpFieldErrors, isUnfinishedNumber } from './reading-field-errors';

const SYSTOLIC = { min: 50, max: 300, maxLength: 3 };
const PULSE = { min: 20, max: 250, maxLength: 3 };

it.each(['1', '12', '3', '30', '0', '05'])('sistólica "%s" ainda pode ficar certa com mais um dígito', (value) => {
  expect(isUnfinishedNumber(value, SYSTOLIC)).toBe(true);
});

it.each(['', '49x', '120', '80', '31', '301', '400', '012'])('sistólica "%s" não está pela metade', (value) => {
  expect(isUnfinishedNumber(value, SYSTOLIC)).toBe(false);
});

it.each([['7', true], ['1', true], ['19', true], ['26', false], ['251', false]])('pulso "%s": %s', (value, expected) => {
  expect(isUnfinishedNumber(value, PULSE)).toBe(expected);
});

describe('pressão digitada como se fala, "12 por 8"', () => {
  const errors = (systolic: string, diastolic: string) => computeBpFieldErrors({ systolic, diastolic, pulse: '' });

  it.each([
    ['12', '8', 'Use 3 dígitos, como 120.', 'Use 2 dígitos, como 80.'],
    ['14', '10', 'Use 3 dígitos, como 140.', 'Use 3 dígitos, como 100.'],
    ['9', '6', 'Use 2 dígitos, como 90.', 'Use 2 dígitos, como 60.'],
  ])('%s por %s: diz como escrever', (systolic, diastolic, systolicMessage, diastolicMessage) => {
    expect(errors(systolic, diastolic)).toEqual({ systolic: systolicMessage, diastolic: diastolicMessage, pulse: null });
  });

  it.each([['4', '2'], ['31', '21'], ['400', '201'], ['0', '0'], ['012', '08']])('%s por %s não é esse caso: mostra a faixa', (systolic, diastolic) => {
    expect(errors(systolic, diastolic)).toMatchObject({
      systolic: 'Informe um valor entre 50 e 300.', diastolic: 'Informe um valor entre 30 e 200.',
    });
  });

  it('o pulso não se fala assim', () => {
    expect(computeBpFieldErrors({ systolic: '', diastolic: '', pulse: '7' }).pulse).toBe('Informe um valor entre 20 e 250.');
  });
});
