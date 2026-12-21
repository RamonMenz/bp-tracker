# Fotografia Web no produto: entrada EXPERIMENTAL de homologação (H-seg v2)

> **Experimental, fora da decisão técnica congelada.** O leitor H-seg é uma abordagem **candidata**
> que ainda **não foi aprovada pela orientadora** (P02, congelamento da decisão; P106, limites; P048,
> mudança de escopo). Esta entrega é um **ensaio de homologação do próprio autor**, atrás de uma flag
> **desligada por padrão** em todos os ambientes. Ela **não** adota o H-seg como motor final, **não**
> substitui o Tesseract.js na Web nem o ML Kit no Android e **não** conclui a fotografia. A
> [spec de fotografia](../specs/spec-fotografia.md) §6.1 continua sendo a decisão vigente.

## Decisões

- **Flag estrita.** `EXPO_PUBLIC_WEB_PHOTO_ENABLED === 'true'`. Ausente, vazia ou qualquer outro valor
  desliga a fotografia. O `metro.config.js` resolve `@/screens/PhotoEntry` para o stub vazio
  `src/screens/PhotoEntry.tsx` quando a flag está desligada **ou** a plataforma não é Web. O
  `app.config.ts` expõe `extra.webPhotoEnabled`, lido por `isWebPhotoEnabled()`. A variável está em
  `.env.example`, sem valor. É o mesmo padrão da V2 de voz ([voz-produto.md](voz-produto.md)).
- **Entrada.** "Registrar por fotografia" aparece **abaixo** do formulário manual e da voz, junto
  ao texto fixo **"Fotografia (homologação, experimental)"**. Só aparece com a tela em foco, sessão
  autenticada, aceite vigente e flag ligada. O contexto de escrita é o da V2 (`uid`, `epoch`,
  `hasConsent`, `persistenceEnabled`, de `useAssistedWriteContext`). Um novo epoch (outra conta ou
  novo login com o mesmo UID) remonta a entrada. A tela de captura é importada **só ao tocar**
  (`loadPhotoRegistration.web.ts`).
- **Modelos.** O usuário escolhe o modelo do aparelho. A lista vem das chaves de
  `SEVEN_SEGMENT_TEMPLATES` do H-seg v2, que hoje são G-Tech BSPII e o genérico de braço do
  laboratório. Aparelho sem gabarito não é lido.
- **Captura em memória.** `getUserMedia({ video, audio: false })` só ocorre após "Abrir câmera". A
  guia tem a proporção do LCD do modelo. "Capturar" registra o instante, recorta a guia num canvas,
  converte para cinza e **zera o canvas e o RGBA**. A câmera é encerrada **antes** da leitura. A
  imagem cinza é zerada depois da leitura. Não há arquivo, download, IndexedDB, Cache API, OPFS,
  service worker ou localStorage. Não há worker nem rede. Tracks, `srcObject` e canvas são liberados
  ao cancelar, falhar, tirar outra foto, ocultar a página (`visibilitychange`/`pagehide`), sair da
  tela ou trocar de conta. Uma trava global impede duas câmeras abertas.
- **Leitor congelado.** `decodeSevenSegment` e `toCandidateSet` são chamados **sem alteração**. O
  adaptador de borda é `src/services/recognition/web-photo-hseg.web.ts`, **único** módulo de `src/`
  autorizado a importar `src/domain/seven-segment/`. Ele faz a guia, o recorte, a conversão para
  cinza e o ciclo de vida. Campo incerto chega **vazio**. Se nenhum campo for lido, aparece uma
  mensagem fixa e a revisão não abre.
- **Revisão e escrita.** A revisão é a compartilhada (`CandidateReadingReview`), em modo de
  reconhecimento. A porta de confirmação é a da V2: `begin('photo', 'recognition')` → `revise` →
  `confirmAndSave`. Data e hora iniciais correspondem ao **instante da captura**. Só **"Confirmar e
  salvar medição"** chama o repositório, uma única vez enquanto aguarda o ACK, com
  `source: 'photo'`. Toques repetidos são bloqueados pela trava da porta. Cancelar, falhar, tirar
  outra foto, sair, ocultar a página e trocar o epoch descartam o rascunho e **não escrevem nem
  enfileiram**. O ACK libera a oferta legada de segunda medição, como na voz.
- **Mensagens e logs.** Todas as mensagens são fixas (`PHOTO_HSEG_MESSAGES`). Exceções viram código
  fixo, e o texto bruto nunca é exibido. O fluxo não chama `logError`, Sentry nem Crashlytics, e
  nenhum valor vai para log ou console.
