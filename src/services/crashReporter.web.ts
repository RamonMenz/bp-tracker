/**
 * Coletor de erro em produção na WEB, via `@sentry/browser`.
 *
 * Por que Sentry e não o mesmo coletor do nativo: `@react-native-firebase/crashlytics` é módulo
 * NATIVO — não existe build web dele, e o Firebase JS SDK que este app usa não expõe Crashlytics.
 * O produto simplesmente não tem SDK web, então a paridade com `crashReporter.native.ts` só é
 * alcançável com um coletor de terceiros.
 *
 * Por que `@sentry/browser` e não `@sentry/react`: não há Error Boundary nem instrumentação de
 * componente sendo pedida — toda captura de erro do app passa por `logError` dentro de `try/catch`
 * explícito (CLAUDE.md §4.3), nunca por um boundary. O SDK vanilla entrega o mesmo resultado sem
 * as integrações React que o app não usa, com menos peso no bundle web. E não é
 * `@sentry/react-native` porque o nativo já tem Crashlytics funcionando — trocar de coletor lá
 * está fora de escopo.
 *
 * LGPD (CLAUDE.md §4.4): Sentry é um processador de dados a mais recebendo stack traces de um app
 * de saúde. As opções de privacidade passadas a `Sentry.init` NÃO são ajuste opcional — são parte
 * do que torna essa integração aceitável. O `context` que chega aqui já vem sanitizado por
 * `logError` (chaves de PII e de dado de medição são removidas lá), e este adapter nunca
 * identifica o usuário: não há `Sentry.setUser` em ponto nenhum, mesma paridade do lado nativo.
 */
import type { ErrorEvent } from '@sentry/browser';
import Constants from 'expo-constants';

import { logError, type CrashReporter } from '@/lib/logger';
import { toError } from '@/lib/toError';

import { loadSentry } from './loadSentry';

type SentrySdk = typeof import('@sentry/browser');

const extra = Constants.expoConfig?.extra as { sentry?: { dsn?: string } } | undefined;

/**
 * Nome da integração de rastreio de SESSÃO, ligada por padrão em `Sentry.init` — filtrá-la é o
 * `autoSessionTracking: false` das versões antigas do SDK, opção que deixou de existir a partir do
 * v9. Sessão é telemetria contínua (usuário ativo, "crash free rate"): não é o que esta
 * integração pede, e vale a mesma regra das outras opções — quanto menos sai do dispositivo,
 * melhor.
 */
const SESSION_INTEGRATION_NAME = 'BrowserSession';

/**
 * Integração de breadcrumbs automáticos do navegador. Por padrão (verificado em @sentry/browser
 * 10.70.0) ela liga `dom`, `console`, `fetch`, `xhr`, `history` e `sentry`, e cada uma carrega
 * conteúdo da interface: `dom` serializa `aria-label`/`name`/`title`/`alt`/`id`/`class` do alvo do
 * clique ou da tecla — e as linhas do Histórico têm rótulos como "128 por 82"; `console` junta os
 * argumentos de `console.*`; `fetch`/`xhr` guardam a URL; `history` guarda as rotas de origem e
 * destino; `sentry` copia a mensagem da exceção. Todos acompanham QUALQUER erro enviado.
 *
 * DESLIGAR em vez de filtrar: o app não consome breadcrumb nenhum para diagnosticar (todo erro
 * chega com `scope` + stack via `logError`), e sanitizar seis fontes de texto livre por lista de
 * padrões é frágil — um rótulo novo na interface voltaria a vazar sem ninguém perceber. Quem não
 * é coletado não precisa ser limpo.
 */
const BREADCRUMBS_INTEGRATION_NAME = 'Breadcrumbs';

/** Texto no lugar da mensagem da exceção: o tipo e o stack bastam para agrupar e diagnosticar. */
const REDACTED_MESSAGE = '[mensagem removida por privacidade]';

/**
 * Última barreira antes do envio: reduz o evento ao essencial (tags de scope, tipo e stack do erro,
 * `extra` já sanitizado por `logError`). Mensagem de erro não é sanitizada em lugar nenhum a
 * montante — pode vir de um SDK de terceiros com valor de campo, e-mail ou observação dentro
 * (ver ressalva em `logError`) —, e `request` (URL, referrer) pode carregar query com dado.
 * Cobre também erros capturados fora de `logError`, como o `onerror` global do navegador.
 */
