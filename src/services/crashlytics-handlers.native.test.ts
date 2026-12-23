import path from 'node:path';

const mockCreateNativeErrorObj = jest.fn();
const mockSetGlobalErrorHandler = jest.fn();
const mockSetOnUnhandledPromiseRejectionHandler = jest.fn();

jest.mock('../../node_modules/@react-native-firebase/crashlytics/dist/module/handlers.js', () => ({
  createNativeErrorObj: mockCreateNativeErrorObj,
  setGlobalErrorHandler: mockSetGlobalErrorHandler,
  setOnUnhandledPromiseRejectionHandler: mockSetOnUnhandledPromiseRejectionHandler,
}));

jest.mock('expo/metro-config', () => ({ getDefaultConfig: () => ({ resolver: {} }) }));
jest.mock('nativewind/metro', () => ({ withNativeWind: (config: unknown) => config }));

type ResolveRequest = (
  context: { originModulePath: string },
  moduleName: string,
  platform: string,
) => { type: string; filePath: string };

type Handlers = {
  createNativeErrorObj: unknown;
  setGlobalErrorHandler: (native: object) => void;
  setOnUnhandledPromiseRejectionHandler: (native: object) => void;
};

it.each(['android', 'ios'])('o Metro desativa as instalações globais do Crashlytics no %s', (platform) => {
  const sdkEntry = require.resolve('@react-native-firebase/crashlytics');
  const { resolver } = jest.requireActual<{ resolver: { resolveRequest: ResolveRequest } }>('../../metro.config');
  const resolved = resolver.resolveRequest({ originModulePath: sdkEntry }, './handlers.js', platform);
  const handlers = jest.requireActual<Handlers>(resolved.filePath);

  expect(resolved).toEqual({
    type: 'sourceFile',
    filePath: path.resolve(__dirname, '../../tools/crashlytics/handlers.js'),
  });
  expect(handlers.createNativeErrorObj).toBe(mockCreateNativeErrorObj);

  const native = { logPromise: jest.fn(), recordErrorPromise: jest.fn(), crashWithStackPromise: jest.fn() };
  handlers.setGlobalErrorHandler(native);
  handlers.setOnUnhandledPromiseRejectionHandler(native);

  expect(mockSetGlobalErrorHandler).not.toHaveBeenCalled();
  expect(mockSetOnUnhandledPromiseRejectionHandler).not.toHaveBeenCalled();
  expect(native.logPromise).not.toHaveBeenCalled();
  expect(native.recordErrorPromise).not.toHaveBeenCalled();
  expect(native.crashWithStackPromise).not.toHaveBeenCalled();
});
