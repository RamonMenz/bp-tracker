import { OBJECT_URL_REVOKE_DELAY_MS } from './download-blob';
import { saveAndShareCsv } from './file.web';

/** O ambiente do Jest não tem DOM: só o necessário para observar a ordem entre clicar e descartar o arquivo. */
const link = { href: '', download: '', rel: '', style: { display: '' }, click: jest.fn(), remove: jest.fn() };
const { createObjectURL, revokeObjectURL } = URL;

beforeEach(() => {
  jest.useFakeTimers();
  (globalThis as { document?: unknown }).document = {
    createElement: () => link,
    body: { appendChild: jest.fn(), removeChild: jest.fn() },
  };
  URL.createObjectURL = jest.fn(() => 'blob:aferi-sintetico');
  URL.revokeObjectURL = jest.fn();
});

afterEach(() => {
  jest.useRealTimers();
  delete (globalThis as { document?: unknown }).document;
  Object.assign(URL, { createObjectURL, revokeObjectURL });
});

test('o CSV continua disponível enquanto o iPhone pergunta se a pessoa quer baixar', async () => {
  await saveAndShareCsv('pressao.csv', 'Data;Hora');

  expect(link).toMatchObject({ href: 'blob:aferi-sintetico', download: 'pressao.csv' });
  expect(link.click).toHaveBeenCalledTimes(1);
  expect(URL.revokeObjectURL).not.toHaveBeenCalled();

  jest.advanceTimersByTime(OBJECT_URL_REVOKE_DELAY_MS);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:aferi-sintetico');
});