function stripSensitiveFields(event: ErrorEvent): ErrorEvent {
  delete event.breadcrumbs;
  delete event.request;
  delete event.user;
  delete event.message;
  delete event.logentry;

  for (const exception of event.exception?.values ?? []) {
    exception.value = REDACTED_MESSAGE;
  }

  return event;
}

/**
 * Memoiza o SDK já inicializado — mesmo desenho de `crashReporter.native.ts`. Guarda a promessa, e
 * não o SDK: dois erros seguidos esperam o mesmo download e o mesmo `init`.
 *
 * O SDK é baixado só no primeiro erro: ele é cerca de 1/5 do código da Web, e quase nenhuma
 * abertura do app tem erro para relatar. Pelo mesmo motivo a inicialização não fica no topo do
 * módulo, onde rodaria só por alguém importar este arquivo.
 */
let client: Promise<SentrySdk | null> | null = null;

function getSentryClient(): Promise<SentrySdk | null> {
  if (client !== null) {
    return client;
  }

  const dsn = extra?.sentry?.dsn;

  if (dsn === undefined || dsn === '') {
    // Marcado ANTES do `logError`, e não depois: em produção `logError` entrega justamente a este
    // reporter, que chamaria `getSentryClient()` de novo — com a promessa já guardada, essa segunda
    // entrada sai na primeira linha em vez de recursar.
    client = Promise.resolve(null);
    // Sem DSN não há para onde mandar: não inicializa e segue sem coletor, do mesmo jeito que o
    // App Check segue sem atestação quando a site key falta. Derrubar o app por causa disso — ou
    // repetir o aviso a cada erro reportado — seria pior que o ponto cego.
    logError('crashReporter.web.init', new Error('Sentry DSN ausente'));
    return client;
  }

  client = loadSentry().then(
    (sentry) => {
      initSentry(sentry, dsn);
      return sentry;
    },
    () => {
      // Sem rede não dá para baixar o SDK (nem daria para enviar o erro): o próximo erro tenta de novo.
      client = null;
      return null;
    },
  );

  return client;
}

function initSentry(sentry: SentrySdk, dsn: string): void {
  sentry.init({
    dsn,
    // Nada de IP, cookie ou header capturado automaticamente pelo SDK.
    sendDefaultPii: false,
    // Sem tracing de performance: não é o que esta integração pede, e é custo e dado a mais saindo
    // do dispositivo do usuário.
    tracesSampleRate: 0,
    integrations: (defaults) =>
      defaults.filter(
        (integration) =>
          integration.name !== SESSION_INTEGRATION_NAME &&
          integration.name !== BREADCRUMBS_INTEGRATION_NAME,
      ),
    // Segunda camada: se algum caminho ainda chamar `addBreadcrumb`, o descarte é incondicional.
    beforeBreadcrumb: () => null,
    beforeSend: stripSensitiveFields,
  });
}

export const crashReporter: CrashReporter = {
  recordError(scope, error, context) {
    void report(scope, error, context);
  },
};

async function report(scope: string, error: unknown, context: Record<string, unknown>): Promise<void> {
  try {
    // Antes da espera: o stack de um valor que não é `Error` nasce aqui.
    const reported = toError(error);
    const sentry = await getSentryClient();

    if (sentry === null) {
      return;
    }

    // `scope` como TAG: é o que agrupa e filtra os erros no painel por origem ("readings.add",
    // "appCheck.init") em vez de por mensagem, que varia demais — mesmo papel do `jsErrorName`
    // no lado nativo. O `context` vai como `extra` sem passar por sanitização de novo: quem
    // chamou já passou por `logError`, que é o dono dessa regra (CLAUDE.md §4.5).
    sentry.captureException(reported, { tags: { scope }, extra: context });
  } catch {
    // Engolir aqui é deliberado, e este é o único ponto do app onde isso se justifica apesar do
    // CLAUDE.md §4.5 ("todo catch faz algo"): as duas saídas normais estão fechadas — chamar
    // `logError` recursaria de volta para este mesmo reporter, e `console` é proibido fora de
    // `logger.ts`. Quem chamou `logError` já estava tratando uma falha; falhar ao REPORTAR essa
    // falha não pode derrubar o app do usuário por cima disso.
  }
}
