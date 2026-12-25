# Roteiro em aparelho — correções pós-disciplina (X1 a X6, X4)

Roteiro de 22/12/2026 para a pendência Q-053 do [registro](relatorio/decisoes-e-evidencias.md).
Vale para a versão publicada depois do release das correções do Codex e para o **APK novo** gerado
desse mesmo commit. Use **só a conta de teste** e dados **sintéticos**. Nada aqui está verificado ainda.

## 0. Antes de começar (2 min)

1. Vercel → Deployments → Production: anote os 7 primeiros caracteres do commit.
2. APK: anote o ID do build EAS.
3. Ajustes → card **Conta**: confira que é a **conta de teste** (agora aparecem nome e e-mail; não
   anote o e-mail).
4. As rules publicadas têm `accountDeletions` (conferido em 22/12).

## 1. Web, no Chrome do celular

| # | Passo | Esperado |
|---|---|---|
| W1 | Abra Registrar, ligue o **modo avião**, salve uma medição manual sintética | Salva na hora, sem ficar preso em "salvando"; no Histórico aparece com **"Pendente de sincronização"** |
| W2 | Desligue o modo avião e espere alguns segundos | O "pendente" some e o Histórico tem **um** registro a mais, sem duplicar; apague-o |
| W3 | Fotografia: capture algo sem números (lente coberta) | Só a mensagem "Nenhum valor foi lido com segurança…", sem "Confira os valores abaixo." |
| W4 | Ajustes → Lembretes | Aviso fixo de que na Web não há lembretes por notificação |
| W5 | Olhe Registrar, Histórico e Ajustes | Rótulos e legendas maiores (16 px); nada cortado nem sobreposto |
| W6 | Abra a página, ligue o **modo avião** e só então toque em **Registrar por fotografia** pela primeira vez | Mensagem calma "Sem conexão para carregar o registro por fotografia…"; com a rede de volta, tocar de novo abre |
| W7 | Celular com fonte do sistema no máximo: Registrar com sistólica de 3 dígitos e o diálogo do PDF em "Personalizado" | Nada cortado de lado (X7) |

## 2. APK no Android

| # | Passo | Esperado |
|---|---|---|
| A1 | Voz: **negue** o microfone | Mensagem específica de permissão negada (não "interrompida"); registro manual acessível |
| A2 | Voz: permita, dite uma frase sintética, ligue o **modo avião**, confirme, e reative a rede **pela barra de notificações** | Sem "Tentativa de voz interrompida"; Histórico com **exatamente um** registro a mais; apague-o |
| A3 | Registro manual em modo avião | Igual a W1 e W2 |
| A3b | **Só em APK gerado depois da correção offline.** Em modo avião, salve uma medição manual sintética, remova o app dos recentes e abra-o de novo ainda em modo avião; depois reative a rede | Ainda sem rede, o Histórico mostra a medição com **"Pendente de sincronização"** (pode levar alguns segundos); com a rede, o "pendente" some e há **um** registro a mais, sem duplicar; apague-o |
| A3c | Em modo avião, salve uma medição sintética e toque em Ajustes → **Sair** | Aviso **"Há medições não enviadas"**; "Continuar no app" não sai. Reative a rede e apague a medição |
| A3d | **Só em APK com E-152.** Com duas medições sintéticas sincronizadas, ligue o modo avião, corrija uma, exclua a outra, remova o app dos recentes, reative a rede e abra-o | A correção volta logo ao Histórico como pendente; depois de reabrir, ela continua lá e a excluída **não** reaparece. Apague a que sobrou |
| A4 | Ajustes → Lembretes: salve um horário daqui a 15–30 min, ligue **Notificações** e conceda a permissão; toque em **Permitir avisos na hora certa** e permita o BP Tracker. Antes, apague as medições das últimas 2 horas: quem acabou de medir não recebe o aviso seguinte | Sem erro na tela; o botão abre a lista de alarmes do Android |
| A5 | Remova o app dos recentes (sem "Forçar parada") e espere o horário | Chega "Hora de medir sua pressão"; o **toque abre o formulário** |
| A5b | Agende outro horário para daqui a 15–30 min, salve uma medição sintética e espere | O aviso **não** chega. Apague a medição |
| A5c | Em Ajustes, ligue **Avisar de novo** e agende um horário para daqui a 15 min, sem medição nas últimas 2 horas. Não registre nada | Dois avisos: no horário e 30 minutos depois. Desligue no fim |
| A5d | Com um lembrete na barra de notificações, abra o app **pelo ícone** e salve uma medição sintética | O lembrete sai da barra e a medição fica com a hora em que foi salva. Apague a medição |
| A6 | Configurações do Android → fonte no máximo; abra Registrar e Ajustes | Textos legíveis, botões alcançáveis rolando, nada cortado de lado |
| A7 | Olhe as telas principais com a fonte normal | Tudo um pouco **mais espaçoso** que no APK anterior (cerca de 14%, X8) e igual à Web; nada sobreposto |
| A8 | Em Ajustes, toque em **Como usar o app**, depois em **Pular apresentação** e então no **Voltar** do Android | Volta para fora do app ou para a tela anterior, **sem** reabrir as boas-vindas (Y4) |
| A9 | Histórico: toque numa linha sem observação; exportar CSV com a fonte no máximo | A linha responde ao toque; o diálogo do CSV rola e o "Cancelar" fica alcançável (Y5) |
| A10 | **Só em APK com E-151.** Com duas medições sintéticas, abra uma no Histórico, mude a sistólica e toque em **Cancelar**; abra a outra e mude **Horário da medição** | A segunda abre com os **próprios** valores; o Android pede o dia e depois a hora; salvar volta ao Histórico com a hora nova. Apague as duas |

## 2b. Voz Web no computador (Chrome), se tiver o PC à mão

| # | Passo | Esperado |
|---|---|---|
| P1 | Num perfil do Chrome que **ainda não deu** permissão de microfone ao site, toque em **Começar a falar** e permita | A escuta começa normalmente; o pedido de permissão **não** cancela a fala (X9) |
| P2 | Durante a escuta, clique em outra janela (com a aba ainda visível) | A escuta é encerrada com "Tentativa cancelada. Nenhuma medição foi salva." |

## 3. Exclusão de conta (por último)

Use uma conta de teste que pode ser apagada. Depois, entrar de novo com o mesmo Google cria uma conta
nova, vazia.

| # | Passo | Esperado |
|---|---|---|
| E1 | Crie 2 medições sintéticas, com horário de **mais de 2 horas atrás** (senão o aviso já não tocaria), e agende um lembrete (APK) | — |
| E2 | Ajustes → **Excluir minha conta** → as duas confirmações | Diálogo "Excluindo conta" e depois "Conta excluída" |
| E3 | Console do Firebase → Firestore | `users/{uid}` (com medições e aparelhos) **não existe**; existe `accountDeletions/{uid}` vazio |
| E4 | Espere o horário do lembrete agendado em E1 | O lembrete **não** chega |
| E5 | Se aparecer "Exclusão pendente" em algum momento | Anote a mensagem exata e toque em **Tentar novamente** |

## 4. Fora deste roteiro

- Crashlytics (X5): exige provocar erros no app; fica como limite declarado.
- Sem dados reais, sem e-mail, sem prints com dados pessoais.

## Devolução

Uma linha por passo: `W1 | ok/falhou | mensagem exibida ou — | observação curta`, mais o commit da Web
e o ID do build do APK.
