# Aferi e med-tracker: comparação, ecossistema e próximos passos — 02/01/2027

Partes B a E da análise. Os achados de cada app estão no próprio repositório: [Aferi](./analise-2027-01-02.md) e [med-tracker](https://github.com/RamonMenz/med-tracker/blob/staging/docs/analise-2027-01-02.md). "Sessões" são sessões do Claude Code; as estimativas são minhas e têm margem larga. Este documento foi revisto no mesmo dia, com as respostas do autor: veja [Revisão](#revisão-de-02012027), no fim.

**Resumo.** Manter dois apps, dois repositórios e projetos Firebase separados. Levar as correções de um para o outro à mão, com uma lista de portes. Para ver medições e doses juntas, exportar os dois arquivos e pôr lado a lado. Código compartilhado só depois do TCC, e só se a cópia começar a doer.

---

## Parte B — Comparação

### B.1 Quanto é igual de verdade

Medi linha a linha, sem comentários nem importações: o med-tracker tem 10.552 linhas de código, e **712 delas (7%)** são iguais às do arquivo mais parecido do Aferi, que tem 23.594. Parte dessas é coincidência de estrutura. O número depende do método: a revisão contou outro recorte, sem testes nem linhas triviais, e achou 16%. A conclusão é a mesma.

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

### B.2 Divergências

A maioria tem motivo registrado. Duas não têm um do autor: o adiamento de 30 min, no Aferi, e a agenda depois de reiniciar.

| Tema | Aferi | med-tracker | Situação |
|---|---|---|---|
| Adiar o lembrete | 30 min (D-099, escolha do assistente) | 15 min (DEC-14) | Sugestão: manter, porque o remédio costuma ter menos folga. Falta o autor confirmar |
| Importância do canal de avisos | Padrão | Alta (DEC-74, que cita o Aferi) | Manter |
| Agenda depois de reiniciar ou atualizar | Deixa com a biblioteca; o módulo próprio só trata a troca de fuso | Módulo próprio refaz tudo | O Aferi já testa isso no emulador desde 27/12 (`tools/e2e-android/e2e.mjs`). Não mudar |
| Ambientes | Um projeto Firebase | Dois, com pacote `.teste` (DEC-08, DEC-85) | Aferi vai adotar; em preparo |
| APK | EAS, com cota mensal | GitHub Actions, sem cota (DEC-82) | O APK de teste do Aferi passa para o GitHub; o de uso diário segue na EAS |
| Dados do Google no banco | Nome, e-mail e foto | Nenhum (DEC-22) | Aferi guardar menos, numa mudança de rules planejada |
| Tamanho do rótulo das abas | 16 px, desde a PR #266 | 16 px (DEC-63) | Resolvido |
| Node no CI | 22, desde a PR #265 | 22 | Resolvido. As Functions do Aferi seguem no 20 de propósito |
| React Native e Reanimated | Mais antigos | Em dia | Alinhar, sem `--fix` |

O formato do registro também difere (ledger num, SDD no outro). Essa diferença tem motivo, o TCC, e deve ficar.

### B.3 O que o Aferi deveria adotar

1. Confirmar a identidade **antes** de apagar os dados na exclusão de conta.
2. ~~Rótulos das abas com 16 px, em barra que cresce com a letra.~~ Feito (#266).
3. ~~Regra contra a cópia de celular para celular~~ (feito, #264) e conferência das permissões do APK.
4. Regras de arquitetura verificadas pelo ESLint. No med-tracker, elas cobrem `app/` e `src/domain/`.
5. ~~CI com Node 22, ações atuais, limite de tempo em todo job e sem credencial guardada no checkout.~~ Feito (#265). Falta rodar o CI também em push na `staging`.
6. Service worker que guarda a versão anterior até a próxima troca.
7. Projeto Firebase e pacote de teste separados. Em preparo.
8. CSV que protege textos parecidos com data, e SDK do Firebase silenciado.

### B.4 O que o med-tracker deveria adotar

1. ~~A correção do Safari 26.4 e a alternativa para armazenamento bloqueado ou cheio.~~ Feito (#51). O armazenamento **quase** cheio falha nos dois apps.
2. ~~Tela de erro em português.~~ Feito (#52).
3. ~~Cabeçalhos de segurança na Vercel.~~ Feito (#51).
4. Testes da Web no WebKit.
5. Os dois cortes de peso (Zod e `re2js`): 12% a menos na abertura, medido.
6. Título por tela, página inicial própria e manifesto. O ícone entrou na #54.
7. Medição dos alvos de toque em todas as telas e as correções de foco e teclado, depois de testar cada uma.
8. ~~Um `CLAUDE.md`.~~ Feito (#50).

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
| Dados | Isolados. Cota grátis para cada um | Coleções no mesmo banco. Só um banco por projeto tem cota grátis, e os dois a dividem; bancos a mais exigem faturamento | Um banco, uma cota |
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
| Riscos | Esquecer um porte | Os caminhos citados no ledger mudam, e a numeração dos PRs fica no repositório antigo. O `metro.config.js` do Aferi tem regras próprias, ligadas à pasta. O React Native teria de ser igual nos dois | Muito processo para um autor e dois apps |
| Efeito no TCC | Nenhum | Ruim antes da defesa: quebra a trilha de evidências | Pequeno, se o Aferi ficar fora |

**Turborepo:** só acrescenta cache e ordem de tarefas. Com dois apps e um autor, os workspaces do npm bastam.

### C.4 Medições e doses no mesmo período, sem inferência

**Decisão do autor:** por enquanto, a necessidade é só dele. O caminho é **exportar os dois arquivos e mostrá-los lado a lado**. Não custa código nem consentimento novo, e nenhum app interpreta nada. O relatório conjunto sai do plano.

**Se um dia voltar, o que já se sabe:**

- O CSV do Aferi tem data, hora, sistólica, diastólica, pulso, `categoria`, `observacao`, medições da sessão e data de envio. Não tem origem nem fuso.
- `categoria` é classificação clínica ("Elevada", "Crise"), e `observacao` é texto livre. O leitor teria de descartar as duas.
- O relatório mostraria medições e doses em seções separadas. Não calcularia pressão "com" e "sem" remédio, não marcaria doses sobre o gráfico e não comentaria: pôr as duas coisas no mesmo gráfico já sugere causa.
- É uma finalidade nova. No med-tracker, pede spec própria (constituição §9.1), aviso antes de abrir o arquivo e versão nova da política, que pede a autorização de novo a todos.
- Troca automática entre os apps, sem arquivo, exigiria assinar os dois com a mesma chave ou declarar a chave de um no outro. Não testei.

### C.5 Dois apps avisando no mesmo celular

- **Limite do Android:** os alarmes de um app não gastam a cota do outro. O med-tracker provou o limite de 500 no emulador (T-106); não achei fonte oficial do número.
- **Duas permissões, uma por app:** no Android 14 ou mais novo, o [alarme exato vem negado](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) em instalações novas. Quem usa os dois precisa liberar nos dois.
- **O conflito real:** dois avisos no mesmo minuto, por exemplo às 08:00. Um app não enxerga a agenda do outro.
- **Regra proposta:** nenhum app adia, cancela ou silencia o aviso do outro. O do remédio toca com importância alta; o da medição, com a padrão. Cada um tem nome próprio na barra; ícone próprio, só o med-tracker (linha 29 da [análise do Aferi](./analise-2027-01-02.md)).
- **O que dá para fazer agora:** uma frase em Ajustes dizendo que os horários podem ser mudados para não tocarem juntos.
- **O que não fazer:** sugerir se é melhor medir antes ou depois do remédio. Isso é orientação médica.

### C.6 Publicar: duas exigências diferentes

**O autor pretende publicar, sem data.** Por enquanto, só ele usa os apps.

**1. Verificação de desenvolvedor do Android.** Vale também para APK instalado fora da loja, o caso de hoje.

- No Brasil, está em vigor desde 30/09/2026 para quem instala por lojas participantes. Em 2027, [será ampliada](https://developer.android.com/developer-verification) a todos os apps, em todos os países.
- Um APK sem registro não fica proibido: passa a exigir um [modo avançado](https://developer.android.com/developer-verification/guides/faq) no celular, com espera na primeira vez e um aviso, ou a instalação pelo computador (ADB).
- A [conta limitada](https://developer.android.com/developer-verification/guides/limited-distribution) é grátis, não pede documento e serve para até 50 aparelhos. A completa custa US$ 25 e pede identificação. Quem tem conta na Play registra tudo por ela.
- O registro é do pacote com a chave de assinatura: **guarde a chave dos dois apps**. As páginas não dizem se aceitam uma chave pública, como a do APK de teste.

**2. Play Store.**

- **O maior obstáculo é o tipo de conta.** A página de requisitos pede conta de **organização** para apps de saúde "como apps médicos e de pesquisa com pessoas". "Gestão de medicamentos" aparece entre as categorias médicas da declaração de saúde: o med-tracker provavelmente se enquadra, e o Aferi talvez.
- Organização exige número D-U-N-S, ou seja, uma empresa. Não confirmei se MEI serve.
- Conta pessoal exige 12 testadores por 14 dias seguidos. Parece valer por app.
- Os dois casos pedem declaração de apps de saúde, aviso de que o app não é dispositivo médico, política publicada e exclusão de conta também por um endereço na Web.
- **Anvisa:** o Aferi classifica a pressão ("Estágio 1", "Crise"). Não sei se isso o torna um dispositivo médico pela RDC 657/2022. Confira antes de publicar.

Da Play Store, li só resumos de busca das páginas oficiais. As da verificação foram lidas na fonte.

**Sugestão:** não pagar nada agora. Resolver primeiro o tipo de conta, e criar a conta limitada só se o modo avançado incomodar.

### C.7 Recomendação

**1a com cópia e lista de portes.** Motivos:

1. Cada projeto Firebase dá um `uid` diferente, as rules de `users/{uid}` são incompatíveis, e excluir a conta num app bloquearia o outro.
2. Os apps não precisam um do outro para funcionar, e ver medições e doses juntas não exige nuvem comum.
3. Com pouco código igual, um pacote custaria mais do que renderia.
4. É a única opção reversível sem migrar dados.
5. O TCC começa no segundo semestre de 2027, ainda sem tema. Enquanto isso, o Aferi pode mudar, mas convém que continue inteiro e rastreável: ele ou o med-tracker pode vir a ser o objeto do estudo.

Isto **muda o que dizia** `docs/plans/plano_de_ecossistema.md`, de 27/08/2026, que propunha monorepo e um só projeto Firebase. Aquele plano contava com lembretes por servidor, que nunca foram ao ar, e veio antes do med-tracker, que já decidiu por projetos próprios (DEC-08). Continua valendo dele: apps separados em vez de um só, consentimento por finalidade e não cobrar agora.

**O que me faria mudar de ideia:** pessoas de verdade usando os dois e pedindo um login só; um terceiro app; ou a mesma correção portada à mão três vezes em poucos meses.

### C.8 Plano em fases pequenas

| Fase | O que entra | Como desfazer | Quando |
|---|---|---|---|
| 0. Alinhar | O que sobrou das listas B.3 e B.4, um PR por assunto, com uma lista simples de portes: o que foi, de onde veio e o PR | Reverter o PR desfaz o código. **Não desfaz** APK instalado, rules publicadas nem política já aceita | Agora |
| 1. Ambientes | Teste e produção separados nos dois apps | No Aferi, reverter o PR do ambiente e depois voltar as variáveis de Preview na Vercel. A região de um banco não muda depois de criado | Agora |
| 2. Congelar para o TCC | Uma tag da versão do estudo; a partir dela, só correção de defeito | Não se aplica | Início do estudo, no segundo semestre de 2027 |
| 3. Código comum | Só se um dos gatilhos de C.7 aparecer, e com os **dois** apps: um monorepo só com o med-tracker não traz ganho | Trabalhoso: histórico, Vercel, CI e caminhos mudam | Depois da defesa |
| 4. Conta única | Só com usuários pedindo | Não é fácil de desfazer: por isso é a última | Sem data |

### C.9 O que não fazer agora

- Juntar os apps num só, ou os bancos num só projeto.
- Construir o relatório conjunto.
- Pagar conta de loja antes de saber qual tipo serve.
- Mover o repositório do Aferi ou mudar caminhos citados no ledger.
- Publicar pacotes ou adotar Turborepo.
- Subir para Expo 58, Firebase 13 ou TypeScript 7 antes de testar o APK atual.
- Cobrança, passe do ecossistema ou divulgação de um app dentro do outro.

### C.10 Nomes

O Aferi já tem uma boa fórmula: o verbo na primeira pessoa, no passado. Dá para repetir:

| Uso | Sugestão | Por quê | Cuidado |
|---|---|---|---|
| App de remédios | **Dosei** | Mesmo formato de "Aferi", e raro | Pode soar como quem define a dose |
| Ecossistema | **Caderneta** | Diz o que os apps fazem: anotar para consultar e mostrar | Lembra a caderneta de vacinação |
| Ecossistema | **Registrei** | Mantém a família verbal | Pode soar como registro de marca ou de ponto |
| Ecossistema | **Compasso** | Ideia de rotina e ritmo | Não diz que é de saúde |

**"Tomei" está descartado:** já existe o [Tomei](https://play.google.com/store/apps/details?id=com.tomei.app), lembrete de remédio, na Play Store. Evite a família do verbo "tomar", que também tem "Tomou?", "Já Tomou" e "Tomely", e ainda "Cuida" e "Em dia", por causa do "Cuida: Remédio em dia".

Não achei app de remédio chamado "Dosei", mas **não pesquisei marca no INPI, domínio nem a loja por dentro**. O nome pode esperar: o pacote do med-tracker já é neutro (DEC-88), e a decisão só é necessária antes da loja.

**Inspiração no Tomei:** o autor gostou do app. Valem as ideias, não o nome, o ícone, os textos nem o desenho das telas. Pela descrição na loja, as mais úteis são a tela que abre sozinha na hora do remédio, o aviso que repete até a pessoa responder e o histórico por semana. Cada uma pede spec própria.

---

## Parte D — Backlog e prompts

### D.1 Ordem segura

| Ordem | Tarefa | App | Depende de | Sessões |
|---|---|---|---|---|
| **Agora** | | | | |
| 1 | Ambiente de teste separado | Aferi | PR própria, já em preparo; depois, o autor cria o projeto | 1 |
| 2 | Ledger em dia: PRs #217 em diante | Aferi | Nada. Uma sessão só: o arquivo é único | 1 a 2 |
| 3 | Registrar as #51 e #52 (prompt 3) | med | Nada | 1 |
| 4 | Sobras do CI (prompt 4) | Aferi | Nada | 1 |
| **Depois, em série onde indicado** | | | | |
| 5 | Permissões e ícone do aviso (prompt 5) | Aferi | Da 1: as duas mexem em `app.config.ts` | 1 |
| 6 | Armazenamento quase cheio (prompt 1) | os dois | Da 3: as duas mexem em `specs/` | 1 |
| 7 | Mensagem do erro no console (prompt 2) | med | Da 6: as duas mexem em `specs/` | 1 |
| 8 | "Pendente" que não some no WebKit | Aferi | Da 6. **As tarefas 6, 8, 9 e 10 mexem em `tools/e2e-web/e2e.mjs`: uma por vez** | 1 a 2 |
| 9 | Exclusão de conta confirma a identidade antes | Aferi | Da 8 | 1 |
| 10 | Service worker guarda a versão anterior | Aferi | Da 9 | 1 |
| 11 | Web no WebKit, no CI | med | Da 7 | 1 |
| 12 | Peso da Web: dois cortes | med | Nada | 1 |
| 13 | React Native e Reanimated, sem `--fix` | Aferi | Da 10; emulador do CI | 1 |
| 14 | Regras de arquitetura no ESLint | Aferi | Da 13 | 1 a 2 |
| **Com o autor** | | | | |
| 15 | Proteger `main` e `staging` | med | GitHub | 0 |
| 16 | Conferir no iPhone a #51 e o "Pendente" | os dois | iPhone com iOS 26.4 ou mais novo | 0 |
| 17 | Política de privacidade do Aferi | Aferi | Região do Firestore, região e plano do Sentry | 1 |
| 18 | Release, APK novo e roteiro no celular | Aferi | Das 5 e 10, para gastar um APK só | 0 a 1 |
| 19 | Produção e dia inteiro de lembretes | med | Firebase, Vercel, aparelho | 1 |

### D.2 Prompts prontos

Os seis prompts originais foram executados em 02/01/2027 (#50 a #52 no med-tracker, #264 a #266 no Aferi): **não rode de novo.** Três defeitos deles foram corrigidos aqui: proibir `specs/` deixou a spec para trás, a promessa de não haver conflito de arquivos falhou (a #266 precisou mexer em `tools/e2e-web/e2e.mjs`) e nada foi para o ledger. Do antigo prompt 6 só sobrou a conferência com TalkBack, no celular.

Abra cada um numa sessão nova, com os repositórios indicados, e respeite a ordem acima.

| Prompt | Modelo | Esforço | Por quê |
|---|---|---|---|
| 1. Armazenamento quase cheio | O mais capaz | Médio | Pouco código, mas mexe na gravação dos dados |
| 2. Mensagem do erro no console | O mais capaz | Alto | Depende do código interno do Expo Router |
| 3. Registrar as #51 e #52 | Intermediário | Médio | Documentos, com conferência no código |
| 4. Sobras do CI | Intermediário | Médio | Mecânico |
| 5. Permissões e ícone do aviso | O mais capaz | Alto | Bloquear demais quebra voz ou lembrete |

#### Prompt 1 — os dois repositórios: armazenamento quase cheio

```text
Repositórios: RamonMenz/bp-tracker e RamonMenz/med-tracker. Responda em português do Brasil.
Em cada um, crie a branch fix/armazenamento-quase-cheio a partir de origin/staging atualizada. Um PR por repositório.
Leia CLAUDE.md dos dois, constitution.md do med-tracker e src/services/firebase/firebase.web.ts dos dois.

Problema: chooseLocalCache testa o localStorage gravando um texto vazio. Com poucos caracteres livres o teste passa, e
depois o SDK do Firestore falha (QuotaExceededError e INTERNAL ASSERTION FAILED). No Aferi, com 60 livres, a medição não
foi salva; com 400, foi.

1. Primeiro, um teste que falha: encha o localStorage de verdade, deixe 20, 60, 120 e 400 caracteres livres, recarregue
   e salve. Não simule trocando setItem: esse caso já existe e não pega o defeito.
2. Meça quanto o SDK grava por aba, consulta e gravação pendente, e faça a sonda reservar isso com folga.
   Explique no PR o valor escolhido e o que ainda pode falhar se o espaço acabar depois da abertura.
3. Não apague nada do localStorage para abrir espaço.

Mexa só em: firebase.web.ts, tools/e2e-web/e2e.mjs, o teste de unidade desse arquivo (no Aferi, pode criar) e, no
med-tracker, specs/001-mvp/ (requisito e DEC; veja a numeração no CLAUDE.md). No Aferi não edite o ledger: escreva no PR
a seção "Para o ledger". Se precisar de outro arquivo, pare e explique.

Verificações: lint, typecheck, npm test e npm run test:e2e:web nos dois. Se o WebKit falhar no CI do Aferi, diga qual
teste foi e se já falhava antes.
Termine com um PR para staging em cada um, sem merge. Sem dados reais, segredos, produção ou deploy.
```

#### Prompt 2 — med-tracker: mensagem do erro no console

```text
Repositório: RamonMenz/med-tracker. Responda em português do Brasil.
Crie a branch fix/erro-sem-mensagem-no-console a partir de origin/staging atualizada.
Leia CLAUDE.md, constitution.md (§2.2 e §9), src/lib/logger.ts, src/components/ui/ErrorScreen.tsx e a PR #52.

Problema: em produção, o React escreve no console o erro inteiro, com a mensagem, mesmo com a tela de erro. Uma mensagem
pode conter nome de remédio.

1. Reproduza no build de produção da Web, com um erro sintético numa cópia descartável. Confira também no Android, pelo
   logcat do emulador do CI; se não der, diga.
2. Procure a forma suportada de trocar o onCaughtError com o Expo Router instalado, lendo o código em node_modules.
   O registro deve passar por logError.
3. Se exigir copiar ou remendar código interno do Expo Router, NÃO faça: registre a limitação e as opções no PR.

Mexa só em: arquivo de entrada (novo), campo main do package.json, src/lib/logger.ts, testes em __tests__/ e specs/001-mvp/.
Não troque o console globalmente.

Verificações: lint, typecheck, npm test, npm run test:e2e:web e npx expo export -p android.
Termine com um PR para staging, sem merge. Sem dados reais, segredos ou produção.
```

#### Prompt 3 — med-tracker: registrar as #51 e #52

```text
Repositório: RamonMenz/med-tracker. Responda em português do Brasil.
Crie a branch docs/registro-51-e-52 a partir de origin/staging atualizada.
Leia CLAUDE.md, constitution.md (§9), specs/001-mvp/ e a descrição das PRs #51 e #52.

As duas mudaram o comportamento sem mudar a spec. Registre, conferindo cada frase no código:
1. Em spec.md, os requisitos: tela de erro em português; cópia local com armazenamento normal, cheio e bloqueado;
   cabeçalhos de segurança.
2. Em decisions.md, as decisões descritas nas duas PRs. Use o próximo número livre, seguindo o CLAUDE.md. Marque como
   propostas do assistente as que o autor não aprovou por escrito.
3. Em tasks.md, as tarefas e o que falta: conferir no iPhone; "Voltar" na tela de erro; mensagem do erro no console;
   armazenamento quase cheio. Não marque como feito o que não foi executado.
4. Em .env.example, o comentário que supõe que o projeto Firebase de teste não existe. Confirme a situação da T-003 antes.

Mexa só nesses quatro arquivos. Verificações: links e IDs existem, nenhum número repetido, npm test passa.
Termine com um PR para staging, sem merge. Sem dados reais, segredos ou produção.
```

#### Prompt 4 — Aferi: sobras do CI

```text
Repositório: RamonMenz/bp-tracker. Responda em português do Brasil.
Crie a branch chore/ci-na-staging a partir de origin/staging atualizada.
Leia CLAUDE.md, .github/workflows/ci.yml, .github/workflows/eas-build.yml e docs/eas-standalone.md.

1. Em ci.yml, rode o CI também em push na staging: PRs mescladas em sequência não são testadas juntas. Atualize o
   comentário do topo.
2. Corrija os textos que dizem que o CI usa Node 20: PdfPreviewFrame.web.test.tsx:9, registerPushToken.web.test.ts:63 e
   docs/eas-standalone.md, item 8. Mude só comentários, não os testes.
3. O job "Build Android (development)" falhou na última execução (46193650267), ao baixar as variáveis da EAS. Leia o
   log e escreva no PR a causa e o que o autor deve fazer. NÃO dispare o EAS Build: gasta cota.

Não mude os nomes dos jobs "App (lint, typecheck e testes)", "Cloud Functions (build e testes)" e "Security Rules
(emulador do Firestore)", nem afrouxe verificação. As Functions seguem no Node 20 de propósito.
Mexa só em ci.yml, nos dois testes e em docs/eas-standalone.md. Não edite o ledger: use a seção "Para o ledger" no PR.

Verificações: YAML válido, lint, typecheck, npm test e o CI do PR.
Termine com um PR para staging, sem merge. Sem dados reais, segredos ou produção.
```

#### Prompt 5 — Aferi: permissões e ícone do aviso

```text
Repositório: RamonMenz/bp-tracker. Responda em português do Brasil.
Só comece com a PR do ambiente de teste mesclada: as duas mexem em app.config.ts.
Crie a branch fix/permissoes-e-icone-do-aviso a partir de origin/staging atualizada.
Leia CLAUDE.md, app.config.ts, .github/workflows/android-e2e.yml, native-modules/*/android e __tests__/app-config.test.ts.
Referência, só para leitura, no med-tracker (branch staging): app.json, assets/notification-icon.png e
tools/check-apk-permissions.mjs.

1. Liste as permissões do APK gerado pelo Android E2E, com a origem e o uso de cada uma, ANTES de bloquear qualquer coisa.
2. Bloqueie em app.config.ts só as que o app comprovadamente não usa. Nunca bloqueie INTERNET, ACCESS_NETWORK_STATE,
   RECORD_AUDIO, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED, VIBRATE nem WAKE_LOCK.
   Na dúvida, deixe e diga.
3. Crie tools/check-apk-permissions.mjs e chame-o no android-e2e.yml: permissão a mais ou a menos reprova.
4. No mesmo workflow, confira que o manifesto traz android:dataExtractionRules. Hoje só allowBackup é conferido.
5. Dê ao expo-notifications um ícone próprio (branco sobre fundo transparente) e a cor #2563EB. Mostre uma captura da
   barra do emulador antes e depois.

Mexa só em: app.config.ts, assets/notification-icon.png (novo), tools/check-apk-permissions.mjs (novo), android-e2e.yml e
__tests__/app-config.test.ts. Não edite eas-build.yml nem o ledger: use a seção "Para o ledger" no PR.

Verificações: lint, typecheck, npm test e o workflow Android E2E na sua branch, no Android 14 e no 10. Não rode o EAS
Build. Diga que nada foi conferido em celular e que só vale no próximo APK.
Termine com um PR para staging, sem merge. Sem dados reais, segredos ou produção.
```

---

## Parte E — Respostas do autor, em 02/01/2027

| # | Pergunta | Resposta | O que muda |
|---|---|---|---|
| 1 | Outro chat já registra no ledger as PRs #217 em diante? | Não sabe. Procurei em PRs, branches e conversas recentes, e não achei | A tarefa pode começar |
| 2 | Tema do TCC e data de congelamento? | Começa no segundo semestre de 2027, sem tema definido | O Aferi pode mudar até lá (C.8) |
| 3 | Nome e e-mail da política servem para os dois apps? | Sim, os da DEC-90 | Faltam a região do Firestore, a região e o plano do Sentry |
| 4 | Pretende publicar e se registrar? | Acredita que sim, para os dois | C.6 |
| 5 | Algum app terá outro usuário? | Só se publicar; por enquanto, só o autor | App Check e coletor de erros do med-tracker podem esperar |
| 6 | Planejar ambientes de teste e produção? | Sim, nos dois apps | C.8, fase 1 |
| 7 | O relatório conjunto é uma necessidade sua? | Só dele | Sai do plano (C.4) |
| 8 | Tem acesso a um iPhone? | Sim | Conferir a correção do Safari e o "Pendente" que não some |

**Ainda em aberto:**

- **Código de push do Aferi:** fica, é arquivado ou sai? Sugestão: manter. O Aferi não lembra ninguém no iPhone, e o push de um site na Tela de Início seria o caminho.
- **Adiar 30 min no Aferi e 15 no med-tracker:** pode ficar assim?
- **Nome** do med-tracker e do ecossistema.

## Incertezas

- Não vi os consoles, a produção nem um aparelho. O que depende deles está marcado.
- Não sei se o "Pendente" que não some no WebKit do CI é do teste ou do app. O teste num iPhone ajuda a separar.
- As páginas do Google Play, do Firebase e do Expo foram lidas em resumos de busca, não na fonte. Não confirmei o token do GitHub Packages nem a EAS em monorepo.
- As estimativas de sessões e de custo de migração são palpites informados.
- Nada aqui é parecer jurídico: a parte de LGPD precisa de revisão de quem entende.

## Fontes

- Expo: [monorepos](https://docs.expo.dev/guides/monorepos/), [módulos nativos em monorepo](https://docs.expo.dev/modules/autolinking/), [EAS em monorepo](https://docs.expo.dev/build-reference/build-with-monorepos/)
- GitHub Packages: [registro npm](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry), [permissões](https://docs.github.com/en/packages/learn-github-packages/about-permissions-for-github-packages)
- Firebase: [um projeto por app](https://firebase.google.com/docs/projects/dev-workflows/general-best-practices), [cota grátis do Firestore](https://firebase.google.com/docs/firestore/pricing)
- Android: [permissão entre apps com chaves diferentes](https://developer.android.com/guide/topics/permissions/defining)
- Google Play, só em resumo: [requisitos da conta](https://support.google.com/googleplay/android-developer/answer/10788890), [tipo de conta](https://support.google.com/googleplay/android-developer/answer/13634885), [declaração de apps de saúde](https://support.google.com/googleplay/android-developer/answer/14738291), [categorias de saúde](https://support.google.com/googleplay/android-developer/answer/13996367), [exclusão de conta](https://support.google.com/googleplay/android-developer/answer/13327111), [12 testadores](https://support.google.com/googleplay/android-developer/answer/14151465)
- Android, verificação de desenvolvedor: [visão geral](https://developer.android.com/developer-verification), [perguntas frequentes](https://developer.android.com/developer-verification/guides/faq), [conta limitada](https://developer.android.com/developer-verification/guides/limited-distribution)
- Anvisa: [perguntas e respostas sobre software como dispositivo médico](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-publica-nova-versao-de-perguntas-e-respostas-sobre-software-como-dispositivo-medico), não lidas por dentro
- Nomes já em uso: [Tomei](https://play.google.com/store/apps/details?id=com.tomei.app), [Cuida: Remédio em dia](https://play.google.com/store/apps/details?id=com.cuida)

## Revisão de 02/01/2027

Revisão adversarial, feita em outra sessão, com as respostas do autor. **A recomendação não mudou:** apps, repositórios e projetos Firebase separados, com cópia e lista de portes.

| Parte | O que mudou |
|---|---|
| B.1 | O "7%" depende do método; a revisão achou 16% |
| B.2 | O título dizia "sem motivo registrado", o que era falso para a maioria. Linhas resolvidas marcadas |
| B.3 e B.4 | Itens já feitos riscados |
| C.3 | Riscos do monorepo que faltavam |
| C.4 | **Erro corrigido:** o CSV não tem "origem" e traz classificação clínica. O relatório conjunto saiu do plano |
| C.5 | Alarme exato negado por padrão; o Aferi não tem ícone de aviso próprio |
| C.6 | **Omissão corrigida:** a verificação de desenvolvedor. Conta de organização explicada |
| C.7 e C.8 | O TCC começa no segundo semestre de 2027. "Como desfazer" ficou honesto, e entraram os ambientes e o congelamento |
| C.10 | **Erro corrigido:** "Tomei" já existe, com a mesma finalidade |
| D | Os seis prompts já tinham sido executados (#50 a #52 no med-tracker, #264 a #266 no Aferi). Entraram cinco novos, com a ordem refeita |
| E | Perguntas trocadas pelas respostas |
