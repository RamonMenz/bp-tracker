# Ambiente de teste do Aferi, só pelo navegador

| | Teste (homologação) | Produção |
|---|---|---|
| Para quê | Conferir cada mudança, com dados de mentira | As suas medições de verdade |
| Projeto Firebase | `aferi-teste`, a criar | `bp-tracker-92558`, o que já existe |
| Site | Prévia da Vercel, com `git-staging` no endereço | O endereço que você já usa |
| App no celular | "Teste Aferi", ícone escuro, pacote `com.ramonmenz.bptracker.teste` | "Aferi", ícone azul, pacote `com.ramonmenz.bptracker` |
| De onde vem o APK | GitHub → Actions → **APK de teste**, sem gastar cota | GitHub → Actions → **EAS Build**, com cota mensal |
| O que publica | Merge na `staging` | Site: merge do PR `staging` → `main`. APK: à mão |

Nada passa de um para o outro: nem contas, nem medições, nem regras. **O teste começa vazio.**

**A trava:** o site de teste e o "Teste Aferi" não compilam se apontarem para o banco de produção, e o site de produção não compila se apontar para outro (`tools/firebase-environment.check.cjs`). Quando ela barra, o site que já estava no ar continua como estava.

> **Faça os passos 1 a 3 antes do merge do PR que trouxe este arquivo.** Sem eles, a trava barra a prévia da `staging`. O site em produção não é afetado.

Não custa nada: tudo cabe nos planos gratuitos. Dá para fazer no celular ou no tablet (no Chrome, **⋮ → Versão para computador**). Os nomes dos menus podem variar um pouco. **Nunca cole os valores num chat ou no repositório:** copie de um painel direto para o outro.

## Antes de tudo

Abra o site de **teste** atual com internet e espere sumir todo "Pendente". Hoje ele grava em produção, e o que não tiver sido enviado ficaria para trás. As medições já enviadas continuam em produção.

## 1. Firebase

1. **Projeto:** em [console.firebase.google.com](https://console.firebase.google.com), **Criar um projeto** → nome `aferi-teste` → sem Google Analytics → **Criar**. Não ative faturamento. Anote o **ID do projeto**: se vier com um sufixo, como `aferi-teste-1a2b3`, me diga, porque ele está escrito no `.firebaserc`.
2. **Login:** **Authentication → Vamos começar → Google → Ativar** → escolha o e-mail de suporte → **Salvar**.
3. **Endereço do site:** **Authentication → Settings → Authorized domains → Add domain** → cole o endereço do site de teste, sem `https://` e sem barra no fim. Ele está em **Vercel → Deployments →** o da `staging` **→ Domains**: é o que tem `git-staging`.
4. **Banco:** **Firestore → Criar banco de dados** → edição **Standard**, ID **(default)** → local **southamerica-east1 (São Paulo)** → **modo de produção** → **Criar**. O local não muda depois.
5. **Regras:** abra [`firestore.rules`](https://github.com/RamonMenz/bp-tracker/blob/staging/firestore.rules) e copie o arquivo inteiro. No Firestore, aba **Regras**, apague tudo, cole e **Publicar**.
6. **App da Web:** **⚙ → Configurações do projeto → Seus apps → `</>`** → apelido `aferi-web-teste`, sem Hosting → **Registrar app**. Deixe aberta a tela com o `firebaseConfig`: é o passo 3.
7. **App Android:** **Adicionar app → Android**, com:
   - Pacote: `com.ramonmenz.bptracker.teste`
   - SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`

   Depois de registrar, **baixe o `google-services.json`**. Precisa ser depois do item 2: antes dele, o arquivo vem sem os dados do login.

Essa impressão SHA-1 é da chave padrão do Expo, que é pública. Ela serve só para o projeto de teste.

## 2. GitHub

Em [Settings → Secrets and variables → Actions](https://github.com/RamonMenz/bp-tracker/settings/secrets/actions) → **New repository secret**:

- Nome: `GOOGLE_SERVICES_JSON_TESTE`
- Valor: abra o `google-services.json` num editor de texto, copie **tudo**, da primeira `{` à última `}`, e cole.

## 3. Vercel

Em **Settings → Environment Variables**, no projeto do Aferi. Primeiro, confira que `EXPO_PUBLIC_FIREBASE_PROJECT_ID` de **Production** é `bp-tracker-92558`. Se não for, **pare e me avise**: a trava usa esse nome.

Para cada variável da tabela:

1. Edite a que existe e **desmarque só Preview**, mantendo Production. Não mude o valor.
2. Crie outra com o **mesmo nome**, o valor do projeto de teste e **só Preview** marcado.

| Variável | Valor, no projeto de teste |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | `appId` |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | **Authentication → Sign-in method → Google → Configuração do SDK da Web → ID do cliente da Web**. Não é a "chave secreta" |

Se existirem `EXPO_PUBLIC_APPCHECK_RECAPTCHA_SITE_KEY` e `EXPO_PUBLIC_FIREBASE_VAPID_KEY`, só desmarque Preview: elas pertencem ao projeto de produção. As outras ficam como estão.

## 4. Publicar e conferir

1. Faça o merge do PR. Ele publica o site de teste e compila o APK, em 10 a 15 minutos.
2. **Site:** abra o endereço com `git-staging`, entre com o Google e registre uma medição inventada. O histórico precisa começar vazio.
3. **Celular:** pelo navegador, entre no GitHub → **Actions → APK de teste →** a execução mais recente **→ Artifacts → `teste-aferi.apk`**. Instale: o "Aferi" que você usa não é tocado.
4. Entre no "Teste Aferi" com a mesma conta. A medição do site precisa aparecer.
5. Abra o "Aferi" de sempre: a medição inventada **não** pode aparecer.

**O que me devolver:** o ID do projeto, a região do banco e o resultado dos itens 2 a 5.

## Daqui em diante

- Mudou `firestore.rules`? Publique primeiro no teste, confira e só então em produção.
- Não dê o APK de teste a ninguém: por ser de chave pública, qualquer pessoa pode assinar um APK que o Android aceite como atualização dele.
- **Voltar atrás:** reverta o PR; depois, na Vercel, apague as variáveis só de Preview, marque Preview de novo nas antigas e publique a `staging` outra vez. Na ordem contrária, a trava barra.
