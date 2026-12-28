# Registro de decisões, evidências e pendências — fonte para o relatório técnico final

Registro **corrido e cumulativo** (acrescentar ao final; não reescrever entradas antigas — corrigir
com nova entrada que referencie a anterior). Alimenta as seções de desenvolvimento, decisão
técnica rastreável, resultados, limitações e delimitação legado × ciclo do relatório técnico
final (TAP P024). Não substitui [tasks.md](../../tasks.md) (estado das TASKs) nem a
[constituição](../../constitution.md).

**Regras de escrita:** datas reais, sem retrodatação; distinguir *fato observado*, *hipótese* e
*decisão*; citar fonte verificável (arquivo, commit, PR, comando); não registrar valores de
medição, áudio, imagens, e-mails, tokens ou identificadores de contas; horas e despesas reais
permanecem **não informadas** até o autor fornecê-las; nenhuma funcionalidade é registrada como
concluída sem a evidência exigida pelas specs.

Prefixos: **D** decisão · **E** evidência · **Q** pendência acadêmica/aberta · **M** marco.
Autor da decisão = autor do projeto, salvo indicação.

---

## Decisões

### D-001 — 26/11/2026 — Pausa operacional da investigação de fotografia
- **Decisão (autor):** pausar novas capturas, ajustes experimentais e código de fotografia para
  concentrar a capacidade em voz, PDF, integração/validação e relatório.
