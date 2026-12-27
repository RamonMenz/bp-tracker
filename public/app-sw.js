// Deixa a Web abrir sem internet: guarda no navegador os arquivos do app, e só eles. Nenhuma medição,
// conta ou resposta do Firebase passa por aqui; o que não é tratado abaixo segue direto para a rede.
//
// É .js e fica em public/ pelos mesmos motivos do firebase-messaging-sw.js: vai como está para a raiz do
// domínio. Registrado por src/services/registerAppShell.web.ts. Para desligá-lo, publique neste mesmo
// endereço um service worker que apague os caches e chame `self.registration.unregister()`: só remover o
// arquivo deixaria o antigo valendo em quem já abriu o app.

const CACHE = 'aferi-app';
const PAGE = '/';
const STATIC = '/_expo/static/';
/** Sinal fraco: depois disto vale a página guardada, e a nova fica para a próxima abertura. */
const PAGE_WAIT_MS = 3000;

const isFrom = (response, type) => response.ok && !response.redirected && (response.headers.get('content-type') ?? '').includes(type);

/** Guarda uma página nova só depois dos arquivos que ela pede: pela metade, o app não abriria sem rede. */
async function keepPage(response) {
  if (!isFrom(response, 'text/html')) return;
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const saved = await cache.match(PAGE);
  if (saved && (await saved.text()) === html) return;

  const previous = await cache.keys();
  const needed = [...new Set(html.match(/\/_expo\/static\/[^"']+/g) ?? [])];
  await cache.addAll(needed);
  await cache.put(PAGE, response);
  // Os da versão anterior saem; os baixados enquanto isso, como o gráfico, ficam.
  const isOld = ({ url }) => new URL(url).pathname.startsWith(STATIC) && !needed.includes(new URL(url).pathname);
  await Promise.all(previous.filter(isOld).map((request) => cache.delete(request)));
}

/** A rede tem prioridade, para uma versão nova valer já nesta abertura. */
async function openPage(event) {
  const network = fetch(event.request);
  event.waitUntil(network.then((response) => keepPage(response.clone())).catch(() => undefined));

  const saved = await caches.match(PAGE).catch(() => undefined);
  if (!saved) return network;
  return Promise.race([
    network.then((response) => (response.status >= 500 ? saved : response), () => saved),
    new Promise((resolve) => { setTimeout(() => resolve(saved), PAGE_WAIT_MS); }),
  ]);
}

/** O nome desses arquivos muda com o conteúdo: o guardado nunca fica velho. */
async function openStatic(event) {
  const saved = await caches.match(event.request).catch(() => undefined);
  if (saved) return saved;
  const response = await fetch(event.request);
  // Um arquivo que não existe mais pode voltar como a página do app.
  if (response.ok && !isFrom(response, 'text/html')) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => undefined));
  }
  return response;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch(PAGE, { cache: 'no-cache' }).then(keepPage));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { origin, pathname } = new URL(event.request.url);
  if (event.request.method !== 'GET' || origin !== self.location.origin) return;
  // Endereço com extensão é arquivo, como a política de privacidade, e não uma tela do app.
  if (event.request.mode === 'navigate' && !/\.\w+$/.test(pathname)) event.respondWith(openPage(event));
  else if (pathname.startsWith(STATIC)) event.respondWith(openStatic(event));
});
