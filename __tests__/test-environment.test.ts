import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

// Escrito à mão, e não lido do .firebaserc: trocar o projeto de produção lá tem de reprovar aqui.
const PRODUCTION = 'bp-tracker-92558';
const TEST_PACKAGE = 'com.ramonmenz.bptracker.teste';
const TEST_SHA1 = '5e8f16062ea3cd2c4a0d547876baa6f38cabf625';

function readAppConfig(env: Record<string, string>): ExpoConfig {
  const previous = process.env;
  process.env = {
    ...previous,
    EXPO_PUBLIC_FIREBASE_API_KEY: 'fixture',
    EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'fixture.invalid',
    EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'demo-aferi-teste',
    EXPO_PUBLIC_FIREBASE_APP_ID: 'fixture',
    EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: 'fixture',
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'fixture',
    ...env,
  };

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { default: getAppConfig } = require('../app.config') as typeof import('../app.config');
    return getAppConfig({ config: {} } as ConfigContext);
  } finally {
    process.env = previous;
  }
}

describe('trava entre homologação e produção', () => {
  it.each([
    ['a prévia da Vercel', { VERCEL_ENV: 'preview' }],
    ['o APK de teste', { APP_VARIANT: 'teste' }],
  ])('%s não compila com o banco de produção', (_name, env) => {
    expect(() => readAppConfig({ ...env, EXPO_PUBLIC_FIREBASE_PROJECT_ID: PRODUCTION })).toThrow(
      'não pode usar o projeto Firebase de produção',
    );
    expect(() => readAppConfig(env)).not.toThrow();
  });

  it('o site de produção só compila com o banco de produção', () => {
    expect(() => readAppConfig({ VERCEL_ENV: 'production' })).toThrow(PRODUCTION);
    expect(() =>
      readAppConfig({ VERCEL_ENV: 'production', EXPO_PUBLIC_FIREBASE_PROJECT_ID: PRODUCTION }),
    ).not.toThrow();
  });

  it('o APK atual, que é o de uso diário, continua compilando com o banco de produção', () => {
    const config = readAppConfig({
      EAS_BUILD_PROFILE: 'standalone-teste',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID: PRODUCTION,
    });

    expect(config.name).toBe('Aferi');
    expect(config.scheme).toBe('bptracker');
    expect(config.android?.package).toBe('com.ramonmenz.bptracker');
  });
});

describe('"Teste Aferi"', () => {
  it('é outro app no celular, com as mesmas proteções', () => {
    const app = readAppConfig({});
    const testApp = readAppConfig({ APP_VARIANT: 'teste' });

    expect(testApp.name).toBe('Teste Aferi');
    expect(testApp.scheme).toBe('bptracker-teste');
    expect(testApp.android?.package).toBe(TEST_PACKAGE);
    expect(testApp.android?.adaptiveIcon?.backgroundColor).not.toBe(app.android?.adaptiveIcon?.backgroundColor);
    expect(testApp.android?.allowBackup).toBe(false);
    expect(testApp.android?.permissions).toEqual(app.android?.permissions);
    expect(testApp.plugins).toEqual(app.plugins);
  });
});

describe('variáveis tiradas do google-services.json', () => {
  type GoogleServicesEnv = {
    readGoogleServices: (file: string) => unknown;
    toFirebaseEnv: (googleServices: unknown) => Record<string, string>;
  };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { readGoogleServices, toFirebaseEnv } = require('../tools/google-services-env.cjs') as GoogleServicesEnv;

  const androidClient = {
    client_id: 'android.apps.googleusercontent.com',
    client_type: 1,
    android_info: { package_name: TEST_PACKAGE, certificate_hash: TEST_SHA1 },
  };
  const webClient = { client_id: 'web.apps.googleusercontent.com', client_type: 3 };
  const googleServices = (packageName: string, oauthClients: unknown[]) => ({
    project_info: { project_id: 'aferi-teste', project_number: '1234567890' },
    client: [
      {
        client_info: {
          mobilesdk_app_id: '1:1234567890:android:0',
          android_client_info: { package_name: packageName },
        },
        oauth_client: oauthClients,
        api_key: [{ current_key: 'fixture-api-key' }],
      },
    ],
  });

  it('bastam para o app.config.ts', () => {
    const env = toFirebaseEnv(googleServices(TEST_PACKAGE, [androidClient, webClient]));

    expect(env).toEqual({
      EXPO_PUBLIC_FIREBASE_API_KEY: 'fixture-api-key',
      EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'aferi-teste.firebaseapp.com',
      EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'aferi-teste',
      EXPO_PUBLIC_FIREBASE_APP_ID: '1:1234567890:android:0',
      EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '1234567890',
      EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'web.apps.googleusercontent.com',
    });
    expect(() => readAppConfig({ ...env, APP_VARIANT: 'teste' })).not.toThrow();
  });

  it.each([
    ['o app é outro', 'com.ramonmenz.bptracker', [androidClient, webClient], 'não tem o app Android'],
    ['falta a impressão SHA-1', TEST_PACKAGE, [webClient], 'SHA-1'],
    ['o login com o Google está desligado', TEST_PACKAGE, [androidClient], 'cliente da Web'],
  ])('param a compilação com o motivo quando %s', (_name, packageName, oauthClients, message) => {
    expect(() => toFirebaseEnv(googleServices(packageName, oauthClients))).toThrow(message);
  });

  it('um arquivo cortado não vaza o conteúdo no erro', () => {
    const folder = mkdtempSync(join(tmpdir(), 'aferi-google-services-'));
    const file = join(folder, 'google-services.json');
    writeFileSync(file, '{"api_key":"fixture-api-key"');

    try {
      expect(() => readGoogleServices(file)).toThrow(/^O google-services\.json está incompleto/);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
