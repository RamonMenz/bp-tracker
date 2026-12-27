import { isUnfinishedNumber } from './reading-field-errors';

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
