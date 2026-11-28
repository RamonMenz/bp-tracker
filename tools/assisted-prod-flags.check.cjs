const ASSISTED_FLAG = /^EXPO_PUBLIC_.*_(VOICE|PHOTO)_ENABLED$/;

function isProduction(env) {
  return env.VERCEL_ENV === 'production' || env.EAS_BUILD_PROFILE === 'production';
}

function assertAssistedProductionFlags(env) {
  if (!isProduction(env) || env.ASSISTED_ENTRY_PRODUCTION_ACK === 'homologacao') return;

  const enabled = Object.keys(env).filter(name => ASSISTED_FLAG.test(name) && env[name] === 'true');
  if (enabled.length) {
    throw new Error(`Entrada assistida em produção exige ASSISTED_ENTRY_PRODUCTION_ACK=homologacao: ${enabled.join(', ')}`);
  }
}

module.exports = { assertAssistedProductionFlags };

if (require.main === module && isProduction(process.env)) {
  // O export também usa NODE_ENV=production e carrega os arquivos .env do projeto.
  require('@expo/env').loadProjectEnv(process.cwd(), { mode: 'production', silent: true });
  assertAssistedProductionFlags(process.env);
}