- **Guarda do diretório.** `src/domain/seven-segment/not-enabled.test.ts` passou de "nenhum
  importador" para uma **lista explícita** com um único item (o adaptador acima). A guarda continua
  falhando para `app/`, para `native-modules/` (que também não podem citar o adaptador) e para
  qualquer outro arquivo de `src/`. O motivo está no
  [README do diretório](../src/domain/seven-segment/README.md).
- **Guarda de produção.** A guarda que bloqueia build com flag assistida `true` sem
  `ASSISTED_ENTRY_PRODUCTION_ACK=homologacao` é de outro agente. Ela casa com
  `/^EXPO_PUBLIC_.*_(VOICE|PHOTO)_ENABLED$/`, padrão que cobre `EXPO_PUBLIC_WEB_PHOTO_ENABLED`, e não
  foi duplicada aqui. Ela chegou à staging pelo PR #109 (`tools/assisted-prod-flags.check.cjs`,
  chamada pelo `app.config.ts` e pelo build da Vercel). Verificado com a função real: produção com
  `EXPO_PUBLIC_WEB_PHOTO_ENABLED=true` é bloqueada; com `ASSISTED_ENTRY_PRODUCTION_ACK=homologacao`,
  liberada.

**Fora de escopo, sem mudanças:** Android e `native-modules/`, o algoritmo H-seg, `interpretPhoto`,
rules e schema (já aceitam `photo`), dependências, `tasks.md`. A flag não foi ligada em nenhum
ambiente.

## Verificações

| Verificação | Como | Natureza |
|---|---|---|
| Bundle sem fotografia (FOT-01) | `node tools/fotografia-produto/bundle-off.check.cjs`: export Web de produção com a flag ausente; inspeciona código e source maps de todos os chunks. Formulário manual presente; entrada, tela, hook, adaptador, `getUserMedia`, worker de OCR (`safe-worker.js`/Tesseract), H-seg e textos ausentes. O `new Worker(` que já existe no bundle legado (compressão do replay do Sentry e jsPDF) não é da fotografia e não é contado. No CI. `--expect-on` liga a flag e exige os módulos (prova de que a guarda os enxerga) | Bundle real |
| Tela e hook | `src/screens/PhotoEntry.web.test.tsx`: câmera, vídeo e canvas **SIMULADOS**, visor **SINTÉTICO** pintado no `getImageData` simulado (fixture reaproveitada). Entrada, carga sob demanda, sessão, recorte, revisão e porta são reais; o repositório é simulado. Nos testes de fluxo o decodificador é **simulado** e confere o tamanho do recorte; três casos rotulados "DECODIFICAÇÃO REAL" usam o H-seg congelado | Integração em Jest |
| Rules | `tests/photo-reading.rules.test.ts`, com `@firebase/rules-unit-testing`, porta e repositório reais no emulador e rascunho **SIMULADO**. Escrita única `photo` sem metadados do leitor, pulso vazio como `null`, fila offline vazia antes da confirmação (inclusive após nova foto), epoch, flag desligada, proveniência sintética, outra conta, anônimo e rejeição de `rawText`/`confidence`/`image`/`device` | Emulador |
| E2E no Chromium | `node tools/fotografia-produto/e2e/e2e.mjs`: harness com a tela **real**, sessão simulada, repositório em memória, CSP restritiva (`worker-src 'none'`) e câmera = stream de canvas com visor **SINTÉTICO** | Navegador real, câmera simulada |
| Guarda do diretório | `not-enabled.test.ts`, com mutação manual: import temporário em `app/` e em outro arquivo de `src/` fez a guarda falhar | Estática |

**Resultado em 28/11/2026 (contêiner):** lint e typecheck sem erros; Jest com 93 suítes e 1.175
testes passando (3 pulados, já existentes), sendo 17 de tela/hook da fotografia; rules no emulador
com 12 testes de fotografia e os 9 da voz V2 passando (o download do emulador funcionou aqui);
FOT-01 verde, e `--expect-on` expôs 9 módulos de fotografia; e2e verde nos dois modelos e em todos
os descartes, com 0 requisição externa, 0 escrita HTTP, 0 armazenamento, 0 valor no console e 0
exceção. Mutação da guarda do diretório: falhou ao receber imports temporários em `app/` e em
`src/lib/`.

**Tempo de CI (correção de 28/11/2026):** no Jest, cada decodificação custava ~5,5 s, contra ~0,6 s
em Node, porque o contexto `vm` encarece a consulta à global `Math` nos laços por pixel. Isso foi
diagnosticado com microbenchmarks: 5 milhões de `Math.max` levaram 479 ms com a global e 8 ms com
referência local. A correção é um transform só de teste para os dois módulos do leitor (ver o
[README](../src/domain/seven-segment/README.md)), mais o decodificador simulado nos testes de fluxo.
Medido localmente, em sequência: `PhotoEntry.web.test.tsx` caiu de 80,8 s para ~7 s e
`decode-seven-segment.test.ts` de 172,9 s para ~19 s, sem remover nenhum caso. Nenhum timeout foi
aumentado.

