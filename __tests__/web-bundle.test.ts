import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const HEAVY_IMPORT = /from ['"]react-native-(gesture-handler|reanimated)/;

function listFiles(path: string): string[] {
  if (!statSync(path).isDirectory()) return /\.tsx?$/.test(path) && !path.includes('.test.') ? [path] : [];
  return readdirSync(path).flatMap((name) => listFiles(join(path, name)));
}

test('gestos e animações, quase 1 MB, só entram no app Android', () => {
  const importers = ['app', 'src']
    .flatMap((path) => listFiles(join(ROOT, path)))
    .filter((file) => HEAVY_IMPORT.test(readFileSync(file, 'utf8')))
    .map((file) => file.slice(ROOT.length + 1));

  // O par GestureRoot.web.tsx é o que a Web usa no lugar.
  expect(importers).toEqual(['src/components/ui/GestureRoot.tsx']);
});

test('a biblioteca do gráfico não entra no arquivo de abertura da Web', () => {
  const importers = ['app', 'src']
    .flatMap((path) => listFiles(join(ROOT, path)))
    .filter((file) => /^import (?!type).*from ['"]react-native-gifted-charts/m.test(readFileSync(file, 'utf8')))
    .map((file) => file.slice(ROOT.length + 1));

  // O par useTrendLineChart.web.ts a baixa depois que o app abre.
  expect(importers).toEqual(['src/features/readings/useTrendLineChart.ts']);
});
