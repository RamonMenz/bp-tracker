// Metro do e2e Web: a config do produto com três arquivos trocados, só para apontar o SDK aos
// emuladores e simular o login do Google (ver README.md). Usado via EXPO_OVERRIDE_METRO_CONFIG,
// apenas por e2e.mjs; o export do produto nunca passa por aqui.
const path = require('node:path');

const config = require('../../metro.config.js');

const root = path.resolve(__dirname, '../..');
const REPLACEMENTS = new Map([
  ['src/services/firebase/firebase.web.ts', 'firebase-emulator.ts'],
  ['src/features/auth/signInWithGoogle.web.ts', 'google-emulator.ts'],
  ['src/features/auth/reauthenticateWithGoogle.web.ts', 'google-emulator.ts'],
].map(([original, fake]) => [path.join(root, original), path.join(__dirname, fake)]));
// Sem cache de transformação: a config fictícia fica embutida nos módulos e não pode sobrar para um
// export do produto, nem a do produto entrar neste.
config.cacheStores = [];

const productResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolution = productResolveRequest(context, moduleName, platform);
  // Os substitutos importam o arquivo real; só os imports do produto são trocados.
  if (resolution.type !== 'sourceFile' || context.originModulePath.startsWith(__dirname + path.sep)) return resolution;
  const filePath = REPLACEMENTS.get(resolution.filePath);
  return filePath ? { type: 'sourceFile', filePath } : resolution;
};

module.exports = config;
