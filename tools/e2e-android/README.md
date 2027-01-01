# E2E do Android

Instala o APK release num **emulador Android** e confere, contra os emuladores de Auth e Firestore,
passos do [roteiro em aparelho](../../docs/roteiro-aparelho-2026-12-22.md):

| Teste | Confere |
|---|---|
| A3/A3b | Medição salva em modo avião, app encerrado e reaberto ainda sem rede: continua no Histórico como pendente e sobe uma única vez quando a rede volta |
| — | Depois da primeira medição, Registrar convida a ligar os lembretes; um toque agenda os três horários, e o convite não volta |
| — | Sem rede, mudar os horários vale na hora, sobrevive a forçar a parada do app e sobe quando a rede volta |
| — | O convite da segunda medição, sem resposta, some com o tempo: a medição seguinte é um registro novo |
| — | Tocar no lembrete abre o formulário com o teclado, no primeiro do dia e nos seguintes |
| A4/A5 | Lembretes: o aviso seguinte a uma medição não toca e volta se ela for apagada; o segundo aviso segue a mesma regra; a permissão de alarmes torna os avisos exatos; o aviso chega no horário e abre o formulário; medir com o app aberto pelo ícone o tira da barra; o aviso novo toma o lugar do anterior |
| — | Depois de atualizar o app por cima e de reiniciar o celular, a agenda continua a mesma e o lembrete seguinte chega sem abrir o app |
| — | Mudar o fuso do celular põe os lembretes no horário novo sem abrir o app |
| — | Com as notificações do app bloqueadas no Android, Registrar avisa que os lembretes não vão tocar e leva à tela que os libera |
| Q-057 | Reabrir o app 12 vezes seguidas sem rede não o trava, e o Histórico mostra as medições já enviadas, com aviso de que pode estar incompleto |
| — | Com o servidor mudo (sinal fraco), o app abre em segundos, com a conta mantida |
| — | A hora de uma medição salva pode ser corrigida pelo celular, e a correção chega ao servidor |
| — | Voltar na edição leva ao Histórico, e reabrir a medição não traz o que foi digitado |
| — | Segurar o dedo numa aba também a abre |
| A6/W7 | Com a letra normal e no máximo do Android: o teclado não cobre o campo em uso em Registrar, na segunda medição e na edição; nenhum texto encosta na borda; os botões dos diálogos de exportação são alcançáveis; a página rola com o dedo sobre um campo de número; a tecla de avançar leva da sistólica à diastólica |
| A7 | Nos temas claro e escuro, o relógio e os botões do sistema aparecem em todas as telas, da entrada aos Ajustes |
| — | Num celular pequeno (360 dp), com gestos e a letra no máximo: o caminho inteiro, da medição à apresentação, pode ser usado, e cada passo da apresentação abre do começo |
| — | Com o celular deitado: o que foi digitado em pé continua, o teclado não esconde o campo nem na segunda medição, e dá para salvar |
| A9 | CSV e PDF chegam à folha de compartilhamento com as medições certas |
| A8 | Voltar do Android depois de pular a apresentação não a reabre |

Roda no GitHub, em `.github/workflows/android-e2e.yml`: na `main`, depois de um release que mexa nessas
partes, ou à mão pela aba Actions, em qualquer branch. Não roda em PR, porque leva mais de 20 minutos (menos quando só
o teste mudou, porque o APK fica em cache). Não usa a EAS nem segredos.

A bateria completa corre em três emuladores ao mesmo tempo: as telas, mais demoradas, em dois, e o resto em outro. Em
`e2e.mjs`, `test` põe um teste na parte 1, e `inPart('2')` ou `inPart('3')` nas outras. Capturas de tela e log, só com
dados sintéticos, ficam anexados à execução.

Para procurar um travamento raro na abertura, preencha `aberturas` (por exemplo, 300) na execução manual: só
rodam o login com a primeira medição e as reaberturas sem rede, e o app travado tem as pilhas gravadas no log.

Para testar outra versão do Android, preencha `android` com o número da API (29 é o Android 10, 36 o 16 e `37.0` o 17;
o padrão, 34, é o Android 14).

Para rodar só parte dos testes, preencha `testes` com um trecho do nome, que pode ter espaços (por exemplo, `teclado`).
As capturas de tela e os arquivos exportados saem também no log, em base64.

## Como funciona

- `metro.config.js` usa a config do produto e troca quatro arquivos: a inicialização do Firebase, que passa a
  conectar os emuladores, o App Check, que fica desligado, e o login e a reautenticação do Google, simulados.
- O workflow libera HTTP sem TLS no manifesto gerado, porque os emuladores do Firebase não têm TLS. O
  manifesto do produto não muda.
- `e2e.mjs` lê e toca a tela só com `adb`.

## O que não substitui

Um celular real: tela de login do Google, voz, horário das notificações, economia de bateria do fabricante e
o tamanho de fonte próprio de cada fabricante continuam no roteiro em aparelho.