- **Motivação:** a investigação de dígitos segmentados (PRs #64–#85) consumiu a capacidade do
  período sem entregar funcionalidade utilizável no produto; faltam 12 dias para a avaliação de
  08/12.
- **Preservado:** código, documentos, hashes de APK, cartões e checks de CI da fotografia.
- **Não significa:** conclusão, substituição pelo manual, troca de motor ou corte de escopo. A
  fotografia é irredutível no TAP (P117); o estado final depende da orientadora (Q-001, Q-002).
- **Condição de retomada:** resposta da orientadora, ou (ponto de decisão 03/12) PDF essencial e
  esqueleto do relatório prontos e vereditos de voz registrados; primeira ação possível:
  Tesseract.js nos cartões sintéticos existentes, **somente com autorização expressa do autor**.
- **Fonte:** [reavaliação](../reavaliacao-2026-11-26.md) §1 e §3.

### D-002 — 26/11/2026 — Ordem de execução: PDF e voz em paralelo
- **Decisão (autor), conforme proposta da análise:** P1 (PDF essencial na Web) e V1 (veredito de
  capacidade de voz) começam em paralelo, com dono único por branch (Claude Code: PDF; Codex:
  voz). Hipótese de previsibilidade verificada: **confirmada para o PDF**; **parcial para a voz**
  (a incerteza dominante é a disponibilidade do reconhecedor local, não o código de integração).
- **Evidência:** [reavaliação](../reavaliacao-2026-11-26.md) §2 e §6; E-004 a E-010.

### D-003 — 26/11/2026 — Homologação no ambiente de produção, com salvaguardas
- **Informação e decisão (autor):** a configuração de produção (Vercel/Firebase) teria de ser
  refeita para criar um ambiente de homologação, o que consumiria tempo considerável; o app é de
  uso exclusivo do autor; a homologação será feita no ambiente de produção.
- **Ressalva da análise:** é decisão legítima do autor, com riscos próprios: leituras de teste no
  histórico real, caminho de escrita experimental em produção e publicação das rules em produção.
- **Salvaguardas propostas (adotar ou ajustar):** (1) backend de produção com **frontend local**
  (`.env.local`; sem promover nada na Vercel); (2) **segunda conta Google de teste** para a
  homologação de voz, isolando as leituras por UID (as rules já isolam `users/{uid}`);
  (3) flag de build **desligada por padrão** para o ponto de entrada de voz; (4) publicação das
  rules em produção só por ação expressa do autor, caso a caso — nenhum agente publica rules nem
  opera produção; (5) registro no relatório de que a homologação foi feita em produção, sem
  ambiente isolado.
- **Estado de verificação:** compatibilidade das rules novas com dados reais de produção **não
  verificada** (E-014); existência/implantação da Function `onUserDelete` em produção **não
  verificada**.
- **Substitui:** a premissa de Firebase de homologação separado em
  [guia de validação](../guia-validacao-e-staging.md) §5 (documento histórico de 27/10).

### D-004 — 26/11/2026 — Ação explícita de instalação do modelo local (Web)
- **Decisão (autor, implícita ao pedir a tarefa V1 com adaptador Web):** permitir, no cliente Web
  de voz, uma ação **iniciada pelo usuário** que instala o pacote pt-BR local
  (`SpeechRecognition.install`). Nunca automática; nunca antes de `available()`; sem fallback
  remoto; a instalação de modelo estático é distinta de armazenar áudio (spec de voz §7.2).
- **Pendente:** decisão análoga para Android (`triggerModelDownload`, API 33+) somente depois do
  veredito V1b, se vier `model-missing`.

### D-005 — 26/11/2026 — Pontos de entrada assistidos atrás de flag e sob demanda
- **Decisão de projeto:** o ponto de entrada "Registrar por voz" só aparece com capacidade
  verificada **e** flag de build ligada; carrega o módulo sob demanda; o registro manual não
  depende de microfone nem de reconhecedor (VOZ-01; constituição §4).

### D-006 — 26/11/2026 — Distribuição entre agentes e regras de branch
- **Decisão:** um dono por alteração; ninguém refaz a investigação de fotografia;
  `package.json`/lock só na branch do PDF; `app/(app)/history.tsx` só no PDF;
  `app/(app)/index.tsx` só na voz; `tasks.md` só em PR de consolidação; revisão cruzada só em
  guardrails de PDF (Codex) e de confirmação/cancelamento/troca de conta na voz (Claude Code);
  nenhum agente faz push, PR ou merge sem autorização do autor.
- **Fonte:** [reavaliação](../reavaliacao-2026-11-26.md) §8; prompts em [../prompts](../prompts/).

### D-007 — 26/11/2026 — Escopo do PDF na entrega: Web implementada, Android pendente
- **Decisão (autor):** executar P1, P2 e P4 do PDF na Web antes da P3 (Android), porque a P4 não
  depende dela. A P3 depende do Dev Client do produto com `expo-print` (Q-010, sem resposta).
- **Efeito:** sem Dev Client até a avaliação de 08/12, o PDF no Android não será entregue e o
  relatório declara o alcance (Web). Trocar de biblioteca no Android seria mudança da decisão
  congelada e iria à orientadora.
- **Fonte:** [docs/pdf-relatorio.md](../pdf-relatorio.md).

### D-008 — 26/11/2026 — Worker para a geração do PDF: avaliado e não adotado
- **Fato (agente, P2):** com worker, o Metro passa a carregar um bloco de ~567 KB com o jsPDF em
  toda abertura do app, o que desfaz o ganho de carregamento sob demanda da P1.
- **Decisão:** manter a geração na thread principal com limite de 3.000 registros (recusa sem
  truncar) e prazo de 30 s para carregamento e leitura; a renderização não é interrompível.
- **Fonte:** `docs/pdf-relatorio.md` §8.2.

### D-009 — 26/11/2026 — Prévia embutida só com visualizador de PDF do navegador
- **Fato (agente, P2):** no Chromium sem visualizador, o `<iframe>` da prévia baixou o arquivo
  antes de "Salvar PDF". **Decisão:** embutir a prévia só se `navigator.pdfViewerEnabled`; nos
  demais, texto orientando a salvar. O caso com visualizador não foi exercitado (Q-011).

---

## Evidências (verificadas em 26/11/2026 por leitura; ver tabela completa na reavaliação §2)

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-001 | `staging @ 2afb60d` = remoto; `main @ 3f8220f` ancestral; 139 commits de diferença | `git rev-list --count origin/main..origin/staging` |
| E-002 | CI do PR #85 verde (App, Functions, Rules no emulador, Bridge OCR) | check-runs do PR #85 no GitHub |
| E-003 | 8 branches `claude/*` com commits fora de `staging` (4 patch-equivalentes); patch do commit extra de `docs/task-07-revisao-samsung` idêntico ao do #68 | `git branch -r --no-merged origin/staging`, `git cherry`, `git patch-id` (após `git fetch --unshallow`) |
| E-004 | PDF: zero código e zero dependências de geração no `package.json` | `package.json`; busca "pdf" em `src/` e `app/` |
| E-005 | Versões compatíveis disponíveis: `expo-print@57.0.2`; `jspdf@4.2.1`; `jspdf-autotable@5.0.9` | `npm view <pacote> version peerDependencies` |
| E-006 | O container de agente tem `pdftotext`/`pdftoppm`, Java 21, alcança npm, Maven Central e o JAR do emulador do Firestore; não alcança o Google Maven | `which`, `java -version`, `curl -I` |
| E-007 | Produto já contém tipos/schema/repositório/rules/porta de confirmação para `photo/voice`, mas nenhuma rota de `app/` os usa | `models.ts:15`, `reading.schema.ts:102`, `firestore.rules:114`; busca em `app/` |
| E-008 | Modo `recognition` com escritor só é instanciado em testes; STT real usaria `preview` | busca por `mode:` em `src/` |
| E-009 | Cliente `demos/android-voice` sem o endurecimento dos PRs #75/#76; ferramental Windows específico da fotografia | `demos/android-voice/app.json` × `demos/android-capture/`; `tools/task07/*` |
| E-010 | Adaptador Web de voz integrado sem ação de instalar modelo; módulo Android sem `triggerModelDownload` | busca `.install(` e `LocalSpeech.kt` |
| E-011 | Nenhum commit de voz desde 27/10 (`09eea48`) | `git log -- <caminhos de voz>` |
| E-012 | Legado do PDF: `getAllReadings` sem ID/cache/omitidos; `Reading` sem `id`; `computeDailyTrend` 7/30 inteiros; `file.native.ts` grava em `documentDirectory`; `file.web.ts` revoga a URL de imediato; `useExportCsv` repassa `error.message` | leitura dos arquivos citados na reavaliação §2 |
| E-013 | `staging`/`main` e histórico: 349 commits no total; 41 antes de 04/08; 171 entre 04/08 e 25/10; 137 desde 26/10; PR #1 em 28/07/2026 | `git rev-list --count --before/--after`; GitHub `list_pull_requests` |
| E-014 | Rules legadas já exigiam `source == 'manual'` desde 28/07; atuais aceitam `manual/photo/voice` e tornam `source` imutável no update; **sem registro de publicação das rules novas** | `git log -p -- firestore.rules`; `tasks.md:137` |
| E-015 | Investigação de fotografia: resultado negativo do ROI591 nas condições observadas; encerramento limitado; sem causa demonstrada | [etapa 4](../task-09-etapa-4-resultado-roi591.md), [etapa 6](../task-09-etapa-6-viabilidade-roi591.md) |
| E-016 | PRs do PDF mesclados em `staging`: [#87](https://github.com/RamonMenz/bp-tracker/pull/87) (P1), [#88](https://github.com/RamonMenz/bp-tracker/pull/88) (P2), [#89](https://github.com/RamonMenz/bp-tracker/pull/89) (P4, `a80250f`); CI do #87 e do #89 verde nos quatro jobs (App, Functions, Rules, Bridge OCR) | check-runs dos PRs no GitHub (verificado por leitura); lista de arquivos do #87: 26 arquivos, CSV e `getAllReadings` sem alteração |
| E-017 | Dependências do PDF: `jspdf` 4.2.1 e `jspdf-autotable` 5.0.9, fixadas; `luxon` já existia. `metro.config.js` devolve módulo vazio para `canvg`, `html2canvas` e `dompurify` só quando importados de dentro de `node_modules/jspdf` | `package.json`; `git diff` do #87 em `metro.config.js` |
| E-018 | Bundle Web (valores **reportados pelo agente e registrados em `docs/pdf-relatorio.md` §5 e §8.4; não reexecutados na análise**): P1 entrada +12.101 B (+3.136 B gzip), chunks sob demanda +571.110 B (+179.705 B gzip); P2 +3,9 KB gzip no total, +1,5 KB no carregamento inicial | `npx expo export -p web`, antes e depois (§5, §8.4) |
| E-019 | Testes (reportados; CI verde): 912 testes/79 suítes após a P1; 952/82 após a P2; 976/84 após a P4; `npm run test:rules` com 86 testes (7 novos do PDF-20, no job de Rules do CI) | `docs/pdf-relatorio.md` §7, §8.3, §9.3 |
| E-020 | **Defeitos reais achados pela P4, com teste que falhava antes:** (1) troca de conta A→B→A reexibia a revisão antiga com URL de prévia já revogada (vazamento entre contas); (2) rádios do diálogo do PDF sem `aria-checked` na Web | `docs/pdf-relatorio.md` §9.1 e §9.7 |
| E-021 | Rede e logs na geração (Chromium local, rede externa bloqueada): nenhuma requisição externa durante a geração; o único host externo na abertura é o reCAPTCHA do App Check, que não vem do relatório; logger em modo produção não recebeu sentinelas clínicas | `tools/pdf-relatorio/browser-check.cjs`, `report-privacy.test.ts`, §9.4 |
| E-022 | Achado de plataforma: o substituto de `TextDecoder` do Expo só aceita UTF-8, e uma dependência do jsPDF precisa de latin1; reforça manter `expo-print` no Android | `docs/pdf-relatorio.md` §3 |
| E-023 | Risco residual no legado (fora do PDF): o Sentry da Web grava o `aria-label` do elemento clicado (`dom: true`) e as linhas do Histórico contêm valores de pressão; os rádios do CSV e do tema também não têm `aria-checked` | `docs/pdf-relatorio.md` §9.4, §9.7 |
| E-024 | Correção de privacidade do Sentry Web mesclada ([#91](https://github.com/RamonMenz/bp-tracker/pull/91), 26/11/2026): integração `Breadcrumbs` desligada, `beforeBreadcrumb` descarta, `beforeSend` reduz o evento ao essencial. Causa confirmada no SDK instalado (`@sentry/browser` 10.70.0): `dom`, `console`, `fetch`, `xhr` e `history` ligados por padrão. 10 testes de privacidade com SDK real falhavam (9 de 10) antes e passam depois. **Não verificado:** chegada ao Sentry real. O diagnóstico perde a mensagem da exceção (ficam tipo, stack e `scope`) | [docs/sentry-privacidade.md](../sentry-privacidade.md) |
| E-025 | Estado do PDF após #87–#91 (valores reportados pelo agente; matriz em `docs/pdf-relatorio.md` §10): **19 de 22 critérios com evidência automatizada, 3 parciais (PDF-10, 16, 21), 0 validados em aparelho ou fluxo logado**; TASK-23 e 25 parciais (só Web), TASK-24 não iniciada, TASK-26 parcial | [docs/pdf-relatorio.md](../pdf-relatorio.md) §10 |

### Evidências verificadas em 27/11/2026

Base: `origin/staging @ 1140197` (merge do PR #93), histórico completo (`git fetch --unshallow`).
Os resultados de aparelho e navegador (E-027, E-028) são **relatos do autor transcritos** nos
documentos de voz; esta consolidação conferiu o texto registrado, **não reproduziu** os ensaios.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-026 | PR [#93](https://github.com/RamonMenz/bp-tracker/pull/93) (`feat/voz-capacidade`, Codex) mesclado em `staging` em 27/11/2026 (merge `1140197`, head `62356aa`): 10 commits, 29 arquivos, +1.368/−154. Conteúdo: listener registrado antes de `checkRecognitionSupport` (`523cf74`); cliente `demos/android-voice` com `allowBackup: false`, plugins `with-no-backup` e `with-disabled-network-inspector` e XML de backup/extração (`f8a98fe`); ferramental Windows `tools/task12/*` (build, identidade do APK, Metro) com checks no CI (`b0a5edb`); instalação explícita do pacote pt-BR na Web (`3c5a078`); `build/` ignorado no módulo de voz (`34c942d`); Tailwind próprio da demo (`dde2d50`); reutilização da permissão de microfone já concedida (`6b6db56`); documentos `task-12-voz-android.md`, `task-12-revisao-estatica.md` e `task-13-voz-web.md` (`ee22873`, `5be2488`). Sem `package.json`/lock; nenhuma rota de `app/` usa voz | `git show --stat 1140197`; GitHub `pull_request_read` (get, get_commits); `grep -rl -i voice app/` vazio |
| E-027 | **V1 Android (relato do autor):** Samsung Galaxy, Android 17/API 37, APK do cliente isolado compilado no Windows, Metro por USB na porta 8099, frases sintéticas do autor. **Observado:** candidatos corretos em pt-BR em pares completos com e sem pulso, inclusive em modo avião (Wi-Fi e dados desligados); variabilidade entre tentativas (`ambiguous-result`, tentativas sem candidato, revisão vazia); manual acessível antes do microfone e após recusa; silêncio sem candidato, com indicador apagado; fim automático; cancelamento em escuta; Home durante a escuta; confirmação só em memória, descartada ao sair. **Não observado/não verificado:** decimal, escala mista, dois pares/autocorreção, ruído e pulso isolado; variantes sem serviço, com API inferior ou sem pt-BR; demais fases de cancelamento e interrupções (tela bloqueada, rotação, ligação); TalkBack (J); rede e retenção do serviço do SO (K); causa dos cancelamentos de permissão anteriores à correção; número de tentativas não tabulado. Divergência interna: `task-12-revisao-estatica.md` ainda diz "a compilação Kotlin segue pendente", enquanto o registro da V1 relata a compilação no Windows (não corrigido aqui, fora do escopo) | [task-12-voz-android.md](../task-12-voz-android.md#resultado-da-v1-no-samsung) |
| E-028 | **V1 Web (relato do autor):** Chrome 158.0.8127.89 oficial, 64 bits, Windows, demo em `http://127.0.0.1:8100`. **Observado:** estado `downloadable` → instalação por toque explícito → nova consulta `available`; nova ação explícita produziu os candidatos sintéticos esperados; repetição com o PC desconectado da rede externa (servidor em loopback) também conferiu; indicador de microfone apagou nas duas condições. **Não observado/não verificado:** negativa de permissão na Web; cancelamento real no Chrome (só construtor falso nos testes); decimal, escala mista e dois pares; leitor de tela; rede e retenção pelo navegador; total de tentativas e resultados por frase não tabulados; **commit do ensaio não registrado**. A comparação com o Samsung é qualitativa | [task-13-voz-web.md](../task-13-voz-web.md#resultado-da-v1-no-chrome) |
| E-029 | **E-009, E-010 e E-011 superadas pelo #93** (as entradas originais ficam como registro de 26/11). E-009: o cliente de voz agora tem `allowBackup: false` e os dois plugins (`demos/android-voice/app.json:13,28-29`), e há ferramental Windows próprio da voz (`tools/task12/`) e checks `--voice` no CI. E-010 **superada em parte**: a Web chama `Speech.install(...)` (`src/services/recognition/web-voice.web.ts:171`); no Android, `triggerModelDownload` continua ausente do módulo (zero ocorrências) e a pendência Android de D-004 segue aberta. E-011: 7 commits de código/ferramentas de voz em 26–27/11 (`523cf74`…`6b6db56`) | `grep -rn triggerModelDownload native-modules/aferi-local-voice`; `git log --since=2026-10-28 -- <caminhos de voz>` |
| E-030 | `origin/main..origin/staging` = **186** commits (era 139 em E-001); `main @ 3f8220f` continua ancestral de `staging @ 1140197`; histórico de `staging` com 396 commits (E-013 registrava 349). Supera a contagem de E-001 e da [reavaliação](../reavaliacao-2026-11-26.md) §2 e §7 | `git rev-list --count origin/main..origin/staging`; `git rev-list --count origin/staging`; `git merge-base --is-ancestor` |
| E-031 | CI do PR #93 (run `45916359565`, head `62356aa`, árvore idêntica à de `staging @ 1140197`, `8514201`): **App** verde — lint, typecheck, Jest com **85 suítes e 1.001 testes: 993 aprovados e 8 pulados**, mais os checks Node/PowerShell (inclusive os novos `--voice` e `tools/task12/*`, só com simulações); **Cloud Functions** 16/16; **Security Rules** no emulador 86/86 em 2 suítes; **Bridge OCR** verde; "Vercel Preview Comments" verde (indica integração com a Vercel; nada diz sobre a branch de produção). A descrição do PR informa 846 testes/71 suítes "na branch", número não reconciliado com o CI | GitHub `get_check_runs` e `get_job_logs` dos jobs `140236434134`, `140236433829`, `140236434286`; `git rev-parse 62356aa^{tree} 1140197^{tree}` |
| E-032 | Os 8 testes pulados são, **por inferência**, os de conteúdo do PDF: `render-report-pdf.test.ts:49-50` define `describeWithPoppler = HAS_POPPLER ? describe : describe.skip`; os dois blocos (linhas 147 e 258) têm 4 + 4 `it`; `.github/workflows/ci.yml` não instala poppler; não há outro `skip` nos testes do app, das Functions nem de `tests/`. O log do Jest não lista os nomes pulados. O bloco é condicional desde a P1 (`9d60884`); a contagem pulada nos CI dos #87–#89 não foi conferida. Portanto o "CI verde" de E-016, E-019 e E-025 **não inclui** a extração de texto com `pdftotext` | `grep -rn "describe.skip" src app __tests__ tests functions/src`; `grep poppler .github/workflows/ci.yml` (vazio) |
| E-033 | O prazo de 30 s (`REPORT_PREPARATION_TIMEOUT_MS`, `useReportPdf.ts:61`) envolve só `loadPipeline()` (`:205`, import de `report-pdf-pipeline`) e a leitura `getReadingsForReport` (`:219`). `await pipeline.render(...)` (`:238`) fica fora do prazo, e é dentro de `render` que `loadPdfLibraries()` faz `import('jspdf')` e `import('jspdf-autotable')` (`report-pdf-pipeline.ts:27-28`; `render-report-pdf.ts:30-33`). **O import do jsPDF/AutoTable não está coberto pelo prazo**, ao contrário do que sugerem D-008 ("carregamento e leitura"), o comentário em `useReportPdf.ts:56-60` e a nota da TASK-25 | leitura dos arquivos citados |
| E-034 | Q-013 **confirmada por leitura**: `crashReporter.native.ts` chama `api.recordError(instance, toError(error), scope)`, e `toError` (`src/lib/toError.ts`) devolve o `Error` original sem redigir a mensagem; o contexto passa pelo sanitizador de `logError`, a mensagem não. Nada alterado | leitura dos arquivos citados |
| E-035 | No repositório: `firestore.rules:114` aceita `source in ['manual', 'photo', 'voice']`; `functions/src/index.ts:6` exporta `onUserDelete`; `vercel.json` não configura branch. **Nada no repositório nem no GitHub comprova** publicação dessas rules, implantação da Function em produção ou qual branch alimenta a Vercel de produção | leitura dos arquivos citados |

---

## Pendências acadêmicas e abertas (dependem da orientadora, salvo indicação)

| ID | Pendência | Referência TAP/spec |
|---|---|---|
| Q-001 | Estado final da fotografia (irredutível) diante do resultado negativo; carta da Etapa 6 preparada, **sem registro de envio ou resposta** | P117, P106, P048 |
| Q-002 | Priorizar voz sem a fotografia completa inverte a precedência descrita em P116 | P116 |
| Q-003 | Marco de 24/11 vencido; marco de 06/10 sem evidência (P02); nenhuma prorrogação presumida | P103, P110 |
| Q-004 | Aceite formal de P01 (`source` = origem da primeira gravação confirmada) antes de habilitar fora da homologação | [revisão](../revisao-specs.md) P01 |
| Q-005 | Data de corte do legado (PR #1 em 28/07/2026; PRs #4–#60 entre 13/08 e 08/10) e aprovação do aproveitamento | P044, P105 |
| Q-006 | Comparação mínima aceitável para o relatório (fotografia e voz); a de voz com Whisper.cpp exige corpus de áudio e não está dimensionada | P024, P106, P117 |
| Q-007 | Coleta de voz de terceiros (aprovação prévia e consentimento por escrito) | P048, P107 |
| Q-008 | TAP sem assinatura/aprovação evidenciada no arquivo recebido | P118–P129 |
| Q-009 | **(autor)** Horas, despesas e saldo do teto de R$ 300: não informados | P048, P111 |
| Q-010 | **(autor)** Existe Dev Client do produto instalável no Samsung (EAS ou build local)? Há outras contas com dados no Firebase de produção? | — |
| Q-011 | **(autor)** Validar o PDF Web com dados reais em fluxo logado (local, só leitura) e a prévia num Chrome com visualizador de PDF; informar o número de registros (limite de 3.000); impressão A4 e em cinza | PDF-03, 10, 15 |
| Q-012 | **(decisão)** Restringir o registro de cliques do Sentry na Web (valores clínicos podem chegar à telemetria; constituição §2) — correção no legado, ainda não iniciada | Constituição §2 |
| Q-013 | **(decisão)** Coletor nativo: `crashReporter.native.ts` repassa `error.message` sem filtro ao Crashlytics (mesmo vetor fechado no Web); decidir se redige a mensagem também no nativo. Não alterado | Constituição §2; [sentry-privacidade.md](../sentry-privacidade.md) |
| Q-014 | **(autor)** Quantos registros tem o histórico (limite do PDF: 3.000)? Teste do PDF Web com dados reais em fluxo logado, impressão A4/cinza e leitor de tela real continuam pendentes (ver Q-011) | PDF-03, 10, 21, 22 |

### Pendências abertas em 27/11/2026

| ID | Pendência | Referência |
|---|---|---|
| Q-015 | **(decisão)** Os 8 testes de conteúdo do PDF (`pdftotext`/`pdftoppm`) ficam pulados no CI porque o runner não tem poppler (E-032). Decidir se o CI passa a instalá-lo ou se o relatório declara que essa conferência só roda localmente. Até lá, "CI verde" não cobre o texto do PDF gerado | PDF-03, 05, 06, 09, 12; E-016, E-019, E-025 |
| Q-016 | **(autor)** A V1 de voz **não é reproduzível a partir de um commit do GitHub**: o APK registrado (`ddf7cb77…`) vem do commit local `66cc97c`, que **não existe** no repositório (`git cat-file` falha com o histórico completo; o GitHub responde "No commit found"); o APK recompilado após a correção de permissão não tem SHA-256 registrado; o ensaio no Chrome não registra o commit. Para o relatório: repetir o build a partir de um commit publicado (por exemplo, `1140197`) e registrar o hash, ou declarar o limite | E-027, E-028; [task-12](../task-12-voz-android.md#resultado-da-v1-no-samsung) |
| Q-017 | **(decisão)** O prazo de 30 s do PDF não cobre o import do jsPDF/AutoTable (E-033). Escolher entre corrigir o código (pôr o carregamento das bibliotecas dentro do prazo) e corrigir a documentação (D-008, TASK-25, `pdf-relatorio.md`). Nenhuma das duas foi feita | PDF-14, 22; D-008 |
| Q-018 | **(decisão)** Q-013 confirmada no código (E-034): o coletor nativo repassa `error.message` ao Crashlytics. A decisão de redigir continua pendente; Q-013 continua sendo a referência | Constituição §2; Q-013 |
| Q-019 | **(orientadora/autor)** Critério de privacidade da voz **sem decisão**: VOZ-13 (nenhum áudio persistido, inclusive em componentes de terceiros) e VOZ-15 (evidência de processamento local, sem armazenamento nem envio) exigem inspeção do serviço do SO e do navegador, que a V1 não fez (E-027 K, E-028). O registro da TASK-12 diz que, sem essa comprovação, o produto continua sem voz. Falta definir que evidência basta, ou aceitar o limite declarado | VOZ-13, VOZ-15; constituição §2 |
| Q-020 | **(autor)** **Desconhecido** qual branch alimenta a Vercel de produção: a configuração fica fora do repositório (E-035). Promover `staging` levaria os 186 commits de E-030 | D-003; [reavaliação](../reavaliacao-2026-11-26.md) §7 |
| Q-021 | **(autor)** Rules que aceitam `voice`/`photo` e a Function `onUserDelete` em produção **sem verificação** (E-014, E-035). Nenhum agente publica nem consulta produção | D-003 |

---

## Marcos do TAP × estado em 26/11/2026

| ID | Marco | Estado |
|---|---|---|
| M-001 | 27/10 — duas modalidades integradas ao app e casos coletados | Não atendido (módulos isolados, fora do produto; sem corpus) |
| M-002 | 10/11 — comparação concluída | Não atendida |
| M-003 | 24/11 — PDF operante; referencial/método/desenvolvimento redigidos | **Não atendido** (zero código de PDF) |
| M-004 | 08/12 — avaliação 03 (60%) | 12 dias corridos |
| M-005 | 15/12 — encerramento | 19 dias corridos |

---

## Diário de execução (acrescentar abaixo, mais recente por último)

Formato: `AAAA-MM-DD — responsável — o que foi feito — evidência (arquivo/commit/PR/comando) — limites`.

- 2026-11-26 — Claude Code — reavaliação de estratégia, verificação das hipóteses e plano de
  entregas registrados — [reavaliacao-2026-11-26.md](../reavaliacao-2026-11-26.md), prompts em
  [../prompts](../prompts/) — análise por leitura; testes do app não reexecutados; nada publicado.
- 2026-11-26 — Claude Code (outro chat) — PDF Web: P1 ([#87](https://github.com/RamonMenz/bp-tracker/pull/87)), P2 ([#88](https://github.com/RamonMenz/bp-tracker/pull/88)) e P4 ([#89](https://github.com/RamonMenz/bp-tracker/pull/89)) mesclados — [docs/pdf-relatorio.md](../pdf-relatorio.md), E-016 a E-023, D-007 a D-009 — Web coberta por testes automatizados; **nenhum critério validado em aparelho nem em fluxo logado**; Android (P3) não iniciado.
- 2026-11-26 — Claude Code (outro chat) — correção de privacidade do Sentry Web mesclada ([#91](https://github.com/RamonMenz/bp-tracker/pull/91)) — E-024, [sentry-privacidade.md](../sentry-privacidade.md) — **Q-012 atendida no Web** (mantida no histórico acima como pendência aberta na data); nativo e Sentry real seguem pendentes (Q-013).
- 2026-11-26 — Claude Code (esta sessão) — consolidação do estado do PDF (E-025) e nota de atualização em `docs/pdf-relatorio.md` §12 — verificação por leitura de PRs e documentos; testes e bundle não reexecutados.
- 2026-11-27 — Claude Code (T1, consolidação documental) — evidências E-026 a E-035, pendências
  Q-015 a Q-021, notas datadas em `tasks.md` (TASK-12, 13, 25 e 26), `docs/pdf-relatorio.md` §12
  e nota na [reavaliação](../reavaliacao-2026-11-26.md) — base `origin/staging @ 1140197`;
  verificação por `git` (histórico completo), GitHub (PRs #92/#93, check-runs e logs do CI) e
  leitura de código — testes **não reexecutados** nesta sessão; ensaios de aparelho e navegador
  transcritos dos registros, não reproduzidos; nenhuma caixa marcada, nenhuma funcionalidade
  declarada concluída; horas e despesas não informadas; nada publicado.
- 2026-11-28 — Claude Code (atualização do relatório final) — decisões D-010 a D-013, evidências
  E-036 a E-048 e pendências Q-022 a Q-025 (seção "Entradas de 28/11/2026", abaixo); capítulos
  do relatório atualizados — verificação por `git` (histórico completo, `origin/staging @ f8cfdee`),
  GitHub (PRs #95 a #104, check-runs e logs do CI do #103) e leitura dos documentos — testes
  **não reexecutados**; relatos do autor transcritos e marcados como tais; nada publicado.
- 2026-11-29 — Claude Code (relatório final, 3ª atualização) — D-014 a D-019, E-049 a E-063,
  Q-026 a Q-032 e marcos em 29/11 (seção "Entradas de 29/11/2026") — verificação por `git`
  (`origin/staging @ 525289b`), GitHub (PRs #104 a #112, logs dos jobs de CI e da EAS) e leitura de
  código e documentos; testes **não reexecutados**; rules, App Check e Web de produção são relatos
  do autor; nada publicado.
- 2026-11-29 — Claude Code (consolidação C1, ledger e `tasks.md`) — D-020, E-064 a E-071, Q-033 a
  Q-036 e transições de pendências (seção "Entradas de 29/11/2026 — consolidação C1") — base
  `origin/staging @ 37683b2`; verificação por `git` (histórico completo), GitHub (PRs #86 a #114,
  runs e jobs citados) e leitura de código; Jest **reexecutado localmente** em `37683b2` e em
  `525289b` (E-067); rules no emulador **não** reexecutadas; nenhum resultado de ensaio do autor
  recebido nesta rodada, portanto **nenhum teste registrado como executado**; nada publicado.

- 2026-11-29 — Claude Code (consolidação do ensaio ao vivo da fotografia Web) — D-021, E-072 a E-074,
  Q-037 e Q-038 e transições de Q-026, Q-033, Q-034 e Q-035 (seção "Entradas de 29/11/2026 — ensaio ao
  vivo da fotografia Web") — base `origin/main @ 09d3a2e` e `origin/staging @ ba6fa1f`; resultados do
  ensaio são **relato do autor** (4 tentativas, sem protocolo), não reproduzidos; `git merge-base`
  usado para conferir o conteúdo de `main`; nenhum teste reexecutado; nada publicado.

- 2026-11-29 — Claude Code (consolidação dos relatos de voz) — D-022, E-075 a E-077, Q-039 e transições de
  Q-029 e Q-034 (seção "Entradas de 29/11/2026 — relatos de voz") — base `origin/main @ ea5247e`
  (merge do #124); relatos do autor, não reproduzidos; `git merge-base` usado para conferir que `main`
  contém o #122; nenhum teste reexecutado; nada publicado.

- 2026-11-30 — Claude Code (consolidação do bloco do chat de testes de 30/11) — D-023 a D-034, E-078 a
  E-087, Q-040 a Q-044, M-006 e transições (seção "Entradas de 30/11/2026") — base `origin/main @ ea5247e`
  e `origin/staging @ 4a37614`; resultados e decisões são **relato do autor** transcrito pelo chat de
  testes (somente leitura); agregados da Q-037 **reconferidos por script** a partir das 37 linhas do relato
  e intervalo de Clopper-Pearson calculado nesta sessão; escopo do PR #129 conferido por `git diff`;
  nenhum teste reexecutado; nada publicado.

- 2026-12-01 — Claude Code (consolidação do bloco 2 do chat de testes) — E-088 a E-095, Q-045 e
  transições (seção "Entradas de 01/12/2026 — S1, S2 e S4") — base `origin/main @ ea5247e` (Web) e build
  `055bd125` (APK, commit `525289b`); resultados são **relato do autor** transcrito pelo chat de testes;
  médias do kit sintético conferidas à mão contra a spec; nenhum teste reexecutado; nada publicado.

- 2026-12-01 — Claude Code (consolidação do bloco final do chat de testes) — D-035 a D-043, E-096 a
  E-102, Q-046 a Q-049 e transições (seção "Entradas de 01/12/2026 — bloco final") — relatos do autor;
  conferidos por leitura nesta sessão: o diff de código `main..staging` (só #128 e #129), o gatilho
  `functions/src/triggers/onUserDelete.ts`, o fluxo `src/features/auth/deleteAccount.ts` e os textos de
  exclusão em `app/(app)/settings.tsx`, o passo de poppler no CI e o prazo do PDF; release #132 aberto;
  nenhum teste reexecutado; nada publicado.

---

## Entradas de 28/11/2026

Base: `origin/staging @ f8cfdee` (merge do PR #102), histórico completo. A árvore de
`origin/main @ 3153c05` (merge do PR #103) é idêntica (`git diff 3153c05 f8cfdee` vazio). Horários
dos merges em UTC, como o GitHub os informa (todos em 27/11/2026, também no horário de Brasília).

### Decisões

#### D-010 — 27/11/2026 — `RECORD_AUDIO` declarado no produto Android
- **Decisão (aceita pelo autor, segundo o documento da V3):** o produto passa a autolinkar
  `aferi-local-voice` (e não `aferi-photo-capture`) e declara `RECORD_AUDIO` também na configuração
  Expo do app, para constar no manifesto gerado pelo prebuild. Só afeta builds nativos novos.
- **Fonte:** [voz-android-produto.md](../voz-android-produto.md) §Decisões; PR [#101](https://github.com/RamonMenz/bp-tracker/pull/101).

#### D-011 — 27/11/2026 — Aceitar hipóteses Android só com interpretação unânime
- **Fato que motivou (relato do autor):** E-042. **Decisão de projeto:** o reconhecedor entrega até
  cinco hipóteses finais distintas; o JS interpreta todas com o parser; a revisão só abre se as
  interpretações coincidirem integralmente; senão, `ambiguous-result`. Não escolhe a primeira.
- **Alcance:** a demo usa o conjunto de hipóteses; o modo `recognition` do produto mantém o contrato
  de transcrição única (task-12 §27/11).
- **Fonte:** PR [#102](https://github.com/RamonMenz/bp-tracker/pull/102); [task-12 §27/11](../task-12-voz-android.md#27112026--concordância-das-hipóteses-finais).

#### D-012 — 27/11/2026 — Levar `staging` para `main`
- **Decisão (autor):** PR [#103](https://github.com/RamonMenz/bp-tracker/pull/103), mesclado em
  27/11/2026 às 22:55 UTC (`3153c05`, autor do merge: o autor do projeto). Segundo o corpo do PR,
  a Vercel de produção é alimentada por `main`, e o merge publica o site Web com o PDF Web e a
  correção do Sentry; a voz fica no código atrás de flags desligadas; o merge **não** publica rules
  nem Functions.
- **Não verificado:** a configuração da Vercel (fora do repositório) e a ausência das flags de voz
  em produção (Q-025). Q-020 fica **respondida apenas pela afirmação do PR**.
- **Contexto:** a pausa da fotografia (D-001) e a homologação em produção com conta de teste (D-003)
  continuam valendo e não foram alteradas.

#### D-013 — 27/11/2026 — Correções de Q-013 e Q-017 pelo código
- **Decisão:** Q-017 foi resolvida corrigindo o código, não a documentação (PR [#97](https://github.com/RamonMenz/bp-tracker/pull/97)).
  Q-013/Q-018 foram resolvidas redigindo a mensagem antes do Crashlytics (PR [#98](https://github.com/RamonMenz/bp-tracker/pull/98)).
  Perda aceita: o texto da mensagem some também do console do Crashlytics (diagnóstico por tipo,
  stack e `scope`, como na Web).

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-036 | PR [#95](https://github.com/RamonMenz/bp-tracker/pull/95), mesclado em 27/11 (02:27 UTC): `poppler-utils` instalado no job App; sem poppler e com `CI`, os 8 testes de conteúdo do PDF **falham** em vez de serem pulados. Log do job App do #95: 1.001 testes, nenhum pulado. **Supera Q-015 e E-032 no CI** | `.github/workflows/ci.yml`; `render-report-pdf.test.ts`; run `45928245875` |
| E-037 | PR #97 (18:31 UTC): `render` passa pelo mesmo prazo único de 30 s, contado do início da preparação; novo teste falhava antes (`Expected: "idle"`, `Received: "preparing"`); 1.002 testes/85 suítes (reportado). **Supera E-033 e Q-017** | `useReportPdf.ts`; `useReportPdf.test.ts` ("prazo no import do jsPDF/AutoTable"); nota em `pdf-relatorio.md` §8.1 |
| E-038 | PR #98 (18:56 UTC): `redactError` em `crashReporter.native.ts` entrega ao Crashlytics uma cópia com a mensagem fixa `[mensagem removida por privacidade]`, sem `cause` nem propriedades extras; 4 testes com sentinelas, 3 falhavam antes. **Supera E-034 e Q-013/Q-018 no adapter.** Não verificado: chegada a um Crashlytics real. Resíduo: handlers globais da biblioteca (Q-022) | `crashReporter.native.test.ts`; [sentry-privacidade.md](../sentry-privacidade.md) nota de 27/11 |
| E-039 | PR #99 (19:08 UTC), V2 Web: entrada "Registrar por voz" atrás de `EXPO_PUBLIC_WEB_VOICE_ENABLED` (desligada por padrão), capacidade local pt-BR exigida, carregamento sob demanda, `source: 'voice'` só após confirmação explícita e ACK. Guarda VOZ-01 no CI (export sem a flag não contém código de voz). Testes com reconhecedor **SIMULADO** (1.026 testes/86 suítes, reportado); rules de voz no emulador do CI (94 testes/3 suítes). **Nenhum ensaio com voz real nem login** | [voz-produto.md](../voz-produto.md); `tools/voz-produto/bundle-off.check.cjs` |
| E-040 | PR #100 (22:07 UTC), P3 PDF Android: `expo-print ~57.0.1` (57.0.2 no lock), template HTML/CSS com o mesmo modelo, entrega por folha de compartilhamento, temporários no cache com limpeza. 1.094 aprovados e 3 pulados (opt-in Chromium)/90 suítes (reportado). Defeito achado e corrigido: o descarte do resultado tardio apagava o arquivo adotado antes do compartilhamento. Bundle `.hbc` +213.799 B (+99.998 gzip). **Nada validado em aparelho**; exige build EAS novo | [pdf-android.md](../pdf-android.md) §6, §8, §11 |
| E-041 | PR #101 (22:16 UTC), V3 Android: entrada atrás de `EXPO_PUBLIC_ANDROID_VOICE_ENABLED`; autolinking lista `aferi-local-voice` e não `aferi-photo-capture`; prebuild com config fictícia declara `RECORD_AUDIO` e não `CAMERA`; guarda VOZ-01 no export Android. Testes com reconhecedor **SIMULADO** (1.049/87, reportado). **Kotlin do produto não compilado; nenhum ensaio em aparelho** | [voz-android-produto.md](../voz-android-produto.md) |
| E-042 | **Rodada Android de 27/11 (relato do autor):** no Samsung, as duas formas curtas sem pulso falharam em **10 de 10** tentativas (0 acertos), com predomínio de `ambiguous-result` e algumas revisões vazias; as mesmas formas com "pulso setenta e dois" acertaram **6 de 6**. A inspeção do código confirmou que duas strings distintas bastavam para recusar o resultado antes do parser. Commit e hash do APK dessa rodada **não registrados** (Q-023) | [task-12 §27/11](../task-12-voz-android.md#27112026--concordância-das-hipóteses-finais) |
| E-043 | PR #102 (22:26 UTC): consenso de interpretações (D-011); testes com a porta nativa simulada; 1.131 testes/90 suítes (reportado). **Compilação Kotlin e eficácia no Samsung não verificadas** | PR #102; `android-voice-session.test.ts`, `useAndroidVoiceReview.test.ts` |
| E-044 | CI do PR #103 (run `46077186975`, árvore = `staging @ f8cfdee`): **App** verde, Jest com **91 suítes (90 aprovadas, 1 pulada) e 1.134 testes (1.131 aprovados, 3 pulados)**; os 3 pulados são, por inferência, a suíte opt-in `report-html.chromium.test.ts` (3 testes opt-in segundo `pdf-android.md` §11); guardas VOZ-01 Web e Android no log; **Security Rules** 94/94 em 3 suítes; Functions e Bridge OCR verdes | GitHub `get_check_runs` do #103; logs dos jobs `140767551459` e `140767551810` (conferidos nesta redação) |
| E-045 | **Validação do PDF Web pelo autor em fluxo logado (relato do autor):** 53 registros no período "Tudo", com os 5 primeiros e os 5 últimos conferidos; período "Personalizado"; 7 e 30 dias com 8 registros de teste e números esperados conferidos; impressão colorida e em cinza legível; registros de teste removidos depois, com o total de volta a 53. **Fonte:** corpo do PR #103 (53 registros, "Tudo", "Personalizado", 7 e 30 dias, dados de teste removidos) e relato do autor na solicitação de 28/11 (demais detalhes). Não reproduzido pelos agentes; navegador, conta usada, ambiente (frontend local ou produção) e data **não registrados**. Responde Q-014 (53 registros, abaixo do limite de 3.000) e parte de Q-011 | PR #103; Q-011, Q-014 |
| E-046 | **Aparelho da V1 de voz (informação do autor, 28/11):** Samsung Galaxy S25 FE, Android 17/API 37; Chrome 158 no ensaio Web (E-028). Não se registrou se é o mesmo aparelho físico da fotografia (`SM-S731B`) | relato do autor; E-027, E-028 |
| E-047 | PR [#104](https://github.com/RamonMenz/bp-tracker/pull/104) (`feat/eas-standalone`, perfil EAS `standalone-teste` com a voz Android ligada só nele) **aberto, não mesclado** em 28/11. Não conta como entrega | GitHub `list_pull_requests` |
| E-048 | Contagens em 28/11: `staging` com **430** commits e **101** merges de PR; `origin/main..origin/staging` = **0** (era 186 em E-030); `3f8220f..staging` = **220** commits; `src/`, `app/`, `functions/` e `firestore.rules` mudaram em **139 arquivos (+15.069/−74)** desde `3f8220f`. Supera as contagens de E-030 | `git rev-list --count`, `git diff --shortstat 3f8220f origin/staging -- src app functions firestore.rules` |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-022 | **(decisão)** O `@react-native-firebase/crashlytics` instala, ao carregar, handlers globais de erro JS fatal e de promise rejeitada que enviam `error.message` cru sem passar pelo adapter redigido (E-038). Desligar via `firebase.json` ou trocar o handler global | Constituição §2; [sentry-privacidade.md](../sentry-privacidade.md#nota-de-2026-11-27--lado-nativo-crashlytics) |
| Q-023 | **(autor)** Rastreabilidade da rodada Android de 27/11 (0 de 10 sem pulso; 6 de 6 com pulso, E-042) e da rodada refeita a partir de `staging`: **o repositório não registra** o commit compilado nem o SHA-256 do APK. Registrar os dois para fechar Q-016 | Q-016; [task-12 §27/11](../task-12-voz-android.md#27112026--concordância-das-hipóteses-finais) |
| Q-024 | **(autor)** Validação em aparelho e navegador pendente para: correção por consenso (#102, E-043); V2 Web com voz real e login (#99, E-039); V3 Android com Dev Client novo (#101, E-041); PDF Android com build EAS novo (#100, E-040). Nenhum desses tem evidência fora de dublês | VOZ-*, PDF-*; [pdf-android §9](../pdf-android.md#9-o-que-o-autor-precisa-conferir-no-aparelho-samsung) |
| Q-025 | **(autor)** Conferir que `EXPO_PUBLIC_WEB_VOICE_ENABLED` e `EXPO_PUBLIC_ANDROID_VOICE_ENABLED` **não existem** nas variáveis de produção da Vercel, como pede o PR #103. Nada no repositório comprova isso | D-012; E-044 |

### Marcos do TAP × estado em 28/11/2026 (complementa M-001 a M-005, sem alterá-los)

| ID | Marco | Estado em 28/11/2026 |
|---|---|---|
| M-001 | 27/10 — duas modalidades integradas e casos coletados | **Não atendido no prazo.** Voz integrada ao produto atrás de flags desligadas em 27/11 (#99, #101), sem validação; fotografia fora do produto; nenhum corpus |
| M-002 | 10/11 — comparação concluída | **Não atendida** (nenhuma comparação executada) |
| M-003 | 24/11 — PDF operante; referencial, método e desenvolvimento redigidos | **Não atendido no prazo.** PDF Web no produto desde 26/11 (#87) e validado pelo autor em fluxo logado depois disso (E-045, data não registrada); Android implementado em 27/11 (#100), não validado; rascunho do relatório em 27/11 (#96) |

---

## Entradas de 29/11/2026

Base: `origin/staging @ 525289b` (merge do PR #110), histórico completo. `origin/main @ 9a5574d`
(merge do PR #112) tem árvore idêntica (`git diff origin/main origin/staging` vazio). Horários dos
merges em UTC, como o GitHub informa. **Relato do autor** indica fato informado pelo autor na
solicitação de 29/11/2026, não reproduzido pelos agentes.

### Decisões

#### D-014 — 28/11/2026 — Retomada da fotografia em laboratório
- **Decisão (autor):** retomar a investigação de fotografia em laboratório, com 20 fotos próprias,
  pré-registro e divisão AJUSTE/AVALIAÇÃO, sem trocar motor nem mudar o produto (PRs #107, #108).
  É a retomada prevista em D-001, por autorização do autor; a pausa operacional de novas capturas
  no aparelho continua.
- **Fonte:** [fotografia-lab.md](../fotografia-lab.md) §0 e §1.

#### D-015 — 28/11/2026 — Entrada experimental de fotografia Web, fora da decisão congelada
- **Decisão (autor, ensaio):** a Web ganha "Registrar por fotografia" com o H-seg v2 **congelado**,
  atrás de `EXPO_PUBLIC_WEB_PHOTO_ENABLED` (desligada por padrão), com o rótulo
  "Fotografia (homologação, experimental)" (PR #110).
- **Não significa:** adoção do H-seg, troca do Tesseract.js ou do ML Kit, nem fotografia concluída.
  A spec de fotografia §6.1 continua vigente; a adoção depende da orientadora (P02, P106, P048).
- **Fonte:** [fotografia-produto.md](../fotografia-produto.md).

#### D-016 — 28–29/11/2026 — Homologação em produção com flags temporárias protegidas
- **Decisão de projeto (#109):** em produção (`VERCEL_ENV=production` ou perfil EAS `production`),
  qualquer `EXPO_PUBLIC_*_(VOICE|PHOTO)_ENABLED=true` bloqueia o build, salvo
  `ASSISTED_ENTRY_PRODUCTION_ACK=homologacao` (`tools/assisted-prod-flags.check.cjs`, chamado pelo
  `vercel.json` e pelo `app.config.ts`).
- **Decisão (autor, relato):** homologar no ambiente de produção com conta de teste e flags
  temporárias protegidas por esse ACK. Complementa D-003: a salvaguarda (1), "frontend local, sem
  promover nada na Vercel", deixa de valer para esses ensaios.
- **Também do autor (relato):** aceitar a declaração de `RECORD_AUDIO` no produto (confirma D-010).

#### D-017 — 28/11/2026 — Segundo release `staging` → `main`
- **Decisão (autor):** PR [#112](https://github.com/RamonMenz/bp-tracker/pull/112), mesclado em
  29/11/2026 às 02:06 UTC (28/11, 23:06 em Brasília), `9a5574d`. Leva à Web de produção: voz com
  consenso e fotografia experimental, ambas desligadas por padrão, e a guarda de produção. Não
  publica rules nem Functions.

#### D-018 — 29/11/2026 — Publicar as rules pelo console, no celular
- **Decisão e ação (autor, relato):** publicar `firestore.rules` no console do Firebase pelo celular
  (E-060). Nenhum agente publicou nada.

#### D-019 — 29/11/2026 — Não gastar outro build EAS por enquanto
- **Decisão (autor, relato):** manter o APK `055bd125…` (E-058) e concentrar os ensaios na Web
  até nova decisão.

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-049 | PR #104 mesclado em 28/11 (17:13 UTC): perfil EAS `standalone-teste` (APK release com JS embutido, voz Android ligada só nele) e workflow com pré-voo nativo gratuito, log da EAS e inspeção do APK. Primeiro build `257aeb67…` (27/11) **FINISHED**: `RECORD_AUDIO` e `POST_NOTIFICATIONS`, sem `CAMERA`, Kotlin do `aferi-local-voice` compilado. Supera E-047 | [eas-standalone.md](../eas-standalone.md) §6; GitHub Actions run `46080650099` |
| E-050 | PR #106 mesclado em 28/11 (17:18 UTC): revisão cruzada dos PRs #99, #101 e #102, **só por leitura** (nenhum teste executado). Veredito: **bloquear a habilitação das flags**; código aprovado com ressalvas com as flags desligadas; nenhuma violação da constituição. Achados A1 (alta), M1–M4 (média), B1–B6 (baixa), T1–T6 (testes). Classificação em E-051 | [revisao-cruzada-voz.md](../revisao-cruzada-voz.md) |
| E-051 | **Situação dos achados em 29/11 (conferida no código e nos documentos do #109):** tratados no #109: A1 (Web `maxAlternatives = 5`, Android `startWithHypotheses` no produto), B1, M3, M4, T1 (`mockEpoch = { id: 2 }`), T5 (controle positivo); M1 e M2 tratados **no código**, mas sem evidência em aparelho; T2, T3 e T6 tratados segundo `voz-produto.md` (T6: quatro valores de flag desligada; lista de módulos da regex não conferida); B3 tratado só no texto ("aceite vigente da sessão"); B4 registrado (D-010). **Pendentes:** B2 (`blur` da janela na Web; o hook só reage a `visibilitychange`/`pagehide`), B5, B6 (P01, Q-004) e T4 (nenhum teste executável do `LocalSpeech.kt`; o módulo não tem `checks/`) | `grep maxAlternatives src/services/recognition/web-voice.web.ts`; `git show --stat 13191b6`; `ls native-modules/aferi-local-voice` |
| E-052 | PR #107 mesclado em 28/11 (14:49 UTC): laboratório de fotografia, parte 1. 20 fotos do autor (13 de AJUSTE, 7 reservadas para AVALIAÇÃO única, commit `75adad8`). Na avaliação reservada: Tesseract.js `eng` **0/21** campos; `ssd_int` 0/21; `7seg`/`ssd` inconclusivos (abortam no núcleo WASM); **H-seg v1 16/21 campos, 0 errado-válido, 6/7 pares**; pulso 3/7. ML Kit: análise só documental, causa inconclusiva. Fotos fora do repositório | [fotografia-lab.md](../fotografia-lab.md) §6, §7 |
| E-053 | PR #108 mesclado em 28/11 (18:12 UTC): parte 2. (1) Correção do `interpretPhoto`: dígito isolado junto ao rótulo vira campo vazio; 6 de 54 testes falhavam antes. (2) Protocolo de validação independente pré-registrado (≥ 30 fotos ligadas, zero errado-válido como condição necessária, par exato ≥ 60%), **não executado**. (3) H-seg v2 **em AJUSTE nas 20 fotos já vistas**: 51/57 campos, 0 errado-válido, 16/19 pares; LOO igual. **Não é validação.** (4) Achado de segurança: com o modelo trocado, um "7" virava "1" (2 errado-válido); guarda "um-ou-sete" antes do congelamento. (5) Candidato TS em `src/domain/seven-segment/`, não habilitado | [fotografia-lab.md](../fotografia-lab.md) §10–§17 |
| E-054 | PR #109 mesclado em 28/11 (20:21 UTC): consenso de hipóteses no produto (Web e Android), aviso "Medição confirmada, aguardando sincronização", guarda de produção (D-016), rótulo "Voz (homologação)", tratamento de M1/M2 no Android. Testes com reconhecedor **SIMULADO**: 1.167 aprovados e 3 pulados (reportado). Rules não executadas localmente (JAR do emulador) | PR #109; [voz-produto.md](../voz-produto.md); [voz-android-produto.md](../voz-android-produto.md) §28/11 |
| E-055 | PR #110 mesclado em 28/11 (21:39 UTC): fotografia Web no produto atrás de flag (D-015). Guarda FOT-01 no CI; tela com câmera **SIMULADA** e visor **SINTÉTICO**; e2e em Chromium local com 0 requisições externas e 0 armazenamento (fora do CI). **Correção do tempo do CI:** no Jest, cada consulta à global `Math` custava cerca de 60 vezes mais no contexto `vm` (5 milhões de `Math.max`: 479 ms contra 8 ms); um transformador só de teste (`tools/jest/local-math.transformer.cjs`) levou o job App de mais de 5 min (estouro) para 3 min 23 s, sem remover casos | PR #110; [fotografia-produto.md](../fotografia-produto.md) |
| E-056 | **CI intermitente no job Security Rules.** Falhas na 1ª tentativa do #108 (run `46169821348`, job `141055484630`) e no head `71b3cc9` do #110 (run `46181413824`, job `141091591195`): `RESOURCE_EXHAUSTED: Received message larger than max` no stream do Firestore, 1 teste falho (PDF-20). Não reproduzido localmente (3 de 3; 6 de 6 com CPU limitada). PR #111 (21:31 UTC) aplica `jest.retryTimes(2)` só naquele describe; causa **não provada**. No mesmo run do #110, o job App também falhou por tempo (E-055) | logs dos jobs citados (conferidos); [pdf-relatorio.md](../pdf-relatorio.md) nota de 28/11 |
| E-057 | CI do PR #112 (run `46203560107`, árvore = `staging @ 525289b`): **App** verde, **94 suítes (93 aprovadas, 1 pulada) e 1.188 testes (1.185 aprovados, 3 pulados)**; **Security Rules** 107/107 em 4 suítes; Functions e Bridge OCR verdes | logs dos jobs `141160970469` e `141160970287` (conferidos nesta redação) |
| E-058 | **EAS, build `055bd125-881c-4986-af91-20b641c8a3d2`** (run `46194971570`, 28/11, `staging @ 525289b`): sucesso. Pré-voo no GitHub com `:aferi-local-voice:compileReleaseKotlin` e `BUILD SUCCESSFUL in 5m 19s`; builder da EAS com a mesma tarefa e `BUILD SUCCESSFUL in 12m 21s`. APK com `RECORD_AUDIO` e `POST_NOTIFICATIONS`, sem `CAMERA`; voz no bundle e módulo de voz nos dex. Um disparo anterior (run `46193650267`, branch `main @ 3153c05`) falhou no `eas env:pull` do job `development`, porque `main` ainda tinha o workflow antigo; nenhum build foi criado. **O APK não foi validado em aparelho** | logs dos jobs `141133999797`, `141135823744` e `141129859193` (conferidos) |
| E-059 | **Observação do autor no APK `257aeb67…` de 27/11** (Samsung Galaxy S25 FE, Android 17): conceder o microfone devolvia a tela ao formulário e exigia nova verificação, o que **confirma M1** nesse aparelho; "Registrar por voz" apareceu depois de "Verificar voz local", então a consulta prévia não foi recusada (o ramo de recusa de M2 só foi exercitado com simulador). A correção de M1 no #109 **não foi verificada em aparelho** | [voz-android-produto.md](../voz-android-produto.md) §28/11 |
| E-060 | **Rules em produção (relato do autor):** as rules publicadas no console eram de 15/10/2026, anteriores a `photo`/`voice`. Em 29/11/2026 o autor publicou o conteúdo de `firestore.rules`, conferindo uma cópia prévia, o número de linhas e a data. Segundo o autor, só duas edições em relação às publicadas: `d.source in ['manual', 'photo', 'voice']` e `source` imutável no update. No repositório, o arquivo tem 156 linhas e a regra está em `firestore.rules:114`. **Responde a parte de rules de Q-021**; `onUserDelete` continua sem verificação | `wc -l firestore.rules`; relato do autor |
| E-061 | **App Check sem enforcement (relato do autor):** o App Check não está configurado no console. O código roda em modo monitor (`appCheck.native.ts:39`, `appCheck.web.ts:49`), então o app funciona; a proteção do Firestore hoje é **só login + rules** | relato do autor; leitura dos arquivos citados |
| E-062 | **Web de produção após o #112 (relato do autor):** o autor ligou temporariamente `EXPO_PUBLIC_WEB_PHOTO_ENABLED` e viu a entrada de fotografia; a entrada de **voz Web não apareceu**. Hipóteses, **não testadas**: (a) variável ausente ou com erro; (b) navegador do celular sem reconhecimento local pt-BR disponível. Lacuna de produto confirmada no código: a instalação explícita do pacote local existe só na demo (`voz-produto.md`: "a instalação explícita continua no cliente de avaliação da V1"). **Em investigação, sem resultado** | relato do autor; [voz-produto.md](../voz-produto.md) §Decisões |
| E-063 | Contagens em 29/11: `staging` com **468** commits e **108** merges de PR; 219 commits com autor "Claude"; `origin/main..origin/staging` = 0; desde `3f8220f`, `src/`, `app/`, `functions/` e `firestore.rules` mudaram em **155 arquivos (+17.060/−76)**. Supera E-048 | `git rev-list --count`; `git diff --shortstat 3f8220f origin/staging -- src app functions firestore.rules` |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-026 | **(autor)** A mensagem à orientadora **ainda não foi enviada** (relato do autor). Ela reúne Q-001, Q-002, Q-006, o critério de privacidade da voz (VOZ-13/15, Q-019), P01 (Q-004) e, agora, o tratamento do H-seg (D-015) | Q-001, Q-002, Q-004, Q-006, Q-019 |
| Q-027 | **(autor)** Ensaios em andamento, **sem resultados**: PDF Android e voz Android no APK `055bd125…`, voz Web e fotografia Web em produção com conta de teste. Atualiza Q-024 | Q-024; E-058, E-062 |
| Q-028 | **(autor)** Validação independente do H-seg v2 com **fotos novas**, pelo protocolo pré-registrado | [fotografia-lab.md](../fotografia-lab.md) §11 |
| Q-029 | **(investigação)** Por que a voz Web não apareceu em produção (E-062); decidir se o produto deve oferecer a instalação explícita do pacote pt-BR (D-004) | E-062; D-004 |
| Q-030 | **(decisão)** App Check sem enforcement (E-061): configurar e ligar, ou declarar o limite | E-061; CLAUDE.md §4.4 |
| Q-031 | **(decisão)** Achados pendentes da revisão cruzada: B2, B5, B6 e T4 (E-051); M1 e M2 dependem de ensaio no aparelho | E-050, E-051 |
| Q-032 | **(autor)** Confirmar que `EXPO_PUBLIC_WEB_PHOTO_ENABLED` e `ASSISTED_ENTRY_PRODUCTION_ACK` foram removidos de Production na Vercel depois do ensaio, ou registrar por quanto tempo ficam | D-016; Q-025 |

### Marcos do TAP × estado em 29/11/2026 (complementa M-001 a M-005, sem alterá-los)

| ID | Marco | Estado em 29/11/2026 |
|---|---|---|
| M-001 | 27/10 — integração e casos coletados | **Não atendido no prazo.** Voz (27–28/11) e fotografia Web experimental (28/11) no produto atrás de flags; nenhum corpus rotulado para comparação; 20 fotos de laboratório do autor (fora do repositório) |
| M-002 | 10/11 — comparação concluída | **Não atendida.** Primeira comparação de abordagens em laboratório em 28/11 (Tesseract.js × H-seg, E-052), com amostra pequena e um autor; não é a comparação da TASK-20 |
| M-004 | 08/12 — avaliação 03 | 9 dias corridos |

---

## Entradas de 29/11/2026 — consolidação C1

Base: `origin/staging @ 37683b2` (merge do PR #114), histórico completo. `origin/main @ 9a5574d`
**não** contém os PRs #105, #113 e #114 (E-066). Horários dos merges em UTC. **Relato do autor**
indica fato informado pelo autor, não reproduzido pelos agentes. Nenhum resultado de ensaio foi
recebido nesta rodada: **nenhum teste do autor está registrado aqui como executado**. Os marcos
M-001 a M-005 não mudaram em relação à tabela de 29/11 acima.

### Decisões

#### D-020 — 29/11/2026 — Instalação explícita do pacote pt-BR também no produto Web
- **Decisão (autor):** estender D-004 ao produto: sob a flag de homologação, a entrada de voz Web
  mostra o motivo da indisponibilidade e oferece **Instalar pacote pt-BR local** só no toque, só
  com `downloadable`; só `available` libera o registro. Pedido no prompt V2-Web
  ([v2-voz-web-instalar.md](../prompts/v2-voz-web-instalar.md), PR #113) e PR #114 mesclado pelo
  autor.
- **Não significa:** voz validada nem instalação automática. Sem fallback remoto (D-004).
- **Pendente:** a decisão análoga no Android (D-004) continua aberta: `triggerModelDownload` segue
  ausente de `native-modules/aferi-local-voice` e de `src/` (busca vazia nesta rodada).
- **Fonte:** E-065; [voz-produto.md](../voz-produto.md#29112026--diagnóstico-e-instalação-do-pt-br-no-produto).

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-064 | PR [#113](https://github.com/RamonMenz/bp-tracker/pull/113) mesclado em 29/11 (05:15 UTC, `7599971`): **só documentação**, sem código, rules, ledger nem capítulos. Acrescenta os prompts A1, C1 e V2-Web, o histórico de 23 prompts de 26 a 29/11 (o corpo do PR declara que são **reconstruções** do texto do assistente, não cópias do que foi colado em cada chat) e o [roteiro de homologação de 29/11](../roteiro-homologacao-2026-11-29.md) (plano, nenhum teste executado). CI verde (run `46227603862`) | `git show --stat 547bb63 1c295b0`; GitHub `pull_request_read` |
| E-065 | PR [#114](https://github.com/RamonMenz/bp-tracker/pull/114) mesclado em 29/11 (05:56 UTC, `37683b2`; head `2e0768d`, 9 arquivos, +381/−71): voz Web do produto com códigos de motivo (`insecure-context`, `api-unavailable`, `process-locally-unavailable`, `downloadable`, `downloading`, `language-unverified`) e instalação explícita (`web-voice-capability.web.ts:27` prazo de 120 s; `:91` chamada a `install`). Testes com reconhecedor **SIMULADO**. CI verde nos quatro jobs (run `46229208204`), Rules 107/107 em 4 suítes (job `141241004134`). O commit não traz linha de atribuição; o prompt V2-Web tem como destinatário o Codex. **Supera em `staging`**, não em `main`, a lacuna de produto de E-062 ("instalação só na demo"). **Nenhum ensaio real** | `git show --stat 2e0768d`; logs do job citado |
| E-066 | `origin/main..origin/staging` = **10** commits (merges dos #105, #113 e #114 e seus commits); `git merge-base --is-ancestor 2e0768d origin/main` falso; `7e2e092` (#105) também fora de `main`. Portanto `main` tem o ledger e o relatório de 28/11 e **não** tem o diagnóstico nem a instalação da voz Web. **Inferência condicionada a Q-020:** se a Vercel de produção segue `main` (D-012), o ensaio da voz Web em produção roda sem o #114 | `git log --oneline origin/main..origin/staging`; `git merge-base --is-ancestor` |
| E-067 | **CI e testes em `staging`.** O workflow roda em `pull_request` e em `push` para `main` (`.github/workflows/ci.yml:8-11`): merges em `staging` não têm CI próprio; valem os do PR. **Reexecução local nesta rodada** (sem Firebase real, `CI=true npx jest --ci`): em `37683b2`, 94 suítes (93 aprovadas, 1 pulada) e **1.202 testes (1.199 aprovados, 3 pulados)**; em `525289b`, 1.188 testes (1.185 aprovados, 3 pulados), **igual a E-057**. A suíte pulada é a opt-in `report-html.chromium.test.ts` (`:44`, `describe.skip` sem `EVIDENCE_DIR`), o que **confirma a inferência de E-044**. Lint, typecheck e rules não reexecutados aqui | comandos citados; `git worktree` temporário em `525289b` |
| E-068 | **Flags em produção (relato do autor, 29/11):** em Production na Vercel, `EXPO_PUBLIC_WEB_PHOTO_ENABLED`, `EXPO_PUBLIC_WEB_VOICE_ENABLED` e `ASSISTED_ENTRY_PRODUCTION_ACK` foram ligadas para homologação; a entrada de fotografia Web aparece; a de voz Web **não aparece** no Chrome do celular. **Hipótese, não diagnosticada:** o navegador não responde `available` ao reconhecimento local pt-BR. **Fato de código:** a versão em `main` não mostra o motivo nem oferece instalar (E-066). Complementa E-062 e enfraquece sua hipótese (a), "variável ausente". **Não verificado:** a configuração da Vercel fica fora do repositório. A guarda de D-016 aceita as flags só com o ACK, o que é coerente com o relato | [roteiro de 29/11](../roteiro-homologacao-2026-11-29.md), linhas 9–10; relato do autor na solicitação C1 |
| E-069 | **Conferência cruzada das entradas de 29/11 (D-014 a D-019, E-049 a E-063):** contagens de E-048 e E-063 reproduzidas (430/101 merges de PR/193 "Claude" em `f8cfdee`; 468/108/219 em `525289b`); `vercel.json` chama `tools/assisted-prod-flags.check.cjs` antes do export (D-016); run `46080650099` (EAS, sucesso, `feat/eas-standalone`) existe (E-049); runs `46194971570` (sucesso, `staging @ 525289b`) e `46193650267` (falha, `main @ 3153c05`) conferem com E-058; job `141091591107` (#110, head `71b3cc9`) com o passo Jest falho após cerca de 5 min 28 s (E-055); jobs `141055484630` e `141091591195` com o passo de rules falho, 1 teste falho de 107 no segundo (E-056); `jest.retryTimes(2)` só num describe (`tests/report-readings.rules.test.ts:167`, #111); `firestore.rules` com 156 linhas e `source` em `:114` (E-060); modo monitor em `appCheck.native.ts:39` e `appCheck.web.ts:49` (E-061); B2 continua pendente (só o hook Android escuta `blur`, `useAndroidVoiceReview.ts:84`) e T4 continua pendente (o módulo de voz não tem `checks/`) (E-051). **Não reconferido:** os tempos dos logs da EAS, o texto `RESOURCE_EXHAUSTED` no log do job (está citado em `pdf-relatorio.md:210`) e os relatos do autor | comandos e jobs citados |
| E-070 | **Correções por nova entrada:** (1) E-062, hipótese (a): enfraquecida pelo relato de E-068; (2) Q-025: premissa superada (a flag de voz foi ligada para homologação, E-068); (3) E-044, "por inferência": confirmada por E-067; (4) Q-012 segue listada como aberta na tabela de 26/11, mas foi atendida no Web por #91 (E-024 e diário de 26/11), ver transições abaixo. **Divergências fora deste arquivo** (não corrigidas aqui, por escopo): `tasks.md` com TASK-24 "não iniciada" e notas de 27/11 das TASK-25/26 anteriores a #95, #97 e #100 (notas novas acrescentadas nesta rodada); README e capítulos 7 e 10 com "flags desligadas" em produção e "instalação só na demo" (E-065, E-068); contagens de testes diferentes nos capítulos 4-A (1.134) e 10 (1.188) e em `staging` (1.199, E-067); capítulo 6 §6.3 lê P107 como "um aparelho Android", enquanto o laboratório usou dois modelos de medidor (`fotografia-lab.md:50`); `fotografia-lab.md:442` combina 57 campos (20 fotos) com 6/7 pares (avaliação de 7 fotos); `task-12-revisao-estatica.md:5` ainda diz "compilação Kotlin pendente" (E-058) | arquivos e linhas citados |
| E-071 | **Fotos do laboratório e o assistente:** as 20 fotos e o gabarito foram enviados pelo autor no chat da sessão do assistente e vistos por ele (`fotografia-lab.md:48`, `:59-61`); a frase "nenhum serviço remoto de OCR ou de IA lê as imagens" (`:62`) trata do processamento, não do envio. O protocolo de fotos novas prevê o mesmo envio (§11.3, passo 6). Fotos e gabarito ficam fora do repositório (`:53`). Fato relevante para a declaração de privacidade (constituição §2) e para o grau de cegueira da avaliação (cega só quanto a resultados, `:60-61`) | arquivo e linhas citados |

### Transições de pendências (condição mudou até 29/11; as entradas originais ficam como registro)

| ID | Situação em 29/11/2026 (C1) | Fonte |
|---|---|---|
| Q-010 | Em parte superada: há APK do produto pela EAS (perfil `standalone-teste`), sem Dev Client. "Outras contas no Firebase de produção" segue sem resposta | E-049, E-058 |
| Q-011 | Em parte respondida (fluxo logado e cinza, relato). Pendentes: prévia com visualizador (D-009) e navegador móvel; Teste 1 do roteiro não executado | E-045; Q-034 |
| Q-012 | Atendida no Web pelo #91 | E-024 |
| Q-013, Q-018 | Tratadas no adapter pelo #98. Resíduo aberto em Q-022 (`firebase.json` sem configuração do Crashlytics, conferido nesta rodada) | E-038, D-013 |
| Q-014 | Respondida (abaixo do limite de 3.000). Leitor de tela pendente | E-045 |
| Q-015 | Superada no CI pelo #95 | E-036 |
| Q-017 | Superada pelo #97 | E-037 |
| Q-016, Q-023 | Abertas. Os APKs da EAS saem de commits publicados, mas nenhum ensaio registrou o SHA-256 do APK instalado | E-049, E-058 |
| Q-021 | Parte das rules respondida (relato). `onUserDelete` em produção sem verificação | E-060 |
| Q-024 | Superada por Q-027 | Q-027 |
| Q-025 | Premissa superada (flag de voz ligada para homologação, relato). Substituída por Q-033 | E-068 |
| Q-027 | Aberta. Nenhum resultado recebido nesta rodada; detalhada em Q-034 | — |
| Q-029 | Em parte tratada no código (#114), **só em `staging`**. Causa ainda hipótese; diagnóstico depende de ensaio (Q-034) numa versão com o #114 (Q-035) | E-065, E-066 |
| Q-031 | Aberta. B2 e T4 confirmados pendentes no código | E-069 |
| Q-032 | Ampliada por Q-033 (inclui a flag de voz e o redeploy sem cache) | E-068 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-033 | **(autor)** **Aberta até o autor confirmar:** apagar `EXPO_PUBLIC_WEB_PHOTO_ENABLED`, `EXPO_PUBLIC_WEB_VOICE_ENABLED` e `ASSISTED_ENTRY_PRODUCTION_ACK` de Production na Vercel ao fim dos ensaios, fazer **redeploy sem cache**, conferir que as entradas de fotografia e voz sumiram e apagar os registros de teste. Substitui Q-025 e amplia Q-032 | E-068; [roteiro, "Desligar e limpar"](../roteiro-homologacao-2026-11-29.md#desligar-e-limpar-obrigatório-ao-terminar) |
| Q-034 | **(autor)** **Testes não executados** (nenhum resultado recebido em 29/11): Teste 1 (PDF Web no celular), Teste 2 (fotografia Web), Teste 3 (PDF Android no APK `055bd125…`), Teste 4 (voz Android no APK), Teste 5 (voz Web, adiado) e a repetição da voz no produto Web. Registrar commit, SHA-256 do APK instalado e cada resultado como **demonstrado (relato do autor)**, com os limites (um aparelho, um autor), nunca como validado | [roteiro de 29/11](../roteiro-homologacao-2026-11-29.md); [task-13 §29/11](../task-13-voz-web.md#29112026--repetição-no-produto-web-v2); Q-027 |
| Q-035 | **(autor)** Definir a versão de homologação e de avaliação: `main` não tem #105, #113 e #114 (E-066). Sem novo release, a produção (se segue `main`, Q-020) não mostra o motivo nem a instalação da voz Web. Registrar o commit demonstrado (TASK-33) | E-066; Q-020 |
| Q-036 | **(autor, decisão)** Declarar no relatório que as fotos do laboratório foram enviadas ao assistente (E-071) e decidir se as fotos novas do protocolo (Q-028) seguem o mesmo envio ou outro canal | E-071; constituição §2; Q-028 |

## Entradas de 29/11/2026 — ensaio ao vivo da fotografia Web

Base: `origin/main @ 09d3a2e` (merge do PR #117). **Relato do autor** indica fato informado pelo autor,
não reproduzido pelos agentes. Nenhum valor de medição, imagem ou identificador de conta é registrado.
Os marcos M-001 a M-005 não mudaram.

### Decisões

| ID | Decisão |
|---|---|
| D-021 | **(autor, provisória)** Manter ligadas, por enquanto, as flags de homologação na Vercel de produção (`EXPO_PUBLIC_WEB_PHOTO_ENABLED`, `EXPO_PUBLIC_WEB_VOICE_ENABLED`, `ASSISTED_ENTRY_PRODUCTION_ACK`), em vez de desligá-las ao fim dos ensaios. Muda o prazo de Q-033 (desligar passa a depender de nova decisão do autor). **Risco registrado:** a entrada de fotografia e a de voz ficam visíveis a qualquer conta que entre no site de produção; os rótulos "homologação, experimental" continuam na tela. Revisável a qualquer momento (relato do autor, 29/11) |

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-072 | **Ensaio ao vivo da fotografia Web (relato do autor, 29/11).** Chrome do celular, site de produção com as flags de homologação, uma única sessão, um aparelho de pressão, um autor, **quatro tentativas sem protocolo**. Por campo (C = igual ao visor, E = número errado exibido, – = vazio): tentativa 1: SIS C, DIA C, PUL –; tentativa 2: –, –, –; tentativa 3: SIS –, DIA –, PUL C; tentativa 4: igual à 1. Total de 12 campos: **5 C, 0 E, 7 –**; par SIS/DIA exato em 2 de 4 tentativas (50%); pulso lido em 1 de 4. Nenhum número errado foi apresentado. O autor confirmou e salvou **só a leitura da tentativa 4**, que apareceu no Histórico e na parte inferior da tela Registrar (contagem exata de registros novos não informada). **Condições (luz, ângulo, distância, reflexo) não foram anotadas**, portanto a causa dos campos vazios é **desconhecida**. **Limites:** com 12 campos e zero erro, o limite superior de 95% da taxa de erro por campo é ≈ 25% (regra dos três, cálculo do assistente), então a ausência de erros ainda **não é evidência de segurança**; não segue o protocolo da [§11.2 do laboratório](../fotografia-lab.md#112-critério-de-sucesso-pré-registrado-agora-antes-das-fotos-novas) (≥ 30 fotos com visor ligado de ≥ 20 medições, ≥ 3 com aparelho desligado); o produto roda a v2 (secundária no protocolo) e **não guarda imagens**, então a v1 não pode ser avaliada sobre estas tentativas. **Nível: demonstrado (relato do autor); não é validação.** O resultado muda a narrativa de "negativo no visor de sete segmentos" para "leitura parcial, sem número errado nas condições testadas" (E-052 continua valendo para o laboratório) | Relato do autor no chat de 29/11; reprodução: roteiro de [fotografia-produto.md](../fotografia-produto.md) e [roteiro-homologacao-2026-11-29.md](../roteiro-homologacao-2026-11-29.md) (Teste 2) |
| E-073 | **Interface da câmera (relato do autor, 29/11).** O visor em tela cheia e o botão de captura "ficaram fáceis de usar no celular, muito parecido com um app de câmera" e "muito melhor" que antes (antes: prévia ocupava a tela e o botão ficava abaixo, relato de 29/11). Percepção do autor, não medição; as medições automatizadas em navegador com câmera simulada estão em [ux-registro-assistido.md](../ux-registro-assistido.md) (#116). **Nível: demonstrado (relato)**; não é avaliação de usabilidade com participantes | Relato do autor; PR #116 |
| E-074 | `git merge-base --is-ancestor` confirma que `origin/main @ 09d3a2e` contém `c396f42` (#116, UX do registro) e `2e0768d` (#114, voz Web com diagnóstico e instalação). **O hash do deploy que o autor usou não foi informado**: que a produção tinha o #116 é inferência a partir do relato do visor novo (E-073) e de D-012 (a Vercel de produção segue `main`) | `git merge-base --is-ancestor c396f42 origin/main` |

### Transições de pendências

| ID | Situação em 29/11/2026 (ensaio de fotografia) | Fonte |
|---|---|---|
| Q-026 | Segue aberta; o autor questionou a necessidade da mensagem, e o fundamento a pesar está em Q-038 | Q-038 |
| Q-033 | Prazo alterado por D-021: as flags seguem ligadas até nova decisão do autor | D-021 |
| Q-034 | **Teste 2 (fotografia Web) parcialmente executado**, sem protocolo (E-072). Testes 1, 3, 4, 5 e a repetição da voz Web seguem sem resultado | E-072 |
| Q-035 | Em parte respondida: `main` contém #114 e #116 (E-074). Falta registrar o commit do deploy demonstrado (TASK-33) | E-074 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-037 | **(autor)** Rodada **protocolada** ao vivo da fotografia Web, em que cada tentativa registra C/E/– por campo, a condição em uma palavra e se salvou: meta de ≥ 30 tentativas com visor ligado de ≥ 20 medições diferentes (usar a memória do aparelho de pressão) e ≥ 3 com o aparelho desligado, **sem escolher só as boas e sem reajustar o motor depois**. Registrar o commit do deploy. Rotular como "ensaio ao vivo da v2 no produto", **não** como a avaliação primária pré-registrada da v1 | E-072; fotografia-lab.md §11.2 |
| Q-038 | **(autor, decisão)** Enviar ou não a mensagem à orientadora. Fundamento a pesar (texto do TAP): P021 diz que o método de reconhecimento "não é definido a priori", mas a decisão técnica devia ser "formalizada até 06/10/2026" (P021) e "sem revisão posterior" (P103); P048 exige aprovação prévia para "alterações de escopo, procedimentos envolvendo terceiros e prazos"; P106 reposiciona a entrega se nenhuma abordagem for satisfatória; P117 torna a fotografia irredutível. A troca de ML Kit/Tesseract.js para o H-seg ocorreu **depois** de 06/10. Itens que o TAP não resolve sozinho: Q-001, Q-002, Q-004, Q-006 e Q-019 | TAP P021, P048, P103, P106, P117; Q-026 |

## Entradas de 29/11/2026 — relatos de voz

Base: `origin/main @ ea5247e` (merge do PR #124). **Relato do autor** indica fato informado pelo autor,
não reproduzido pelos agentes. Nenhum valor de medição, áudio, transcrição ou identificador de conta é
registrado. Os marcos M-001 a M-005 não mudaram.

### Decisões

| ID | Decisão |
|---|---|
| D-022 | **(autor)** Declarar como **limite** que, no Chrome do celular testado, o navegador não oferece reconhecimento local em pt-BR para a voz Web (E-075), e **não** recorrer a reconhecimento remoto nem a modelo embarcado no navegador. A voz no celular fica com o reconhecedor nativo do Android (APK); a voz Web fica demonstrada em desktop (E-076). Mantém o guardrail de reconhecimento local sem fallback (spec de voz §2; D-004). Texto sugerido para o relatório: "No Chrome 158 de um Samsung S25 FE, nas condições testadas, o navegador informou `unavailable` para o reconhecimento local em pt-BR; o produto, por desenho, não recorre a reconhecimento remoto" |

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-075 | **Voz Web no Chrome do celular (relato do autor, 29/11).** Chrome **158** no Samsung S25 FE (Android), produção com a flag de voz ligada e o diagnóstico do #122 publicado (`origin/main` contém `99ac34e`). O bloco **Voz (homologação)** mostrou, em texto fixo: "O navegador informou que o reconhecimento local em português (Brasil) está indisponível", com "Código do diagnóstico: unavailable" e o aviso de que o registro manual continua disponível. **Fato:** a consulta `SpeechRecognition.available({ langs: ['pt-BR'], processLocally: true })` existe nesse navegador e devolveu `unavailable`, não "método ausente" nem erro. **Efeitos:** a versão do Chrome (≥ 139) deixa de ser explicação; a instalação do pacote não é oferecida (só ocorre com `downloadable`); a hipótese de E-068, de que o navegador "não responde `available`", é **corrigida**: ele responde, e a resposta é `unavailable`. **Não sabido:** se a causa é a plataforma Android, o idioma ou o aparelho (exigiria testar outro idioma no mesmo celular). **Nível: demonstrado (relato do autor)**; um aparelho, um navegador, um momento | Abrir Registrar no Chrome do celular com a flag ligada e ler o bloco de voz (código em `web-voice-capability.web.ts`, PR #122) |
| E-076 | **Voz Web no Chrome do computador (relato do autor, 29/11).** O autor instalou o pacote pt-BR local pelo botão **Instalar pacote pt-BR local** e testou o registro por voz no PC; o relato é de que funcionou. **Não informados:** sistema e versão do navegador, se o pacote já estava instalado, número de tentativas e acertos, se salvou uma leitura e quantos registros ficaram no Histórico. **Nível: demonstrado (relato do autor), sem contagens**; não é validação | Roteiro e quadro de [task-13-voz-web.md](../task-13-voz-web.md#29112026--repetição-no-produto-web-v2) |
| E-077 | **Voz Android no APK (relato do autor, 29/11):** "funciona na maioria das vezes". Relato qualitativo, **sem contagem por frase**, sem registro de falhas (M1/M2 da revisão cruzada seguem sem evidência em aparelho) e com o APK anterior ao #114 e ao #116 (build `055bd125…`, commit `525289b`). **Nível: demonstrado (relato qualitativo)** | Teste 4 de [roteiro-homologacao-2026-11-29.md](../roteiro-homologacao-2026-11-29.md) |

### Transições de pendências

| ID | Situação em 29/11/2026 (relatos de voz) | Fonte |
|---|---|---|
| Q-029 | Parcialmente respondida: a causa no Chrome do celular testado é a resposta `unavailable` do navegador (E-075). Segue sem causa raiz (plataforma, idioma ou aparelho) | E-075 |
| Q-034 | Voz Web **parcialmente executada**: PC (E-076, sem contagens) e celular (E-075). Seguem sem resultado: Teste 1 (PDF Web), Teste 3 (PDF Android), Teste 4 (voz Android com contagens) e o Teste 2 protocolado (Q-037) | E-075, E-076, E-077 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-039 | **(autor)** Completar o relato da voz Web no computador, sem valores: sistema e versão do Chrome, se o pacote já estava instalado ou foi instalado pelo botão, número de tentativas e acertos, se uma leitura foi salva e se apareceu **uma** vez no Histórico, e o commit do deploy usado. Opcional, só se houver tempo: testar outro idioma no celular para separar plataforma de idioma (E-075) | E-075, E-076 |

## Entradas de 30/11/2026

Base: `origin/main @ ea5247e` (produção usada nos ensaios) e `origin/staging @ 4a37614`. Fonte: bloco
parcial do chat de instrução de testes de 30/11 (somente leitura), com **relatos do autor**. Nenhum
valor de medição, imagem, e-mail ou conta é registrado. "Assistente de testes" designa aquele chat.

### Decisões (todas do autor, em 30/11/2026)

| ID | Decisão |
|---|---|
| D-023 | **Regra do modelo errado (plano §5.2), opção A**, fixada **antes** de qualquer resultado da Q-037: tentativas com o modelo errado de propósito ficam fora do denominador do veredito e são reportadas em separado; qualquer E nelas seria achado de segurança |
| D-024 | **Pré-registros aceitos integralmente:** §5.3 do plano (Q-028: tela de memória só conta com SIS, DIA e PUL; comparador Tesseract.js `eng`; fotos novas só depois de encerrada a Q-037) e §5.4 (voz: frases F1–F10 e meta de comportamento) |
| D-025 | **Q-036, opção A:** as fotos novas da Q-028 vão ao chat principal do assistente, nunca ao repositório; o relatório declara o envio |
| D-026 | **Horas e despesas (Q-009):** horas **estimadas** pelo autor entre 50 e 100 h, **sem registro**; despesas incrementais do projeto R$ 0,00; ferramenta paga preexistente usada (assinatura Claude Pro, R$ 110,00 por mensalidade) declarada **à parte**, pela mensalidade inteira (se contada: total R$ 110,00, saldo R$ 190,00 sob o teto de R$ 300,00 de P048). O TAP (P077) previa licenças a R$ 0: o relatório mostra os dois números |
| D-027 | **Data de corte do legado (Q-005): 22/09/2026**, data de entrega do TAP na plataforma. Apoio factual em E-086 |
| D-028 | **D-021 mantida** após o veredito "não funcionou" da Q-037 (E-079): flags de homologação seguem ligadas. Motivo informado: o único usuário real é o autor, a orientadora talvez teste e os usuários conhecem as limitações. Sugestão registrada: se a orientadora testar, informá-la do veredito e do E da t09 |
| D-029 | **Não enviar a mensagem à orientadora (Q-026, Q-038).** Motivos: prazo da plataforma em 01/12 (E-085) e entendimento do autor de que a aprovação prévia não é necessária (fala da professora em aula, relato sem registro escrito). O autor assume as consequências. O relatório declara: "mudanças posteriores a 06/10 não foram submetidas à orientadora", mantendo visíveis P021, P048, P103, P106, P116 e P117 |
| D-030 | **Q-001, opção A (P106):** a fotografia Web é entregue como **experimental** e a entrega da modalidade é posicionada como **análise comparativa dos limites** (Tesseract.js e H-seg no laboratório, ML Kit na PoC, ensaio ao vivo da Q-037 "não funcionou"), com resultados negativos declarados e Android sem fotografia. O relatório reconhece a tensão entre P106 e P117 e diz que a interpretação é do autor, sem aprovação |
| D-031 | **Q-002, opção A:** declarar a inversão (voz antes da fotografia) como **desvio real de P116**, com o alcance de cada modalidade. Motivo: D-001 (26/11). Os ensaios de 29 e 30/11 são posteriores e **não** são o motivo |
| D-032 | **Q-003, opção A:** declarar as datas reais e a lacuna dos marcos M-001 a M-003, sem retrodatar e sem pedir prorrogação. A visão do autor de que o cronograma "serviu de base, não de seguimento estrito" entra como **interpretação do autor**, não como fato (P103 e P110 dizem "sem revisão posterior" e "não admite prorrogação") |
| D-033 | **Luz de apoio (flash) é outra versão** e exige rodada própria, sem somar números com a Q-037. Desenvolvida em paralelo (PR #129, só em `staging`, E-084). Entra no código entregue só se testada em aparelho (decisão final pendente em Q-040) |
| D-034 | **Série pareada pré-registrada, exploratória:** 10 medições novas × 2 modelos (G-Tech e genérico), mesmo visor e mesma luz, visor encaixado na guia, sem "longe", 20 capturas, fora da Q-037 e sem misturar números (hipótese de E-081). Se o genérico virar a configuração recomendada, é versão nova e exige rodada própria. Sem tempo, vira limite declarado |

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-078 | **Checagem S0 de 30/11 (relato).** Produção `ea5247e` (painel da Vercel), conta de **teste** por **inferência** (o Histórico tinha poucas medições; Ajustes não mostrava a conta, E-084), HTTPS e política aceita, entradas "Fotografia (homologação, experimental)" e "Voz (homologação)" visíveis. Versões do Chrome e do Android não informadas. APK não usado | Plano de testes §3.2 |
| E-079 | **Q-037 — rodada ao vivo da fotografia Web, v2 (relato do autor, 30/11).** Produção `ea5247e` do início ao fim, conta de teste, G-Tech BSPII, Chrome do celular, um autor; memória do aparelho em ordem, uma tentativa por medição (com 3 repetições contadas), condições em rodízio (janela, lâmpada, sombra, inclinado, longe, reflexo), uma desligada a cada 10 ligadas. **Agregados reconferidos por script a partir das 37 linhas do relato:** modelo certo, 31 ligadas de 28 medições distintas, 93 campos = **48 C, 1 E, 44 –**; par SIS/DIA exato **14/31 (45%)**; 3 desligadas com **0 falso positivo**. **O único E** foi na SIS da t09 (condição janela, com reflexo na lateral e parte no visor); não foi salva. Taxa de E por campo 1/93 ≈ 1,1%, **IC 95% de Clopper-Pearson 0,03% a 5,9%** (cálculo do assistente); entre os 49 campos em que algum número foi exibido, 1/49, IC 0,05% a 10,9%. **Veredito pela regra do §11.2: "não funcionou"** (condição necessária de zero errado-válido violada); sem o E seria "parcial" (par < 60%). **Desvio de protocolo:** nas 4 tentativas "longe" (t07, t15, t21, t28) o autor enquadrou o **aparelho inteiro** na guia, que é do **visor** (texto da tela e `web-photo-hseg.web.ts`), por instrução ambígua do assistente de testes; 0/4 com campo lido, causa não medida. **Dois números (decisão do autor):** com as 4 "longe", 14/31 pares; sem elas, 27 ligadas de 24 medições, 81 campos (48 C, 1 E, 32 –), 14/27 pares (52%); o veredito não muda. **Por condição (com modelo certo):** lâmpada 6/6 pares e 15/18 campos C; inclinado 3/5; sombra 3/5; reflexo 1/4; janela 1/7 (com o E); longe 0/4. **Limites:** v2 ajustada nas 20 fotos do laboratório, rodada não cega, um aparelho, um autor, condições subjetivas; não é validação | Linhas t01–t37 no bloco do chat de testes; roteiro de [fotografia-produto.md](../fotografia-produto.md); critério de [fotografia-lab.md §11.2](../fotografia-lab.md#112-critério-de-sucesso-pré-registrado-agora-antes-das-fotos-novas) |
| E-080 | **Comportamento na Q-037 (relato).** Cancelar com a câmera aberta, tirar outra, trocar de aba, Home e sair na revisão: ok, indicador da câmera apagou e o Histórico ficou igual; mensagens fixas "Tentativa cancelada. Nada foi salvo." (aba, Home) e "Nenhum valor foi lido com segurança. Tire outra fotografia ou use o registro manual." (nada lido). Uma única confirmação (t34, pulso digitado à mão): o Histórico ganhou **exatamente 1** registro e voltou ao anterior após apagar (números exatos não informados); nas outras 36 tentativas, salvou=não. Encaixe "fácil"; tempo até a revisão "praticamente instantâneo" (percepção). **Observação de usabilidade:** "Confira os valores abaixo." e a mensagem de nada lido aparecem juntas, sem revisão aberta. **Leitura (compatível, não "cumprido"):** FOT-03, FOT-06 e FOT-16 compatíveis; FOT-07 compatível exceto cancelar **durante** o processamento (não testado); FOT-04 **não compatível** (E-079) | Bloco do chat de testes, seção 2 |
| E-081 | **Modelo errado de propósito (D-023), exploratório.** Genérico selecionado com o G-Tech fotografado: 3 tentativas, 9 campos = 6 C, 0 E, 3 – (a "longe" sem leitura); 2 de 3 com os três campos certos. Os dois modelos têm guia e gabarito diferentes no código; **3 tentativas não permitem concluir** nem explicar o resultado. Série pareada pré-registrada em D-034 | Idem |
| E-082 | **Voz Web no celular repetida (S2, relato):** "Código do diagnóstico: unavailable", registro manual acessível; coerente com E-075 e D-022. VOZ-02 a VOZ-12 e VOZ-19 não executados na Web | Plano §3.3 |
| E-083 | **Correção por nova entrada.** E-072 ("0 E" em 4 tentativas) e a narrativa "leitura parcial, **sem número errado**" (E-072, capítulo 6 do relatório, PR #121) ficam **superadas** pela Q-037: houve **1 número errado exibido** (E-079). O parágrafo do capítulo 6 e qualquer texto do relatório, pitch ou vídeo que diga "sem número errado" precisam ser corrigidos | E-072, E-079 |
| E-084 | **Estado de `staging` à frente de `main` (conferido por `git`).** `main` = `ea5247e`. `staging` = `4a37614`, com: #128 (Ajustes mostra "Conta conectada", nome e e-mail completos; nasce da observação de usabilidade do autor de 30/11 na S0) e #129 (luz de apoio opcional na fotografia Web, por `torch` em `getCapabilities`; `git diff e9437b2 4a37614` mostra que decodificação, gabaritos, guia e recorte **não** mudaram, só a sessão da câmera e a tela). CI verde nos dois PRs. **Nenhum dos dois foi testado em aparelho**; #129 foi mesclado sem revisão desta sessão | `git log origin/main..origin/staging`; PRs #128, #129 |
| E-085 | **Prazo da plataforma (relato do autor, a conferir):** o "Relatório final" vence em **01/12/2026 às 23:30**, com entrega de **código do projeto, relatório técnico final e vídeo**; a apresentação presencial de 08/12 foi dispensada por mensagem da professora na plataforma. **Diverge** do TAP (P100: avaliação 03 em 08/12, ajustes até 15/12), de M-004 e M-005, do cronograma do plano de testes e das TASK-32 a 34 | Relato do autor |
| E-086 | **Apoio à data de corte (levantamento do assistente de testes, não reconferido nesta sessão;** por nomes de arquivo, mensagens de commit e diferença de snapshots, sem medir autoria nem esforço): login, registro, classificação, histórico, tendência, CSV e lembretes entraram em 28/07 (PRs #1 e #2); acessibilidade pontual em 13–14/08; tema em 14/08 (#18); edição de medição em 14–15/08 (#20, #21; P044 a lista como preexistente); primeiro código de fotografia e voz em 27/10 (`7fbe137`). Volumes: 29/07–31/08 (#4–#51) cerca de 158 arquivos e +22,7 mil linhas; 31/08–22/09 (#52–#53) 17 arquivos e +235 linhas, só documentos; 22/09–08/10 (#54–#60) 63 arquivos e cerca de +3,9 mil linhas | Bloco do chat de testes, seção 5 |
| E-087 | **Relatos do autor sobre a orientadora:** acordo **verbal**, anterior ao TAP, para continuar um projeto próprio já existente, avaliando-se só o que está no TAP; TAP com nota máxima e sem comentários. **Sem registro escrito** (Q-008 segue aberta); registrar como relato, não como "aprovado" | Relato do autor |

### Marcos

| ID | Marco | Estado em 30/11/2026 |
|---|---|---|
| M-006 | 01/12/2026, 23:30 — entrega na plataforma de código, relatório técnico final e vídeo (relato, E-085) | A realizar; substitui na prática M-004 e M-005 até o autor decidir sobre 08/12 e 15/12 (Q-041) |

### Transições de pendências

| ID | Situação em 30/11/2026 | Fonte |
|---|---|---|
| Q-001 | Decidida pelo autor (D-030), **sem** a orientadora | D-030 |
| Q-002 | Decidida pelo autor (D-031) | D-031 |
| Q-003 | Decidida pelo autor (D-032); segue em aberto se existe artefato datado antes de 06/10 | D-032 |
| Q-005 | Decidida (D-027) | D-027, E-086 |
| Q-008 | Segue aberta; acordo verbal relatado (E-087) | E-087 |
| Q-009 | Respondida como estimativa sem registro (D-026) | D-026 |
| Q-026, Q-038 | Encerradas por decisão do autor de não enviar (D-029) | D-029 |
| Q-033 | Segue aberta (D-028); o prazo do plano (07/12) pode ter mudado com E-085 | D-028, E-085 |
| Q-036 | Decidida (D-025) | D-025 |
| Q-037 | **Concluída**: veredito "não funcionou" (E-079) | E-079 |
| Q-035 | Ampliada por Q-040 | E-084 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-040 | **(autor, até 01/12)** Fixar o **commit do código entregue** e citá-lo no relatório e no vídeo: (a) `main @ ea5247e`, a versão da Q-037, ou (b) `staging` com #128 e #129, ainda **não testados em aparelho**, o que exige release, nova checagem S0 e ao menos ver a conta em Ajustes e o estado da luz de apoio | E-084, D-033 |
| Q-041 | **(autor)** Confirmar o prazo de E-085 e decidir o que fazer com 08/12 e 15/12; depois atualizar M-004, M-005, o cronograma do plano e as TASK-32 a 34 | E-085 |
| Q-042 | **(autor)** Roteiro e gravação do **vídeo**: dados sintéticos; **sem e-mail nem conta na tela** (com o #128, Ajustes passa a mostrar o e-mail completo); decidir se o visor do aparelho, com medição real, aparece; citar o commit | E-085, Q-040 |
| Q-043 | **(assistente, até 01/12)** Atualizar o relatório (README, capítulos 4-A, 6, 7, 9 e 10) com E-079 a E-087 e D-023 a D-034, inclusive a correção de E-083 no capítulo 6 | E-083 |
| Q-044 | **(autor, opcional)** Rodadas exploratórias da luz de apoio (D-033) e da série pareada (D-034); sem tempo, limites declarados. Testes ainda não feitos: kit + S1 (PDF Web), S3b, S4 (APK), S5, S6, Q-028, Q-039 | D-033, D-034 |

## Entradas de 01/12/2026 — S1, S2 e S4

Fonte: bloco parcial 2 do chat de instrução de testes (30/11 a 01/12; somente leitura), com **relatos do
autor**. Dados do kit e frases ditas são **sintéticos**; nenhum valor real, e-mail ou conta registrado.
Sessões: **S4** no APK (build `055bd125`, commit `525289b`, Samsung com Android 17/API 37, conta de teste);
**S1** e **S2** no PC (produção `ea5247e`, Chrome 158.0.8127.89 de 64 bits, Windows 11, conta de teste).
O APK não exibe a versão; a conta foi identificada pelos registros do kit.

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-088 | **Kit sintético (conta de teste, Web no celular):** 5 registros em 3 dias (D1: os 3 do exemplo da spec do PDF, um sem pulso; D2: observação com `<b>x</b>`, URL, aspas, travessão e acentos; D3: observação de tamanho máximo e uma sessão de duas leituras). Esperado e conferido: D1 = N 3, 130,0/90,0 mmHg, pulso 70,0 (N 2); D1–D3 = N 5, 128,2/88,0 mmHg, pulso 69,0 (N 4). **A observação tem limite de 280 caracteres** (`NOTE_MAX_LENGTH`, `reading.schema.ts`); plano, `pdf-android.md` §9 e o roteiro de 29/11 pediam "mais de 600" | Plano §3.3 |
| E-089 | **PDF Android em aparelho, primeira vez (S4, relato).** Compatíveis: PDF-01 (botões; CSV com "Tudo" pré-selecionado abriu a folha e foi cancelado), PDF-03 e PDF-04 (D1 confere; cerca de 0,5 s por percepção; aviso de "sem prévia"), PDF-06 (D1–D3, "Pulso médio: 69,0 bpm (N = 4 de 5 registros com pulso informado)"), PDF-08 (gráfico com 3 dias, sem zeros), PDF-09 (sessão e observação de 280 completa), PDF-12 (texto literal; URL sem link no leitor do Google Drive), PDF-14 (gerar de novo), PDF-15 (nome `aferi-relatorio-2026-11-10_a_2026-11-10.pdf`; abriu no leitor externo), PDF-16 (cancelar a folha sem erro nem "enviado"), PDF-19 (em modo avião: "Cobertura não confirmada", botão "Salvar ou compartilhar recorte parcial" e o aviso impresso no PDF; com rede o aviso sumiu). Rodapé "Página 1 de 2"/"Página 2 de 2" com data, hora e fuso. FOT-13 no APK: um registro de fotografia teve a observação editada e salva. **Limites:** PDF-10 (A4 e cinza) não verificado; o "(continua)" não é alcançável pela interface (280 caracteres cabem num bloco); multipágina real com cabeçalho repetido não exercitado (as 2 páginas vêm das notas metodológicas); build anterior a #114, #116, #128 e #129 | Plano §3.4; [pdf-android.md](../pdf-android.md) §9 |
| E-090 | **Voz Android no APK (S4, relato; uma tentativa oficial por frase).** F1 **falhou** ("O reconhecedor retornou hipóteses diferentes…"); F2 e F3 ok de primeira; F4 falhou na 1ª (campos vazios nas ~3 primeiras, depois acertou); F5 (escala incerta), F6 e F7 (mais de uma medição) com o comportamento esperado; F8 **seguro, mas diferente do esperado** ("Nenhuma medição identificada…", revisão não abriu); F9 e F10 sem revisão ("Nenhuma fala final identificável…"). Primeira tentativa de F1–F4: **2 de 4**. VOZ-01 e **M2 compatíveis** ("Registrar por voz" apareceu após verificar); **M1 compatível** (a tela permaneceu após permitir o microfone). VOZ-02 ao negar: mensagem **genérica** "Tentativa de voz interrompida…" (o contrato tem a específica de permissão; pelo código, a perda de foco para o diálogo do sistema marca a tentativa como interrompida: leitura de código, não teste); não pediu de novo sozinho. VOZ-07 (erro "A sistólica deve ser maior que a diastólica" bloqueou a confirmação), VOZ-08/10 (+1 exato, botão indisponível durante a gravação), VOZ-09, VOZ-10, VOZ-19 (Home, alarme com "Fala interrompida…", bloqueio de tela: não retomou, indicador apagou) compatíveis. **VOZ-12:** reconhecimento offline abriu a revisão; confirmação offline mostrou "Confirmação em andamento. Aguarde." e, com a rede, "Medição confirmada, aguardando sincronização"; contagens 9 → 9 → 10 → 10 → 9 (sem duplicar). Ao puxar a barra de notificações para sair do modo avião, apareceu "Tentativa de voz interrompida" com a medição já confirmada. Abrir o app já offline: Histórico vazio e voz invisível (limite). **Exploração sem contagem formal:** fala pausada ("doze. por. oito") deu certo em cerca de 9 de 10; hipótese não verificada de que a pausa torna as hipóteses iguais para o consenso (E-051) | Plano §3.4 e §5.4 |
| E-091 | **PDF Web no Chrome do PC (S1, relato).** PDF-03/04 (D1 confere; ~0,5 s por percepção), **prévia embutida exibida** (evidência para D-009 no navegador de desktop), PDF-15, PDF-07 ("Nenhuma medição no período selecionado.", sem PDF), PDF-02 ("A data de fim deve ser igual ou posterior à de início."), PDF-06/08/09 (D1–D3, gráfico e sessão) e PDF-14 (botão indisponível após o primeiro toque) compatíveis. **PDF-12 com ressalva:** a URL ficou clicável no visualizador do Chrome, mas a busca por `/Subtype /Link` no arquivo deu falso (pressupõe anotações sem compressão, padrão do jsPDF) e não há `textWithLink` nem `link(` em `src/`: o clique vem do visualizador, não do arquivo. **PDF Web no Chrome do celular ainda não feito** | Plano §3.3 |
| E-092 | **Voz Web no Chrome do PC (S2, relato; responde Q-039).** Commit `ea5247e`, Chrome 158.0.8127.89, Windows 11; pacote pt-BR **já instalado**. VOZ-02 ao negar: mensagem **específica** "Permissão de microfone negada…". F1–F4 ok na primeira tentativa (relato simplificado, sem contagem por campo); F5 a F7 com o comportamento esperado; F8 abriu a revisão com os números na ordem dita e o erro "A sistólica deve ser maior que a diastólica." bloqueando a confirmação (**diferente do Android**, E-090); F9 sem revisão; F10 ("Tempo de voz excedido…") após ouvir um vídeo, nada salvo. VOZ-08/10 (+1 exato), VOZ-09, VOZ-10 (o botão vira "Terminar fala"), VOZ-19 (trocar de aba: "Tentativa cancelada. Nenhuma medição foi salva.") e VOZ-12 (revisão offline; registro só aparece no Histórico após a rede voltar; +1 sem duplicar) compatíveis. Histórico limpo ao fim | Plano §3.5; quadro de [task-13-voz-web.md](../task-13-voz-web.md) |
| E-093 | **Comparação informal, não controlada:** na primeira tentativa de F1–F4, PC 4 de 4 e Android 2 de 4; percepção do autor de que a voz Web no PC foi melhor. Motores, microfones, ambientes e ritmo de fala diferentes, uma tentativa por frase: **não mede acurácia** nem compara abordagens no sentido de P024 | E-090, E-092 |
| E-094 | **Divergências entre documentos e produto (sem proposta de correção):** limite de 280 caracteres × "mais de 600" nos roteiros (E-088); "Exportar CSV" **abaixo** do PDF × "ao lado" nos documentos; o plano espera "aguardando sincronização" ainda offline, mas aparece só com a rede; recusa do microfone com mensagem específica na Web e genérica no Android; "Tentativa de voz interrompida" com a medição já confirmada (Android); registro pendente invisível no Histórico até a rede voltar (Android e Web); F8 tratado de forma diferente nas duas plataformas; na fotografia, "Confira os valores abaixo." junto da mensagem de nada lido (E-080) | E-080, E-088 a E-092 |
| E-095 | **Não verificado até 01/12:** PDF-10 (A4 e cinza), PDF Web no Chrome do celular, PDF-17, PDF-18 (troca de conta), PDF-22 (3.000 registros), multipágina com cabeçalho repetido e "(continua)"; S3b (FOT-02, 05, 08, 09, 12 e cancelar durante o processamento); S5 (TalkBack, fonte 200%, tema escuro); SHA-256 do APK; S3c e Q-028; VOZ-13, 14 e 15 (privacidade dos serviços de reconhecimento); chegada aos coletores de erro; série pareada (D-034); luz de apoio (D-033) | Plano §7 |

### Transições de pendências

| ID | Situação em 01/12/2026 | Fonte |
|---|---|---|
| Q-011 | Prévia embutida demonstrada no Chrome do PC (E-091); navegador móvel segue sem teste | E-091 |
| Q-034 | Em grande parte executada: S1 no PC, S2 no PC e S4 no APK (E-089 a E-092); restam o PDF Web no celular e o que está em E-095 | E-089 a E-092 |
| Q-039 | Respondida (E-092) | E-092 |
| Q-044 | Restantes em E-095 | E-095 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-045 | **(autor, trabalho futuro, depois de 01/12)** Ideia de devolver ao usuário as hipóteses do reconhecedor para escolher, tentar de novo ou registrar à mão. Exige reavaliar a decisão de 27/11 (mostrar só faixa e concordância, não o texto reconhecido; [task-12-voz-android.md](../task-12-voz-android.md)) e a privacidade (constituição §2) | E-090 |

## Entradas de 01/12/2026 — bloco final

Fonte: bloco final do chat de instrução de testes (30/11, 23:51 no horário do autor), com **relatos do
autor**. O prazo da plataforma é 01/12/2026 às 23:30 no horário do autor. Nenhum valor real, e-mail ou
conta registrado.

### Decisões (do autor, em 30/11/2026)

| ID | Decisão |
|---|---|
| D-035 | **Q-006 (comparação mínima):** declarar a comparação existente, com limites explícitos: fotografia (laboratório com 20 fotos, Tesseract.js × H-seg, mais o ensaio ao vivo da Q-037) e voz (Android nativo × Web, qualitativa, sem Whisper.cpp). S3c hoje não foi adotada |
| D-036 | **Q-007:** não coletar voz de terceiros. T-10 e TASK-17 ficam "não realizadas" (exigiriam aprovação prévia e consentimento por escrito) |
| D-037 | **Q-004 (P01):** adotar a definição conservadora, já implementada: `source` é o caminho da **primeira** gravação confirmada, preservado em edição e sessões. Decisão do autor, sem a orientadora |
| D-038 | **Q-019:** declarar como limite que os serviços de reconhecimento do sistema e do navegador **não foram inspecionados** (VOZ-13, 14 e 15); a voz segue como funcionalidade de homologação, atrás de flag |
| D-039 | **Telemetria:** não alterar código antes da entrega; Q-022 (handlers globais do Crashlytics) e B2 ficam como limites conhecidos |
| D-040 | **Versão entregue (Q-040):** incluir #128 (conta conectada em Ajustes, com nome e e-mail completos) e #129 (luz de apoio na fotografia Web), contra a recomendação de deixar a luz de fora. Reconhecido pelo autor: a `main` passa a publicar versão nova; a Q-037 e os ensaios de 30/11 seguem sendo da `ea5247e`; exigem regressão e ensaio exploratório da luz, separados da Q-037; rede de segurança é promover na Vercel o deploy de `ea5247e`. Release aberto no PR #132; depois da regressão, só commits de documentação |
| D-041 | **M5 (rótulos de 13 px, A-2):** limite declarado; correção depois de 01/12 |
| D-042 | **Testes fora da entrega:** S5, S3c, série pareada (D-034) e S6 ficam "se der tempo", inclusive os ensaios de #128 e #129 |
| D-043 | **Q-021:** consultar a produção em vez de declarar limite sem consulta; consulta feita pelo autor em modo somente leitura (E-099) |

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-096 | **Correções do bloco 2 (relato):** o PDF Web no Chrome do celular, o PDF-10 e a S3b foram feitos (E-097, E-098 e E-100); Q-039 completa: Chrome 158.0.8127.89 (64 bits), Windows 11, pacote pt-BR já instalado antes do ensaio, F1–F10 feitas, um registro confirmado (+1), commit `ea5247e` | Bloco final, seção 0 |
| E-097 | **PDF Web no Chrome do celular (S1, relato):** Android 17, conta de teste, `ea5247e`; D1 com N 3, 130/90 e pulso 70 (N 2), cerca de 1 s por percepção; **prévia só com o texto de conferência** (sem visualizador embutido, coerente com D-009); nome do arquivo confere; abriu sem erro; nenhum item faltou | Plano §3.3 |
| E-098 | **PDF-10 (relato; método: `/MediaBox` lido por PowerShell e filtro de cores do Windows):** **Web** em A4 exato, 595,28 × 841,89 pt; **Android** com 594,96 × 840,96 pt (≈ 209,9 × 296,7 mm), retrato, cerca de 0,1 mm a menos na largura e 0,3 mm na altura (causa não verificada; hipótese: arredondamento do serviço de impressão do Android), igual nos dois PDFs gerados. Em escala de cinza, nas duas plataformas, séries do gráfico distinguíveis e números, rótulos e tabela legíveis. **PDF-10 compatível no Web; no Android, compatível com a ressalva da diferença de tamanho** | Bloco final, seção 2 |
| E-099 | **Consulta à produção (relato, somente leitura):** rules publicadas em **28/11/2026** segundo o Console (E-060 registrou 29/11 por relato; a diferença de um dia não foi explicada, possivelmente fuso), com `source in ['manual', 'photo', 'voice']`, igual a `firestore.rules`; a produção aceitou gravações `photo` (Q-037) e `voice`. **Vercel: branch de produção = `main`** (responde Q-020). **Functions: nenhuma implantada**; o Console exige o plano Blaze (com faturamento) e o projeto está no plano Spark, sem custo | Bloco final, seção 5 |
| E-100 | **S3b, guardrails da fotografia Web (relato; `ea5247e`, fora da contagem da Q-037; Histórico 9 → 9):** FOT-02 (recusar a câmera: mensagem de permissão negada, manual acessível, não pediu de novo), FOT-05 (valor inválido: erro por campo, confirmação bloqueada), FOT-08 (toques repetidos: no máximo +1, apagado), FOT-07 (cancelar **durante** o processamento: nada salvo), FOT-09 (lente coberta: nada lido, nada salvo) e FOT-12 (modo avião: leitura sem rede, com a tela já carregada) compatíveis. **Limite:** não se testou abrir a fotografia pela primeira vez já offline | Plano §5.5 |
| E-101 | **Achado de LGPD em produção, conferido no código nesta sessão.** Sem Functions (E-099), o gatilho `onUserDelete` (`functions/src/triggers/onUserDelete.ts`, que faz `recursiveDelete` de `users/{uid}`, com medições e aparelhos, e apaga `schedules/{uid}`) **não roda**. O cliente (`src/features/auth/deleteAccount.ts`) só exclui a conta do Auth e **depende** do gatilho para apagar os dados. Mesmo assim, Ajustes promete "apaga definitivamente todas as suas medições" e, ao fim, mostra **"Suas medições, lembretes, aparelhos registrados e conta de acesso foram apagados."** (`app/(app)/settings.tsx`). Conclusão por leitura de código, **não testada**: em produção, excluir a conta deixaria **dados de saúde órfãos** no Firestore e a mensagem ao usuário seria falsa. O mesmo vale, por inferência, para o agendador de lembretes por push (`functions/src/scheduler/dispatchReminders.ts`): sem implantação, os lembretes push não seriam enviados. Lembretes e exclusão de conta são legado (P044), fora da avaliação do ciclo, mas o caminho de revogação do consentimento aponta para a exclusão de conta | Leitura dos arquivos citados |
| E-102 | **Premissas desatualizadas em duas decisões do bloco final.** O autor aceitou declarar que a conferência do texto do PDF "roda só localmente" (Q-015) e corrigir a documentação porque o prazo de 30 s "não cobre o carregamento das bibliotecas" (Q-017). As duas premissas foram superadas antes: o CI instala `poppler-utils` e falha sem ele desde o #95 (E-036; `.github/workflows/ci.yml`), e o #97 pôs o `import()` do jsPDF/AutoTable dentro do prazo (E-037, D-013; comentário de `REPORT_PREPARATION_TIMEOUT_MS` em `useReportPdf.ts`). Por isso **nenhuma das duas declarações deve entrar no relatório**. Também Q-012 foi atendida no Web (#91) e Q-013/Q-018 tratadas no adapter (#98); o resíduo é Q-022 | `.github/workflows/ci.yml`; `src/features/report/useReportPdf.ts` |

**Correção de E-101 no cliente.** A exclusão de conta no plano Spark confirma no Firestore a remoção de `users/{uid}/readings` e `users/{uid}/devices` em lotes e depois de `users/{uid}`, antes de excluir a conta do Firebase Auth. O índice `schedules/{uid}` é exclusivo do Admin SDK. Sem Functions implantadas, esse índice não é criado. O gatilho `onUserDelete` continua disponível para um ambiente com Functions. A operação pode ser repetida após interrupção enquanto o usuário ainda tiver acesso à conta. A verificação em produção segue pendente.

### Transições de pendências

| ID | Situação em 01/12/2026 | Fonte |
|---|---|---|
| Q-004, Q-006, Q-007, Q-019 | Decididas pelo autor (D-037, D-035, D-036, D-038), sem a orientadora | D-035 a D-038 |
| Q-015, Q-017 | Seguem superadas (E-036, E-037); as decisões do bloco final partiam de premissa antiga (E-102) | E-102 |
| Q-020 | Respondida: produção segue `main` | E-099 |
| Q-021 | Em parte respondida: rules publicadas aceitam `photo` e `voice`; **Functions não implantadas** (E-099, E-101) | E-099 |
| Q-022 | Limite declarado (D-039) | D-039 |
| Q-040 | Decidida (D-040); commit do release a registrar (Q-049) | D-040 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-046 | **(autor, antes da entrega)** Tratar E-101: no mínimo, **não usar "Excluir minha conta"** em produção e declarar o limite no relatório e no vídeo; se quiser corrigir, decidir entre ajustar o texto e o fluxo de exclusão (código novo, depois de 01/12) ou implantar as Functions (exige plano Blaze, descartado) | E-101 |
| Q-047 | **(autor)** Build EAS novo: decisão pendente. Recomendação registrada: não buildar de commit intermediário; se buildar, fazê-lo do commit final depois do release e da regressão, registrar commit e hash e repetir a S4 | Bloco final, decisão 6 |
| Q-048 | **(autor)** Conversa sobre o vídeo adiada: conferir na plataforma o formato pedido (slides, narração, duração); mostrar a fotografia como experimental e narrar o veredito da Q-037; sem Ajustes, sem conta e sem "Excluir minha conta" | E-085, Q-042 |
| Q-049 | **(autor, depois do merge do #132)** Registrar o commit do release e do deploy; fazer a checagem S0, a regressão, a conta em Ajustes e o ensaio exploratório da luz (condição "flash", fora da Q-037); depois, só commits de documentação | D-040 |

## Entradas de 01/12/2026 — versão entregue

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-103 | **Release e deploy da versão entregue.** PR #132 (`staging` → `main`) mesclado como `1ad16dd` ("Merge pull request #132"); `git diff origin/staging origin/main` vazio, ou seja, a `main` tem o mesmo conteúdo de `staging @ ee4c8cb` (código de #128 e #129 mais a documentação até o #131). O autor relata que o deploy de produção na Vercel publicou `1ad16dd`. A checagem "Update branch" do GitHub falhou por regra do repositório (mudanças na `staging` só por PR) e não foi necessária: os 4 commits da `main` ausentes na `staging` são merges de releases anteriores, sem diferença de conteúdo. Q-040 e a parte de registro do commit de Q-049 ficam respondidas; a regressão segue pendente | `git log -1 1ad16dd`; `git diff origin/staging origin/main` |

## Entradas de 01/12/2026 — regressão da versão entregue

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-104 | **Regressão do `1ad16dd` (relato do autor, 01/12).** Produção Web `1ad16dd`, Chrome 158.0.8127.42 num Samsung Galaxy S25 FE (Android), conta de teste identificada pelo Histórico (9 registros), dados sintéticos, conduzida pelo assistente de entrega. S0 completa ok (Vercel Production = `1ad16dd`; HTTPS; flags visíveis). Registro manual salvo sem tocar em fotografia ou voz (Histórico 9 → 10); PDF D1 com médias e N iguais ao exemplo da spec, pulso ausente como "—", arquivo abre em cerca de 1 s; uma captura de fotografia **sem** luz: rótulo "experimental" visível, SIS C, DIA C, PUL – (reflexo sobre o pulso), cancelada, nada salvo, indicador da câmera apagado; Ajustes mostra "Conta conectada" com nome e e-mail completos, sem quebra de layout (conferido só pelo autor); exclusão de registro com confirmação (10 → 9). **Não regredidos:** voz, salvar depois da fotografia, APK (anterior ao `1ad16dd`), TalkBack. Fecha a parte de regressão da Q-049. **Nível: demonstrado (relato do autor)** | Plano §3.2; bloco da Fase 1 do assistente de entrega |
| E-105 | **Luz de apoio (#129): ensaio exploratório (relato do autor, 01/12), fora da Q-037 e sem veredito.** Mesmo aparelho e versão. Comportamento: luz disponível (nenhum código `torch-*`), rótulo "Apagada"/"Ligada" com ícone; liga e apaga pelo botão; apaga ao capturar, ao cancelar e ao trocar de aba (ao voltar, câmera fechada e luz desligada; nada religa sozinho); reabre apagada. Capturas com luz (condição "flash"), todas canceladas na revisão: t01 C/C/C; t02 C/C/C (luz do cômodo); t03 C/–/C (inclinado 15–20°, reflexo do flash à esquerda, na altura do pulso); t04 C/C/– (janela de frente, reflexo do flash à esquerda, na altura da diastólica); t05 C/–/C (janela, inclinado, reflexo do flash à esquerda, na altura do pulso). **Total: 15 campos = 12 C, 0 E, 3 –**. Nas três tentativas com campo vazio houve reflexo do próprio flash no visor, mas, pelo relato, **na altura de outro campo**; a relação entre o reflexo e o campo vazio não está clara. **Limites:** n = 5, um aparelho, sem pré-registro, sem gabarito independente (comparação visual do autor), medições variadas sem número de medições distintas anotado, nenhuma leitura salva, sem comparação estatística com a Q-037. Indica, não demonstra, redução do problema do reflexo ambiente. TalkBack não testado | Roteiro da luz em [fotografia-produto.md](../fotografia-produto.md) |

### Transições de pendências

| ID | Situação em 01/12/2026 | Fonte |
|---|---|---|
| Q-049 | Commit registrado (E-103) e regressão feita (E-104); pendentes só a regressão da voz no `1ad16dd` e o TalkBack da luz | E-104, E-105 |
| Q-044 | Luz de apoio com ensaio exploratório feito (E-105); rodada pré-registrada com luz segue como trabalho futuro | E-105 |

## Entradas de 01/12/2026 — revisão do relatório (Fase 2)

Fonte: bloco da Fase 2 do assistente de entrega (revisão do relatório com o autor, 01/12). Relatos do
autor, salvo indicação.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-106 | **E-045 completada (relato):** a validação do PDF Web foi em **produção**, no Chrome do PC, com a **conta principal**, em **27/11/2026**; a versão do navegador não foi registrada | Relato do autor |
| E-107 | **Identificação (relato):** código da unidade curricular **384150**; o Galaxy S25 FE da voz é o **mesmo** aparelho físico (`SM-S731B`) da fotografia | Relato do autor |
| E-108 | **Marcos e atividades da disciplina (relato, sem registro escrito):** 22/09, TAP apresentado em aula, ajustado com a orientadora, entregue e avaliado com nota máxima (complementa E-087); 13/10 e 10/11, sem apresentação, com conversas de acompanhamento sem objeções; 27/10, Relatório de Acompanhamento apresentado à orientadora, entregue e avaliado com nota máxima; 28/10, a demonstração não ocorreu; 24/11, a atividade avaliativa 02 não ocorreu, porque o cronograma da disciplina mudou. **Q-041:** o ciclo se encerra com a entrega de 01/12; nada previsto para 08/12 e 15/12, salvo convocação da orientadora. **P02/Q-003:** não existe documento de decisão técnica anterior a 06/10 | Relato do autor |
| E-109 | **Rules:** o autor reconferiu em 01/12 a condição `d.source in ['manual', 'photo', 'voice']` no Console, com última publicação em **28/11**. As menções a "29/11" no relatório passam a "28/11, segundo o Console" (E-060 continua como registro do relato da época) | Console do Firebase (relato) |
| E-110 | **Atribuição dos PRs #104 a #111 (verificada pelo assistente de entrega na API do GitHub, 01/12):** #104, #105, #106, #107, #108, #110 e #111 com commits de autor "Claude" e assinatura do Claude Code; #109 com um único commit na identidade Git local do autor, sem assinatura, no padrão dos PRs do Codex (#93, #99, #101, #102): **Codex por inferência**. O autor declara que usou só Claude Code e Codex. **Revisão cruzada do PDF pelo Codex:** planejada (D-006), **sem registro de execução** (#87, #88, #89, #90, #95, #97 e #100 sem revisões nem comentários de linha) | API do GitHub, PR a PR |
| E-111 | **Revisão do relatório aplicada (01/12):** correções frase a frase nos capítulos 1 a 12, 4-A e README, sem reescrever capítulos; as marcas [PENDENTE] foram resolvidas ou convertidas em limites declarados; a conclusão (capítulo 10) foi revisada pelo autor (sem a nota do assistente; "documentada" no lugar de "honesta"; frase sobre a regressão e a luz; intenção de seguir no TCC) | `git diff` do PR |

### Transições de pendências

| ID | Situação em 01/12/2026 | Fonte |
|---|---|---|
| Q-003 | Confirmado que não há documento anterior a 06/10; lacuna P02 declarada | E-108 |
| Q-041 | Respondida: o ciclo se encerra em 01/12 | E-108 |
| Q-023 | Commits e SHA-256 das rodadas de 27/11 não recuperáveis: limite declarado | E-111 |

## Entradas de 01/12/2026 — método

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-112 | **Objetivo de aprendizagem (relato do autor, 01/12):** o autor usou o projeto também para aprender desenvolvimento dirigido por especificação (SDD, *Spec-Driven Development*) com agentes de IA. É intenção do autor, não requisito do TAP. O repositório segue a estrutura do método (constituição, specs com critérios de aceite, plano e tarefas, incluídos em 26/10/2026), sem a ferramenta Spec Kit (não há pasta `.specify`). Referência verificada por busca em 01/12: documentação oficial do GitHub Spec Kit ([R21] no capítulo 11) | Relato do autor; `git log -- constitution.md specs tasks.md` |


## Entradas de 01/12/2026 — revisão do PDF antes da entrega

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-113 | **Revisão geral do PDF (chat de revisão, somente leitura, 01/12):** veredito "pronto, com ajustes pequenos"; sem problema de privacidade; números-chave conferidos contra o registro (E-079, E-105, E-101, E-103, E-104, D-029, E-085, E-112). Aplicados os 25 pedidos: frases antigas que contradiziam os ensaios de 30/11 e 01/12 (caps. 3, 4, 5, 7, 8, 9 e 10), horas e despesas coerentes com D-026, data das rules em 28/11, "A luz pesa" no lugar de "A luz decide", conclusão sem generalizar além das condições testadas, ordem [R20] antes de [R21] e notas de referências sem "a confirmar pelo autor". No gerador do DOCX (fora do repositório): legenda "Tabela 21 — Android" corrigida, linhas de tabela sem quebra entre páginas, página em branco antes do sumário removida e nota inicial apontando o registro na `staging` (até E-112) e o código na `main` (`1ad16dd`, registro até E-102, conferido por `git show`) | Bloco do chat de revisão; `git diff` do PR |

## Entradas de 21/12/2026 — avaliação da disciplina

Fonte: relato do autor em 21/12/2026. As falas da orientadora são **paráfrases** do comentário deixado
na plataforma e de uma conversa por WhatsApp, não citações literais.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-114 | **Avaliação da entrega de 01/12 (relato do autor):** nota **8 de 10**. Comentários da orientadora na plataforma: a apresentação não teria narração, como solicitado, e o relatório está muito técnico e de difícil leitura e entendimento. Em conversa posterior, a orientadora reconheceu que a entrega continha o vídeo com a apresentação narrada (link do YouTube), mas informou que isso não alteraria a nota; sobre o relatório, disse que estava técnico demais até para um TCC e que termos técnicos devem ser explicados ao leitor. A descrição da atividade dizia que o formato era livre e que "quanto mais completo, melhor" (relato do autor) | Relato do autor |

### Marcos

| ID | Marco | Estado em 21/12/2026 |
|---|---|---|
| M-007 | Avaliação da entrega de 01/12 (código, relatório técnico final e pitch narrado) | **Concluído:** nota 8 de 10 (E-114) |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-050 | **(autor)** Arquivar em `docs/entrega/` os arquivos exatamente como enviados (relatório em PDF, e DOCX se enviado; `pitch-slides.pptx` sem vídeos), com o SHA-256 de cada um; sem o `.pptx` da gravação, os vídeos e o link do YouTube | Pedido do autor de 01/12 |
| Q-051 | **(autor, lição para o TCC)** Escrever para o leitor: resumo executivo, glossário e termos técnicos explicados no texto; IDs do registro, detalhes de engenharia e tabelas de evidência em apêndices; colocar o link do vídeo narrado em destaque na própria entrega | E-114 |

## Entradas de 21/12/2026 — depois da disciplina

### Decisões

| ID | Decisão |
|---|---|
| D-044 | **(autor)** Manter ligadas as flags de homologação (fotografia e voz) na produção depois da disciplina, porque o autor é o único usuário. Revê D-028; Q-033 segue aberta sem prazo |
| D-045 | **(autor)** Ordem dos próximos passos: (1) arrumação (arquivar a entrega, Q-050; levar a documentação da `staging` para a `main`; apagar branches já mescladas); (2) exclusão de conta sem Functions (E-101, Q-046); (3) lembretes. Análise da avaliação, lições para o TCC e prompts do Codex em [pos-disciplina-2026-12.md](../pos-disciplina-2026-12.md) |

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-115 | **Correção sobre os lembretes (leitura de código, 21/12):** E-101 diz, por inferência, que sem Functions "os lembretes push não seriam enviados". Isso vale para o **push**. No **Android**, porém, os horários também são agendados **localmente** no aparelho (`src/features/reminders/localReminders.native.ts`, chamado por `useReminderSettings.ts` depois de salvar), como reforço ao push; esse caminho não depende do servidor, mas **não foi verificado em aparelho**. Na **Web**, o agendamento local é vazio de propósito (`localReminders.web.ts`), então os lembretes dependem do push, que não está implantado | Leitura dos arquivos citados |

## Entradas de 21/12/2026 — arquivo da entrega

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-116 | **Arquivo da entrega de 01/12/2026 (fecha Q-050).** O autor enviou o pacote baixado da plataforma; ele foi aberto numa pasta isolada da sessão do assistente, fora do repositório. Conteúdo do `Entrega_Final.zip`: relatório em PDF, slides do pitch, zip do código, link do código e link do vídeo. **Arquivados** em `docs/entrega/`: `relatorio-final.pdf` (1.043.905 bytes; SHA-256 `42ffabb230a57754bcf20ab49b7aa7a3cbadb0038b08eed5c5e863719334f0b4`; 79 páginas; **idêntico byte a byte** à versão 6 gerada pelo assistente a partir de `docs/relatorio/`) e `pitch-slides.pptx` (158.181 bytes; SHA-256 `25344292b3ae47b388a52cddf4c5c2f65ed9563c9d777461b8828d1ce56b64bc`; 9 slides, só texto e ícones, sem vídeo nem captura de tela; conferido sem e-mail, link ou valor real de medição; o único valor de pressão é o exemplo sintético 120/80). **Não arquivados, por repetição ou decisão do autor:** os dois `.zip`; `bp-tracker-main.zip`, cujo comentário registra o commit `1ad16ddfeb620c3ef6f6fa91ffd99deede6b53a5` (o código já está no repositório); `codigo-github-link.txt`, que contém o endereço do repositório (`https://github.com/RamonMenz/bp-tracker.git`); `pitch-youtube-link.txt` e os vídeos, que mostram medição real do autor (não abertos). Não havia DOCX na entrega | `sha256sum docs/entrega/*`; `unzip -z` no zip do código |

### Transições de pendências

| ID | Situação em 21/12/2026 | Fonte |
|---|---|---|
| Q-050 | Concluída | E-116 |

## Entradas de 22/12/2026 — correções pós-disciplina feitas pelo Codex

Fonte: PRs do Codex mesclados entre 21 e 22/12, com prompts em `docs/prompts/x1` a `x6` e revisão do
assistente antes de cada merge. **Nada abaixo foi testado em aparelho**; as mudanças de Android só valem
num APK novo. Hashes são os commits de merge na `staging`.

### Decisões

| ID | Decisão |
|---|---|
| D-046 | **(autor)** Usar o Codex até o fim da assinatura nas correções pós-disciplina (X1 a X6), com revisão cruzada do assistente antes de cada merge e uma revisão adversarial (X1-R) por uma tarefa separada do próprio Codex |

### Evidências

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-117 | **X1, exclusão de conta sem Functions (PR #141, `343d2bc`).** O cliente passou a apagar `users/{uid}/readings` e `users/{uid}/devices` em lotes de 500 e depois `users/{uid}`, antes de excluir a conta do Auth, com mensagens verdadeiras para cada falha parcial, retomada e reautenticação. **Nota de forma:** o PR inseriu um parágrafo sem número ("Correção de E-101 no cliente") dentro da seção de 01/12 do registro, fora da regra de só acrescentar ao final; ele fica como está, e esta entrada e a E-118 são o registro válido | PR #141 |
| E-118 | **X1-R, revisão adversarial (PR #147, `fb25c63`).** Encontrou falha real: escritas offline ou de outra janela podiam chegar depois da limpeza e recriar medições ou o perfil. Correção: marcador vazio e permanente `accountDeletions/{uid}`, gravado antes da limpeza, e **mudança nas `firestore.rules`** (`canWriteUserData` recusa criar ou atualizar dados do usuário quando o marcador existe; o marcador só pode ser criado vazio pelo dono, sem leitura em lista nem exclusão). Também: validação da sessão a cada lote, cancelamento dos lembretes locais antes de excluir o Auth e Firestore Lite carregado sob demanda (entrypoint Web −31.629 bytes com gzip, medido pelo Codex). Rules testadas no emulador do CI. As rules novas são compatíveis com o app anterior, mas **precisam estar publicadas antes do release** (Q-052) | PR #147; `tests/firestore.rules.test.ts` |
| E-119 | **X3, divergências de UX (PR #140, `a872998`).** Android: mensagem específica de microfone negado e sem "Tentativa de voz interrompida" depois de confirmar; fotografia Web: sem "Confira os valores abaixo." junto da mensagem de nada lido. **F8 não mudou:** o Codex mostrou com testes que as plataformas já tratam igual quando as hipóteses concordam; a diferença vista no aparelho depende de reteste com o reconhecedor real | PR #140 |
| E-120 | **X5, Crashlytics (PR #144, `d154bab`; trata Q-022 no código).** `firebase.json` desliga a geração automática de relatório por erro JS, e o Metro troca os dois instaladores de handlers globais da biblioteca (versão 26.2.0) por funções inertes; erros fatais vão ao coletor só com nome de uma lista fechada, escopo fixo e uid. Rejeições de promise sem tratamento deixam de ser reportadas. **Fragilidade:** depende de arquivo interno da biblioteca e de API "unstable" do React Native; reconferir a cada atualização | PR #144; `docs/sentry-privacidade.md` |
| E-121 | **X6, offline (PR #145, `17bf27d`; trata M4 e E-094).** Causa da medição invisível offline: `createdAt` do servidor fica `null` até a confirmação e o schema rejeitava o registro; a leitura passou a usar a estimativa do horário. O "Salvar" manual não espera mais o servidor, e a medição aparece como pendente; recusa posterior do servidor mostra erro fixo e o registro sai da lista | PR #145 |
| E-122 | **X2, lembretes (PR #146, `7b539ec`).** Android: notificações locais diárias como fonte principal, restauradas ao abrir o app e limpas na troca de sessão, ao sair e na exclusão de conta, numa fila única; toque abre o formulário pela rota nova `/record`; permissão `SCHEDULE_EXACT_ALARM` acrescentada. Web: aviso fixo de que não há lembretes por notificação. Conflitos com o #147 resolvidos pelo Codex e revisados | PR #146 |
| E-123 | **Revisões do assistente:** cada PR foi lido contra o prompt e os guardrails antes do merge; X1, X3, X5 e X2 aprovados com ressalvas, X6 e X1-R aprovados. Simulação local de merge de #144, #145 e #147 sobre a `staging`: sem conflito de texto, typecheck sem erro e 607 testes das áreas afetadas passando; o #146 conflitava com o #147 e foi atualizado antes do merge | Conversa de 21 e 22/12 |

### Transições de pendências

| ID | Situação em 22/12/2026 | Fonte |
|---|---|---|
| Q-046 | Tratada no código (E-117, E-118); falta teste em produção com a conta de teste, depois do release | E-117, E-118 |
| Q-022 | Tratada no código (E-120); vale só num APK novo | E-120 |

### Pendências

| ID | Pendência | Referência |
|---|---|---|
| Q-052 | **(autor)** Confirmar que as `firestore.rules` com `accountDeletions/{uid}` e `canWriteUserData` estão publicadas em produção antes do release | E-118 |
| Q-053 | **(autor)** Release `staging` → `main`, APK novo pelo EAS e roteiro em aparelho: exclusão de conta, lembretes locais e toque no lembrete, salvar offline e pendente no Histórico, mensagens do X3, luz de apoio | E-117 a E-122 |
| Q-054 | **(autor, antes de qualquer publicação na Play Store)** Revisar a política da loja para `SCHEDULE_EXACT_ALARM` | E-122 |

## Entradas de 22/12/2026 — tipografia e ajustes noturnos (X4, X7, X8, X9)

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-124 | **X4, tipografia (PR #149).** Rótulos e legendas de 13 para 16 px (M5); corpo e campos fixados em 16 px, porque o NativeWind calculava `text-base` como 14 no nativo; quebras de linha no cartão da última medição, na classificação e no tema; documentos alinhados a E-094 (280 caracteres, posição do CSV, aviso de sincronização). Medido pelo Codex com Playwright a 100% e 200%, sem rolagem lateral | PR #149; `docs/ux-registro-assistido.md` §8 |
| E-125 | **X8, `rem` no nativo (PR #153).** `inlineRem: 16` em `withNativeWind` (padrão da versão instalada: 14, conferido no código da biblioteca). No APK, as 54 classes em `rem` (espaçamentos, raios, tamanhos) crescem cerca de 14,3% e passam a coincidir com a Web; a Web não muda | PR #153; `__tests__/theme/native-rem.test.tsx` |
| E-126 | **X7, cortes a 200% (PR #155).** Sistólica de 3 dígitos a 360 px (21 px de corte → 0) e seletor de período do PDF (até 4 controles cortados → 0), medidos com Playwright; "Salvar medição" na mesma posição; script de regressão `tools/ux-registro/font-scale.check.mjs`. Os campos do par avançam sobre parte da margem interna do cartão | PR #155 |
| E-127 | **X9, voz Web no blur e fotografia offline (PR #154).** A captura de voz Web é encerrada ao perder o foco da janela (achado B2), **só depois de a escuta começar**: o ajuste pedido na revisão evita que o pedido de permissão do microfone cancele a primeira fala. A primeira abertura da fotografia sem rede mostra mensagem calma e permite tentar de novo | PR #154 |

### Transições de pendências

| ID | Situação em 22/12/2026 | Fonte |
|---|---|---|
| Q-031 | B2 tratado no código (E-127); B5 (Kotlin) e T4 seguem abertos; B6 decidido em D-037 | E-127 |

## Entradas de 23/12/2026 — acessibilidade, contraste e dependências (X10, X11, X12)

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-128 | **X10, auditoria automatizada de acessibilidade (PR #158, `bd48388`).** Teste que renderiza Registrar, Histórico, Ajustes, CSV, PDF, visor da fotografia e revisões de voz e reprova alvo de toque sem papel, ação sem rótulo, fonte travada e pressão anunciada com barra. Achou e corrigiu a média diária do Histórico ("Média 120 por 80"). Alvos de 48 dp ficam para conferência manual (lista no PR) | `__tests__/app/accessibility.test.tsx` |
| E-129 | **X11, contraste AA nos temas (PR #159, `ee48ab9`).** Teste com 206 pares; 75 abaixo do mínimo na base, todos corrigidos. Na revisão, a primeira versão escurecia todas as bordas; o ajuste separou `border` (decorativo, tom suave original) de `controlBorder` (≥ 3:1, só em campos, trilho do switch desligado, opções e datas), e os selos de classificação voltaram às bordas suaves, porque texto e fundo já identificam a categoria (WCAG 1.4.11 isenta bordas decorativas) | `__tests__/theme/contrast.test.ts` |
| E-130 | **X12, auditoria de dependências (PR #160, `e621c81`, só relatório).** Vulnerabilidades transitivas na raiz, nas Functions e nas PoCs, a maioria em ferramentas de desenvolvimento; várias com correção dentro das faixas compatíveis com o Expo SDK 57; algumas sem correção compatível (cadeias do Jest e do Xcode) | `docs/auditoria-dependencias-2026-12.md` |

## Entradas de 23/12/2026 — dependências, e2e da Web e texto para leitores (Y1, Y2, Y3)

| ID | Decisão | Motivo |
|---|---|---|
| D-047 | Manter o Zod 4.6.6 trazido pelo Y1, aceitando cerca de 31 kB (gzip) a mais no bundle Web | Corrige advisory de severidade alta; custo de cerca de 2% no bundle; recomendação do assistente aceita pelo autor ao mesclar o #164 |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-131 | **Y1, dependências (PR #164, `ee33ea0`).** Só os dois `package-lock.json`, sem mudança de versão maior. `npm audit` crítica/alta/moderada: raiz 4/43/36 → 0/30/28; Functions 4/4/15 → 0/0/10. Lint, typecheck, 1.529 testes, build e testes das Functions e 116 testes de rules verdes, também em Node 20. **Build nativo Android não verificado** (o próximo APK confere) | PR #164; nota em `docs/auditoria-dependencias-2026-12.md` |
| E-132 | **Y2, e2e da Web (PR #163, `e7cefa7`).** `npm run test:e2e:web`: app exportado no Chromium contra emuladores de Auth e Firestore (`demo-aferi-e2e`), rules reais, nenhum arquivo do app alterado. Cobre W1/W2, W3, W4, W6 e a exclusão de conta com o marcador; 5 de 5, e os 5 testes falharam com 5 defeitos introduzidos de propósito. Fora do CI; popup do Google e reautenticação não exercitados | PR #163; `tools/e2e-web/README.md` |
| E-133 | **Y3, texto para leitores (PR #162, `88b9f5c`).** `docs/aferi-em-linguagem-simples.md` e `docs/glossario.md`; números conferidos com o registro pelo assistente na revisão. Responde à crítica da avaliação (E-114) | PR #162 |

| ID | Pendência | Origem |
|---|---|---|
| Q-055 | Depois de "Pular" nas boas-vindas, a tela Registrar fica montada duas vezes (uma oculta) até recarregar. Sem efeito visível observado | Achado do Y2 (E-132) |

## Entradas de 23/12/2026 — navegação, alvos de toque e plano do TCC (Y4, Y5, Y6)

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-134 | **Y4, tela Registrar duplicada (PR #167, `31042bb`).** Causa: as boas-vindas eram empilhadas sobre o grupo `(app)` e saíam com `replace`, deixando dois `(app)` na pilha. Correção: `dismissTo` nas duas saídas de `app/onboarding.tsx`. Teste com o roteador real (3 de 5 casos falham sem a correção) e e2e sem o recarregamento que contornava o defeito, com teste do Voltar do navegador (6 de 6). **Voltar do Android não testado em aparelho.** Responde Q-055 no código | `__tests__/app/navigation.test.tsx`; `npm run test:e2e:web` |
| E-135 | **Y5, alvos de toque na Web (PR #168).** 65 controles medidos a 360×740 e 1280×800, com zoom de 100% e 200% (área efetiva por `getBoundingClientRect` e `elementFromPoint`); 3 reprovavam: linha do Histórico (47 → 48 px), "Cancelar" do diálogo de CSV fora da tela a 200% (diálogo passa a rolar) e opção "Tudo" com 23,5 px de largura (mínimo de 48 px com quebra de linha). Base do e2e extraída para `harness.mjs`. **Android e telas de revisão de voz e fotografia não medidos** | `npm run check:touch-targets` |
| E-136 | **Y6, rascunho do plano de estudo com pessoas para o TCC (PR #166, `5d21989`).** Parte A sem participantes (nova rodada da fotografia, que barra a parte B se houver um número errado) e parte B com pelo menos 12 pessoas de 60 anos ou mais, com números fictícios e critérios escritos antes. Ética como pendência a confirmar com a orientação e o CEP. As contas foram conferidas na revisão; a citação da Lei nº 14.874/2024 e do decreto de 2025 veio de busca e precisa ser conferida na fonte oficial antes de uso | `docs/tcc/plano-estudo-com-pessoas.md` |

### Transições de pendências

| ID | Situação em 23/12/2026 | Fonte |
|---|---|---|
| Q-055 | Corrigido no código e coberto por teste; falta o Voltar do Android no aparelho (entra no roteiro do próximo APK) | E-134 |

## Entradas de 24/12/2026 — APK novo e fila de tarefas da madrugada (PRs #172 a #176)

Situação em 24/12/2026, 11:30 UTC: #172, #173 e #174 mesclados na `staging`; #175 e #176 abertos. Nada desta seção foi testado em aparelho.

| ID | Decisão | Motivo |
|---|---|---|
| D-048 | **(autor)** Guardar no celular a medição ainda não confirmada pelo servidor, na área privada do app e sem criptografia própria; a cópia é apagada na confirmação, ao sair ou ao excluir a conta, e o app avisa antes de sair com pendência | O Firebase JS SDK mantém a fila offline só em memória no Android: fechar o app antes de a rede voltar perdia a medição (E-138) |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-137 | **Release e APK novo.** Release `staging` → `main` pelo PR #170 (`a73f78d`) e build EAS concluído em 23/12/2026, 17:19 UTC, build `5970f1f5-853b-40c1-aa93-8afa0b4bd2a6`, com voz no bundle. **Este APK ainda perde medições offline se o app for fechado antes de a rede voltar**: a correção (E-138) é posterior | Actions, execução `51386873717` |
| E-138 | **Medição offline no Android (PR #172).** Cópia local por medição, reenviada com o mesmo ID ao reabrir o app; `allowBackup` desligado; aviso "Há medições não enviadas" ao sair. No emulador de rules, 4 dos 6 testes offline falham sem a cópia (perda reproduzida) e os 122 da suíte passam com ela; Jest 1.550 aprovados e 3 pulados; e2e da Web 6 de 6. **Limites:** falha de disco deixa sem proteção; sessão expirada mantém a cópia até outra conta entrar; a transferência direta entre celulares de alguns fabricantes pode levar os dados | PR #172; `tests/offline-resume.rules.test.ts`; passos A3b e A3c do roteiro |
| E-139 | **Testes da Web no CI (PR #173).** Fluxos completos e alvos de toque em dois jobs, cerca de 2 min 30 s cada, verdes no próprio PR. Só impedem a mesclagem se o autor os marcar como obrigatórios | PR #173 |
| E-140 | **Fluxos sem cobertura (PR #174).** Testes para login nativo, aceite de privacidade, exclusão de medição e repositório de lembretes; Jest 1.558 aprovados e 3 pulados; 6 de 6 defeitos introduzidos de propósito foram detectados. Achado não corrigido: falha ao **carregar** lembretes mostra mensagem que fala em **salvar** | PR #174 |
| E-141 | **Contagem das medições (PR #175).** Cartão "Suas medições" na tela Registrar, com o dia e os últimos sete dias diante do objetivo de 3 por dia, fixo no código. Jest 1.548 aprovados e 3 pulados; e2e da Web 6 de 6; claro, escuro e zoom de 200% conferidos em captura. Com zoom de 200% a 180 px de largura, o título passa um pouco da borda (componente compartilhado, não alterado) | PR #175 |
| E-142 | **Integração.** Os PRs #172 a #175 mesclados num worktree local: sem conflito, typecheck sem erro, Jest 1.588 aprovados e 3 pulados | Mesclar as quatro branches sobre `10e378b` |
| E-143 | **Emulador Android no CI (PR #176).** APK release num emulador Android 14 do GitHub, contra emuladores do Firebase e com dados sintéticos: a medição salva em modo avião sobrevive ao fechamento do app e sobe uma única vez (A3b), e o Voltar não reabre as boas-vindas (A8). Passou em duas execuções seguidas. As duas primeiras tentativas falharam: numa, o app não respondeu na primeira abertura, **sem causa registrada**; na outra, o Pixel Launcher do emulador travou, e a imagem foi trocada. O roteiro acusa os três defeitos num app simulado, não num APK com defeito. Login do Google e App Check são simulados; **não substitui o aparelho** | Actions, falhas `51505833551` e `51508165388`, aprovadas `51570689174` e `51573738859`; `tools/e2e-android/README.md` |

### Transições de pendências

| ID | Situação em 24/12/2026 | Fonte |
|---|---|---|
| Q-053 | Release feito e APK gerado; o roteiro em aparelho continua pendente | E-137 |
| Q-055 | Voltar do Android conferido no emulador; falta o aparelho | E-143 |

### Pendências

| ID | Pendência | Origem |
|---|---|---|
| Q-056 | **(autor)** Com o #172 já mesclado, levar a correção à `main`, gerar outro APK e fazer A3b e A3c no aparelho | E-137, E-138 |
| Q-057 | Se o aviso de "não responde" do app na abertura, visto uma vez no emulador, reaparecer no CI ou no aparelho, investigar a causa | E-143 |
| Q-058 | **(autor)** Política de privacidade: `src/lib/legal.ts` tem endereço fictício e `public/privacidade.html` é rascunho com campos a preencher; o texto precisa citar a cópia local de D-048 | D-048 |
| Q-059 | Alarme exato: a permissão está declarada, mas o app não pede ao usuário que a conceda; sem ela, o lembrete é agendado como inexato e pode atrasar. Leitura do código, não medido em aparelho | E-122 |
| Q-060 | `functions/package.json` pede Node 20, já desativado. Sem efeito hoje, porque as Functions não estão implantadas (plano Spark); trocar antes de qualquer implantação, que exige o Blaze | Revisão de 23/12 |

## Entradas de 24/12/2026 — travamento na abertura e fechamento da fila (atualiza E-143)

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-144 | **Fila mesclada.** Todos os PRs #172 a #177 estão na `staging` (`1610b45`). A seção anterior registrava #175 e #176 como abertos, a situação das 11:30 UTC | `git log --merges origin/staging` |
| E-145 | **"BP Tracker isn't responding" repetiu-se no emulador.** O aviso apareceu em 2 de 6 execuções, sempre na primeira abertura depois de instalar: em `51505833551`, que falhou, e em `51592450579`, cancelada por uma atualização da branch depois de dois avisos. Das outras quatro, três passaram sem nenhum aviso (`51570689174`, `51573738859` e `51594952876`) e uma falhou pelo travamento do Pixel Launcher. **Causa desconhecida.** *Hipótese, não demonstrada:* lentidão da máquina do GitHub. O teste passou a registrar as threads do app e a carga da máquina quando o aviso aparecer | Actions, execuções citadas; `tools/e2e-android/e2e.mjs` |

### Transições de pendências

| ID | Situação em 24/12/2026 | Fonte |
|---|---|---|
| Q-057 | O aviso reapareceu: a investigação está aberta e depende de uma nova ocorrência com o diagnóstico. Conferir também a primeira abertura do próximo APK no aparelho | E-145 |

## Entradas de 25/12/2026 — lembretes no Android e hora da medição

Tudo desta seção, menos E-146, está na branch `feat/lembretes-inteligentes`. Nada foi testado em aparelho.

| ID | Decisão | Motivo |
|---|---|---|
| D-049 | Uma medição dispensa o lembrete seguinte se feita até 2 horas antes dele e mais perto dele do que do anterior. Escolha do assistente, a confirmar pelo autor | Não avisar quem acabou de medir; na dúvida, o aviso fica |
| D-050 | "Avisar de novo", 30 minutos depois do lembrete sem medição, desligado por padrão e guardado só no aparelho. Escolha do assistente, a confirmar pelo autor | Ajuda quem viu o aviso e deixou para depois, sem aumentar os avisos de quem não pediu nem mudar as rules |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-146 | **Release e CI.** PR #179 levou a fila à `main` (`f5654e7`). O PR #180 (`1d994ae`) dividiu o check obrigatório em jobs paralelos, de 345 s para 162 s, e tirou o emulador Android dos PRs | PRs #179 e #180 |
| E-147 | **Defeito: interruptores de Ajustes não respondiam ao toque no Android.** O `Switch` do React Native ignora `pointerEvents="none"` e ficava com o toque: tocar no centro não ligava os lembretes nem os horários. O código está também na `main`. Encontrado no emulador, onde a pergunta de permissão nunca aparecia; depois da correção, aparece. O auditor de acessibilidade do Jest aceitava o padrão errado e passou a acusá-lo. A área em volta do desenho deveria responder, por leitura do código, não medido | Actions, falha `51782653791`; `src/components/ui/Toggle.tsx`; `test-mocks/audit-accessibility.ts` |
| E-148 | **Defeito: hora errada da medição.** O horário era fixado quando a tela Registrar abria ou depois do último registro: com o app aberto desde as 8h, a medição das 14h era gravada às 8h. Agora vale a hora em que se salva, salvo escolha manual. Três testes falham sem a correção. **Medições já gravadas podem ter horário anterior ao real, e não há como identificá-las pelo app** | `src/features/readings/useReadingForm.test.ts` |
| E-149 | **Lembretes no emulador Android 14.** 6 de 6 testes: com medição recente, o próximo aviso não fica agendado e os outros continuam; "Avisar de novo" segue a mesma regra; a permissão de alarmes aberta por Ajustes torna os avisos exatos; apagar a medição devolve o aviso; ele chega depois de adiantar o relógio, e o toque abre o formulário; medir com o app aberto pelo ícone o tira da barra. As seis execuções anteriores falharam: E-147 e erros do próprio teste. **Limites:** medição feita na Web só dispensa o aviso quando o app é aberto no celular; o segundo aviso foi conferido na agenda, não na barra; o emulador não reproduz a economia de bateria dos fabricantes | Actions, aprovada `51790885546`; `tools/e2e-android/e2e.mjs` |
| E-150 | **Foco do teclado na Web.** As abas escondidas continuavam no caminho do Tab; agora ele só passa pela tela aberta, e a rolagem do Histórico é mantida. e2e da Web 7 de 7. Jest 1.619 aprovados e 3 pulados | `tools/e2e-web/e2e.mjs` |

### Transições de pendências

| ID | Situação em 25/12/2026 | Fonte |
|---|---|---|
| Q-057 | Nenhum "não responde" em sete execuções do emulador nesta data; o total é de 2 em 15. Causa ainda desconhecida | E-145, E-149 |
| Q-059 | Ajustes oferece "Permitir avisos na hora certa"; conferido no emulador, falta o aparelho. O app não detecta se a permissão já foi dada, e o botão continua visível | E-149 |

### Pendências

| ID | Pendência | Origem |
|---|---|---|
| Q-061 | **(autor)** Conferir no Histórico se há medições com horário anterior ao real e corrigi-las pela edição | E-148 |
| Q-062 | **(autor)** Confirmar ou mudar D-049 e D-050 | D-049, D-050 |
| Q-063 | Fazer no próximo APK os passos A4 a A5d, incluindo ligar e desligar os lembretes tocando no centro do interruptor | E-147, E-149 |

## Entradas de 25/12/2026 — edição, exclusão sem rede e virada do dia

PR #181 levou os lembretes e a hora da medição à `staging` (`0a2220e`), e o #182, à `main` (`92e8223`), com o emulador Android em 6 de 6 (`51801047852`). O resto desta seção está na branch `fix/virada-do-dia`. Nada foi testado em aparelho, e só foram usados dados sintéticos.

| ID | Decisão | Motivo |
|---|---|---|
| D-051 | Corrigir uma medição não espera mais o servidor: volta ao Histórico, onde ela aparece pendente. No Android, a exclusão também fica guardada no aparelho até ser confirmada (amplia D-048), e o aviso ao sair passa a citar correções e exclusões. Escolha do assistente | Sem rede, a edição ficava presa na tela, e a exclusão se perdia ao fechar o app |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-151 | **Defeito grave: editar podia gravar os valores de outra medição.** A rota de edição é uma aba oculta e continua montada: o formulário da primeira medição aberta servia às seguintes. Na Web, com o app da `main`, uma medição 124/79 aberta depois de outra (118/76) mostrou os valores da primeira, e ao salvar virou 125/76; horário e observação vão junto. **Medições editadas depois de outra, sem recarregar ou reabrir o app, podem estar com valores trocados, e o app não guarda os originais.** No Android a troca não foi reproduzida, mas o código é o mesmo. Agora cada abertura começa do zero; salvar e cancelar voltam ao Histórico, e não a Registrar. Limite: o Voltar do Android ainda leva a Registrar | `tools/e2e-web/e2e.mjs`; `__tests__/app/(app)/edit-reading.test.tsx` |
| E-152 | **Defeito: correção e exclusão sem rede.** "Salvar alterações" esperava o servidor; uma exclusão pendente fazia o app ignorar as outras; no Android, a exclusão de uma medição já sincronizada se perdia ao fechar o app, e ela reaparecia (reproduzido com o SDK real no emulador do Firestore). Testes das rules: 123 aprovados, sem mudança nas rules | `tests/offline-resume.rules.test.ts`; `tools/e2e-web/e2e.mjs` |
| E-153 | **Defeito: hora da medição no Android.** O seletor pedia só o dia; não dava para corrigir a hora pelo celular. Agora pede o dia e depois a hora | `src/components/ui/DateTimeField.native.test.tsx` |
| E-154 | **Defeito: CSV com período personalizado.** O primeiro dia começava na hora atual, não à meia-noite: exportar só o dia de hoje omitia o que foi medido antes. **CSVs personalizados já exportados podem estar incompletos.** "Tudo" e o PDF não têm o problema | `src/components/bp/ExportCsvDialog.test.tsx` |
| E-155 | **Virada do dia.** "Hoje", as tendências de 7 e 30 dias, a contagem diária e as datas iniciais da exportação ficavam no dia em que a tela abriu; agora mudam à meia-noite e ao voltar para o app. Jest 1.632 aprovados e 3 pulados; e2e da Web 9 de 9 | `src/features/readings/useToday.test.ts` |
| E-156 | **Emulador Android 14, 7 de 7** (`836e3d7`), com um teste novo: corrigir a hora de uma medição e vê-la no servidor. A execução anterior falhou em 2 de 7, atribuídos ao teste: ele exigia 12:00 numa rodada que atravessou as 13:00 e procurava um título que a rolagem tinha tirado da tela. **Limite:** E-151 e E-152 não têm teste no emulador Android | Actions, `51805442607`; falha `51801945913` |

### Transições de pendências

| ID | Situação em 25/12/2026 | Fonte |
|---|---|---|
| Q-061 | Corrigir horários só depois desta correção publicada, ou recarregando o app antes de cada edição; no Android atual, a hora não pode ser corrigida | E-151, E-153 |

### Pendências

| ID | Pendência | Origem |
|---|---|---|
| Q-064 | **(autor)** Conferir as medições que foram editadas depois de outra na mesma abertura do app | E-151 |
| Q-065 | **(autor)** Exportar de novo os CSVs de período personalizado que ainda forem usados | E-154 |
| Q-066 | Fazer no próximo APK os passos A3d e A10 | E-151, E-152, E-153 |

## Entradas de 25/12/2026 — hora do envio, Voltar na edição e travamento no emulador

PR #183 levou a correção da edição à `staging` (`3b9ba48`), e o #184, à `main` (`e5982e5`). O resto desta seção está na branch `fix/voltar-da-edicao`. Nada foi testado em aparelho.

| ID | Decisão | Motivo |
|---|---|---|
| D-052 | A edição mostra "Enviada em", e o CSV ganha a coluna `enviada_em` no fim. É a hora do servidor na criação, que a edição não muda; numa medição feita sem rede, é a hora em que ela chegou ao servidor. Escolha do assistente | Achar medições com o horário errado (E-148) ou com os valores de outra (E-151) |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-157 | **Corrige E-148 e E-151: dá para suspeitar das medições afetadas.** Uma medição gravada com os valores de outra leva também o horário dela, a menos que ele tenha sido mudado: duas medições com o mesmo dia e hora são suspeitas. Nos dois defeitos, o horário da medição fica longe do envio. **Limites:** um horário escolhido à mão ou uma medição enviada depois de um período sem rede também ficam longe; os valores originais continuam sem recuperação pelo app | `src/lib/csv.test.ts`; `__tests__/app/(app)/edit-reading.test.tsx` |
| E-158 | **Voltar do Android na edição** leva ao Histórico; antes, levava a Registrar (limite de E-151) | `src/features/readings/useReturnToHistory.test.ts` |
| E-159 | **Salvar lembretes sem rede.** Os controles ficavam bloqueados sem explicação, e fechar o app perdia a mudança. Depois de 4 segundos sem resposta, Ajustes agora explica as duas coisas. **Limite:** sem rede, os lembretes continuam sem mudar | `src/features/reminders/reminder-lifecycle.test.tsx` |
| E-160 | **"BP Tracker isn't responding" de novo no emulador**, desta vez ao reabrir o app sem rede depois de fechá-lo; não voltou em 13 minutos. O app usava 0,1% de CPU e a máquina tinha carga baixa, o que **enfraquece a hipótese de lentidão** de E-145. A pilha da thread principal não foi registrada, por erro do diagnóstico, já corrigido. Na execução seguinte, 12 aberturas seguidas sem rede não travaram. **Causa desconhecida** | Actions, falha `51807477078`; `51810901506` |

### Transições de pendências

| ID | Situação em 25/12/2026 | Fonte |
|---|---|---|
| Q-057 | Reapareceu uma vez, sem relação encontrada com a mudança em teste. Aguarda nova ocorrência com o diagnóstico corrigido | E-160 |
| Q-061, Q-064 | A correção da edição está na `main`. Procurar no Histórico medições com o mesmo dia e hora; com D-052 publicado, comparar `data`/`hora` com `enviada_em` no CSV | E-157 |

## Entradas de 25/12/2026 — primeiro clique perdido na Web com o campo de data aberto

Branch `fix/fluxos-web`. Encontrado ao percorrer o app Web no Chromium com os emuladores.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-161 | **Com o campo de data aberto, o primeiro clique ou toque em "Salvar medição" se perdia, sem aviso, e nada era salvo.** O campo sumia ao perder o foco e o botão subia 64 px no meio do clique. O segundo clique salvava. A exportação CSV, o relatório PDF e a revisão de fotografia/voz usavam a mesma disposição, mas a perda só foi medida em Registrar. O campo agora cobre o botão que o abriu, sem deslocar a tela. Só a Web era afetada: no Android a data abre em janela própria. **Limite:** com o calendário do navegador aberto e a data preenchida por automação, Enter restaurou a data anterior; não se sabe se acontece com uma pessoa digitando | `npm run test:e2e:web`, teste "Com o campo de data aberto…" |

## Entradas de 25/12/2026 — uso do app Web em situações de risco

PR #185 mesclado na `staging` (`317bcdb`). O resto desta seção está na branch `fix/uso-real-web`.

| ID | Decisão | Motivo |
|---|---|---|
| D-053 | Na Web, sair com algo ainda não confirmado pelo servidor também avisa antes, dizendo que fica guardado no navegador e só sobe quando a mesma conta entrar de novo nele. Escolha do assistente | O app saía sem avisar, e a medição não aparecia em outro aparelho |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-162 | **Percurso no Chromium com emuladores, sem defeito encontrado:** trocar de conta não mostra dados nem rascunho da anterior; clique duplo em Salvar cria uma só medição; a segunda medição sem rede vira uma média e sobe uma vez; duas abas ficam em sincronia, e sair em uma sai na outra; abrir ou recarregar o Histórico pelo endereço funciona | Percurso manual por roteiro temporário, não versionado |
| E-163 | **Sair com medição pendente na Web não a perde:** ela sobe quando a mesma conta volta, inclusive depois de recarregar, e não aparece para outra conta. **Limite de privacidade:** os dados ficam no armazenamento do navegador depois de sair, sem aviso na tela de login; em computador compartilhado, é preciso apagar os dados do site | `npm run test:e2e:web`, teste "Sair com medição não enviada…" |
| E-164 | Endereço inexistente mostrava uma página de depuração em inglês; agora há uma em português, com saída para o início | `npm run test:e2e:web`, teste "Endereço que não existe…" |

| ID | Pendência | Fonte |
|---|---|---|
| Q-067 | Apagar do navegador a cópia local das medições ao sair, quando tudo já tiver sido enviado? | E-163 |

## Entradas de 25/12/2026 — Histórico com centenas de medições

Percurso no Chromium com 400 medições sintéticas, a 320, 412 e 1280 px, nos temas claro e escuro. Branch `fix/uso-real-web`.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-165 | **Volume:** com os dados já no servidor, o Histórico abriu em 1,2 a 2,5 s com 150, 400 e 1.200 medições. O CSV trouxe as 400 linhas, e o PDF (16 páginas) ficou pronto em cerca de 1 s. **Limite:** quando centenas de medições foram criadas pelo emulador com o app aberto, o Histórico ficou carregando sem terminar até recarregar a página; causa não investigada, por não ser um uso real | Percurso por roteiro temporário, não versionado |
| E-166 | **Gráfico de 30 dias no celular:** as datas do eixo se sobrepunham, cortadas ("2.2.2.3."). Agora aparecem só as que cabem, sempre com a mais recente, considerando a fonte do sistema | `src/components/bp/TrendChart.test.tsx` |
| E-167 | **Linha do Histórico com pulso:** a 412 px, "bpm" quebrava de linha; a 320 px, o selo de classificação cobria o valor. O pulso passou para a linha do horário | Inspeção visual no Chromium |
| E-168 | **PDF da Web:** o cabeçalho da tabela podia ficar sozinho no pé da página. Agora o título, o cabeçalho e o primeiro registro ficam juntos. **Limite:** o PDF do Android é gerado por outro caminho e não foi conferido neste ponto | `src/features/report/render-report-pdf.test.ts` |

## Entradas de 25/12/2026 — letras grandes

PR #186 mesclado na `main` (`f715f34`) e publicado na Web. Percurso no Chromium com zoom de 200% (206×440 px CSS), na branch `fix/uso-real-web`.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-169 | **Com letras grandes, não dava para salvar a segunda medição.** O convite, o formulário e o resumo dela não rolavam, e os botões ficavam fora da tela. Agora rolam, assim como o diálogo de confirmação | `npm run test:e2e:web`, teste "Com zoom de 200%…" |
| E-170 | **Valores encobertos ou cortados com letras grandes:** no Histórico, o selo de classificação cobria a pressão; na média da segunda medição, o último dígito era cortado. O selo agora desce quando não cabe ao lado, e o número grande quebra depois da barra. Corrigidos também: títulos de cartão cortados com reticências, conteúdo da exportação CSV cortado à esquerda e legenda do gráfico vazando | Mesmo teste (selo); inspeção visual no Chromium (demais) |

**Limite:** o zoom do navegador aproxima, mas não reproduz, a fonte grande do Android nem o teclado aberto sobre os diálogos; falta conferir em aparelho (item W7 do roteiro).

## Entradas de 25/12/2026 — leitor de tela

PRs #187 (`staging`) e #188 (`main`, `e64e8c7`) mesclados. Leitura da árvore de acessibilidade do Chromium, na branch `fix/leitor-de-tela`.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-171 | **Na Web, o leitor de tela não sabia o que estava marcado:** tema do app, período do gráfico, "Pulso e observação" aberto ou fechado e a caixa do consentimento. O react-native-web ignora `accessibilityState`; agora o estado vai também em `aria-*`. O período do gráfico passou de botões a opções exclusivas, como os demais seletores | `npm run test:e2e:web`, teste "Leitor de tela…" (não cobre o consentimento) |
| E-172 | **Títulos e diálogos:** nenhum título de Registrar, Histórico e Ajustes era anunciado como título, e os diálogos não tinham nome na Web. Corrigido; os títulos valem também para o Android | Mesmo teste |
| E-173 | **Excluir medição:** todos os botões tinham o mesmo nome, e a confirmação não dizia qual medição seria apagada. Agora os dois dizem o valor e a hora, para todos os usuários | Mesmo teste e `history.test.tsx` |
| E-174 | **Contraste:** nenhum texto abaixo de 4,5:1 em Registrar, Histórico, exportação CSV, Ajustes e entrada, nos temas claro e escuro. Mede só texto, não ícones nem bordas | Medição avulsa no Chromium, com controle positivo |
| E-175 | **PDF do Android:** em 87 posições da tabela na página, o cabeçalho nunca ficou sem linha abaixo. Aproximação no Chromium; não valida o motor do Android | Medição avulsa sobre `buildReportHtml`, com controle positivo |

**Limite:** nenhum leitor de tela real foi usado (TalkBack, NVDA ou VoiceOver); falta conferir com o TalkBack em aparelho.

## Entradas de 25/12/2026 — abertura da Web

Emulador na `main` (`e64e8c7`, release #188): 9 de 9 (execução 51837276983). Medições abaixo na branch `fix/leitor-de-tela`, com o export do produto servido em Brotli, rede de 1,6 Mbps e 150 ms e CPU 4× mais lenta, até a tela de entrada.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-176 | **Primeira abertura da Web: de 7,5 s para 5,8 s** (mediana de 4); com o cache do navegador, de cerca de 1,5 s para 1,2 s. O código inicial caiu de 5,8 MB para 4,3 MB (de 1,16 MB para 0,89 MB em Brotli) | Medição avulsa no Chromium sobre `npx expo export -p web` |
| E-177 | **De onde veio a redução:** o Sentry (1,2 MB) passa a ser baixado só no primeiro erro, e as mensagens do Zod em idiomas não usados (270 kB) saem do pacote, também no Android. Num export com endereço fictício, o primeiro erro baixou o SDK e tentou enviar o evento, já sem a mensagem. As regras de privacidade não mudaram | `crashReporter.web*.test.ts`, `metro.config.js` |
| E-178 | **A página se declarava em inglês**, o que pode dar voz inglesa ao leitor de tela e oferta de tradução. Agora é `pt-BR`. A espera pelo código, antes em branco, mostra "Carregando o BP Tracker…" nos temas claro e escuro | `npm run test:e2e:web`, teste "Leitor de tela…" (idioma); inspeção visual (espera) |

**Limites:** rede e CPU simuladas, não um celular. Se faltar rede no primeiro erro, o Sentry não é baixado e esse erro não é relatado; antes ele também não seria enviado sem rede.

## Entradas de 25/12/2026 — ativar e mudar lembretes

Branch `fix/lembretes-sem-rede`, a partir da `fix/leitor-de-tela`.

| ID | Decisão | Motivo |
|---|---|---|
| D-054 | Sem resposta do servidor em 4 segundos, a mudança nos lembretes passa a valer no aparelho e fica guardada nele até ser enviada. Se o servidor a recusar, voltam as preferências que ele tem. Substitui o limite registrado em E-159. Escolha do assistente, a confirmar pelo autor | Lembrete é local; depender da internet para mudá-lo contraria o objetivo do app |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-179 | **Ativar os lembretes falhava em silêncio ou com erro.** "Salvar horários" dizia "Horários salvos." mesmo com os lembretes desligados; ligar "Notificações" sem salvar antes dava erro, embora três horários aparecessem ativos; e um horário mudado sem salvar era ignorado. Agora ligar usa os horários da tela, e salvar com os lembretes desligados avisa que nada vai tocar | `__tests__/app/(app)/settings.test.tsx` |
| E-180 | **Abrir o app Android sem internet:** o cache do Firestore fica só em memória, então Ajustes mostrava "desligado" e 08:00/14:00/20:00 no lugar das preferências reais, e medir não dispensava o aviso seguinte. As preferências passam a ter uma cópia no aparelho, só da conta aberta e apagada na exclusão da conta | `reminder-lifecycle.test.tsx`, bloco "sem internet" |
| E-181 | **Mudar lembretes sem internet** vale no aparelho, sobrevive a fechar o app e é reenviado ao abrir | Mesmo bloco; `tools/e2e-android/e2e.mjs`, teste "sem rede, mudar os horários…" (emulador ainda não executado nesta entrada) |

**Limites:** nada foi testado em aparelho. Se a mesma conta mudar os lembretes em outro celular enquanto este tem uma mudança por enviar, vale a que chegar por último ao servidor.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-182 | **E-179 e E-181 confirmadas no emulador Android 14:** 10 de 10 testes no commit `ad7270a`. Ligar os lembretes sem salvar horários antes agendou os três da tela; em modo avião, retirar as 20:00 mudou a agenda, a mudança voltou depois de forçar a parada do app e chegou ao servidor quando a rede voltou | Execução 51841218097 de `android-e2e.yml` |

## Entradas de 25/12/2026 — segunda medição e teclado

Branch `fix/registro-rapido`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-055 | Cada etapa da segunda medição (convite, digitação e resumo) se encerra após 10 minutos sem avançar. A primeira medição já está salva; números digitados e não salvos na segunda se perdem. Escolha do assistente, a confirmar pelo autor | O protocolo sugere cerca de 1 minuto entre as duas; horas depois, já é outra medição |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-183 | **O convite da segunda medição não expirava.** Com o app ainda aberto horas depois, ele cobria a tela, e aceitá-lo fazia a medição nova virar média dentro da antiga. Reproduzido na Web com 6 horas de intervalo: 120/80 e 150/95 viraram um só registro, 135/88, no horário da primeira. O contador também ficava parado com o app em segundo plano | `useSecondMeasurementFlow.test.ts`, "com o tempo passando"; e2e da Web, "O convite da segunda medição…"; e2e do Android, "o convite esquecido…" (emulador ainda não executado nesta entrada) |
| E-184 | **O convite cobria outra aba** se a pessoa saísse de Registrar antes de o salvamento terminar. Agora espera a volta | Mesmo e2e da Web; `__tests__/app/(app)/index.test.tsx` |
| E-185 | **Teclado:** Enter na Diastólica perdia o foco, e na segunda medição uma sistólica de dois dígitos não avançava. Enter agora leva de campo em campo até Salvar, que exige outro Enter. No Android, a segunda medição ganha a tecla "próximo", e "concluído" continua só recolhendo o teclado | E2e da Web, "Só com o teclado…" |

**Limites:** uma média feita antes desta correção guarda as duas leituras em `sessionReadings`, mas não o horário da segunda. Por isso o app não consegue apontar quais juntaram medições distantes.

## Entradas de 25/12/2026 — toque no lembrete

Branch `fix/lembrete-abre-formulario`, a partir da `fix/registro-rapido`.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-186 | **Só o primeiro lembrete tocado abria com o cursor na Sistólica.** Com o app ainda aberto, os seguintes mostravam o formulário sem o teclado: o parâmetro da rota continuava o mesmo, e nada mudava. O parâmetro agora é retirado depois de usado | `__tests__/app/navigation.test.tsx`, "toque no lembrete", com o roteador real; e2e do Android, "o lembrete seguinte…" (emulador ainda não executado nesta entrada) |
| E-187 | **Lembrete tocado com as boas-vindas abertas** montava uma segunda tela Registrar. Agora o que está por cima é fechado antes | Mesmo teste com o roteador real |
| E-188 | **E-183 e E-186 confirmadas no emulador Android 14:** 12 de 12 testes no commit `9538485`, que contém também a `fix/registro-rapido`. O convite esquecido some e a medição seguinte vira um registro próprio; tocar no lembrete das 14:00 e no das 08:00 do dia seguinte, com o app ainda aberto, abre o formulário com o teclado | Execução 51847700878 de `android-e2e.yml` |

## Entradas de 25/12/2026 — causa do travamento na abertura (responde E-145 e E-160)

Branch `fix/travamento-ao-abrir`, a partir da `fix/lembrete-abre-formulario`.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-189 | **Causa do "BP Tracker isn't responding".** Em cerca de 1% das aberturas, o Android 14 ou mais novo liga o GWP-ASan, um verificador de memória. Na pilha do app travado, ele é interrompido por um sinal ao percorrer a pilha do Hermes, com a trava do alocador presa; o Crashlytics trata o sinal, cria um processo e espera pela mesma trava. A thread principal nunca volta. Encontrado na 66ª de até 300 aberturas sem rede; antes, na 10ª de outra execução. A rede não aparece na pilha: a falha pode ocorrer em qualquer abertura. É *inferência* que E-145 e E-160 tenham a mesma causa, porque aquelas execuções não guardaram a pilha | Execução 51850227046 de `android-e2e.yml` (`aberturas: 300`); falha anterior em 51846855307 |

**Correção:** `android:gwpAsanMode="never"` no manifesto (`tools/with-gwp-asan-off.js`), conferido no prebuild. O verificador só serve para achar erros de memória em código nativo; o app não perde função. Exige APK novo.

**Limites:** visto só no emulador x86_64. Celulares usam outro processador (arm64), e não se sabe se a falha ocorre neles. O defeito de origem está entre o GWP-ASan, o Hermes e o Crashlytics, e não foi corrigido lá.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-190 | **Correção de E-189 sem travamento em 613 aberturas sem rede** no commit `a442830`: 300 e 301 em duas buscas e 12 na bateria completa, que passou com 12 de 12. Se a chance por abertura fosse a de 1% vista antes, passar em todas teria probabilidade abaixo de 1% | Execuções 51852626144, 51852628081 e 51852624011 de `android-e2e.yml` |

## Entradas de 25/12/2026 — exportação e Histórico sem resposta do servidor

Branch `fix/exportar-sem-rede`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-056 | Quando o servidor não responde ou uma medição não pode ser lida, o CSV só é gerado depois de um aviso dizendo o que falta. O CSV do Android passa a ficar no cache do app e é apagado 5 minutos depois do compartilhamento. Escolha do assistente | O arquivo pode ir para o médico; o PDF já avisava e já apagava a sua cópia |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-191 | **O CSV deixava de fora, sem avisar, a medição salva sem internet.** Reproduzido na Web: com 124/79 salva sem rede, o arquivo trazia só a anterior. A medição ainda não tinha a hora do servidor e era tratada como ilegível. O PDF usava a mesma leitura, mas contava a medição como omitida nos avisos. **CSVs exportados sem internet podem estar incompletos** | E2e da Web, W1/W2; `readings.repo.report.test.ts` |
| E-192 | **"Nenhuma medição ainda" para quem tem medições.** Sem resposta do servidor e sem cache, o Histórico convidava a registrar a primeira. É a situação do Android ao abrir sem internet, porque lá o cache do Firestore fica só em memória. Agora a tela diz que as medições não carregaram, e uma lista parcial avisa que pode estar incompleta | E2e da Web, "Sem servidor nem cache…"; `__tests__/app/(app)/history.test.tsx`; e2e do Android, "reabrir sem rede…" (emulador ainda não executado nesta entrada) |
| E-193 | **No Android, todo CSV exportado ficava guardado no app**, inclusive depois de sair ou excluir a conta. Os arquivos antigos são apagados na próxima abertura | `src/lib/file.native.test.ts`; `useSession.test.tsx` |
| E-194 | **Observação iniciada por `-`, `+`, `=` ou `@`** pode ser lida como fórmula pela planilha. O CSV passa a proteger essas observações com um apóstrofo. *Baseado no comportamento conhecido do Excel; não testado nele* | `src/lib/csv.test.ts` |

**Limites:** a proteção de E-194 deixa o apóstrofo visível na planilha. A coluna `enviada_em` traz "pendente" para o que o servidor ainda não confirmou.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-195 | **E-192 confirmada no emulador Android 14:** 12 de 12 testes no commit `a4e6716`. Reaberto em modo avião com uma medição no servidor, o app mostra "Suas medições não carregaram", e a medição aparece quando a rede volta | Execução 51877380044 de `android-e2e.yml` |

## Entradas de 26/12/2026 — formas usuais de dizer a medição

Branch `fix/voz-frases-comuns`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-057 | A voz aceita `12x8`, "máxima/mínima", "pulsação", "frequência cardíaca" e "70 batimentos", com a tabela em [task-14](../task-14-parser-pt-br.md#26122026--formas-usuais-acrescentadas). A revisão e a confirmação não mudam, nem a exigência de hipóteses unânimes (D-011). Escolha do assistente | A spec §3.3, item 5, exige documentar e testar formas novas |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-196 | **A voz recusava ou deixava incertas formas comuns**, como "12 por 8 com 70 batimentos" e "a pressão está em 12 por 8": 21 frases dos testes novos não eram reconhecidas por inteiro. Numa comparação com a versão anterior, em 369.869 frases sintéticas distintas (2.786 com algum valor reconhecido antes), nenhum valor já reconhecido mudou | `interpret-voice-pt-br.test.ts`; a comparação usou um roteiro temporário, não versionado |
| E-197 | **Uma hipótese "12x8" derrubava a fala inteira:** ao lado de "12 por 8", as interpretações divergiam e o resultado era `ambiguous-result`. *Pode* explicar parte das falhas das frases curtas no Samsung (E-042, E-090), mas **não há prova**: o app não registra as hipóteses, por privacidade | `voice-hypotheses.test.ts` |

**Pendente de aparelho:** repetir F1 ("doze por oito") no APK novo e anotar quantas de 10 tentativas acertam.

## Entradas de 26/12/2026 — horários dos lembretes em Ajustes

Branch `fix/horarios-dos-lembretes`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-058 | Ajustes não salva horários repetidos nem uma lista vazia; para não receber avisos, a pessoa desliga "Notificações". "Salvar horários" continua necessário, e a tela passa a dizer quando há alteração não salva. Escolha do assistente | A tela não pode mostrar avisos que não vão tocar |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-198 | **Desligar um horário embaralhava os outros ao reabrir Ajustes.** O servidor só guarda os ligados, e a tela os recolocava pela posição: com 14:00 e 20:00 salvos, mostrava 14:00, 20:00 e um segundo 20:00 desligado. Os avisos agendados estavam certos; religar o terceiro horário é que criava um repetido | `src/lib/reminder-slots.test.ts`; `__tests__/app/(app)/settings.test.tsx` |
| E-199 | **A tela podia mostrar avisos que não tocariam:** dois horários iguais davam um aviso só, e salvar sem nenhum horário dizia "Horários salvos." e, ao reabrir, mostrava os três ligados | `reminder-lifecycle.test.tsx`, "recusa horários…"; `settings.test.tsx` |
| E-200 | **Alteração não salva se perdia sem aviso**, e uma mudança feita em outro aparelho não aparecia com o app já aberto | `settings.test.tsx`, "horários dos lembretes" |

**Limite:** o horário desligado não é guardado. Um horário personalizado que foi desligado volta ao padrão do período (08:00, 14:00 ou 20:00) quando o app é reaberto.

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-201 | **E-198 conferida no emulador Android 14:** 12 de 12 testes no commit `164b776`. Com o horário da manhã desligado sem rede e o app reaberto, Ajustes mostra desligado o primeiro horário, e os avisos das 14:00 e das 20:00 continuam agendados | Execução 51890047770 de `android-e2e.yml` |

## Entradas de 26/12/2026 — uso ao acaso e sinal fraco

Branch `test/uso-aleatorio`, a partir da `staging`. Dois simuladores sorteiam ações (salvar, corrigir, excluir, perder a rede, perder a resposta do servidor, fechar e reabrir) e comparam o servidor e a lista com o que o app disse que guardou.

| ID | Decisão | Motivo |
|---|---|---|
| D-059 | Ao abrir, o app espera o servidor confirmar a conta por cerca de 5 s, e não por 30 s (Web) ou 60 s (Android). Durante a abertura, `navigator.onLine` é informado como falso ao SDK do Auth, que então usa o seu próprio prazo curto. Escolha do assistente | Limitar só o `fetch` não bastaria: o SDK espera antes pelo App Check. A solução depende de um detalhe interno do SDK; `limit-auth-opening.test.ts` usa o SDK real e falha se isso mudar |
| D-060 | Só o primeiro login espera a gravação do perfil. O aceite da privacidade já confirmado vale mesmo com outra escrita do perfil pendente. Escolha do assistente | A espera segurava a abertura sem proteger nada; o aceite ainda não confirmado continua sem liberar o app |
| D-061 | O simulador do Android roda no `test:rules` com 12 roteiros; os lotes grandes e o simulador da Web ficam fora do CI. Escolha do assistente | Os lotes levam minutos, e os tempos variam com a carga da máquina |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-202 | **No Android, uma correção podia ser perdida em três situações**, todas com escrita interrompida: corrigir logo ao reabrir o app (a versão antiga da fila sobrescrevia a nova); corrigir ou excluir enquanto a fila ainda era lida; e corrigir enquanto a confirmação anterior era apagada do disco (a cópia ficava presa e era reenviada na abertura seguinte) | `tests/offline-resume.rules.test.ts`; `reading-outbox.test.ts` |
| E-203 | **Medição salva aparecia como recusada.** Se a resposta do servidor se perdia, a repetição da criação era recusada pelas rules e o app dizia "ainda não foi aceita", com risco de registro em dobro. Agora o app confere se ela já está no servidor | `tests/random-use.rules.test.ts` |
| E-204 | **Simulador do Android:** antes das correções, 19 de 60 roteiros tinham problema. Depois delas, um lote de 1.500 teve 2 roteiros sem sincronizar. As causas achadas são do ambiente de teste: o cliente gRPC guardava a falha de uma porta reaproveitada (corrigido), e o emulador mandou a quem reconectou uma lista com horário posterior ao de uma gravação confirmada, mas sem ela. No último lote de 1.000, nenhuma medição foi perdida ou duplicada. Em raros casos (o teste aceita até 1%) a lista só é confirmada ao reabrir, e nem todos têm a causa provada | `USO_RODADAS=1000`, `USO_SEMENTE=8000` e `USO_PARALELO=12` em `tests/random-use.rules.test.ts` |
| E-210 | **Simulador da Web:** 100 de 100 roteiros no último lote. Antes, 4 falhas em 260: três demoraram a sincronizar e uma está nos limites abaixo. Para as três, o defeito do emulador descrito em E-204 é a causa *provável*, não provada. Agora o simulador recarrega a página quando isso acontece e exige que resolva | `USO_RODADAS=100`, `USO_SEMENTE=1000` e `USO_PARALELO=5` em `tools/e2e-web/random-use.mjs` |
| E-205 | **Sinal fraco e falta de rede na abertura:** recarregar a Web sem rede deixava a tela carregando para sempre, e com o servidor mudo a abertura esperava até 30 s (Web) ou 60 s (Android). No emulador Android 14, com o servidor mudo, o app abriu em 9 s | E2e da Web, "recarregar"; execução 51897977658 de `android-e2e.yml` (13 de 13, commit `7e11fcf`); repetida na 51950189109 (13 de 13, commit `b4e6a1f`) |
| E-206 | **Entrar ou sair podia falhar sem mensagem nenhuma** | `useSession.test.tsx`; `useSignOut.test.ts`; e2e da Web, login sem rede |
| E-207 | **Telas que só giravam com o servidor mudo:** o Histórico levava mais de 12 s para dizer que as medições não carregaram (agora 3 s); o aceite da privacidade e a exclusão da conta não diziam nada (agora avisam depois de 10 s, e a operação continua) | `history.test.tsx`; `useAcceptPrivacyConsent.test.ts`; `settings.test.tsx` |
| E-208 | **O Histórico não mostrava o ano:** uma medição de 30 de setembro de 2025 aparecia igual a uma de 2026 | `src/lib/datetime.test.ts` |
| E-209 | **O gráfico de 7 e 30 dias incluía um dia a mais** depois de o horário de verão mudar à meia-noite, como em Havana e no Cairo. Em São Paulo, a comparação não achou diferença. Gráfico, PDF, CSV e contagem da semana foram comparados em 1.500 conjuntos sintéticos por fuso, em sete fusos | Roteiro temporário, não versionado; a correção não tem teste automático, porque o fuso do Jest é fixo por processo |

**Limites:** com dois aparelhos na mesma conta, uma escrita antiga não confirmada pode, ao reabrir, sobrescrever a correção feita no outro ou recriar uma medição excluída lá. Com duas abas e sem rede, recarregar uma delas menos de 0,1 s depois de excluir deixa a linha visível na outra, e uma correção feita ali se perde, porque a medição já foi excluída. Entrar na conta com o servidor mudo ainda leva cerca de 30 s até a mensagem.

**Pendente de aparelho:** abertura com sinal fraco real, em que o App Check também demora.

## Entradas de 26/12/2026 — teclado, letra no máximo e temas no Android

Branch `test/android-telas-e-tema-escuro`, a partir da `staging` (contém a `test/android-exportacao-e-letra-grande`). O e2e do Android passou a percorrer as telas com o teclado aberto, a letra no máximo e os dois temas, e as capturas foram olhadas uma a uma.

| ID | Decisão | Motivo |
|---|---|---|
| D-062 | O conteúdo se ajusta ao teclado também no Android, e as telas sem barra de abas terminam acima dos botões do sistema. Escolha do assistente | O Expo desenha o app de borda a borda, e com isso o Android não encolhe mais a janela |
| D-063 | No Android, os campos de número são declarados como de várias linhas, com a tecla de avançar preservada. Escolha do assistente | O Android acha que um campo centralizado de uma linha tem conteúdo escondido ao lado e fica com o gesto de arrastar. Era a saída sem mexer no React Native |
| D-064 | As telas dividem uma só escuta das medições, e só os documentos que mudaram são validados de novo. Pedido do autor para entrar neste PR | Seis partes do app escutavam a mesma lista, e cada gravação revalidava tudo em cada uma |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-211 | **O teclado cobria o campo em uso no Android.** Em Registrar, com letra normal, Pulso e Observação ficavam atrás dele; com a letra no máximo e o aviso inicial na tela, também Sistólica e Diastólica. Com a correção, nenhum campo medido fica coberto, inclusive na segunda medição e na edição | Antes: execução 51956879049 de `android-e2e.yml`. Depois: execução 51972487844 |
| E-212 | **Na apresentação, "Próximo" ficava atrás dos botões do Android:** com a navegação de três botões, o toque ia para o sistema, e só "Pular" saía dali | Antes: execução 51961183059. Depois: 51963656754; `Screen.test.tsx` |
| E-213 | **Relógio e bateria quase invisíveis no tema claro** (contraste 1,0). Agora o contraste medido vai de 4,1 a 20 nas telas percorridas, nos dois temas | Execução 51963656754; `__tests__/app/_layout.test.tsx` |
| E-214 | **Com a letra no máximo, o gráfico cortava os números do eixo: 220 aparecia como "22".** As datas do gráfico também saíam cortadas, e "Diastólica", "Observação" e o ano no período do CSV partiam em duas linhas | Antes: execução 51958611225. Depois: execução 51972487844; `TrendChart.test.tsx` |
| E-215 | **CSV e PDF chegam à folha de compartilhamento do Android** com as medições certas, acentos, BOM e uma linha por medição. O PDF foi conferido visualmente: gráfico, tabela e médias corretos | Execução 51956893345 |
| E-216 | **Arrastar a tela com o dedo sobre a Sistólica ou a Diastólica não rolava a página no Android,** nem com letra normal | Antes: execução 51966510394 (título na mesma posição depois do arraste). Depois: execução 51972487844 |
| E-217 | **A seta de "Pulso e observação" sumia no Android com o bloco aberto,** em qualquer tamanho de letra | Capturas da execução 51961755134; `__tests__/app/(app)/index.test.tsx` |
| E-218 | **Salvar com histórico longo ficou mais rápido:** com 1.095 medições (um ano), de 562 ms para 340–434 ms; com 3.285, de 1.462 ms para 591–694 ms. Medido no contêiner, não em celular | Roteiro temporário, não versionado; o comportamento está em `useReadings.test.ts` |
| E-219 | **A revisão do PDF abria no meio do resumo** para quem rolou até "Preparar relatório". Agora começa pelo título | `ExportPdfDialog.test.tsx` |
| E-220 | **Bateria completa no emulador Android 14:** 17 de 17 testes, com todas as mudanças acima. O teste do PDF confere a chegada do arquivo; a posição da revisão (E-219) só tem teste no Jest | Execução 51972668323, commit `82174d8` |

| ID | Pendência | Origem |
|---|---|---|
| Q-068 | **(autor)** Gravar uma marca de exclusão, para uma medição excluída em outro aparelho não voltar? Muda as rules | Limites de E-210 |
| Q-069 | **(autor)** Guardar a hora da última alteração em cada medição, para a correção mais nova prevalecer entre aparelhos? Muda as rules | Limites de E-210 |

**Limites:** no emulador, a faixa dos botões do Android ficou clara no tema escuro, que foi ligado com o app aberto; corrigir exige a dependência `expo-navigation-bar`. Além disso, o calendário e o relógio do sistema usam a cor padrão (verde). O emulador usa a navegação por três botões; a navegação por gestos e as fontes próprias de cada fabricante não foram conferidas.

**Pendente de aparelho:** repetir A6 e A7 no próximo APK, com o teclado aberto.

## Entradas de 26/12/2026 — celular pequeno, deitado e com Android 10

Branch `test/celular-pequeno`, a partir da `staging`. O e2e do Android passou a percorrer o app em três condições não conferidas antes: tela de 360 dp com gestos e a letra no máximo, celular deitado e Android 10. A entrada `android` do workflow escolhe a versão.

| ID | Decisão | Motivo |
|---|---|---|
| D-065 | Os seis diálogos dividem um fundo único (`DialogBackdrop`), que respeita o relógio, os botões do sistema e o teclado. Escolha do assistente | Cada diálogo repetia o próprio fundo, e nenhum descontava o relógio |
| D-066 | No tema escuro, o interruptor ligado usa o azul `#2563EB` com a bolinha clara, e não a primária do tema. Escolha do assistente | No Android a bolinha passa da faixa: precisa de 3:1 sobre ela e sobre o fundo. Com a primária do tema escuro, nem o branco atinge isso |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-221 | **Deitado, a segunda medição era digitada às cegas:** o Android trocava o app por um editor em branco, sem dizer se o número era a sistólica ou a diastólica. Agora o formulário continua à vista | Antes: capturas da execução 51977506843 de `android-e2e.yml`. Depois: execução 51986864609; `__tests__/app/(app)/index.test.tsx` |
| E-222 | **Virar o celular não apaga o que foi digitado,** e o caminho até salvar, o Histórico, o PDF e os Ajustes funcionam deitado | execução 51986864609 |
| E-223 | **Os diálogos altos cobriam o relógio no Android** | Antes: execução 51971946128. Depois: 51974916679; `ConfirmDialog.test.tsx` |
| E-224 | **Na apresentação, quem rolava até "Próximo" começava o passo seguinte pelo meio** | Antes: captura do passo 3 na execução 51971946128. Depois: 51974916679; `OnboardingScreen.test.tsx` |
| E-225 | **Com 360 dp, gestos e a letra no máximo, o app pode ser usado de ponta a ponta,** sem texto cortado de lado | Execução 51974916679 |
| E-226 | **No tema escuro, os interruptores ligados pareciam cortados ao meio:** no Android, a bolinha era da cor do fundo. O defeito já estava em capturas dadas como conferidas | `ajustes-escuro` na execução 51979745704; `__tests__/theme/contrast.test.ts` |
| E-227 | **Android 10:** 17 de 19 em `2af97f2`, sem defeito do app nas duas falhas: o CSV abriu direto no único app de e-mail do emulador, e o roteiro não rolou até "Como usar o app". Por isso, nessa versão, o PDF compartilhado e a apresentação no celular pequeno ficaram sem conferir. Medição sem rede, lembretes, teclado e celular deitado passaram | Primeira: execução 51980893541. Final: 51986882772 |
| E-228 | **Uma reprovação na bateria do Android 14 não foi atribuída ao app:** numa reabertura, ele não voltou à tela. O sinal dela (abertura `WARM`) reapareceu 3 vezes em 36 ao fechar o app enquanto o Android recriava a tela, e nenhuma em 12 com pausa; o sumiço em si não se repetiu. O roteiro passou a esperar e a registrar o motivo se voltar a ocorrer | Falha: execução 51979745704. Repetição: 51985216516 |
| E-229 | **Bateria completa no emulador Android 14:** 19 de 19 em `2af97f2`. Depois dele só mudou documentação | Execução 51986864609 |

| ID | Situação | Fonte |
|---|---|---|
| Q-031 | B5 encerrado por leitura do código: cada etapa da voz tem prazo de 5, 10 ou 30 s, e a captura para quando o app sai de cena; o microfone só fica bloqueado até reiniciar se a própria limpeza falhar, o que é proposital. T4 (teste executável do Kotlin) segue aberto | `LocalSpeech.kt`; `AferiVoiceModule.kt` |
| Q-070 | **(autor)** Adicionar `expo-navigation-bar`, para a faixa dos botões do Android acompanhar o tema escuro? É só aparência e exige APK novo | Limites da seção anterior |

**Limites:** o emulador não reproduz os teclados e as fontes de cada fabricante.

**Pendente de aparelho:** uma medição com a segunda leitura, com o celular deitado.

## Entradas de 26/12/2026 — nome único e telas largas

Branch `fix/apresentacao-pdf`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-067 | **O app se chama Aferi em todas as telas** (escolha do autor em 26/12/2026). Não mudam o pacote `com.ramonmenz.bptracker`, o link `bptracker://`, o slug do Expo, o projeto do Firebase nem as chaves salvas no aparelho | O relatório em PDF dizia Aferi e o resto, BP Tracker. Mudar o pacote criaria outro app no celular; mudar as chaves apagaria preferências |
| D-068 | A troca de nome não muda `PRIVACY_POLICY_VERSION`, então não pede a autorização de novo. Escolha do assistente | Os dados tratados e as finalidades são os mesmos |
| D-069 | O conteúdo tem no máximo 720 px de largura, no centro. Escolha do assistente | Na Web em janela larga, os cartões ocupavam a tela inteira |
| D-070 | Se o PDF não fica pronto em 8 s, o app começa outra tentativa, até três, e usa a primeira que terminar. Escolha do assistente | O defeito está no `expo-print` e não tem correção publicada; refazer dispensa dependência nova |
| D-071 | Na Web, saem do pacote as bibliotecas de gestos e animações e o `re2js` do Firestore. Escolha do assistente | O app não usa nenhum deles na Web |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-230 | **Nenhum texto do app, da Web ou da política usa o nome antigo** | `__tests__/app-name.test.ts`, que apontava 10 arquivos antes da troca |
| E-231 | **Na Web em janela larga, o conteúdo ocupava até 1.300 px.** Agora fica numa coluna de 720 px. No celular deitado, sobram margens pequenas | Teste "Numa janela larga…" de `tools/e2e-web/e2e.mjs`; execução 51991680197 de `android-e2e.yml` |
| E-232 | **A apresentação prometia o que não existe na Web:** lembretes, com botão para configurá-los. Agora a Web diz que eles são do app Android. O texto também passou a citar o relatório em PDF, e não só a planilha | `OnboardingScreen.test.tsx`; fluxo W4 do e2e da Web |
| E-233 | **Com a letra no máximo, dois títulos da apresentação quebravam no meio da palavra e botões de duas linhas ficavam alinhados à esquerda** | Títulos: antes, capturas do Android 10 na execução 51994782599; depois, capturas da 52014404302. Botões corrigidos na mesma 51994782599 |
| E-234 | **O ícone tinha uma moldura branca de 2 px com falhas.** Aparecia na Web instalada; o Android 8 ou mais novo usa outro arquivo, que já estava limpo | `assets/icon.png`, `public/icons/icon-*.png` e favicons |
| E-235 | **O PDF podia nunca ficar pronto no Android.** O `expo-print` 57.0.2 não guarda referência à WebView que monta o arquivo; se o Android limpa a memória do app nesse meio-tempo, a resposta não chega e o relatório para no prazo de 30 s. Forçando a limpeza, travou em 5 de 9 tentativas, sempre na montagem; sem forçar, em nenhuma de 38. A versão 58.0.9 tem o mesmo código | Forçado: execução 52012562360. Sem forçar: 52012545457 e 52012577943. Apareceu na bateria 51999583261, cuja causa exata não foi provada |
| E-236 | **Com a correção (D-070), a mesma limpeza forçada:** 8 de 8 relatórios prontos, alguns só na segunda ou na terceira tentativa | Execução 52014371362; `report-pdf-platform.native.test.ts`; o teste de compartilhamento do e2e passou a forçar a limpeza |
| E-237 | **A Web baixa 25% menos para abrir:** o arquivo principal foi de 4,3 MB para 3,1 MB (998 para 748 KB comprimido). A tela de entrada aparece em 5,2 s, e não em 6,8 s, simulando 1,6 Mb/s e processador 4 vezes mais lento | Roteiro temporário, não versionado; `__tests__/web-bundle.test.ts` impede a volta das bibliotecas |
| E-238 | **Android 10:** bateria completa, 19 de 19 em `ea9c665` | Execução 52014404302 |
| E-239 | **Android 14:** bateria completa, 19 de 19 em `ea9c665`. O commit seguinte só tira bibliotecas da Web; nele, o teste de CSV e PDF passou de novo | Execuções 52014386882 e 52018885381 |

**Fora do repositório:** o nome que o Google mostra ao entrar vem do console do Google Cloud e só o autor pode mudá-lo.

## Entradas de 26/12/2026 — esperas sem prazo e gráfico à parte

Branch `fix/esperas-sem-prazo`, a partir do PR #204.

| ID | Decisão | Motivo |
|---|---|---|
| D-072 | **CSV e PDF esperam o servidor por 10 s e então usam a cópia do aparelho**, com o aviso de que ela pode estar incompleta. Escolha do assistente | É o prazo que o próprio SDK do Firestore usa ao conectar, mas não numa conexão já aberta que se cala |
| D-073 | Na Web, a biblioteca do gráfico é baixada 1,5 s depois que o app abre, e não junto com ele. Se falhar ou passar de 10 s, só o lugar do gráfico avisa e oferece tentar novamente. Escolha do assistente | Quem só registra uma medição não precisa esperar por ela |
| D-074 | A exclusão de conta continua sem prazo. Escolha do assistente | Ela já avisa depois de 10 s (E-207); interrompida no meio, o app não saberia o que já foi apagado |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-240 | **Com o app aberto e o servidor mudo, o CSV de um período girava sem fim e sem mensagem** (mais de 100 s medidos na Web); o PDF desistia em 30 s. Agora o aviso aparece em cerca de 10 s | `readings.repo.report.test.ts`; teste "Se o servidor se cala…" em `tools/e2e-web/e2e.mjs` |
| E-241 | **No Android 14, o CSV com o servidor mudo oferece o que está no aparelho.** O PDF nessa situação só foi conferido na Web | Execução 52020128763 |
| E-242 | **A Web baixa mais 14% a menos para abrir:** 748 para 645 KB comprimidos. A tela de entrada aparece em 4,8 s, e não em 5,3 s, simulando rede e processador lentos | `npx expo export -p web`; `useTrendLineChart.web.test.ts`; `__tests__/web-bundle.test.ts` |
| E-243 | **Sem o arquivo do gráfico, o Histórico funciona**, e tentar novamente o mostra | Teste "Se o gráfico não é baixado…" em `tools/e2e-web/e2e.mjs` |
| E-244 | **Android 14:** bateria completa, 20 de 20 em `22b70b5`, com o teste novo do CSV | Execução 52021404267 |

## Entradas de 27/12/2026 — Web sem internet, relatório longo e lembretes após reiniciar

Branch `fix/proxima-leva`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-075 | **A Web guarda no navegador os arquivos do app, e só eles** (`public/app-sw.js`), 10 s depois da abertura. A rede tem prioridade, com espera de 3 s; uma página nova só substitui a guardada depois que os arquivos dela chegam inteiros. Escolha do assistente | As medições já ficavam no navegador, mas a página não abria sem internet. Guardar logo na abertura a deixava mais lenta |
| D-076 | **Os prazos do relatório crescem com o tamanho dele** acima de 500 medições (`src/lib/report/report-wait.ts`): com 2.990, a preparação espera até 92 s, e não 30 s. Escolha do assistente | Num aparelho lento, o relatório era descartado quase pronto |
| D-077 | **CSV e PDF esperam até 25 s, e não 10 s, quando o servidor está respondendo**; um pedido mínimo, feito antes do grande, mostra isso. Complementa D-072. Escolha do assistente | Uma lista longa ainda baixando era tratada como servidor mudo |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-245 | **Leitor de tela na Web:** os títulos não tinham nível, a página não tinha região principal e a mensagem de erro não era ligada ao campo. Conferido na árvore de acessibilidade e com o axe em 11 telas, **não com um leitor de tela real** | Teste "Leitor de tela…" em `tools/e2e-web/e2e.mjs` |
| E-246 | **Fechada e reaberta sem internet, a Web abre com as medições, registra e envia quando a rede volta.** Só no Chromium; **Safari não testado** | Testes "Fechada e reaberta…" e "O app guardado no navegador…" em `tools/e2e-web/e2e.mjs` |
| E-247 | **Os lembretes sobrevivem à atualização por cima e ao reinício:** a agenda volta igual, em horário exato, e o aviso seguinte chega sem abrir o app. Android 14 | Execução 52055583866; teste "depois de atualizar o app e de reiniciar…" em `tools/e2e-android/e2e.mjs` |
| E-248 | **Relatório de 2.990 medições no Android:** pronto em cerca de 14 s numa máquina; em outra, mais lenta e sem as tentativas de D-070, não ficou pronto nas duas vezes. Com 1.095, de 7 a 11 s | Execuções 52053274513 e 52053289566; `useReportPdf.test.ts` e `report-pdf-platform.native.test.ts` |
| E-249 | **O relatório dizia "Cobertura não confirmada" com o servidor respondendo**, quando a leitura passava dos 10 s de D-072. O PDF saía completo. Corrigido em D-077 | Capturas da execução 52055620844, com aparelho sobrecarregado; `readings.repo.report.test.ts` |

**Limites:** os lembretes ficam no horário do fuso anterior até o app ser aberto depois de uma viagem; o `expo-notifications` não trata a mudança de fuso. Remover `public/app-sw.js` não o desliga em quem já abriu a Web: é preciso publicar no mesmo endereço um que se apague.

## Entradas de 27/12/2026 — Travadas com histórico longo no Android

Branch `perf/historico-em-partes`, a partir de `fix/proxima-leva`.

| ID | Decisão | Motivo |
|---|---|---|
| D-078 | **No Android, o app escuta primeiro os últimos 35 dias; as medições mais antigas só chegam quando o Histórico é aberto**, ou se não houver recentes. Chegam em partes de 30 dias, com pausa entre elas (`src/features/readings/history-windows.ts`). A Web continua com uma escuta só. Escolha do assistente | O Firestore processa sem interrupção tudo o que recebe, e a cada gravação confere de novo tudo o que está sob escuta |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-250 | **O app congelava ao abrir com rede:** com 1.095 medições, de 2,5 a 4,8 s; com 2.990, de 6,9 a 13,2 s, conforme a máquina do emulador. Em partes, a maior travada foi de 0,3 a 0,8 s | Execuções 52060790574 e 52066641096 (antes), 52063491451 e 52066609262 (depois), nas branches `diag/pulso-*` |
| E-251 | **Salvar também travava:** 1,2 s e 1,1 s com 1.095 medições; 3,3 s e 2,7 s com 2.990. Com o Histórico ainda não aberto, a maior travada passou a 0,3 s nos dois casos | Execuções 52066641096 (antes) e 52066609262 (depois) |
| E-252 | **Nenhuma medição perdida, duplicada ou fora da lista** em 300 roteiros de uso ao acaso com quedas de rede, medições de até quatro meses atrás e mudança de data entre partes | `tests/random-use.rules.test.ts` com `USO_RODADAS=100` e `USO_SEMENTE` 1000, 3000 e 5000 |

**Limites:** medido no emulador, não em aparelho. Depois de abrir o Histórico, salvar ainda trava como antes até o app ser fechado (cerca de 1 s com 1.095 medições). Fechar as escutas ao sair da tela resolveria, mas baixaria o histórico de novo a cada visita. A lista completa demora mais para terminar de chegar, com o aviso "Carregando medições mais antigas…" no fim dela. O CSV e o PDF continuam lendo tudo de uma vez.

## Entradas de 27/12/2026 — Erro acusado no meio da digitação

Branch `fix/erro-no-leitor-de-tela`, a partir da `staging`.

| ID | Decisão | Motivo |
|---|---|---|
| D-079 | **O campo de pressão ou pulso só acusa erro na hora se o número já não tem como dar certo.** Enquanto mais um dígito ainda pode pô-lo na faixa, a mensagem espera a pessoa sair do campo ou fechar o teclado; Salvar continua bloqueado. Escolha do assistente | "1" e "12" são o começo de "120": o app acusava erro em toda medição |
| D-080 | **No Android, toda mensagem com papel de alerta é também marcada para ser lida sozinha** (`accessibilityLiveRegion`), e o campo com erro leva a mensagem como dica. Escolha do assistente | No React Native, o papel de alerta é só um rótulo no Android: não faz o leitor de tela falar |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-253 | **O campo ficava vermelho no meio da digitação:** com "1" e "12" a caminho de "120", e com o primeiro dígito de "80". Agora só com o número deixado pela metade | `SecondMeasurementDialog.test.tsx`, `reading-field-errors.test.ts`; testes "Leitor de tela…" em `tools/e2e-web/e2e.mjs` e "o número pela metade…" em `tools/e2e-android/e2e.mjs` |
| E-254 | **Quando o erro aparece, o Android emite um evento de mudança vindo do próprio texto**, o que o leitor de tela usa para ler o que está marcado. O evento já existia antes; faltava a marca. **Não prova a fala:** o emulador não tem o TalkBack | Execuções 52123069890 (antes) e 52123077901 (depois), branches `diag/falado-*`; `Text.test.tsx` |

**Limite:** falta ouvir com o TalkBack em aparelho.

## Entradas de 27/12/2026 — Histórico ao descer a tela, PDF sem espera, horários na hora, Salvar à vista, relógio, fuso e permissões dos lembretes

Branch `feat/proxima-leva`, a partir de `fix/erro-no-leitor-de-tela`.

| ID | Decisão | Motivo |
|---|---|---|
| D-081 | **O Histórico chega conforme a pessoa desce a tela**, também na Web, e **no Android o que já foi visto fica guardado no aparelho** (`history-windows.ts`, `history-copy.repo.ts`). A cópia é apagada ao sair e ao excluir a conta. Substitui a chegada automática das partes de D-078. Pedido do autor | O autor aceitou guardar o histórico inteiro no aparelho se isso não afetasse desempenho nem usabilidade; o que falta deve chegar aos poucos |
| D-082 | **CSV e PDF leem o histórico por períodos**, com pausa entre eles. Escolha do assistente | Lido de uma vez, o histórico longo congelava o app |
| D-083 | **O PDF do Android é montado por um módulo próprio** (`native-modules/aferi-report-print`), que segura a página até o fim. `expo-print` sai do projeto, e as novas tentativas de D-070 também. Substitui D-070. Escolha do assistente | O `expo-print` deixa o Android descartar a página no meio; esperar e tentar de novo custava cerca de 14 s |
| D-084 | **Cada mudança de horário dos lembretes vale na hora, sem o botão "Salvar horários"**; se o servidor recusar, volta o horário anterior. Mudar horário sem internet continua como em D-054. Substitui essa parte de D-058; repetidos e lista vazia continuam recusados. Escolha do assistente, a confirmar pelo autor | Era possível mudar o horário, sair da tela e continuar com o antigo |
| D-085 | **Com o teclado aberto e a medição completa, a tela sobe até o botão Salvar aparecer**, sem esconder o campo em uso (`useRevealAboveKeyboard.ts`). Escolha do assistente | Era preciso fechar o teclado para achar o botão |
| D-086 | **Um segundo depois de trocar o tema, o app pede ao Android a cor contrária do relógio e, em seguida, a certa** (`AppStatusBar.tsx`). Escolha do assistente | O Android às vezes perde o pedido feito durante a troca e ignora a repetição do mesmo pedido |
| D-087 | **Quando o fuso do celular muda, o app refaz a agenda dos lembretes sozinho, mesmo fechado** (`native-modules/aferi-reminders`). Resolve o limite registrado depois de E-249. Escolha do assistente | O Android guarda cada aviso como um instante fixo, e o `expo-notifications` só o recalcula ao reiniciar o celular ou atualizar o app |
| D-088 | **Se os lembretes estão ligados e o Android bloqueia as notificações do app, Registrar avisa que eles não vão tocar** e oferece "Permitir notificações", acima do formulário (`RemindersBlockedNotice.tsx`). O aviso some quando a permissão é dada ou os lembretes são desligados. Escolha do assistente | Num celular novo, os lembretes apareciam ligados e nenhum tocava; só Ajustes mostrava o erro |
| D-089 | **"Permitir avisos na hora certa" só aparece enquanto falta a permissão de alarmes** (`native-modules/aferi-reminders`). Responde Q-059. Escolha do assistente | O app não sabia consultar a permissão, e o pedido ficava na tela depois de atendido |
| D-090 | **Até o Android 10, o número pela metade também é acusado depois de 4 s sem digitar.** Completa D-079. Escolha do assistente | Nessas versões, o React Native só avisa que o teclado fechou quando a pessoa mexe de novo na tela |
| D-091 | **Depois da primeira medição, Registrar convida a ligar os lembretes** (08:00, 14:00 e 20:00) com um toque; "Agora não" encerra o convite naquele aparelho. Não aparece na Web, para quem já ligou nem para quem já desligou. Sem resposta, o aviso de que o app não substitui avaliação médica espera, para haver um só cartão acima do formulário. Escolha do assistente | Quem pulava a apresentação só descobria os lembretes em Ajustes, e eles são o objetivo do app |
| D-092 | **A bateria completa do Android corre em três emuladores ao mesmo tempo:** as telas em dois, o resto em um (`android-e2e.yml`, `inPart` em `e2e.mjs`). Nenhum teste saiu. Escolha do assistente | Num emulador só, levava cerca de uma hora e segurava os PRs |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-255 | **Histórico guardado com 2.990 medições:** arquivo de 2 MB, lido em até 0,07 s; a maior travada ao abrir foi de 0,6 s, e sem rede a lista aparece na hora. Salvar com o Histórico aberto ainda trava 0,7 s | Execução 52120890679, branch `diag/copia-cheia`; `offline-resume.rules.test.ts`, `history-windows.test.ts` |
| E-256 | **PDF de 1.095 medições, do toque ao arquivo pronto:** 18,8 s quando a primeira tentativa do `expo-print` se perdia; 4,0 s com o módulo próprio. Com 2.990, 9,9 s | Execuções 52120790594 (antes) e 52128783756 (depois), uma medição de cada |
| E-257 | **10 de 10 relatórios prontos na primeira tentativa**, em cerca de 5 s cada, com a limpeza de memória forçada o tempo todo. O arquivo ficou com o mesmo aspecto do anterior | Execução 52126352979, branch `diag/pdf-seguro`; teste de compartilhamento do e2e |
| E-258 | **Relógio com a cor errada depois de trocar o tema:** 10 vezes em 240 trocas, e repetir o pedido não corrigiu nenhuma. Em outras 240, 7 erros, todos corrigidos ao passar pela cor contrária. Com a correção no app, nenhum em 240 | Execuções 52120788282, 52125467966 e 52125470652; `AppStatusBar.test.tsx` |
| E-259 | **Mudar o fuso com o app fechado:** sem a correção, os avisos seguiram no horário antigo por 60 s, até o fim da espera; com ela, voltaram a 08:00, 14:00 e 20:00 em até 2 s, ainda exatos. Androids 14 e 10 | Execuções 52132762838 (antes), 52132782051 e 52132801171 (depois); teste "depois de mudar o fuso…" em `tools/e2e-android/e2e.mjs` |
| E-260 | **Bloquear as notificações nas configurações do Android:** o aviso aparece em Registrar, o botão leva à pergunta do sistema (Android 14) ou à tela de notificações do app (Android 10), e o aviso some depois de permitir, com os lembretes agendados | Execuções 52138200849 e 52138220745; teste "com as notificações bloqueadas…" em `tools/e2e-android/e2e.mjs`; `reminder-lifecycle.test.tsx` |
| E-261 | **No Android 10, fechar o teclado com "12" no campo não mostrava erro:** Salvar ficava desabilitado sem explicação até a pessoa rolar a tela. Defeito que entrou com D-079, conferido até então só no Android 14, onde 8 de 8 repetições mostraram o erro | Execuções 52130200223, 52137744721 (Android 10) e 52137763617 (Android 14); `SecondMeasurementDialog.test.tsx` |
| E-262 | **Convite para ligar os lembretes:** um toque agenda os três horários, e o convite não volta depois de desligá-los | Execuções 52141858691 (Android 14, 25 de 25) e 52141873994 (Android 10, 24 de 25: o teste do convite passou, e o de letra no máximo falhou por defeito do roteiro, E-263); `__tests__/app/(app)/index.test.tsx` |
| E-263 | **O Histórico não para de rolar: o defeito era do roteiro de teste.** Duas baterias falharam com o alvo aparecendo só por uma nesga acima da barra de abas: o roteiro tocava nela, errava e nunca mais rolava. Com 1 pixel à vista, 5 de 5 toques erraram, e depois de rolar o mesmo alvo abriu; com 2 ou mais, 48 de 48 acertaram (Androids 14 e 10). Em 59 aberturas do Histórico, a lista rolou até o fim; em outras 59, com o celular deitado, até o botão do PDF, que abriu. O roteiro agora rola até mostrar o alvo | Falhas: 52140323567 e 52141873994. Provas: 52153102747, 52153119300, 52146850736, 52146867039, 52146883051, 52148706698, 52148722637, 52148739228 e 52148755339 |
| E-264 | **Bateria completa em três partes:** de cerca de uma hora para uns 20 minutos, sem contar a compilação. Androids 14 e 10: 25 de 25 testes em cada um | Execuções 52157524494 (Android 14) e 52160863664 (Android 10) |
| E-265 | **Primeira bateria nos Androids 16 e 17.** 25 de 25 testes em cada um. As primeiras rodadas falharam por defeitos do roteiro, corrigidos: esses Androids mostram outra tela de notificações, a tela inicial do emulador trava e cobre o app, e um segundo Voltar rápido só fechava o teclado reaberto pelo avanço de campo | Execuções 52160875293 (Android 17) e 52163348892 (Android 16), branch `diag/android-novo`, igual à do PR a não ser pelas capturas no log. Rodadas anteriores: 52152803709, 52152821793, 52157553632, 52157570260 e 52160886667 |
| E-266 | **Com a letra no máximo, os botões lado a lado partiam palavras** ("Ligar lembre-tes"), no convite e na revisão de uma leitura. Agora o segundo botão desce para a linha de baixo. O teste novo falha com o botão antigo e passa com o novo | Execução 52157587235 (botão antigo); `ReminderOfferCard.tsx`, `CandidateReadingReview.tsx`; captura `convite-letra-2.0` em `tools/e2e-android/e2e.mjs` |
| E-267 | **O emulador do Firestore entrega fora de ordem as respostas de escutas simultâneas.** Só com o SDK, sem o app: 0 de 667 ficaram presas com uma escuta, 11 de 234 com três e 17 de 154 com seis. Por isso o teste de uso ao acaso das rules aceita mais casos que só sincronizam ao reabrir (até um quarto). Nenhuma medição se perdeu ou se duplicou. Não foi medido na produção, que não usa esse emulador | `tests/random-use.rules.test.ts` |

**Limites:** medido no emulador, não em aparelho. Num celular novo, as medições antigas só ficam guardadas depois de vistas. A correção do relógio pode causar uma piscada rápida. Os módulos do PDF e dos lembretes exigem APK novo.

## Entradas de 27/12/2026 — tema nas janelas do Android, gráfico e médias

Branch `feat/grafico-no-tempo-certo`, a partir da `staging` com o PR #210.

| ID | Decisão | Motivo |
|---|---|---|
| D-093 | **A faixa dos botões do Android segue o tema do app**, também com um diálogo aberto, por um módulo próprio (`native-modules/aferi-system-bars`, `AppModal.tsx`). Responde Q-070 sem dependência nova. Vale a partir do Android 10. Escolha do assistente | O React Native só escolhe a cor da faixa ao criar cada janela; ela ficava clara no tema escuro |
| D-094 | **O calendário e o relógio do Android usam o azul do app** (`tools/with-picker-colors.js`) **e abrem sempre no tema do app**, conferido logo antes de abrir (`applyWindowTheme`). Escolha do assistente | A cor era a padrão do Android, e no Android 17 eles às vezes abriam claros com o escuro escolhido só no app (E-269) |
| D-095 | **O gráfico do Histórico mostra os 7 ou 30 dias inteiros:** o dia sem medição ocupa lugar no eixo, sem ponto. **As linhas são retas e a diastólica é tracejada**, como no PDF. Diferente dele, a linha liga os dias medidos por cima dos dias sem medição. Escolha do assistente | Uma semana sem medir parecia um dia só; a curva passava dos pontos e mostrava pressões que ninguém mediu; só a cor separava as duas linhas |
| D-096 | **O Histórico mostra a média dos últimos 7 ou 30 dias**, com o número de medições. É a média de todas as medições do período, não a dos dias. Escolha do assistente | O gráfico não dizia nenhum número, e quem usa leitor de tela não tinha como saber |
| D-097 | **O PDF traz a média da manhã (04:00 às 11:59), da tarde (12:00 às 17:59) e da noite (18:00 às 03:59)**. Escolha do assistente, horários a confirmar pelo autor | O app pede três medições ao dia, e o relatório não as separava |
| D-098 | **O Histórico escondido não se redesenha a cada medição salva**; atualiza ao ser aberto. Escolha do assistente | Com histórico longo, salvar travava a tela |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-268 | **Salvar com histórico longo e o Histórico já aberto antes:** a maior travada caiu de cerca de 0,45 s para 0,26 s | Execução 52151385164 |
| E-269 | **No Android 17, com o escuro escolhido só no app, o relógio às vezes abria claro:** 2 de 20 aberturas sem a correção, 0 de 20 com ela. Em outras 40, com registro, a tela estava no tema errado em 10, a correção agiu nas 10 e todas abriram escuras. Também explica o diálogo com a faixa clara visto na execução 52159873859 | Execuções 52168829572 (antes), 52168817384 e 52172252716 (depois), branches `diag/relogio-tema-antes` e `diag/relogio-tema`; `DateTimeField.native.test.tsx` |
| E-270 | **Na Web, o gráfico do Histórico ficava em branco depois de recarregar a página.** Aconteceu em 4 de 4 aberturas, também com o código anterior ao desta branch. O react-native-web só mede a largura de uma View que já nasce com `onLayout`, e o React reaproveitava a de "carregando". O defeito está na `main` | Teste "O Histórico traz as medições antigas…" em `tools/e2e-web/e2e.mjs`: falha sem a correção e passa com ela |
| E-271 | **O mesmo teste da Web falhou uma vez por prazo curto do roteiro.** Em 72 repetições a medição mais antiga sempre apareceu, entre 2 e 9,6 s depois da volta da internet; o roteiro desistia em cerca de 10 s. Agora espera 30 s | `tools/e2e-web/e2e.mjs`; o tempo é igual com e sem as mudanças do gráfico |
| E-272 | **O tema "Automático" no escuro nunca tinha sido testado no Android 10:** o emulador ignorava o pedido e o teste não percebia. O roteiro agora confere a resposta | `setSystemTheme` em `tools/e2e-android/e2e.mjs` |
| E-273 | **Bateria completa nos Androids 17, 14 e 10:** 25 de 25 testes em cada um. Web: 26 de 26. Regras: 136 de 136 | Execuções 52172263317 (Android 17), 52172273818 (Android 14) e 52172283785 (Android 10) |

**Limites:** medido no emulador, não em aparelho; a aparência do calendário e do relógio no Samsung pode ser outra. O que é do Android exige APK novo.

## Entradas de 27/12/2026 — adiar o lembrete

Branch `feat/lembrar-em-30-min`, a partir de `feat/grafico-no-tempo-certo`.

| ID | Decisão | Motivo |
|---|---|---|
| D-099 | **O lembrete traz o botão "Lembrar em 30 min"**, que troca o aviso por outro 30 minutos depois sem abrir o app e pode ser usado de novo. Medir depois do toque cancela o adiado; abrir o app sem medir, não. Com "Avisar de novo" ligado, o botão fica só no segundo aviso. Feito no módulo dos lembretes (`ReminderNotificationsService.kt`), sem dependência nova. Escolha do assistente | Quem não podia medir na hora só tinha como dispensar o aviso, e esquecia. O `expo-notifications` entrega o toque ao JavaScript, que não roda com o app fechado |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-274 | **O botão funciona com o app fechado:** o aviso sai da barra, outro é agendado para 30 minutos depois, no horário exato, e chega; adiado de novo, é cancelado ao medir. Androids 17, 14 e 10, com 26 de 26 testes da bateria em cada um | Execuções 52178703392 (Android 17), 52174272642 (Android 14) e 52178717089 (Android 10); teste "Lembrar em 30 min" em `tools/e2e-android/e2e.mjs`; `reminder-lifecycle.test.tsx` |

**Limites:** medido no emulador e só chega com APK novo. Pela leitura do código, sem medição: na primeira vez depois dessa atualização, cada horário pode tocar duas vezes seguidas, porque o alarme antigo aponta para o receptor da biblioteca e o novo, para o do app.

## Entradas de 27/12/2026 — publicação na Vercel

| ID | Decisão | Motivo |
|---|---|---|
| D-100 | **A Vercel publica só a `main` e a `staging`** (`git.deploymentEnabled` em `vercel.json`). Aprovado pelo autor. As branches criadas antes desta mudança seguem a regra antiga até recebê-la | O limite gratuito de 100 publicações por dia estourou em 27/12, e com ele estourado uma atualização da `main` pode não ir ao ar |

## Entradas de 27/12/2026 — observação da medição

Branch `feat/varredura-das-telas`, a partir da `staging` em `c502533`.

| ID | Decisão | Motivo |
|---|---|---|
| D-101 | **A observação usa a largura toda:** no formulário, abaixo do pulso; no Histórico, abaixo do selo e sem corte. Troca a escolha anterior de pôr a observação ao lado do pulso. Escolha do assistente | A observação aceita 280 letras, mas o campo tinha 141 px numa tela de 360 px, e o Histórico cortava o texto em uma linha: para ler o resto era preciso abrir a edição. Com "Pulso e observação" aberto, o formulário fica mais alto; fechado, não muda |

| ID | Evidência | Como reproduzir |
|---|---|---|
| E-275 | **Varredura visual da Web:** Registrar, Histórico, Ajustes, edição, exclusão, CSV, PDF e boas-vindas, em 390 px no claro e no escuro, e com zoom de 200%. As três abas também em 1280 px, sem zoom. Nenhuma tela em branco ou quebrada; o defeito achado foi o da observação | Capturas não versionadas. O teste "observação longa…" em `tools/e2e-web/e2e.mjs` falha com o formulário antigo e com o Histórico antigo, separadamente, e passa com os dois novos. Web: 27 de 27. Alvos de toque: nenhum abaixo de 48×48 |
| E-276 | **Bateria completa nos Androids 17 e 14:** 26 de 26 em cada um, inclusive com a letra no máximo e o teclado aberto | Execuções 52185503617 (Android 17) e 52185506301 (Android 14) |
| E-277 | **Capturas no Android 17 conferidas a olho**, com letra normal e no máximo: a observação ocupa a largura toda, e o campo em uso fica à vista com o teclado aberto. Essa execução terminou com 5 de 12 testes falhos por erro de seleção: a busca "com a letra" virou "com" e pulou os testes de que os cinco dependem. Os cinco passaram na bateria completa (E-276) | Execução 52189553396 |

**Limites:** medido no emulador e no Chromium, não em aparelho. No Android, só chega com APK novo.
