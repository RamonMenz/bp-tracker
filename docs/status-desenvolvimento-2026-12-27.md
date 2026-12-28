# Status do desenvolvimento — 27/12/2026

Balanço do chat iniciado em 23/12/2026, do PR #172 ao #215. Situação às 22h de 27/12 (Brasília): `main` em
`7a6deaf`, `staging` em `6617898`, com o mesmo código, e nenhum PR aberto antes do que traz este arquivo.

**Nada do que foi feito neste chat foi testado em celular.** As provas vêm de testes automáticos, de emulador e do
Chromium, com dados sintéticos.

Fontes: API do GitHub (títulos, branches, commits e verificações), diferença do
[registro](relatorio/decisoes-e-evidencias.md) em cada merge (IDs), descrição de cada PR (testes) e a conversa.
Este arquivo não muda o registro, o `tasks.md` nem o [roteiro em aparelho](roteiro-aparelho-2026-12-22.md).

## 1. O que foi feito

São **44 PRs, todos mesclados**: 30 de trabalho para a `staging` e 14 releases para a `main`. Nenhum ficou aberto ou
foi fechado sem merge.

**Como ler a coluna de testes**

- **Jest** são os testes unitários e de componente. Em todos os totais há mais 3 pulados, os mesmos do início.
- **Web** são os fluxos completos (`npm run test:e2e:web`); **alvos** é o `npm run check:touch-targets`; **rules**
  são as regras do banco no emulador.
- **Android** é a bateria no emulador, com o número da execução no GitHub Actions.
- Conferido na API: no último commit de **todos** os PRs, as verificações de Jest, tipos, lint e rules passaram. Do
  #173 em diante, também Web e alvos. A tabela traz os números que o PR ou o registro declara; onde falta número, a
  prova é essa verificação verde.

**IDs:** os do registro começaram em D-048, E-137 e Q-056 e vão até **D-101, E-277 e Q-070**. **Nenhum M- foi
criado**: o último continua M-007. "Atualiza" indica linha nova sobre um ID que já existia.

### 1.1 Não perder medições e gravar os dados certos

