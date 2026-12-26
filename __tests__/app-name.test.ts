import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const TEXT_FILE = /\.(tsx?|js|html|json)$/;

function listFiles(path: string): string[] {
  if (!statSync(path).isDirectory()) return TEXT_FILE.test(path) ? [path] : [];
  return readdirSync(path).flatMap((name) => listFiles(join(path, name)));
}

test('o app se chama Aferi em todos os lugares: nenhum texto usa o nome antigo', () => {
  const files = ['app', 'src', 'public', 'app.config.ts'].flatMap((path) => listFiles(join(ROOT, path)));
  expect(files.length).toBeGreaterThan(100);

  const withOldName = files.filter((file) => readFileSync(file, 'utf8').includes('BP Tracker'));

  expect(withOldName.map((file) => file.slice(ROOT.length + 1))).toEqual([]);
});