Reprodução, a partir da raiz, com dependências instaladas (o emulador exige Java 21):

```sh
npm run lint && npm run typecheck && npm test -- --runInBand
node tools/fotografia-produto/bundle-off.check.cjs
npx firebase emulators:exec --only firestore --project demo-aferi-task11 \
  "npx jest --config jest.rules.config.js tests/photo-reading.rules.test.ts"
node tools/fotografia-produto/e2e/e2e.mjs
```

## O que NÃO está validado

| Afirmação | Situação |
|---|---|
| H-seg lê visores reais com 0 errado-válido | **Não validado.** Só ajuste dentro da amostra (20 fotos, um autor; [fotografia-lab.md](fotografia-lab.md) §16). O protocolo com fotos novas (§11) não foi executado |
| A guia funciona na mão do usuário | **Não testado.** O e2e encaixa o visor sintético na guia com perfeição |
| Câmera, memória e rede em navegador de celular | **Não testado.** Só Chromium do contêiner, com câmera simulada |
| Escrita real em produção | **Não feita.** Rules e repositório só no emulador. Sem medição real salva por este fluxo |
| Acessibilidade com leitor de tela e teclado | Rótulos, papéis e mensagens anunciadas existem; **sem ensaio** com TalkBack, NVDA ou teclado |
| Latência no celular | Desconhecida. No contêiner, a leitura leva cerca de 0,6 s na thread principal e não é interrompível no meio. O cancelamento descarta o resultado ao fim |
| Fotografia concluída | **Não.** Continua dependente da orientadora (P02/P106/P048/P117) |

## Ameaças

- **Errado-válido:** um número errado na revisão, aceito por descuido, é o risco clínico principal.
  Mitigações: campo incerto vazio, aviso para conferir com o display, confirmação explícita
  obrigatória e regra "um-ou-sete". Nenhuma delas substitui a validação com fotos novas.
- **Modelo trocado** ou guia desalinhada podem omitir uma barra. A revisão 2 cobre o caso 7→1
  conhecido, e não se sabe de outros.
- **Encaixe imperfeito, reflexo, foco e exposição automática** ao vivo diferem das fotos estáticas.
- **Escrita em produção (D-003):** leituras de teste entram no histórico real se feitas na conta
  principal. Use a conta de teste.
- **Retenção pelo navegador:** o código não persiste mídia, mas o comportamento interno do navegador
  (memória de GPU, buffers de câmera) não é observável pelo e2e. Liberar referências não garante
  sobrescrita física da memória.

## Roteiro para o autor testar em produção (conta de teste)

