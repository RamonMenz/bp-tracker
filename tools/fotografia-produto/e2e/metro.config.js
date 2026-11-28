// Harness e2e da fotografia EXPERIMENTAL. Única troca em relação ao produto: o repositório de
// medições vira um registrador em memória (sem Firebase, sem rede). O resto é o código real de src/.
const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const root = path.resolve(__dirname, '../../..');
const config = getDefaultConfig(__dirname);
config.watchFolders = [root];
config.resolver.nodeModulesPaths = [path.join(root, 'node_modules')];
const FAKE_REPO = path.join(__dirname, 'fake-readings-repo.ts');
const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === './readings.repo' && /assisted-reading-writer\.ts$/.test(context.originModulePath)) {
    return { type: 'sourceFile', filePath: FAKE_REPO };
  }
  return (upstreamResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};
module.exports = withNativeWind(config, { input: path.join(root, 'global.css'), configPath: path.join(__dirname, 'tailwind.config.js') });