| PR | Título | Branch | Situação e merge | O que mudou para o usuário | Testes | IDs |
|---|---|---|---|---|---|---|
| [#172](https://github.com/RamonMenz/bp-tracker/pull/172) | fix(readings): preservar medição offline ao fechar o app no Android | `fix/offline-duravel-android` | Mesclado `136e1e7` | Medição salva sem internet não some mais se o app for fechado | Jest 1.550; rules 122, com 4 de 6 casos novos falhando sem a correção; Web 6/6; alvos: sem registro neste PR | D-048 e E-138, escritos no #177 |
| [#183](https://github.com/RamonMenz/bp-tracker/pull/183) | fix: não trocar valores ao editar, corrigir e excluir sem rede e virada do dia | `fix/virada-do-dia` | Mesclado `3b9ba48` | Editar uma medição não grava mais nela os valores de outra; dá para corrigir a hora no Android | Jest 1.632; rules 123; Web 9/9; Android 14 7/7 (51805442607) | D-051; E-151 a E-156; Q-064 a Q-066. Atualiza Q-061 |
| [#185](https://github.com/RamonMenz/bp-tracker/pull/185) | fix: salvar no primeiro clique na web, voltar da edição e hora do envio | `fix/voltar-da-edicao` | Mesclado `317bcdb` | Na Web, o primeiro clique em Salvar não se perde mais; a edição e o CSV mostram quando a medição foi enviada | Jest 1.638; Web 10/10; alvos; Android 14 9/9 (51825163417) | D-052; E-157 a E-161. Atualiza Q-057, Q-061, Q-064 |
| [#192](https://github.com/RamonMenz/bp-tracker/pull/192) | fix: congelamento na abertura, segunda medição e toque no lembrete | `fix/travamento-ao-abrir` | Mesclado `89623f6` | A segunda medição não se junta mais a uma de horas antes; o app não congela mais em cerca de 1% das aberturas (visto no emulador) | Jest 1.661; Web 16/16; alvos; Android 14 12/12 (51852624011) e 601 reaberturas sem travar (51852626144, 51852628081) | D-055; E-183 a E-190 |
| [#194](https://github.com/RamonMenz/bp-tracker/pull/194) | fix(export): avisar quando faltam medições sem resposta do servidor | `fix/exportar-sem-rede` | Mesclado `aa2f0d7` | CSV e Histórico avisam quando falta alguma medição | Jest 1.678; Web 17/17; alvos; Android 14 12/12 (51877380044) | D-056; E-191 a E-195 |
| [#199](https://github.com/RamonMenz/bp-tracker/pull/199) | fix(readings): não perder correções e abrir em segundos com sinal fraco | `test/uso-aleatorio` | Mesclado `0e9c239` | A correção mais nova prevalece, e o app abre em cerca de 5 s com sinal fraco, e não em até 60 s | Jest 1.740; rules 125; Web 20/20; alvos; Android 14 13/13 (51950189109); 1.100 roteiros ao acaso sem perda | D-059 a D-061; E-202 a E-210 |

### 1.2 Lembretes e as três medições ao dia

| PR | Título | Branch | Situação e merge | O que mudou para o usuário | Testes | IDs |
|---|---|---|---|---|---|---|
| [#175](https://github.com/RamonMenz/bp-tracker/pull/175) | feat(readings): mostrar quantas medições foram feitas no dia e na semana | `feat/resumo-tres-medicoes` | Mesclado `688061a` | Registrar mostra "2 de 3 medições" hoje e a contagem de 7 dias | Jest 1.548; Web 6/6 | E-141, escrito no #177 |
| [#181](https://github.com/RamonMenz/bp-tracker/pull/181) | fix: corrigir interruptores e hora da medição e melhorar os lembretes no Android | `feat/lembretes-inteligentes` | Mesclado `0a2220e` | Os interruptores respondem ao toque, a medição grava a hora certa, e quem acabou de medir não é avisado | Jest 1.619; Web 7/7; Android 14 6/6 (51790885546) | D-049, D-050; E-146 a E-150; Q-061 a Q-063. Atualiza Q-057, Q-059 |
| [#190](https://github.com/RamonMenz/bp-tracker/pull/190) | fix(reminders): ligar os lembretes no primeiro toque e mudá-los sem internet | `fix/lembretes-sem-rede` | Mesclado `9f310d8` | Os lembretes ligam no primeiro toque e podem ser mudados sem internet | Jest 1.653; Web 14/14; alvos; Android 14 10/10 (51841218097) | D-054; E-179 a E-182 |
| [#198](https://github.com/RamonMenz/bp-tracker/pull/198) | fix(reminders): mostrar em Ajustes só os avisos que vão tocar | `fix/horarios-dos-lembretes` | Mesclado `313dfb0` | Ajustes não mostra mais horários trocados nem aceita dois iguais | Jest 1.721; Web 17/17; alvos; Android 14 12/12 (51890047770) | D-058; E-198 a E-201 |
| [#212](https://github.com/RamonMenz/bp-tracker/pull/212) | feat(reminders): adiar o lembrete em 30 minutos pelo próprio aviso | `feat/lembrar-em-30-min` | Mesclado `c502533` | O aviso ganha o botão "Lembrar em 30 min", que funciona com o app fechado | Android 14, 17 e 10: 26/26 cada (52174272642, 52178703392, 52178717089); Jest sem número no PR | D-099, D-100; E-274 |

### 1.3 Telas, acessibilidade e nome

| PR | Título | Branch | Situação e merge | O que mudou para o usuário | Testes | IDs |
|---|---|---|---|---|---|---|
| [#187](https://github.com/RamonMenz/bp-tracker/pull/187) | fix: letras grandes, histórico longo e aviso ao sair da web | `fix/uso-real-web` | Mesclado `38cb69d` | Com letra grande nada fica cortado, e sair da Web com medição não enviada avisa antes | Jest 1.645; Web 13/13; alvos; Android 14 9/9 (51833588777) | D-053; E-162 a E-170; Q-067 |
| [#189](https://github.com/RamonMenz/bp-tracker/pull/189) | fix: leitor de tela, exclusão que diz qual medição e abertura mais rápida na web | `fix/leitor-de-tela` | Mesclado `8593c9d` | O leitor de tela informa o que está marcado, e a exclusão diz qual medição será apagada | Jest 1.647; Web 14/14; alvos; Android 14 9/9 (51839797747) | E-171 a E-178 |
| [#200](https://github.com/RamonMenz/bp-tracker/pull/200) | fix(ui): corrigir teclado, letra grande e rolagem no android e acelerar o histórico longo | `test/android-telas-e-tema-escuro` | Mesclado `4c215a6` | O teclado do Android não cobre mais o campo em uso, e a página rola com o dedo sobre a Sistólica | Jest 1.751; rules 125; Web 20/20; alvos; Android 14 17/17 (51972668323) | D-062 a D-064; E-211 a E-220; Q-068, Q-069 |
| [#202](https://github.com/RamonMenz/bp-tracker/pull/202) | fix(ui): corrigir a digitação com o celular deitado, os interruptores no tema escuro e os diálogos | `test/celular-pequeno` | Mesclado `7f67223` | Com o celular deitado, o formulário continua à vista ao digitar | Jest 1.760; rules 125; Web 20/20; alvos; Android 14 19/19 (51986864609); Android 10 17/19, com 2 falhas do roteiro de teste, corrigidas no #204 (51986882772) | D-065, D-066; E-221 a E-229; Q-070. Atualiza Q-031 |
| [#204](https://github.com/RamonMenz/bp-tracker/pull/204) | feat(ui): chamar o app de Aferi, impedir que o PDF trave no Android e deixar a Web mais leve | `fix/apresentacao-pdf` | Mesclado `f591d9d` | O app se chama Aferi em todas as telas, e o PDF não trava mais | Jest 1.766; Web 21/21; alvos; Android 10 e 14 19/19 cada (52014404302, 52014386882), antes do último ajuste da Web | D-067 a D-071; E-230 a E-239 |
| [#209](https://github.com/RamonMenz/bp-tracker/pull/209) | fix(ui): não acusar erro no número que ainda está sendo digitado | `fix/erro-no-leitor-de-tela` | Mesclado `863594d` | Digitar "120" não deixa mais o campo vermelho em "1" e "12" | Web 25/25; alvos; Android 14 22/22 (52121591374); Jest sem número no PR | D-079, D-080; E-253, E-254 |
| [#211](https://github.com/RamonMenz/bp-tracker/pull/211) | fix: gráfico em branco na Web, tema nas janelas do Android e médias no Histórico e no PDF | `feat/grafico-no-tempo-certo` | Mesclado `8ade27e` | O gráfico sempre aparece e mostra os dias sem medição; há média do período e, no PDF, por parte do dia | rules 136; Web 26/26; alvos; Android 17, 14 e 10: 25/25 cada (52172263317, 52172273818, 52172283785); Jest sem número no PR | D-093 a D-098; E-268 a E-273 |
| [#214](https://github.com/RamonMenz/bp-tracker/pull/214) | fix(readings): mostrar a observação inteira ao escrever e no Histórico | `feat/varredura-das-telas` | Mesclado `6617898` | A observação aparece inteira no Histórico, e o campo ocupa a largura toda | Jest 1.881; Web 27/27; alvos; Android 17 e 14: 26/26 cada (52185503617, 52185506301) | D-101; E-275 a E-277 |

### 1.4 Desempenho, relatórios e Web sem internet

| PR | Título | Branch | Situação e merge | O que mudou para o usuário | Testes | IDs |
|---|---|---|---|---|---|---|
| [#205](https://github.com/RamonMenz/bp-tracker/pull/205) | fix(readings): exportar mesmo com o servidor mudo e deixar a abertura da Web mais leve | `fix/esperas-sem-prazo` | Mesclado `aaf6bb6` | CSV e PDF não giram mais sem fim: em cerca de 10 s usam o que está no aparelho e avisam | Jest 1.773; rules 125; Web 23/23; alvos; Android 14 20/20 (52021404267) | D-072 a D-074; E-240 a E-244 |
| [#207](https://github.com/RamonMenz/bp-tracker/pull/207) | feat: abrir a web sem internet e concluir relatórios longos | `fix/proxima-leva` | Mesclado `69ec5d0` | A Web abre sem internet, e relatórios de anos ficam prontos | Jest 1.777; rules 125; Web 25/25; Android 14 e 10: 21/21 cada (52058728354, 52058745027) | D-075 a D-077; E-245 a E-249 |
| [#208](https://github.com/RamonMenz/bp-tracker/pull/208) | perf(readings): abrir e salvar sem congelar com histórico longo | `perf/historico-em-partes` | Mesclado `8e7b07f` | Com um ano de medições, a maior travada ao abrir caiu de 4,8 s para 0,8 s no emulador | rules 125; Web 25/25; Android 14 e 10: 21/21 cada (52066577074, 52113993251); 300 roteiros ao acaso; Jest sem número no PR | D-078; E-250 a E-252 |
| [#210](https://github.com/RamonMenz/bp-tracker/pull/210) | feat: histórico sob demanda, PDF mais rápido e lembretes mais confiáveis | `feat/proxima-leva` | Mesclado `f2d27de` | O Histórico chega conforme se desce a tela e fica guardado no Android; horários de lembrete valem na hora; Registrar avisa se os lembretes estão bloqueados | Jest 1.852; rules 136, com um limite do teste ao acaso afrouxado por defeito do emulador (E-267); Web 26/26; alvos; Android 14, 10, 17 e 16: 25/25 cada (52157524494, 52160863664, 52160875293, 52163348892) | D-081 a D-092; E-255 a E-267 |

### 1.5 Voz

| PR | Título | Branch | Situação e merge | O que mudou para o usuário | Testes | IDs |
|---|---|---|---|---|---|---|
| [#196](https://github.com/RamonMenz/bp-tracker/pull/196) | fix(voz): entender formas usuais de dizer a medição | `fix/voz-frases-comuns` | Mesclado `9b36c38` | A voz entende "12 por 8 com 70 batimentos" e "máxima 120, mínima 80" | Jest 1.704; Web 17/17; alvos; 369.869 frases comparadas com a versão anterior. Android não executado: a bateria não usa voz | D-057; E-196, E-197 |

### 1.6 Testes automáticos e registro (sem efeito direto para quem usa)

| PR | Título | Branch | Situação e merge | O que mudou | Testes | IDs |
|---|---|---|---|---|---|---|
| [#173](https://github.com/RamonMenz/bp-tracker/pull/173) | chore(ci): conferir fluxos e alvos de toque da Web em cada PR | `ci/web-e2e` | Mesclado `ce4a694` | Web e alvos de toque passam a rodar em todo PR | As duas verificações novas, verdes no próprio PR | E-139, escrito no #177 |
| [#174](https://github.com/RamonMenz/bp-tracker/pull/174) | test: cobrir login nativo, consentimento, exclusão e lembretes | `test/fluxos-sem-cobertura` | Mesclado `147a232` | Fluxos importantes ganham teste | Jest 1.558; 6 defeitos plantados, 6 acusados | E-140, escrito no #177 |
| [#176](https://github.com/RamonMenz/bp-tracker/pull/176) | test: conferir offline e botão Voltar num emulador Android no CI | `ci/android-emulador` | Mesclado `1610b45` | O app Android passa a ser testado num emulador | Android 14, duas execuções aprovadas (51570689174, 51573738859) | E-143, escrito no #177 |
| [#177](https://github.com/RamonMenz/bp-tracker/pull/177) | docs: registrar APK novo e tarefas da madrugada de 24/12 | `docs/ledger-noite-2026-12-24` | Mesclado `3f04c8c` | Só o registro | Verificações do PR verdes | D-048; E-137 a E-143; Q-056 a Q-060. Atualiza Q-053, Q-055 |
| [#178](https://github.com/RamonMenz/bp-tracker/pull/178) | docs: registrar o travamento na abertura visto no emulador | `docs/ledger-emulador-2026-12-24` | Mesclado `5533c8e` | Só o registro | Verificações do PR verdes | E-144, E-145. Atualiza Q-057 |
| [#180](https://github.com/RamonMenz/bp-tracker/pull/180) | ci: rodar o check do app em paralelo e tirar o emulador android dos prs | `ci/prs-mais-rapidos` | Mesclado `1d994ae` | A verificação obrigatória caiu de 345 s para 162 s, e o emulador saiu dos PRs | 12 verificações verdes; mesmos comandos de antes | E-146, escrito no #181 |

### 1.7 Releases (`staging` → `main`)

Não criam IDs próprios. A última coluna é a bateria do emulador que roda na `main` depois do merge.

| PR | Título | Situação e merge | Leva | Android na `main` |
|---|---|---|---|---|
| [#179](https://github.com/RamonMenz/bp-tracker/pull/179) | release: staging → main (medição offline no Android, contagem diária e testes no CI) | Mesclado `f5654e7` | #172 a #178 | Rodou no próprio PR, verde |
| [#182](https://github.com/RamonMenz/bp-tracker/pull/182) | release: staging → main (interruptores, hora da medição e lembretes no Android) | Mesclado `92e8223` | #180, #181 | Verde (51801047852) |
| [#184](https://github.com/RamonMenz/bp-tracker/pull/184) | release: staging → main (edição de medições, hora no Android e uso sem rede) | Mesclado `e5982e5` | #183 | Verde (51825069568) |
| [#186](https://github.com/RamonMenz/bp-tracker/pull/186) | release: salvar no primeiro clique na web, voltar da edição e hora do envio | Mesclado `f715f34` | #185 | Verde (51831841697) |
| [#188](https://github.com/RamonMenz/bp-tracker/pull/188) | release: letras grandes, histórico longo e aviso ao sair da web | Mesclado `e64e8c7` | #187 | Verde (51837276983) |
| [#191](https://github.com/RamonMenz/bp-tracker/pull/191) | release: lembretes sem internet, leitor de tela e abertura mais rápida na web | Mesclado `3ad5262` | #189, #190 | Verde (51845282047) |
| [#193](https://github.com/RamonMenz/bp-tracker/pull/193) | release: congelamento na abertura, segunda medição e toque no lembrete | Mesclado `aa0efa5` | #192 | Verde (51876439309) |
| [#195](https://github.com/RamonMenz/bp-tracker/pull/195) | release: exportação e histórico sem resposta do servidor | Mesclado `b9b7ba2` | #194 | Verde (51884623849) |
| [#197](https://github.com/RamonMenz/bp-tracker/pull/197) | release: voz com formas usuais de dizer a medição | Mesclado `5269ebb` | #196 | Não encontrei execução para este commit |
| [#201](https://github.com/RamonMenz/bp-tracker/pull/201) | release: teclado e letra grande no android, sinal fraco e lembretes em ajustes | Mesclado `1b40694` | #198 a #200 | Verde (51978617828) |
| [#203](https://github.com/RamonMenz/bp-tracker/pull/203) | release: digitação com o celular deitado, interruptores no tema escuro e diálogos | Mesclado `264f8ed` | #202 | Verde (51998239809) |
| [#206](https://github.com/RamonMenz/bp-tracker/pull/206) | release: nome Aferi, relatórios que não travam e Web mais leve | Mesclado `2804e9c` | #204, #205 | Verde (52041626999) |
| [#213](https://github.com/RamonMenz/bp-tracker/pull/213) | release: lembrete que pode ser adiado, histórico sem travar e Web sem internet | Mesclado `4aa4ed4` | #207 a #212 | Verde (52184970547) |
| [#215](https://github.com/RamonMenz/bp-tracker/pull/215) | release: observação inteira e nova publicação da Web | Mesclado `7a6deaf` | #214 | Verde (52198901133), concluído depois de fechar este arquivo |

**Estado final medido em 27/12, na `main` `7a6deaf`:** Jest com 1.881 aprovados e 3 pulados. No início eram 1.534
e 3. O status da Vercel nesse commit diz "Deployment has completed", mas não abri o site publicado.

**APKs gerados no período**, todos da `main`, perfil `standalone-teste`:

| Commit | Release | Build EAS |
|---|---|---|
| `a73f78d` | #170, anterior ao chat | `5970f1f5-853b-40c1-aa93-8afa0b4bd2a6` |
| `2804e9c` | #206 | `6a7ee874-bf9a-4f4b-af66-0d5b9322cf21` |
| `4aa4ed4` | #213 | `2e8e2b74-50a1-4e3c-9fc4-bfc8190f76c3` |

## 2. O que estava planejado

São os 31 caminhos apresentados em 23/12. "Início" traz a dificuldade e a importância dadas naquele dia.

| # | Caminho | Início (dific. / import.) | Situação | Motivo da prioridade e o que aprendemos |
|---|---|---|---|---|
| 1 | Offline durável no Android | Média/alta / Alta | **Feito** (#172; ampliado em #183, #199, #210). Falta aparelho | Primeiro da fila, por perder dado de saúde. Foi mais difícil que o previsto: corrigir, excluir e reenviar também perdiam dados |
| 2 | Adesão às 3 medições | Média / Alta | **Feito** (#175) | Como planejado |
| 3 | Lembrete que sabe da medição e "lembrar depois" | Média / Média | **Feito** (#181 e #212). Falta aparelho | Subiu de prioridade porque lembrar é o objetivo do app. O "lembrar depois" exigiu código nativo |
| 4 | Pontualidade do lembrete | Baixa / Alta | **Feito no código** (#181, #210). Falta aparelho | A regra da Play Store para alarme exato (Q-054) segue sem resposta; só importa se publicar lá |
| 5 | Push com FCM | Alta / Baixa | **Adiado** | Exige o plano Blaze, com cartão. Ficou ainda menos necessário, porque os lembretes locais melhoraram. O Node 20 das Functions está desativado (Q-060) |
| 6 | Nome único | Baixa / Média | **Feito no app** (#204) | Dependia da sua escolha, dada em 26/12. Falta o nome na tela de login do Google, que só você muda |
| 7 | Extensões grandes (iOS, widget, Bluetooth, cuidador) | Alta / Baixa | **Adiado** | Sem mudança |
| 8 | Testes do módulo de voz | Média / Média | **Em andamento** | Várias hipóteses cobertas (#196) e B5 encerrado por leitura (#202). O teste do código Kotlin (T4) não começou |
| 9 | Escolher entre hipóteses da voz | Média / Média | **Não iniciado** | O #196 atacou parte da causa por outro caminho. Só compensa decidir depois de medir "doze por oito" no Samsung (passo N9) |
| 10 | Fotografia: fotos novas | Média / Alta | **Não iniciado** | Depende de você e do aparelho: 36 fotos (Q-028) |
| 11 | Fotografia: rodada com luz | Média / Alta | **Não iniciado** | Depende do aparelho |
| 12 | Fotografia no Android | Alta / Baixa | **Adiado** | Só depois de 10 e 11 |
| 13 | Acessibilidade Web restante | Média / Média | **Em andamento**, quase toda feita (#181, #187, #189, #207, #209) | Teclado, foco, títulos e estados feitos. Faltam o PDF marcado para leitor de tela e, até onde achei registro, as revisões de voz e foto só pelo teclado |
| 14 | TalkBack | Baixa / Alta | **Não iniciado** | Depende do aparelho. O #189 e o #209 prepararam o terreno, mas ninguém ouviu a fala |
| 15 | e2e da Web no CI | Baixa/média / Alta | **Feito** (#173) | Foi de 6 para 27 fluxos |
| 16 | Emulador Android no CI | Alta / Alta | **Feito** (#176) e ampliado | Virou a principal ferramenta: 26 testes em até quatro versões do Android. Saiu dos PRs no #180, por demorar |
| 17 | Cobertura dirigida | Baixa / Média | **Feito** (#174) | Como planejado |
| 18 | Política e consentimento | Baixa / Alta | **Não iniciado**. Estava entre os cinco recomendados | Parado à espera de nome, contato e endereço (Q-058). Ficou mais importante: o app agora guarda cópia das medições no aparelho e no navegador |
| 19 | App Check obrigatório | Média / Média | **Não iniciado** | Risco de bloquear seu próprio acesso sem testar o APK. Na geração do último APK, a verificação do token de teste não pôde ser lida |
| 20 | Exclusão de conta real | Baixa / Alta | **Não iniciado** | Passos E1 a E5 do roteiro. Parte dá para fazer pelo computador |
| 21 | Backup do Android | Baixa / Média | **Feito no código** (#172) | Falta conferir num APK (passo N20) |
| 22 | Expo 57 em dia | Média / Média | **Não iniciado** | Nenhuma dependência subiu. Hoje o `npm audit` mostra 0 críticas, 27 altas e 29 moderadas; no início, 0, 30 e 28. O `expo-print` saiu do projeto |
| 23 | Versões maiores (Expo 58, Firebase 13, Node 24) | Alta / Média | **Adiado** | Ficou mais difícil: os módulos próprios de lembrete, PDF e barras dependem de partes internas do Android e do `expo-notifications` |
| 24 | Peso da Web | Média / Baixa | **Feito** (#189, #204, #205) | Estava em "não vale agora". Subiu porque a abertura levava cerca de 7 s em internet lenta simulada, longe da meta de 10 s por registro |
| 25 | Crashlytics verificado | Média / Média | **Não iniciado** | Ficou mais importante: o congelamento da abertura (E-189) envolvia o Crashlytics |
| 26 | Play Store | Alta / Baixa | **Adiado** | Custa cerca de US$ 25 e pede 12 testadores por 14 dias |
| 27 | Verificação de desenvolvedor | Baixa / Média | **Não iniciado** | A regra continua ambígua para APK fora da loja |
| 28 | Documentos vivos | Baixa / Média | **Não iniciado**: só o nome Aferi mudou neles | Continuam desatualizados. O `CLAUDE.md` manda publicar a Web pelo Firebase Hosting, e o `RELEASE_CHECKLIST.md` diz que o Android está sem App Check, embora o código já o tenha |
| 29 | Ambiente do estudo | Média / Alta (TCC) | **Não iniciado** | Espera o tema do TCC |
| 30 | Texto base do TCC | Média / Alta | **Não iniciado**. Estava entre os cinco recomendados | Espera o tema do TCC |
| 31 | CEP e TCLE | Média / Alta | **Não iniciado** | Espera tema, orientação e calendário |

**Resumo:** 10 feitos (o 1, o 3, o 4 e o 21 ainda dependem do aparelho, e o 6, do Google Cloud), 2 em andamento,
14 não iniciados e 5 adiados. Nenhum foi descartado.

**Por que a ordem mudou.** A recomendação inicial era 1, 18, 15, 2 e 30. Os itens 1, 15 e 2 saíram em 24/12; 18 e
30 pararam por falta de resposta. Com o aparelho indisponível e os seus pedidos de seguir para a próxima melhoria,
o trabalho foi para o que dava para provar em emulador e navegador.

**O que não estava no plano e tomou a maior parte do tempo:**

- **Defeitos graves descobertos ao usar o app de ponta a ponta:** hora errada gravada (E-148), edição que trocava os
  valores de uma medição pelos de outra (E-151), interruptores que não ligavam (E-147) e congelamento na abertura
  (E-189).
- **Congelamento com histórico longo** (#200, #208, #210).
- **Web sem internet** (#207) e **PDF com módulo próprio** (#210).
- **Gráfico e médias** (#211).
- **Velocidade das verificações** (#180) e **limite de publicações da Vercel** (D-100).

## 3. O que não foi verificado

### 3.1 A release atual pede APK novo?

- **O #215 não mexeu em código nativo.** Ele muda duas telas em JavaScript, um teste da Web e o registro.
- **Mesmo assim, no Android a mudança só chega com outro APK**, porque o JavaScript vai dentro dele e o projeto não
  usa atualização remota (`expo-updates`). A única novidade que falta no APK atual é a observação inteira (passo
  N19).
- **O #213 mexeu em código nativo:** módulos de lembretes, PDF e barras do sistema, cores do calendário e saída do
  `expo-print`. Esse APK já existe: build `2e8e2b74`, do commit `4aa4ed4`.
- **Para testar:** o `2e8e2b74` serve para todos os passos abaixo, menos o N19. Não o distribua a outras pessoas:
  na geração dele, a verificação do token de teste do App Check não pôde ser lida.

### 3.2 Passos que faltam

Complementam o [roteiro em aparelho](roteiro-aparelho-2026-12-22.md), cujos passos continuam todos pendentes e não
são repetidos aqui. Valem as mesmas regras: só conta de teste, só dados sintéticos, uma linha por passo na devolução.
Os códigos N, WN e C são novos. Os nomes dos menus do Samsung podem variar.

**No celular, com o APK `2e8e2b74`**

| # | Passo | Esperado |
|---|---|---|
| N1 | Logo depois de instalar por cima (B1), deixe tocar o primeiro lembrete de cada horário | Um aviso por horário. Dois seguidos **só na primeira vez** é possível (previsto pela leitura do código); anote se ocorrer. Do dia seguinte em diante, um só |
| N2 | Remova o app dos recentes, espere um lembrete e toque em **Lembrar em 30 min** | O aviso sai da barra, o app não abre, e "Hora de medir sua pressão" volta 30 minutos depois. Anote o atraso |
| N3 | Repita o N2 e, antes dos 30 minutos, abra o app e salve uma medição sintética | O aviso adiado **não** chega. Apague a medição |
| N4 | Ajustes → ligue **Avisar de novo** e deixe um lembrete passar sem medir | O primeiro aviso vem **sem** o botão; 30 minutos depois vem "Lembrete: medir sua pressão", **com** o botão |
| N5 | Deixe três lembretes acumularem na barra, sem dispensar | Os três aparecem. Anote se o botão "Lembrar em 30 min" fica visível sem expandir: no emulador, com três juntos, ele ficou escondido |
| N6 | Com um lembrete marcado para daqui a 15 minutos, reinicie o celular, desbloqueie e **não** abra o app | O lembrete chega no horário |
| N7 | Com o app fora dos recentes, mude o fuso do celular à mão e marque o relógio de um horário de lembrete no fuso novo. Depois volte ao fuso automático | O lembrete toca no horário **local** novo, sem abrir o app |
| N8 | Entre com uma conta de teste que nunca escolheu horários (serve a criada depois de E2), pule a apresentação e salve uma medição | Registrar mostra "Quer um aviso na hora de medir?…". **Ligar lembretes** liga 08:00, 14:00 e 20:00 em Ajustes, e o cartão some |
| N9 | Voz: diga **"doze por oito"** dez vezes, sem confirmar nenhuma | Campos com 120 e 80. Anote quantas de 10 acertam e a mensagem das que falham. Não há mínimo definido |
| N10 | Voz: diga "doze por oito com setenta batimentos" e, depois, "máxima cento e vinte, mínima oitenta" | A primeira preenche 120, 80 e pulso 70; a segunda, 120 e 80. Não confirme |
| N11 | Com a rotação automática ligada e o celular **deitado**, salve uma medição e faça a segunda | O formulário continua à vista ao digitar, com o nome dos campos, e dá para salvar |
| N12 | Crie medições sintéticas com data de 2 e de 4 meses atrás. Desça o Histórico até elas, feche o app, ligue o modo avião e reabra | As antigas chegam ao descer; sem internet, continuam lá. Apague-as |
| N13 | Saia e entre com **outra** conta de teste | Nenhuma medição da conta anterior aparece |
| N14 | Android no tema claro e Aferi no **escuro**: abra o calendário, o relógio e um diálogo, como o do PDF | Calendário e relógio escuros e com o azul do app, nas várias aberturas; a faixa dos botões do sistema fica escura, também com o diálogo aberto |
| N15 | Histórico com medições em só 3 dos últimos 7 dias | Gráfico com pontos só nesses dias, linha da diastólica tracejada e "Média do período" com o número de medições |
| N16 | Crie medições às 09:00, 15:00 e 21:00 de ontem e gere o PDF de 7 dias | O PDF traz as médias de Manhã, Tarde e Noite, cada uma com o número de registros; parte do dia vazia diz "sem registros" |
| N17 | Em modo avião, com uma medição pendente, exporte o CSV | Aviso "O arquivo pode ficar incompleto"; **Exportar mesmo assim** gera o arquivo, com "pendente" na coluna `enviada_em` |
| N18 | TalkBack: percorra o Histórico, uma exclusão (sem confirmar) e os interruptores de Ajustes | Fala os títulos, a média do período, a medição que seria excluída e se cada interruptor está ligado |
| N19 | **Só num APK gerado depois do `7a6deaf`:** escreva uma observação longa, salve e abra o Histórico | O campo ocupa a largura toda, e o texto aparece inteiro, sem "…" |
| N20 | Com o celular ligado ao computador (depuração USB): `adb shell dumpsys package com.ramonmenz.bptracker` e procure a linha `flags=[` | `ALLOW_BACKUP` **não** aparece |

**Web de produção**

| # | Passo | Esperado |
|---|---|---|
| WN1 | No Chrome do celular, abra o site com internet, espere mais de 10 segundos, **feche a aba**, ligue o modo avião e abra o endereço de novo. Salve uma medição | Abre com as medições; a nova fica pendente e sobe uma única vez quando a rede volta. Apague-a |
| WN2 | O mesmo no **Safari** de um iPhone, se conseguir um emprestado | O mesmo do WN1. Nunca testado: o resultado é uma incógnita |
| WN3 | Recarregue a página e abra o Histórico | O gráfico aparece, não um espaço em branco |
| WN4 | Escreva uma observação longa, salve e abra o Histórico | Campo na largura toda e texto inteiro. Também confirma que o #214 está no ar |
| WN5 | Sem internet, salve uma medição e toque em Ajustes → **Sair** | "Há medições não enviadas", com opção de continuar no app |
| WN6 | Salve uma medição com a observação `=1+1`, exporte o CSV e abra no Excel | A célula mostra o texto, com apóstrofo na frente, e não o resultado 2 |
| WN7 | Com um leitor de tela no computador (NVDA, gratuito), percorra Registrar e Histórico | Lê os títulos, o que está marcado e o erro junto do campo |

**Contas externas**

| # | Passo | Esperado |
|---|---|---|
| C1 | Google Cloud Console, no projeto do Firebase do app → tela de consentimento OAuth (Branding) → nome do app **Aferi** → salve. Depois saia e entre no app | A tela de login do Google mostra "Aferi". O Google pode pedir revisão ou mostrar o domínio; anote |
| C2 | Firebase Console → App Check: veja se os apps Web e Android estão registrados e, se houver, as métricas do Cloud Firestore | Pelo E-061, nenhum está configurado: solicitações não verificadas são o esperado. Anote o que aparecer e **não** ligue a exigência (corrigido em 28/12) |
| C3 | Sentry: no computador, em janela anônima, entre no site e abra as ferramentas do desenvolvedor. Em Network, bloqueie `*jspdf*`. No Histórico, prepare um PDF. Depois veja Issues no Sentry | O app mostra um erro em português; o Sentry recebe um evento cuja mensagem é "[mensagem removida por privacidade]", sem medição nem e-mail |
| C4 | Crashlytics: com o app aberto e o celular no computador, `adb shell am crash com.ramonmenz.bptracker`. Reabra o app com internet e espere alguns minutos | A falha aparece no Firebase Console → Crashlytics, sem medição nem e-mail |

O C3 e o C4 foram montados pela leitura do código e **não foram ensaiados**. O C4 confere só se o relatório chega; o
apagamento da mensagem de erros de JavaScript no Android continua sem um passo simples, porque exigiria um APK
preparado para falhar.

### 3.3 Sem passo de teste possível hoje

- **Congelamento da abertura (E-189):** acontecia em cerca de 1% das aberturas, só no emulador. Não se sabe se
  ocorre em celulares. Se o app travar ao abrir, anote a hora.
- **Dois aparelhos na mesma conta:** uma escrita antiga ainda pode sobrescrever uma correção nova ou trazer de volta
  uma medição excluída no outro. É limite conhecido, não dúvida (Q-068, Q-069).

## 4. Próximos passos

### 4.1 Frentes recomendadas, em ordem

1. **Validar no celular antes de criar mais.** São 14 releases sem nenhum teste em aparelho. Instale o `2e8e2b74` e
   comece por B1 a B4, N2, N9 e WN1: lembretes, voz e uso sem internet são o que o emulador menos garante. Recomendo
   segurar funções novas até lá.
2. **Política de privacidade e consentimento (18).** É o que mais falta para outra pessoa poder usar o app, e o
   estudo depende disso. O link do consentimento ainda não abre. Preciso só de nome, contato e endereço.
3. **Exclusão de conta em produção (20).** Passos E1 a E5. A Web dá para fazer pelo computador, sem esperar o
   celular; só o lembrete (E4) precisa do APK.
4. **TCC: tema, texto base, comitê de ética e ambiente do estudo (30, 31, 29).** Tem prazo fora do nosso controle. O
   tema decide se a próxima energia vai para voz, fotografia ou adesão.
5. **Pendências pequenas, que faço sem você**, num PR só: atualizar `CLAUDE.md`, `PLAN.md` e `RELEASE_CHECKLIST.md`
   (28), testar o módulo de voz em Kotlin (T4) e corrigir a escolha de testes do emulador, que hoje separa nomes com
   espaço.

### 4.2 Perguntas que só você pode responder

**Travam trabalho:**

1. Qual é o tema do TCC: registro assistido, adesão ou acessibilidade para idosos? Já há orientação e calendário?
2. Que nome e e-mail de contato podem aparecer na política pública, e em que endereço?
3. Quando você deve voltar a ter o celular disponível para testes?

**Confirmam escolhas que fiz por você** (sem resposta, ficam como estão):

4. Quem mediu até 2 horas antes não recebe o lembrete seguinte (D-049), e "Avisar de novo" vem desligado (D-050)?
5. A segunda medição se encerra após 10 minutos parada (D-055)?
6. Mudança de lembrete sem internet vale no aparelho antes de o servidor confirmar (D-054), e cada mudança vale na
   hora, sem botão de salvar (D-084)?
7. Partes do dia no PDF: manhã 04:00 às 11:59, tarde 12:00 às 17:59 e noite 18:00 às 03:59 (D-097)?

**Mudam o produto:**

8. Cada lembrete novo deve substituir o anterior na barra? Recomendo que sim, porque com três juntos o botão de
   adiar ficou escondido.
9. Ao sair da Web, apagar a cópia das medições do navegador, se tudo já foi enviado (Q-067)?
10. Você vai usar a mesma conta em dois aparelhos? Se sim, vale mudar as regras do banco (Q-068, Q-069).
11. No gráfico do Histórico, a linha passa por cima dos dias sem medição; no PDF, ela se interrompe. Deixo igual ao
    PDF?
12. Aceita cadastrar cartão no Blaze algum dia? O teto de R$ 300 ainda vale? Sem isso, a Web segue sem lembretes.

**Conferências nos seus próprios dados:** horários antigos possivelmente errados (Q-061), medições editadas em
sequência antes do #183 (Q-064) e CSVs de período personalizado gerados antes dele (Q-065).

## 5. Incertezas deste balanço

- **Aparelho:** não recebi resultado de nenhum passo do roteiro neste chat. Se você já fez algum, ele não está aqui.
- **APK instalado:** não sei qual dos três está no seu celular.
- **Consoles:** não vi Firebase, Google Cloud, Sentry nem a Vercel por dentro. Da Vercel, só o status no GitHub.
- **Registro:** Q-059 e Q-070 foram respondidas por D-089 e D-093, mas não têm linha própria de encerramento. O
  mesmo vale para outras Q que dependem do aparelho.
- **Branches:** restam no GitHub cerca de 30 branches `diag/*`, que usei para medições, e a
  `feat/historico-no-aparelho`, com uma versão que o #208 e o #210 substituíram. Nenhuma foi mesclada, e só apago com
  a sua autorização.
