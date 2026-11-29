// Guarda: o decodificador de sete segmentos (H-seg v2) é CANDIDATO, fora da decisão técnica congelada
// (aguarda a orientadora: P02/P106/P048; docs/fotografia-lab.md). Desde a entrada experimental de
// homologação (docs/fotografia-produto.md), UM único módulo do produto pode importá-lo: o adaptador
// Web da fotografia, carregado sob demanda e só presente no bundle com EXPO_PUBLIC_WEB_PHOTO_ENABLED.
// A lista abaixo é EXPLÍCITA. Qualquer outro arquivo de src/ (inclusive teste), de app/ ou de
// native-modules/ que referencie src/domain/seven-segment faz esta guarda falhar. A demo isolada
// demos/web-capture continua fora do produto.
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
