# E2E da Web

Roda o app Web real (export do Expo) no Chromium, com Playwright, contra os emuladores de Auth e
Firestore. Projeto `demo-aferi-e2e`, contas e medições sintéticas, sem produção.

```bash
npm run test:e2e:web                      # Chromium
E2E_BROWSER=webkit npm run test:e2e:web   # WebKit, o motor do Safari e de todo navegador de iPhone
```

O WebKit do Playwright não é o Safari: pega diferenças do motor, mas não as do sistema da Apple, como
teclado, câmera e gestos, que dependem de aparelho. Também não repete a resposta segurada do Safari 26.4;
dela cuida o teste "A conversa com o banco não usa o fetch em pedaços".

Requisitos: `npm ci`, Java 21+, portas 8080, 8097 a 8099 e 9099 livres e o pacote `playwright` com um Chromium
acessível ao Node. Como nos outros harness de `tools/`, o Playwright não é dependência do projeto: já vem
no contêiner do Claude Code; em outra máquina, instale-o globalmente e aponte `NODE_PATH` para
`npm root -g`. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` escolhe outro Chromium, e
`E2E_BROWSER_EXECUTABLE_PATH`, o navegador de `E2E_BROWSER`.

No GitHub, o job `Web` de `.github/workflows/ci.yml` roda este comando, nos dois motores, e o
de alvos de toque a cada PR, com a versão do Playwright fixada no próprio workflow.

## O que cobre

| Teste | Confere |
|---|---|
| Boas-vindas | Depois de "Pular", uma só tela Registrar (também reabrindo por Ajustes); Voltar não as reabre |
| Teclado | O Tab passa só pelos controles da tela aberta, não pelos das outras abas |
| — | Corrigir uma medição não leva os valores da que foi aberta antes; Cancelar descarta o rascunho |
| — | Com o campo de data aberto, o primeiro clique em Salvar medição e em Exportar vale, com a data escolhida |
| — | Sem rede, corrigir uma medição volta ao Histórico e dá para excluir mais de uma; tudo sobe quando a rede volta |
| W1/W2 | Salvar offline mostra "Pendente"; com a rede de volta, um registro a mais no servidor, sem duplicar, inclusive após recarregar. O CSV exportado sem rede avisa que pode estar incompleto e traz a pendente |
| — | Sem servidor nem cache, o Histórico diz que as medições não carregaram, e não que a conta está vazia |
| — | Com a conta aberta, recarregar sem rede ou com o servidor mudo (sinal fraco) abre o app, sem ficar carregando |
| — | Fechada e reaberta sem internet, a Web abre com as medições, registra e envia quando a rede volta; só arquivos do app ficam guardados |
| — | O app guardado no navegador cede à versão nova na primeira abertura, resiste a uma publicação pela metade e abre com o servidor mudo |
| — | Entrar sem rede diz por que não funcionou |
| — | Sair com medição não enviada avisa antes; ela sobe quando a mesma conta entra de novo no navegador |
| — | Sair e excluir a conta apagam a cópia das medições do navegador, também com outra aba aberta, que volta a funcionar no login seguinte; a medição não enviada de outra conta é preservada |
| — | Sem rede e com tudo enviado, sair não fala em medições não enviadas e apaga a cópia |
| — | Se a página fechou antes de a saída terminar, abrir o site de novo apaga a cópia que ficou |
| — | Com zoom de 200%: os diálogos rolam, a segunda medição é salva e o selo não cobre o valor no Histórico |
| — | O convite da segunda medição não cobre outra aba e, horas depois, não junta a medição nova à antiga |
| — | Só com o teclado, Enter leva de campo em campo até Salvar, sem salvar sozinho |
| — | Recarregar no meio da digitação devolve os campos, só na mesma aba, por até 30 minutos; salvar e sair os apagam |
| — | Recarregar logo depois de tocar em Salvar não perde a medição nem a devolve ao formulário para ser salva de novo |
| — | Recarregar logo depois de salvar a segunda medição não a pede de novo |
| — | O mesmo ao corrigir uma medição e na segunda medição, cuja média vai para a mesma medição; Cancelar descarta |
| — | Rolar a página no meio da digitação não tira o cursor do campo |
| — | Por voz (simulada) e pela fotografia, só com o teclado, o foco acompanha cada etapa, e Esc fecha a câmera |
| — | Só com o teclado, o foco nunca se perde: chegada, correção, exclusão, relatórios e saída; numa conta nova, Espaço marca a autorização |
| — | Um toque duplo não pula a confirmação de excluir a conta nem a medição |
| — | O segundo toque de um toque duplo não aciona o que apareceu no mesmo lugar |
| — | Ao abrir o Histórico, a lista não pula quando o gráfico aparece |
| — | Segurar o dedo numa aba também a abre |
| — | O aviso de falta de internet não tira a lista do lugar, nem ao chegar nem ao sair |
| — | Num computador que dormiu com o site aberto, o dia e a hora se acertam sozinhos |
| — | Leitor de tela: títulos, estados e nomes na árvore de acessibilidade; a exclusão diz qual medição será apagada |
| — | Endereço que não existe: página em português, com saída para o início |
| W3 | Fotografia sem números (câmera simulada, quadro escuro): só a mensagem de nada lido, sem revisão nem escrita |
| W4 | Aviso fixo de que a Web não tem lembretes, sem controles de lembrete |
| W6 | Primeira abertura da fotografia sem rede: mensagem calma; com a rede de volta, abre |
| — | Se o sinal some ao abrir o registro por fotografia ou por voz, o app avisa, e ele só abre para quem esperou |
| Exclusão de conta | Perfil, medições, aparelhos e acesso apagados; `accountDeletions/{uid}` criado e vazio; outra conta intacta |

W5 e W7 (leitura visual e fonte do sistema no máximo) continuam no roteiro em aparelho.

## Alvos de toque

```bash
npm run check:touch-targets
```

`touch-targets.mjs` usa a mesma base (`harness.mjs`) e os mesmos requisitos. Abre Registrar, Histórico,
Ajustes, os diálogos de CSV e PDF e o visor da fotografia a 360×740 e 1280×800, com zoom de 100% e 200%,
e imprime uma tabela com a área clicável efetiva de cada controle. Sai com erro se algum ficar abaixo de
48×48 px CSS (CLAUDE.md §4.7).

- **Zoom:** simulado como o navegador faz, com metade do viewport em px CSS e o dobro da densidade.
- **Área efetiva:** parte do `getBoundingClientRect` e confirma com `elementFromPoint`, então desconta o
  que está cortado ou coberto. O `react-native-web` ignora `hitSlop`; na Web, use `min-h`/`min-w`.
- **Fonte:** métricas verticais da Roboto, para o resultado não depender da fonte da máquina.
- **Fora do alcance:** lembretes (só existem no Android), seletores nativos do Android e a revisão da
  fotografia, que exige uma leitura reconhecida.

## Uso ao acaso

`random-use.mjs` sorteia ações na tela (salvar, corrigir, excluir, perder a rede, recarregar no meio, usar
outra aba, sair) e, no fim, compara o servidor e o Histórico com o que a tela disse que guardou. Fica fora
do CI.

```bash
USO_RODADAS=40 USO_SEMENTE=1 USO_PARALELO=4 npx firebase emulators:exec --only auth,firestore \
  --project demo-aferi-e2e "node --test tools/e2e-web/random-use.mjs"
```

Uma falha imprime a semente e as ações, com os tempos. Repetir a semente repete as ações, mas não os
tempos exatos. O equivalente do Android, sem a interface, é `tests/random-use.rules.test.ts`, que roda com
12 roteiros em `npm run test:rules` e aceita as mesmas variáveis.

## Como funciona

- `metro.config.js` usa a config do produto e troca só três arquivos: a inicialização do Firebase, que
  passa a conectar os emuladores (`firebase-emulator.ts`), e o login e a reautenticação do Google
  (`google-emulator.ts`). O resto do app e as `firestore.rules` são os reais.
- **Login:** o popup do Google não roda aqui, porque o SDK carrega `apis.google.com` mesmo com o emulador.
  O teste usa o mecanismo que o emulador de Auth oferece: `signInWithCredential` com um `id_token` em JSON
  sem assinatura. O token sai com `sign_in_provider: google.com`, como as rules exigem. O popup em si e a
  reautenticação ficam sem cobertura.
- **Rede:** `context.setOffline` do Playwright. Não reproduz todas as condições do modo avião de um celular.
- **Isolamento:** o export ignora `.env.local` e as `EXPO_PUBLIC_*` da máquina, e nenhum host além de
  `127.0.0.1` resolve no navegador.
