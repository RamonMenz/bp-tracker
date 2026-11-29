// Harness de MEDIÇÃO de UX do registro (manual, fotografia e voz). Renderiza as rotas e telas REAIS
// de app/ e src/; só troca o que fala com fora: sessão, repositório e listener de medições, logger
// e o roteador. Sem Firebase, sem rede, sem persistência. Usado só por measure.mjs.
const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const root = path.resolve(__dirname, '../..');
const config = getDefaultConfig(__dirname);
config.watchFolders = [root];
config.resolver.nodeModulesPaths = [path.join(root, 'node_modules')];
const FAKES = path.join(__dirname, 'fakes.tsx');
// Arquivos reais substituídos pelos simulados (comparação pelo caminho já resolvido).
const REPLACED = [
  /src[\\/]features[\\/]auth[\\/]useSession\.tsx$/,
  /src[\\/]features[\\/]readings[\\/]readings\.repo\.ts$/,
  /src[\\/]features[\\/]readings[\\/]useReadings\.ts$/,
  /src[\\/]lib[\\/]logger\.ts$/,
  /src[\\/]services[\\/]firebase[\\/]index\.ts$/,
];
const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'expo-router') return { type: 'sourceFile', filePath: FAKES };
  const resolved = (upstreamResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
  if (resolved.type === 'sourceFile' && REPLACED.some(pattern => pattern.test(resolved.filePath))) {
    return { type: 'sourceFile', filePath: FAKES };
  }
  return resolved;
};
module.exports = withNativeWind(config, { input: path.join(root, 'global.css'), configPath: path.join(__dirname, 'tailwind.config.js') });
