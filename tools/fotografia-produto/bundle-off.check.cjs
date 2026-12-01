/* global __dirname */
// FOT-01: com EXPO_PUBLIC_WEB_PHOTO_ENABLED ausente, o export Web de produção não pode conter nada da
// fotografia EXPERIMENTAL: entrada, tela, hook, sessão de câmera, getUserMedia, leitor H-seg ou worker de OCR.
// Inspeciona o código e os mapas de origem de TODOS os chunks do Metro (inclusive assíncronos).
// `--expect-on` inverte a prova (flag ligada): os módulos da fotografia precisam aparecer, o que
// mostra que a guarda os enxerga (verificação de mutação, fora do CI).
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readdirSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const expectOn = process.argv.includes('--expect-on');
const output = mkdtempSync(path.join(tmpdir(), 'aferi-photo-off-'));
const env = {
  ...process.env,
  EXPO_NO_DOTENV: '1',
  EXPO_NO_TELEMETRY: '1',
  EXPO_OFFLINE: '1',
  EXPO_PUBLIC_FIREBASE_API_KEY: 'fixture-api-key',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'demo-aferi-photo.invalid',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'demo-aferi-photo',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:1234567890:web:0000000000000000',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '1234567890',
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: '1234567890-fixture.apps.googleusercontent.com',
};
delete env.EXPO_PUBLIC_WEB_PHOTO_ENABLED;
// A voz também fica fora: o export precisa refletir o build padrão inteiro.
delete env.EXPO_PUBLIC_WEB_VOICE_ENABLED;
if (expectOn) env.EXPO_PUBLIC_WEB_PHOTO_ENABLED = 'true';

const PHOTO_MODULES = /(PhotoEntry\.web|PhotoRegistration\.web|loadPhotoRegistration\.web|usePhotoHsegReview\.web|web-photo-hseg\.web|seven-segment[\\/][^/]+|web-photo-session\.web|web-photo-resources|web-photo-torch\.web|capture-attempt|tesseract-worker\.web|icons[\\/]flashlight(?:-off)?)\.[cm]?[tj]sx?$/;
// Worker: o bundle legado já tem `new Worker(` do Sentry (compressão do replay) e do jsPDF, fora da
// fotografia. A guarda procura os workers que a fotografia poderia trazer (OCR/Tesseract) e, nos
// source maps acima, qualquer módulo de captura.
const PHOTO_CODE = /Registrar por fotografia|Fotografia \(homologação, experimental\)|getUserMedia|safe-worker\.js|tesseract|visor-sem-digitos|um-ou-sete/i;
const TORCH_CODE = /torch-missing|torch-apply-failed|Ligar luz de apoio|Desligar luz de apoio/;

try {
  const result = spawnSync(process.execPath, [
    require.resolve('expo/bin/cli'), 'export', '-p', 'web', '--output-dir', output,
    '--source-maps', 'external', '--max-workers', '2',
  ], { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, 'A exportação Web de produção deve funcionar');

  const files = readdirSync(output, { recursive: true }).filter(file => file.endsWith('.js'));
  const bundles = files.filter(file => file.startsWith(path.join('_expo', 'static', 'js') + path.sep));
  assert.ok(bundles.length > 0, 'A exportação deve gerar os bundles Metro');

  const sources = bundles.flatMap(file => JSON.parse(readFileSync(path.join(output, file + '.map'), 'utf8')).sources);
  assert.ok(sources.some(source => /components\/bp\/ReadingForm\.tsx$/.test(source)), 'O formulário manual deve estar no bundle');
  const photoSources = sources.filter(source => PHOTO_MODULES.test(source));
  const chunks = bundles.map(file => readFileSync(path.join(output, file), 'utf8'));
  const hasPhotoCode = chunks.some(chunk => PHOTO_CODE.test(chunk));
  const hasTorchCode = chunks.some(chunk => TORCH_CODE.test(chunk));

  if (expectOn) {
    assert.ok(photoSources.some(source => /web-photo-hseg\.web\.ts$/.test(source)), 'Flag ligada: o adaptador deve estar no bundle');
    assert.ok(photoSources.some(source => /decode-seven-segment\.ts$/.test(source)), 'Flag ligada: o leitor deve estar no bundle');
    assert.ok(photoSources.some(source => /web-photo-torch\.web\.ts$/.test(source)), 'Flag ligada: a luz de apoio deve estar no bundle');
    assert.ok(hasPhotoCode, 'Flag ligada: a entrada e a câmera devem aparecer no código');
    assert.ok(hasTorchCode, 'Flag ligada: os estados da luz devem aparecer no código');
    process.stdout.write(`FOT-01 (mutação): flag ligada expõe ${photoSources.length} módulos de fotografia; a guarda os enxerga.\n`);
  } else {
    assert.deepEqual(photoSources, [], 'A flag ausente deve excluir os módulos de fotografia de todos os chunks');
    assert.equal(hasPhotoCode, false, 'A flag ausente deve excluir entrada, câmera, getUserMedia, worker e leitor do código');
    assert.equal(hasTorchCode, false, 'A flag ausente deve excluir os estados da luz do código');
    process.stdout.write('FOT-01: formulário manual no bundle Web; fotografia, câmera, luz de apoio, H-seg e worker ausentes de todos os chunks.\n');
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}
