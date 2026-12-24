// Metro do e2e Android: a config do produto com quatro arquivos trocados (ver README.md). Usado via
// EXPO_OVERRIDE_METRO_CONFIG, só por .github/workflows/android-e2e.yml.
const path = require('node:path');

const config = require('../../metro.config.js');

const root = path.resolve(__dirname, '../..');
const REPLACEMENTS = new Map([
  ['src/services/firebase/firebase.native.ts', 'firebase-emulator.ts'],
  ['src/services/firebase/appCheck.native.ts', 'app-check-off.ts'],
  ['src/features/auth/signInWithGoogle.native.ts', 'google-emulator.ts'],
  ['src/features/auth/reauthenticateWithGoogle.native.ts', 'google-emulator.ts'],
].map(([original, fake]) => [path.join(root, original), path.join(__dirname, fake)]));
// Sem cache: a config fictícia fica embutida nos módulos e não pode sobrar para outro bundle.
config.cacheStores = [];

const productResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolution = productResolveRequest
    ? productResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
  // Os substitutos importam o arquivo real; só os imports do produto são trocados.
  if (resolution.type !== 'sourceFile' || context.originModulePath.startsWith(__dirname + path.sep)) return resolution;
  const filePath = REPLACEMENTS.get(resolution.filePath);
  return filePath ? { type: 'sourceFile', filePath } : resolution;
};

module.exports = config;
