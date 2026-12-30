# Status do desenvolvimento — 29/12/2026

Balanço do chat iniciado em 23/12/2026, do PR #172 ao #246. Situação às 23h15 de 29/12 (Brasília): `main` em
`c71aaf7`, `staging` em `17f5c87`, com o mesmo código, e nenhum PR aberto antes do que traz este arquivo.

**Nada do que foi feito neste chat foi testado em celular.** As provas vêm de testes automáticos, de emulador e de
navegadores no computador, com dados sintéticos.

Fontes: API do GitHub (títulos, commits, verificações e execuções), [registro](relatorio/decisoes-e-evidencias.md),
descrição de cada PR e a primeira resposta deste chat (lista de caminhos). Substitui o
[balanço de 27/12](status-desenvolvimento-2026-12-27.md), inclusive as tabelas de passos em aparelho. Este arquivo não
muda o registro, o `tasks.md` nem o [roteiro em aparelho](roteiro-aparelho-2026-12-22.md).

## 1. O que foi feito

São **75 PRs, todos mesclados**: 53 de trabalho para a `staging` e 22 releases para a `main`. Nenhum ficou aberto nem
foi fechado sem merge.

**Como ler a coluna de verificação**

- **Jest** são os testes unitários e de componente; em todos os totais há mais 3 pulados. **Rules** são as regras do
  banco no emulador. **Web** são os fluxos completos (`npm run test:e2e:web`). **Alvos** é o
  `npm run check:touch-targets`. **Android** é a bateria no emulador, com o número da execução.
- No último commit de cada PR do #217 ao #246, todas as verificações do GitHub passaram (conferido hoje). Do #172 ao
  #215, a conferência é a de 27/12.
- "Nos dois motores" quer dizer Chromium e WebKit, o motor do Safari, este na versão do Playwright para Linux.

**IDs do ledger:** os criados neste chat vão de D-048 a **D-101**, de E-137 a **E-277** e de Q-056 a **Q-070**. **Nenhum
M- foi criado**; o último é o M-007. O registro não muda desde o #214: do #216 em diante **nenhum ID foi criado**, para
não colidir com o chat que vai consolidar os testes. O que falta registrar está na seção 1.9.

### 1.1 Não perder medições e gravar os dados certos

