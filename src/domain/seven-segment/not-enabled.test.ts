// Guarda: o decodificador de sete segmentos (H-seg v2) é CANDIDATO, fora da decisão técnica congelada
// (aguarda a orientadora: P02/P106/P048; docs/fotografia-lab.md). Desde a entrada experimental de
// homologação (docs/fotografia-produto.md), UM único módulo do produto pode importá-lo: o adaptador
// Web da fotografia, carregado sob demanda e só presente no bundle com EXPO_PUBLIC_WEB_PHOTO_ENABLED.
// A lista abaixo é EXPLÍCITA. Qualquer outro arquivo de src/ (inclusive teste), de app/ ou de
// native-modules/ que referencie src/domain/seven-segment faz esta guarda falhar. A demo isolada
// demos/web-capture continua fora do produto.
import { createHash } from 'crypto';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';

const ROOT = join(__dirname, '..', '..', '..');
const SKIP = new Set(['node_modules', 'build', '.gradle', '.cxx', '.expo', 'dist']);
const SOURCE = /\.(?:[cm]?[jt]sx?|kt|java)$/;
const IMPORT = /seven-segment/;
/** Único importador permitido no produto. Mudar esta lista exige registro no README deste diretório. */
const ALLOWED_PRODUCT_IMPORTERS = ['src/services/recognition/web-photo-hseg.web.ts'];
const PRODUCT_MODULE = /web-photo-hseg/;
/**
 * Testes autorizados a SIMULAR o decodificador (só via jest.mock/jest.requireActual, nunca import).
 * Arquivos de teste não entram no bundle. Mudar esta lista exige registro no README.
 */
const ALLOWED_TEST_MOCKS = ['src/screens/PhotoEntry.web.test.tsx'];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return SOURCE.test(name) ? [path] : [];
  });
}
const rel = (path: string) => relative(ROOT, path).split('\\').join('/');

test.each(['app', 'native-modules'])('nenhum arquivo de %s/ referencia src/domain/seven-segment nem o adaptador de fotografia', folder => {
  const offenders = sources(join(ROOT, folder))
    .filter(path => { const text = readFileSync(path, 'utf8'); return IMPORT.test(text) || PRODUCT_MODULE.test(text); })
    .map(rel);
  expect(offenders).toEqual([]);
});

test('em src/, só o adaptador e os testes das listas explícitas referenciam src/domain/seven-segment', () => {
  const own = join(ROOT, 'src', 'domain', 'seven-segment');
  const importers = sources(join(ROOT, 'src'))
    .filter(path => !path.startsWith(own) && IMPORT.test(readFileSync(path, 'utf8')))
    .map(rel);
  expect(importers).toEqual([...ALLOWED_PRODUCT_IMPORTERS, ...ALLOWED_TEST_MOCKS].sort());
});

test('os testes da lista só simulam o decodificador por jest.mock/jest.requireActual, sem import', () => {
  for (const file of ALLOWED_TEST_MOCKS) {
    const lines = readFileSync(join(ROOT, file), 'utf8').split('\n').filter(line => IMPORT.test(line));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).toMatch(/jest\.(?:mock|requireActual)\('@\/domain\/seven-segment\/decode-seven-segment'/);
  }
});

test('a guarda enxerga os arquivos que deve vigiar', () => {
  expect(sources(join(ROOT, 'app')).length).toBeGreaterThan(0);
  expect(sources(join(ROOT, 'native-modules')).length).toBeGreaterThan(0);
  for (const allowed of [...ALLOWED_PRODUCT_IMPORTERS, ...ALLOWED_TEST_MOCKS]) expect(statSync(join(ROOT, allowed)).isFile()).toBe(true);
});

// SHA-256 da staging antes da luz de apoio (8bc005a). O adaptador também contém a sessão,
// então nele a guarda congela apenas os modelos, a geometria/recorte, a captura e a decodificação.
const sha256 = (source: string) => createHash('sha256').update(source.replace(/\r\n/g, '\n')).digest('hex');

test.each([
  ['src/domain/seven-segment/decode-seven-segment.ts', '61679be28926958ea729c0f8c7d569711a94028597308b4018bc5e3b770b33d2'],
  ['src/domain/seven-segment/image-ops.ts', '409154d3d5e3d24e18894e859514b25aed9d1570d89081ddca41ebce462f76a5'],
  ['src/lib/viewfinder-geometry.ts', 'e9e7114601094355696fccc931427effb7fa8dafa3c9eb80ddb6fe71d25c07fd'],
  ['src/features/readings/assisted-reading-writer.ts', '2e3d3d48ac6f9a1b85f91d2bac43f90b7bd2503b41974ab3db87a18acba0e16e'],
  ['src/features/readings/confirmed-assisted-reading.ts', 'd1173e09234c471612ddf849f1dcdebb7d2d2a1313dab1f28fb7291406efbb05'],
])('preserva o arquivo congelado %s', (file, hash) => {
  expect(sha256(readFileSync(join(ROOT, file), 'utf8'))).toBe(hash);
});

test.each([
  ['modelos', /^export type PhotoDevice[\s\S]+?(?=^\/\*\* Mensagens fixas)/m, 'ce81f73b276db5177218cf9d60c7bf01a7b80612667a239b0c831421515913fc'],
  ['guia e recorte', /^\/\/ Geometria igual[\s\S]+?(?=^export type PhotoHsegPhase)/m, 'a647641de04f24f28c68971369e0de34b8bfe0ff58a1d5a902cbda6e658bbec3'],
  ['quadro original', /^    const capturedAtMs[\s\S]+?(?=^    closeVideo\(\))/m, '76b3e661a9a13e88e3beb8588f1fdcf6c6edc683cd477bad58c3cdb51e922a9a'],
  ['decodificação e candidatos', /^        const fields = decodeSevenSegment[\s\S]+?(?=^      \} finally)/m, '6115e8ed3a0b91004c6fb35e7b16b04be6eee06cf3e217e7a788fbd175c52301'],
])('preserva %s no adaptador de fotografia', (_section, pattern, hash) => {
  const adapter = readFileSync(join(ROOT, ALLOWED_PRODUCT_IMPORTERS[0]), 'utf8');
  expect(sha256(adapter.match(pattern)?.[0] ?? '')).toBe(hash);
});
