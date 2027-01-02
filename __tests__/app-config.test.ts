import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';
import { AndroidConfig, XML } from 'expo/config-plugins';
import type { ConfigPlugin, ExportedConfig, ExportedConfigWithProps } from 'expo/config-plugins';

const ROOT = join(__dirname, '..');
const PLUGIN = './tools/with-private-data.js';
// Escritos à mão, e não lidos do plugin: tirar um domínio de lá tem de reprovar aqui.
const DOMAINS = [
  'root', 'file', 'database', 'sharedpref', 'external',
  'device_root', 'device_file', 'device_database', 'device_sharedpref',
];

type Exclusions = { include?: unknown; exclude: { $: { domain: string; path: string } }[] };
type Rules = { 'data-extraction-rules': { 'cloud-backup': Exclusions[]; 'device-transfer': Exclusions[] } };

function readAppConfig(): ExpoConfig {
  const previous = { ...process.env };
  // Valores fictícios: a config só exige que existam.
  for (const name of [
    'FIREBASE_API_KEY',
    'FIREBASE_AUTH_DOMAIN',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_APP_ID',
    'FIREBASE_MESSAGING_SENDER_ID',
    'GOOGLE_WEB_CLIENT_ID',
  ]) {
    process.env[`EXPO_PUBLIC_${name}`] = 'fixture';
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { default: getAppConfig } = require('../app.config') as typeof import('../app.config');
    return getAppConfig({ config: {} } as ConfigContext);
  } finally {
    process.env = previous;
  }
}

function withPlugin(): ExportedConfig {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const plugin = require(join(ROOT, PLUGIN)) as ConfigPlugin;
  return plugin({ name: 'Aferi', slug: 'bp-tracker' }) as ExportedConfig;
}

/** Roda os dois mods do plugin como o prebuild faria, sobre um projeto Android vazio. */
async function prebuild(platformProjectRoot: string, manifest: AndroidConfig.Manifest.AndroidManifest) {
  const config = withPlugin();
  const props = <T,>(modName: string, modResults: T): ExportedConfigWithProps<T> => ({
    ...config,
    modRawConfig: config,
    modRequest: { projectRoot: ROOT, platformProjectRoot, platform: 'android', modName, introspect: false },
    modResults,
  });

  await config.mods!.android!.dangerous!(props<unknown>('dangerous', undefined));
  const result = await config.mods!.android!.manifest!(props('manifest', manifest));
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(result.modResults);
  const attributes: Record<string, string | undefined> = { ...application.$ };
  const reference = attributes['android:dataExtractionRules'] ?? '';
  const file = join(platformProjectRoot, 'app/src/main/res', `${reference.replace('@', '')}.xml`);

  return { attributes, reference, file, rules: readFileSync(file, 'utf8') };
}

function emptyManifest(): AndroidConfig.Manifest.AndroidManifest {
  return {
    manifest: {
      $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      queries: [],
      application: [{ $: { 'android:name': '.MainApplication', 'android:allowBackup': 'false' } }],
    },
  };
}

describe('dados do app fora das cópias do Android', () => {
  let platformProjectRoot: string;

  beforeEach(() => {
    platformProjectRoot = mkdtempSync(join(tmpdir(), 'aferi-private-data-'));
  });

  afterEach(() => {
    rmSync(platformProjectRoot, { recursive: true, force: true });
  });

  it('a config desliga o backup e registra o plugin', () => {
    const config = readAppConfig();

    expect(config.android?.allowBackup).toBe(false);
    expect(config.plugins).toContain(PLUGIN);
  });

  it('o manifesto aponta para o arquivo gerado, sem religar o backup', async () => {
    const { attributes, reference } = await prebuild(platformProjectRoot, emptyManifest());

    expect(reference).toBe('@xml/data_extraction_rules');
    expect(attributes['android:allowBackup']).toBe('false');
  });

  it.each(['cloud-backup', 'device-transfer'] as const)('exclui os nove domínios em %s', async (section) => {
    const { file } = await prebuild(platformProjectRoot, emptyManifest());
    const parsed = (await XML.readXMLAsync({ path: file })) as unknown as Rules;
    const sections = parsed['data-extraction-rules'][section];

    expect(sections).toHaveLength(1);
    expect(sections[0].include).toBeUndefined();
    expect(sections[0].exclude.map((entry) => entry.$.domain).sort()).toEqual([...DOMAINS].sort());
    expect(sections[0].exclude.every((entry) => entry.$.path === '.')).toBe(true);
  });

  it('gerar duas vezes dá o mesmo resultado', async () => {
    const manifest = emptyManifest();

    const first = await prebuild(platformProjectRoot, manifest);
    const second = await prebuild(platformProjectRoot, manifest);

    expect(second).toEqual(first);
  });
});