| PR | Título | Situação e merge | O que mudou para o usuário | Como foi verificado | IDs do ledger |
|---|---|---|---|---|---|
| [#172](https://github.com/RamonMenz/bp-tracker/pull/172) | fix(readings): preservar medição offline ao fechar o app no Android | Mesclado `136e1e7` | Medição salva sem internet não some mais se o app for fechado | Jest 1.550; rules 122, com 4 de 6 casos novos falhando sem a correção; Web 6/6; alvos: sem registro neste PR | D-048 e E-138, escritos no #177 |
| [#183](https://github.com/RamonMenz/bp-tracker/pull/183) | fix: não trocar valores ao editar, corrigir e excluir sem rede e virada do dia | Mesclado `3b9ba48` | Editar uma medição não grava mais nela os valores de outra; dá para corrigir a hora no Android | Jest 1.632; rules 123; Web 9/9; Android 14 7/7 (51805442607) | D-051; E-151 a E-156; Q-064 a Q-066. Atualiza Q-061 |
| [#185](https://github.com/RamonMenz/bp-tracker/pull/185) | fix: salvar no primeiro clique na web, voltar da edição e hora do envio | Mesclado `317bcdb` | Na Web, o primeiro clique em Salvar não se perde mais; a edição e o CSV mostram quando a medição foi enviada | Jest 1.638; Web 10/10; alvos; Android 14 9/9 (51825163417) | D-052; E-157 a E-161. Atualiza Q-057, Q-061, Q-064 |
| [#192](https://github.com/RamonMenz/bp-tracker/pull/192) | fix: congelamento na abertura, segunda medição e toque no lembrete | Mesclado `89623f6` | A segunda medição não se junta mais a uma de horas antes; o app não congela mais em cerca de 1% das aberturas (visto no emulador) | Jest 1.661; Web 16/16; alvos; Android 14 12/12 (51852624011) e 601 reaberturas sem travar (51852626144, 51852628081) | D-055; E-183 a E-190 |
| [#194](https://github.com/RamonMenz/bp-tracker/pull/194) | fix(export): avisar quando faltam medições sem resposta do servidor | Mesclado `aa2f0d7` | CSV e Histórico avisam quando falta alguma medição | Jest 1.678; Web 17/17; alvos; Android 14 12/12 (51877380044) | D-056; E-191 a E-195 |
| [#199](https://github.com/RamonMenz/bp-tracker/pull/199) | fix(readings): não perder correções e abrir em segundos com sinal fraco | Mesclado `0e9c239` | A correção mais nova prevalece, e o app abre em cerca de 5 s com sinal fraco, e não em até 60 s | Jest 1.740; rules 125; Web 20/20; alvos; Android 14 13/13 (51950189109); 1.100 roteiros ao acaso sem perda | D-059 a D-061; E-202 a E-210 |
| [#225](https://github.com/RamonMenz/bp-tracker/pull/225) | fix(readings): não perder a medição com o relógio errado e avisar quando ela já foi excluída | Mesclado `d26313b` | Com o relógio do aparelho adiantado, a medição é salva com a hora certa e um aviso, em vez de se perder | Jest 1.897; rules 136; Web 40/40; alvos; Android 14 28/28 (52356243090) | Nenhum |
| [#230](https://github.com/RamonMenz/bp-tracker/pull/230) | fix: avisar da conta excluída em outro aparelho, fechar diálogos ao voltar e recusar molduras | Mesclado `6b31ae3` | Conta excluída em outro aparelho é avisada; o gesto de voltar fecha só o diálogo; outro site não consegue abrir o app dentro do dele | Jest 1.908; rules 136; Web 47/47; alvos; Android 14 29/29 (52386727110) | Nenhum |
| [#232](https://github.com/RamonMenz/bp-tracker/pull/232) | fix(readings): não desfazer a correção feita em outro aparelho | Mesclado `a063560` | Corrigir a mesma medição em dois aparelhos não desfaz mais a correção do outro | Jest 1.922; rules 137; Web 49/49; alvos; Android 14 29/29 (52408281246) | Nenhum |
| [#234](https://github.com/RamonMenz/bp-tracker/pull/234) | fix(readings): não desfazer correções de outro aparelho ao reabrir o app | Mesclado `67a3071` | Reabrir o app não desfaz a correção feita em outro aparelho | Jest 1.923; rules 139; Web 49/49; alvos; Android 14 29/29 (52429995314) | Nenhum |
| [#243](https://github.com/RamonMenz/bp-tracker/pull/243) | fix(readings): colar uma medição no site sem cortar os números | Mesclado `aea7c6a` | Colar "120/80" no site preenche os campos certos, sem cortar números | Jest 1.970; rules 139; Web 56/56 nos dois motores; alvos. Android não executado | Nenhum |

### 1.2 Lembretes e as três medições ao dia

| PR | Título | Situação e merge | O que mudou para o usuário | Como foi verificado | IDs do ledger |
|---|---|---|---|---|---|
| [#175](https://github.com/RamonMenz/bp-tracker/pull/175) | feat(readings): mostrar quantas medições foram feitas no dia e na semana | Mesclado `688061a` | Registrar mostra "2 de 3 medições" hoje e a contagem de 7 dias | Jest 1.548; Web 6/6 | E-141, escrito no #177 |
| [#181](https://github.com/RamonMenz/bp-tracker/pull/181) | fix: corrigir interruptores e hora da medição e melhorar os lembretes no Android | Mesclado `0a2220e` | Os interruptores respondem ao toque, a medição grava a hora certa, e quem acabou de medir não é avisado | Jest 1.619; Web 7/7; Android 14 6/6 (51790885546) | D-049, D-050; E-146 a E-150; Q-061 a Q-063. Atualiza Q-057, Q-059 |
| [#190](https://github.com/RamonMenz/bp-tracker/pull/190) | fix(reminders): ligar os lembretes no primeiro toque e mudá-los sem internet | Mesclado `9f310d8` | Os lembretes ligam no primeiro toque e podem ser mudados sem internet | Jest 1.653; Web 14/14; alvos; Android 14 10/10 (51841218097) | D-054; E-179 a E-182 |
| [#198](https://github.com/RamonMenz/bp-tracker/pull/198) | fix(reminders): mostrar em Ajustes só os avisos que vão tocar | Mesclado `313dfb0` | Ajustes não mostra mais horários trocados nem aceita dois iguais | Jest 1.721; Web 17/17; alvos; Android 14 12/12 (51890047770) | D-058; E-198 a E-201 |
| [#212](https://github.com/RamonMenz/bp-tracker/pull/212) | feat(reminders): adiar o lembrete em 30 minutos pelo próprio aviso | Mesclado `c502533` | O aviso ganha o botão "Lembrar em 30 min", que funciona com o app fechado | Android 14, 17 e 10: 26/26 cada (52174272642, 52178703392, 52178717089); Jest sem número no PR | D-099, D-100; E-274 |
| [#218](https://github.com/RamonMenz/bp-tracker/pull/218) | feat(reminders): manter só o lembrete mais novo na barra | Mesclado `6eb2623` | Um lembrete novo tira o anterior da barra, e o botão de adiar não fica mais escondido | Jest 1.881; Android 14, 10 e 17: 27/27 cada (52221511525, 52221527312, 52221542103); o teste novo falhava antes | Nenhum |

### 1.3 Telas, acessibilidade e nome

| PR | Título | Situação e merge | O que mudou para o usuário | Como foi verificado | IDs do ledger |
|---|---|---|---|---|---|
| [#187](https://github.com/RamonMenz/bp-tracker/pull/187) | fix: letras grandes, histórico longo e aviso ao sair da web | Mesclado `38cb69d` | Com letra grande nada fica cortado, e sair da Web com medição não enviada avisa antes | Jest 1.645; Web 13/13; alvos; Android 14 9/9 (51833588777) | D-053; E-162 a E-170; Q-067 |
| [#189](https://github.com/RamonMenz/bp-tracker/pull/189) | fix: leitor de tela, exclusão que diz qual medição e abertura mais rápida na web | Mesclado `8593c9d` | O leitor de tela informa o que está marcado, e a exclusão diz qual medição será apagada | Jest 1.647; Web 14/14; alvos; Android 14 9/9 (51839797747) | E-171 a E-178 |
| [#200](https://github.com/RamonMenz/bp-tracker/pull/200) | fix(ui): corrigir teclado, letra grande e rolagem no android e acelerar o histórico longo | Mesclado `4c215a6` | O teclado do Android não cobre mais o campo em uso, e a página rola com o dedo sobre a Sistólica | Jest 1.751; rules 125; Web 20/20; alvos; Android 14 17/17 (51972668323) | D-062 a D-064; E-211 a E-220; Q-068, Q-069 |
| [#202](https://github.com/RamonMenz/bp-tracker/pull/202) | fix(ui): corrigir a digitação com o celular deitado, os interruptores no tema escuro e os diálogos | Mesclado `7f67223` | Com o celular deitado, o formulário continua à vista ao digitar | Jest 1.760; rules 125; Web 20/20; alvos; Android 14 19/19 (51986864609); Android 10 17/19, com 2 falhas do roteiro de teste, corrigidas no #204 (51986882772) | D-065, D-066; E-221 a E-229; Q-070. Atualiza Q-031 |
| [#204](https://github.com/RamonMenz/bp-tracker/pull/204) | feat(ui): chamar o app de Aferi, impedir que o PDF trave no Android e deixar a Web mais leve | Mesclado `f591d9d` | O app se chama Aferi em todas as telas, e o PDF não trava mais | Jest 1.766; Web 21/21; alvos; Android 10 e 14 19/19 cada (52014404302, 52014386882), antes do último ajuste da Web | D-067 a D-071; E-230 a E-239 |
| [#209](https://github.com/RamonMenz/bp-tracker/pull/209) | fix(ui): não acusar erro no número que ainda está sendo digitado | Mesclado `863594d` | Digitar "120" não deixa mais o campo vermelho em "1" e "12" | Web 25/25; alvos; Android 14 22/22 (52121591374); Jest sem número no PR | D-079, D-080; E-253, E-254 |
| [#211](https://github.com/RamonMenz/bp-tracker/pull/211) | fix: gráfico em branco na Web, tema nas janelas do Android e médias no Histórico e no PDF | Mesclado `8ade27e` | O gráfico sempre aparece e mostra os dias sem medição; há média do período e, no PDF, por parte do dia | rules 136; Web 26/26; alvos; Android 17, 14 e 10: 25/25 cada (52172263317, 52172273818, 52172283785); Jest sem número no PR | D-093 a D-098; E-268 a E-273 |
| [#214](https://github.com/RamonMenz/bp-tracker/pull/214) | fix(readings): mostrar a observação inteira ao escrever e no Histórico | Mesclado `6617898` | A observação aparece inteira no Histórico, e o campo ocupa a largura toda | Jest 1.881; Web 27/27; alvos; Android 17 e 14: 26/26 cada (52185503617, 52185506301) | D-101; E-275 a E-277 |
| [#220](https://github.com/RamonMenz/bp-tracker/pull/220) | fix(ui): manter o foco do teclado na voz e na fotografia e não perder dígitos ao rolar a página | Mesclado `f5a6b00` | Voz e foto funcionam só com o teclado no site, e rolar a página não faz mais perder dígitos | Jest 1.889; rules 136; Web 32/32; alvos | Nenhum |
| [#223](https://github.com/RamonMenz/bp-tracker/pull/223) | fix(ui): corrigir a leitura por leitor de tela e a instrução da câmera na web | Mesclado `2f82f79` | O leitor de tela lê "118 por 76", e a instrução da câmera não cobre mais a guia | Jest 1.890; rules 136; Web 36/36; alvos; percurso à parte no Firefox e no WebKitGTK | Nenhum |
| [#228](https://github.com/RamonMenz/bp-tracker/pull/228) | feat(ui): mostrar um aviso com saída em vez de tela em branco | Mesclado `47595ae` | Uma falha mostra um aviso com saída, em vez de tela em branco | Jest 1.901; rules 136; Web 44/44; alvos; Android 14 28/28 (52377246591) | Nenhum |
| [#231](https://github.com/RamonMenz/bp-tracker/pull/231) | fix(readings): dizer como escrever a pressão digitada como "12 por 8" | Mesclado `9cc77e9` | Quem digita "12 por 8" lê "Use 3 dígitos, como 120." | Jest 1.917; rules 136; Web 47/47; alvos; no Android 14, só o teste desta mensagem | Nenhum |
| [#241](https://github.com/RamonMenz/bp-tracker/pull/241) | fix(ui): abrir o site já no tema escolhido em ajustes | Mesclado `5a72b57` | O site abre já no tema escolhido, sem piscar | Jest 1.948; rules 139; Web 55/55 nos dois motores, no Safari só na segunda rodada (53/55 na primeira); alvos. Android não repetido | Nenhum |
| [#244](https://github.com/RamonMenz/bp-tracker/pull/244) | fix(ui): mostrar inteiras as datas do gráfico com o espaçamento aumentado | Mesclado `33852bc` | As datas do gráfico aparecem inteiras com o espaçamento entre letras aumentado | Jest 1.970; rules 139; Web 57/57 nos dois motores, no Safari só na segunda rodada (56/57 na primeira); alvos; Android 14 29/29 (52572605111) | Nenhum |
| [#245](https://github.com/RamonMenz/bp-tracker/pull/245) | fix(ui): não perder nem desviar toques na voz e no histórico | Mesclado `17f5c87` | "Terminar fala" responde na hora, e a lista do Histórico não pula mais depois de salvar | Jest 1.970; rules 139; Web 59/59 nos dois motores; alvos; Android 14 29/29 (52582370416); 12 roteiros ao acaso | Nenhum |

### 1.4 Desempenho, relatórios, privacidade e uso no navegador

| PR | Título | Situação e merge | O que mudou para o usuário | Como foi verificado | IDs do ledger |
|---|---|---|---|---|---|
| [#205](https://github.com/RamonMenz/bp-tracker/pull/205) | fix(readings): exportar mesmo com o servidor mudo e deixar a abertura da Web mais leve | Mesclado `aaf6bb6` | CSV e PDF não giram mais sem fim: em cerca de 10 s usam o que está no aparelho e avisam | Jest 1.773; rules 125; Web 23/23; alvos; Android 14 20/20 (52021404267) | D-072 a D-074; E-240 a E-244 |
| [#207](https://github.com/RamonMenz/bp-tracker/pull/207) | feat: abrir a web sem internet e concluir relatórios longos | Mesclado `69ec5d0` | A Web abre sem internet, e relatórios de anos ficam prontos | Jest 1.777; rules 125; Web 25/25; Android 14 e 10: 21/21 cada (52058728354, 52058745027) | D-075 a D-077; E-245 a E-249 |
| [#208](https://github.com/RamonMenz/bp-tracker/pull/208) | perf(readings): abrir e salvar sem congelar com histórico longo | Mesclado `8e7b07f` | Com um ano de medições, a maior travada ao abrir caiu de 4,8 s para 0,8 s no emulador | rules 125; Web 25/25; Android 14 e 10: 21/21 cada (52066577074, 52113993251); 300 roteiros ao acaso; Jest sem número no PR | D-078; E-250 a E-252 |
| [#210](https://github.com/RamonMenz/bp-tracker/pull/210) | feat: histórico sob demanda, PDF mais rápido e lembretes mais confiáveis | Mesclado `f2d27de` | O Histórico chega conforme se desce a tela e fica guardado no Android; horários de lembrete valem na hora; Registrar avisa se os lembretes estão bloqueados | Jest 1.852; rules 136, com um limite do teste ao acaso afrouxado por defeito do emulador (E-267); Web 26/26; alvos; Android 14, 10, 17 e 16: 25/25 cada (52157524494, 52160863664, 52160875293, 52163348892) | D-081 a D-092; E-255 a E-267 |
| [#219](https://github.com/RamonMenz/bp-tracker/pull/219) | feat(auth): apagar a cópia do navegador ao sair e corrigir a página de privacidade | Mesclado `8cef85c` | Sair da conta no site apaga a cópia das medições do navegador; a página de privacidade foi conferida com o código | Jest 1.889; rules 136; Web 29/29 | Nenhum |
| [#222](https://github.com/RamonMenz/bp-tracker/pull/222) | feat(export): marcar o pdf da web para leitor de tela | Mesclado `b14c121` | O PDF do site passa a ter estrutura para leitor de tela | Jest 1.891; rules 136; Web 33/33; alvos | Nenhum |
| [#226](https://github.com/RamonMenz/bp-tracker/pull/226) | fix: avisar o que fazer quando falta espaço ou o navegador bloqueia o login | Mesclado `0b29504` | Falta de espaço e login bloqueado pelo navegador ganham mensagem que diz o que fazer | Jest 1.900; rules 136; Web 41/41; alvos. Android não executado | Nenhum |
| [#235](https://github.com/RamonMenz/bp-tracker/pull/235) | fix(web): receber as respostas do servidor na hora no safari 26.4 e no iphone | Mesclado `dbf9cdb` | O site não trava mais na entrada em versões do Safari que seguram a resposta do servidor | Jest 1.923; rules 139; Web 50/50; alvos; percurso à mão no WebKitGTK 2.52 | Nenhum |
| [#237](https://github.com/RamonMenz/bp-tracker/pull/237) | fix(export): manter o csv disponível no iphone e testar a web no motor do safari | Mesclado `41d89d7` | O CSV exportado pelo iPhone não some antes de ser salvo; os testes da Web passam a rodar também no motor do Safari | Jest 1.924; rules 139; Web 50/50 nos dois motores; alvos | Nenhum |
| [#238](https://github.com/RamonMenz/bp-tracker/pull/238) | feat(web): manter o salvar acima do teclado e abrir o relatório inteiro no iphone | Mesclado `99b60ca` | "Salvar medição" fica acima do teclado no site, e o relatório abre inteiro no iPhone | Jest 1.932; rules 139; Web 51/51 nos dois motores; alvos; Android 14 29/29 (52538294962) | Nenhum |
| [#240](https://github.com/RamonMenz/bp-tracker/pull/240) | feat(export): compartilhar o relatório direto do site e aplicar o tema de ajustes à página | Mesclado `fd86616` | O relatório pode ser compartilhado direto do site, e a página inteira segue o tema de Ajustes | Jest 1.942; rules 139; Web 53/53 nos dois motores; alvos; Android 14 29/29 (52551971165) | Nenhum |

### 1.5 Voz

| PR | Título | Situação e merge | O que mudou para o usuário | Como foi verificado | IDs do ledger |
|---|---|---|---|---|---|
| [#196](https://github.com/RamonMenz/bp-tracker/pull/196) | fix(voz): entender formas usuais de dizer a medição | Mesclado `9b36c38` | A voz entende "12 por 8 com 70 batimentos" e "máxima 120, mínima 80" | Jest 1.704; Web 17/17; alvos; 369.869 frases comparadas com a versão anterior. Android não executado: a bateria não usa voz | D-057; E-196, E-197 |

### 1.6 Testes automáticos, dependências e documentos

| PR | Título | Situação e merge | O que mudou para o usuário | Como foi verificado | IDs do ledger |
|---|---|---|---|---|---|
| [#173](https://github.com/RamonMenz/bp-tracker/pull/173) | chore(ci): conferir fluxos e alvos de toque da Web em cada PR | Mesclado `ce4a694` | Web e alvos de toque passam a rodar em todo PR | As duas verificações novas, verdes no próprio PR | E-139, escrito no #177 |
| [#174](https://github.com/RamonMenz/bp-tracker/pull/174) | test: cobrir login nativo, consentimento, exclusão e lembretes | Mesclado `147a232` | Fluxos importantes ganham teste | Jest 1.558; 6 defeitos plantados, 6 acusados | E-140, escrito no #177 |
| [#176](https://github.com/RamonMenz/bp-tracker/pull/176) | test: conferir offline e botão Voltar num emulador Android no CI | Mesclado `1610b45` | O app Android passa a ser testado num emulador | Android 14, duas execuções aprovadas (51570689174, 51573738859) | E-143, escrito no #177 |
| [#177](https://github.com/RamonMenz/bp-tracker/pull/177) | docs: registrar APK novo e tarefas da madrugada de 24/12 | Mesclado `3f04c8c` | Só o registro | Verificações do PR verdes | D-048; E-137 a E-143; Q-056 a Q-060. Atualiza Q-053, Q-055 |
| [#178](https://github.com/RamonMenz/bp-tracker/pull/178) | docs: registrar o travamento na abertura visto no emulador | Mesclado `5533c8e` | Só o registro | Verificações do PR verdes | E-144, E-145. Atualiza Q-057 |
| [#180](https://github.com/RamonMenz/bp-tracker/pull/180) | ci: rodar o check do app em paralelo e tirar o emulador android dos prs | Mesclado `1d994ae` | A verificação obrigatória caiu de 345 s para 162 s, e o emulador saiu dos PRs | 12 verificações verdes; mesmos comandos de antes | E-146, escrito no #181 |
| [#216](https://github.com/RamonMenz/bp-tracker/pull/216) | docs: registrar o status do desenvolvimento em 27/12/2026 | Mesclado `028681c` | Só o balanço de 27/12 | Verificações do PR verdes | Nenhum |
| [#217](https://github.com/RamonMenz/bp-tracker/pull/217) | test(voz): testar o módulo android e atualizar os documentos | Mesclado `878ca5e` | Nada muda no app: o módulo de voz do Android ganha teste próprio, e `CLAUDE.md`, `PLAN.md` e `RELEASE_CHECKLIST.md` ficam atualizados | Módulo de voz 17/17, com 21 de 21 defeitos plantados barrados; Jest 1.881 | Nenhum |
| [#233](https://github.com/RamonMenz/bp-tracker/pull/233) | chore(deps): aplicar as correções do expo sdk 57 | Mesclado `c563d7f` | Sem mudança visível: Expo atualizado dentro do SDK 57 | Jest 1.922; rules 137; Web 49/49; alvos; Android 14 29/29 (52409928977) | Nenhum |

### 1.7 Releases (`staging` → `main`)

Releases não criam IDs. A última coluna é a bateria do emulador que roda na `main` depois do merge.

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
| [#215](https://github.com/RamonMenz/bp-tracker/pull/215) | release: observação inteira e nova publicação da Web | Mesclado `7a6deaf` | #214 | Verde (52198901133) |
| [#221](https://github.com/RamonMenz/bp-tracker/pull/221) | release: digitação que não se perde, limpeza do navegador ao sair e lembrete único no Android | Mesclado `f20beae` | #216 a #220 | Verde (52310078825) |
| [#224](https://github.com/RamonMenz/bp-tracker/pull/224) | release: site e relatório em pdf para leitor de tela, e câmera sem texto sobre a guia | Mesclado `7eba806` | #222, #223 | Verde (52350735503) |
| [#227](https://github.com/RamonMenz/bp-tracker/pull/227) | release: relógio adiantado, falta de espaço e login bloqueado com avisos claros | Mesclado `d9dda9c` | #225, #226 | Verde (52374703274) |
| [#229](https://github.com/RamonMenz/bp-tracker/pull/229) | release: aviso com saída no lugar da tela em branco | Mesclado `df45587` | #228 | Verde (52384452606) |
| [#236](https://github.com/RamonMenz/bp-tracker/pull/236) | release: correção para o safari e o iphone, correções em dois aparelhos e expo 57 | Mesclado `a3b031b` | #230 a #235 | Verde (52533453462) |
| [#239](https://github.com/RamonMenz/bp-tracker/pull/239) | release: csv, teclado e relatório no site pelo celular | Mesclado `c6fda8b` | #237, #238 | Verde (52557249238) |
| [#242](https://github.com/RamonMenz/bp-tracker/pull/242) | release: compartilhar o relatório e tema da página no site | Mesclado `3575471` | #240, #241 | Verde (52566351872) |
| [#246](https://github.com/RamonMenz/bp-tracker/pull/246) | release: colar medição, datas do gráfico e toques que se perdiam | Mesclado `c71aaf7` | #243 a #245 | Em andamento (52660199493) |

### 1.8 Estado atual

- **`main`: `c71aaf77c0dd8349992bf2104d8873a9f62cf364`** (release #246).
- Vercel, CI e bateria do Android nesse commit: Vercel publicada e CI aprovado; a bateria do Android (52660199493) ainda rodava ao fechar este arquivo.
- Testes hoje: Jest com 1.970 aprovados e 3 pulados (no início, 1.534 e 3); rules, 139; Web, 59 em cada motor; Android,
  29.
- `npm audit` hoje: 0 críticas, 22 altas e 29 moderadas. No início, 0, 30 e 28. Pela última análise, em 29/12, vêm de
  ferramentas de desenvolvimento.
- **Último APK:** build EAS `2e8e2b74-50a1-4e3c-9fc4-bfc8190f76c3`, do commit `4aa4ed4` (#213).

### 1.9 O que falta entrar no registro

Decisões e achados do #217 ao #245, sem ID. O texto de cada um está em "Para o ledger", na descrição do PR.

| PR | A registrar |
|---|---|
| #217 | Teste T4 da Q-031 atendido; passo C2 corrigido |
| #218 | Decisão do autor: o lembrete novo substitui o anterior na barra |
| #219 | Q-067 respondida pelo autor: apagar a cópia do navegador ao sair; mesma limpeza ao excluir a conta; defeito do SDK do Firestore |
| #220 | Foco do teclado na voz e na foto; dígitos perdidos ao rolar a página |
| #222 | PDF da Web marcado por código próprio; pendente validar com leitor de tela |
| #223 | Leitura "118 por 76"; primeira verificação no Firefox e no WebKitGTK |
| #225 | Decisão do assistente, **a confirmar**: relógio adiantado corrige a hora e avisa |
| #226, #228 | Evidências: disco cheio, dados do site bloqueados, tela em branco |
| #230 | Conta excluída em outro aparelho, gesto de voltar e moldura; não apagar a cópia se o app estava fechado na exclusão |
| #231 | Mensagem para "12 por 8"; o app não converte sozinho |
| #232, #234 | Gravar só o que foi alterado; a cópia do aparelho guarda o mesmo |
| #233 | Atualizar o Expo só dentro do SDK 57 |
| #235 | A Web fala com o Firestore por XMLHttpRequest; rever quando o firebase-js-sdk#9789 for resolvido |
| #237 | A bateria da Web roda também no WebKit a cada PR; CSV no iPhone |
| #238 | Espaço do teclado na Web; prévia do PDF em outra aba no iPhone (complementa a D-009) |
| #240, #241 | Compartilhar o relatório pelo site; tema de Ajustes desde a primeira pintura |
| #243, #244, #245 | Colar medição; datas do gráfico; toque perdido na voz e pulo da lista |

## 2. O que ainda está previsto

São os 31 caminhos apresentados em 23/12. "Sessões" são estimativas minhas; uma sessão equivale a cerca de um PR
revisável. Para o que já está feito no código, a coluna "Falta" diz só o que resta.

| # | Caminho | Situação | Por que a prioridade mudou | Falta | Dificuldade | Sessões | Aparelho, conta ou custo |
|---|---|---|---|---|---|---|---|
| 1 | Offline durável no Android | **Feito** (#172, #183, #199, #210, #234) | Primeiro da fila: perdia dado de saúde | Conferir no celular | Baixa | 0, se passar | Aparelho |
| 2 | Adesão às 3 medições | **Feito** (#175) | Como planejado | — | — | — | — |
| 3 | Lembrete que sabe da medição e "lembrar depois" | **Feito** (#181, #212, #218) | Subiu: lembrar é o objetivo do app | Conferir no celular | Baixa | 0, se passar | Aparelho |
| 4 | Pontualidade do lembrete | **Feito no código** (#181, #210) | Subiu com o 3 | Conferir no celular. A regra da loja (Q-054) só importa se publicar lá | Baixa | 0 a 1 | Aparelho |
| 5 | Push com FCM | **Adiado** | Os lembretes locais melhoraram, e ele exige cartão | Tudo, a começar pelo Node 20 das Functions (Q-060) | Alta | 2 a 4 | **Blaze**; aparelho |
| 6 | Nome único | **Feito no app** (#204) | Você escolheu "Aferi" em 26/12 | Nome na tela de login do Google | Baixa | 0 | Google Cloud, sem custo |
| 7 | iOS, widget, Bluetooth, cuidador | **Adiado** | Sem mudança | Tudo | Alta | 4 ou mais cada | Aparelho; iOS exige conta Apple paga |
| 8 | Testes do módulo de voz | **Feito** (#196, #202, #217) | Virou pendência pequena, que não dependia de você | — | — | — | — |
| 9 | Escolher entre hipóteses da voz | **Não iniciado** | Só compensa depois de medir "doze por oito" no Samsung (N9) | Decidir com o resultado do N9 | Média | 1 a 2 | Aparelho |
| 10 | Fotografia: fotos novas | **Não iniciado** | Espera as fotos | 36 fotos (Q-028) e a rodada | Média | 1, mais a coleta | Aparelho de pressão e celular |
| 11 | Fotografia: rodada com luz | **Não iniciado** | Espera o aparelho | Ensaio ao vivo | Média | 1, mais o ensaio | Aparelho |
| 12 | Fotografia no Android | **Adiado** | Só depois de 10 e 11 | Tudo | Alta | 4 a 6 | Aparelho |
| 13 | Acessibilidade Web restante | **Feito no código** (#181, #187, #189, #207, #209, #220, #222, #223, #244) | Avançou porque dava para provar sem celular | Ouvir com um leitor de tela real | Baixa | 0 a 1 | Computador com NVDA |
| 14 | TalkBack | **Não iniciado** | Espera o aparelho | Percorrer as telas e corrigir o que aparecer | Baixa | 1 | Aparelho |
| 15 | e2e da Web no CI | **Feito** (#173, #237) | De 6 para 59 fluxos, em dois motores | — | — | — | — |
| 16 | Emulador Android no CI | **Feito** (#176) | Virou a principal ferramenta. Saiu dos PRs no #180, por demorar | — | — | — | — |
| 17 | Cobertura dirigida | **Feito** (#174) | Como planejado | — | — | — | — |
| 18 | Política e consentimento | **Em andamento** (#219 conferiu o texto com o código) | Era o segundo recomendado; parou sem os seus dados (Q-058) | Preencher, publicar e ligar o endereço no app | Baixa | 1 | Seus dados de contato; revisão jurídica recomendada |
| 19 | App Check obrigatório | **Não iniciado** | Risco de bloquear o seu acesso sem testar o APK | Registrar os apps, medir e só então exigir | Média | 1 a 2 | Aparelho; Firebase, sem custo previsto |
| 20 | Exclusão de conta real | **Não iniciado** | Depende de você; a Web não precisa de celular | E1 a E5 do roteiro | Baixa | 0, se passar | Conta de teste; E4 pede APK |
| 21 | Backup do Android | **Feito no código** (#172) | Entrou junto com o 1 | Conferir num APK (N20) | Baixa | 0 | Aparelho e computador |
| 22 | Expo 57 em dia | **Feito** (#233) | Estava em "não vale agora"; subiu porque o emulador passou a cobrir a regressão | Conferir no próximo APK | Baixa | 0, se passar | Aparelho; cota EAS |
| 23 | Expo 58, Firebase 13, Node 24 | **Adiado** | Ficou mais difícil: há três módulos próprios novos que dependem do Android | Tudo | Alta | 3 a 5 | Aparelho; cota EAS |
| 24 | Peso da Web | **Feito** (#189, #204, #205) | Subiu: a abertura levava cerca de 7 s em internet lenta simulada | — | — | — | — |
| 25 | Crashlytics verificado | **Não iniciado** | Depende do aparelho e do console | Passo C4 | Média | 0 a 1 | Aparelho; Firebase Console |
| 26 | Play Store | **Adiado** | Sem benefício com um só usuário | Conta, ficha, formulários e teste fechado | Alta | 2 a 3 | Cerca de US$ 25; 12 testadores por 14 dias (pesquisa de 23/12) |
| 27 | Verificação de desenvolvedor | **Não iniciado** | A regra para APK fora da loja continua ambígua | Reler a regra e, se for o caso, registrar | Baixa | 1 | Conta Google de desenvolvedor, gratuita segundo a pesquisa de 23/12 |
| 28 | Documentos vivos | **Feito** (#217) para `CLAUDE.md`, `PLAN.md` e `RELEASE_CHECKLIST.md` | Virou pendência pequena | Registrar o que está em 1.9 (outro chat) | Baixa | 1 | — |
| 29 | Ambiente do estudo | **Não iniciado** | Espera o tema do TCC | Tudo | Média | 2 a 3 | Projeto Firebase grátis; aparelho no final |
| 30 | Texto base do TCC | **Não iniciado** | Espera o tema do TCC | Tudo | Média | 2 a 4 | — |
| 31 | CEP e TCLE | **Não iniciado** | Espera tema, orientação e calendário | Tudo | Média | 1 a 2 | Plataforma Brasil |

**Resumo:** 14 feitos (7 deles, os itens 1, 3, 4, 6, 13, 21 e 22, ainda pedem uma conferência sua), 1 em andamento,
11 não iniciados e 5 adiados. Nenhum foi descartado.

**Por que a ordem mudou.** A recomendação inicial era 1, 18, 15, 2 e 30. O 1, o 15 e o 2 saíram em 24/12. O 18 e o 30
pararam à espera de respostas. Com o celular indisponível e os seus pedidos de seguir para a próxima melhoria, o
trabalho foi para o que dava para provar em emulador e navegador, e quase tudo desde o #219 foi defeito achado ao usar
o app de ponta a ponta.

**Ideias novas, fora dos 31, que esperam um sim ou não:**

| Ideia | Dificuldade | Sessões | Observação |
|---|---|---|---|
| Guardar por pouco tempo o que está sendo digitado no site, para não perder se a página recarregar | Baixa | 1 | Grava no navegador números ainda não confirmados: exige citar na política |
| Botão que põe os horários no Google Agenda ([Opção A](plans/integracao_google_agenda.md)), já que o site não tem lembretes | Baixa | 1 | Sem custo |
| Marca de exclusão e hora da última alteração entre aparelhos (Q-068, Q-069) | Média | 1 a 2 | Muda as rules, que só você publica |

## 3. O que só você pode fazer

### 3.1 Bloqueante: trava uma tarefa prevista

Em ordem de urgência. **Nunca cole senha, token, chave ou arquivo de credencial no chat.**

| # | O que é | Passo a passo | O que me devolver | Destrava |
|---|---|---|---|---|
| A1 | **Dados da política de privacidade** (Q-058) | 1. Escolha o nome e o e-mail que podem ficar **públicos**; um e-mail só para isso é melhor. 2. Firebase Console → Firestore Database: veja a região. 3. Sentry → Settings: veja a região da organização (EUA ou UE) e o prazo de retenção. 4. Diga se a página pode ficar no próprio site, em `/privacidade.html` | Nome, e-mail, as duas regiões, o prazo e o sim ou não do endereço. CPF não é preciso no chat | 18, e parte do 29 e do 31 |
| A2 | **Tema do TCC, orientação e calendário** | 1. Escolha entre registro assistido, adesão às medições ou acessibilidade para idosos. 2. Confirme com a orientação se haverá coleta com pessoas, o que leva ao comitê de ética. 3. Anote os prazos | Tema, se há orientação, se haverá participantes e as datas | 30, 31 e 29; também decide se 9, 10 e 11 valem a pena |
| A3 | **Exclusão de conta em produção** | Pelo computador: 1. Entre no site com uma conta Google **de teste, que possa ser apagada**. 2. Faça E1, E2, E3 e E5 do roteiro. O E4 fica para o APK | Uma linha por passo, no formato do roteiro | 20 |
| A4 | **APK novo** (o porquê está em 3.3) | 1. GitHub → Actions → **EAS Build** → **Run workflow**. 2. Branch `main`, profile `standalone-teste`, `build_id` vazio, `preflight` marcado. 3. Espere terminar; os dois últimos levaram cerca de 25 minutos. 4. Abra no celular o link do fim do log e instale **por cima** do atual. Se preferir, diga "pode gerar o APK" e eu disparo | O ID do build. Se o Android recusar a instalação, a mensagem exata, **antes** de desinstalar | A5 |
| A5 | **Testes no celular** | Roteiro de 22/12 e tabelas da seção 3.4. Se houver pouco tempo: B1 a B4, N2, N9 e WN1 | Uma linha por passo: código, ok ou falhou, mensagem exibida, observação | 1, 3, 4, 14, 21, 22 e 25; o N9 decide o 9 |
| A6 | **36 fotos novas do visor** (Q-028) | Siga o protocolo de [fotografia-lab.md](fotografia-lab.md), §11 | As fotos, sem rosto nem dado pessoal, e os valores de cada uma | 10; depois dele, 11 e 12 |
| A7 | **App Check** | Só depois do APK testado: passo C2 da seção 3.4. **Não ligue a exigência** | O que aparece para cada app, sem chaves | 19 |
| A8 | **Cartão no plano Blaze** | Só se quiser push. Decida se aceita cadastrar cartão e se o teto de R$ 300 vale. Não mude o plano antes de falarmos | Sim ou não, e o teto | 5 |
| A9 | **Play Console** | Só se quiser publicar na loja: a conta custa cerca de US$ 25 e pede 12 testadores | Sim ou não | 26, e a Q-054 |

### 3.2 Pode esperar

| # | O que é | Passo a passo | O que me devolver | Serve para |
|---|---|---|---|---|
| P1 | **Revisar e mesclar o PR deste arquivo** | Abra o PR e mescle na `staging`. Só muda documento | Nada | Dar a base ao chat que consolida os testes |
| P2 | **Entrar com o Google no site publicado** | Saia e entre de novo, uma vez | ok, ou a mensagem | Confirmar os cabeçalhos de segurança do #230: o login real nunca rodou nos testes. Se já entrou depois de 29/12, está conferido |
| P3 | **Sim ou não às ideias novas** (fim da seção 2) | Responda uma a uma | Sim ou não | Minha próxima melhoria |
| P4 | **Confirmar escolhas que fiz por você** | a) quem mediu até 2 h antes não é avisado (D-049), e "Avisar de novo" vem desligado (D-050); b) mudança de lembrete vale na hora e sem internet (D-054, D-084); c) a segunda medição se encerra após 10 min parada (D-055); d) partes do dia no PDF: 04:00, 12:00 e 18:00 (D-097); e) relógio adiantado corrige a hora e avisa (#225) | "Tudo certo" ou o que mudar | Encerrar a Q-062 e fechar as decisões no registro |
| P5 | **Linha do gráfico sobre dias sem medição** | No Histórico ela passa por cima; no PDF, interrompe | Igual ao PDF ou como está | Ajuste pequeno |
| P6 | **Nome no login do Google** | Passo C1 da seção 3.4 | O que apareceu na tela | 6 |
| P7 | **Conferir os seus próprios dados** | a) horários antigos errados (Q-061); b) medições editadas em sequência antes de 25/12 (Q-064); c) refazer CSVs de período personalizado antigos (Q-065) | Só "conferi"; **sem valores** | Encerrar três pendências |
| P8 | **Branches antigas** | Autorize apagar as 33 `diag/*` e a `feat/historico-no-aparelho` | Sim ou não | Limpeza |
| P9 | **Verificação de desenvolvedor** | Nada agora: eu releio a regra quando você quiser distribuir o APK a outras pessoas | — | 27 |

**Nada a publicar no Firebase.** `firestore.rules` não muda desde 21/12 (`c097bd5`), e os índices, desde julho. O
roteiro registra que as rules publicadas foram conferidas em 22/12; não abri o console. Também não há release pendente.

### 3.3 A `main` atual exige APK novo?

**Sim, a `main` mexeu em código nativo desde o `a73f78d` (23/12):**

- três módulos novos: lembretes, PDF e barras do sistema;
- `expo-print` removido; nome, cores do calendário, backup desligado e proteção contra congelamento em `app.config.ts`;
- serviço de lembretes alterado no #218 e bibliotecas do Expo atualizadas no #233.

O último APK (`2e8e2b74`, commit `4aa4ed4`) já tem os dois primeiros itens, mas **não tem o terceiro** nem as mudanças
em JavaScript do #214 em diante. O projeto não usa atualização remota: no Android, tudo isso só chega com outro APK.
**Gere um da `main` antes de testar**, para não repetir os passos depois.

### 3.4 Passos em aparelho ainda não verificados

Complementam o [roteiro](roteiro-aparelho-2026-12-22.md): **os passos dele continuam todos pendentes** e não são
repetidos aqui. Os códigos N1 a N20, WN1 a WN7 e C1 a C4 são os do balanço de 27/12, ajustados ao que mudou; os demais
são novos. Só conta de teste e dados sintéticos; apague cada medição criada.

**Duas correções ao ler o roteiro antigo:** no W1, o aviso do Histórico agora diz só **"Pendente"**, embaixo do selo. No
B10, o erro ao digitar `12` agora é "Use 3 dígitos, como 120."

**No celular, com o APK novo**

| # | Passo | Esperado |
|---|---|---|
| N1 | Logo depois de instalar por cima (B1), deixe tocar o primeiro lembrete de cada horário | Um aviso por horário. Dois seguidos só na primeira vez é possível, pela leitura do código; anote |
| N2 | Remova o app dos recentes, espere um lembrete e toque em **Lembrar em 30 min** | O aviso sai da barra, o app não abre, e "Hora de medir sua pressão" volta 30 minutos depois. Anote o atraso |
| N3 | Repita o N2 e, antes dos 30 minutos, abra o app e salve uma medição | O aviso adiado **não** chega |
| N4 | Ajustes → ligue **Avisar de novo** e deixe um lembrete passar sem medir | O primeiro vem **sem** o botão. Meia hora depois vem "Lembrete: medir sua pressão", **com** o botão, no lugar do primeiro |
| N5 | Deixe passar três lembretes sem dispensar nenhum | Só o **mais novo** fica na barra, com "Lembrar em 30 min" acessível |
| N6 | Com um lembrete para daqui a 15 minutos, reinicie o celular, desbloqueie e **não** abra o app | O lembrete chega no horário |
| N7 | Com o app fora dos recentes, mude o fuso à mão e marque o relógio de um horário de lembrete no fuso novo. Depois volte ao automático | O lembrete toca no horário **local** novo, sem abrir o app |
| N8 | Entre com uma conta de teste que nunca escolheu horários, pule a apresentação e salve uma medição | "Quer um aviso na hora de medir?…". **Ligar lembretes** liga 08:00, 14:00 e 20:00, e o cartão some |
| N9 | Voz: diga **"doze por oito"** dez vezes, sem confirmar nenhuma | Campos com 120 e 80. Anote quantas de 10 acertam e a mensagem das que falham |
| N10 | Voz: "doze por oito com setenta batimentos" e depois "máxima cento e vinte, mínima oitenta" | A primeira preenche 120, 80 e pulso 70; a segunda, 120 e 80. Não confirme |
| N11 | Com o celular **deitado**, salve uma medição e faça a segunda | O formulário continua à vista ao digitar, e dá para salvar |
| N12 | Crie medições de 2 e de 4 meses atrás. Desça o Histórico até elas, feche o app, ligue o modo avião e reabra | As antigas chegam ao descer; sem internet, continuam lá |
| N13 | Saia e entre com **outra** conta de teste | Nenhuma medição da conta anterior aparece |
| N14 | Android no tema claro e Aferi no **escuro**: abra o calendário, o relógio e um diálogo | Tudo escuro e com o azul do app; a faixa dos botões também |
| N15 | Histórico com medições em só 3 dos últimos 7 dias | Pontos só nesses dias, diastólica tracejada e "Média do período" com o número de medições |
| N16 | Crie medições às 09:00, 15:00 e 21:00 de ontem e gere o PDF de 7 dias | Médias de Manhã, Tarde e Noite, cada uma com o número de registros |
| N17 | Em modo avião, com uma medição pendente, exporte o CSV | "O arquivo pode ficar incompleto"; **Exportar mesmo assim** gera o arquivo, com "pendente" na coluna `enviada_em` |
| N18 | TalkBack: percorra o Histórico, uma exclusão (sem confirmar) e os interruptores de Ajustes | Fala os títulos, a média, a medição que seria excluída e se cada interruptor está ligado |
| N19 | Escreva uma observação longa, salve e abra o Histórico | O campo ocupa a largura toda, e o texto aparece inteiro |
| N20 | Com depuração USB: `adb shell dumpsys package com.ramonmenz.bptracker` e procure `flags=[` | `ALLOW_BACKUP` **não** aparece |
| N21 | Com 3 medições no Histórico, ligue o modo avião, corrija a de cima e volte ao Histórico. Reative a rede olhando a lista | "Pendente" aparece embaixo do selo; quando some, as linhas de baixo **não** se mexem |
| N22 | Repita o N21 com a fonte do Android no máximo | Nada cortado. Anote se a lista se mexe: não foi medido |
| N23 | Digite `12` na sistólica e `8` na diastólica e feche o teclado | "Use 3 dígitos, como 120." e "Use 2 dígitos, como 80." |
| N24 | Desligue a hora automática, adiante o relógio em 1 hora e salve uma medição. Depois volte ao automático | "Medição salva como …, porque o relógio deste aparelho parece adiantado…", com a hora certa |
| N25 | Abra a edição de uma medição no celular. No computador, mesma conta, corrija a sistólica dela. No celular, escreva só a observação e salve | Ficam a sistólica corrigida **e** a observação |
| N26 | Celular em modo avião: abra a edição de uma medição. No computador, exclua essa medição. No celular, mude um valor, salve e reative a rede | "Esta medição já foi excluída, e a alteração não foi salva…", e ela não volta |
| N27 | Com o app aberto no celular, exclua a conta de teste **pelo site** (junto com A3) | O celular mostra "Conta excluída" e volta para a tela de entrar |

**Site publicado, no celular ou no computador**

| # | Passo | Esperado |
|---|---|---|
| WN1 | Chrome do celular: abra o site, espere mais de 10 segundos, **feche a aba**, ligue o modo avião, abra de novo e salve uma medição | Abre com as medições; a nova fica pendente e sobe uma única vez quando a rede volta |
| WN2 | O mesmo no **Safari** de um iPhone | O mesmo do WN1. Nunca visto num iPhone |
| WN3 | Recarregue a página e abra o Histórico | O gráfico aparece, não um espaço em branco |
| WN4 | Escreva uma observação longa, salve e abra o Histórico | Campo na largura toda e texto inteiro |
| WN5 | Sem internet, salve uma medição e toque em Ajustes → **Sair** | "Há medições não enviadas", com opção de continuar no app |
| WN6 | Salve uma medição com a observação `=1+1`, exporte o CSV e abra no Excel | A célula mostra o texto, e não o resultado 2 |
| WN7 | Com o NVDA no computador, percorra Registrar e Histórico | Lê os títulos, o que está marcado, o erro junto do campo e a pressão como "120 por 80" |
| WN8 | Copie `120/80` de outro app e cole na **Diastólica** | Sistólica com 120 e diastólica com 80; nada é salvo sozinho |
| WN9 | No celular, digite uma medição e, depois, a segunda | O botão de salvar aparece acima do teclado. Em telas do tamanho do iPhone SE pode não caber |
| WN10 | No celular, exporte o CSV e abra o arquivo | Arquivo salvo, com todas as medições. No iPhone é a dúvida maior |
| WN11 | No celular, prepare o relatório em PDF | No iPhone, **Abrir a pré-visualização em outra aba** mostra todas as páginas. **Compartilhar PDF** abre a folha do aparelho, se o navegador permitir |
| WN12 | Celular no tema claro e Aferi no **escuro**: feche e reabra o site | Abre direto no escuro, sem piscar; fundo e bordas da tela também escuros |
| WN13 | Chrome do Android: abra um diálogo, como o de excluir, e use o gesto de voltar | Fecha só o diálogo; nada é excluído |
| WN14 | No computador, com tudo enviado, saia da conta. Ferramentas do desenvolvedor → Application → IndexedDB | O banco do Firestore (`firestore/…`) não está mais lá. Ao entrar de novo com internet, o Histórico volta |
| WN15 | Chrome do computador, só com Tab e Enter: registre por voz até a revisão | O foco passa por **Começar a falar**, **Terminar fala** e o cartão de revisão, sem se perder |
| WN16 | Fotografia no celular: olhe a tela da câmera, de pé e deitado | A instrução não cobre a guia |
| WN17 | Abra o PDF salvo num leitor de PDF, com o NVDA ligado | Lê os títulos e a tabela na ordem. Nunca conferido com leitor de tela real |
| WN18 | iPhone com iOS 26.4 ou mais novo: entre, registre e abra o Histórico | Tudo responde em segundos, sem ficar carregando |

**Contas externas**

| # | Passo | Esperado |
|---|---|---|
| C1 | Google Cloud Console, no projeto do Firebase → tela de consentimento OAuth (Branding) → nome do app **Aferi** → salve. Depois saia e entre no app | A tela do Google mostra "Aferi". O Google pode pedir revisão ou mostrar o domínio; anote |
| C2 | Firebase Console → App Check: veja se os apps Web e Android estão registrados e as métricas do Cloud Firestore | Pelo E-061, nenhum está configurado. Anote e **não** ligue a exigência |
| C3 | Sentry: em janela anônima, entre no site. Nas ferramentas do desenvolvedor, em Network, bloqueie `*jspdf*` e prepare um PDF. Veja Issues no Sentry | O app mostra um erro em português; o Sentry recebe "[mensagem removida por privacidade]", sem medição nem e-mail |
| C4 | Crashlytics: com o app aberto e o celular no computador, `adb shell am crash com.ramonmenz.bptracker`. Reabra o app com internet e espere alguns minutos | A falha aparece no Crashlytics, sem medição nem e-mail |

Nenhum destes passos foi ensaiado num aparelho. O C3 e o C4 foram montados só pela leitura do código.

## 4. Próximos passos

1. **Sua (cerca de 10 minutos, sem celular):** mandar os dados da política (A1), dizer o tema do TCC (A2), se já
   souber, e responder sim ou não às ideias novas (P3).
2. **Minha (1 sessão cada):** com as respostas, publicar a política e ligar o endereço no app; depois, o que você
   aprovar das ideias novas.
3. **Sua:** gerar o APK da `main` (A4) e fazer os testes curtos (B1 a B4, N2, N9 e WN1). Recomendo segurar funções novas
   no Android até lá: são 22 releases sem nenhum teste em aparelho. A exclusão de conta pelo computador (A3) pode vir
   antes, sem esperar o celular.

## 5. Incertezas deste balanço

- **Aparelho:** não recebi resultado de nenhum passo do roteiro neste chat, e não sei qual APK está no seu celular.
- **Consoles:** não abri Firebase, Google Cloud, Sentry, EAS nem Vercel. Da Vercel, só vejo o status no GitHub.
- **iPhone e Safari:** o motor testado é o do Playwright e o do WebKitGTK, ambos em Linux. Teclado, câmera, downloads e
  gestos da Apple não foram vistos.
- **#197:** não encontrei execução do emulador para o commit desse release.
- **Falhas ocasionais nos testes do Safari:** a que envolvia a voz e a do toque na linha do Histórico foram explicadas e
  corrigidas no #245. As de recarregar a página coincidem, nos registros de hoje, com a queda do processo de rede do
  navegador de teste; podem voltar.
- **Voz no Android:** há lá uma troca de botão parecida com a corrigida na Web. Não vi a falha e não mexi.
- **Estimativas e custos:** os tamanhos são meus. O preço da Play Store e as regras de testadores são da pesquisa de
  23/12 e não foram reconferidos.
- **`tasks.md`:** as caixas continuam desmarcadas desde a disciplina e não refletem o que foi feito. Não o alterei.
