const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const script = require.resolve('./assisted-prod-flags.check.cjs');

function run(cwd, env) {
  const inherited = { ...process.env };
  for (const name of Object.keys(inherited)) {
    if (['VERCEL_ENV', 'EAS_BUILD_PROFILE', 'ASSISTED_ENTRY_PRODUCTION_ACK', 'EXPO_NO_DOTENV'].includes(name)
      || /^EXPO_PUBLIC_.*_(VOICE|PHOTO)_ENABLED$/.test(name)) delete inherited[name];
  }
  const result = spawnSync(process.execPath, [script], { cwd, env: { ...inherited, ...env }, stdio: 'ignore' });
  if (result.error) throw result.error;
  return result;
}

for (const [environment, flag] of [
  ['VERCEL_ENV', 'EXPO_PUBLIC_WEB_VOICE_ENABLED'],
  ['EAS_BUILD_PROFILE', 'EXPO_PUBLIC_ANDROID_PHOTO_ENABLED'],
]) {
  test(`guarda de entrada assistida em ${environment}`, () => {
    const cwd = mkdtempSync(path.join(tmpdir(), 'aferi-prod-flags-'));
    const production = { [environment]: 'production' };
    try {
      assert.equal(run(cwd, production).status, 0);
      assert.equal(run(cwd, { ...production, [flag]: 'true' }).status, 1);
      assert.equal(run(cwd, { ...production, [flag]: 'true', ASSISTED_ENTRY_PRODUCTION_ACK: 'homologacao' }).status, 0);
      assert.equal(run(cwd, { [environment]: 'preview', [flag]: 'true' }).status, 0);
      assert.equal(run(cwd, { ...production, [flag]: 'false' }).status, 0);
      assert.equal(run(cwd, { ...production, [flag]: 'true', EXPO_PUBLIC_ASSISTED_ENTRY_PRODUCTION_ACK: 'homologacao' }).status, 1);

      writeFileSync(path.join(cwd, '.env.local'), `${flag}=true\n`);
      assert.equal(run(cwd, production).status, 1);
      assert.equal(run(cwd, { ...production, [flag]: 'false' }).status, 0);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

test('configuração Expo verifica o perfil EAS a cada leitura e mantém o ACK privado', () => {
  const { getConfig } = require('@expo/config');
  const original = process.env;
  process.env = {
    EAS_BUILD_PROFILE: 'production',
    EXPO_PUBLIC_FIREBASE_API_KEY: 'fixture',
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'fixture.invalid',
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'demo-aferi-voice',
    EXPO_PUBLIC_FIREBASE_APP_ID: 'fixture',
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: 'fixture',
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'fixture',
  };
  try {
    const config = () => getConfig(process.cwd(), { isPublicConfig: true }).exp.extra;
    assert.equal(config().androidVoiceEnabled, false);
    process.env.EXPO_PUBLIC_ANDROID_VOICE_ENABLED = 'true';
    assert.throws(config, /ASSISTED_ENTRY_PRODUCTION_ACK=homologacao/);
    process.env.ASSISTED_ENTRY_PRODUCTION_ACK = 'homologacao';
    assert.equal(config().androidVoiceEnabled, true);
    assert.equal(Object.hasOwn(config(), 'ASSISTED_ENTRY_PRODUCTION_ACK'), false);
  } finally {
    process.env = original;
  }
});
