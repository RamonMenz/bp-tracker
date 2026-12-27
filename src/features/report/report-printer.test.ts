import { requireNativeModule } from 'expo';

import { printHtmlToFile } from './report-printer';

jest.mock('expo', () => ({ requireNativeModule: jest.fn() }));

it('entrega o HTML e a página em pontos ao módulo do app e devolve onde ficou o PDF', async () => {
  const printToFile = jest.fn().mockResolvedValue('file:///cache/Print/a.pdf');
  jest.mocked(requireNativeModule).mockReturnValue({ printToFile });

  await expect(printHtmlToFile('<p>120</p>', 595, 842)).resolves.toBe('file:///cache/Print/a.pdf');
  expect(requireNativeModule).toHaveBeenCalledWith('AferiReportPrint');
  expect(printToFile).toHaveBeenCalledWith('<p>120</p>', 595, 842);
});
