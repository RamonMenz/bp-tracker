/* global __dirname */
const path = require('node:path');
const base = require('../../tailwind.config');

module.exports = {
  ...base,
  // Paths absolutos: o Tailwind roda a partir deste harness isolado.
  content: [path.join(__dirname, '../../src/**/*.{ts,tsx}'), path.join(__dirname, '../../app/**/*.{ts,tsx}'), path.join(__dirname, '*.tsx')],
};