Segue a [D-003](relatorio/decisoes-e-evidencias.md#d-003--26112026--homologação-no-ambiente-de-produção-com-salvaguardas):
backend de produção, **frontend local**, **segunda conta Google de teste** e nada promovido na
Vercel. As rules já aceitam `photo`, então **não é preciso publicá-las** para este ensaio.

1. Em `.env.local` (gitignored), acrescente `EXPO_PUBLIC_WEB_PHOTO_ENABLED=true`. No frontend local
   (`expo start`), a guarda de produção não atua. Ela só exige `ASSISTED_ENTRY_PRODUCTION_ACK=homologacao`
   em build de produção (Vercel/EAS), que este roteiro não usa.
2. `npx expo start --web -c` e abra `http://localhost:8081` no **computador**. A câmera exige
   contexto seguro, e `localhost` conta como seguro. Para o **celular**, use o encaminhamento de
   porta do Chrome (`chrome://inspect/#devices` → Port forwarding `8081` → `localhost:8081`) ou
   `adb reverse tcp:8081 tcp:8081`, como em [fotografia-lab.md](fotografia-lab.md) §14.3.
3. Entre com a **conta de teste**, aceite o termo e, em Registrar, toque em **Registrar por
   fotografia**. Confira o texto "Fotografia (homologação, experimental)".
4. Escolha o **modelo**, toque em **Abrir câmera**, permita, encaixe as bordas do LCD (sem a moldura)
   na guia e toque em **Capturar**. Confira cada campo com o display, corrija se preciso e confirme.
5. Teste também: cancelar com a câmera aberta; tirar outra foto; trocar de aba no meio (a câmera deve
   apagar); sair e entrar de novo; aparelho desligado; modelo errado de propósito.
6. Ao final, apague no Histórico as leituras de teste ou mantenha-as só na conta de teste. Remova a
   flag do `.env.local`.

**O que registrar por foto, sem fotos, prints ou valores.** Uma linha por tentativa:
`id, modelo do aparelho, condições (luz/reflexo/inclinação), SIS, DIA, PUL, salvou?, observação`.
Em SIS/DIA/PUL, use só:

- **C**: certo (igual ao display);
- **E**: **número errado exibido**, o dado mais importante; anote mesmo que tenha corrigido antes de
  salvar;
- **–**: vazio.

Anote também, uma vez: modelo do celular ou computador, sistema e navegador com versão; se foi
difícil encaixar na guia; o tempo aproximado entre capturar e ver a revisão; se o indicador de câmera
apagou após capturar, cancelar e trocar de aba; mensagens exibidas; e se o histórico mostrou a
leitura salva uma única vez.

## Luz de apoio no visor Web (30/11/2026)

No **Chrome 158 do Samsung S25 FE**, siga o roteiro de homologação acima e abra a câmera.
Confira o estado da luz ao lado do obturador. Se estiver indisponível, anote a mensagem e o
código exibidos (`torch-missing` ou `torch-apply-failed`). Se estiver disponível, ligue e desligue
a luz. Em tentativas separadas, ligue-a e confira se apaga ao **capturar**, **cancelar** e **trocar
de aba**. Ao reabrir, confira se começa apagada. Em paisagem, confira o acesso ao obturador e, com
TalkBack, os anúncios “Ligar luz de apoio” e “Desligar luz de apoio”.

No **log manual do autor**, marque com a condição `flash` as tentativas com luz ligada e analise-as
separadamente da rodada protocolada **Q-037**, como ensaio exploratório. A luz é uma variável nova
que o H-seg v2 nunca avaliou. O roteiro e os critérios da Q-037 seguem os do protocolo. Este PR
não deve ser publicado na `main` durante a Q-037.

### Registro para o relatório final

- **Fatos** — o track de vídeo precisa anunciar suporte a `torch`. O visor mostra mensagens e
  códigos fixos. O controle faz parte da captura Web experimental, sob a flag existente. O Jest
  passou em 94 suítes (1.241 testes). A FOT-01 passou nos dois modos e o e2e no Chromium confirmou
  foco, posição estável em retrato e paisagem, diagnósticos e desligamento na captura simulada.
- **Decisões** — padrão apagado a cada abertura, estado em memória e desligamento automático em
  60 s. Se um comando ficar sem resposta por 5 s ou falhar ao apagar, a câmera é liberada. A luz
  altera a iluminação antes da captura. A guarda SHA-256 cobre motor, guia, recorte e porta de escrita.
- **Limitações** — testes automatizados com lanterna **SIMULADA**. **Atualização de 01/12/2026
  (relato do autor):** no Samsung Galaxy S25 FE, Chrome 158, versão `1ad16dd`, a luz estava
  disponível, ligou e apagou pelo botão, apagou ao capturar, cancelar e trocar de aba e reabriu
  apagada; num ensaio exploratório de 5 capturas, 12 campos certos, nenhum errado e 3 vazios
  (E-105, fora da Q-037, sem pré-registro). TalkBack, outros aparelhos e navegadores e uma rodada
  pré-registrada com luz seguem pendentes.
- **Comandos** — a partir da raiz:
  ```sh
  npm run lint && npm run typecheck && npm test
  node tools/fotografia-produto/bundle-off.check.cjs
  node tools/fotografia-produto/bundle-off.check.cjs --expect-on
  PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/fotografia-produto/e2e/e2e.mjs
  ```

## Registro para o relatório final

- **Data e base:** 28/11/2026; branch `feat/fotografia-produto` a partir de `staging @ 48c19b7`
  (com os PRs #107 e #108 do H-seg v2).
- **Decisão (autor, ensaio):** acrescentar à tela Registrar, na Web, uma entrada **experimental**
  de fotografia com o H-seg v2 **congelado**, atrás de flag desligada por padrão. Revisão e
  confirmação explícita pela porta da V2 persistem `source: 'photo'`. **Não** é adoção do H-seg
  nem mudança da decisão técnica (spec §6.1). Isso depende da orientadora (P02/P106/P048).
- **Evidências:** guarda de bundle FOT-01, no CI; testes de tela com câmera **SIMULADA** e visor
  **SINTÉTICO**; rules executadas no emulador; e2e no Chromium do contêiner com câmera simulada,
  sem rede externa, escrita HTTP ou armazenamento, e sem valores no console. Resultados numéricos
  na descrição do PR.
- **Guarda de produção (outro agente, PR #109):** já está na staging e cobre a flag desta entrega
  (`_PHOTO_ENABLED`). Verificado com a função real: produção com a flag `true` e sem o ACK é
  bloqueada.
- **Validação pendente:** ensaio do autor com a conta de teste (roteiro acima), fotos novas pelo
  protocolo de [fotografia-lab.md](fotografia-lab.md) §11 e decisão da orientadora. A fotografia
  **não** está concluída.
