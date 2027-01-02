# Aferi e med-tracker: comparação, ecossistema e próximos passos — 02/01/2027

Partes B a E da análise. Os achados de cada app estão no próprio repositório: [Aferi](./analise-2027-01-02.md) e [med-tracker](https://github.com/RamonMenz/med-tracker/blob/staging/docs/analise-2027-01-02.md). "Sessões" são sessões do Claude Code; as estimativas são minhas e têm margem larga.

**Resumo.** Manter dois apps, dois repositórios e projetos Firebase separados. Levar as correções de um para o outro à mão, com uma lista de portes. Juntar medições e doses num relatório feito no aparelho, sem nuvem comum. Código compartilhado só depois do TCC, e só se a cópia começar a doer.

---

## Parte B — Comparação

### B.1 Quanto é igual de verdade

Medi linha a linha, sem comentários nem importações: o med-tracker tem 10.552 linhas de código, e **712 delas (7%)** são iguais às do arquivo mais parecido do Aferi, que tem 23.594. Parte dessas é coincidência de estrutura.

| Área | Parecença (parte do arquivo do med-tracker que é igual) | O que fazer |
|---|---|---|
| Cores e Tailwind | `colors.ts` 90%, `tailwind.config.js` 90% | Primeiro candidato a pacote, se um dia houver um |
| Barras do sistema (Kotlin) | `SystemBarsModule.kt` 87%, `window-theme.native.ts` 86% | Segundo candidato |
| Abertura do login | `limit-auth-opening.ts` 82% | Portar mudanças à mão |
| Componentes de tela | `ConfirmDialog` 71%, `Card` 67%, `Text` 57%, `Screen` 54%, `Button` 49%, `Field` e `Toggle` 43% | Já divergiram; portar correções |
| Web e Firebase | `app-sw.js` 69%, `vercel.json` 68%, `firebase.web.ts` 56% | Portar já: cada app tem correção que falta ao outro |
| CI | `ci.yml` 45% | Portar já |
| Serviço de notificações (Kotlin) | 48% | Mesma ideia, regras diferentes. Não unificar |
| Sessão, exclusão de conta, fila offline, plano de lembretes, exportação, e2e, logger | Pouco texto igual: mesma finalidade, implementação diferente | Compartilhar decisões e casos de teste, não código |

**Conclusão:** um pacote hoje economizaria poucas centenas de linhas. O que se perde com a cópia é outra coisa: **correção feita num app não chega ao outro**.

### B.2 Divergências sem motivo registrado

| Tema | Aferi | med-tracker | Sugestão |
|---|---|---|---|
| Adiar o lembrete | 30 min (D-099) | 15 min (DEC-14, "escopo pequeno") | Decidir. Podem ser diferentes, mas com motivo escrito |
| Importância do canal de avisos | Padrão | Alta | Manter: o remédio tem mais urgência que a medição. Falta registrar |
| Agenda depois de reiniciar ou atualizar | Deixa com a biblioteca; o módulo próprio só trata a troca de fuso | Módulo próprio refaz tudo | Testar no Aferi antes de mudar |
| Ambientes | Um projeto Firebase | Dois, com pacote `.teste` | Aferi adotar antes do estudo |
| APK | EAS, com cota mensal | GitHub Actions, sem cota | Manter até o TCC; depois, avaliar o modelo do med-tracker |
| Dados do Google no banco | Nome, e-mail e foto | Nenhum (DEC-22) | Aferi guardar menos, numa mudança de rules planejada |
| Tamanho do rótulo das abas | 12 px | 16 px (DEC-63) | Aferi adotar |
| Node no CI, versões do React Native e do Reanimated | Mais antigas | Em dia | Alinhar |

O formato do registro também difere (ledger num, SDD no outro). Essa diferença tem motivo, o TCC, e deve ficar.

### B.3 O que o Aferi deveria adotar

1. Confirmar a identidade **antes** de apagar os dados na exclusão de conta.
2. Rótulos das abas com 16 px, em barra que cresce com a letra.
3. Regra contra a cópia de celular para celular e conferência das permissões do APK.
4. Regras de arquitetura verificadas pelo ESLint.
5. CI com Node 22, ações atuais, limite de tempo em todo job e sem credencial guardada no checkout.
6. Service worker que guarda a versão anterior até a próxima troca.
7. Projeto Firebase e pacote de teste separados.
8. CSV que protege textos parecidos com data, e SDK do Firebase silenciado.

### B.4 O que o med-tracker deveria adotar

1. A correção do Safari 26.4 e a alternativa para armazenamento bloqueado ou cheio.
2. Tela de erro em português.
3. Cabeçalhos de segurança na Vercel.
4. Testes da Web no WebKit.
5. Os dois cortes de peso (Zod e `re2js`): 12% a menos na abertura, medido.
6. Título por tela, página inicial própria, ícone e manifesto.
7. Medição dos alvos de toque em todas as telas e as correções de foco e teclado, depois de testar cada uma.
8. Um `CLAUDE.md`.

---

## Parte C — Ecossistema

### C.1 São duas decisões, não uma

- **Produto e dados:** apps separados ou um só; um projeto Firebase ou vários.
- **Código:** copiar, monorepo ou biblioteca.

Elas se combinam. Dá para ter dois apps com dados separados num monorepo, por exemplo.

### C.2 Produto e dados

| Critério | 1a. Apps e projetos Firebase separados (hoje) | 1b. Apps separados, um projeto Firebase | 4. App único com módulos |
|---|---|---|---|
| Estrutura | Como está | Como está, com um dono para as rules | Um repositório, um app, módulos de pressão e de remédios |
| Login | A mesma conta Google entra nos dois, mas cada projeto dá um `uid` diferente | Um `uid` só | Um login |
| Dados | Isolados. Cota grátis para cada um | Coleções no mesmo banco. Só um banco por projeto tem cota grátis, e os dois a dividem | Um banco, uma cota |
| Rules | Cada app publica as suas | Um arquivo para os dois: publicar por um repositório apaga as do outro. Hoje são **incompatíveis**: `users/{uid}` tem campos obrigatórios diferentes em cada app | Reescrever as de um dos dois |
| CI e publicação | Como está | Testes de rules dos dois a cada mudança | Um CI, maior; um defeito em remédios segura a pressão |
| Custo de migração | 0 | 5 a 8 sessões, mais a migração dos seus dados | 15 ou mais |
| Riscos | Correções não se espalham sozinhas | O Firebase desaconselha apps independentes no mesmo projeto, por privacidade e configuração | Abandonar um app estável; pedir câmera e microfone a quem só quer remédio |
| Play Store | Duas fichas e duas declarações de saúde | Igual | Uma ficha, com todas as permissões e as duas finalidades |
| Exclusão de conta | Cada app apaga só o seu. Simples e verdadeiro | O marcador atual vale para a conta inteira: excluir num app **bloquearia o outro**, e apagar o login derruba os dois. Exige "apagar só este app" e "apagar tudo" | Exige "apagar um módulo" e "apagar tudo" |
| Consentimento (LGPD) | Um por app, com a sua finalidade | O campo `privacyConsent` é um só: teria de virar um por finalidade, com revogação separada | Um por módulo, pedido ao ligar cada um |
| Efeito no TCC | Nenhum | Mexe no login, nos dados e na exclusão do Aferi | O Aferi deixa de ser o objeto do estudo |

### C.3 Código

| Critério | Copiar com lista de portes (hoje, mais a lista) | 2. Monorepo com npm workspaces | 3. Biblioteca publicada |
|---|---|---|---|
| Estrutura | Dois repositórios | `apps/aferi`, `apps/remedios`, `packages/*` | Um terceiro repositório, com versões |
| Expo e Metro | Nada muda | Suportado: desde o SDK 52, o Metro se configura sozinho, e desde o 55 o Expo evita módulo nativo duplicado | Funciona, mas o pacote precisa ser compilado, e o NativeWind precisa enxergar as classes dele |
| EAS e Vercel | Nada muda | A EAS roda na pasta de cada app, com o `eas.json` dele. Na Vercel, dois projetos apontam para o mesmo repositório | O GitHub Packages pede token **até para pacote público**: um segredo a mais na Vercel, na EAS, no CI e em cada sessão. Instalar por tag do Git evita o token |
| CI | Dois, independentes | Uma mudança no pacote testa os dois apps | Publicar, atualizar nos dois e testar |
| Custo de migração | 0, e cerca de 1 sessão por rodada de portes | 4 a 6 sessões | 3 a 5, mais a manutenção das versões |
| Riscos | Esquecer um porte | Os caminhos citados no ledger mudam, e a numeração dos PRs fica no repositório antigo | Muito processo para um autor e dois apps |
| Efeito no TCC | Nenhum | Ruim antes da defesa: quebra a trilha de evidências | Pequeno, se o Aferi ficar fora |

**Turborepo:** só acrescenta cache e ordem de tarefas. Com dois apps e um autor, os workspaces do npm bastam.

### C.4 Medições e doses no mesmo período, sem inferência

**O que é:** um relatório que mostra, para o mesmo período, as medições numa seção e as doses em outra, ambas por dia e hora.

**O que não faz:** não calcula pressão "com" e "sem" remédio, não marca doses sobre o gráfico da pressão, não aponta coincidência, não comenta. Pôr as duas coisas no mesmo gráfico já sugere causa. Diz apenas que são registros feitos pela pessoa, para ela mostrar a quem a acompanha.

**Como:** no aparelho, a partir de arquivo.

1. O Aferi **já exporta** um CSV com data, hora, valores e origem. O protótipo lê esse arquivo no med-tracker e não muda nada no Aferi.
2. A pessoa escolhe o arquivo, vê o período e gera o relatório. Nada sobe para a nuvem, e o conteúdo do arquivo não é guardado.
3. Se for útil, os dois passam a exportar um formato comum e versionado, com identificação do app, versão, fuso e registros, e um teste que confere o formato nos dois lados.

**Consentimento:** é uma finalidade nova. Precisa de um aviso próprio antes de abrir o arquivo e de uma linha na política do app que o lê.

**Troca automática entre os apps, sem arquivo:** exigiria assinar os dois com a mesma chave ou declarar a chave de um no outro, o que o Android 12 passou a permitir. Não testei. Só vale se o arquivo incomodar.

### C.5 Dois apps avisando no mesmo celular

- **Limite do Android:** os 500 alarmes são por app. Não há disputa.
- **O conflito real:** dois avisos no mesmo minuto, por exemplo às 08:00. Um app não enxerga a agenda do outro.
- **Regra proposta:** nenhum app adia, cancela ou silencia o aviso do outro. O do remédio toca com importância alta; o da medição, com a padrão. Cada um tem nome e ícone próprios na barra.
- **O que dá para fazer agora:** uma frase em Ajustes dizendo que os horários podem ser mudados para não tocarem juntos.
- **O que não fazer:** sugerir se é melhor medir antes ou depois do remédio. Isso é orientação médica.

### C.6 Play Store: um ponto que os documentos não trazem

- A página de requisitos do Google Play diz que certos apps de saúde devem ser publicados por conta de **organização**, com número D-U-N-S, e cita apps médicos e de pesquisa com pessoas. **Não ficou claro** se um registro de pressão ou um lembrete de remédio se enquadra.
- Os documentos dos dois projetos só contam com conta pessoal, US$ 25 e 12 testadores por 14 dias.
- "Gestão de medicamentos" aparece como categoria na declaração de apps de saúde, que é obrigatória.
- A loja pede exclusão de conta dentro do app **e** por um endereço na Web.
- Li isso em resumos de busca: a rede desta sessão não abre o site de ajuda do Google. **Confira na página oficial antes de decidir.** O teste com 12 pessoas parece valer por app, mas também não confirmei.

### C.7 Recomendação

**1a com cópia e lista de portes.** Motivos:

1. O Aferi precisa ficar estável e rastreável até a defesa.
2. Os apps não precisam um do outro para funcionar, e o relatório conjunto não exige nuvem comum.
3. Com só 7% de código igual, um pacote custaria mais do que renderia.
4. É a única opção reversível sem migrar dados.

Isto **muda o que dizia** `docs/plans/plano_de_ecossistema.md`, de 27/08/2026, que propunha monorepo e um só projeto Firebase. Aquele plano contava com lembretes por servidor, que nunca foram ao ar, e veio antes do med-tracker, que já decidiu por projetos próprios (DEC-08). Continua valendo dele: apps separados em vez de um só, consentimento por finalidade e não cobrar agora.

**O que me faria mudar de ideia:** pessoas de verdade usando os dois e pedindo um login só; um terceiro app; ou a mesma correção portada à mão três vezes em poucos meses.

### C.8 Plano em fases pequenas

| Fase | O que entra | Como desfazer | Quando |
|---|---|---|---|
| 0. Alinhar | Portes das listas B.3 e B.4, um PR por assunto. Uma lista simples de portes: o que foi, de onde veio e o PR | Reverter o PR | Agora |
| 1. Relatório conjunto | Protótipo no med-tracker, lendo o CSV do Aferi | Apagar a tela; nada foi guardado | Depois de o med-tracker estar em uso |
| 2. Formato comum | Exportação versionada nos dois | O CSV continua existindo | Depois de congelar a versão do estudo |
| 3. Código comum | Só se um dos gatilhos de C.7 aparecer. Monorepo, começando pelo med-tracker e por cores e barras do sistema | O app volta a ter a própria cópia | Depois da defesa |
| 4. Conta única | Só com usuários pedindo | Não é fácil de desfazer: por isso é a última | Sem data |

### C.9 O que não fazer agora

- Juntar os apps num só, ou os bancos num só projeto.
- Mover o repositório do Aferi ou mudar caminhos citados no ledger.
- Publicar pacotes ou adotar Turborepo.
- Subir para Expo 58, Firebase 13 ou TypeScript 7 antes de testar o APK atual.
- Cobrança, passe do ecossistema ou divulgação de um app dentro do outro.

### C.10 Nomes

O Aferi já tem uma boa fórmula: o verbo na primeira pessoa, no passado. Dá para repetir:

| Uso | Sugestão | Por quê | Cuidado |
|---|---|---|---|
| App de remédios | **Tomei** | Mesmo formato de "Aferi", e é o texto do botão principal do app | Palavra comum: difícil de registrar e de achar na busca |
| App de remédios | **Dosei** | Mesmo formato, mais raro | Pode soar como quem define a dose |
| Ecossistema | **Caderneta** | Diz o que os apps fazem: anotar para consultar e mostrar | Lembra a caderneta de vacinação |
| Ecossistema | **Registrei** | Mantém a família verbal | Pode soar como registro de marca ou de ponto |
| Ecossistema | **Compasso** | Ideia de rotina e ritmo | Não diz que é de saúde |

Minha escolha: **Caderneta**, com **Aferi** e **Tomei**. Evite "Cuida" e "Em dia": já existe o app "Cuida: Remédio em dia" na Play Store. Uma busca simples não achou apps de saúde com os nomes sugeridos, mas **não pesquisei marca no INPI, domínio nem a loja por dentro**.

---

## Parte D — Backlog e prompts

### D.1 Ordem sugerida

| Ordem | Tarefa | App | Depende de você ou de aparelho? | Sessões |
|---|---|---|---|---|
| **Onda 1, em paralelo** | | | | |
| 1 | Web no iPhone e cabeçalhos de segurança (prompt 1) | med | Não | 1 |
| 2 | Tela de erro em português (prompt 2) | med | Não | 1 |
| 3 | `CLAUDE.md` e situação dos documentos (prompt 3) | med | Não | 1 |
| 4 | CI atualizado (prompt 4) | Aferi | Não | 1 |
| 5 | Sem cópia entre celulares (prompt 5) | Aferi | Só para conferir no próximo APK | 1 |
| 6 | Abas com 16 px (prompt 6) | Aferi | Não | 1 |
| **Onda 2, depois da PR #262** | | | | |
| 7 | Ledger em dia: PRs #216 em diante | Aferi | Pergunta 1 | 1 a 2 |
| 8 | Falhas do WebKit ainda sem causa: instabilidade ou defeito | Aferi | Não | 1 a 2 |
| 9 | Exclusão de conta confirma a identidade antes | Aferi | Não | 1 |
| 10 | Web no WebKit, no CI | med | Não | 1 |
| 11 | Peso da Web: dois cortes | med | Não | 1 |
| 12 | Service worker guarda a versão anterior | Aferi | Não | 1 |
| 13 | Versões do React Native e do Reanimated | Aferi | Emulador do CI | 1 |
| 14 | Regras de arquitetura no ESLint | Aferi | Não | 1 a 2 |
| **Onda 3, com você** | | | | |
| 15 | Proteger `main` e `staging` | med | Você, no GitHub | 0 |
| 16 | Política de privacidade dos dois | os dois | Pergunta 5 | 1 |
| 17 | APK novo e roteiro no celular | Aferi | Aparelho e cota da EAS | 0 a 1 |
| 18 | Produção e dia inteiro de lembretes | med | Firebase, Vercel, aparelho | 1 |
| 19 | Projeto Firebase de teste | Aferi | Pergunta 6 | 2 |
| 20 | Relatório conjunto (fase 1) | med | Pergunta 7 | 2 a 3 |

**Por que os seis prompts não conflitam:** cada um tem a sua lista de arquivos, sem repetição entre eles nem com a PR #262, aberta em 02/01. O que mais causaria conflito são os registros comuns (ledger, decisões, tarefas). Por isso, nenhum prompt os edita: a decisão vai na descrição do PR e é registrada depois, de uma vez.

### D.2 Prompts prontos

Abra cada um numa sessão nova, só com o repositório indicado.

| Prompt | Modelo | Esforço | Por quê |
|---|---|---|---|
| 1. Web no iPhone e cabeçalhos | O mais capaz | Médio | Pouco código, mas mexe na conexão com o banco |
| 2. Tela de erro | Intermediário | Alto | Muitas rotas, caminho conhecido |
| 3. `CLAUDE.md` e documentos | O mais capaz | Médio | Exige ler tudo e escolher o que fica de fora |
| 4. CI | Intermediário | Alto | Mecânico, com detalhes que não podem escapar |
| 5. Sem cópia entre celulares | Intermediário | Médio | Porte pequeno, com teste |
| 6. Abas com 16 px | O mais capaz | Alto | Visual, acessibilidade e várias restrições ao mesmo tempo |

#### Prompt 1 — med-tracker: Web no iPhone e cabeçalhos

```text
Repositório: RamonMenz/med-tracker. Responda em português do Brasil.
Crie a branch fix/web-iphone-e-cabecalhos a partir de origin/staging atualizada.

Antes de começar, leia constitution.md, src/services/firebase/firebase.web.ts, vercel.json e __tests__/vercel.test.ts.

Objetivo: trazer três correções que o Aferi já tem. Use como referência, só para leitura, os arquivos públicos
https://raw.githubusercontent.com/RamonMenz/bp-tracker/staging/src/services/firebase/firebase.web.ts
https://raw.githubusercontent.com/RamonMenz/bp-tracker/staging/vercel.json

1. Em firebase.web.ts, passe useFetchStreams: false ao initializeFirestore. Desde o Safari 26.4, o fetch em pedaços
   segura o fim da resposta (firebase-js-sdk#9789). A opção existe no SDK, mas não no tipo público.
2. No mesmo arquivo, escolha o cache conforme o localStorage: normal, várias abas; cheio (setItem falha), uma aba só;
   bloqueado (ler window.localStorage falha), memória. Veja chooseLocalCache no Aferi.
3. Em vercel.json, para todas as rotas: Content-Security-Policy "frame-ancestors 'none'; base-uri 'none'" e
   X-Content-Type-Options "nosniff". Confira que as páginas /conferencia/ e /chave/, só da prévia, continuam funcionando.
   Atenção: o teste atual procura o primeiro cabeçalho que serve para /app-sw.js.

Mexa só em: src/services/firebase/firebase.web.ts, vercel.json, __tests__/vercel.test.ts e um teste novo,
__tests__/services/firebase-web.test.ts, com os três casos do cache e a opção useFetchStreams.
Outras sessões trabalham em paralelo: se precisar de outro arquivo, pare e explique no PR. Não edite specs/, docs/ nem
README: escreva a decisão e o motivo na descrição do PR, para registro posterior.

Verificações obrigatórias: npm run lint, npm run typecheck, npm test e npm run test:e2e:web. Se faltar Java 21 ou
Chromium, diga e use o resultado do CI. Diga também que o efeito no iPhone não foi conferido.

Termine com um PR para staging, só PR, sem merge. Sem dados reais, sem segredos, sem produção: nenhum deploy, nenhum console.
```

#### Prompt 2 — med-tracker: tela de erro

```text
Repositório: RamonMenz/med-tracker. Responda em português do Brasil.
Crie a branch feat/tela-de-erro a partir de origin/staging atualizada.

Antes de começar, leia constitution.md (§1, §2, §6 e §7), app/_layout.tsx, app/+not-found.tsx e src/lib/logger.ts.

Problema: nenhuma rota exporta ErrorBoundary. Se uma tela falhar ao ser desenhada, a pessoa não vê nada em português.
No Aferi, a mesma falta deixava o site em branco e fechava o app Android.

Faça uma tela de erro e exporte-a como ErrorBoundary em app/_layout.tsx e em cada rota de app/(app), para que uma
tela com defeito não derrube as outras abas. Referências públicas, só para leitura:
https://raw.githubusercontent.com/RamonMenz/bp-tracker/staging/src/screens/ErrorScreen.tsx
https://raw.githubusercontent.com/RamonMenz/bp-tracker/staging/src/screens/ErrorScreen.test.tsx
https://raw.githubusercontent.com/RamonMenz/bp-tracker/staging/src/services/reopenApp.web.ts

Requisitos:
- Texto calmo, sem código de erro, que só afirme o que é verdade. Não diga o que fazer com uma dose.
- Botão "Tentar novamente": no Android remonta a tela; na Web recarrega a página (par .native.ts e .web.ts).
- O erro vai para logError, que já não registra a mensagem.
- A tela precisa funcionar mesmo fora dos provedores de sessão e de tema.
- Leitor de tela anuncia o erro; funciona no claro, no escuro e com letra grande.

Mexa só em: app/_layout.tsx, rotas de app/(app)/** (só a linha de exportação), um componente novo em src/components/ui,
o par novo para reabrir e um teste novo em __tests__/app/error-screen.test.tsx. O teste provoca um erro de verdade numa
rota e confere que outra aba continua abrindo. Outras sessões trabalham em paralelo: se precisar de outro arquivo, pare
e explique no PR. Não edite specs/, docs/ nem README: descreva a decisão no PR.

Verificações obrigatórias: npm run lint, npm run typecheck, npm test e npm run test:e2e:web. Anexe ao PR a descrição do
que aparece no claro, no escuro e com zoom de 200%, vista no Chromium.

Termine com um PR para staging, só PR, sem merge. Sem dados reais, sem segredos, sem produção.
```

#### Prompt 3 — med-tracker: CLAUDE.md e documentos

```text
Repositório: RamonMenz/med-tracker. Responda em português do Brasil.
Crie a branch docs/claude-md-e-situacao a partir de origin/staging atualizada.

Leia README.md, constitution.md, specs/001-mvp/ inteira e docs/. Confira no código e no histórico do Git antes de afirmar
que algo está pronto.

1. Crie CLAUDE.md na raiz, curto (até 80 linhas): o que é o app; onde está cada documento; os comandos do package.json;
   o fluxo (branch a partir de staging, PR para staging, autor faz o merge); o que só o autor faz (consoles, chave,
   aparelho, produção); como registrar decisões (DEC) e tarefas (T) sem duas sessões usarem o mesmo número; e as proibições
   que mais importam: nada de orientação médica, nada de dado de saúde em log, nada de segredo. Aponte para a constituição
   em vez de copiá-la.
2. Corrija a situação dos documentos: spec.md linha 3 ("aguardando revisão"; o README diz que foi aprovada), plan.md
   linha 5 ("Não há código ainda") e docs/status-2026-12-29.md, que diz que nenhum lembrete toca. No status, não reescreva
   a história: acrescente no topo uma nota com a data e o que mudou desde então.
3. No README, ponha um link para o CLAUDE.md e para o status.

Mexa só em: CLAUDE.md, README.md, specs/001-mvp/spec.md (linha de situação), specs/001-mvp/plan.md (linha de situação) e
docs/status-2026-12-29.md. Não mude requisitos, decisões nem tarefas. Outras sessões trabalham em paralelo: se precisar de
outro arquivo, pare e explique no PR.

Verificações obrigatórias: todos os links e caminhos citados existem; cada comando citado existe no package.json; npm test
passa.

Termine com um PR para staging, só PR, sem merge. Sem dados reais, sem segredos, sem produção.
```

#### Prompt 4 — Aferi: CI

```text
Repositório: RamonMenz/bp-tracker. Responda em português do Brasil.
Crie a branch chore/ci-em-dia a partir de origin/staging atualizada.

Leia CLAUDE.md e os três arquivos de .github/workflows. Use como referência, só para leitura, o CI do med-tracker:
https://raw.githubusercontent.com/RamonMenz/med-tracker/staging/.github/workflows/ci.yml

1. Node 22 nos jobs do app. No job das Cloud Functions, mantenha o que functions/package.json declara e diga isso no PR.
2. As mesmas versões maiores das ações oficiais usadas no med-tracker, depois de ler o que muda em cada uma.
3. timeout-minutes em todo job, com folga sobre a duração real das últimas execuções, que você deve consultar.
4. persist-credentials: false nos checkouts.
5. Em eas-build.yml, versão fixa do eas-cli no job development, igual à do job standalone-teste.

Não mude: os nomes dos jobs "App (lint, typecheck e testes)", "Cloud Functions (build e testes)" e "Security Rules
(emulador do Firestore)", que são obrigatórios na proteção das branches; os testes; as verificações em PowerShell.
Não pule nem afrouxe nenhuma verificação para ficar verde. Não dispare o EAS Build: ele gasta cota.

Mexa só em .github/workflows/. Há outras PRs e sessões abertas: se precisar de outro arquivo, pare e explique no
PR. Não edite o ledger (docs/relatorio/decisoes-e-evidencias.md): escreva decisões e evidências na descrição do PR.

Verificações obrigatórias: YAML válido; CI do próprio PR, com a duração de cada job antes e depois. Se um teste do WebKit
falhar, diga qual foi e se já falhava antes; se rodar de novo e passar, conte isso no PR.

Termine com um PR para staging, só PR, sem merge. Sem dados reais, sem segredos, sem produção.
```

#### Prompt 5 — Aferi: sem cópia entre celulares

```text
Repositório: RamonMenz/bp-tracker. Responda em português do Brasil.
Crie a branch fix/sem-copia-entre-celulares a partir de origin/staging atualizada.

Leia CLAUDE.md, app.config.ts, tools/with-gwp-asan-off.js e tools/task07/AferiBackupRules.check.cjs.

Problema: allowBackup: false desliga o backup na nuvem, mas do Android 12 em diante pode não impedir a cópia direta de um
celular para outro. As medições são dado sensível de saúde.

Traga o plugin que o med-tracker já usa (referência pública, só para leitura):
https://raw.githubusercontent.com/RamonMenz/med-tracker/staging/tools/with-private-data.js
Registre-o em app.config.ts e crie __tests__/app-config.test.ts, que confere: allowBackup desligado; o plugin na lista; o
arquivo gerado exclui os nove domínios na cópia na nuvem e na passagem entre aparelhos; gerar duas vezes dá o mesmo
resultado; o manifesto aponta para o arquivo.

Mexa só em: app.config.ts, tools/with-private-data.js (novo) e __tests__/app-config.test.ts (novo). Não mude permissões:
isso é outra tarefa. Há outras PRs e sessões abertas: se precisar de outro arquivo, pare e explique no PR. Não
edite o ledger: escreva decisões e evidências na descrição do PR.

Verificações obrigatórias: npm run lint, npm run typecheck e npm test. Depois, rode o workflow "Android E2E" do GitHub na
sua branch, que compila o app num emulador sem usar a EAS, e diga o resultado. Não rode o EAS Build. Diga no PR que o
efeito num celular real não foi conferido e que só vale a partir do próximo APK.

Termine com um PR para staging, só PR, sem merge. Sem dados reais, sem segredos, sem produção.
```

#### Prompt 6 — Aferi: abas com 16 px

```text
Repositório: RamonMenz/bp-tracker. Responda em português do Brasil.
Crie a branch fix/abas-com-letra-maior a partir de origin/staging atualizada.

Leia CLAUDE.md (§1 e §4.7) e app/(app)/_layout.tsx inteiro, com os comentários: cada medida dali tem um motivo.

Problema: os rótulos das abas têm 12 px numa barra de altura fixa. O projeto pede 16 px, e o público inclui pessoas idosas.

Faça uma barra própria, com rótulo de 16 px que cresce com a letra do celular e passa para outra linha quando não cabe.
Referência pública, só para leitura:
https://raw.githubusercontent.com/RamonMenz/med-tracker/staging/src/components/ui/TabBar.tsx

Precisa continuar valendo:
- segurar o dedo numa aba abre a aba (hoje por tabLongPress, em screenListeners);
- a edição de medição não vira uma quarta aba;
- na Web, a aba inativa fica fora do foco do teclado e guarda a rolagem do Histórico;
- a área segura de baixo; os temas claro e escuro; a aba aberta não indicada só por cor;
- papel "tab" e estado selecionado para o leitor de tela; alvos de pelo menos 48×48.

Mexa só em: app/(app)/_layout.tsx, src/components/ui/TabBar.tsx (novo) e src/components/ui/TabBar.test.tsx (novo). A PR #262
mexe em app/(app)/history.tsx e em tools/e2e-web/e2e.mjs: não toque nesses arquivos. Se um teste dali falhar por causa da mudança, pare e explique no
PR. Não edite o ledger: escreva decisões e evidências na descrição do PR.

Verificações obrigatórias: npm run lint, npm run typecheck, npm test, npm run test:e2e:web e npm run check:touch-targets.
Olhe no Chromium as três abas em 320, 390 e 1280 px, no claro e no escuro, e com zoom de 200%, e descreva no PR o que viu.

Termine com um PR para staging, só PR, sem merge. Sem dados reais, sem segredos, sem produção.
```

---

## Parte E — Perguntas que só você pode responder

| # | Pergunta | O que a resposta decide | Se não responder |
|---|---|---|---|
| 1 | O outro chat já está registrando no ledger os PRs #216 em diante? | Se abro essa tarefa ou se ela duplicaria trabalho | Não abro |
| 2 | Qual é o tema do TCC, há orientação definida, e em que data a versão do estudo precisa estar congelada? | Até quando o Aferi pode mudar | Só correções pequenas no Aferi |
| 3 | Algum dos dois terá outro usuário nos próximos seis meses? | Urgência da política, do App Check e de um coletor de erros no med-tracker | Suponho que não |
| 4 | Pretende publicar na Play Store? Aceitaria abrir ou usar uma conta de organização? | Se vale preparar a loja | Não preparo |
| 5 | Que nome e que e-mail podem aparecer como responsável na política? Servem para os dois apps? | Libera a política dos dois | As duas seguem como rascunho |
| 6 | Posso planejar um projeto Firebase de teste para o Aferi? É grátis, mas você cria no console | Separar teste de produção antes do estudo | Fica como está |
| 7 | O relatório com medições e doses é uma necessidade sua, ou uma ideia para o futuro? Para quem você mostraria? | Se a fase 1 existe | Fica no backlog |
| 8 | Você tem ou consegue emprestado um iPhone? | Conferir a correção do Safari | Só o WebKit do CI |
| 9 | O código de push do Aferi deve ficar, ir para um arquivo ou sair? | Uma tarefa de limpeza | Fica |
| 10 | Adiar 30 min no Aferi e 15 min no med-tracker é de propósito? | Alinhar ou registrar o motivo | Registro como está |
| 11 | Gosta de algum nome? "Tomei" e "Caderneta" são as minhas sugestões | Ícone, política e loja do med-tracker | Segue "med-tracker" |

---

## Incertezas

- Não vi os consoles, a produção nem um aparelho. O que depende deles está marcado.
- Não sei se as falhas do WebKit que restam no CI são do teste ou do app. Só provei a causa de uma falha, no Chromium, já corrigida na PR #261.
- As páginas do Google Play foram lidas em resumos de busca, não na fonte.
- As estimativas de sessões e de custo de migração são palpites informados.
- Nada aqui é parecer jurídico: a parte de LGPD precisa de revisão de quem entende.

## Fontes

- Expo: [monorepos](https://docs.expo.dev/guides/monorepos/), [módulos nativos em monorepo](https://docs.expo.dev/modules/autolinking/), [EAS em monorepo](https://docs.expo.dev/build-reference/build-with-monorepos/)
- GitHub Packages: [registro npm](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry), [permissões](https://docs.github.com/en/packages/learn-github-packages/about-permissions-for-github-packages)
- Firebase: [um projeto por app](https://firebase.google.com/docs/projects/dev-workflows/general-best-practices), [cota grátis do Firestore](https://firebase.google.com/docs/firestore/pricing)
- Android: [permissão entre apps com chaves diferentes](https://developer.android.com/guide/topics/permissions/defining)
- Google Play, só em resumo: [requisitos da conta](https://support.google.com/googleplay/android-developer/answer/10788890), [tipo de conta](https://support.google.com/googleplay/android-developer/answer/13634885), [declaração de apps de saúde](https://support.google.com/googleplay/android-developer/answer/14738291), [categorias de saúde](https://support.google.com/googleplay/android-developer/answer/13996367), [exclusão de conta](https://support.google.com/googleplay/android-developer/answer/13327111), [12 testadores](https://support.google.com/googleplay/android-developer/answer/14151465)
- Nome já em uso: [Cuida: Remédio em dia](https://play.google.com/store/apps/details?id=com.cuida)
