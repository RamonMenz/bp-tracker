# Glossário do Aferi

Termos técnicos que aparecem no relatório e no código, explicados para quem não é da área. As definições dizem o que cada termo significa **neste projeto**. Para uma visão geral, leia [O Aferi em linguagem simples](aferi-em-linguagem-simples.md).

| Termo | O que significa |
|---|---|
| **Agente de IA** | Programa de inteligência artificial que executa tarefas, como escrever e revisar código, a partir de instruções. Neste projeto foram usados dois, o Claude Code e o Codex, sob a direção do autor. |
| **Ajuste e avaliação** | Ajuste é a etapa em que se melhora um método olhando os exemplos. Avaliação é a prova com exemplos separados; acertar os exemplos do ajuste não prova que o método funciona com outros. |
| **APK** | Arquivo de instalação de um aplicativo no Android. O projeto usou um APK de teste, instalado diretamente no celular, sem passar pela loja. |
| **App Check** | Serviço do Firebase que ajuda a confirmar que um pedido vem do aplicativo verdadeiro. No Aferi, a exigência dessa confirmação não estava ligada na entrega. |
| **Backend** | Parte de um sistema que roda em servidores, longe da tela do usuário. No Aferi, ela é pequena, porque o aplicativo conversa direto com o banco de dados. |
| **Branch** | Cópia paralela do código, onde se trabalha sem mexer na versão principal. Depois de revisada, ela pode ser juntada às outras. |
| **Build** | Processo que transforma o código em um aplicativo pronto para instalar ou publicar. A palavra também indica o resultado desse processo. |
| **Campo** | Cada número que o aplicativo tenta preencher: sistólica, diastólica ou pulso. Uma fotografia do visor tem, portanto, três campos. |
| **CEP (comitê de ética em pesquisa)** | Grupo que analisa pesquisas com pessoas para proteger os participantes. Não confundir com o código postal. |
| **CI (integração contínua)** | Conferência automática que roda a cada mudança no código. Se um teste falha, o problema aparece antes de a mudança ser aceita. |
| **Classificação da pressão** | Faixa em que o aplicativo coloca cada medição, como "normal" ou "elevada". É uma informação de apoio, não um diagnóstico. |
| **Cloud Functions (Functions)** | Pequenos programas que rodam nos servidores do Google quando algo acontece. No Aferi, foram escritos para lembretes e exclusão de conta, mas não estavam ativos na versão entregue. |
| **Códigos D-, E-, M- e Q-** | Etiquetas do registro do projeto: decisões (D), evidências (E), marcos (M) e pendências (Q). Servem para achar a origem de cada afirmação. A letra P com três números indica um trecho do TAP. |
| **Commit** | Registro de um conjunto de mudanças no código, com data, autor e descrição. Cada um tem um código próprio, que permite saber qual versão foi testada. |
| **Consenso de hipóteses** | Regra da voz: o celular ou o navegador pode sugerir várias versões do que ouviu, e o aplicativo só aceita os números se todas levarem ao mesmo resultado. Se houver divergência, ele não preenche nada. |
| **Crashlytics e Sentry** | Serviços que avisam o desenvolvedor quando o aplicativo falha: o primeiro no Android, o segundo na Web. O projeto limitou o que é enviado a eles para reduzir o risco de vazar dados de saúde. |
| **Critério de aceite** | Condição combinada antes, que diz quando uma função pode ser considerada pronta. Exemplo: cancelar não pode salvar nada. |
| **CSV** | Arquivo de tabela simples, que abre em programas de planilha. O Aferi já exportava as medições nesse formato. |
| **Demonstrado** | Nível de evidência: a função foi usada de verdade em um aparelho ou navegador, segundo o relato do autor. É menos do que "validado". |
| **Diastólica** | O número menor da pressão, chamado de "mínima". Em 120 por 80, é o 80. |
| **Dublê (simulação)** | Peça falsa usada em testes automáticos no lugar da verdadeira, como um microfone simulado. É útil, mas não substitui o teste em um aparelho real. |
| **Errado-válido** | Número errado que o aplicativo mostra como se fosse uma leitura boa. É o erro mais perigoso, porque a pessoa pode não perceber. |
| **Expo e React Native** | Ferramentas usadas para criar o aplicativo Android e a versão para navegador com o mesmo código. |
| **Falso positivo** | Resultado que aparece quando não deveria existir. Na fotografia, seria ler um número com o aparelho de pressão desligado. |
| **Firebase** | Conjunto de serviços do Google para aplicativos. O Aferi o usa para login e para guardar as medições. |
| **Firestore** | Banco de dados na internet, parte do Firebase, onde ficam as medições. Permite registrar sem conexão e enviar depois, quando a rede volta. |
| **Flag** | Chave de liga e desliga no código, que mostra ou esconde uma função. A voz e a fotografia ficam atrás de flags porque ainda estão em teste. |
| **Gabarito** | Tem dois sentidos no projeto. Pode ser a lista de respostas certas usada para conferir um teste, ou o desenho que indica onde ficam os números no visor de cada modelo de aparelho. |
| **Guardrail** | Regra de proteção que o aplicativo não pode quebrar, como nunca salvar uma leitura sem confirmação. |
| **H-seg** | Método criado no projeto para ler o visor: verifica quais traços de cada número estão acesos. Foi reprovado no teste ao vivo por mostrar um número errado e continua experimental. |
| **Homologação** | Fase de testes antes de liberar uma função como pronta. Neste projeto, ela foi feita no próprio site em uso, o que o relatório declara como uma limitação. |
| **Intervalo de confiança** | Faixa em que o valor real provavelmente está, calculada a partir de um teste. Quanto menor o teste, mais larga a faixa. |
| **Legado** | O que já existia no aplicativo antes deste ciclo de trabalho, como o registro manual e o histórico. |
| **Leitor de tela** | Programa que lê em voz alta o que está na tela, usado por pessoas cegas ou com baixa visão. No Android, o mais conhecido é o TalkBack. |
| **LGPD** | Lei Geral de Proteção de Dados, a lei brasileira sobre o uso de dados pessoais. Ela trata dados de saúde como sensíveis, com proteção maior. |
| **Luz de apoio** | Uso da luz do próprio celular para iluminar o visor na hora da fotografia. Foi testada em poucas fotos, sem resultado conclusivo. |
| **ML Kit** | Programa do Google que lê texto em imagens no próprio celular. Nos testes do projeto, leu números impressos comuns, mas não os de sete segmentos. |
| **Notificação push** | Aviso enviado por um servidor pela internet até o aparelho. É diferente da notificação local, que o próprio celular programa. |
| **OCR** | Leitura automática de texto em imagens; a sigla vem do inglês para "reconhecimento óptico de caracteres". É o que transforma a foto de um documento em texto. |
| **Offline** | Sem conexão com a internet. |
| **Par SIS/DIA** | A sistólica e a diastólica da mesma medição. O par só conta como certo quando os dois números estão corretos. |
| **Parser** | Parte do código que transforma texto em dados. No Aferi, converte a frase "doze por oito" nos números 120 e 80. |
| **PoC (prova de conceito)** | Versão mínima feita só para descobrir se uma ideia é viável. Não é um produto pronto. |
| **Pré-registro** | Escrever as regras e o critério de sucesso antes de fazer o teste. Evita mudar a regra depois de ver o resultado. |
| **Produção** | A versão do aplicativo que está no ar, em uso real. |
| **Pull request (PR)** | Pedido para juntar uma mudança ao código do projeto. Permite revisar e testar antes de aceitar. |
| **Reconhecimento local** | Leitura da fala ou da imagem feita no próprio aparelho, sem depender de um serviço na internet. Isso favorece a privacidade, mas não prova, sozinho, que nada é guardado ou enviado. |
| **Regressão** | Teste que confere se uma mudança nova não estragou o que já funcionava. |
| **Repositório** | Local onde ficam o código, os documentos e o histórico de mudanças do projeto. |
| **Rules (regras de segurança)** | Regras do banco de dados que definem quem pode ler e gravar cada informação. No Aferi, impedem que uma conta veja as medições de outra. |
| **SDD (desenvolvimento dirigido por especificação)** | Forma de trabalho em que as regras e os critérios são escritos antes do código. O projeto a adotou a partir do fim de outubro de 2026. |
| **SDK** | Pacote de código pronto, fornecido por outra empresa, para usar um serviço dentro do aplicativo. |
| **Sete segmentos** | Forma de mostrar números com até sete traços acesos ou apagados, como em relógios digitais. É comum em aparelhos de pressão e difícil para programas comuns de leitura de texto. |
| **Sincronização** | Envio ao banco de dados do que foi registrado sem conexão. Enquanto ela não acontece, a medição fica pendente. |
| **Sistólica** | O número maior da pressão, chamado de "máxima". Em 120 por 80, é o 120. |
| **Spec (especificação)** | Documento que descreve como uma função deve se comportar e como saber se está pronta. |
| **Staging e main** | As duas linhas principais do código. A primeira reúne as mudanças em preparação; a segunda alimenta a versão publicada. |
| **STT** | Transformação de fala em texto; a sigla vem do inglês *speech to text*. |
| **TAP (Termo de Abertura do Projeto)** | Documento inicial que define objetivos, entregas, prazos e limites do projeto. |
| **Tesseract.js** | Programa gratuito de leitura de texto em imagens que roda no navegador. Nos testes do projeto, não conseguiu ler os números do visor. |
| **Validado e validado pelo autor** | "Validado" exige cumprir todos os critérios combinados, com as provas pedidas. "Validado pelo autor" é um nível menor: o autor usou a função com dados reais e conferiu os resultados. |
| **WCAG** | Conjunto internacional de recomendações para tornar sites e aplicativos acessíveis, por exemplo com contraste suficiente entre texto e fundo. O projeto se orienta por elas, mas não declara cumprir todas. |
| **Web** | No projeto, a versão do Aferi que abre no navegador, sem instalar pela loja. |
| **Whisper** | Modelo de inteligência artificial que transforma fala em texto. O projeto planejou usá-lo como comparação, mas esse teste não foi feito. |
