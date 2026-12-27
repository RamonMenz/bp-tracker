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

## 2. APK no Android: o que só o celular mostra

Revisto em 27/12/2026 para o próximo APK, o primeiro com D-081 a D-090. São cerca de 25 minutos de uso, mais a
espera dos lembretes. Instale o APK novo **por cima** do atual, sem desinstalar. Os passos que o emulador já
confere foram para a seção 2a, com os mesmos códigos.

| # | Passo | Esperado |
|---|---|---|
| B1 | Abra o app logo depois de instalar por cima | Continua na conta, com o Histórico e os horários de lembrete de antes |
| B2 | Ajustes → Lembretes: ligue as notificações, toque em **Permitir avisos na hora certa** e permita o Aferi. Volte ao app | O botão some. Não há mais "Salvar horários": cada mudança vale na hora |
| B3 | Marque um horário para daqui a 15–30 min, **apague as medições das últimas 2 horas**, remova o app dos recentes (sem "Forçar parada") e bloqueie a tela | "Hora de medir sua pressão" chega no horário, e o toque abre o formulário com o teclado. Anote o atraso, se houver |
| B4 | Deixe os três horários normais ligados por **dois dias**, usando o celular como sempre | Todos chegam, inclusive o da manhã. Se algum faltar, anote qual e se o celular estava em economia de bateria |
| B5 | Bloqueie as notificações do Aferi nas configurações do Android e abra o app; depois toque no botão do aviso e libere | Registrar avisa que os lembretes não vão tocar, e o aviso some depois de liberar |
| B6 | Com o **seu teclado**, digite sistólica e diastólica numa medição e na segunda medição | O botão de salvar aparece acima do teclado |
| B7 | Num lugar de sinal ruim (elevador, garagem), abra o app e salve uma medição sintética | Abre em segundos e salva na hora; a medição sobe sozinha depois, uma vez só. Apague-a |
| B8 | Histórico → **Gerar relatório PDF**, últimos 30 dias, e compartilhe com um app que você usa | Fica pronto em segundos e abre certo no outro app |
| B9 | Troque o tema em Ajustes algumas vezes | O relógio do Android continua legível. Anote se houver piscada |
| B10 | Ligue o **TalkBack**; digite `12` na sistólica e feche o teclado. Depois registre `120` por `80` | O erro é falado; a medição é lida como "120 por 80" |
| A1 | Voz: **negue** o microfone | Mensagem específica de permissão negada (não "interrompida"); registro manual acessível |
| A2 | Voz: permita, dite uma frase sintética, ligue o **modo avião**, confirme, e reative a rede **pela barra de notificações** | Sem "Tentativa de voz interrompida"; Histórico com **exatamente um** registro a mais; apague-o |
| A3d | Com duas medições sintéticas sincronizadas, ligue o modo avião, corrija uma, exclua a outra, remova o app dos recentes, reative a rede e abra-o | A correção volta logo ao Histórico como pendente; depois de reabrir, ela continua lá e a excluída **não** reaparece. Apague a que sobrou |
| A6 | Fonte do Android no máximo; abra Registrar e Ajustes, também com o teclado aberto | Textos legíveis, botões alcançáveis rolando, nada cortado de lado |

## 2a. Já conferido no emulador: só se sobrar tempo

Estes passos rodam sozinhos nos Androids 10 e 14 (`tools/e2e-android`). Repeti-los no celular ajuda, mas não é
prioridade.

| # | O que confere |
|---|---|
| A3, A3b | Medição em modo avião continua pendente depois de fechar o app e sobe uma única vez |
| A4, A5 | O lembrete chega com o app fechado e abre o formulário (no celular, B2 e B3) |
| A5b, A5c, A5d | Quem acabou de medir não é avisado; **Avisar de novo** entra na agenda para meia hora depois (o emulador confere a agenda, não o toque); o lembrete já atendido sai da barra |
| A7 | Relógio e botões do sistema em todas as telas, nos dois temas |
| A8 | Voltar não reabre a apresentação |
| A9 | CSV e PDF chegam ao compartilhamento com as medições certas |
| A10 | A hora de uma medição pode ser corrigida, e reabrir a edição não traz o que foi digitado antes. Abrir **outra** medição em seguida só foi conferido na Web |

Falta só no celular, fora dos passos acima: **A3c**. Em modo avião, salve uma medição sintética e toque em Ajustes →
**Sair**. Deve aparecer **"Há medições não enviadas"**, e "Continuar no app" não sai. Reative a rede e apague a medição.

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
