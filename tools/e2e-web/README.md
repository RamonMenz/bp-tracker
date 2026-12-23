# E2E da Web

Roda o app Web real (export do Expo) no Chromium, com Playwright, contra os emuladores de Auth e
Firestore. Projeto `demo-aferi-e2e`, contas e medições sintéticas, sem produção.

```bash
npm run test:e2e:web
```

Requisitos: `npm ci`, Java 21+, portas 8080, 8097 e 9099 livres e o pacote `playwright` com um Chromium
acessível ao Node. Como nos outros harness de `tools/`, o Playwright não é dependência do projeto: já vem
no contêiner do Claude Code; em outra máquina, instale-o globalmente e aponte `NODE_PATH` para
`npm root -g`. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` escolhe outro navegador.

## O que cobre

| Teste | Confere |
|---|---|
| Boas-vindas | Depois de "Pular", uma só tela Registrar (também reabrindo por Ajustes); Voltar não as reabre |
| W1/W2 | Salvar offline mostra "Pendente de sincronização"; com a rede de volta, um registro a mais no servidor, sem duplicar, inclusive após recarregar |
| W3 | Fotografia sem números (câmera simulada, quadro escuro): só a mensagem de nada lido, sem revisão nem escrita |
| W4 | Aviso fixo de que a Web não tem lembretes, sem controles de lembrete |
| W6 | Primeira abertura da fotografia sem rede: mensagem calma; com a rede de volta, abre |
| Exclusão de conta | Perfil, medições, aparelhos e acesso apagados; `accountDeletions/{uid}` criado e vazio; outra conta intacta |

W5 e W7 (leitura visual e fonte do sistema no máximo) continuam no roteiro em aparelho.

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
