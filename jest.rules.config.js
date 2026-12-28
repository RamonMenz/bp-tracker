// Suíte à parte de jest.config.js: tests/firestore.rules.test.ts precisa do emulador do
// Firestore rodando (porta 8080) — por isso não entra no `npm test` (que deve rodar sem infra
// externa) e ganha o script dedicado `npm run test:rules`, que sobe o emulador via
// `firebase emulators:exec` (CLAUDE.md §4.6).
//
// ⚠️ NÃO use `preset: 'jest-expo'` aqui, nem "padronize" com o jest.config.js. O setup do
// jest-expo/react-native substitui o `fetch` global por stubs, e o @firebase/rules-unit-testing
// usa `fetch` para falar com o hub do emulador. O sintoma é todos os testes falhando com
// "HTTP Error undefined when attempting to reach Emulator Hub at undefined" — mesmo com as
// rules corretas. Por isso a transformação é feita direto com babel-jest + babel-preset-expo.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
  transformIgnorePatterns: ['/node_modules/(?!(firebase|@firebase)/)'],
  // Alias `@/` do tsconfig: tests/report-readings.rules.test.ts exercita o repositório real
  // (getReadingsForReport) contra o emulador, e o repositório importa por `@/`.
  moduleNameMapper: {
    // Node não tem o banco do navegador (IndexedDB), e a variante Web abriria o Firebase real, por fora do
    // simulado em cada teste. O e2e da Web é quem exercita essa variante.
    '^@/services/firebase/local-database$': '<rootDir>/src/services/firebase/local-database.native.ts',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // Pares .native/.web: em Node vale a variante Web, que não depende de módulo nativo. O teste que
  // precisa do comportamento do Android simula o armazenamento (tests/offline-resume.rules.test.ts).
  moduleFileExtensions: ['web.ts', 'ts', 'tsx', 'js', 'mjs', 'cjs', 'jsx', 'json', 'node'],
};
