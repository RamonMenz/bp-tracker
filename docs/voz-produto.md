# V2 — Registro por voz no produto Web

## Decisões

- `EXPO_PUBLIC_WEB_VOICE_ENABLED` fica desligada por padrão. `app.config.ts` expõe o booleano no manifesto Expo e o Metro resolve a entrada para um componente vazio no build padrão. O formulário manual permanece no início da tela. [Spec de voz, §3–§5](../specs/spec-voz.md)
- A entrada **Registrar por voz** exige sessão autenticada, aceite vigente da sessão e a consulta passiva `SpeechRecognition.available({ langs: ['pt-BR'], processLocally: true })` retornando `available` em contexto seguro com suporte a `processLocally`. A tela de voz é importada ao tocar na entrada. **Começar a falar** inicia nova verificação do pacote e da configuração da instância antes do reconhecimento e da possível solicitação de microfone. [Decisão D-005](relatorio/decisoes-e-evidencias.md#d-005--26112026--pontos-de-entrada-assistidos-atrás-de-flag-e-sob-demanda)
- O fluxo clínico usa o reconhecedor local do navegador e aguarda o encerramento da captura para entregar os candidatos consensuais à revisão. O motor recebe `maxAlternatives = 5` e cada hipótese final distinta passa pelo parser compartilhado. [TASK-13 V1](task-13-voz-web.md)
- A revisão edita pressão, pulso, observação e horário, iniciado com o instante da captura. **Confirmar e salvar medição** aciona uma única criação pelo repositório enquanto aguarda o ACK, com `source: 'voice'`. O documento contém somente os campos revisados, o marcador de origem e os campos de controle já previstos. O ACK libera a oferta legada de segunda medição, que pode atualizar o documento se o usuário confirmar uma segunda leitura manual.
- O epoch muda a cada nova identidade de login, inclusive no mesmo UID. A troca invalida a revisão, libera a captura e exige nova leitura, no servidor, do aceite vigente. Cancelar antes da confirmação, navegar para outra tela, ocultar a página e trocar de conta descartam o rascunho e ignoram respostas tardias. Durante o ACK, a confirmação e o cancelamento da revisão ficam indisponíveis. Se a tela for deixada com uma escrita já entregue ao SDK e ainda sem ACK, a entrada mostra **Medição confirmada, aguardando sincronização** na mesma sessão enquanto a escrita estiver pendente. O Firestore cuida da sincronização. Uma resposta tardia de uma revisão encerrada não abre a oferta da segunda medição.

## 28/11/2026 — Preparação para homologação

- **Voz (homologação)** identifica a entrada Web habilitada. A revisão usa o mesmo consenso do Android. Os campos, valores, bases e razões de incerteza precisam concordar em todas as interpretações. Uma hipótese vazia entra na comparação e diverge de uma hipótese com candidato. Se todas as interpretações estiverem vazias, o produto orienta nova tentativa ou registro manual.
- Em produção, `VERCEL_ENV=production` ou `EAS_BUILD_PROFILE=production` torna bloqueante qualquer flag `EXPO_PUBLIC_*_VOICE_ENABLED` ou `EXPO_PUBLIC_*_PHOTO_ENABLED` com valor literal `true`. A exceção exige a variável privada `ASSISTED_ENTRY_PRODUCTION_ACK=homologacao`, exclusiva do ambiente de build de um ensaio autorizado. O comando da Vercel executa a guarda antes do export e a configuração Expo aplica a mesma regra no EAS.
- Para o ensaio Web, use conta de teste e voz sintética em navegador com pt-BR local. Compare frases equivalentes e divergência de hipóteses quando observável, oculte a página durante a escuta e confira o cancelamento. Confirme uma medição de teste sem rede, saia da rota, volte antes de reconectar e confira o aviso. Após reconectar, verifique o desaparecimento do aviso e a existência de uma única medição. Registre resultados sanitizados e a condição de conectividade.

## 29/11/2026 — Diagnóstico e instalação do pt-BR no produto

- **Voz (homologação)** mostra o motivo sob a flag em uma sessão autenticada com aceite vigente. Quando a verificação bloqueia a voz, a tela exibe uma mensagem fixa em pt-BR, o código e a indicação do registro manual. A consulta distingue `available-missing` (sem função), `unavailable` (resposta `unavailable`), `check-failed` (erro na verificação) e `unexpected-value` (resposta inesperada, inclusive `undefined`).
- Se o navegador informar `downloadable` e implementar `install()`, **Instalar pacote pt-BR local** chama `install({ langs: ['pt-BR'], processLocally: true })` no toque. A espera de até 120 s inclui a nova consulta de disponibilidade. Só `available` libera **Registrar por voz**. Instalação e consulta mantêm o manual acessível.
- **Cancelar instalação**, sair da rota, ocultar a página ou trocar de sessão encerra a espera local. O navegador pode continuar baixando o modelo estático. **Verificar pacote novamente** consulta o estado sem iniciar outro download. Toques repetidos ficam bloqueados enquanto a solicitação está pendente.
- Relato do autor no produto: o Chrome 158 no Samsung com Android mostrou a mensagem antiga de verificação inconclusiva. No Chrome para computador (Windows), a instalação e o registro por voz funcionaram.

### Roteiro para o autor

1. No **celular**, abra no Chrome a versão de homologação que contém este ajuste e já tem a flag Web ligada. Use a página HTTPS, entre com a conta de teste e aceite a política vigente. Em **Registrar**, abaixo do formulário manual, anote o valor exibido em **Código do diagnóstico**, quando aparecer.
2. No **computador**, repita no Chrome com a mesma versão em HTTPS ou com a versão local de homologação em `localhost`. Se o pacote já estiver disponível, registre essa condição. Exercite a instalação em um navegador ou dispositivo que ofereça o botão.
3. Se aparecer **Instalar pacote pt-BR local**, toque e observe o andamento. Se houver tempo, repita o toque e use **Cancelar instalação**. Depois toque em **Verificar pacote novamente** e registre o resultado, inclusive se o navegador continuar baixando. Confira que o formulário manual continua acessível.
4. Quando **Registrar por voz** aparecer, abra a revisão e toque em **Começar a falar** usando apenas frases sintéticas ditadas pelo autor. Cancele uma tentativa e confira o Histórico. Em outra, confirme uma vez e conte os registros de teste criados. Apague o registro de teste ao terminar.
5. Devolva o código no quadro sanitizado da TASK-13. [Roteiro e quadro da TASK-13](task-13-voz-web.md#29112026--repetição-no-produto-web-v2)

## Testes

Os testes de tela fornecem o valor da flag via manifesto simulado.

| Verificação | Evidência |
|---|---|
| Guarda de bundle (VOZ-01) | Export Web de produção com configuração fictícia e quatro valores de flag desligada, incluindo a variável ausente, vazia, `false` e `0`. Inspeciona o código e os mapas de origem de todos os chunks do Metro. O formulário manual está presente e os módulos de voz, revisão e escrita assistida estão ausentes. O CI executa a mesma guarda. |
| Tela e hooks | Reconhecedor do navegador **SIMULADO**, com o adaptador, parser, revisão e porta de escrita reais. Cobre flag, mensagens de diagnóstico, instalação explícita, reverificação, falha, timeout, cancelamento, toques repetidos e troca de epoch. Também cobre carregamento sob demanda, consenso, eventos de ciclo de vida, ACK pendente, omissão de erro sensível, troca de conta e relogin no mesmo UID. O repositório é simulado nessa suíte. |
| Rules do Firestore | `@firebase/rules-unit-testing`, repositório real e rascunho de reconhecimento **SIMULADO**. Exercita criação única, documento sem metadados de reconhecimento, fila offline vazia antes da confirmação, descarte por epoch e rejeição de cliente anônimo, de outra conta ou de documento com transcrição ou confiança. Nesta revisão, o emulador parou nas duas tentativas ao baixar o JAR oficial 1.21.0. |

Reprodução a partir da raiz, com dependências instaladas. O emulador requer Java 21.

```sh
npm run lint
npm run typecheck
npm test -- --runInBand
node --test tools/assisted-prod-flags.test.cjs
node tools/voz-produto/bundle-off.check.cjs
npm run test:rules
```

## Limites

- A V1 tem ensaio documentado no Chrome do autor no Windows, com o pacote local instalado. Para a V2, há o relato de instalação e registro acima. A V2 aguarda a coleta do novo código no celular, a inspeção de retenção e tráfego do navegador (VOZ-13 e VOZ-15) e a validação com teclado e leitor de tela. [Resultado V1](task-13-voz-web.md#resultado-da-v1-no-chrome) · [Pendência Q-019](relatorio/decisoes-e-evidencias.md#pendências-abertas-em-27112026)
- A confirmação aguarda o ACK do repositório. Testar o reconhecedor offline é uma verificação distinta da sincronização de uma medição confirmada. A flag Web continua desligada por padrão.

## Registro para o relatório final

- **Decisão.** A V2 usa reconhecimento local em pt-BR sob uma flag de build desligada por padrão. Só o consenso das hipóteses permite oferecer uma revisão com candidatos. A única chamada de escrita, com `source: 'voice'`, depende do gesto explícito. O aviso pendente indica entrega ao SDK e permanece enquanto aguarda sua resposta, dentro do mesmo epoch.
- **Evidências.** As guardas inspecionam os bundles desligados e exercitam o bloqueio de produção. Os testes de tela com reconhecedor **SIMULADO** cobrem consenso, recusa, descarte, confirmação única e aviso de sincronização. O teste do emulador de regras inclui uma escrita válida de controle antes de recusar metadados de reconhecimento.
- **Fatos de 29/11/2026.** O autor viu a mensagem antiga no Chrome 158 no Android e relatou instalação e registro por voz no Chrome para computador. Os testes da V2 usam um construtor **SIMULADO** para verificar as mensagens e os códigos dos quatro motivos da consulta local, incluindo `undefined` como resposta inesperada.
- **Limitações.** A mensagem antiga não identifica o motivo no celular. O novo código descreve o resultado da consulta naquele momento. A coleta no celular e a inspeção da privacidade do navegador seguem pendentes.
- **Comandos.** `npm run lint && npm run typecheck && npm test`, `node tools/voz-produto/bundle-off.check.cjs` e `node --test tools/assisted-prod-flags.test.cjs`.
