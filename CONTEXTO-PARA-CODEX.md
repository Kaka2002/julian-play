## Confirmação de renovação pelo robô no histórico — versão 1.4.42

- O histórico exibe “Enviar pelo robô” para confirmações não enviadas de pagamentos aprovados manualmente pelo Financeiro. A ação reutiliza a mensagem de renovação e o WhatsApp conectado à instalação, marca a confirmação como enviada após o retorno do serviço de envio e bloqueia envios simultâneos do mesmo pagamento no processo do painel.
- Impacto: painel administrador, comerciais no servidor e instalação local. Painel Mestre sem mudança. Preserva baixa, pagamentos, contratos, vencimentos, base de dados, anexos, configurações, sessões e backups. Sem migração. Após o deploy, o operador aciona o botão no pagamento desejado.
- Validacao integral: 268 testes internos e 27 de navegador aprovados com Node 20.20.2 em copia isolada. Sintaxe e git diff --check aprovados. Comprovante DPAPI emitido por 48 horas para o candidato validado. Pacote interno com assinatura Ed25519 verificada e ZIP externo de 23 arquivos conferido (SHA-256 160cd3439e48c73eefddf151621b2b691a74c464d10672005fadc9061450a6cd). Deploy pendente. Nenhum envio real.

## Confirmação WhatsApp após baixa manual de pendência — versão 1.4.41

- Ao confirmar no Financeiro uma cobrança manual ou um comprovante PIX recebido pelo WhatsApp, o sistema registra a renovação no histórico existente e tenta enviar a confirmação pelo WhatsApp conectado. Se o WhatsApp estiver desconectado ou ocorrer falha, a renovação continua registrada como não enviada.
- O histórico do cliente permite preparar uma confirmação manual para pagamentos aprovados por essas pendências. O link abre a conversa com o texto pronto para revisão e envio, usando o pagamento já existente. O operador marca a mensagem como enviada depois de enviá-la.
- Impacto: painel administrador, clientes comerciais no servidor e instalação local. Painel Mestre sem mudança. Pagamentos, contratos, vencimentos, anexos, configurações, sessões e backups são preservados. Sem migração.
- Validação: 267 testes internos e 27 testes de navegador aprovados. Sintaxe e git diff --check aprovados. npm run test:entrega aprovado em cópia isolada com Node 20.20.2: 267 testes internos e 27 testes de navegador. Artefatos finais gerados e conferidos. Nenhum envio real foi feito durante o desenvolvimento.

## Dashboard com três vencimentos por página — versão 1.4.40

- A lista de próximos vencimentos usa sempre três clientes por página, independente da altura da janela; o conteúdo pode exigir rolagem. O botão existente “Voltar ao topo” continua visível em páginas longas após rolar e retorna suavemente ao início.
- Impacto: painel administrador, comerciais no servidor e instalação local; Painel Mestre sem mudança. Nenhuma alteração a dados, configurações, sessões, backups ou integração Lume. Sem migração ou ação manual.
- Validação: `npm run test:entrega` aprovado em cópia isolada com Node 20.20.2: 267/267 testes internos e 27/27 testes de navegador. Sintaxe e `git diff --check` aprovados. Pacote de instalação compilado; ZIP externo com 23 arquivos conferido, SHA-256 `582daedfcb6c2a1f32c5914edec31dce4b9a76145b04a05ad1380e2159b9bf66`. Publicação em produção pendente.

## Comprovantes PIX explícitos e mídias de suporte — versão 1.4.39

- Imagens e PDFs só entram no fluxo de comprovante quando acompanhados por legenda que identifica explicitamente comprovante PIX (ou `assinatura <id>` na escolha de contrato ambígua). Fotos e vídeos de suporte não abrem cobrança. Legendas de suporte seguem para o atendimento comercial normal; mídia sem legenda é ignorada.
- As instruções de pagamento agora pedem a legenda `Comprovante PIX`. O horário técnico do banco permanece em UTC; a data desta cobrança específica foi confirmada no banco como 10:44 UTC, ou 07:44 em Brasília, coincidindo com a mensagem da conversa.
- Impacto: Painel Mestre sem mudança; administrador, clientes comerciais no servidor e instalação local passam a filtrar comprovantes por intenção explícita. Lume sem alteração. Dados, contratos, vencimentos, pagamentos válidos, configurações, sessões e backups são preservados. Sem migração ou envio automático.
- A cobrança falsa de R$ 35 identificada pela referência no atendimento foi confirmada visualmente como a foto da TV congelada, recebida às 07:44. A cobrança e a nota automática foram removidas após backup verificado do banco e do anexo; o evento original permanece e foi acrescentada auditoria da limpeza. Backup salvo em `D:\JulianPlayDados\admin\backups\falso-pix-tv-2026-12-03T11-14-26-765Z`.
- Validação concluída em cópia isolada com Node 20.20.2: 
pm ci`, 267/267 testes internos e 27/27 testes de navegador aprovados. Comprovante de validação local protegido por DPAPI gerado, válido por 48 horas para estas fontes e este Node; validado contra a cópia limpa versionada, então o deploy deve reutilizá-lo sem repetir testes. Deploy oficial concluído em 03/12/2026 pelo `deploy.ps1`, commit de código `8efc1695d8df054b26ead6f8ba54d2ac7af72d1a`. Os backups verificados antes da atualização foram `D:\\JulianPlayDados\\admin\\backups\\antes-atualizar-20261203-093821.db`, `D:\\JulianPlayDados\\master\\backups\\master-antes-atualizar-20261203-093821.db` e `D:\\JulianPlayDados\\clientes\\amplaytv\\backups\\antes-atualizar-20261203-093821.db`. Prontidão confirmada para os dois processos e PM2 salvo; Painel administrador confirmado no navegador em 1.4.39. O Painel Mestre foi confirmado logado em 1.4.39; indica WhatsApp conectado e zero PIX pendentes. A instalação separada AMPLAYTV continua offline e com licença vencida; não foi alterada por esta entrega. Nenhuma CI foi acionada e o Lume não foi alterado. Pacote 1.4.39 gerado, manifesto Ed25519 válido e hash SHA-256 conferido (`fa2ae52ef5b51228c1ade14eccfedd5b3230144136f1e68d94d121280c25dfe5`); ZIP externo regenerado após o deploy; SHA-256 conferido (`1e5ceb03b52202493c987e8038c11c76161b7087b1272f7ec8198441c08408e7`).

## Central de Pendências sem falhas comuns de envio — versão 1.4.38

- A Central de Pendências deixa de listar mensagens da fila com status `falhou`. Envios `incertos` continuam visíveis para revisão manual, pois pode não ser possível determinar se chegaram ao destinatário.
- Impacto: Painel Mestre sem alteração; painel administrador, instalações comerciais provisionadas e instalação local deixam de receber esses avisos repetitivos na Central. Integração Lume não alterada.
- Dados preservados: registros da fila, bancos, configurações, DATA_DIR/DB_PATH, sessões WhatsApp e backups; não há migração, exclusão ou envio de mensagens.
- Validação: candidato completo em cópia isolada com Node 20.20.2 passou em 266 testes internos e 27 testes de navegador. O pacote interno 1.4.38 e o ZIP externo foram gerados e conferidos (23 entradas); hashes conferidos. Produção mostrou 1.4.38 em 02/12/2026. Depois do deploy, não há ação manual: falhas `falhou` deixam de aparecer e os registros permanecem no banco.

## Resposta humanizada e digitação em contatos LID — versão 1.4.26

- Em mensagens recebidas como LID, o atendimento inicia o estado “digitando…” antes de resolver a associação LID/telefone. A associação usa o vínculo real fornecido pelo WhatsApp Web, fica limitada a 5 segundos e é reutilizada durante o processamento da mesma mensagem. O estado de digitação é renovado a cada 20 segundos durante esperas maiores; se o estado não puder iniciar, o robô não simula uma espera silenciosa.
- O assistente de gestão recebe a mesma associação validada, sem consultas reversas sem limite. Não usa o identificador interno LID como telefone.
- Impacto: Painel Mestre sem mudança de fluxo; instalação administradora e clientes comerciais provisionados no servidor usam o fluxo atualizado; instalação local recebe o mesmo código no pacote. Lume continua opt-in e compartilha o sender da instalação administradora; esta alteração não cria outra sessão ou fila.
- Dados preservados: bancos, configurações, DATA_DIR/DB_PATH, sessões WhatsApp, backups e processos existentes. Sem migração, seed ou alteração de configuração inicial.
- Validação nesta entrega: 
pm run test:entrega` passou com 264/264 testes internos e 26/26 testes de navegador no checkout local; a cópia limpa usada pelo deploy passou 263/263 testes internos, pois duas alterações de Lume preexistentes foram guardadas e não incluídas. Workflow `Validacao do Julian Play` #324 aprovado. Deploy do commit `d0096c0d` concluído na versão 1.4.26; os painéis Mestre e administrador confirmaram `/ready` HTTP 200. O processo verificou backups de banco para administrador, Mestre e AMPLAYTV e recriou o pacote e ZIP externo (23 entradas, SHA-256 conferido). O stash temporário de Lume foi restaurado sem alterações. Falta validar em aparelho real um comando comercial e um comando de gestão; nenhum envio de teste real foi feito nesta entrega.

## Confirmações WhatsApp de contratos Lume — versão 1.4.25

- A instalação administradora passa a aceitar os avisos cifrados de teste grátis e de contrato de servidor. Teste: resumo após cadastro; Pix: somente depois da aprovação. A mensagem informa nome, DNS, código, plano, limite e validade sem enviar chave de renovação. A conta conectada continua presa ao sender autorizado; os perfis comercial e local não consultam a fila.
- O painel do Lume pode enfileirar uma nova confirmação de um teste ativo para um número confirmado pelo administrador, sem renovar nem alterar a licença. O payload fica cifrado até resultado terminal, é removido após envio/resultado final e expira depois de 30 dias sem processamento. Sem migração ou dados pessoais novos no banco.
- A mensagem foi ajustada no código: “Código do servidor”, acentos, suporte por e-mail, sem link wa.me e sem menção à chave de renovação. O consumidor passou 9/9 testes focados. Validação integral oficial aprovada: 261/261 testes internos e 26/26 E2E; comprovante local DPAPI emitido e válido por 48 horas para as fontes e Node atuais. A alteração ainda não foi enviada à CI nem implantada em produção; nenhum processo do robô ou dados reais foi tocado. `/ready` do administrador (10001) e do Mestre (9000) respondeu HTTP 200 durante a validação.

## Assinatura do manifesto do pacote na versão 1.3.48

- O gerador do pacote agora aceita `LICENSE_PRIVATE_KEY_PATH` ou `licenseSigningPrivateKeyPath` no arquivo local ignorado `.julian-master-install.json`. O caminho aponta para um PEM Ed25519 armazenado fora do repositório; a chave não é copiada para o pacote, manifesto, Git ou documentação.
- A instalação atual usa o arquivo protegido já existente em `C:\JulianPlayMaster\license-private-key.pem`. Sua chave pública corresponde à pública distribuída em `config/license-public-key.pem`; a chave não foi criada, substituída ou rotacionada.
- O manifesto externo passa a registrar hash, tamanho, data e assinatura Ed25519. Ele é um artefato gerado e fica fora do Git, como o ZIP. A instalação e a atualização local verificam somente a chave pública distribuída. Painel Mestre, administrador, clientes comerciais e instalação local preservam bancos, configurações, sessões, backups e isolamento de dados; não há migração ou seed.
- Validação: teste isolado gera e verifica assinatura a partir de um caminho protegido temporário. Ainda é necessário gerar o pacote oficial após o deploy para produzir o manifesto assinado.

## Isolamento de falha do Assistente WhatsApp na versão 1.3.49

- Se uma consulta ou resposta do Assistente de gestão falhar, o processamento segue para o atendimento comercial normal. O assistente continua opcional e não pode suspender respostas, campanhas ou avisos automáticos.
- Afeta administrador, comerciais no servidor e instalações locais; Painel Mestre inalterado. Não altera bancos, configurações, sessões, backups ou DATA_DIR. Após atualização, retomar a sessão do WhatsApp somente se ela estiver desconectada.

## Resposta para contatos LID na versão 1.3.50

- Quando o WhatsApp Web identifica uma conversa pelo LID interno, o robô resolve primeiro o número real do contato e envia a resposta por `@c.us`. O LID permanece como alternativa quando a resolução não estiver disponível. Isso evita falhas dos getters internos do WhatsApp Web durante respostas automáticas.
- A mesma resolução é aplicada ao número autorizado do Assistente de gestão. Assim, a autorização cadastrada com DDI, DDD e número continua válida mesmo quando a mensagem chegar como LID.
- Afeta administrador, comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, configurações, sessões, backups e DATA_DIR são preservados. Não há migração, seed ou ação manual de dados.

## Assistente e digitação para contatos LID na versão 1.3.51

- O Assistente de gestão compara o LID recebido com a resolução feita pelo WhatsApp para cada número autorizado. Assim, o número cadastrado com DDI e DDD é reconhecido mesmo quando o WhatsApp não expõe o telefone na mensagem recebida.
- A simulação de digitação tenta a conversa original e, se ela for um LID que não oferece chat, usa a conversa resolvida pelo telefone real antes de enviar a resposta. Uma falha nessa simulação continua sem bloquear a resposta comercial.
- Afeta administrador, comerciais no servidor e instalações locais; Painel Mestre inalterado. Preserva bancos, configurações, sessões, backups e DATA_DIR; não há migração, seed ou ação manual de dados.

## Conferência de comprovantes pelo Assistente na versão 1.3.52

- O Assistente lista comprovantes aguardando conferência e exige prévia seguida de confirmação dentro de dez minutos para renovar. A pessoa responsável continua conferindo valor e transação no banco antes da ação; a renovação usa o serviço financeiro existente e fica auditada.

## Separação do robô comercial e da gestão na versão 1.3.53

- Um WhatsApp autorizado pode continuar testando e usando o robô comercial. Mensagens normais, como `menu`, `bom dia`, opções e demais palavras-chave configuradas, não são interceptadas pelo Assistente de gestão.
- O Assistente de gestão responde somente quando o comando contiver `gestão` no início ou no fim: `gestão resumo do mês`, `vencimentos hoje gestão`, `gestão consultar cliente Ana` e `menu gestão`. A confirmação assistida de comprovante também exige `GESTÃO CONFIRMAR <número>`.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed ou ação manual de dados. Validado com sintaxe, testes dedicados e verificação de diff.

## Comandos exclusivos da gestão sem prefixo na versão 1.3.54

- As consultas que não fazem parte do atendimento comercial podem ser enviadas diretamente pelo número autorizado: `resumo do mês`, `vencimentos hoje`, `vencimentos amanhã`, `consultar cliente <nome ou telefone>`, `comprovantes pendentes` e as confirmações assistidas de comprovante.
- `menu` e demais palavras do robô comercial continuam exclusivas desse robô. Para consultar a ajuda administrativa, usar `menu gestão`; o prefixo ou sufixo `gestão` continua aceito para qualquer consulta caso a pessoa queira identificá-la explicitamente.
- A tela `Manutenção > Configuração do robô` mantém a lista desses comandos e das duas etapas de confirmação de comprovante como lembrete operacional.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed ou ação manual de dados. Validado com sintaxe, testes dedicados e verificação de diff.

## Indicador de digitação para LID na versão 1.3.55

- Antes de responder, o robô envia o estado visual de “digitando…” diretamente ao identificador real da conversa. Quando a mensagem chega por LID, a resolução usa a associação LID/telefone do WhatsApp Web e não reutiliza o número interno do LID como se fosse telefone.
- A mesma espera configurada em Manutenção é aplicada às respostas do Assistente de gestão. Se o WhatsApp recusar o estado visual, a resposta continua sendo enviada, sem bloquear atendimento, cobranças ou avisos.
- A regra é permanente em `AGENTS.md` e possui teste de regressão. Mudanças futuras no WhatsApp devem validar `menu` e um comando da gestão em aparelho real antes da entrega.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed ou ação manual de dados.

## Entendimento local ampliado do Assistente na versão 1.3.56

- Sem usar API, modelo externo ou chave adicional, o Assistente reconhece perguntas naturais equivalentes às consultas permitidas, como `quanto recebi este mês?`, `quais clientes vencem hoje?` e `situação do cliente Ana`.
- O entendimento local só direciona para as consultas já existentes: resumo financeiro, vencimentos, cliente e comprovantes. Não cria cobranças, não confirma pagamentos sem as duas etapas já previstas e não altera o atendimento comercial, incluindo `menu`.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed, custo externo ou ação manual de dados.

## Preservação do robô comercial após resposta da gestão na versão 1.3.57

- Mensagens enviadas pelo Assistente de gestão e reenviadas pelo WhatsApp Web sem ID completo são reconhecidas pelo texto recentemente registrado pelo robô. Elas não são classificadas como atendimento humano e não pausam a conversa comercial.
- Assim, depois de uma consulta administrativa, `menu`, `boa tarde` e as demais palavras do robô comercial voltam a funcionar imediatamente para o mesmo número autorizado.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed ou ação manual de dados.

## Carteira e contexto de cliente pelo Assistente na versão 1.3.58

- O Assistente sem custo externo responde `clientes vencidos`, `quem vence nos próximos 3 dias?` e `quanto tenho para receber?`. O total a receber é uma projeção dos valores atuais dos contratos vencidos e deixa isso explícito na mensagem; não substitui conferência bancária.
- Depois de consultar um cliente, o número autorizado pode perguntar `ele está em dia?`, `quando vence?` ou `qual plano?` por até trinta minutos. O contexto é exclusivo daquele número e não é persistido no banco.
- A tela Manutenção lista os comandos e lembretes atualizados. Não há cobrança automática, criação de pagamento, alteração de cliente, API externa ou custo adicional.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed ou ação manual de dados.

## Radar diário do Assistente na versão 1.3.59

- A consulta `o que preciso resolver hoje?` organiza recebimentos confirmados do dia, comprovantes aguardando conferência, clientes vencidos, vencimentos de hoje e dos próximos três dias. Ela apresenta até três prioridades de cada grupo, somente para orientar a operação. A leitura dos clientes não atualiza status automaticamente.
- O radar não envia cobranças, não confirma comprovantes, não cria pagamentos e não altera dados. Os valores recebidos e os comprovantes ainda exigem a conferência bancária humana antes de qualquer ação.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed, API externa, custo adicional ou ação manual de dados. Validação: sintaxe, testes do Assistente, suíte interna, verificação de diff e pacote oficial.

## Prioridades do dia no Dashboard na versão 1.3.60

- O Dashboard administrativo mostra até cinco pendências ordenadas por prioridade e oferece acesso direto à área responsável ou à Central de Pendências. A fonte é a central operacional existente, incluindo saúde do WhatsApp e do sistema.
- O painel não conclui, exclui, envia mensagens nem altera cadastros: o botão somente abre a tela apropriada para revisão humana.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed, API externa, custo adicional ou ação manual de dados. Validação: sintaxe, teste do Dashboard, suíte interna, verificação de diff e pacote oficial.

## Paginação das prioridades no Dashboard na versão 1.3.61

- O bloco Prioridades do dia mostra exatamente três registros por página e possui paginação própria. A página das prioridades preserva a página e a quantidade escolhidas para os vencimentos, evitando que o Dashboard cresça verticalmente quando houver muitas pendências. Registros técnicos de falha da fila de mensagens não são exibidos nesse bloco, pois não representam uma ação administrativa do operador. A ordem do Dashboard é Campanha de indicação, Receita mensal, Clientes com Vencimento Próximo, aniversariantes quando houver e, por último, Prioridades do dia.
- A paginação continua somente leitura e mantém os mesmos links de revisão humana para cada item.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, backups, configurações e DATA_DIR são preservados; não há migração, seed, API externa, custo adicional ou ação manual de dados. Validação: sintaxe, teste do Dashboard, suíte interna, verificação de diff e pacote oficial.

## Programa de indicação com revisão manual na versão 1.3.62

- A campanha **Amizade que vale presente** passa a apresentar a nova regra: o cliente indica duas pessoas, cada indicada completa três mensalidades pagas e, somente depois da revisão humana, o indicador recebe três meses de crédito. O texto aparece em `Modelos` e continua personalizável pela instalação.
- A tela `Campanhas > Controlar indicações` registra o vínculo entre dois cadastros, acompanha pagamentos reais do indicado e mostra somente os benefícios prontos para revisão. O sistema nunca concede nem envia o benefício automaticamente. O botão de liberação credita três bônus sem enviar WhatsApp; o operador ainda define o vencimento e aplica o bônus na ficha do cliente quando necessário.
- A migração `2026-09-25-018-programa-indicacoes` cria a trilha de auditoria dos vínculos. O cadastro bloqueia indicação com o mesmo telefone ou MAC e preserva vínculos cancelados no histórico. Pagamentos de bônus não contam para a regra.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. A migração formal cria backup prévio, e bancos, sessões, configurações, backups e DATA_DIR existentes são preservados. Não há API externa, custo adicional ou mudança nos fluxos automáticos de WhatsApp/Telegram. Após atualizar, registrar as indicações já existentes uma única vez na nova tela. Validação: sintaxe, teste da regra, suíte interna, verificação de diff e pacote oficial.

## Modelos alternativos da campanha de indicação na versão 1.3.63

- A instalação passa a ter dois modelos de campanha: **Amizade que vale presente**, com a mensagem anterior, e **Indique e ganhe 3 meses**, com a regra aprovada de dois novos clientes, três meses ativos de cada um, benefício após conferência e sem acúmulo.
- Em `Modelos`, o operador escolhe qual texto será usado deixando-o como **Ativo**. Ativar um modelo de campanha desativa os demais automaticamente, portanto o disparo nunca mistura textos. O envio, a regra de elegibilidade, WhatsApp, Telegram e a revisão manual permanecem inalterados.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Não há migração, API externa, custo adicional ou alteração de dados operacionais. Validação: sintaxe, testes internos, diff e pacote oficial.

## Relatório semanal do Assistente na versão 1.3.64

- O WhatsApp autorizado para a gestão aceita `como foi a semana?`, `relatório semanal`, `resumo da semana`, `balanço da semana` e `fechamento da semana`. A resposta usa a semana atual, de segunda-feira até a data da consulta, e mostra recebimentos, rendimentos, despesas, saldo do período, comprovantes aguardando conferência, clientes vencidos e vencimentos dos próximos sete dias.
- A consulta lê apenas o banco da própria instalação. Ela não envia cobranças, confirma pagamentos, altera clientes, cria pendências ou interfere no robô comercial, campanhas, Telegram ou filas. A tela Manutenção passa a exibir o comando como lembrete operacional.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Bancos, sessões, configurações, backups e DATA_DIR existentes são preservados; não há migração, API externa, custo adicional ou ação manual além de atualizar e usar o comando. Validação: sintaxe dos JavaScripts, teste do Assistente, suíte interna, verificação de diff e pacote oficial.

## Implementado: envio manual ou pelo robô na versão 1.3.46

- A ficha oferece Preparar PIX manual ao lado de Enviar PIX pelo robô. Modelos também oferecem preparação manual, incluindo PIX quando previsto pelo modelo. A escolha é por ação; não muda os agendamentos existentes. Para operação exclusivamente manual, desligar envios proativos em Manutenção.
- A preparação independe da conexão WhatsApp, abre uma prévia com cópia de texto e link para conversa com mensagem preenchida. Abrir/copiar não registra entrega, nota de envio ou renovação. O usuário confirma o envio no próprio WhatsApp.
- PIX usa o provedor atual: Mercado Pago cria cobrança pelo serviço existente; PIX estático usa a configuração da instalação e requer conferência do comprovante. Cada preparação de PIX gera uma cobrança; não repetir a preparação para reenviar o mesmo texto. Não promete ausência de bloqueios.
- Afeta administrador, comercial no servidor e instalação local; Painel Mestre inalterado. Preserva bancos, configurações, sessões, backups e isolamento DATA_DIR. Sem migração, seed ou mudança de valores iniciais. Aplicar deploy/atualização; nenhuma ação manual de dados.
- Validação: sintaxe, testes de rotas e proteção de HTML, 173 testes internos e 11 testes de navegador aprovados; diff, geração oficial e teste de pacote limpo aprovados. Envio real depende de confirmação humana no aparelho; nenhum envio real é feito nos testes.

# Contexto permanente do projeto Julian Play

## Assistente de gestão por WhatsApp na versão 1.3.47

- O Assistente WhatsApp é opcional e começa desligado. Em `Manutenção > Configuração do robô`, a instalação informa os números autorizados com DDI, DDD e número; somente eles podem usar consultas administrativas.
- Nesta primeira etapa, os comandos `ajuda`, `resumo do mês`, `vencimentos hoje`, `vencimentos amanhã` e `consultar cliente <nome ou telefone>` respondem pelo WhatsApp. As consultas usam somente o banco da própria instalação e registram evento operacional.
- O assistente não cria pagamentos, cobranças, renovações, campanhas, notas ou alterações em clientes. Ele é interceptado antes do atendimento comercial, sem mudar seus gatilhos, filas, horários, respostas ou envios automáticos. Mensagens de números não autorizados continuam no fluxo existente.
- Afeta painel administrador, clientes comerciais e instalações locais; Painel Mestre inalterado. Preserva bancos, configurações existentes, backups, DATA_DIR e sessões. Não há migração, seed ou ação manual de dados após deploy; é necessário ativar e cadastrar os números autorizados para usar o recurso.
- Validação: sintaxe dos módulos alterados, testes específicos de autorização, consulta e não alteração de pagamentos, 175 testes internos e 11 testes de navegador aprovados, `git diff --check`, geração oficial e teste de instalação limpa aprovados. O manifesto permanece sem assinatura quando `LICENSE_PRIVATE_KEY` não está configurada.

Este arquivo fica no repositório para sobreviver à exclusão de
`C:\Users\carlo\.codex`. Uma nova sessão do Codex deve ler primeiro:

1. `AGENTS.md`;
2. este arquivo;
3. `git status` e os últimos commits antes de alterar qualquer coisa.

Não registrar aqui senhas, tokens, chaves PIX, cookies ou credenciais.

## Fonte de verdade operacional em 04/08/2026

O ambiente de produção atual e o procedimento de recuperação estão consolidados
em `docs/ESTADO-OPERACIONAL-ATUAL.md` e
`docs/RECUPERACAO-E-CONTINGENCIA.md`. Em caso de conflito, esses documentos
prevalecem sobre os marcos históricos abaixo. A produção está no computador
`Julianelli-CP`; o VPS antigo permanece parado e não deve receber deploy.

## Objetivo do sistema
- A versão de entrega atual é **1.3.45**. Em `Modelos > Marca do Painel`, a imagem lateral de fundo pode ser definida por URL ou enviada pelo botão `Procurar imagem de fundo`; ela é independente da logo e a imagem padrão continua em uso quando o campo fica vazio. Afeta painel administrador, comerciais e instalações locais; Painel Mestre inalterado.\r\n\r\n- A versão de entrega atual é **1.3.44**. Onde a privacidade financeira estiver ativada, valores ocultos passam a usar `R$ ***` e o botão exibe um olho fechado; ao revelar os valores, o botão exibe o olho aberto. A preferência continua exclusiva do navegador e os valores, cálculos, bancos e históricos não são alterados. Afeta painel administrador, comerciais e instalações locais; Painel Mestre inalterado.\r\n\r\n
- A versão de entrega atual é **1.3.43**. A sincronização do Mercado Pago inicializa e agenda automaticamente o Relatório de Liberações diário pela API oficial quando o Access Token já estiver configurado. Quando o arquivo fica pronto, o sistema importa créditos, débitos e rendimentos com identificadores únicos, preserva o histórico importado e tenta novamente após falha em vez de marcar uma sincronização incompleta como concluída. O saldo exibido continua sendo conciliado sem reescrever pagamentos ou despesas já registrados; a migração `2026-09-23-017-movimentos-mercado-pago` registra as movimentações externas. Afeta painel administrador, comerciais e instalações locais; Painel Mestre inalterado.\r\n\r\n### Controle de despesas em 19/09/2026

- A versão de entrega atual é **1.3.42**. A tela `Financeiro > Rendimentos` possui a ação `Sincronizar Mercado Pago`, que consulta o relatório oficial de liberações já gerado na conta e importa somente movimentos identificados pelo Mercado Pago como `asset_management_gain`. Cada operação externa é registrada uma única vez; PIX, saques, estornos e rendimentos negativos não são importados. A migração `2026-09-23-015-importacoes-rendimentos-mercado-pago` guarda somente identificadores de deduplicação e vínculos locais. É necessário configurar o relatório de liberações na conta Mercado Pago e manter o Access Token já usado pela integração PIX.

- A versão de entrega atual é **1.3.41**. O Financeiro possui a tela **Rendimentos**, acessível pelo botão de mesmo nome, para lançar rendimentos da conta que recebe os pagamentos dos clientes. O saldo mensal soma pagamentos válidos de clientes e rendimentos válidos, depois subtrai despesas válidas; os rendimentos ficam separados dos pagamentos de planos e podem ser editados ou removidos do resumo com preservação do histórico. A migração `2026-09-23-014-rendimentos-financeiros` cria a tabela isolada e o executor gera o backup pré-migração. Afeta painel administrador, comerciais no servidor e instalações locais; Painel Mestre inalterado. Não há integração automática com instituições financeiras nesta versão e nenhum acesso bancário é armazenado.

- A versão de entrega atual é **1.3.40**. Na ficha de clientes, os campos textuais de cadastro e acesso, incluindo usuário, senha, MAC, ID, telefone e URL de ativação, possuem um ícone de cópia individual. O clique copia somente o conteúdo do respectivo campo e confirma visualmente a ação; campos adicionados em novas linhas de acesso também recebem o controle. Campos de escolha por lista, `Indicado por`, `Valor do Plano` e `Assinatura App` não exibem cópia. A alteração afeta painel administrador, comerciais e instalações locais, sem gravar ou transmitir conteúdo adicional, nem alterar clientes, sessões ou configurações.

- A versão de entrega atual é **1.3.38**. O Painel Administrativo passa a exibir, abaixo do nome configurado do sistema no cabeçalho, o mesmo selo de versão lido do `package.json` já usado pelo Painel Mestre. O número é único para os dois painéis e muda junto da versão do pacote, sem gravar dados no banco nem afetar instalações existentes.

- Os comprovantes PIX enviados por clientes no WhatsApp (JPG, PNG ou PDF de até 5 MB) passam a ser armazenados no diretório persistente da instalação e criam uma cobrança em **Aguardando conferência**. A página `Financeiro > Abrir pagamentos pendentes` permite abrir o comprovante, registrar o identificador PIX ou observação da conferência e então renovar o cliente. A renovação registra a forma de pagamento `PIX (comprovante WhatsApp)`. A mesma mensagem não cria cobrança duplicada; mídias sem cliente identificado, contrato completo ou formato suportado são apenas registradas no log. A migração `2026-09-19-013-comprovantes-pix-whatsapp` cria o índice operacional e mantém o backup pré-migração do executor. Afeta painel administrador, comerciais no servidor e instalações locais; Painel Mestre inalterado. Clientes, pagamentos, dados, sessões e configurações existentes são preservados.

- O Financeiro possui a página `Financeiro > Despesas`, destinada ao registro de pagamentos efetuados. Cada lançamento guarda descrição, categoria, valor, data, forma de pagamento e observações; pode ser editado e removido do resumo sem apagar o histórico.
- A página compara, no mês escolhido, a receita efetivamente recebida nos pagamentos válidos, as despesas válidas e o saldo resultante. A receita recorrente permanece uma projeção de contratos ativos e não é usada nesse comparativo de caixa.
- A migração formal `2026-09-19-012-despesas-financeiras` cria a tabela isolada de despesas e gera o backup pré-migração previsto pelo executor. Afeta o painel administrador, os painéis comerciais no servidor e as instalações locais; o Painel Mestre não usa esse layout. Dados financeiros, clientes, sessões e configurações existentes são preservados.
- Depois de atualizar, reiniciar somente o processo do painel que atende a instalação para aplicar a migração e abrir `Financeiro > Despesas`. Foram executados 
ode --check`, a suíte interna, `git diff --check`, a geração do pacote e o teste de pacote limpo.

- O Painel mostra, de forma resumida, a projeção de receita mensal recorrente e a receita efetivamente recebida no mês. A conferência detalhada entre os valores fica centralizada em `Financeiro > Despesas`; o recebimento inclui assinatura de aplicativo quando cobrada e pode conter pagamentos antecipados ou serviços eventuais.

- A página `Financeiro > Despesas` apresenta a mesma comparação junto do saldo: receita recebida, mensal recorrente projetada, diferença recorrente, despesas pagas e saldo do mês. A diferença compara recebido e recorrente; o saldo sempre subtrai somente as despesas válidas do recebido.

- Para não classificar contratos trimestrais, semestrais ou anuais como inadimplência nos meses posteriores ao pagamento, esses planos compõem somente a receita recorrente mensal equivalente enquanto estiverem ativos. O indicador **Vendas antecipadas no mês** mostra somente pagamentos desses planos realizados no mês filtrado, sem somar contratos antigos como caixa atual. Em `Financeiro > Despesas`, a comparação é apresentada como **Variação de caixa**; não usa o rótulo de valor a receber. Afeta painel administrador, clientes comerciais no servidor e instalações locais, sem mudar contratos, pagamentos ou saldo dos clientes.

- As vendas antecipadas consideram somente os planos **Trimestral**, **Semestral** e **Anual**. O desconto é calculado contra a contratação pelo valor do plano Mensal durante 3, 6 ou 12 meses, respectivamente; o Dashboard detalha o percentual por tipo de plano e a economia total, enquanto o Financeiro mostra a média do mês.

- Uma renovação trimestral, semestral ou anual recente compõe a venda antecipada do mês. Contratos pagos em períodos anteriores não são somados novamente, pois sua contribuição permanece somente na receita recorrente mensal equivalente.

Na versão 1.3.38, foi adicionada a tela separada Mensagens informativas, que
permite selecionar clientes e enviar texto com uma ou mais imagens fora das
campanhas. O envio ignora clientes sem telefone, inativos ou com opt-out de
WhatsApp e usa os arquivos persistidos no DATA_DIR; não altera campanhas,
sessões ou bancos de outras instalações.

Na versão 1.3.37, a faixa de identificação da licença no painel de clientes
é exibida somente nas telas Painel e Manutenção, mantendo as demais telas
livres desse aviso. A alteração é apenas visual e preserva dados, sessões,
configurações e bancos.

O Julian Play é um sistema de administração de clientes, automação de
WhatsApp, cobranças PIX e instalações comerciais isoladas. O mesmo código
suporta:

- Painel Mestre;
- painel administrador de clientes;
- clientes comerciais provisionados no servidor;
- instalação local no computador do cliente.

As regras técnicas e de entrega obrigatórias estão em `AGENTS.md`.

### Topologia pública confirmada em 11/09/2026

- `mestre.julianplay.com.br` é o endereço público do Painel Mestre (porta
  9000) e está protegido pelo Cloudflare Access configurado pelo proprietário.
- `painel.julianplay.com.br` e `gestao.julianplay.com.br` são endereços do
  mesmo painel de clientes (porta 10001); `gestao` é um alias desse painel.
- O instalador do Painel Mestre usa `mestre.julianplay.com.br` como domínio
  padrão para novas instalações. Referências antigas a `gestao` como domínio
  do Mestre pertencem ao histórico e não devem orientar novos provisionamentos.
- A rotação de credenciais segue `docs/ROTACAO-DE-CREDENCIAIS.md`: integrações
  externas são trocadas e testadas antes da revogação, enquanto chaves de
  licença e do cofre permanecem inalteradas até uma migração coordenada.
- O proprietário confirmou em 11/09/2026 que `G:\\Meu Drive\\BackupsJulianPlay`
  está acessível e recebe cópias diárias do banco administrativo, incluindo o
  arquivo `clientes-auto-20260911-110049.db` e seu manifesto. O próximo passo
  é exercitar uma restauração isolada sem iniciar o WhatsApp.
- O exercício foi concluído em 11/09/2026: a cópia passou no `quick_check`, o
  processo isolado respondeu em `/ready` e `/login` e o painel foi conferido
  visualmente com `DISABLE_WHATSAPP=1`. A pasta temporária deve ser removida
  depois de encerrar o processo.
- A checagem de hardware em 11/09/2026 encontrou 15,73 GB de RAM total e
  865,59 GB livres em `D:` (3,41 GB de RAM livre no instante da medição),
  atendendo os mínimos definidos. Não houve alteração de código; manter a
  limpeza de logs/temporários e repetir a medição sob carga.
- A auditoria de produção executada com o registro npm disponível reduziu as
  ocorrências de 9 para 5 após atualizações seguras de `js-yaml`,
  `body-parser` e override de `qs` para `6.16.0`. As 5 restantes são altas e
  pertencem ao `extract-zip` transitivo de Puppeteer/`whatsapp-web.js`; a
  atualização exigiria mudança incompatível e não foi aplicada à força.
- A alteração de dependências passou nos 143 testes internos, 11 testes E2E e
  na geração do pacote local. O pacote gerado sem chave privada Ed25519 fica
  sem assinatura até `LICENSE_PRIVATE_KEY` ser configurada no Painel Mestre.

### Atualização funcional de 16/09/2026

- A privacidade de valores monetários usa um botão de olho ao lado de “Receita
  Mensal Recorrente” e no cabeçalho da tela Financeiro; na página de pagamentos
  manuais, o botão fica no cabeçalho da própria tela. Por padrão, os valores visíveis são mascarados
  como `R$ •••`; o clique alterna entre ocultar e mostrar e a preferência é
  salva apenas no `localStorage` do navegador. A máscara atua somente no texto
  renderizado: não altera cálculos, bancos, valores de formulários, rotas ou
  mensagens de cobrança. Afeta o painel administrador, clientes comerciais no
  servidor e instalações locais; o Painel Mestre permanece fora deste layout.
  As páginas de listagem, edição e históricos de clientes não exibem esse
  controle e mantêm os valores monetários visíveis. A expressão usada para
  localizar valores no HTML é escapada corretamente no template gerado, então
  o clique funciona também depois de uma atualização do navegador.

- A seção “Privacidade e dados do cliente” passou a recuar o aviso, os campos
  e as ações pelo mesmo espaçamento horizontal do cabeçalho do painel. A
  alteração é somente visual, afeta os três perfis de painel de clientes e
  preserva rotas, validações, permissões, bancos, históricos e dados pessoais.
- A separação visual entre exportação, anonimização e exclusão definitiva
  continua usando os mesmos formulários protegidos; não há migração nem ação
  manual de dados após o deploy.

### Correção de entrega WhatsApp e PIX em 17/09/2026

- A sessão passou a resolver primeiro o identificador LID devolvido pelo
  próprio WhatsApp para o telefone do cliente. O endereço `@c.us` permanece
  somente como fallback, pois a tentativa direta nesse formato estava
  provocando `Data passed to getter ... undefined` e impedindo a entrega.
- O envio textual usa `waitUntilMsgSent` e, quando uma carga do WhatsApp Web
  entrega a mensagem mas devolve resposta vazia, a reserva local encerra a
  tentativa sem repetir para outro destino. Isso evita a duplicidade observada
  no aviso de vencimento próximo. Um ID real continua sendo registrado quando
  o WhatsApp o devolve. O QR PIX tenta imagem, depois o mesmo PNG como
  documento e, por fim, envia o código PIX copia e cola; todas as tentativas
  usam `linkPreview` e `sendSeen` desativados.
- Para instalações que ainda possuem o cache local anterior à mudança do
  WhatsApp Web, a inicialização fixa automaticamente a versão
  `2.3000.1047557390` em `WWEBJS_WEB_VERSION` (ou no arquivo de cache do
  projeto). Se esse arquivo não existir, a instalação usa a versão Web atual;
  nenhum banco, sessão ou diretório persistente é removido por essa escolha.
- A correção afeta o painel administrador, clientes comerciais no servidor e
  instalações locais; o Painel Mestre não envia cobranças. Bancos,
  configurações PIX, históricos, backups, DATA_DIR e sessões do WhatsApp são
  preservados. Nenhuma sessão do celular precisa ser encerrada.
- Foram executados 
ode --check` nos arquivos alterados, suíte interna,
  testes de navegação, `git diff --check`, geração do pacote local e workflow
  `Validacao do Julian Play`. Depois do deploy é necessária uma única tentativa
  real e a confirmação de chegada no telefone do cliente; não é necessário
  encerrar a sessão do WhatsApp no celular.

## Estrutura principal

### Repositório de desenvolvimento

- Caminho: `D:\julian-play`
- Branch de produção: `main`
- Repositório remoto: `origin`
- Entrega local: `entrega-cliente-local\ENVIAR_AO_CLIENTE`
- Gerador do aplicativo local:
  `entrega-cliente-local\USO_INTERNO_NAO_ENVIAR\CRIAR-PACOTE-APP.ps1`

### Servidor Windows

- Código: `C:\bots\julian-play`
- Dados do administrador: `C:\bots\julian-play`
- Banco do administrador: `C:\bots\julian-play\clientes.db`
- Dados do Painel Mestre: `C:\JulianPlayMaster`
- Banco mestre: `C:\JulianPlayMaster\master.db`
- Instalações comerciais: `C:\JulianPlayClientes\<cliente>`
- Dados AMPLAYTV: `C:\JulianPlayClientes\amplaytv`

Cada instalação deve manter banco, configuração, backup, sessão do WhatsApp,
porta e processo PM2 próprios.

## Estado operacional confirmado em 26/07/2026

### Processos do servidor

| Processo | Porta | Estado desejado |
|---|---:|---|
| `julian-play` | 10000 | online |
| `julian-master` | 9000 | online |
| `julian-amplaytv` | 11004 | parado enquanto a cliente usa a instalação local |
| `caddy` | — | parado; não é mais usado |
| `pm2-logrotate` | — | online |

O WhatsApp do processo `julian-play` foi confirmado como conectado depois da
restauração. O AMPLAYTV no servidor permaneceu parado para evitar duas sessões
do mesmo WhatsApp.

### Cloudflare de produção

- Nameservers:
  - `brady.ns.cloudflare.com`
  - `chloe.ns.cloudflare.com`
- Serviço Windows: `Cloudflared`, inicialização `Automatic`
- Executável:
  `C:\Program Files (x86)\cloudflared\cloudflared.exe`
- Versão conferida: `2026.7.3`
- Túnel ativo: `julian-play-servidor`
- ID do túnel: `a2254c5a-b366-41d0-968b-bbb0dd915616`
- Destino DNS do túnel:
  `a2254c5a-b366-41d0-968b-bbb0dd915616.cfargotunnel.com`

Rotas de produção:

| Endereço | Serviço |
|---|---|
| `painel.julianplay.com.br` | `http://127.0.0.1:10000` |
| `gestao.julianplay.com.br` | `http://127.0.0.1:9000` |
| `amplaytv.julianplay.com.br` | `http://127.0.0.1:11004` |

As rotas sao publicadas pelo tunel com proxy habilitado. `painel` e `gestao`
foram verificados retornando redirecionamento `302` para a tela de login. A
rota `amplaytv` esta preparada, mas somente respondera normalmente quando o
processo `julian-amplaytv` for iniciado depois de parar e sincronizar a
instalacao local da cliente.

O Caddy foi substituído nessas rotas pelo Cloudflare Tunnel e deve permanecer
parado.

### Túnel residencial de contingência

- Nome: `julian-play-casa`
- Deve ser mantido para contingência.
- As rotas podem ficar cadastradas no túnel, mas os DNS públicos
  `painel` e `gestao` devem apontar para apenas um túnel por vez.
- Nunca iniciar no servidor e em casa a mesma sessão do WhatsApp ao mesmo
  tempo.

### Computador local

- Código/repositório: `D:\julian-play`
- Instalação local independente já existente:
  - processo `julian-play-cliente`
  - porta 10000
  - dados `C:\JulianPlay\dados`
- Cópias migradas para contingência:
  - `julian-play-admin`, porta 10001: parada;
  - `julian-master`, porta 9000: parada;
  - `julian-amplaytv`, porta 11004: parada.

Não parar `julian-play-cliente` ao alternar a infraestrutura migrada: essa é
uma instalação local independente.

Foi criado o ponto de restauração do Windows:

- sequência 118;
- descrição `Antes da migracao Julian Play`;
- data 25/07/2026 14:49:16.

## Histórico resumido da migração

1. As instalações do servidor foram exportadas para o computador local.
2. Os arquivos foram validados por SHA-256.
3. Os bancos SQLite foram validados com `PRAGMA quick_check`.
4. Administrador e Painel Mestre chegaram a operar localmente pelas portas
   10001 e 9000.
5. Foi criado o túnel `julian-play-casa` e os acessos HTTPS foram testados.
6. Os dados atualizados do administrador e do Painel Mestre foram devolvidos
   ao servidor.
7. AMPLAYTV não foi sobrescrito no servidor porque não havia mudado e a cliente
   continuou usando a instalação local.
8. Foi criado o túnel `julian-play-servidor`, os DNS foram direcionados para
   ele e o Caddy foi parado.

Hashes registrados durante o retorno:

| Artefato | SHA-256 |
|---|---|
| administrador | `677B55CBEBD607F803D7154E52BD6BAD4D78D4EF856B3066FEA637A4E679078E` |
| Painel Mestre | `039B6B7C3325E9E98BCA049DABC317100A1C45BE1191A2FE1A38C45D45775B0C` |
| AMPLAYTV local | `C9BA2C7A20ECC071D8B2F65562FB4B465D0C7D00AF01150CCC8341F9810FC4B6` |

O servidor manteve cópias de segurança em
`C:\MigracaoJulianPlay\AntesRetorno-20260726-112939`. Não apagar sem confirmar
que existe cópia íntegra fora do servidor.

## Alternância servidor/casa

### Colocar o servidor em produção

1. Parar no computador local somente `julian-play-admin`, `julian-master` e
   `julian-amplaytv`.
2. Confirmar no servidor `julian-play` e `julian-master` online.
3. Iniciar clientes comerciais do servidor apenas quando não estiverem
   funcionando localmente.
4. Confirmar o serviço `Cloudflared` do servidor em execução.
5. Direcionar os CNAMEs `painel` e `gestao` para o túnel
   `julian-play-servidor`.
6. Testar os dois endereços HTTPS.

### Colocar a casa em produção

1. Fazer backup e migrar para casa os dados mais recentes.
2. Parar no servidor os processos equivalentes antes de iniciar os locais.
3. Parar o `Cloudflared` do servidor ou deixar seu túnel sem os DNS públicos.
4. Iniciar os processos locais migrados.
5. Confirmar o `Cloudflared` residencial.
6. Direcionar os CNAMEs `painel` e `gestao` para o túnel
   `julian-play-casa`.
7. Testar HTTPS, login, banco e WhatsApp.

Não é possível manter dois CNAMEs de mesmo nome ativos apontando ao mesmo tempo
para os dois túneis. A troca de ambiente é feita alterando o destino do CNAME.

## Comandos de diagnóstico

No servidor:

```powershell
pm2.cmd status
Get-Service Cloudflared | Select-Object Name,Status,StartType
Get-NetTCPConnection -State Listen -LocalPort 9000,10000,11004 -ErrorAction SilentlyContinue
Invoke-WebRequest "https://painel.julianplay.com.br" -UseBasicParsing -MaximumRedirection 0
Invoke-WebRequest "https://gestao.julianplay.com.br" -UseBasicParsing -MaximumRedirection 0
Get-PSDrive C
```

Logs:

```powershell
pm2.cmd logs julian-play --lines 100 --nostream
pm2.cmd logs julian-master --lines 100 --nostream
pm2.cmd logs julian-amplaytv --lines 100 --nostream
```

Validação de banco:

```powershell
cd C:\bots\julian-play
node.exe -e "const sqlite3=require('sqlite3').verbose();const db=new sqlite3.Database('C:/bots/julian-play/clientes.db');db.get('PRAGMA quick_check',[],(e,r)=>{console.log(e||r);db.close();if(e||Object.values(r)[0]!=='ok')process.exitCode=1})"
node.exe -e "const sqlite3=require('sqlite3').verbose();const db=new sqlite3.Database('C:/JulianPlayMaster/master.db');db.get('PRAGMA quick_check',[],(e,r)=>{console.log(e||r);db.close();if(e||Object.values(r)[0]!=='ok')process.exitCode=1})"
```

## Melhorias acumuladas no projeto

Esta lista resume alterações trabalhadas no projeto. Antes de modificar uma
delas, confirmar o estado real no código e nos testes:

- a situação detalhada das recomendações técnicas fica em
  `AUDITORIA-MELHORIAS.md`;
- sessões administrativas agora persistem no banco somente com hash do token,
  podem ser consultadas em `/sessoes` e revogadas em conjunto;
- novas senhas administrativas exigem no mínimo 12 caracteres;
- campanhas respeitam limite semanal por cliente, horário configurável e dias
  úteis, além dos controles de consentimento, limite diário e retomada;
- pagamentos PayPal manuais possuem área protegida em `/pagamentos-manuais`,
  upload de comprovante para o `DATA_DIR`, conferência com identificador único,
  responsável, vencimentos anterior/novo e estorno auditado; o estorno não
  reduz automaticamente o acesso do cliente;
- backups automáticos aplicam retenção diária, semanal e mensal localmente e
  na pasta externa; uma vez por mês o sistema restaura uma cópia em diretório
  temporário, abre o SQLite, valida seu conteúdo e registra o último backup
  comprovadamente recuperável;
- migrações novas ficam em `database/migrations`, são aplicadas em transação,
  geram backup verificado `pre-migracao-*.db`, checksum, duração e relatório em
  `<DATA_DIR>/migrations/ultimo-relatorio.json`; falhas executam rollback e
  impedem o banco de ser declarado pronto;

- novas instalações com nome da empresa, imagens e PIX vazios;
- separação entre servidor e instalação local;
- controles de WhatsApp centralizados no Painel Mestre;
- confirmação automática do PIX pelo Mercado Pago, com webhook no servidor e
  consulta periódica na instalação local;
- opção adicional de pagamento PayPal nas renovações, cobrando em `BRL` o
  mesmo valor do plano, com link no WhatsApp, retorno HTTPS, webhook e
  renovação idempotente;
- aviso de PIX confirmado no painel e no WhatsApp de controle;
- envio do PIX correspondente ao plano após aviso de vencimento, com instrução
  para digitar `planos`;
- melhoria visual da tela de envio manual de modelos;
- modo de proteção do WhatsApp;
- Central de Saúde no Painel Mestre;
- testes automáticos executáveis por 
pm.cmd test`;
- reforço de autenticação, sessão, auditoria e proteção de segredos;
- backups verificáveis com integridade e hash;
- instalador/atualizador local e botões locais de reiniciar/parar o robô;
- política para não versionar ZIPs gerados e manter hash dos artefatos.
- versão 1.1.5 adiciona governança de campanhas: registro auditável de
  reclamação, bloqueio imediato de marketing, pausa automática por taxa de
  erros configurável e rota dedicada `routes/campanhasRoute.js`;
- eventos persistidos recebem `correlationId`, o `/health` informa versão
  instalada/esperada e o pacote local passa por teste automatizado de
  instalação limpa sem bancos, sessões ou backups;
- migrações formais `004` e `005` cobrem reclamações de campanhas e
  formalização das colunas históricas de privacidade.
- a migração formal `006` registra campanhas, itens e eventos históricos sem
  sobrescrever dados; o Painel Mestre agora compara automaticamente a versão
  de cada instalação com sua própria versão e mostra o resultado na saúde;
- `routes/campanhasRoute.js` passou a registrar também a página principal de
  campanhas, ampliando a separação gradual do arquivo histórico de clientes.

## Cuidados importantes

- Em 12/08/2026 foi reforcada a isolacao dos dados no inicio: quando existir
  `.julian-play-install.json`, seu `dataDir`, porta e nome de processo vencem
  variaveis antigas herdadas pelo PM2. O dump salvo pelo deploy registra o
  `DATA_DIR` isolado; no boot o `start-pm2.ps1` mantem processos ja restaurados
  e inicia pela configuracao somente os ausentes, evitando iniciar o WhatsApp
  duas vezes em seguida.

- Nunca copiar a sessão de WhatsApp enquanto o processo correspondente estiver
  em execução.
- Nunca rodar a mesma sessão do WhatsApp em duas máquinas.
- Não apagar bancos, `.wwebjs_auth`, configurações ou backups atuais em
  limpezas de disco.
- O servidor tinha aproximadamente 4,7 a 4,9 GB livres e 4 GB de RAM. Limpar
  somente temporários, logs rotacionados e ZIPs antigos já copiados.
- Não usar 
pm audit fix --force` sem revisão.
- Não incluir tokens de túnel ou outras credenciais em commits.
- Tokens que apareceram em telas ou conversas devem ser rotacionados.

## Como iniciar uma nova sessão do Codex

Enviar:

> Leia `D:\julian-play\AGENTS.md` e
> `D:\julian-play\CONTEXTO-PARA-CODEX.md` por completo. Depois confira
> `git status`, o código e o estado atual antes de continuar.

Ao concluir uma mudança importante de infraestrutura, arquitetura, entrega ou
operação, atualizar este arquivo sem registrar segredos.
# Marco operacional de 26/07/2026 — migração, Cloudflare e servidor

Este registro deve ser lido antes de qualquer nova alteração, especialmente
depois da exclusão ou recriação da pasta local do Codex.

## Estado atual em produção

- O ambiente ativo está novamente no servidor Windows, com código em
  `C:\bots\julian-play`.
- `julian-play` está online no PM2, usando a porta `10000`.
- `julian-master` está online no PM2, usando a porta `9000`.
- `julian-amplaytv` permanece parado no servidor porque essa cliente está
  usando sua instalação local. Não iniciar simultaneamente a sessão do
  WhatsApp da cliente no servidor e na máquina local.
- Caddy deixou de ser utilizado: o processo foi removido do PM2 e o estado foi
  salvo com `pm2.cmd save --force`.
- `pm2-logrotate` permanece online.

## Cloudflare

- O domínio `julianplay.com.br` usa os nameservers da Cloudflare.
- Existe um túnel da máquina de casa, chamado `julian-play-casa`, mantido para
  contingência.
- Existe um túnel do servidor, chamado `julian-play-servidor`, atualmente
  saudável e ativo.
- No túnel do servidor:
  - `painel.julianplay.com.br` aponta para `http://127.0.0.1:10000`;
  - `gestao.julianplay.com.br` aponta para `http://127.0.0.1:9000`.
- Os registros DNS `painel` e `gestao` são CNAME com proxy ativo e apontam para
  o túnel `julian-play-servidor`.
- Os dois endereços HTTPS foram validados e respondem com redirecionamento para
  suas respectivas telas de login.
- Para alternar entre servidor e casa, primeiro parar e salvar os processos do
  ambiente ativo; depois alterar somente os CNAMEs `painel` e `gestao` para o
  túnel desejado e iniciar os processos no novo ambiente. Nunca deixar duas
  cópias da mesma sessão de WhatsApp ativas.

## Migração e cópias

- Os bancos do painel administrador e do Painel Mestre foram transferidos,
  conferidos com SHA-256 e validados com `PRAGMA quick_check`.
- Os dados e a sessão do administrador foram devolvidos ao servidor e o
  WhatsApp voltou a conectar.
- A instalação AMPLAYTV não recebeu alterações depois da exportação e, por
  isso, não foi sobrescrita no servidor. O processo correspondente permanece
  parado.
- Há cópias de migração mantidas no disco `D:` da máquina local.
- No servidor, manter temporariamente a pasta de segurança mais recente
  `C:\MigracaoJulianPlay\AntesRetorno-*` até confirmar alguns dias de operação.
  Os ZIPs já importados em `C:\MigracaoJulianPlay\RetornoLocal` podem ser
  removidos após conferência.

## Recursos do servidor no encerramento desta etapa

- Disco C: aproximadamente `5,21 GB` livres de `29,9 GB`.
- RAM livre: aproximadamente `545 MB` de `4 GB`.
- A pouca RAM não é causada principalmente pelos processos Node do projeto.
  Antes de encerrar qualquer processo, identificar o consumo do Windows,
  antivírus e Chrome. Nunca finalizar todos os processos Chrome, pois o
  WhatsApp ativo utiliza Chrome em modo headless.
- Para este servidor, `8 GB` de RAM é o mínimo recomendado e `16 GB` é a
  configuração preferível.
# Estado operacional consolidado em 26/07/2026

Este registro deve ser lido antes de qualquer nova alteracao. Nao contem
senhas, tokens, cookies ou chaves.

## Operacao ativa no servidor Windows

- Codigo: `C:\bots\julian-play`.
- Dados do Painel Mestre: `C:\JulianPlayMaster`.
- Instalacoes isoladas: `C:\JulianPlayClientes`.
- `julian-play`: ativo no PM2, porta `10000`.
- `julian-master`: ativo no PM2, porta `9000`.
- `julian-amplaytv`: parado intencionalmente no servidor porque a cliente esta
  usando a instalacao local.
- `caddy`: removido do PM2 e nao deve mais ser usado.
- `pm2-logrotate`: ativo.
- O estado atual foi salvo com `pm2.cmd save --force`.

## Cloudflare

- O servico Windows `Cloudflared` esta `Running` e com inicio `Automatic`.
- Tunel ativo do servidor: `julian-play-servidor`.
- Rota `painel.julianplay.com.br` aponta para
  `http://127.0.0.1:10000`.
- Rota `gestao.julianplay.com.br` aponta para
  `http://127.0.0.1:9000`.
- Rota `amplaytv.julianplay.com.br` aponta para
  `http://127.0.0.1:11004`; enquanto a cliente usar a instalacao local, o
  processo correspondente deve permanecer parado no servidor.
- Os hostnames publicados usam o tunel do servidor. `painel` e `gestao`
  respondem publicamente redirecionando para suas telas de login.
- O tunel `julian-play-casa` pode ser mantido para contingencia, mas nao deve
  disputar os mesmos hostnames publicos enquanto o servidor estiver ativo.
- Para trocar entre servidor e casa, primeiro parar os robos no ambiente
  atual, preservar/sincronizar bancos e sessoes, mudar os CNAMEs/rotas para o
  tunel de destino e somente depois iniciar os processos no novo ambiente.
- Nunca manter a mesma sessao do WhatsApp ativa simultaneamente nos dois
  ambientes.

## Migracao e preservacao de dados

- A migracao servidor -> computador local -> servidor foi concluida.
- Os pacotes foram conferidos por SHA256 antes da restauracao.
- `clientes.db` e `master.db` passaram por `PRAGMA quick_check` com resultado
  `ok`.
- O banco e a sessao da instalacao administradora foram devolvidos ao
  servidor.
- O Painel Mestre foi devolvido ao servidor.
- A instalacao AMPLAYTV nao foi sobrescrita no retorno porque nao havia sido
  modificada no computador local; seu processo permanece parado no servidor.
- Existem copias de seguranca no disco `D:` do computador local. No servidor,
  apagar pacotes de migracao somente depois de confirmar que a copia
  correspondente existe no computador local e que seu hash foi validado.

## Recursos observados no servidor

- Ultima medicao: aproximadamente `5,21 GB` livres no disco `C:`.
- Ultima medicao: aproximadamente `545 MB` de RAM livre em `4 GB`.
- O servidor esta funcional, mas 4 GB de RAM e pouco para crescimento.
- Manter pelo menos 8 GB livres em disco; abaixo de 5 GB e estado critico.
- Para expansao, usar no minimo 8 GB de RAM, preferencialmente 16 GB.
- Limpezas nunca devem remover `clientes.db`, `master.db`, bancos de
  instalacoes, `.wwebjs_auth` ativa, configuracoes ou backups atuais.

## Estado esperado para validacao rapida

```powershell
Get-Service Cloudflared | Select-Object Name,Status,StartType
pm2.cmd status
Invoke-WebRequest "https://painel.julianplay.com.br" -UseBasicParsing -MaximumRedirection 0
Invoke-WebRequest "https://gestao.julianplay.com.br" -UseBasicParsing -MaximumRedirection 0
```

Resultados esperados: `Cloudflared` em execucao automatica; `julian-play` e
`julian-master` online; `julian-amplaytv` parado enquanto a copia local estiver
em uso; os dois enderecos HTTPS respondendo com redirecionamento para login.

## Limpeza de disco realizada em 26/07/2026

- O espaco livre no disco `C:` do servidor aumentou de `5,21 GB` para
  `7,58 GB`.
- Foram removidos caches do Google Updater e do Edge Update, arquivos
  temporarios, a pasta desativada `C:\caddy` e componentes antigos por meio de
  `DISM.exe /Online /Cleanup-Image /StartComponentCleanup`.
- A pasta temporaria de retorno
  `C:\MigracaoJulianPlay\AntesRetorno-20260726-112939` foi removida.
- `C:\$WinREAgent` foi removida depois de confirmar que o Windows nao indicava
  reinicializacao pendente.
- Bancos, sessoes do WhatsApp, configuracoes e backups ativos nao foram
  alterados.

## PayPal, saude e deploy em 27/07/2026

- Pagamentos PayPal aprovados passam a ser encaminhados tambem ao webhook de
  alertas configurado, alem da renovacao e confirmacao pelo WhatsApp.
- Pagamentos PIX e PayPal aprovados enviam um comprovante resumido ao WhatsApp
  de controle cadastrado. Na ausencia dele, usam o numero de alertas.
- O PayPal possui modo manual para conta pessoal: envia um link configurado e
  solicita o comprovante, sem webhook nem renovacao automatica. A liberacao e
  feita manualmente no cadastro do cliente depois da conferencia.
- Quando a conta pessoal nao possui link reutilizavel, o modo manual aceita o
  e-mail de acesso ao PayPal e orienta o cliente a enviar o pagamento para ele.
- Alertas repetidos de saude foram limitados a uma repeticao a cada 6 horas.
  Escalada para nivel critico continua imediata e a mensagem de normalizacao
  exige 30 minutos continuos de estabilidade.
- O `deploy.ps1` mantem `julian-amplaytv` parado e salva esse estado no PM2.
- Depois de uma atualizacao bem-sucedida, o deploy recria automaticamente o
  pacote oficial de instalacao local.

## Seguranca, privacidade e continuidade em 28/07/2026

- O monitoramento pode copiar cada backup automatico verificado para outro
  disco ou compartilhamento de rede. A pasta e configurada em Manutencao;
  uma pasta no mesmo disco nao deve ser tratada como copia externa.
- O login aceita segundo fator TOTP quando `PANEL_TOTP_SECRET` estiver definido
  no ambiente persistente do processo PM2. A chave nao deve ser gravada no
  Git, banco ou neste documento.
- Clientes novos nao entram em campanhas sem consentimento explicito no
  cadastro. As palavras `parar`, `cancelar mensagens` e 
ao quero receber`
  retiram automaticamente o consentimento e registram nota no cliente.
- Campanhas possuem limite configuravel de destinatarios, com padrao de 100,
  alem dos lotes e intervalos ja existentes.
- Pedidos PayPal no modo manual agora criam uma cobranca auditavel com status
  `aguardando_comprovante`; continuam exigindo conferencia humana e nao
  renovam automaticamente.
- A criptografia integral das credenciais IPTV e de aplicativos permanece uma
  migracao separada: ela so deve ser ativada depois de definir como a chave
  externa sera guardada e recuperada junto aos backups. Nao usar uma chave
  descartavel dentro da mesma pasta dos dados.

## Cofre de integracoes e migracoes em 28/07/2026

- Tokens e segredos reversiveis de Mercado Pago, PayPal e webhooks passam a
  usar AES-256-GCM no banco quando a instalacao possui `JULIAN_SECRET_KEY` ou
  `LICENSE_ADMIN_TOKEN`. Valores antigos em texto sao migrados ao primeiro
  carregamento, sem alterar o valor usado pela aplicacao.
- A chave deve permanecer no ambiente/ecossistema da mesma instalacao e ser
  preservada separadamente do banco. Perder ou trocar essa chave impede abrir
  os segredos. Durante rotacao controlada, chaves anteriores podem ser
  informadas temporariamente em `JULIAN_SECRET_KEY_PREVIOUS`.
- Credenciais IPTV e de aplicativos ainda nao foram cifradas, pois sao usadas
  em muitos fluxos e exigem uma migracao transacional com plano de recuperacao
  especifico.
- O banco agora registra migracoes novas em `schema_migrations`; a migracao de
  privacidade dos clientes recebeu a versao
  `2026-07-28-privacidade-clientes`.
- O registro de cobrancas manuais foi extraido para um servico dedicado, como
  primeiro passo para reduzir o tamanho e o acoplamento das rotas.

## Kit de recuperacao e credenciais de paineis em 28/07/2026

- A exportacao `.jplaybackup` usa o formato `JPLAYBK2` e inclui, dentro do
  conteudo autenticado e criptografado por senha, o banco e o material de
  recuperacao da chave da instalacao. A senha do kit nao e armazenada.
- O extrator offline fica em `scripts/extrair-kit-recuperacao.js`; ele exige a
  senha em `JPLAY_RECOVERY_PASSWORD` e uma pasta de destino vazia. O arquivo
  `recuperacao-segredos.json` extraido deve ser protegido e apagado depois da
  restauracao.
- Usuario e token das APIs de paineis IPTV/P2P passam pelo mesmo cofre
  AES-256-GCM antes de serem gravados e sao abertos somente no fluxo que chama
  a API.
- Credenciais IPTV/app de clientes permanecem em texto neste pacote. Antes de
  cifra-las, todas as consultas diretas em clientes, campanhas, mensagens e
  renovacoes precisam passar por um repositorio central; fazer apenas metade
  dessa mudanca quebraria mensagens e renovacoes.

## Cofre de credenciais dos clientes em 28/07/2026

- Os campos `clientes.senha`, `clientes.senhaApp` e `clientes.acessosApp`
  passam a usar AES-256-GCM quando a instalacao possui chave.
- A migracao `2026-07-28-credenciais-clientes` ocorre apenas na primeira
  operacao de clientes, dentro de transacao, e pode ser repetida sem cifrar
  novamente valores ja protegidos.
- Usuarios permanecem pesquisaveis; senhas sao abertas somente no repositorio
  central antes de chegar a telas, mensagens, campanhas e renovacoes.
- Campanhas retomadas e renovacao automatica de paineis foram adaptadas para
  ler o bloco de acessos pelo cofre.

## Testes de navegacao e menu principal em 28/07/2026

- A Central Hoje foi removida porque repetia informacoes do Painel e adicionava
  complexidade sem ganho operacional suficiente.
- O menu usa uma largura maior em telas desktop e oculta a barra visual de
  rolagem. A navegacao continua responsiva em telas menores.
- Testes Playwright executam login e validam o Painel e a largura do menu em
  Chrome, banco e porta temporarios. `DISABLE_WHATSAPP=1` impede WhatsApp,
  renovacoes e monitoramento somente no processo de teste; a execucao normal
  permanece inalterada.
- Execute 
pm run test:e2e` para a validacao real de navegacao e
  
pm run test:all` para testes internos e de navegador.
- O `deploy.ps1` preserva em `backups\deploy-recovery` um
  `package-lock.json` legado e nao rastreado antes do primeiro pull que passa
  a versionar esse arquivo. Isso evita bloqueio do Git sem apagar o artefato.

## Otimizacao segura de memoria em 29/07/2026

- A acao de memoria do Painel Mestre consulta `pm2 jlist` antes de reiniciar
  qualquer instalacao.
- Somente processos cujo estado real no PM2 seja `online` podem ser
  reiniciados. Processos `stopped`, `stopping`, `errored` ou ausentes sao
  ignorados e aparecem na mensagem final.
- Se a consulta ao PM2 falhar ou devolver uma resposta invalida, nenhum robo
  e reiniciado. Essa regra impede que uma instalacao mantida parada, como
  `julian-amplaytv`, seja reativada pela manutencao de memoria.

## Encerramento planejado do servidor em 01/08/2026

- O destino confirmado e este computador Windows.
- `C:\JulianPlay\dados` e a instalacao local independente
  `julian-play-cliente` devem permanecer intocados na porta `10000`.
- O administrador do servidor sera migrado para
  `D:\JulianPlayDados\admin`, processo `julian-play-admin`, porta `10001`.
- O Painel Mestre sera atualizado em `D:\JulianPlayDados\master`, processo
  `julian-master`, porta `9000`.
- Instalacoes comerciais futuras ficam em `D:\JulianPlayDados\clientes` e os
  pacotes, temporarios e backups da migracao em `D:\MigracaoJulianPlay`.
- AMPLAYTV deve permanecer parada.
- Os scripts controlados ficam em `scripts\migracao-servidor-local`: o
  exportador para os processos, copia bancos e sessao e gera manifesto e
  SHA-256; o importador valida hashes e `PRAGMA quick_check`, cria backup do
  estado local e exige confirmacao explicita de que o servidor foi parado.
- A versao 1.2.1 ampliou o pacote de encerramento para preservar tambem
  `assets`, backups, relatorios de migracao, o estado de avisos fora de horario
  e o banco legado anterior a manutencao quando ele existir. Cache antigo do
  Chrome/WhatsApp Web e copias antigas do script de deploy nao fazem parte do
  estado necessario para restauracao.
- A versao 1.2.2 normaliza a data somente das copias temporarias antes de
  compactar a exportacao. Isso contorna arquivos legados com timestamp fora do
  intervalo aceito pelo ZIP sem alterar os dados originais ou seus hashes.
- A versao 1.2.3 substituiu `Compress-Archive` pelo `tar.exe` nativo na
  exportacao final. A compactacao passa a ser feita em fluxo para evitar falta
  de memoria no servidor de 4 GB; falhas continuam religando automaticamente
  os processos que estavam online antes da tentativa.
- A versao 1.2.4 permite ao importador reconstruir nomes Unicode que tenham
  sido alterados pelo ZIP do `tar.exe`, usando tamanho e SHA-256 do manifesto.
  Depois da verificacao, entradas que nao pertencem ao manifesto sao removidas
  da area temporaria antes da copia para o `DATA_DIR`.
- A versao 1.2.5 trata `stop` e `delete` de processos PM2 ainda inexistentes
  como operacoes opcionais durante a primeira importacao. Isso evita que a
  mensagem esperada `Process not found` interrompa o fluxo no PowerShell 5.1.
- A versao 1.2.6 aceita um arquivo `AmbienteSeguro` separado para migrar
  credenciais persistidas somente no PM2, incluindo chaves de licenca, cofre,
  MFA e login do Painel Mestre. O arquivo nunca deve ser versionado, exibido
  no terminal ou mantido depois da homologacao e do backup definitivo.
- O exportador seguro fica em
  `scripts\migracao-servidor-local\3-EXPORTAR-AMBIENTE-SEGURO-NO-SERVIDOR.ps1`.
  Ele le o `dump.pm2`, copia somente variaveis permitidas, valida o token do
  administrador e o usuario/hash do Painel Mestre e mostra apenas caminho,
  tamanho e SHA-256 do arquivo criado.
- A versao 1.2.7 usa o parser JSON do Node.js nesse exportador porque o
  Windows PowerShell 5.1 rejeita o `dump.pm2` real quando ele contem chaves
  legitimas que diferem somente entre maiusculas e minusculas, como
  `username` e `USERNAME`.
- A versao 1.2.8 move a adaptacao do cadastro do administrador no banco mestre
  para `adaptar-cadastro-local.js`. Isso evita que o Windows PowerShell remova
  aspas do SQL passado anteriormente por 
ode -e`; a consulta agora usa
  parametros e possui teste executavel com SQLite temporario.
- A versao 1.2.9 torna o checksum das migracoes independente dos finais de
  linha do sistema operacional. Os seis checksums trazidos do servidor foram
  comprovados como a variante CRLF exata do mesmo codigo LF local; por isso o
  runner aceita somente essa equivalencia legada, cria backup, normaliza os
  registros em transacao e continua bloqueando qualquer divergencia real.
- Depois do reinicio em 01/08/2026, `julian-play-admin` permaneceu online, a
  rota local `http://127.0.0.1:10001/login` respondeu HTTP 200 e o WhatsApp do
  administrador foi confirmado como conectado. O dominio exibido pelo Painel
  Mestre e o cadastro publico da instalacao; a saude e o estado do WhatsApp
  sao consultados localmente em `127.0.0.1` pela porta cadastrada. Nao
  desconectar o aparelho vinculado pelo celular durante o corte do tunel.
- A versao 1.2.10 conclui o fluxo controlado para copiar a AMPLAYTV para
  `D:\JulianPlayDados\clientes\amplaytv` sem iniciar o robo. O exportador 4
  exige processo e porta parados; o importador 5 valida SHA-256, manifesto e
  bancos, cria rollback, atualiza o Painel Mestre para status `parado`, grava
  a configuracao PM2 e deixa o processo fora da lista ativa. A transferencia
  real ainda deve ser executada com a cliente usando a instalacao local.
- O exportador de ambiente seguro da versao 1.2.10 inclui opcionalmente a
  secao `amplaytv`. Para essa etapa e obrigatorio gerar um novo JSON no
  servidor; o arquivo anterior nao contem os segredos da instalacao. O botao
  `Iniciar robo` do Painel Mestre passa a carregar o `ecosystem.config.cjs`
  quando o processo ainda nao existir no PM2, mas somente apos acao explicita.
- A versao 1.2.11 aceita a instalacao legada sem `JULIAN_SECRET_KEY`
  explicita quando o `LICENSE_ADMIN_TOKEN` original esta presente. Esse e o
  fallback deliberado de `cofreSegredosService`; preservar o mesmo token
  mantem legiveis os valores ja cifrados sem criar ou trocar a chave durante
  a migracao.
- A versao 1.2.12 preserva pontos iniciais de diretorios raiz no pacote da
  AMPLAYTV. A primeira importacao validou todos os hashes, mas materializou
  `.wwebjs_auth` e `.wwebjs_auth-backup-*` sem o ponto por causa de
  `TrimStart`; como o robo permaneceu parado, as duas pastas puderam ser
  renomeadas localmente antes de qualquer uso da sessao.
- A AMPLAYTV foi importada com sucesso em 01/08/2026 para
  `D:\JulianPlayDados\clientes\amplaytv`. Os bancos da instalacao e do Painel
  Mestre retornaram `PRAGMA quick_check = ok`; o cadastro ficou com processo
  `julian-amplaytv`, porta 11004, caminho local e status `parado`.
- O backup anterior dessa etapa esta em
  `D:\MigracaoJulianPlay\AntesImportacao-AMPLAYTV-20260801-160650`. Depois da
  correcao dos nomes, `.wwebjs_auth` possui aproximadamente 997 MB, a pasta
  sem ponto nao existe e a porta 11004 permanece sem listener. O `dump.pm2`
  salvo contem somente `julian-play-cliente`, `julian-play-admin` e
  `julian-master`; portanto AMPLAYTV nao sera ressuscitada no boot.
- A importacao definitiva no computador `Julianelli-CP` foi concluida em
  01/08/2026 e homologada com a versao 1.2.12. `julian-play-admin`,
  `julian-master` e a instalacao independente `julian-play-cliente` ficaram
  online; a porta 11004 permaneceu fechada e AMPLAYTV nao foi iniciada.
- Depois da importacao, `PRAGMA quick_check` retornou `ok` nos bancos em
  `D:\JulianPlayDados\admin` e `D:\JulianPlayDados\master`. O cadastro mestre
  passou a apontar para processo `julian-play-admin`, porta 10001 e pasta
  `D:\JulianPlayDados\admin`. As portas 9000, 10000 e 10001 responderam com
  redirecionamento HTTP 302 para seus respectivos logins.
- A migracao dos dados e o corte publico foram concluidos em 01/08/2026. O
  servico Windows `Cloudflared` do computador `Julianelli-CP` ficou em
  execucao automatica, conectado ao tunel `julian-play-casa`, ID
  `6c9f4316-0d11-47c6-8987-4f2a92d1a054`.
- Os registros DNS `painel.julianplay.com.br`, `gestao.julianplay.com.br` e
  `amplaytv.julianplay.com.br` passaram a apontar para `julian-play-casa` com
  proxy ativo. `painel` e `gestao` retornaram HTTP 200 pelas rotas publicas;
  AMPLAYTV permanece preparada em `http://localhost:11004`, mas indisponivel
  enquanto o processo estiver parado e a porta 11004 fechada.
- O reinicio completo do Windows foi homologado em 01/08/2026. A tarefa
  `Julian Play - Iniciar PM2` executou com resultado 0 e restaurou somente
  `julian-master`, `julian-play-admin` e `julian-play-cliente`; os listeners
  voltaram nas portas 9000, 10000 e 10001, sem listener em 11004. O servico
  `Cloudflared` voltou como `Running/Automatic` e os enderecos publicos de
  `painel` e `gestao` retornaram HTTP 200 depois do boot.
- Manter o VPS parado e disponivel para rollback ate validar acesso por outra
  rede, confirmar visualmente o WhatsApp e concluir o backup externo seguro.
- O pacote final copiado para o computador local em 01/08/2026 e
  `D:\MigracaoJulianPlay\Recebidos\JulianPlay-Servidor-20260801-130527.zip`,
  com SHA-256
  `F659E6BE5E5CB8F612274EF4F9540F537807E1D61FB6E0A43F7D6477D56BA813`.
  Os processos `julian-play`, `julian-master` e `julian-amplaytv` permanecem
  parados no servidor. Administrador, Painel Mestre e os dados da AMPLAYTV ja
  foram importados e validados localmente; falta somente concluir o corte
  publico do Cloudflare. Nao religar nem atualizar o servidor.
- A verificacao final do PM2 em 01/08/2026 confirmou `julian-master`,
  `julian-play-admin` e `julian-play-cliente` online e salvos no
  `C:\Users\carlo\.pm2\dump.pm2`. Os listeners locais ficaram em 9000, 10000
  e 10001; `julian-amplaytv` permaneceu fora do PM2 e sem listener em 11004.
- O tunel residencial `julian-play-casa` assumiu os enderecos publicos
  `painel.julianplay.com.br`, `gestao.julianplay.com.br` e
  `amplaytv.julianplay.com.br`; nao voltar os registros ao tunel do servidor
  sem executar o procedimento formal de retorno e sincronizar os dados.
- O backup manual `clientes-20260801-173039.db` foi copiado para
  `C:\BackupsJulianPlay`, no disco fisico `C:` separado do disco `D:` que
  armazena os dados. As copias retornaram o mesmo SHA-256
  `4C7E47A5B962492FE93E1D2846783EDB9A728AF64CF3E52BC03BCD88FC90C8D9`.
  O exercicio real de restauracao foi aprovado com 25 tabelas e 11 clientes.
  Essa segunda copia local protege contra falha do disco `D:`, mas ainda deve
  ser sincronizada para armazenamento fora do computador.
- A versao 1.2.13 faz o botao `Gerar backup agora` copiar o novo backup e seu
  manifesto automaticamente para a pasta externa configurada. Se a segunda
  copia falhar, o backup local verificado permanece preservado e a interface
  informa separadamente a falha externa. O comportamento possui testes para
  sucesso e falha do destino externo.
- O workflow `.github/workflows/deploy-vps.yml` deixou de executar em pushes
  para `main`. O deploy do VPS antigo ficou restrito a acionamento manual com
  a confirmacao literal `DEPLOY_VPS_LEGADO`, evitando que um push volte a
  iniciar o servidor que sera encerrado.
- A versao 1.2.14 altera o aniversario de clientes para somente dia e mes no
  formato `DD/MM`. O banco guarda `MM-DD`, a migracao formal `007` remove o
  ano de datas ISO existentes depois de criar o backup pre-migracao, e os
  avisos anuais e a importacao/exportacao CSV aceitam o formato novo sem
  perder compatibilidade com registros legados.
- O workflow legado de deploy do VPS foi removido depois do encerramento do
  servidor. O GitHub Actions agora executa somente validacao em Windows nos
  pushes e pull requests da `main`: testes internos, navegacao no Chromium e
  verificacao do pacote local limpo. O workflow nao possui SSH, nao usa os
  secrets antigos do VPS e nao implanta codigo no computador residencial.
- A versao 1.2.15 torna `start-pm2.ps1` tolerante a um `dump.pm2` incompleto.
  Depois de `pm2 resurrect`, o script le `.julian-play-install.json` e garante
  o processo principal configurado; quando o perfil local e
  `julian-play-admin`, tambem garante `julian-master` a partir de
  `.julian-master-install.json`. Se precisou reconstruir a lista, salva o PM2
  novamente. A AMPLAYTV nao e iniciada por esse mecanismo e permanece parada.
- A versao 1.2.16 limita a copia externa a cinco conjuntos de backup por
  padrao, removendo banco e manifesto antigos juntos sem reduzir a retencao
  longa mantida no disco de dados. Quando `C:\BackupsJulianPlay` estiver
  sincronizada pelo Google Drive para computador, as exclusoes locais tambem
  mantem somente os cinco conjuntos mais recentes na nuvem. O limite pode ser
  alterado em Manutencao. A validacao do GitHub usa o Chromium instalado no
  runner quando o Google Chrome nao estiver disponivel e separa testes
  internos dos testes de navegacao para diagnostico claro.
- A versao 1.2.17 corrige a compatibilidade da validacao no GitHub Actions: o
  exportador do ambiente seguro calcula SHA-256 diretamente pela API .NET,
  sem depender de `Get-FileHash`. Processos isolados continuam limitados a 30
  segundos localmente e recebem 90 segundos quando `CI` esta definido, para
  tolerar runners mais lentos sem desativar a deteccao de travamentos.
- A versao 1.2.18 corrige a ordem da validacao do pacote no GitHub Actions. Em
  um checkout limpo, o workflow agora executa `CRIAR-PACOTE-APP.ps1` antes de
  `test:pacote-limpo`, pois os ZIPs gerados permanecem corretamente fora do
  Git e nao existem ate que o pacote seja construido no proprio runner.
- A versao 1.2.19 impede que a instalacao ou atualizacao de um cliente local
  sobrescreva a tarefa PM2 valida de outra instalacao no mesmo computador. A
  tarefa existente e preservada quando aponta para outro `start-pm2.ps1` que
  ainda existe. O problema foi identificado depois que a tarefa administrativa
  de `D:\julian-play` foi substituida pela copia de `C:\JulianPlay\app`, fazendo
  somente a porta 10000 subir no reinicio e causando 502 nas portas 10001 e 9000.
- A versao 1.2.20 completa o isolamento da atualizacao local: o atualizador nao
  executa mais `pm2 kill` nem salva uma lista parcial antes da reinstalacao, e o
  instalador em modo local pausa somente o processo que esta sendo atualizado.
  Assim, atualizar `C:\JulianPlay\app` nao derruba nem remove `julian-play-admin`
  e `julian-master` mantidos pelo ambiente administrativo em `D:\julian-play`.
- A versao 1.2.21 corrige uploads multipart com o campo CSRF: o leitor agora
  localiza a parte que realmente contem o arquivo, valida o token do formulario,
  limita o upload e confere a assinatura do conteudo antes de gravar imagens.
  O defeito anterior salvava o token CSRF de 64 caracteres como
  `logo-painel.png`; a logo valida da instalacao administradora foi restaurada
  em `D:\JulianPlayDados\admin\assets\logo-painel.png` sem alterar o banco.
- A pagina Campanhas passou a separar campanhas disponiveis do historico. A
  campanha `Amizade que vale presente` agora pode ser testada para um cliente ou
  iniciada diretamente nessa pagina, com a quantidade de clientes elegiveis e
  os mesmos controles de consentimento, horario, repeticao e lotes ja usados
  pelo servico existente.
- A versao 1.2.22 impede criar uma execucao de campanha fora da janela definida
  em Manutencao. A pagina desabilita o disparo geral e explica a regra atual;
  assim, dias nao permitidos deixam de aparecer incorretamente como falha de
  WhatsApp. Alertas de uma campanha que ultrapasse o horario orientam aguardar
  a janela configurada, em vez de afirmar incorretamente que o WhatsApp ficou
  instavel. O envio individual de teste permanece disponivel.
- O workflow de validacao usa `actions/checkout@v6` e `actions/setup-node@v6`,
  cujos runtimes internos sao compativeis com Node.js 24. Os testes da aplicacao
  continuam executados com Node.js 20 para reproduzir o ambiente local atual.
  O cancelamento de uma execucao antiga quando entra um push mais novo em
  `main` e intencional; a execucao mais recente deve ser usada como resultado.
- Retomada rapida em 02/08/2026: o ambiente principal foi migrado do VPS para
  `Julianelli-CP`, com codigo em `D:\julian-play`, dados persistentes em
  `D:\JulianPlayDados`, processos `julian-master` e `julian-play-admin` e o
  tunel `julian-play-casa`. A versao atual e 1.2.22. A regra de campanhas fora
  da janela configurada e a correcao de upload da logo ja estao no codigo.
  GitHub CLI foi instalado, mas a autenticacao local precisa ser renovada antes
  de novo uso. A atualizacao do workflow para Actions v6 foi enviada no commit
  `5ad8996`; a execucao #9 de `Validacao do Julian Play` concluiu com sucesso,
  assim como a execucao mais recente #10 do commit `854d37e`. O pacote externo
  foi recriado em
  `D:\julian-play\entrega-cliente-local\ENVIAR_AO_CLIENTE.zip`.
- Nao cancelar o VPS antes de validar HTTPS por outra rede, login, bancos,
  WhatsApp, reinicio do Windows e restauracao de backup.
- A versao 1.2.23 adiciona dois controles independentes em Manutencao para o
  robo responder mensagens recebidas e enviar mensagens iniciadas pelo painel
  ou por rotinas automaticas. Os controles iniciam ligados em instalacoes novas
  e nao sobrescrevem configuracoes existentes; com ambos desligados, o
  WhatsApp permanece conectado, mas o robo nao responde nem realiza envios
  proativos. A gravacao das opcoes antigas de resposta humanizada e fila tambem
  passou a respeitar corretamente o valor Desligado.
- O registro de reclamacao na pagina de campanhas nao exige mais descobrir e
  digitar o ID numerico do cliente. O formulario lista por nome e telefone
  somente quem teve envio confirmado naquela campanha; o backend resolve e
  valida o cliente pelo item da campanha antes de bloquear o marketing.
- Os clientes de cada execucao de campanha aparecem em paginas de 10 linhas.
  Campanhas repetidas no mesmo dia sao diferenciadas na lista e no cabecalho
  por numero da execucao, data e horario; cada link abre somente os clientes
  associados ao respectivo ID de campanha.
- A versao 1.2.24 reforca o bloqueio de preenchimento automatico nos campos
  sensiveis da Manutencao. Senhas de confirmacao, senha do kit e pasta de copia
  externa sempre abrem vazias; o WhatsApp de controle tambem permanece vazio
  quando ainda nao foi configurado, sem receber por engano o usuario salvo no
  navegador. O usuario de acesso exibido continua sendo o valor real gravado.
  O preenchimento automatico permanece permitido somente na pagina de login;
  nas demais paginas, todo campo de senha e protegido e aberto vazio, inclusive
  quando o navegador tenta preencher somente depois que o campo recebe foco.
  No Painel Mestre, usuario e senha de uma nova instalacao tambem iniciam
  vazios e precisam ser informados explicitamente; instalacoes existentes nao
  sao alteradas.
- Publicacao operacional de 04/08/2026: a correcao foi enviada no commit
  `0b7ebbf`. Durante o reinicio, uma tentativa de 
pm ci` deixou 
ode_modules`
  incompleto e o Painel Mestre entrou em reinicio continuo por falta do modulo
  `express`, causando 502 temporario. As dependencias foram restauradas com
  
pm install --omit=dev`; as portas 9000 e 10001 e os enderecos publicos
  `gestao.julianplay.com.br` e `painel.julianplay.com.br` voltaram a responder
  HTTP 200 e servem o codigo novo. Bancos e sessoes do WhatsApp nao foram
  alterados.
- A versao 1.3.0 consolida as prioridades operacionais. O deploy prepara e
  testa a release em diretorio temporario, fecha os bancos, cria copias
  verificadas do administrador, Painel Mestre e clientes, troca dependencias
  de forma atomica, exige `/ready` na versao esperada e faz rollback automatico
  do codigo e de 
ode_modules` em caso de falha. O PM2 aguarda sinal de
  prontidao e encerra HTTP, WhatsApp e SQLite de forma graciosa; somente os
  processos antes online retornam, e AMPLAYTV permanece parada.
- O monitoramento publico de `painel` e `gestao` fica disponivel para execucao
  manual pelo GitHub Actions. O agendamento recorrente foi removido porque a
  maquina de producao pode ficar desligada, o que geraria falhas esperadas.
  `/live` e `/ready` sao minimos; `/health` detalhado fica restrito a chamadas
  locais para nao publicar numeros e contatos do WhatsApp.
- A copia externa de backup agora e reaberta como SQLite, comparada por
  SHA-256 e usada preferencialmente no exercicio mensal de restauracao. A
  interface distingue outro disco de uma copia confirmada fora do computador.
- Mensagens proativas passam por uma fila persistente cifrada. Pendencias que
  ainda nao iniciaram sao retomadas; uma interrupcao durante o envio vira
  estado `incerto` para revisao manual, pois repetir automaticamente poderia
  duplicar uma mensagem que o WhatsApp recebeu antes da queda.
- A exclusao direta de clientes foi desativada. A area Privacidade exige senha
  atual, confirmacao do titular para exportar JSON e confirmacao literal para
  anonimizar. Dados pessoais e textos livres sao removidos em transacao;
  registros financeiros minimos e a trilha da solicitacao permanecem.
- O estado atual e os procedimentos de desastre foram consolidados em
  `docs/ESTADO-OPERACIONAL-ATUAL.md` e
  `docs/RECUPERACAO-E-CONTINGENCIA.md`.
- O runtime SQLite foi atualizado para `sqlite3` 6.0.1. A atualizacao foi
  validada em release isolada com 73 testes unitarios e 7 testes de navegador;
  
pm audit --omit=dev` passou sem vulnerabilidades conhecidas em 04/08/2026.
- A versao 1.3.1 corrige a leitura de `pm2 jlist` no Windows PowerShell 5.1.
  O ambiente real continha as chaves validas `username` e `USERNAME`, que o
  `ConvertFrom-Json` considerava duplicadas. Um normalizador Node agora devolve
  somente nome, status e porta, sem expor variaveis ou segredos do PM2. O deploy
  tambem sempre instala dependencias na release temporaria, salvo uso explicito
  de `-PularDependencias`, evitando confiar apenas na diferenca entre commits
  quando o commit foi criado diretamente na pasta de producao.
- Tentativa operacional de publicar 1.3.1 em 04/08/2026: a release isolada e
  seus testes passaram, os processos administrador e mestre foram fechados e
  os tres bancos foram copiados com verificacao. A troca de dependencias nao
  ocorreu porque a saida de 
pm test` escapou pelo pipeline de
  `PrepararRelease` e transformou o caminho temporario em uma colecao com
  valores vazios. O rollback religou `julian-play-admin` e `julian-master`,
  ambos prontos em 1.3.1 nas portas 10001 e 9000; `julian-play-cliente`
  permaneceu independente na porta 10000. O 
ode_modules` ativo nao foi
  trocado e ainda usa `sqlite3` 5.1.7.
- A versao 1.3.2 impede saida de comandos no pipeline, extrai e valida
  explicitamente a unica pasta temporaria autorizada antes de parar producao e
  remove a parada redundante de processos configurados para permanecer
  parados. Assim, a ausencia esperada de `julian-amplaytv` nao marca mais o
  rollback como falho.
- Tentativa operacional de publicar 1.3.2 em 04/08/2026: a release isolada,
  os 73 testes, os backups verificados e a troca de codigo foram concluidos,
  mas a prontidao procurou somente `PORT`. O Painel Mestre guarda a porta em
  `MASTER_PORT`, por isso o atualizador esperou 120 segundos, iniciou rollback
  e esperou mais 120 segundos sem informar progresso. Administrador e Mestre
  terminaram online e prontos em 1.3.2 nas portas 10001 e 9000; a instalacao
  independente `julian-play-cliente` continuou intocada na porta 10000. O
  rollback restaurou o 
ode_modules` anterior, ainda com `sqlite3` 5.1.7.
- A versao 1.3.3 normaliza `MASTER_PORT` como a porta de saude do Painel
  Mestre, recusa parar a producao se algum processo online administrado nao
  tiver porta identificada e mostra o progresso da prontidao a cada 15
  segundos. As tabelas repetitivas do PM2 foram suprimidas durante parada,
  inicio e rollback, mantendo somente mensagens operacionais concisas.
- A versao 1.3.4 amplia o campo Endereco MAC dos acessos por aplicativo para
  aceitar todas as letras de A a Z e numeros de 0 a 9. Tela e servidor aplicam
  a mesma normalizacao, em maiusculas e pares separados por dois-pontos, para
  que letras posteriores a F nao desaparecam durante a digitacao ou ao salvar.
- Incidente operacional em 05/08/2026: `painel.julianplay.com.br` retornou 502
  apesar do tunel `julian-play-casa` manter quatro conexoes ativas. O diagnostico
  do `cloudflared` confirmou a rota correta para `http://127.0.0.1:10001`; a
  origem estava parada porque a trava `.julian-play-admin.pid` continha o PID
  antigo `13188`, depois reutilizado pelo servico `KAPSService`. A trava obsoleta
  foi movida para um backup no proprio `DATA_DIR`, o PM2 recuperou a instalacao
  administradora e os endpoints local e publico `/ready` voltaram a responder
  na versao 1.3.4.
- A versao 1.3.5 corrige permanentemente a falsa trava causada por reutilizacao
  de PID. O arquivo passa a registrar PID, horario de inicio e identificador
  unico da execucao; no Windows, o sistema confirma tambem que o PID pertence
  ao mesmo processo Node iniciado naquele horario. Travas antigas com apenas o
  PID continuam compativeis e sao substituidas quando o PID pertence a outro
  programa, como ocorreu com o `KAPSService`.
- A versao 1.3.6 tambem tolera a sobreposicao normal de processos criada por
  `pm2 reload`: a nova instancia aguarda por ate 30 segundos a liberacao de uma
  trava valida antes de recusar a inicializacao. A protecao contra duas
  instancias permanece ativa; para recuperacao manual, `pm2 restart` continua
  sendo o comando preferencial para os paineis com sessao WhatsApp.
- Em 09/08/2026, uma instalacao local com um `mercadoPagoAccessToken` cifrado
  por chave antiga ficou incapaz de carregar o login porque a leitura global
  das configuracoes falhava. A correcao separa a leitura das credenciais de
  acesso e torna segredos opcionais indisponiveis degradacao segura: o texto
  cifrado fica preservado no banco, a integracao correspondente permanece
  indisponivel ate recuperar a chave original ou informar uma nova credencial,
  mas login, monitoramento e demais telas nao param. Nunca limpar esse valor
  cifrado como medida de recuperacao sem autorizacao do titular.
- Em 09/08/2026, o destino de copia externa da instalacao administradora foi
  corrigido de `C:\BackupsJulianPlay` (pasta apenas local) para
  `G:\Meu Drive\BackupsJulianPlay`, sincronizada pelo Google Drive. Foram
  copiadas e validadas por SHA-256 e `PRAGMA quick_check` as cinco copias de
  04 a 08/08; cada uma possui tambem seu manifesto. A configuracao permanece
  com limite de cinco backups no destino externo e com a protecao fora do
  computador confirmada. Nao tratar `C:\BackupsJulianPlay` como copia em
  nuvem sem confirmar sua sincronizacao.

## Consolidacao definitiva no drive D em 09/08/2026

- Os tres processos persistidos no PM2 foram revisados e homologados com
  codigo em `D:\julian-play` e dados isolados em:
  - administrador: `D:\JulianPlayDados\admin` (porta 10001);
  - Painel Mestre: `D:\JulianPlayDados\master` (porta 9000);
  - instalacao local independente: `D:\JulianPlayDados\cliente-local`
    (porta 10000).
- As variaveis internas salvas no `dump.pm2` tambem foram corrigidas. Isso e
  essencial: editar apenas `pm_exec_path` nao basta, pois o PM2 preserva um
  bloco `env` com os caminhos de dados antigos.
- O banco do administrador em D e a fonte operacional escolhida: tem os 12
  clientes, as campanhas, o historico mais completo e as imagens atuais do
  robo. Os bancos dos tres paineis passaram em `PRAGMA quick_check` e os tres
  endpoints `/ready` retornaram `ready: true` na versao 1.3.6 apos reinicio.
- As imagens atuais do robo estao em
  `D:\JulianPlayDados\admin\assets`; o WhatsApp administrador foi
  reconectado com sucesso depois do corte.
- Uma contingencia integral das copias anteriores do C, inclusive a
  instalacao comercial encontrada em `C:\JulianPlayClientes`, foi preservada
  em `D:\MigracaoJulianPlay\Consolidacao-C-20260809-123556` antes da
  limpeza. Os cinco backups externos verificados permanecem em
  `G:\Meu Drive\BackupsJulianPlay`.
- Foram removidas do C as pastas operacionais antigas
  `C:\bots\julian-play`, `C:\JulianPlayMaster`,
  `C:\JulianPlayClientes` e `C:\BackupsJulianPlay`. A pasta residual
  `C:\JulianPlay` nao deve ser usada por nenhum processo; sua remocao pode
  exigir assumir propriedade dos caches Chromium protegidos.

## WhatsApp e entrega de melhorias em 09/08/2026

- O envio de imagens do robo para conversas identificadas por `@lid` foi
  ajustado: a midia usa envio direto quando `getChat()` nao esta disponivel e
  a resposta curta passa como legenda da propria imagem. Assim imagem e texto
  chegam em um unico balao, sem a espera adicional entre dois envios.
- O processo tambem passou a agendar recuperacao do WhatsApp quando o Chrome
  interno fecha durante a inicializacao (`TargetCloseError`). Para aplicar uma
  mudanca compartilhada na instalacao administradora local, usar
  `pm2 restart julian-play-admin` e `pm2 save --force` em `D:\julian-play`.
- Convencao solicitada pelo responsavel: ao finalizar qualquer melhoria,
  sempre informar comandos prontos para (1) revisar/adicionar apenas os
  arquivos alterados, commit e push para `origin main`; (2) atualizar o
  servidor; (3) recriar o pacote local; (4) gerar o ZIP externo; e (5)
  atualizar instalacoes locais. A versao no GitHub apenas fica disponivel;
  cada instalacao precisa executar seu deploy/atualizacao para carregar o
  novo codigo.
- A partir de 10/08/2026, o ZIP externo de entrega possui sempre o nome fixo
  `entrega-cliente-local\ENVIAR_AO_CLIENTE.zip`. O gerador o substitui a cada
  execucao e remove somente ZIPs externos antigos que ele proprio criou
  (`JULIAN-PLAY-*.zip` e `ENVIAR_AO_CLIENTE-v*.zip`), inclusive os armazenados
  em `ARTEFATOS_GERADOS`. O ZIP interno
  `ENVIAR_AO_CLIENTE\julian-play-app.zip` permanece necessario para o
  instalador e o atualizador locais.

## reCAPTCHA v2 opcional em 11/08/2026

- Os logins do Painel Mestre e dos paineis de clientes suportam Google
  reCAPTCHA v2 de caixa de selecao. Ele somente fica ativo quando as duas
  variaveis de ambiente `RECAPTCHA_SITE_KEY` e `RECAPTCHA_SECRET_KEY` existem;
  sem ambas, permanece o CAPTCHA matematico assinado, preservando a operacao
  local sem internet.
- A validacao do token acontece no servidor e falha fechada quando o Google
  nao responde. `RECAPTCHA_ALLOWED_HOSTNAMES` permite restringir os hostnames
  devolvidos pelo Google. As chaves nao devem ser registradas neste arquivo,
  no Git nem no pacote entregue ao cliente. O procedimento esta em
  `docs/RECAPTCHA-GOOGLE.md`.

## Correcao do deploy local em 11/08/2026

- O atualizador passou a incluir explicitamente `julian-master`,
  `julian-play-admin` e `julian-play-cliente` na parada coordenada antes dos
  backups. O backup tambem tenta novamente por ate 45 segundos se o Windows
  ainda estiver liberando o arquivo apos a parada. Isso evita tentar copiar
  um banco SQLite ainda aberto por outro painel no arranjo consolidado do
  drive D. O atualizador tambem confere a porta exclusiva da instalacao:
  se um 
ode.exe` estiver atendendo nela sem o status `online` no PM2, o
  atualizador primeiro solicita `pm2 stop` para desativar o autorestart;
  somente se a porta continuar ocupada confere e encerra o Node. O processo e
  recriado pelo PM2 ao fim. O rollback do caso anterior foi confirmado pelo
  proprio atualizador; nenhuma versao parcial foi publicada. O estado interno
  de processo deste script usa a propriedade `porta`; alteracoes futuras devem
  preservar esse nome para que a porta recuperada possa ser atualizada sem
  erro de propriedade no PowerShell.

## Consistencia de paineis nos cadastros em 11/08/2026

- Ao retirar um painel da secao principal de um cliente, a mesma referencia
  agora e limpa das linhas de acesso por aplicativo antes de salvar. A regra
  tambem e aplicada no servidor, impedindo que uma conexao antiga recoloque o
  painel removido no cadastro ao abri-lo novamente. Os demais dados daquela
  conexao sao preservados.

## Recuperacao segura do WhatsApp em 13/08/2026

- A Manutencao passou a oferecer **Corrigir conexao** na area Saude do robo.
  A acao reinicia somente o cliente WhatsApp e tenta reutilizar a sessao
  existente; nao remove QR, `.wwebjs_auth`, banco, configuracoes nem
  conversas. O comando separado **Gerar novo QR Code** continua sendo a acao
  destrutiva de sessao, para ser usada somente quando a recuperacao segura nao
  resolver.
- A inicializacao pelo Windows continua sendo feita pela tarefa `Julian Play -
  Iniciar PM2`, que executa `start-pm2.ps1` no boot. O script mantem processos
  que `pm2 resurrect` ja restaurou e so inicia os ausentes pelo ecossistema;
  nao recicla o administrador/Mestre logo apos restaurar. Nunca manter a mesma conta WhatsApp
  ativa em duas instalacoes ou duas maquinas ao mesmo tempo: isso pode deixar
  uma tela aguardando QR enquanto outra instancia ainda envia mensagens.

## Supervisao de inicializacao do WhatsApp em 14/08/2026

- `start-pm2.ps1` aguarda somente o tempo restante ate 25 segundos apos o
  boot do Windows antes de restaurar o PM2. Isso da tempo para rede e servicos
  basicos subirem antes de iniciar o Chrome invisivel do WhatsApp.
- Se o navegador falhar ao iniciar, o bot tenta reconectar de forma limitada
  (padrao: tres tentativas). Tambem ha supervisoes seguras aos 45 e 120
  segundos de inicializacao para o caso de o navegador travar sem emitir erro.
  Nenhuma dessas acoes remove `.wwebjs_auth`, QR, banco ou configuracoes.
- Estados que exigem intervencao no celular (`aguardando_qr` e
  `falha_autenticacao`) nao entram em repeticao automatica. A correcao manual
  permanece no painel autenticado, em **Manutencao > Corrigir conexao**; a
  tela publica de QR nao executa reinicios remotos.

## Cofre de credenciais e rota QR em 14/08/2026

- A rota `/qr` e o endpoint `/qr/status` permanecem atras do mesmo login e
  da mesma licenca do painel. O teste automatizado impede que o roteador seja
  montado antes de `protegerPainel`.
- A chave do cofre passou a ser persistida em
  `DATA_DIR/.julian-play-cofre.json`, fora do Git, do codigo e do pacote de
  entrega. Na primeira execucao de uma instalacao antiga sem chave propria,
  o token de licenca atual e gravado uma unica vez como chave legada; depois
  disso, renovar ou trocar o token de licenca nao torna as credenciais
  existentes ilegiveis. A chave segue apenas dentro de um kit de recuperacao
  protegido por senha forte.
- Nunca apagar esse arquivo do `DATA_DIR`. Se dados ja estiverem cifrados por
  uma chave perdida, nao substituir nem recriar o banco: procurar um kit de
  recuperacao que contenha a chave original; caso ele nao exista, manter os
  dados e cadastrar novamente somente as credenciais que ficaram inacessiveis.
- Quando varios processos PM2 compartilham `D:\julian-play` como codigo, o
  `.julian-play-install.json` da raiz pode pertencer apenas ao painel
  administrador. `resolverConfiguracaoInstalacao()` compara o `appName` do
  arquivo com `JULIAN_PLAY_APP_NAME`: se forem diferentes, usa o `DATA_DIR` e
  a porta do ambiente do processo. Essa regra e obrigatoria para impedir que
  cliente, administrador e mestre leiam o banco ou o cofre uns dos outros.
- Se uma instalacao antiga ja tiver `JULIAN_SECRET_KEY` no ambiente do PM2,
  mas ainda nao possuir `.julian-play-cofre.json`, a primeira inicializacao
  grava a mesma chave no seu proprio `DATA_DIR`. Isso preserva a leitura de
  dados existentes e elimina dependencia do ambiente temporario do PM2.

## Bônus Mensal controlado em 19/08/2026

- O catálogo garante o plano técnico **Bônus Mensal** (30 dias e R$ 0,00),
  inclusive em instalações que já possuíam catálogo de planos personalizado.
  Ele só é oferecido na edição de clientes com saldo de `bonusMeses`; um
  contrato de bônus em andamento continua visível apenas para poder salvar
  alterações que não iniciem um novo ciclo.
- A confirmação de uso ocorre no servidor: não é possível criar cliente novo
  diretamente com esse plano nem usar saldo inexistente alterando o formulário.
  Ao iniciar um ciclo novo, uma transação SQLite reduz exatamente um crédito e
  grava em `cliente_pagamentos` o lançamento **Bônus mensal**, de R$ 0,00,
  incluindo vencimento e saldo antes/depois. A repetição do mesmo vencimento
  não desconta novamente; também fica uma nota auditável no histórico do
  cliente apontando para o registro do Financeiro.

## reCAPTCHA em instalações locais em 19/08/2026

- Chaves reCAPTCHA cadastradas para domínios públicos não são válidas em
  `localhost` nem nos IPs privados da rede local. O login agora seleciona o
  reCAPTCHA somente quando o acesso chega por hostname público; em
  `localhost`, loopback ou rede privada ele usa o CAPTCHA matemático assinado
  já existente. A validação do POST segue exatamente a mesma regra da tela,
  evitando tanto o erro visual do Google quanto uma divergência de segurança.

## Atualização local com confirmação visual em 19/08/2026

- O atualizador entregue ao cliente agora mostra um cabeçalho no lançador,
  mantém a janela aberta ao fim e aguarda até 120 segundos pelo endpoint
  local `/ready` antes de declarar sucesso e abrir o navegador. Isso evita a
  falsa impressão de atualização concluída quando o PM2 ainda está iniciando.
  Em caso de prazo excedido, a atualização falha de forma explícita e segue o
  fluxo já existente de reabrir/restaurar a instalação anterior, sem tocar em
  banco, backups, configurações ou sessão do WhatsApp.

## Ficha rápida e busca operacional em 23/08/2026

- A ficha de edição do cliente passou a reunir no topo origem/indicador, bônus
  mensal disponível e o último contato persistido do robô/WhatsApp, além de
  status, vencimento e último pagamento que já eram exibidos.
- A busca de clientes também encontra MAC, ID do aplicativo, usuário IPTV,
  aplicativos, dispositivos e painéis, preservando a pesquisa já existente por
  nome, telefone, plano, origem, indicador e tags.
- A melhoria usa os campos existentes e não cria migração nem altera os bancos.
- A orientação de entrega foi corrigida para usar `D:\julian-play\deploy.ps1`
  no computador de produção atual. `C:\bots\julian-play` é um caminho
  histórico removido na consolidação de 09/08/2026 e não deve mais aparecer
  como comando operacional atual.

## Auditoria e renovação operacional na versão 1.3.8

- A migração formal `011` cria `cliente_auditoria`, uma linha do tempo
  estruturada com campo alterado, valores anterior/novo, responsável, origem,
  motivo e data. Senhas não entram na auditoria; conexões registram somente os
  dados operacionais necessários e omitem suas senhas.
- A edição do cliente registra mudanças de plano, datas, status, aplicativos,
  dispositivos, painéis, conexões, MAC, ID do aplicativo, origem, indicação,
  bônus e autorização de marketing. Renovação, alteração/remoção de pagamento,
  aplicação de bônus e envios em lote também identificam o responsável.
- O histórico unificado da ficha passou a exibir os eventos da auditoria junto
  com financeiro, notas, atendimentos e interações do robô.
- A lista de clientes oferece os filtros `Vence hoje`, `Vence em até 3 dias` e
  `Teste vencido`. Clientes explicitamente selecionados podem receber aviso ou
  cobrança em lote, com confirmação, limite de 50 por operação, envio
  sequencial, validação de elegibilidade e registro individual do resultado.

## Ajuste visual posterior da versão 1.3.8

- As caixas de seleção e a barra de ações em lote foram retiradas da lista de
  clientes, restaurando a tabela compacta anterior. O serviço protegido de lote
  permanece no backend, mas não é exposto nessa tela.
- Os cards da ficha rápida não abreviam mais vencimento, origem/indicação nem o
  último contato com reticências. O conteúdo pode quebrar linha e aparecer por
  completo dentro de cada bloco.

## Navegação em páginas longas na versão 1.3.10

- O layout compartilhado do painel possui um botão flutuante para voltar
  suavemente ao topo. Ele só aparece quando a página realmente possui rolagem e
  o usuário já desceu, permanecendo oculto em páginas curtas e no início.
- O botão respeita telas pequenas e áreas seguras de celulares, possui foco de
  teclado, texto acessível e funciona em todas as páginas renderizadas pelo
  layout administrativo compartilhado.

## Campos protegidos da anonimização na versão 1.3.11

- Os campos `Digite ANONIMIZAR` e `Senha atual do painel` abrem sempre vazios.
  Além dos bloqueios gerais contra gerenciadores de senhas, ambos ficam somente
  leitura até receberem foco e são limpos nesse momento, impedindo que usuário
  ou senha salvos pelo navegador apareçam automaticamente na ação irreversível.

## Exclusão definitiva sem financeiro na versão 1.3.12

- Qualquer cadastro sem pagamentos, cobranças ou renovações financeiras pode
  ser excluído definitivamente na área Privacidade, inclusive se já tiver sido
  anonimizado. A ação exige motivo, a palavra literal `EXCLUIR`, senha atual e
  confirmação visual; referências auxiliares são removidas ou desvinculadas em
  transação e o cliente deixa de aparecer na lista.
- Se existir qualquer registro financeiro, a exclusão é recusada no serviço e
  permanece disponível somente a anonimização, preservando receita e auditoria.
- Os títulos e estados vazios dos históricos de pagamentos e atendimento agora
  usam o mesmo espaçamento interno dos demais blocos da ficha.

## Exclusão definitiva ampliada na versão 1.3.13

- A exclusão definitiva pode ser usada em qualquer cliente quando o operador
  realmente desejar remover também seus históricos vinculados. Se houver
  pagamentos, cobranças ou renovações, a tela mostra as quantidades e exige a
  confirmação reforçada `EXCLUIR TUDO`, além de motivo, senha atual e diálogo
  final. Sem financeiro, permanece a confirmação `EXCLUIR`.
- A operação apaga em transação pagamentos, cobranças, fila de renovação,
  campanhas vinculadas, leads vinculados, testes, interações, avisos, registros
  de privacidade e o cadastro. Um evento administrativo mínimo registra que a
  exclusão ocorreu, sem preservar os dados pessoais removidos.

## Paginação configurável na versão 1.3.14

- As telas paginadas iniciam com 6 registros por página e permitem escolher
  6, 10, 20, 40, 60, 80 ou 100. A quantidade escolhida acompanha os links de
  página e filtros atuais; ao mudar a quantidade, a navegação retorna à página
  1 para evitar uma página inexistente.
- Clientes, financeiro, campanhas, vencimentos do painel, apps, dispositivos,
  painéis e históricos internos da ficha usam o mesmo controle. Históricos de
  atendimento e linha do tempo possuem parâmetros independentes para uma
  escolha não alterar a outra.

## Continuidade após renomear ou recriar a pasta `.codex` em 25/08/2026

- Este arquivo versionado, `AGENTS.md`, o código e o histórico do Git são a
  fonte de continuidade do projeto. O histórico local de conversas da pasta
  `C:\Users\carlo\.codex` é auxiliar e pode deixar de estar disponível se a
  pasta for renomeada; isso não altera o código, os bancos nem os pacotes do
  Julian Play.
- Antes de renomear a pasta `.codex`, concluir a mudança pendente, conferir
  `git status`, criar o commit e fazer `git push origin main`. Não considerar
  uma melhoria preservada no GitHub enquanto o push não tiver sido concluído.
- Uma sessão nova deve abrir `D:\julian-play`, ler `AGENTS.md` e este arquivo
  por completo, executar `git status --short`, `git log -5 --oneline` e
  `git fetch origin`. Se houver alterações locais, preservá-las e descobrir sua
  origem antes de atualizar ou editar arquivos sobrepostos.
- Estado funcional acumulado até aqui: ficha rápida e busca ampliadas;
  auditoria e histórico unificado; filtros de renovação; cards sem reticências;
  botão flutuante de voltar ao topo; campos protegidos de anonimização vazios;
  exclusão definitiva com confirmação reforçada; espaçamento dos históricos;
  e paginação configurável iniciando em 6 registros na versão 1.3.14.
- Toda melhoria concluída deve continuar usando a sequência: atualizar versão
  quando aplicável; atualizar este contexto; validar JavaScript com
  
ode --check`; executar 
pm.cmd test` e `git diff --check`; recriar o pacote
  oficial com `CRIAR-PACOTE-APP.ps1`; informar o SHA-256; e entregar comandos
  prontos para commit/push, deploy de produção, geração do pacote, ZIP externo,
  instalação nova e atualização local.
- O computador de produção atual usa `D:\julian-play\deploy.ps1`. O caminho
  antigo `C:\bots\julian-play` é apenas histórico e não deve voltar a ser usado
  nos comandos atuais.
- Artefatos gerados (`ENVIAR_AO_CLIENTE.zip` e `julian-play-app.zip`) não devem
  ser adicionados ao Git. O conteúdo versionado deve permanecer livre de
  bancos, sessões do WhatsApp, backups, arquivos locais e segredos.

### Comando de retomada para uma sessão nova

> Retome o projeto em `D:\julian-play`. Leia `AGENTS.md` e
> `CONTEXTO-PARA-CODEX.md` por completo, confira `git status`, os cinco últimos
> commits e a diferença para `origin/main`. Preserve qualquer alteração local e
> continue seguindo a validação, o GitHub, a geração de pacotes e os comandos de
> aplicação definidos no projeto.

## Ícone da aba do navegador na versão 1.3.15

- As páginas do painel e do login usam a logo configurada da instalação como
  favicon ao lado do título da aba do navegador. Quando a instalação ainda não
  possui logo personalizada, o sistema usa `assets/Logo.png` como padrão.

## Ícone da aba do Painel Mestre na versão 1.3.16

- Todas as páginas HTML do Painel Mestre, incluindo login, painel principal,
  saúde, logs, históricos, licenças e renovações, usam `assets/Logo.png` como
  favicon ao lado do título da aba do navegador.

## Painel compacto e paginação pela altura na versão 1.3.17

- Em desktop, o Painel usa tipografia e espaçamentos mais compactos, com cards,
  campanha, receita e linhas dimensionados pelo próprio conteúdo para aproveitar
  melhor a altura visível sem afetar as demais telas nem o layout móvel.
- A lista de clientes com vencimento próximo calcula quantas linhas, entre uma
  e seis, cabem no espaço restante da janela e ajusta automaticamente a
  paginação. Assim, clientes excedentes seguem para a próxima página antes de
  provocar rolagem vertical no Painel.

## Tipografia do Painel alinhada à página Clientes na versão 1.3.18

- O Painel preserva a distribuição compacta e a paginação calculada pela altura,
  mas volta a usar a escala tipográfica confortável da página Clientes. Título,
  subtítulos, métricas, botões, receita e vencimentos deixam de aparecer
  excessivamente pequenos em monitores de alta resolução.

## Distribuição do CRM na versão 1.3.19

- Relatório comercial usa duas colunas no desktop e uma no celular, com
  nomes e contagens separados. Deixou de reutilizar o grid de vencimentos.
- Funil possui larguras equilibradas, ações alinhadas à esquerda, filtros
  em linha quando há espaço e rótulos por campo no celular. Textos longos
  quebram linha; telas intermediárias podem rolar somente a tabela.
- Mudança visual compartilhada pelos painéis que possuem CRM, incluindo a
  instalação local. Não altera permissões, rotas de ação, banco ou WhatsApp.

## Filtros de Atendimentos na versão 1.3.20

- Busca, status e botão Filtrar ficam em linha ao lado do título da lista no
  desktop e se reorganizam no celular. Alteração somente visual, compartilhada
  por instalações com Atendimentos, sem mudar filtros, permissões ou dados.

## Abordagem comercial de leads na versão 1.3.21

- O cadastro de leads permite escolher o plano de interesse usando o catálogo
  comercial ativo, preservando interesses antigos que tenham sido digitados
  livremente.
- A mensagem de acompanhamento identifica a empresa configurada (com fallback
  para Julian Play), apresenta os planos e valores disponíveis e orienta o
  interessado a responder com o número do plano desejado ou pedir atendente.
- O plano interno Bônus Mensal não aparece no seletor nem na mensagem enviada
  ao lead; a numeração comercial começa no primeiro plano vendável.
- A mudança é compartilhada entre instalações e não altera permissões, banco,
  sessões do WhatsApp ou dados já cadastrados.

## Reenvio periódico de campanhas na versão 1.3.22

- Uma nova execução da campanha não bloqueia mais permanentemente clientes que
  tiveram envio confirmado em meses anteriores. A proteção contra repetição
  passa a usar o limite semanal configurado, atualmente de uma campanha por
  cliente a cada sete dias.
- Retomadas continuam usando os itens pendentes da mesma execução e não
  reenviam para quem já foi concluído nela. Consentimento, opt-out, testes,
  telefone, limite diário e pausa por erros permanecem protegidos.
- Os registros históricos `ja_enviado` existentes são preservados apenas como
  auditoria; não impedem novas campanhas após o período de proteção.

## Retenção segura da fila do WhatsApp na versão 1.3.23

- Mensagens persistentes continuam guardando o conteúdo cifrado enquanto estão
  pendentes, processando, incertas ou com falha, permitindo retomada segura.
- Depois que o WhatsApp confirma o envio, texto e mídia são eliminados do banco;
  protocolo, tipo, destino, descrição, datas, status e ID da mensagem permanecem
  disponíveis para auditoria.
- Na inicialização, conteúdos de envios antigos já concluídos também são
  descartados. Isso evita que imagens de campanhas façam o banco crescer vários
  megabytes por destinatário sem reduzir a confiabilidade da fila.
- A página de Campanhas calcula antes do disparo quantos clientes receberão e
  quantos serão excluídos por limite semanal, teste, telefone ausente ou limite
  diário; a confirmação usa o total realmente previsto para envio.
- O `deploy.ps1` testa o acesso ao daemon PM2 antes de iniciar a atualização e
  orienta abrir o PowerShell como Administrador quando não houver permissão,
  evitando uma aplicação parcial com resultado final ambíguo.

## Otimização protegida do banco na versão 1.3.24

- A área Manutenção mostra o tamanho físico do SQLite, o espaço já livre que
  pode ser recuperado e o volume cifrado ainda necessário para mensagens
  pendentes, incertas ou com falha.
- A ação `Otimizar banco com backup` exige senha atual e confirmação visual.
  Antes de qualquer limpeza, cria e valida um backup local e também tenta a
  cópia externa configurada.
- A otimização elimina somente o conteúdo de mensagens cujo envio já foi
  confirmado e sessões administrativas revogadas ou expiradas há mais de 90
  dias. Clientes, financeiro, campanhas, configurações, backups e conteúdo de
  mensagens ainda recuperáveis permanecem preservados.
- Depois da limpeza, o SQLite executa `VACUUM` e `PRAGMA quick_check`. O espaço
  liberado, o backup e as quantidades removidas ficam registrados na auditoria.

## Dependências e catálogos separados na versão 1.3.25

- As dependências compatíveis receberam as correções disponíveis pelo
  
pm audit fix`, sem `--force` e sem trocar versões principais do Express ou
  do navegador usado pelo WhatsApp.
- A auditoria ainda aponta vulnerabilidades transitivas em `extract-zip` e
  `qs`. A primeira só é corrigida pelo Puppeteer 25, ainda não declarado pelo
  `whatsapp-web.js` 1.34.7; a segunda ainda afeta a versão mais recente do
  Express 4. Essas atualizações ficam bloqueadas até existir caminho compatível
  ou até uma migração testada para Express 5 e Puppeteer 25.
- As rotas CRUD de Planos, Apps e Dispositivos foram retiradas do arquivo
  histórico `clientesRoute.js` e movidas para `routes/catalogosRoute.js`.
  Renderização, paginação, serviços e proteção global do painel permanecem os
  mesmos nos quatro perfis de instalação.

## Rotas de Painéis separadas na versão 1.3.26

- Listagem, criação, edição, teste de API, reagendamento de renovação, gravação
  e exclusão de Painéis foram movidos de `clientesRoute.js` para o módulo
  `routes/paineisRoute.js`.
- O novo módulo recebe explicitamente suas telas e serviços. Testar a API e
  salvar credenciais continuam protegidos pelo mesmo middleware de confirmação
  da senha atual; a proteção global de login e licença continua aplicada antes
  do roteador principal.
- A extração é compartilhada pelos quatro perfis e não altera bancos,
  configurações, tokens cifrados, integrações ou dados existentes.

## Registro permanente de melhorias em 07/09/2026

- Toda funcionalidade, correção, refatoração relevante, migração ou alteração
  operacional deve atualizar na mesma entrega este contexto e
  `AUDITORIA-MELHORIAS.md`; `AGENTS.md` deve ser atualizado quando surgir uma
  regra permanente de desenvolvimento, validação, segurança ou operação.
- O registro deve identificar versão, perfis afetados, preservação de dados,
  testes executados, limitações conhecidas e ações manuais posteriores. Nenhum
  desses arquivos pode conter segredos ou dados pessoais de clientes.
- Depois de push para `main`, a execução `Validacao do Julian Play` deve ser
  acompanhada até o resultado final quando a API do GitHub estiver disponível.

## Manutenção de banco e backups separada na versão 1.3.27

- A página principal de Manutenção e as rotas de diagnóstico, backup manual,
  teste de restauração, compactação do SQLite, restauração, exportação cifrada
  e cópia externa foram movidas para `routes/manutencaoBackupsRoute.js`.
- Confirmação da senha e bloqueios por perfil permanecem injetados nas mesmas
  ações críticas. Dados, bancos, sessões do WhatsApp, configurações e arquivos
  de backup não são alterados por esta refatoração.
- A mudança é compartilhada pelos quatro perfis. Rotas de importação,
  configurações e controle do WhatsApp permanecem temporariamente no roteador
  histórico para serem separadas em etapas menores e verificáveis.

## Monitoramento, retenção e CRM na versão 1.3.28

- O workflow de monitoramento público roda automaticamente a cada 15 minutos e
  permanece disponível manualmente. Cada serviço é testado até três vezes com
  intervalo; a execução e o webhook só falham/alertam depois de três falhas
  consecutivas, reduzindo alarmes por oscilações momentâneas.
- Manutenção mostra quantos eventos operacionais com mais de 365 dias podem ser
  removidos. A limpeza permite retenção de 180 ou 365 dias, exige senha e
  confirmação, cria backup verificado, compacta e valida o SQLite.
- Eventos de PIX, PayPal, pagamentos, renovações externas, segurança,
  privacidade, auditoria, exclusões e reclamações de campanha são preservados
  permanentemente pela política; somente eventos operacionais antigos entram
  na prévia e na exclusão.
- As rotas de CRM e leads foram movidas para `routes/crmRoute.js`, preservando
  filtros, histórico, conversão/criação de cliente e envio pelo WhatsApp. A
  refatoração é compartilhada pelos quatro perfis e não altera dados.
- As vulnerabilidades transitivas do Puppeteer/WhatsApp e Express continuam
  documentadas e não recebem 
pm audit fix --force`.

## Rotas de Atendimentos separadas na versão 1.3.29

- Listagem e filtros de Atendimentos, abertura pela página geral ou ficha do
  cliente, alteração de status, exclusão e acompanhamento pelo WhatsApp foram
  movidos para `routes/atendimentosRoute.js`.
- Notas na ficha, textos, redirecionamentos, proteção global de login/licença e
  verificação da conexão do WhatsApp permanecem iguais. A refatoração é
  compartilhada pelos quatro perfis e não altera dados, configurações ou
  sessões.

## Financeiro e controles do WhatsApp separados na versão 1.3.30

- A página Financeiro e sua exportação CSV foram movidas para
  `routes/financeiroRoute.js`, preservando filtros, paginação, clientes e BOM
  UTF-8 do arquivo exportado.
- Proteção de envios proativos, novo QR Code, reconexão segura e troca do
  número do robô foram movidos para `routes/manutencaoWhatsappRoute.js`.
- A troca de número continua bloqueada na instalação administradora e deve ser
  feita pelo Painel Mestre. Reconexão continua preservando a sessão atual;
  novo QR e proteção mantêm os mesmos registros de auditoria.
- As mudanças são compartilhadas pelos quatro perfis e não alteram bancos,
  configurações ou sessões. As demais configurações da Manutenção continuam
  no roteador histórico para extração posterior.

## Configurações da Manutenção separadas na versão 1.3.31

- Licença, identidade do robô, imagens das mensagens, PIX, provedor PIX,
  PayPal, monitoramento e credenciais de acesso foram movidos para
  `routes/manutencaoConfiguracoesRoute.js`.
- As proteções por senha e os bloqueios centrais por perfil continuam na mesma
  ordem das rotas anteriores. O teste de monitoramento mantém a verificação de
  permissão antes de enviar pelo WhatsApp.
- Uploads continuam restritos ao `DATA_DIR` da instalação, preservando imagens
  e configurações já gravadas. Nenhum banco, sessão ou configuração inicial foi
  alterado.

## Cadastro e ações de clientes separados na versão 1.3.32

- `routes/clientesAcoesRoute.js` reúne 22 rotas de cadastro, ficha individual,
  edição de pagamentos, renovação, bônus, notas e mensagens individuais,
  incluindo PIX, PayPal, modelos e teste individual de campanha. Os handlers
  foram extraídos sem alterar textos, validações ou redirecionamentos.
- Status e consentimento de campanhas continuam passando por `salvarCliente`,
  com autoria e motivo de alteração. A ficha consulta os mesmos históricos e
  a elegibilidade de exclusão. Exportação, anonimização e exclusão definitiva
  permanecem em `privacidadeRoute.js`, com senha e confirmações existentes;
  a exclusão direta continua desativada.
- O módulo recebe telas e serviços explicitamente e mantém o bloqueio de
  renovação duplicada por instância do roteador. Login, licença e contexto de
  auditoria continuam aplicados antes das ações.
- Impacto: compartilhado pelo painel administrador de clientes, cliente
  comercial no servidor e instalação local. O Painel Mestre mantém suas
  próprias rotas sem alteração. Bancos, configurações, consentimentos já
  gravados, históricos, backups e sessões do WhatsApp são preservados;
  não há migração, seed nem ação manual adicional após deploy/atualização.
- Validação: 
ode --check` nos JavaScripts alterados, comparação dos 22
  handlers com a versão anterior, sete testes novos de comportamento e
  montagem em banco temporário, suíte 
pm.cmd test`, `git diff --check`,
  geração oficial e teste do pacote limpo. Navegação em navegador não foi
  executada nesta entrega.
- Limitação: renderização e auxiliares compartilhados permanecem no arquivo
  histórico. Próximas etapas: controles operacionais restantes da Manutenção;
  dashboard e listagens; modelos de mensagens; preparação comercial e
  renovação; revisão final do agregador.

## Central de Pendências Operacionais na versão 1.3.33

- A rota autenticada `/pendencias` reúne em uma fila diária clientes vencidos
  ou vencendo, testes próximos do fim, retornos atrasados de CRM e
  atendimentos, cobranças sem conclusão, falhas ou incertezas da fila do
  WhatsApp, renovações externas com falha, campanhas pausadas, WhatsApp
  desconectado e ausência de backup verificado nas últimas 36 horas.
- Cada item mostra prioridade, área responsável, cliente ou origem, referência
  de prazo e um link para resolver na tela que já controla aquele domínio. A
  central oferece busca, filtros por prioridade e área e paginação configurável.
- O serviço consulta somente o banco do `DATA_DIR` da instalação e o estado
  operacional do próprio processo. Não persiste uma cópia das pendências: ao
  resolver a condição na origem, ela deixa a lista, enquanto pagamentos,
  notas, eventos, campanhas e demais trilhas continuam preservando a auditoria.
- A mudança afeta o painel administrador, clientes comerciais provisionados e
  instalações locais. O Painel Mestre continua com sua Central de Saúde e não
  recebe funções duplicadas. Não há migração, seed, novos valores iniciais ou
  ação manual posterior ao deploy/atualização.
- Validação: 
ode --check` nos arquivos JavaScript, três testes específicos em
  bancos temporários, suíte interna com 136 testes, oito testes Playwright em
  Chrome incluindo navegação e filtro da central, `git diff --check`, geração
  oficial e teste de instalação limpa do pacote.

## Conciliação financeira diária na versão 1.3.34

- A rota autenticada `/financeiro/conciliacao` oferece uma conferência
  diagnóstica que também roda automaticamente 60 segundos após iniciar o
  processo e, depois, a cada 24 horas.
- A rotina compara cobranças PIX aprovadas com `cliente_pagamentos` e o cadastro
  atual do cliente. Ela aponta cobrança sem pagamento vinculado, vínculo cujo
  pagamento foi removido, diferença entre os valores da cobrança e do
  pagamento e vencimento do cliente anterior ao novo vencimento registrado no
  pagamento.
- O diagnóstico não altera receita, pagamento, cobrança, vencimento ou acesso.
  As divergências entram na Central de Pendências e direcionam para a própria
  tela de conciliação. Cada execução registra `pagamento_conciliacao` nos
  eventos do sistema, inclusive quando não encontra divergências.
- A mudança afeta o painel administrador, clientes comerciais provisionados e
  instalações locais. O Painel Mestre permanece inalterado. Cada processo lê
  somente o banco de seu `DATA_DIR`; não há tabela, migração, seed, configuração
  inicial ou ação manual posterior ao deploy/atualização. Bancos,
  configurações, pagamentos, históricos, backups e sessões são preservados.
- Validação: 
ode --check` nos arquivos JavaScript, três testes específicos em
  bancos temporários, suíte interna com 139 testes, testes Playwright em Chrome,
  `git diff --check`, geração oficial e teste de instalação limpa do pacote.

## Detecção segura de clientes duplicados na versão 1.3.35

- O serviço `services/clientesDuplicadosService.js` detecta coincidências fortes
  entre cadastros não anonimizados: WhatsApp normalizado com pelo menos dez
  dígitos e endereço MAC válido, tanto no campo legado quanto nos acessos de
  aplicativo. Coincidências relacionadas são reunidas em um único grupo.
- A rota autenticada `/clientes/duplicados` mostra o motivo e oferece acesso à
  edição de cada ficha. A lista de clientes ganhou o atalho `Ver duplicados` e
  cada grupo também aparece na Central de Pendências.
- Não existe fusão, exclusão ou alteração automática. Ao corrigir o identificador
  incorreto na ficha, a pendência desaparece na próxima consulta; todo histórico
  continua associado ao cadastro original.
- A mudança afeta o painel administrador, clientes comerciais provisionados e
  instalações locais. O Painel Mestre permanece inalterado. O serviço usa apenas
  o banco do `DATA_DIR` da própria instalação, sem tabela, migração, seed ou novo
  valor inicial. Bancos, configurações, pagamentos, históricos, backups e
  sessões são preservados, sem ação manual posterior à atualização.
- Validação: três testes específicos em bancos temporários, suíte interna,
  Playwright em Chrome, 
ode --check`, `git diff --check`, geração oficial e
  teste de instalação limpa do pacote.

## Ações administrativas na Central de Pendências na versão 1.3.36

- Cada item da Central agora oferece `Editar`, `Concluir` e `Excluir`. A edição
  permite título, detalhe, observação interna e prioridade; concluir e excluir
  ocultam a chave até que ela seja reaberta por uma edição.
- O banco de cada instalação cria, de forma idempotente, a tabela auxiliar
  `pendencias_controle`, que guarda somente a decisão administrativa e seus
  metadados. Clientes, pagamentos, campanhas, atendimentos e históricos das
  tabelas de origem não são copiados nem modificados.
- As três ações usam as proteções globais de autenticação e CSRF, registram
  eventos `pendencia_editada`, `pendencia_concluida` ou `pendencia_excluida` e
  redirecionam com confirmação visível. Ao corrigir a origem, a pendência
  calculada deixa de aparecer independentemente do controle auxiliar.
- A mudança afeta o painel administrador, clientes comerciais provisionados e
  instalações locais; o Painel Mestre permanece inalterado. Não há seed nem
  ação manual após deploy ou atualização. Foram executados sete testes
  específicos, 
ode --check` nos arquivos alterados e `git diff --check`.

## Edição de atendimentos na versão 1.3.37

O lápis da lista de atendimentos abre a edição do registro selecionado em /atendimentos?editar=<id>, permitindo atualizar motivo, prioridade, descrição e próximo contato com data e hora. A rota preserva status, cliente e histórico, registra uma nota e mantém autenticação e CSRF. A correção atende os quatro perfis de instalação; o Painel Mestre não é afetado. Foram executados 143 testes internos, 11 E2E, sintaxe, diff e pacote limpo; atualizações preservam banco, configurações, backups e sessão do WhatsApp.

## Ativação atômica por máquina

O endpoint de consulta remota vincula a primeira máquina com fingerprint por UPDATE condicional, evitando duas ativações simultâneas. Tentativas concorrentes em outra máquina são registradas no histórico e recebem autorização suspensa. Instalações e dados existentes permanecem preservados.

## Manifesto assinado de pacote

O gerador scripts/gerar-manifesto-pacote.js cria manifesto externo com SHA-256 e assinatura Ed25519 usando somente a chave privada do Painel Mestre. O script de empacotamento tenta gerar o manifesto e alerta quando a chave não está configurada; não grava segredo no pacote.

## Ordem do menu na versão 1.3.38

Pendências aparece depois de Manutenção no menu principal do painel de clientes. A rota /pendencias, destaque ativo e permissões permanecem inalterados.

## Validação de manifesto no pacote

Instalador e atualizador conferem o manifesto externo quando presente, validando arquivo, tamanho, SHA-256 e assinatura Ed25519 declarada antes de prosseguir. Pacotes antigos sem manifesto mantêm compatibilidade pelo SHA-256.

## Identificação comercial na entrega atual

Todas as páginas autenticadas exibem o cliente licenciado e o ID da instalação. A informação vem da configuração local da licença e não altera dados de negócio.

## Política de assinatura de novas licenças

Na versão 1.3.39, a emissão de novas licenças no Painel Mestre exige chave privada Ed25519 configurada. O fallback HMAC permanece disponível apenas para leitura e migração de códigos antigos; nenhuma nova licença é emitida sem assinatura Ed25519. Dados e licenças existentes são preservados.

O contrato de licença possui a rota autenticada `/contrato`; o aceite da versão 1.0 é gravado com data, usuário e evento de auditoria.

Links revogáveis de distribuição são gerados no Painel Mestre por `/downloads/licenca`, com expiração, limite de usos e revogação; o pacote é servido somente enquanto válido.

O Painel Mestre agora oferece `/auditoria/exportar.csv` na seção Manutenção para baixar eventos administrativos em CSV, sem alterar os registros.


## Persistência do Playwright

O repositório mantém @playwright/test em devDependencies e o .npmrc define include=dev, evitando que instalações npm removam o Playwright. Os testes usam Chromium instalado por 
px playwright install chromium; instalações futuras devem usar 
pm install ou 
pm ci normalmente.


## Registro das alterações de 09/09/2026

- A tela protegida `/mensagens-informativas` foi consolidada no painel de clientes para envio manual de orientações com texto e uma ou várias imagens, fora do fluxo de campanhas. Permite escolher clientes, mover clientes entre listas, selecionar arquivos e visualizar as imagens antes do envio.
- O layout da tela foi ajustado para manter clientes disponíveis, controles de transferência, clientes selecionados e upload distribuídos horizontalmente. O botão de transferência foi reduzido e o botão `Enviar informativo` foi fixado no rodapé esquerdo do formulário, sem sobrepor o upload.
- A dependência `@playwright/test` permanece em `devDependencies`; o arquivo `.npmrc` define `include=dev` para impedir que instalações npm removam o Playwright. O Chromium deve ser instalado com 
px playwright install chromium` quando necessário.
- A validação E2E foi executada após as alterações: 11 testes aprovados. Foram executados também 
ode --check` na rota e `git diff --check`.
- A entrega continua exigindo revisão, commit e push na branch `main`, execução de `deploy.ps1` (administração e Painel Mestre), recriação do pacote local e geração do ZIP externo. Nenhum segredo ou dado de cliente foi registrado neste contexto.

- Correção 09/09/2026: envio de informativo agora aceita clientes já movidos para a lista selecionada; o aviso de seleção aparece somente quando a lista está vazia. Validado com 11 testes E2E aprovados.

- Correção operacional 09/09/2026: monitoramento público do Painel Mestre atualizado para https://mestre.julianplay.com.br/ready, domínio que corresponde ao serviço julian-master; evita falso erro por consultar o domínio de gestão antigo.

- Correção 09/09/2026: declarada a variável de aviso da rota de mensagens informativas; elimina ReferenceError que impedia a abertura da tela após o deploy. Testes E2E: 11 aprovados.

- Correção 09/09/2026: envio sem arquivo agora exibe aviso específico solicitando a escolha de pelo menos uma imagem; outros erros permanecem identificados separadamente. Testes E2E: 11 aprovados.

- Correção 09/09/2026: a validação do cliente selecionado é limpa ao alterar a lista, permitindo novo envio após corrigir uma tentativa vazia. Testes E2E: 11 aprovados.

- Correção 09/09/2026: clientes movidos para a lista selecionada permanecem selecionados no formulário; todos os clientes exibidos nessa lista são enviados. Testes E2E: 11 aprovados.

- Mensagens informativas: a tela agora exibe os últimos envios, com data, destinatários, texto e nomes dos arquivos de imagem; o histórico fica isolado no DATA_DIR e não altera dados de clientes.

- Ajuste do histórico de informativos: registros exibidos e mantidos somente por 7 dias; entradas antigas deixam de aparecer automaticamente.

- Ajuste solicitado: o histórico de informativos mantém os envios dos últimos 2 dias; registros anteriores são descartados logicamente na leitura.

- Regra operacional definida: após validação local e push, o deploy pode ocorrer imediatamente; a validação dos painéis e a geração de pacote/ZIP precedem o acompanhamento paralelo do workflow.
- Monitoramento público do GitHub Actions desativado; o workflow `Validacao do Julian Play` continua sendo executado em pushes para `main`.


## Atualização de 11/09/2026

- Conciliação financeira ignora pagamentos com xcluidoEm, preservando-os no histórico/auditoria e evitando que remoções legítimas continuem aparecendo como divergências. Cobranças ativas sem pagamento seguem sinalizadas. Dados existentes são preservados.

- Teste automatizado de conciliação alinhado à regra de ignorar pagamentos removidos, sem alterar dados preservados.

- Tela de conciliação financeira agora oferece botão Voltar ao financeiro, sem alteração de dados ou rotinas.

- Tela de mensagens informativas ajustada visualmente para acompanhar a tabulação/tipografia da tela de clientes e exibir 5 envios por página no histórico.

- Painel Mestre agora inclui botão flutuante de retorno ao topo em todas as páginas geradas pelo layout visual, com exibição condicional à rolagem.

- Mensagens informativas: bloco Últimos envios usa o mesmo alinhamento e fonte da tela; prévias ficam abaixo do campo Imagens informativas, com miniaturas reduzidas e rolagem interna.

## Atualização operacional de 11/09/2026

- O processo Node do painel administrador sinaliza o PM2 imediatamente após abrir a porta HTTP. A rota /ready continua aguardando e validando o banco, evitando que o wait_ready encerre o processo enquanto o WhatsApp inicializa. Dados, configurações e sessões do WhatsApp são preservados.


- Atualização operacional de 11/09/2026: o deploy aguarda processos residuais do Node e Chrome até 60 segundos antes do backup e recria automaticamente os processos administrador ou mestre quando o PM2 perdeu o registro. A checagem de saúde trata processos ausentes sem erro secundário; bancos, configurações e sessões são preservados.
- A correção operacional do atualizador foi validada em 11/09/2026 com 143 testes internos, 11 testes de navegador e recriação do pacote local.

## Proteção efetiva da cópia externa em 11/09/2026

- A tela de Manutenção agora só apresenta a cópia como proteção contra perda do computador quando a pasta foi explicitamente confirmada como externa e existe uma cópia validada nas últimas 36 horas. Cópias ausentes ou atrasadas aparecem como pendência operacional, mesmo que a confirmação esteja marcada.
- Cópias externas manuais e automáticas registram `ultimoBackupExterno` e o destino usado somente depois de reabrir o SQLite, validar `quick_check` e conferir o SHA-256. O último horário validado também fica visível na tabela de backups; se a pasta configurada mudar, uma nova cópia precisa ser gerada.
- A mudança atende os quatro perfis de instalação, preserva bancos, configurações, backups locais e sessões do WhatsApp e exige uma ação manual apenas para configurar um destino realmente fora do computador e gerar a primeira cópia validada.

## Rollback operacional de 17/09/2026

- Por solicitação operacional, o código funcional foi retornado ao commit-base `1395d8a` de 16/09/2026 às 21:57, última revisão anterior às alterações recentes de compatibilidade do WhatsApp. O rollback preserva banco, configurações, backups, sessões `.wwebjs_auth`, diretórios `DATA_DIR` e processos PM2; exige atualizar a produção e confirmar um envio real de PIX após a reinicialização.

## Correção da inicialização WhatsApp em 17/09/2026

- O diagnóstico em produção confirmou que a sessão autentica, mas não chega ao evento `ready`; por isso os envios de texto e mídia falham mesmo com o estado HTTP inicialmente marcado como operacional. A dependência oficial foi atualizada e fixada em `whatsapp-web.js` `1.34.7`, que usa a injeção atualizada do WhatsApp Web, em vez de deixar o 
pm ci` escolher versões diferentes.
- A atualização remove somente a dependência incompatível do código executado. Banco, configurações, backups, sessões `.wwebjs_auth`, diretórios `DATA_DIR` e processos de cada instalação continuam preservados.
- Depois do deploy, a ação manual é aguardar o processo alcançar `ready`/`conectado` e fazer um envio real de teste para um cliente. Se a sessão estiver em `autenticado` sem `conectado`, não enviar cobranças: conferir o log e usar a reconexão segura; gerar novo QR somente se o processo não recuperar a sessão.
- O envio do PIX não solicita mais a marcação da conversa como lida (`sendSeen`); essa chamada secundária falhava em algumas cargas do WhatsApp Web e não é necessária para entregar texto ou imagem.

## Correcao de duplicidade do menu em 18/09/2026

- Correcao sobre a versao 1.3.37: o envio de imagens do robo preserva as opcoes originais, sem `waitUntilMsgSent`, e trata retorno sem ID como inconclusivo, encerrando a tentativa sem repetir como documento ou texto. O log nao declara entrega confirmada sem ID. Falhas explicitas continuam usando as alternativas existentes.
- Afeta administrador, clientes comerciais e instalacoes locais; Painel Mestre inalterado. Preserva bancos, configuracoes, backups, sessoes e DATA_DIR, sem migracao. A regra de atendimento humano permanece igual.
- Validacao automatizada cobre retorno vazio/com objeto sem ID, envio pelo chat/direto, legenda sem texto duplicado, ID valido e erro explicito. Executados: 10 testes de regressao, suite interna com 156 testes aprovados, node --check, git diff --check, geracao oficial e teste de pacote limpo aprovados. Testes de navegador nao executados nesta correcao de envio.
- Depois de aplicar a atualizacao, conferir um unico envio real de menu com imagem no telefone. Ausencia de ID nao comprova entrega; erros explicitos e timeout continuam sujeitos ao comportamento de reserva existente.

- Ajuste apos teste real de 18/09: a imagem falhou com erro interno de getter e o texto reserva chegou. Retirada a opcao adicional waitUntilMsgSent introduzida nesta correcao, restaurando o envio original que havia entregue a foto. Protecao contra duplicidade sem ID mantida; entrega visual ainda depende de novo teste real.

## Compatibilidade de midia WhatsApp em 18/09/2026

- O erro de getter persistiu apos retirar waitUntilMsgSent. O relato https://github.com/wwebjs/whatsapp-web.js/issues/201922 descreve colisao do campo privado __x_id da midia com o MsgKey da mensagem; o trecho correspondente existe na biblioteca 1.34.7 instalada.
- Adaptacao versionada em compatibilidadeMidiaService remove apenas message.__x_id do objeto final de envio no navegador, antes de construir o modelo. Guarda de estrutura recusa versoes desconhecidas, aplicacao idempotente e refeita apos reinjecao. Nao modifica node_modules nem repete envio. Protecao de retorno sem ID mantida.
- Afeta imagens e outras midias enviadas pelo cliente WhatsApp do administrador, comerciais e locais; Mestre inalterado. Preserva bancos, sessao, cache, configuracoes e backups. Sem migracao ou deploy nesta sessao; requer reinicio do processo e teste real com menu.
- Validacao inclui reproducao isolada da colisao de ID, fonte real instalada, idempotencia, reinjecao e preservacao de texto. Confirmacao de entrega real continua pendente.

- Resultado: 159 testes internos aprovados, incluindo tres novos de compatibilidade e dez de duplicidade; sintaxe dos JavaScripts e git diff --check aprovados. Entrega real apos reinicio permanece pendente; acesso do agente ao PM2 bloqueado por EPERM.

## Prevenção de PIX duplicado em 18/09/2026

- Quando o WhatsApp devolve o erro interno de getter após tentar entregar a imagem do QR Code, o envio passa a ser considerado inconclusivo e termina sem reenviar o PNG como documento nem mandar o PIX copia e cola. Assim, a cobrança exibida como imagem é a única resposta enviada ao cliente nesse caso.
- Falhas explícitas diferentes continuam usando os fallbacks já existentes. A mudança afeta administrador, clientes comerciais e instalações locais; Painel Mestre inalterado. Bancos, cobranças, PIX, configurações, sessões e backups são preservados, sem migração.
- Validação: teste isolado reproduz o erro e confirma um único envio de mídia, além de sintaxe e diff. A suíte completa e o teste real após reiniciar o robô permanecem pendentes.

## Menu comercial sem Bônus Mensal em 18/09/2026

- O Bônus Mensal deixou de aparecer no menu de planos enviado pelo WhatsApp e na lista comercial usada para resolver a opção escolhida. Mensal passa a ser a opção 1, seguido pelos demais planos vendáveis. O bônus permanece como mecanismo interno, disponível somente quando um cliente já possui saldo de bônus.
- A mudança afeta administrador, clientes comerciais e instalações locais; o Painel Mestre não participa do menu. Não altera cadastro, créditos de bônus, planos existentes, bancos, sessões, PIX, backups ou configurações. Não requer migração.
- Validação: teste do menu com Bônus Mensal e planos comerciais, 
ode --check` nos módulos alterados, `git diff --check` e suíte interna com 160 testes aprovados. A atualização da instância local ainda depende de recuperação do registro do PM2.

## Bloqueio definitivo de fallback PIX em 18/09/2026

- O teste real confirmou que a falha de mídia pode variar e ainda assim o QR original é exibido. Por isso, a cobrança PIX não possui mais fallback para PNG como documento ou texto copia e cola após a tentativa de QR Code. Cada solicitação cria somente uma tentativa de mensagem.
- Em caso de falha de confirmação, o log registra que o fallback foi bloqueado. Não há reenvio automático, pois uma segunda cobrança poderia induzir pagamento duplicado.
- Validação automatizada cobre falha conhecida e falha genérica de mídia, ambas com uma única chamada de envio. Requer reiniciar o processo administrador e confirmar uma nova solicitação de plano no WhatsApp.

## Paginação padrão de cinco registros em 18/09/2026

- Todas as telas com paginação passam a iniciar com 5 registros por página: Clientes, Financeiro, cadastros, históricos, campanhas, dashboard, Pendências e histórico de licenças do Painel Mestre. O seletor mantém as opções 10, 20, 40, 60, 80 e 100.
- A alteração afeta o painel administrador, clientes comerciais, instalações locais e Painel Mestre. Não altera bancos, dados de clientes, configurações, sessões, cobranças ou backups, nem requer migração.
- Validação: sintaxe dos módulos alterados, 92 testes direcionados, suíte interna com 160 testes, `git diff --check`, geração do pacote e teste de instalação limpa aprovados. Aplicar com reinício do administrador e do Painel Mestre quando forem atualizados.

## Botão de retorno ao topo no Financeiro em 18/09/2026

- O botão flutuante de retorno ao topo passa a aparecer após 80 pixels de rolagem em qualquer página longa. Antes ele exigia 360 pixels e podia permanecer oculto no Financeiro após a paginação de cinco registros.
- A mudança afeta somente a interface compartilhada dos quatro perfis; não altera dados, configurações, sessões, cobranças ou backups.

## Receita recorrente e receita recebida em 19/09/2026

- A Receita Mensal Recorrente agora projeta somente a mensalidade proporcional dos planos ativos. A assinatura de aplicativo deixou de ser repetida na projeção mensal e continua entrando somente quando houver pagamento ou renovação registrada.
- O Painel de Controle passa a mostrar também a Receita recebida neste mês, calculada pela soma integral dos pagamentos válidos do mês, incluindo a assinatura de aplicativo quando efetivamente cobrada, e informa a quantidade de pagamentos considerada.
- A mudança afeta o painel administrador, clientes comerciais e instalações locais. Não altera bancos, pagamentos, configurações, sessões, cobranças ou backups; o Painel Mestre permanece inalterado.
- Validação: sintaxe do roteador, teste específico de cálculo e exibição, suíte interna, `git diff --check`, geração do pacote e teste de instalação limpa aprovados.

## Dashboard sem prioridades duplicadas — versão 1.3.65

- Implementado: vencimentos de clientes e testes presentes na lista completa de próximos vencimentos são omitidos das prioridades antes da paginação. Outras pendências permanecem disponíveis; o bloco é ocultado quando vazio e a Central de Pendências continua acessível no cabeçalho e menu.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Preserva bancos, configurações, sessões, backups e DATA_DIR. Sem migração ou ação manual de dados; requer atualização do aplicativo.
- Validação: sintaxe JavaScript e diff aprovados; 181 testes internos aprovados; pacote oficial gerado com manifesto assinado. Publicação e reinício da produção pendentes.

## Bônus automático por campanha — versão 1.3.66

- Implementado: Amizade que vale presente libera 1 mês de saldo após 1 indicado registrar a primeira mensalidade paga; Indique e ganhe 3 meses libera 3 meses após 2 indicados registrarem 3 mensalidades cada. A conferência usa o histórico local de pagamentos e roda na inicialização, a cada minuto, ao registrar indicação e ao abrir seu controle; independe da conexão WhatsApp.
- A campanha ativa em Modelos é vinculada à indicação no registro. Trocar a campanha pausa os vínculos da outra regra, sem convertê-los nem somar promoções. Os vínculos antigos conservam a regra original de 2 indicados/3 mensalidades. Modelos de campanha personalizados com outra chave não recebem uma regra presumida; a interface solicita ativar uma das duas campanhas conhecidas.
- Uma indicação não pode ser reutilizada depois do crédito nem por outro indicador. Pagamentos de bônus, testes, excluídos e sem valor positivo não qualificam; registros com o mesmo vencimento contam como um ciclo. Registros legados sem vencimento usam o ID do pagamento. Um pagamento trimestral não é convertido automaticamente em três mensalidades. Pagamentos históricos válidos já registrados contam, inclusive em indicações antigas elegíveis na campanha ativa.
- Crédito, consumo dos vínculos e nota de auditoria são gravados em uma transação exclusiva com rollback. A migração 019 mantém histórico e cria o livro de créditos, com backup prévio pelo executor formal. Se um pagamento for excluído depois de concedido o bônus, o crédito não é retirado automaticamente: revisar o saldo e registrar o motivo na ficha. Não há estorno retroativo de bônus já utilizado.
- O crédito altera somente o saldo. O operador escolhe Bônus Mensal na ficha e confere o vencimento antes de salvar. O ciclo consome um crédito e registra R$ 0,00 no Financeiro, preservando valor do plano e assinatura do aplicativo. Salvar um formulário antigo preserva créditos automáticos recebidos enquanto ele estava aberto. Valores zerados em ciclos anteriores à atualização não são reconstruídos por suposição.
- Novos modelos: aviso de 1 mês liberado, aviso de 3 meses liberados e confirmação do bônus aplicado com vencimento e saldo. Em Modelos são editáveis; na ficha do cliente podem ser preparados para envio manual. Crédito e aplicação pelo tipo de plano não enviam mensagens. O fluxo separado já existente de aplicar bônus e avisar pelo robô permanece uma ação explícita do operador.
- Afeta painel administrador, cliente comercial no servidor e instalação local. Painel Mestre inalterado. Preserva bancos, configurações, modelos personalizados, sessões, backups e isolamento DATA_DIR. Sem API externa ou custo adicional. Após atualizar, conferir a campanha ativa em Modelos, registrar vínculos em Campanhas > Controlar indicações e usar o plano Bônus Mensal quando desejado. A atualização pode creditar vínculos antigos já elegíveis.
- Validação: sintaxe JavaScript, suíte interna, testes de regras, migração, preservação de valores e modelos, rollback, repetição e formulário antigo; testes de navegador; diff e pacote oficial. 186 testes internos e 12 testes de navegador aprovados. Publicação e reinício da produção ainda não executados.

## Origem e uso de bônus de 1 ou 3 meses — versão 1.3.67

- Implementado: a ficha oferece Bônus — 1 mês e Bônus — 3 meses, conforme saldo disponível; o plano do ciclo atual continua visível para edição. Os tipos internos são Bônus Mensal e Bônus Trimestral. Ambos ficam fora do catálogo comercial e do menu de venda. Catálogos existentes são preservados; somente o tipo trimestral ausente é acrescentado.
- Ao escolher o bônus, a ficha sugere o início no vencimento vigente ou na data atual se vencido, e calcula um ou três meses de calendário. O operador confere antes de salvar. O serviço valida saldo e registra 1 ou 3 meses consumidos, pagamento de R$ 0,00 e vínculo às origens em uma transação; preserva valor contratado e assinatura App. Não envia mensagens. Reabrir e salvar o mesmo ciclo não desconta novamente; trocar a duração para o mesmo vencimento já registrado é rejeitado.
- A seção Origem e histórico de bônus mostra campanha, indicado quando conhecido, registro, quantidade recebida, utilizada, ajustada e restante. Créditos novos de indicação possuem vínculo automático ao livro de créditos da campanha. Consumo segue os créditos mais antigos primeiro; baixas manuais de saldo aparecem como ajustes, separadas do uso. O fluxo explícito de aplicar e avisar existente também registra o uso por origem.
- A migração 020, com backup prévio pelo executor formal, importa apenas o saldo anterior como Origem não identificada. Não inventa a campanha nem reconstrói uso passado. Créditos da versão anterior são mostrados à parte como histórico de liberação, sem somar novamente ao saldo.
- Para saldo antigo, o operador escolhe a origem, quantidade e opcionalmente o indicado em Identificar sem adicionar saldo. A classificação não aumenta créditos nem altera vencimento ou Financeiro. Permite classificar parte do saldo; valida o dono do crédito e bloqueia repetição da mesma submissão. A identificação e o responsável ficam auditados.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Preserva dados, bancos, modelos personalizados, configurações, sessões, backups e DATA_DIR. Sem API externa ou custo adicional. Após atualizar, identificar apenas os saldos antigos cuja origem o operador conhece e conferir datas antes de usar o plano de bônus. Créditos já utilizados antes desta versão não recebem origem presumida.
- Validação: testes isolados de migração e saldo nulo legado, identificação parcial/repetida, acesso a crédito de outro cliente, crédito automático, consumo de 3 meses, preservação do preço, uso único e rollback; suíte interna, navegador, sintaxe, diff e pacote oficial. 192 testes internos e 13 cenários de navegador aprovados (12 na suíte e o novo fluxo na repetição após ajustar seletores). Sintaxe e diff aprovados. Publicação e reinício da produção não executados.

## Aviso de agradecimento por bônus de indicação — versão 1.3.68

- A ficha do cliente passa a exibir, inicialmente desmarcada, a opção “Agradecer e avisar o bônus de indicação 5 dias antes do vencimento”. O operador a marca e salva somente quando deseja programar o aviso.
- Com saldo de bônus e opção marcada, os avisos automáticos de cinco, dois, um dia, vencimento e uma hora antes usam um modelo editável em Modelos, informam o período disponível e a campanha registrada, agradecem a indicação e convidam o cliente a continuar indicando. Eles seguem até o operador aplicar o bônus e atualizar o vencimento. Enquanto a opção estiver marcada e houver saldo, o robô não anexa PIX aos avisos de renovação.
- Ao aplicar um período pelo plano Bônus — 1 mês ou Bônus — 3 meses, ou ao salvar nova data de início ou vencimento, a opção é desmarcada automaticamente no mesmo salvamento. Sem saldo ou com a opção desmarcada, os avisos e PIX seguem o comportamento anterior.
- A campanha ativa Indique e ganhe 3 meses passa a exigir duas indicações com duas mensalidades pagas por indicado, mantendo o benefício de três meses. Modelos personalizados são preservados; o texto padrão anterior é atualizado somente se não tiver sido personalizado.
- A migração 021 acrescenta apenas a opção desligada, preservando clientes, créditos, vencimentos, financeiro, modelos, sessões, backups e DATA_DIR. Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Validação: sintaxe, testes de bônus, campanhas e ações de cliente.

## Controle de ciclo do aviso de bônus — versão 1.3.69

- A ficha substitui a caixa por três estados visíveis: Não programado, Aviso de bônus programado e Bônus aplicado. Somente o estado programado autoriza o texto especial nos avisos de 5, 2, 1 dia, vencimento e uma hora antes.
- Ao aplicar o bônus ou alterar a data de início ou vencimento de um ciclo programado, o estado muda para Bônus aplicado e os avisos daquele ciclo deixam de ser enviados. Um novo bônus exige seleção explícita de Aviso de bônus programado.
- A migração 022 preserva agendamentos já marcados como Programado e deixa todos os demais como Não programado. Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Créditos, financeiro, modelos, sessões, backups e DATA_DIR são preservados.
- O Dashboard mostra grupos de indicação em acompanhamento: indicador, campanha, indicados registrados, metas de mensalidades, pendências por indicado e previsão baseada no próximo vencimento cadastrado. A previsão é informativa; o crédito continua dependendo de pagamentos reais registrados.

## Confirmação de período de bônus — versão 1.3.70

- Depois de salvar um ciclo com **Bônus — 1 mês** ou **Bônus — 3 meses**, a seção de confirmação passa a se identificar como **Confirmação do bônus**. O envio manual pelo WhatsApp informa que o período foi aplicado por indicação, sem cobrança, apresenta plano, início e vencimento e esclarece que não é necessário pagar ou renovar naquele ciclo.
- Planos comuns conservam a confirmação de assinatura existente. O envio continua uma ação explícita do operador, não cria cobrança para o ciclo de bônus e aproveita o registro financeiro de R$ 0,00 já criado ao salvar o plano de bônus.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Preserva clientes, créditos, pagamentos, modelos, sessões, backups e DATA_DIR; não requer migração. Validação: sintaxe dos roteadores, testes de clientes/bônus, verificação de diff e pacote local.

## Acompanhamento visual do bônus — versão 1.3.71

- A ficha do cliente passa a exibir, abaixo dos cartões principais, o **Resumo do bônus** quando há saldo, aviso programado ou ciclo de bônus aplicado. Ele mostra saldo, origem conhecida, indicado quando registrado, status, vencimento e a próxima ação operacional.
- O mesmo quadro traz o cronograma de 5, 2 e 1 dia antes, no vencimento e uma hora antes. Cada etapa mostra Pendente ou Enviado com o horário real já registrado para o vencimento atual; avisos de ciclos anteriores não aparecem como se fossem do ciclo atual.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Usa somente `avisos_renovacao` e histórico de créditos existentes, sem migração, cobrança, envio, consumo de saldo ou alteração de dados. Validação: sintaxe, testes de ficha do cliente/bônus, diff e pacote local.

## Aplicação guiada de bônus no vencimento — versão 1.3.72

- Quando o cliente possui saldo, está com **Aviso de bônus programado** e chega à data de vencimento, o Resumo do bônus mostra **Aplicar 1 mês de bônus**. O atalho abre a ficha já preparada com Bônus — 1 mês, início no vencimento atual e término calculado pelo mesmo fluxo da seleção manual.
- O atalho não grava, não envia WhatsApp, não cria PIX nem consome saldo. O operador revisa as datas e confirma em Salvar cliente; depois usa a confirmação manual do bônus se desejar comunicar o cliente.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Preserva dados, créditos, pagamentos, sessões, backups e DATA_DIR; não requer migração. Validação: sintaxe, testes de clientes/bônus, diff e pacote local.

## Resumo de bônus recolhível — versão 1.3.73

- O Resumo do bônus inicia compacto para reduzir a navegação vertical da ficha. Ele mostra saldo e estado do aviso; o botão Ver detalhes abre origem, próxima ação, cronograma e o atalho de aplicação quando aplicável. Ocultar detalhes retorna o bloco ao estado compacto.
- A interação acontece somente no navegador: não altera aviso, saldo, vencimento, financeiro ou histórico. Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Sem migração; dados existentes preservados. Validação: sintaxe, testes de clientes/bônus, diff e pacote local.

## Bônus para acompanhar no Dashboard — versão 1.3.74

- O card de Campanha de indicação ganhou uma faixa compacta de Bônus para acompanhar. Ela lista até três clientes com saldo e Aviso de bônus programado, mostrando meses disponíveis e prazo de vencimento; cada item abre diretamente o resumo do bônus na ficha. Havendo mais de três, o Dashboard mostra somente o botão Ver todos.
- A faixa usa apenas clientes já carregados pelo Dashboard e é exibida somente quando há acompanhamento pendente, preservando o visual enxuto e sem paginação ou expansão vertical relevante. Não envia avisos, não altera saldo, datas, financeiro ou histórico.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Sem migração; dados, sessões, backups e DATA_DIR preservados. Validação: sintaxe, testes operacionais/clientes/bônus, diff e pacote local.

## Filtros e resumo mensal de bônus — versão 1.3.75

- A lista de Clientes ganhou o filtro Bônus: disponível, programado ou aplicado. A opção mantém os demais filtros, a paginação e a exportação CSV; Bônus disponível procura saldo maior que zero, Programado exige saldo e aviso programado, e Aplicado mostra ciclos já marcados como aplicados.
- A faixa compacta Bônus para acompanhar no Dashboard agora informa quantos ciclos de bônus foram aplicados no mês, usando somente pagamentos válidos já registrados. Ela continua no card existente, sem criar navegação vertical ou executar ações automáticas.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Preserva banco, créditos, pagamentos, configurações, sessões, backups e DATA_DIR. Sem migração e sem ação manual obrigatória. Validação: sintaxe, testes de clientes e bônus, diff e pacote local.

## Modelo automático ao encerrar teste grátis — versão 1.3.76

- Ao vencer um cliente cadastrado como teste grátis, o agendador automático passa a enviar o modelo editável **Teste grátis encerrado — convite para assinatura**, configurado em Modelos, com o nome do cliente e os planos comerciais vigentes. O robô mantém o estado visual de “digitando…” durante a espera antes do envio automático.
- O aviso próximo do vencimento continua com a mensagem preventiva já existente. A mensagem de encerramento é registrada por cliente, vencimento e tipo de aviso; por isso não se repete no mesmo ciclo. Se o WhatsApp estiver desconectado, o envio aguarda uma verificação posterior, sem marcar o aviso como enviado.
- Afeta administrador, cliente comercial no servidor e instalação local; Painel Mestre inalterado. Preserva banco, modelos personalizados, clientes, pagamentos, sessões, backups e DATA_DIR. Sem migração; após atualizar, revise e mantenha ativo o modelo em Modelos. Validação: sintaxe, testes de modelos/clientes, diff e pacote local.

## Modo noturno do painel — versão 1.3.77

- O cabeçalho passa a oferecer um ícone compacto de lua, com texto de apoio, que alterna toda a interface entre claro e escuro. Quando ativo, o mesmo ícone passa a indicar o retorno ao modo claro. A navegação permanece em uma única faixa, com rolagem horizontal discreta se não houver espaço suficiente.
- A preferência fica somente no navegador que a escolheu, usando armazenamento local; é aplicada antes da página aparecer e persiste entre telas e recargas. Ela não é gravada no banco e não altera clientes, configurações, sessões, backups ou DATA_DIR.
- Etiquetas, campos de seleção, páginas da tabela e estados de status preservam contraste no modo noturno; o modo claro conserva os textos escuros em seus fundos claros.
- A marca d’água usa mistura de tela e brilho ajustado no modo noturno, destacando a logo sem exibir o retângulo escuro da imagem de origem. O modo claro permanece inalterado.
- O fundo noturno combina degradê azul-petróleo com pontos de luz suaves em ciano e índigo para reduzir a aparência pesada durante uso prolongado, sem comprometer o contraste dos textos e controles.
- As 16 bandeiras suportadas no seletor de país acompanham o pacote em `assets/flags`. O seletor e as listas usam essas imagens locais, sem depender de emoji, fonte instalada ou carregamento externo.
- Na edição de cliente, o país/DDD ocupa uma coluna menor e mostra a bandeira local com o formato `Brasil - BR (+55)`. O telefone recebe o espaço restante; aniversário e origem também usam colunas proporcionais menores em telas largas e passam a duas colunas em telas menores.
- Cartões de receita, tabelas, formulários destacados, listas de acesso, prévias de modelos e barras de progresso recebem no modo noturno fundos azul-acinzentados e textos claros. Isso remove os blocos brancos intensos sem afetar o modo claro ou dados da instalação.
- A área protegida de exclusão passa a usar um vinho-azulado escuro no modo noturno, com títulos, rótulos e campos de confirmação legíveis; o vermelho fica restrito às ações destrutivas.
- Campos de pesquisa em listas com filtro passam a filtrar visualmente a cada letra, sem recarregar a página ou tirar o cursor do campo. Um X no fim do campo limpa o texto e restaura a lista respeitando os demais filtros já escolhidos. Em Clientes, a busca consulta a página em segundo plano e mostra até 100 resultados correspondentes; a ação usa apenas filtros GET existentes, sem alterar registros.
- Os campos de confirmação de senha na Manutenção agora exibem um ícone de olho para mostrar ou ocultar a senha somente no navegador. A senha continua mascarada inicialmente; a interação não envia nem grava dados adicionais.
- Afeta Painel Mestre, administrador, cliente comercial no servidor e instalação local. Sem migração ou ação manual obrigatória. Validação: sintaxe, testes operacionais, diff e pacote local.

## Configuração automática do relatório Mercado Pago — versão 1.3.77

- Corrigido: ao sincronizar rendimentos, a resposta `Configuration not found for user` do Mercado Pago passa a ser reconhecida como ausência inicial do relatório, mesmo quando a API a devolve sem HTTP 404. O sistema cria e agenda o relatório diário antes de consultar o arquivo disponível.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Preserva Access Token já armazenado, bancos, rendimentos existentes, configurações, sessões, backups e isolamento por `DATA_DIR`. Nenhuma migração é necessária. Após atualizar, conferir em Manutenção se o provedor Mercado Pago possui um Access Token de produção válido e clicar em Sincronizar Mercado Pago; a primeira geração pode ficar disponível somente após a próxima execução diária do Mercado Pago.
- Corrigido: a frequência diária enviada ao relatório contém somente `hour` e `type: daily`. O campo `value` é exclusivo das frequências semanal e mensal na API de Liberações do Mercado Pago; seu envio no agendamento diário causava a resposta `Invalid frequency`.
- Implementado: a sincronização de rendimentos Mercado Pago roda automaticamente uma vez por dia a partir das 10:00, no horário de São Paulo. Se o painel estiver desligado às 10:00, ela é recuperada na primeira verificação posterior do mesmo dia. O botão manual continua disponível e não impede a rotina automática; ambas usam o mesmo livro de identificadores externos, sem duplicar rendimentos ou movimentos já importados.
- Corrigido: a rotina solicita também um relatório manual do intervalo do próprio dia quando ainda não houver um relatório correspondente. Enquanto o Mercado Pago o processa, a rotina continua verificando automaticamente e não marca o dia como concluído. Ao ficar disponível, importa todos os relatórios processados com deduplicação por identificador externo, incluindo registros classificados como `asset_management_gain` ou Rendimentos.

## Conciliação do relatório manual de rendimentos Mercado Pago — versão 1.3.78

- Corrigido: a primeira sincronização diária solicita um relatório específico do intervalo atual mesmo que exista um relatório agendado com a data do dia. Isso evita que um arquivo gerado antes de um rendimento recente seja tratado como atualizado.
- O sistema registra somente a identificação e o horário da solicitação do arquivo, acompanha o arquivo manual até seu estado `processed` e só conclui a rotina diária depois de importá-lo. A deduplicação por identificador externo continua impedindo valores repetidos em acionamentos manuais e automáticos.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Preserva Access Token, bancos, rendimentos, configurações, sessões, backups e `DATA_DIR`. Sem migração. Após o deploy, clique uma vez em **Sincronizar Mercado Pago**; a tela confirmará que o relatório do dia foi solicitado e a rotina continuará até a importação. Validação: sintaxe JavaScript, testes internos, diff e pacote local.

## Compatibilidade de solicitação do relatório Mercado Pago — versão 1.3.79

- Corrigido: quando a API Mercado Pago responder que `begin_date` está ausente mesmo após receber o corpo JSON documentado, a solicitação é repetida com os mesmos valores UTC em formulário codificado. A segunda tentativa ocorre exclusivamente para esse erro de compatibilidade; demais erros permanecem visíveis ao operador.
- A tarefa retornada pelo Mercado Pago passa a ser guardada junto da solicitação pendente. O sistema acompanha o arquivo ou a tarefa correspondente até `processed`, sem concluir por engano com relatório anterior.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Access Token, bancos, rendimentos, configurações, sessões, backups e `DATA_DIR` são preservados. Sem migração. Validação: sintaxe, testes internos, diff e pacote local.

## Compatibilidade JSON do relatório Mercado Pago — versão 1.3.80

- Corrigido: a criação do relatório preserva o corpo `application/json` exigido pelo Mercado Pago e espelha `begin_date` e `end_date` UTC também na URL. Isso atende contas que validam esses campos como parâmetros sem provocar o HTTP 415 do formato de formulário.
- A tarefa retornada continua sendo acompanhada até o arquivo ficar processado, com deduplicação por identificador externo. Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Preserva Access Token, banco, rendimentos, configurações, sessões, backups e `DATA_DIR`; sem migração. Validação: sintaxe, testes internos, diff e pacote local.

## Validação da solicitação compatível Mercado Pago — versão 1.3.81

- Corrigido: o teste de regressão acompanha a chamada atual do relatório, que envia parâmetros UTC na URL e corpo JSON. Isso impede que o deploy seja recusado por uma expectativa do teste referente à implementação anterior.
- Não altera o comportamento de produção além da identificação da versão. Afeta somente a validação de entrega; Painel Mestre, administrador, clientes comerciais e instalações locais preservam Access Token, bancos, rendimentos, configurações, sessões, backups e `DATA_DIR`. Sem migração. Validação: suíte interna completa, sintaxe, diff e pacote local.

## Datas UTC compatíveis no relatório Mercado Pago — versão 1.3.82

- Corrigido: a geração manual usa UTC sem milissegundos (`AAAA-MM-DDTHH:mm:ssZ`), formato que o endpoint do Mercado Pago aceitou em verificação controlada com resposta HTTP 202 e tarefa pendente. A API devolvia a mensagem enganosa de `begin_date` ausente quando recebia milissegundos.
- A tarefa de relatório de hoje já foi aceita pelo Mercado Pago e ficará disponível após o processamento do provedor. A importação mantém deduplicação por identificador externo, inclusive se houver mais de uma geração manual do mesmo intervalo.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Preserva Access Token, banco, rendimentos, configurações, sessões, backups e `DATA_DIR`; sem migração. Validação: solicitação controlada HTTP 202, sintaxe, testes internos, diff e pacote local.

## Importação de relatórios disponíveis Mercado Pago — versão 1.3.83

- Corrigido: a importação reconhece como arquivo disponível tanto o estado `processed` quanto `enabled`, que é o estado retornado pela listagem da conta Mercado Pago quando o CSV já pode ser baixado. A confirmação da tarefa também passou a comparar período e horário de geração, pois o ID da tarefa é diferente do ID do relatório listado. Assim, o relatório fechado do ciclo anterior passa a ser importado normalmente.
- Limitação confirmada com a tarefa real do provedor: o relatório de 01/10 fecha às 23:59 e a tarefa agendada informa geração às 03:00 de 02/10. A API oficial de Relatórios não disponibiliza o rendimento intradiário antes de o arquivo ser fechado; após a geração, o painel consulta e importa automaticamente, preservando a deduplicação por identificador externo.
- Afeta painel administrador, clientes comerciais no servidor e instalações locais; Painel Mestre inalterado. Preserva Access Token, banco, rendimentos, configurações, sessões, backups e `DATA_DIR`; sem migração. Validação: consulta segura à tarefa e à lista de relatórios, sintaxe, testes internos, diff e pacote local.

## Recuperação de rendimentos ao iniciar — versão 1.3.84

- O monitor consulta os relatórios disponíveis na primeira execução após iniciar, inclusive antes das 10h. Nesse caso apenas importa arquivos já prontos, sem antecipar a solicitação diária e sem marcar a rotina das 10h como concluída. Tarefas pendentes continuam sendo consultadas mesmo antes das 10h.
- Diagnóstico de 05/10: a API respondeu HTTP 200; os arquivos disponíveis para os períodos de 03/10 e 04/10 continham somente saldo inicial e total, sem crédito de rendimento. A solicitação de 05/10 foi registrada às 10h e estava pendente. E-mail de relatório pronto não comprova que o CSV inclui crédito intradiário. Nenhum valor foi lançado manualmente nesta correção.
- Afeta administrador, comercial provisionado e instalação local; Painel Mestre inalterado. Sem migração; bancos, configurações, tokens, sessões WhatsApp, backups e DATA_DIR preservados. Validação: consulta real somente de leitura à API e ao banco; testes de horário, inicialização, pendência e ausência de token; sintaxe JS, diff e pacote. Ação operacional: aplicar deploy e reiniciar pelo fluxo oficial; conferir o resultado na tela após o monitor executar.

## Proteção da recarga automática contra falha transitória — versão 1.3.85

- A lista de clientes e os painéis que usam autoAtualizarPaginaScript verificam a resposta HTTP antes da navegação automática. HTTP de erro, conteúdo não HTML, timeout de dez segundos ou falha de conexão preservam a página atual e permitem nova tentativa no intervalo seguinte. Ao retornar à aba, aguarda quinze segundos sem interação; respeita campos em edição e aba oculta, inclusive após o fetch.
- Diagnóstico: a URL da captura possui _atualizado, parâmetro da recarga automática; em 05/10 às 15h52 houve 502, seguido de recuperação via Ctrl+F5. Verificações locais e públicas posteriores retornaram HTTP 200. Há SQLITE_BUSY recorrente nos logs, mas não foi comprovada relação causal com o 502 específico; não houve reinício PM2 nesse horário e não havia evento do túnel disponível nesse intervalo.
- Limitação: a verificação prévia e a navegação são requisições distintas; uma nova falha entre elas ainda pode causar erro. Esta proteção reduz a navegação automática durante indisponibilidade conhecida, sem resolver a causa do túnel/origem. Não modifica banco, processos ou serviço Cloudflare.
- Afeta administrador, cliente comercial provisionado e instalação local; Painel Mestre inalterado. Preserva banco, configurações, sessões WhatsApp, backups e DATA_DIR; sem migração. Teste executa o script real com respostas 502, falha de rede, recuperação, campo em edição, aba oculta e retorno à aba. Validação: sintaxe JS, teste de regressão, diff e pacote local. Ação operacional: deploy oficial; recarregar uma vez a página existente para carregar o novo script.
## Visibilidade monetária no Financeiro — versão 1.3.86

- O layout acrescenta o botão de olho a todas as páginas da área Financeiro que ainda não possuem o controle, incluindo Despesas, Rendimentos, Conciliação e edição. Reutiliza a preferência local do navegador. Valores com R$/BRL e campos monetários ficam mascarados inicialmente quando não há preferência salva; alternar não altera os valores enviados ou gravados.
- Afeta administrador, comercial provisionado e instalação local; Painel Mestre inalterado. Preserva bancos, rendimentos, configurações, sessões, backups e DATA_DIR. Sem migração. Após deploy, recarregar a página para carregar o controle.
- Saldo atual Mercado Pago permanece pendente: consulta somente de leitura à conta retornou HTTP 200 para o perfil e HTTP 403 ForbiddenApiError para o saldo em 06/10. A credencial configurada não permitiu consultar esse recurso. Nenhum saldo antigo de relatório foi apresentado como saldo atual e nenhum dado financeiro foi alterado.
- Validação: sintaxe JavaScript, teste do controle monetário, diff e geração do pacote oficial.
## Saldo do relatório Mercado Pago — versão 1.3.87

- Rendimentos exibe o saldo explicitamente informado pela linha total do último relatório disponível, com período e horário da consulta. Consulta manual disponível e atualização pelo sincronismo de rendimentos existente. Não é saldo em tempo real: consulta direta recusada com HTTP 403; nenhum saldo de relatório é apresentado como saldo atual.
- Usa crédito líquido menos débito líquido da linha total, sem somar saldo inicial ou rendimentos novamente. Ausência de total, dados inválidos, falha de API e relatório mais antigo preservam o valor anterior. Não substitui a conciliação mensal preenchida pelo operador nem cria receitas/despesas.
- Administrador, comercial provisionado e local afetados; Mestre inalterado. Preserva bancos, configurações existentes, tokens, sessões, backups e DATA_DIR. Apenas nova configuração local armazena a última consulta; sem migração ou padrão financeiro para instalações novas. Após deploy, abrir Rendimentos e Consultar saldo do relatório; o sincronismo também atualiza a informação.
- Validação: leitura real somente de consulta ao relatório confirmou total disponível; teste de total explícito, zero, duplicação de linhas e valores ausentes/inválidos; sintaxe JS, diff e pacote oficial. Segredos e dados de clientes não foram documentados.


## Avisos de ativacao Lume Player — versao 1.3.88

- A instalacao administradora com configuracao privada explicita consulta a cada minuto a fila autenticada do site Lume Player e usa o WhatsApp conectado para enviar confirmacoes de licencas pagas. A conta conectada deve corresponder a conta configurada. Sem arquivo .lume-whatsapp.json no DATA_DIR, a rotina nao inicia.
- Comercial provisionado e cliente local comercial permanecem desabilitados pela regra central instalacaoAdministrador. Mestre inalterado. Preserva bancos, sessoes, listas, pagamentos, configuracoes, backups e DATA_DIR; sem migracao ou seed. A configuracao nao e copiada para outras instalacoes ou pacotes.
- O site exige telefone e consentimento na compra publica; guarda os dados e a fila cifrados, verifica novamente aprovacao/licenca antes de entregar o aviso e usa recibos temporarios. Pedidos antigos sem consentimento nao sao enviados. O diario local contem apenas referencia e resultado, sem texto ou destinatario.
- A rotina usa a fila e protecoes proativas existentes, sem cadastro de clientes ou lancamentos financeiros. Computador e WhatsApp devem estar conectados. Aceite do envio nao comprova leitura/entrega. Falha antes de chamar sendMessage pode ser retomada; envio incerto fica para revisao e nao repete automaticamente. Nenhuma mensagem real foi disparada na validacao local.
- Acao manual: enviar o pacote publico e whatsapp.php para a hospedagem privada; publicar esta versao pelo fluxo oficial e reiniciar o painel administrador depois do upload. Confirmar envio real em compra autorizada e revisar casos incertos na fila privada. Crontab nao e necessario para o WhatsApp.
- Validacao: testes isolados PHP da fila/recibos/consentimento, testes Node de deduplicacao/perfis/falhas, sintaxe, diff e pacote. Verificacao em aparelho real e pagamento real permanecem pendentes.


## Diagnostico WhatsApp Lume — versao 1.3.89

- Aceita aviso explicitamente marcado como TESTE para licenca trial. A mensagem nao confirma pagamento; preserva periodo original e informa que nenhuma licenca foi alterada. A fila PHP exige autenticacao e opt-in privado restrito ao aparelho e destinatario autorizados; referencia estavel evita repeticoes. Nao insere pedido nem pagamento.
- Administrador opt-in afetado; Mestre e perfis comerciais/locais inalterados. Bancos, sessoes, configuracoes e DATA_DIR preservados; sem migracao. Upload do PHP e configuracao privada, deploy oficial e acionamento unico sao necessarios. Testes locais usam transporte simulado; envio real permanece pendente ate upload/acionamento e confirmacao no aparelho.


## Destinatario LID nos avisos Lume — versao 1.3.90

- Consulta real do telefone autorizado retornou identificador @lid. O consumidor rejeitava esse formato antes de reservar/envio, deixando o aviso claimed ate a lease expirar. Aceita agora LID numerico somente retornado por getNumberId para o telefone da fila autenticada; nunca interpreta LID como telefone, nem aceita grupos. Diario e deduplicacao preservados.
- Afeta administrador opt-in Lume; Mestre, comercial e local inalterados. Preserva licenca trial, vencimento, banco, sessao, configuracoes, backups e DATA_DIR; sem migracao. Acao: deploy oficial; aviso claimed retoma depois da lease existente sem recriar pedido nem apagar diario. Nenhuma mensagem enviada durante diagnostico. Testes simulados cobrem LID, grupo rejeitado e envio unico.
## Organização de Rendimentos — versão 1.3.91

- O saldo do último relatório Mercado Pago ocupa o lugar do formulário de conciliação bancária, após o título Rendimentos. Consultar saldo e Sincronizar Mercado Pago ficam lado a lado, com quebra em telas pequenas. Removidos desta tela os campos manuais e a comparação de saldo esperado; dados e rota de conciliação existentes preservados.
- Afeta administrador, comercial provisionado e local; Mestre inalterado. Preserva bancos, configurações, rendimentos, sessões, backups e DATA_DIR. Sem migração. Após deploy, recarregar a tela. Validação: sintaxe JS, diff e pacote oficial; mudança somente de apresentação.
## Autofill fora do login e custo de navegação — versão 1.3.92

- Formulários e campos fora de /login recebem autocomplete off e instruções para LastPass/1Password/Bitwarden no HTML enviado. Campos novos sem valor original rejeitam preenchimento tardio antes da interação manual; valores salvos de edição e padrões do sistema são preservados. Login mantém usuário/senha com autocomplete próprio. Extensões podem ignorar instruções; não se promete controle absoluto sobre elas.
- Ocultar valores monetários usa máscara visual CSS, sem transformar campo de valor em password. A proteção de autofill inicializa cada campo uma vez e observa apenas formulários/campos adicionados, evitando examinar a página inteira por alterações de texto e preservando digitação.
- Sessões continuam consultadas no banco a cada requisição, com expiração e revogação imediatas; apenas ultimoAcessoEm é atualizado no máximo uma vez por minuto. Não há cache de autorização. Menu com resposta de pelo menos um segundo registra duração e identificador de correlação, sem query, telefone, conteúdo, cookie ou segredo.
- Diagnóstico parcial: rotas públicas sem sessão responderam rapidamente (redirecionamento/login), mas não foi possível medir a sessão autenticada do Chrome pelos controles disponíveis. Há SQLITE_BUSY nos logs; não foi comprovado vínculo temporal com a demora relatada. Medição de navegação autenticada permanece necessária após deploy; otimizações não representam confirmação da causa.
- Afeta os quatro perfis que usam a proteção HTML/autenticação compartilhada; máscara monetária afeta administrador/comercial/local, Mestre sem tela de rendimentos. Preserva bancos, sessões, configurações, rendimentos, backups e DATA_DIR; sem migração. Após deploy recarregar e conferir navegação; se permanecer lenta, consultar entradas navegacao-lenta no log do processo correto.
- Validação: dez testes de segurança, teste monetário e navegador com autofill tardio, login, valores existentes, digitação e campos dinâmicos; sintaxe, diff e pacote oficial.
## Consulta de clientes sem gravações desnecessárias — versão 1.3.93

- A atualização automática de vencimentos verifica primeiro se há estados a mudar; somente executa UPDATE quando precisa expirar ou reativar cadastro. Lista sem mudanças permanece somente leitura depois da preparação de credenciais. Condições de vencimento continuam verificadas também na gravação. Não altera regra de status ou envio WhatsApp.
- Diagnóstico: tempos registrados de vários segundos no dashboard e SQLITE_BUSY nos logs. Após envio de teste recebido pelo cliente, o redirecionamento mostrou 502. Identificado custo de escrita em consultas de clientes; ligação causal completa com o 502/túnel ainda não comprovada. Nenhum reenvio foi efetuado.
- Administrador, comercial provisionado e local afetados; Mestre apenas se consumir o serviço compartilhado de clientes. Bancos, sessões, configurações, rendimentos, backups e DATA_DIR preservados; sem migração. Após deploy, navegar e revisar tempos; não reenviar teste já recebido.
- Validação: teste isolado de lista enquanto outra conexão mantém BEGIN IMMEDIATE, preservação de atualizadoEm e expiração/reativação; sintaxe, diff e pacote oficial.
## Indicação por cadastro e aviso de bônus — versão 1.3.94

- A ficha permite escolher indicador pelo ID local e campanha de origem, sinalizando a campanha ativa. Nome legado sem vínculo não é convertido por aproximação; operador escolhe cadastro correto. Ao salvar, valida cliente distinto/telefone/MAC e preserva vínculo anterior. Indicação já registrada não é recriada nem convertida ao trocar campanha ativa. Campanha histórica conhecida pode ser selecionada mesmo inativa; seu acompanhamento permanece pausado conforme regra existente, sem fabricar crédito retroativo.
- Créditos seguem livro de indicações existente, regra/pagamentos e deduplicação. Origem de bônus mostra nomes das campanhas; aviso programado usa origens dos créditos com saldo, nunca a campanha ativa por suposição. Saldo legado sem origem pode ser identificado no histórico sem adicionar meses.
- Salvar com Aviso de bônus programado e saldo prepara aviso da próxima renovação sem cobrança. Reserva atômica por cliente/vencimento no histórico impede repetição inclusive em salvamentos simultâneos. Envio ocorre fora da espera da resposta HTTP, usando transporte/fila/proteções existentes e resposta humanizada; LID é resolvido pelo WhatsApp. Sem conexão, não reserva e informa salvar novamente após reconectar. Falha/incerteza após reservar fica para revisão no histórico/fila e não reenvia automaticamente; interrupção antes de enfileirar exige revisão.
- Aplicação de bônus já existente consome meses, registra Financeiro 0,00 e marca aplicado. Preço contratado continua guardado, sem receita fictícia; ao fim do período voltam avisos normais com valor pago. Não cria cobrança ou renovação por conta própria. Cadastro e indicação são salvamentos separados: se falhar vínculo após cadastro, ficha permanece salva e erro deve ser revisado; nenhum saldo é inventado.
- Afeta administrador, comercial provisionado e local; Mestre sem nova interface. Preserva bancos, créditos antigos, modelos personalizados, configurações, tokens, sessões, backups e DATA_DIR. Sem migração. Após deploy, selecionar indicador/campanha; classificar saldo antigo quando necessário e conferir aviso na programação. Validação: 15 testes de indicações/histórico, ações existentes, sintaxe, navegador, diff e pacote. Validação em aparelho real de comando comercial e de gestão/estado digitando permanece pendente, conforme AGENTS; nenhum envio real foi disparado durante testes.
## Expectativa de campanha no teste de navegador — versão 1.3.95

- Corrigida a expectativa do teste de identificação de saldo antigo: usa o nome atual Indique e ganhe 3 meses, exibido desde 1.3.94, em lugar do rótulo genérico anterior. Mantém as verificações de saldo preservado, aplicação de três meses e preço contratado.
- Afeta validação de entrega; os quatro perfis não recebem mudança funcional. Preserva bancos, campanhas, bônus, sessões, configurações, backups e DATA_DIR. Sem migração. Validação: sintaxe, suíte completa de navegador, diff e pacote oficial. Publicar correção para repetir workflow; se deploy anterior foi interrompido pela validação, executar novamente após publicar.

## Validação manual de bônus temporário — 13/10/2026

- A pedido do operador, criado cadastro temporário isolado dentro da instalação administradora, com um mês fictício identificado no livro de bônus para testar o aviso de programação. Nenhum pagamento ou mensagem foi criado; cadastro normal conferido e preservado. Datas deliberadamente futuras evitam avisos automáticos de vencimento durante a validação. Não é seed de demonstração.
- Somente dados da instalação administradora afetados; Mestre, comercial e local inalterados. Código permanece 1.3.95, sem migração ou deploy adicional. Validação real do aviso e repetição ainda pendentes; remover exclusivamente o cadastro temporário e seu histórico após confirmação, preservando o cadastro normal. Identificadores e telefone não registrados nesta documentação.
## Bônus com dias manuais — versão 1.3.96

- Tipo do Plano mostra uma única opção Bônus. Operador informa dias inteiros positivos; vencimento usa dias exatos a partir do início, inclusive para 30/90 dias (não meses de calendário). Servidor também recalcula para impedir divergência do formulário. Consumo do saldo existente é teto(dias/30): 1–30 consomem um mês, 31–60 dois, e assim por diante. Saldo insuficiente bloqueia aplicação.
- Financeiro registra dias exatos e 0,00; preço contratado preservado. Mesma aplicação salva novamente não consome nem lança de novo. Contratos antigos de bônus mensal/trimestral conservam datas ao reabrir sem alteração; chamadas legadas sem modo dias preservam regras anteriores. Não altera campanha, origem do crédito ou aviso WhatsApp.
- Administrador, comercial provisionado e local afetados; Mestre sem nova interface. Bancos, créditos, configurações, sessões, backups e DATA_DIR preservados; sem migração. Após deploy recarregar, selecionar Bônus e conferir dias/início/vencimento antes de salvar. Validação: sintaxe, testes de saldo/data/financeiro/repetição, suíte de navegador, diff e pacote oficial.
- Validação real anterior concluída: operador confirmou comandos comercial/gestão, recebimento do aviso e ausência de nova mensagem ao salvar novamente. Ficha temporária e seus registros vinculados foram removidos exclusivamente pelo ID/identificação, em transação; cadastro normal com mesmo telefone conferido e preservado. Nenhum pagamento de teste foi criado. Não há cadastro temporário remanescente.

## Paginação com Início e Fim — versão 1.3.97

- Implementado acesso direto à primeira e última página na paginação compartilhada e no histórico de mensagens informativas. Mantém filtros, quantidade por página e parâmetros próprios de cada lista; controles de limite ficam desabilitados ou ausentes conforme o componente existente.
- Afeta administrador, cliente comercial provisionado e instalação local nas listas que usam estes componentes. Mestre sem alteração de interface. Bancos, configurações, bônus, sessões, backups e DATA_DIR preservados; sem migração ou alteração de permissões. Após deploy, recarregar a página.
- Validação: sintaxe dos dois arquivos JavaScript, links da paginação com filtros e parâmetro personalizado, diff e geração do pacote oficial.

## Posição da tela na paginação — versão 1.3.98

- Paginação mantém sua posição visual ao mudar página ou quantidade por página, inclusive Clientes e históricos. Guarda apenas destino, índice e posição na sessão da aba, consumidos na próxima navegação para o mesmo caminho e destino exato, com validade de um minuto. Links para nova aba não alteram esta posição. Nenhum conteúdo pessoal armazenado.
- Afeta administrador, comercial provisionado e cliente local que usam o layout compartilhado; Mestre sem alteração. Bancos, configurações, bônus, sessões WhatsApp, backups e DATA_DIR preservados; sem migração. Recarregar após deploy. Validação: sintaxe, navegação simulada no Chromium com alteração da altura da lista e quantidade, diff e pacote oficial.

## Indicações contam somente renovações — versão 1.3.99

- Primeira assinatura paga excluída: conta ciclos pagos distintos e desconta um, com mínimo zero. Amizade que vale presente libera um mês após a primeira renovação; Indique e ganhe 3 meses exige duas renovações de cada um dos dois indicados. Interface identifica renovações. Duplicações do mesmo vencimento, bônus, teste, zero e registros excluídos não contam. Sem vencimento, o identificador do pagamento distingue ciclos, conforme regra legada.
- Créditos já concedidos, campanha de origem e saldo preservados, sem estorno automático. Histórico sem registro da assinatura inicial é contado conservadoramente: primeiro ciclo disponível fica excluído; exige conferência manual, sem inventar pagamento. Modelos novos explicam renovações; textos existentes personalizados preservados e devem ser revisados em Modelos após deploy para divulgar a nova regra.
- Afeta administrador, comercial provisionado e instalação local. Mestre sem nova interface. Bancos, pagamentos, bônus, configurações, sessões WhatsApp, backups e DATA_DIR preservados; sem migração. Nenhum envio real executado. Validação: sintaxe, testes isolados de primeira assinatura/renovações, ciclos repetidos, crédito e saldo, diff e pacote oficial.

## Campanha ativa no dashboard — versão 1.3.100

- Bloco Campanha de indicação identifica o nome da campanha ativa usando a regra central do serviço, mesmo sem indicações em acompanhamento. Sem campanha válida única, informa nenhuma campanha de indicação ativa. Histórico e origem dos bônus continuam independentes da campanha atual.
- Afeta administrador, comercial provisionado e instalação local; Mestre sem alteração de interface. Preserva bancos, créditos, configurações, modelos, sessões WhatsApp, backups e DATA_DIR. Sem migração; recarregar após deploy. Validação: sintaxe, conferência do vínculo entre consulta e apresentação, diff e pacote oficial.

## Posição na atualização automática — versão 1.4.0

- Recarga automática após resposta HTML válida guarda a posição vertical imediatamente antes da navegação e restaura no mesmo destino. Ajuste automático da quantidade de vencimentos do dashboard também preserva posição. Reutiliza o estado de navegação da aba com validade curta e consumo único; não altera navegação manual entre áreas. Falhas de consulta mantêm a página aberta conforme proteção existente.
- Afeta administrador, comercial provisionado e cliente local nas telas com atualização automática compartilhada; Mestre sem alteração. Bancos, bônus, configurações, sessões WhatsApp, backups e DATA_DIR preservados; sem migração. Recarregar após deploy. Versionamento passa de 1.3.100 para 1.4.0 conforme solicitação do operador, regra permanente registrada em AGENTS.
- Validação: sintaxe, preservação de posição em Chromium com recarga automática simulada e diff; pacote oficial gerado.

## Recuperação WhatsApp sem sobrepor limpeza — versão 1.4.1

- Registros mostraram conexão, LOGOUT, limpeza e recuperação por erro do navegador sobrepostas. Operador confirmou remoção do aparelho vinculado. Causa original do LOGOUT não comprovada. Recuperação automática agora ignora reinício durante limpeza; reconexão segue fluxo existente. Eventos de autenticação, estado, ready e desconexão do cliente antigo não alteram a instância atual; autenticação repetida não rebaixa conexão pronta.
- Afeta administrador, comercial provisionado e local; Mestre inalterado. Bancos, configurações, sessões existentes, backups e DATA_DIR preservados. Limpeza após LOGOUT real e novo QR manual mantêm comportamento anterior. Sem migração. Sessão real não reiniciada durante diagnóstico. Aplicar deploy e conferir estabilidade no celular; validação real prolongada pendente. Envios, digitação e resolução LID inalterados.
- Validação: sintaxe, simulação de recuperação durante limpeza, revisão dos eventos, diff e pacote oficial.

## Rendimentos com oito registros por página — versão 1.4.2

- Lista de rendimentos usa paginação compartilhada com oito linhas fixas, Anterior/Próxima, números, Início/Fim e preservação da posição. Filtros mantidos nos links; totais continuam calculados com todos os registros filtrados, independentemente da página. Página fora dos limites ajustada.
- Afeta administrador, comercial provisionado e cliente local; Mestre inalterado. Bancos, lançamentos, configurações, sessões, backups e DATA_DIR preservados; sem migração. Recarregar após deploy. Validação: sintaxe, teste de rendimentos existente, conferência da paginação e diff; pacote oficial.

## Parabéns automáticos independentes do bônus — versão 1.4.3

- Agendador verifica a cada 30 segundos e na partida, após licença válida: aniversário do dia às 10h ou posteriormente, no fuso America/Sao_Paulo. Retoma quando painel/WhatsApp estiverem disponíveis ainda no mesmo dia; não envia atrasado no dia seguinte. Parabéns com faixas festivas e nome da empresa configurada; novas instalações sem marca real predefinida. Clientes anonimizados, opt-out e telefones inválidos excluídos. Data 29/02 somente no próprio dia, sem antecipação.
- Reserva atômica em cliente_notas por cliente/ano impede repetição após reinício ou concorrência, independente do marcador de bônus. Envios passam pela fila e proteções proativas, com digitação humanizada configurada; telefone cadastrado resolvido por getNumberId, sem usar LID como número. Reconfere conexão, dia e cadastro antes de reservar/enviar. Falhas anteriores à reserva são tentadas no próximo ciclo; interrupção após reserva, falha ou ausência de confirmação exigem revisão no histórico, sem reenvio cego. Não há garantia de entrega exatamente uma vez pelo provedor.
- Bônus, saldo, vencimento, mensagens de bônus, aprovação manual e Financeiro inalterados. Afeta administrador, comercial provisionado e instalação local; Mestre sem novo agendador. Bancos, configurações, modelos, sessões WhatsApp, backups e DATA_DIR preservados. Sem migração. Deploy ativa o novo envio, inclusive aniversariantes ainda pendentes de hoje após 10h.
- Validação: teste isolado de horário, conexão, retomada, duplicação, ano seguinte, opt-out, virada do dia, erro incerto e preservação do bônus/Financeiro; regressões de renovação/PIX, sintaxe, diff e pacote. Validação real de parabéns/digitação e comandos comercial/gestão pendente, conforme AGENTS; nenhum envio real disparado nesta preparação.

## Compatibilidade LID nos parabéns — versão 1.4.4

- Na validação autorizada, agendador percorreu fila sem registrar envio. Revisão identificou rejeição de destinos LID retornados por getNumberId. Corrigido para aceitar o destino c.us ou LID resolvido a partir do telefone cadastrado, sem converter LID em telefone. Causa exata do salto na tentativa real não registrada pelo cliente antigo; novo teste simula e verifica envio ao LID. Digitação humanizada e proteções anteriores preservadas.
- Cadastro temporário da validação removido pelo ID/marcador após conferir ausência de envio e integridade do cadastro normal. Sem bônus ou pagamento concedido. Validação em aparelho real ainda pendente após novo deploy; não afirmar entrega ou digitação visual confirmadas.
- Administrador, comercial provisionado e local afetados; Mestre inalterado. Bancos, dados, configurações, sessões, bônus e backups preservados; sem migração. Publicar e atualizar para repetir teste autorizado. Validação: sintaxe, regressão de aniversário com destino LID, diff e pacote oficial.

## Validação real de parabéns após 1.4.4 — 15/10/2026

- Versão e conexão conferidas; teste autorizado acionado pelo agendador com cadastro temporário isolado e datas contratuais futuras. Reserva anual registrada, resultado sem confirmação do provedor marcado incerto; nenhum reenvio automático. Recebimento e digitação visual aguardam confirmação do operador. Cadastro normal, bônus e pagamentos não alterados. Remover somente cadastro temporário por ID/marcador após confirmação, preservando o cadastro normal; nunca excluir por telefone.
- Operação restrita à instalação administradora; Mestre, comercial e local sem alteração. Sem mudança de código/versão, migração ou novo deploy. Teste não comprova entrega. Nenhum identificador pessoal registrado nesta documentação.

- Conclusão da validação real: operador confirmou recebimento dos parabéns; não observou a digitação, cuja validação visual permanece pendente. Sem reenvio. Cadastro temporário e registros vinculados removidos em transação por ID/marcador, após verificar ausência de pagamento e comparar cadastro normal antes/depois. Cadastro normal e bônus preservados; nenhum teste temporário remanescente desta validação.

## Data de hoje nos novos lançamentos — versão 1.4.5

- Novo rendimento e nova despesa abrem com a data corrente em America/Sao_Paulo, independente do mês filtrado; operador pode alterar manualmente. Edição conserva a data já salva. Filtros e lançamentos existentes inalterados.
- Afeta administrador, comercial provisionado e cliente local; Mestre sem alteração. Bancos, valores, datas salvas, configurações, sessões e backups preservados; sem migração. Recarregar após deploy. Validação: sintaxe e renderização dos dois formulários com mês diferente e datas de edição, diff e pacote oficial.

## Diagnóstico persistente do ciclo WhatsApp — versão 1.4.6

- Investigação da partida: estado atual UNPAIRED/aguardando_qr, diretório de autenticação presente. Última partida foi direto para QR sem autenticação; antes dela há LOGOUT no log acumulado. Logs antigos sem timestamp por evento não permitem datar exatamente a perda nem provar sua causa. Pasta existente não significa vínculo ainda válido. Correção 1.4.1 evita corrida de recuperação, mas não elimina logout remoto.
- Adicionado histórico técnico limitado aos últimos 60 eventos com hora UTC: partida, QR inicial, autenticação, estado, conexão, falha, desconexão/motivo e encerramento solicitado. Grava somente no DATA_DIR/whatsapp-ciclo-sessao.log; arquivo excluído do Git. Sem QR, telefone, URL ou credencial. Falha de gravação não interrompe WhatsApp. Eventos QR e falha de autenticação de instâncias antigas também ignorados, completando proteção existente.
- Afeta administrador, comercial provisionado e local; Mestre sem alteração. Bancos, sessão existente, configurações, bônus e backups preservados; sem migração. Não foi apagada sessão nem disparado novo QR manual durante investigação. Após deploy, se estado continuar UNPAIRED, operador precisa vincular pelo celular. Estabilidade após reinício e causa de logout permanecem pendentes de observação; não é correção comprovada da origem do logout. Envios, digitação e LID não alterados.
- Validação: sintaxe, teste isolado de limite/horários e ausência de dados sensíveis, diff e pacote oficial. Sem envio real.

## Resposta rápida ao gerar QR e reconectar — versão 1.4.7

- Evidência de 16/10: conectado às 14:02:44 UTC, encerramento solicitado pela ação manual de novo QR às 14:02:55 UTC e QR pronto às 14:03:24 UTC; captura mostrou 502 na rota manual. A rota aguardava todo fechamento/remoção/inicialização antes do redirect. Alterada para iniciar em segundo plano e redirecionar imediatamente; QR continua consultando estado. Isso reduz exposição à demora HTTP, sem afirmar resolução de todo 502 do túnel.
- Novo QR, reconexão e troca de número compartilham trava por processo para não iniciar operações simultâneas. Troca de número bloqueada enquanto outra operação ocorre; proteção administrativa existente preservada. Falha assíncrona registrada no log, sem segunda resposta HTTP. Operações não são duráveis após reinício do processo; operador deve conferir estado, não repetir cegamente.
- Afeta administrador, comercial provisionado e instalação local nas rotas de manutenção; Mestre sem mudança. Novo QR manual continua removendo autenticação, reconexão segura preserva sessão. Bancos, configurações, backups e DATA_DIR preservados; nenhuma operação real de QR/reinício executada nos testes. Sem migração; recarregar após deploy. Envios, digitação e LID inalterados.
- Validação: teste HTTP com inicialização bloqueada confirma redirect imediato, deduplicação, bloqueio de troca de número e liberação da trava; sintaxe, diff e pacote oficial.

## Web atual para investigar logout recorrente — versão 1.4.8

- Eventos de 16/10 confirmam conexão às 14:11:54 UTC e LOGOUT às 14:16:59 UTC sem encerramento solicitado no intervalo. Esta ocorrência não foi a ação manual de novo QR. Há recarga/contexto destruído próximo; isso não comprova causa do logout.
- Removido pin implícito do HTML Web antigo. Padrão passa a usar versão atual entregue pelo WhatsApp com webVersionCache none, evitando servir HTML histórico do projeto. WWEBJS_WEB_VERSION explícita continua opt-in e usa cache estrito quando arquivo existe; autenticação LocalAuth e diretórios preservados. Nenhum cache ou sessão apagado nesta entrega. Teste controlado de compatibilidade, não correção comprovada do LOGOUT remoto; estabilidade e comandos reais precisam ser conferidos após deploy.
- Afeta administrador, comercial provisionado e local; Mestre sem WhatsApp próprio. Banco, configurações existentes, bônus, sessões e backups preservados. Sem migração. Após publicar/deploy, vincular no QR se UNPAIRED e acompanhar histórico; não gerar QR novamente quando conectado. Possível incompatibilidade com Web atual deve ser revisada antes de ampliar uso; reversão pode usar versão explícita validada. Fluxos de envio, digitação e LID inalterados.
- Validação: sintaxe, política executada em ambientes sem pin e com pin explícito, deduplicação existente, diff e pacote oficial. Não houve reinício ou envio real durante preparação.

## Confirmação completa do período de bônus — versão 1.4.9

- Modelo Bônus aplicado — confirmação do período inclui dias concedidos, início e vencimento com horários, valor explícito R$ 0,00 sem cobrança, saldo restante e retorno às condições normais na renovação seguinte. Início usa dataInicio salva, não a data do envio. Novas variáveis inicio e diasBonus disponíveis na edição de modelos; data ausente informa Não informado.
- Atualiza somente texto exatamente igual ao padrão anterior; modelos personalizados e ativo/inativo preservados. Envio manual pelo modelo continua sem descontar saldo, renovar, gerar pagamento ou aplicar novo bônus. Não unifica o botão legado Aplicar bônus e avisar: não usar depois do consumo pelo plano Bônus.
- Afeta administrador, comercial provisionado e cliente local; Mestre inalterado. Bancos, saldo, campanhas, preço contratado, datas, sessões e backups preservados. Sem migração estrutural. Após deploy, abrir Enviar modelo para carregar padrão atualizado; textos personalizados precisam incorporar as novas variáveis se desejado. Nenhum envio real realizado, transporte/digitação/LID inalterados.
- Validação: sintaxe, teste de renderização de datas/dias/zero/saldo e preservação de texto e estado personalizado, regressões de indicação, diff e pacote oficial.

## Recuperacao de estado e partida WhatsApp — versao 1.4.10

- Implementado: consulta de saude restaura conectado quando o mesmo cliente ja completou ready e volta a CONNECTED depois de oscilacao. Consultas de clientes substituidos nao alteram a instancia atual. CONNECTED antes de ready nao habilita envios. Recuperacao automatica aguarda inicializacao em andamento ate o maior timeout configurado (minimo cinco minutos) mais trinta segundos, evitando encerrar o navegador durante a partida; apos limite, fluxo seguro existente permanece disponivel.
- Evidencia operacional: partida de hoje teve erros de contexto destruido e terminou aguardando QR; nao ha LOGOUT registrado no intervalo. Estas correcoes tratam falhas comprovadas no controle local, sem afirmar causa resolvida de perda remota do vinculo ou de Chrome residual. Sessao que ja solicita QR pode exigir vinculacao manual apos deploy. Estabilidade diaria continua pendente de observacao.
- Afeta administrador, comercial provisionado e local; Mestre sem mudanca. Bancos, configuracoes, sessao existente, bonus, backups e DATA_DIR preservados; sem migracao. Transportes, digitacao e LID inalterados; nenhum envio real ou reinicio operacional executado.
- Validacao: sintaxe, quatro testes isolados de recuperacao/ready/concorrencia/partida, regressoes de diagnostico e manutencao, diff e pacote oficial. Publicar e executar deploy; conferir vinculo e estabilidade apos proxima partida.

## Pagina atual destacada — versao 1.4.11

- Implementado: paginacao compartilhada e Pendencias identificam pagina atual com aria-current. Estilo ativo tem prioridade sobre tema noturno, com fundo azul, texto branco, peso e contorno; modo claro mantem mesmo destaque. Historico de mensagens informativas agora mostra numeros e identifica a pagina atual; corrigidos destinos de Inicio, Anterior e Fim. Filtros e preservacao da rolagem mantidos.
- Afeta administrador, comercial provisionado e instalacao local nas listas do painel; Mestre sem alteracao. Bancos, configuracoes, sessoes, bonus e backups preservados; sem migracao ou alteracao de permissoes. Recarregar apos deploy.
- Validacao: sintaxe dos tres arquivos, verificacao do estilo computado em Chromium nos temas claro/noturno e da marcacao ativa, diff e pacote oficial. Sem envios reais.

## Desenvolvimento consolidado no D: — 19/10/2026

- Arquivos auxiliares do antigo workspace copiados para .codex/arquivo-c, com verificacao SHA-256 por arquivo. Originais no C: preservados: limpeza bloqueada pela revisao automatica, pendente de autorizacao explicita. Pasta .codex ja excluida do Git e do pacote. Nao sobrescrever codigo atual com scripts historicos.
- Configuracao privada local do Mestre passou a apontar a chave existente copiada para seu DATA_DIR no D:, sem rotacao. Origem preservada. Nao registrar conteudo da chave em documentacao, Git ou entrega. Processo Mestre em execucao pode manter configuracao anterior ate proximo reinicio/deploy; nao apagar origem antes de validar esse reinicio.
- Desenvolvimento passa a usar D:\julian-play, inclusive arquivos temporarios de trabalho em .codex. Dados operacionais continuam nos DATA_DIR isolados em D:. PM2, ferramentas instaladas e perfil do usuario no C: nao foram transferidos. Sem mudanca de versao funcional.
- Afeta workspace e configuracao local do Mestre; administrador, comercial e local sem mudanca funcional. Bancos, sessoes, configuracoes e backups preservados. Validacao por hashes das copias; limpeza da origem e inventario completo de pastas sem acesso permanecem pendentes.

- Limpeza autorizada em 19/10/2026: removidas somente as duas pastas residuais do C: apos conferir ausencia de outros arquivos e igualdade SHA-256 da chave ja migrada. Chave preservada no DATA_DIR do Mestre no D:, com configuracao local apontando para esse destino. Nenhum processo reiniciado nesta limpeza; arquivos auxiliares do workspace antigo continuam preservados no C:.

## Teste pendente e indicacao antes da assinatura — versao 1.4.12

- Implementado: plano Teste Gratis em Pendente salva sem inicio, vencimento e duracao; datas antigas nao fazem pendente expirar automaticamente. Avisos de teste excluem pendente, suspenso e cancelado. Testes deixam de receber os avisos genericos de plano, usando o agendador proprio. Suspensao conserva datas mas bloqueia esses avisos; nao promete congelar e retomar tempo restante.
- Ao mudar para Teste, horas sao obrigatorias. Servidor calcula inicio corrente em America/Sao_Paulo na transicao e vencimento pelas horas/minutos selecionados; salvar novamente enquanto teste nao reinicia o periodo. Edicao de inicio de teste ja iniciado recalcula a partir do inicio informado. Interface nao inicia teste ao escolher apenas o plano. Botao Recalcular valida campos e usa horas no teste ou regra de dias/meses existente no plano.
- Indicado por pode ser vinculado no teste, com campanha de origem preservada, estado aguardando_assinatura e zero renovacoes contabilizadas. Passa a ativa quando status ativo, plano nao teste/bonus e valor positivo. Primeira assinatura permanece excluida; renovacoes validas continuam liberando creditos conforme campanha. Vinculos antigos ainda ativos para testes/pendentes passam a aguardar; beneficios ja liberados e saldos nao sao estornados.
- Afeta administrador, comercial provisionado e local; Mestre sem nova funcao. Bancos, pagamentos, campanhas, bonus, sessoes, configuracoes e backups preservados; sem nova coluna/migracao estrutural. Atualizacoes de estado usam transacao existente por instalacao. Rascunhos .codex explicitamente ignorados no Git; ja excluidos do pacote.
- Validacao: sintaxe, teste isolado de periodo/avisos/assinatura/credito unico, regressao de indicacoes, navegador Chromium com formulario real (pendente, horas, recalculo e mensal), diff e pacote oficial. Nenhum envio real; transporte, digitacao e LID inalterados. Apos deploy recarregar e salvar cadastros ainda nao iniciados como Pendente. Mensagens anteriormente enviadas nao sao desfeitas; envios ja em andamento devem ser conferidos no historico.

- Complemento 1.4.12: Prioridades do dia e Central de Pendencias mostram teste pendente como teste aguardando inicio, prioridade baixa, sem prazo de vencimento e com instrucao de marcar Teste e escolher horas. Datas antigas nao geram alerta de teste vencido para pendentes. Consulta inclui plano para distinguir pendencia comercial de teste; estado ativo/suspenso segue regra anterior. Teste isolado confere tipo, prioridade, texto e prazo vazio.

- Limite de validacao local: teste E2E integrado adicionado para o ciclo e botao, mas a tentativa local parou no global-setup porque o servidor isolado nao respondeu em 30 segundos. Validacao direta no Chromium do HTML real passou sem erros de script. Regressoes de servico executadas com CI=1 para usar o timeout maior ja previsto no helper, devido a lentidao local; nao foi alterado timeout do produto.

- Protecao adicional 1.4.12: novo plano de teste salvo como Ativo sem inicio/duracao validos fica Pendente; consultas de avisos exigem duracao preenchida. Cadastros legados sem horas precisam ser revisados e iniciados explicitamente antes de receber avisos de teste. Regressao final: 24 testes de acoes/cadastro/indicacoes e seis de pendencias/ciclo passaram; E2E integrado continua pendente pelo timeout de partida local.

## Validacao completa e recalculo — versao 1.4.13

- Corrigidos dois cenarios de regressao que ainda criavam dados incompatíveis com 1.4.12: indicado elegivel agora possui plano mensal pago ativo; teste vencido representa periodo historico ja iniciado e expirado com duracao, em vez de tentar iniciar novo teste no passado sem horas. Assercoes de credito unico, catalogo e filtros preservadas. Nenhuma regra funcional relaxada para aprovar testes.
- Deploy 1.4.12 informado pelo operador foi recusado na validacao candidata (221 passaram, dois falharam), antes da etapa de parada de producao. Nao contornar validacao nem forcar publicacao.
- Afeta testes e recalculo do formulario no administrador, comercial provisionado e instalacao local; Mestre sem alteracao funcional. Demais regras 1.4.12 preservadas. Bancos, sessoes, campanhas, bonus, configuracoes e backups preservados. Sem migracao ou envio real. Validacao final: npm test com 223 aprovados e zero falhas; npm run test:e2e com 16 aprovados e zero falhas, sem ignorar testes. Sintaxe JavaScript e diff conferidos. Pacote oficial e ZIP externo preparados para a entrega. Publicacao e deploy permanecem manuais; workflow remoto da 1.4.13 pendente ate push.

- Validacao ampliada 1.4.13 encontrou e corrigiu interacao real: a protecao de autofill limpava dias/valor/datas calculados em formularios novos. O formulario de cliente agora marca como legitimos somente os valores que ele proprio deriva das escolhas de plano/horas/recalculo, usando o marcador ja reconhecido pela protecao; campos alheios e login mantem suas regras. Teste de navegador confere persistencia apos o intervalo de vigilancia.

- Servidor E2E: desativado somente o disparador periodico de indicacoes que ainda iniciava apesar de WhatsApp/agendadores anunciados como desligados. Acoes e servicos reais de indicacao permanecem nos testes; credito/transacao/deduplicacao continuam cobertos pela suite interna. Evita trabalho de fundo concorrente com navegacao no banco isolado; nao altera agendadores em producao nem ignora assercoes.

- Conferencia do pacote 1.4.13 identificou ZIP externo antigo na raiz sendo incluido no ZIP interno (cerca de 300 MB extras). Gerador oficial agora exclui ZIPs preexistentes, hashes de ZIP, outputs e relatorios Playwright. Tambem exclui .env, exportacoes ambiente-seguro, chaves privadas PEM e conversas legadas; assets de execucao e chave publica continuam no pacote. Apenas filtro da copia para staging: originais, bancos, sessao WhatsApp, backups, configuracoes e processos PM2 nao sao removidos nem alterados. Afeta entrega local compartilhada; sem mudanca nas permissoes ou nos quatro perfis em execucao. Validacao adicional: parse PowerShell, filtro positivo/negativo, regressao de entrega e inspecao dos ZIPs gerados.

- Resultado adicional: 20 testes de backup/atualizacao/manifesto passaram. Filtro e parse PowerShell aprovados; pacote assinado e ZIP externo conferidos, sem ZIPs aninhados, dados ou configuracoes privadas. Documentos internos AGENTS, CONTEXTO e AUDITORIA tambem excluidos da entrega ao cliente; continuam versionados no repositorio. Originais internos preservados.

## Validacao de indicacoes no deploy — versao 1.4.14 (20/10/2026)

- Deploy da 1.4.13 foi recusado antes da parada de producao: 221 de 223 testes passaram e dois processos isolados de indicacoes excederam o limite local de 30 segundos, sem erro de assercao. Workflow GitHub do commit 4ca7f6d2 concluiu com sucesso (run 39360060408), onde o helper ja permite 90 segundos.
- Suite de indicacoes passa a solicitar explicitamente 90 segundos por processo, tanto localmente quanto no CI. Mantem todas as assercoes, isolamento do banco, execucao sequencial e bloqueio do deploy quando houver falha; nao adiciona repeticao automatica nem pula testes. Outros testes preservam seus limites atuais.
- Helper de isolamento informa ETIMEDOUT com o limite aplicado; outras falhas mostram codigo, sinal e erro de criacao do processo, alem de stdout/stderr.
- Escopo: validacao compartilhada da entrega para administrador, comercial no servidor e instalacao local; Painel Mestre e comportamento dos quatro perfis em execucao inalterados. Preserva bancos, pagamentos, bonus, configuracoes, backups, DATA_DIR, sessao WhatsApp e PM2. Sem migracao, seed ou envio real. Necessario publicar e executar novamente o deploy, que continua validando antes de interromper servicos.
- Validacao final: 11/11 testes de indicacoes passaram em 265,6 segundos, incluindo os dois antes interrompidos; o teste de vinculo/campanha levou 34,5 segundos (superior ao limite antigo). Sintaxe dos dois JavaScript e diagnostico ETIMEDOUT simulado aprovados; diff sem erros. Pacote oficial gerado e assinado; ZIP externo de 15.747.214 bytes, versao interna 1.4.14 e zero entradas proibidas na inspecao. Nao foi repetida a suite inteira de 223 testes nesta correcao restrita ao helper/suite; ultimo deploy registrou 221 aprovados e somente os dois timeouts, e o workflow 1.4.13 passou. Workflow 1.4.14 depende do novo push.

## Login e consultas sem escrita — versao 1.4.15 (20/10/2026)

- Diagnostico operacional: evento de login registrou tempo esgotado na consulta ao reCAPTCHA. Medicoes posteriores responderam normalmente; nao comprovam solucao definitiva da intermitencia externa. Logs tambem registraram SQLITE_BUSY e navegacao lenta. Nao foi reiniciado servico nem alterada sessao para investigar.
- Login distingue falha de rede, timeout e HTTP nao aprovado do Google. Continua recusando acesso sem validacao humana; indisponibilidade do provedor nao incrementa bloqueio por tentativa invalida. Token ausente, expirado ou invalido continua sujeito ao controle existente. Formulario orienta expiracao, exibe validacao em andamento e impede reenvio enquanto aguarda; retorno pelo navegador reabilita o botao. Senha, CAPTCHA local, TOTP, CSRF, cookie e revogacao de sessoes preservados.
- Inicializacao dos modelos compartilhada por processo e por grupo, com nova tentativa apos falha. Consultas posteriores leem os textos atuais do banco sem repetir INSERT/UPDATE dos padroes. Edicoes personalizadas continuam imediatas; exclusao pelo servico e restauracao invalidam a inicializacao. Reinicio tambem refaz a verificacao dos padroes, sem sobrescrever textos personalizados.
- Indicacoes fazem uma previa somente leitura; sem mudanca de participacao ou grupo apto, nao abrem conexao/transacao de escrita. Havendo trabalho, a transacao original rele as regras e mantem atomicidade, rollback e deduplicacao. Campanha de origem, primeira assinatura excluida, saldos e aplicacao manual dos bonus preservados.
- Conexao SQLite principal aguarda ate 5 segundos por travas breves, sem repeticao da operacao na aplicacao. Modo de journal e rotinas de copia de backup permanecem iguais; nao habilita WAL nem migra dados.
- Afeta login e consultas compartilhadas no administrador, comercial provisionado e instalacao local. Painel Mestre nao recebe mudanca de permissao ou fluxo; testes dos quatro perfis integram a validacao. Preserva DATA_DIR/DB_PATH isolados, clientes, pagamentos, bonus, configuracoes, backups e WhatsApp. Sem seed de demonstracao, migracao, dados reais de padrao ou envio real. Necessario deploy/atualizacao para aplicar; nenhuma correcao manual de dados.
- Validacao final em andamento: suite interna completa e todos os testes de navegador, incluindo simulacoes de falha do provedor, tentativa invalida, modelos personalizados, concorrencia, consultas sem escrita e trava SQLite breve. Pacote e ZIP serao gerados e inspecionados apos aprovacao.

- Tratamento de resposta: GET/POST de login agora capturam rejeicoes dos handlers async no Express 4. Em erro interno ou SQLITE_BUSY, devolvem HTTP 503 com Retry-After e link para tentar novamente; nao deixam a requisicao sem resposta, nao criam sessao, nao mostram stack/segredo e nao incluem a senha no HTML. Regressao simula erro do banco e confere status, cabecalho e ausencia de dados privados. A suite interna foi reiniciada sobre o codigo final; resultados de execucao interrompida nao contam como aprovacao.

- Primeira execucao completa 1.4.15: 225/226 aprovados em 1461,7s; unica falha foi timeout de 30s no teste de copia e restauracao externa, sem falha de assercao. Helper de processos isolados agora usa 90s igualmente no Windows e no CI (opcoes explicitas de cada teste continuam prevalecendo); teste de backup tambem declara seu limite. Nenhuma assercao removida, repeticao automatica ou skip adicionado. Suite completa foi reiniciada; esta execucao com falha nao e tratada como aprovacao da entrega.

## Reaproveitamento verificavel da validacao no deploy — 1.4.15

- A pedido do operador, o deploy deixa de repetir a suite interna quando encontra aprovacao completa local correspondente ao candidato. Novo comando npm run test:entrega copia fontes versionadas para .codex/validacoes/staging-* no D:, instala dependencias pelo lockfile com npm ci e executa npm test e npm run test:e2e sequencialmente. Nao modifica node_modules ou processos da producao. Somente apos os tres comandos passarem, e conferindo fontes antes/depois em ambas as copias, grava comprovante atomico.
- Comprovante e autenticado/protegido por DPAPI CurrentUser do Windows, vinculado ao usuario/computador; nao cria chave privada no repositorio. Validade 48h, Node/plataforma/arquitetura exatos e SHA-256 do conjunto de fontes (inclui codigo, testes, scripts, assets, package.json e lockfile). Documentos Markdown nao invalidam uma aprovacao de codigo; CRLF/LF de texto sao normalizados, binarios preservados. Arquivos nao versionados nao entram na validacao nem no git archive; nova fonte adicionada ao commit invalida a aprovacao anterior. Cache ignorado pelo Git e pacote.
- update-windows.ps1 confere esse comprovante contra os arquivos reais do git archive candidato, depois de preparar dependencias e validar sintaxe. Inexistente, vencido, adulterado, de outro usuario/maquina/Node ou codigo: fallback aos testes internos existentes. Sem flag para forcar aprovacao. Continuam backup com processos parados, isolamento DATA_DIR, instalacao de dependencias, prontidao dos paineis e rollback. GitHub Actions continua validando normalmente em seu ambiente; comprovante nao e enviado ao GitHub nem ao cliente.
- Afeta entrega/deploy compartilhados; comportamento/permissoes dos quatro perfis preservados. Cliente local continua usando instalador/atualizador oficiais, sem receber cache, banco, sessao ou segredo. Para aproveitar esta entrega, publicar exatamente as fontes validadas e executar deploy no mesmo Windows/usuario dentro do prazo; em outro computador a validacao nao e reutilizada.
- Regressao direcionada passou: ausencia, adulteracao, vencimento, Node diferente, fonte/lockfile alterado, arquivo extra, mudanca durante teste e falha de suite recusam aprovacao. Integracao PowerShell real com commits temporarios confirmou reaproveitamento do mesmo git archive e chamada ao fallback quando o commit mudou. Nova validacao completa com este fluxo em andamento antes da entrega; execucoes anteriores interrompidas nao geram comprovante.

- Conferencia adicional do reaproveitamento: identidade das fontes reais comparada com git archive de arvore temporaria, sem commit nem alteracao do indice real; resultado aprovado. Texto UTF-8 sem bytes nulos normaliza CRLF/LF inclusive arquivos auxiliares; binarios e UTF-16 permanecem exatos. Regressao inclui alteracao de bytes binarios e rejeita a diferenca. DPAPI substitui qualquer necessidade de arquivo de chave no repositorio.

## Resultado final da entrega 1.4.15

- npm run test:entrega concluiu com codigo 0 em copia isolada apos npm ci: 228 testes internos aprovados, zero falhas e zero ignorados (1322,6s), seguidos de 17 testes de navegador aprovados (1,2min). Inclui os quatro perfis, banco novo/configuracao existente, backup/restauracao, credito unico, login/CAPTCHA/503, consultas sem escrita e reaproveitamento/fallback real da preparacao PowerShell. Sintaxe JavaScript, parse do atualizador e git diff --check aprovados.
- Comprovante autentico emitido automaticamente apos as duas suites completas e conferencia das fontes. Deploy do mesmo codigo, Node, usuario e computador dentro de 48h pode reaproveita-lo; qualquer divergencia usa os testes normais. Sem commit, push, deploy, reinicio de producao ou mensagem real executados nesta validacao. GitHub da nova entrega depende do push.
- Pacote e ZIP finais em geracao/conferencia; resultado registrado na conclusao abaixo.

- Conclusao dos artefatos 1.4.15: pacote oficial gerado, manifesto Ed25519 verificado e versao interna confirmada. Inspecao dos ZIPs interno e externo aprovada, sem dados/configuracoes privadas ou comprovantes de validacao. Nove relatorios antigos de suporte existentes na pasta de envio foram preservados em .codex/relatorios-suporte-preservados-20261020, fora da entrega (nenhum dado apagado). ZIP externo final: 15.750.639 bytes, com hash acompanhante atualizado. Aprovacao DPAPI real reconheceu o candidato final git archive apos geracao do pacote. Pronto para publicacao manual; confirmacao GitHub da nova entrega depende do push.

## Navegacao do dashboard — versao 1.4.16 (20/10/2026)

- Incidente: navegacao de Manutencao para Painel terminou em 502 no dominio; no acompanhamento, origem /ready respondeu em cerca de 4ms e dominio em 65ms. Nao houve reinicio PM2 registrado no horario do erro. Tunel permaneceu com 3–4 conexoes e contador de erros passou de 5 para 6; sem logs historicos do tunel, nao e possivel atribuir conclusivamente a falha ao Cloudflare ou a origem. Configuracao de roteamento do dominio permanece para 127.0.0.1:10001. Nenhum servico, sessao ou configuracao do tunel alterado.
- Dashboard deixou de executar obterStatusSistema completo para o unico campo de que precisa nas prioridades: backupRecente. Novo resumo consulta somente nomes e datas dos backups locais por I/O assincrona; nao executa inventario do banco, migracoes, retencao de eventos, leitura de manifestos ou configuracoes de backup externo. Diagnostico completo continua disponivel na Manutencao e nas rotas existentes. Mantem criterio de recencia de 36h, sem cache; pasta ausente indica ausencia de backup, remocao concorrente e tolerada e outros erros continuam explicitos.
- Handler GET /clientes captura rejeicao/sincronia do carregamento no Express 4, responde 503 com Retry-After e orientacao para tentar novamente, sem expor stack, dados ou mensagem do banco. Registra caminho fixo, codigo SQLite permitido e identificador de correlacao. Navegacoes interrompidas antes de finish agora registram duracao/correlacao; resposta concluida nao gera falso aviso de interrupcao. Nao aplica timeout que esconda trabalho ainda em execucao nem repete operacoes.
- Afeta dashboard administrador, comercial provisionado e instalacao local; observabilidade compartilhada tambem usada no Mestre, sem alterar suas permissoes/rotas. Preserva DATA_DIR/DB_PATH isolados, clientes, pagamentos, bonus, configuracoes, backups e WhatsApp. Sem migracao, seed ou mensagem real. Necessario deploy/atualizacao para aplicar; sem ajuste manual de dados. Isto reduz trabalho e trata falhas da pagina, mas nao comprova eliminacao da intermitencia 502 do tunel.
- Validacao em andamento: regressao isolada confirmou backup antigo/recente, exclusao de diretorio .db, dashboard sem diagnostico completo e resposta 503 segura a SQLITE_BUSY. Testes completos internos e navegador serao executados antes dos comandos de entrega; pacote e ZIP serao recriados/conferidos. Workflow da entrega anterior 1.4.15 confirmado aprovado no GitHub (commit 80aa6ea1).
- Diagnostico operacional adicional: operador executou como administrador o roteiro privado .codex/habilitar-log-cloudflared.ps1. Comando anterior do servico preservado em backup privado; habilitado log warn em .codex/cloudflared-erros.log, sem debug/cabecalhos. Reiniciado somente Cloudflared; prontidao publica confirmada. Mantidos protocolo http2, token-file, rotas, bancos, PM2 e sessao WhatsApp. Script com parse aprovado e rollback da configuracao caso o dominio nao confirme prontidao. Avisos iniciais de reconexao nao sao prova da causa do incidente anterior. Contadores do tunel sao agregados de todos os hostnames, nao comprovam erro especifico do dominio. Log permanece privado, fora de Git/pacotes; alteracao operacional afeta acesso externo dos paineis no servidor, nao instalacao local.
- Relatorio operacional antigo nao versionado em migrations/ultimo-relatorio.json (26/09) preservado com hash conferido em .codex/relatorios-suporte-preservados-20261020, impedindo inclusao indevida no pacote. Nenhum dado apagado ou arquivo ativo dos DATA_DIR alterado.
## Ajuste operacional WARP/Cloudflare no servidor — 20/10/2026

- Identificado WARP Free conectado em modo MASQUE no mesmo Windows do Cloudflared 2026.7.3. Logs registraram conexoes duplicadas, timeouts IPv6 e perda das conexoes do tunel durante mudanca da VPN, enquanto origem /ready permanecia 200 em 2–4ms. Reproducao confirma interferencia do caminho de rede; nao prova que todo 502 historico tenha a mesma causa. Orientacao primaria da equipe Cloudflare: https://github.com/cloudflare/cloudflared/issues/1466 .
- Operador autorizou explicitamente primeiro as exclusoes por hostname region1.v2.argotunnel.com e region2.v2.argotunnel.com. Ambas foram gravadas, mas dump efetivo mostrou rotas somente da primeira regiao; houve nova queda com WARP ativo. Apos aprovacao explicita adicional para 40 IPs, adicionados somente os 20 IPv4 e 20 IPv6 atualmente resolvidos desses dois nomes, sem faixas maiores. Listas anteriores e inclusoes exatas preservadas em .codex, privadas e fora de artefatos; demais exclusoes mantidas. Nao desativado firewall nem alteradas rotas de outros servicos intencionalmente; enderecos Cloudflare podem ser compartilhados por outros servicos, efeito informado e autorizado.
- Operador reiniciou somente Cloudflared apos desconectar WARP para diagnostico. VPN foi restabelecida para o estado conectado habitual. Apos aplicar os IPs, dump confirmou rotas de ambas as regioes, tunel com quatro conexoes e prontidao publica 200 em aproximadamente 113ms. WhatsApp do painel continuou conectado, sem novo QR ou envio real. Falhas no intervalo da reaplicacao das rotas foram observadas; acompanhamento posterior necessario para confirmar estabilidade prolongada.
- Configuracao operacional afeta acesso externo dos paineis hospedados neste Windows (Mestre, administrador e comerciais); instalacao local em outro computador inalterada. Nao incorporar VPN/rotas locais como padrao de instalador, nem excluir automaticamente futuros IPs sem revisao: enderecos DNS podem mudar. Preservados protocolo http2 e configuracao/token-file do tunel, processos PM2, DATA_DIR, bancos, configuracoes e sessoes WhatsApp. Ajuste ja aplicado no servidor, independente do deploy de codigo 1.4.16.
## Conclusao da entrega 1.4.16

- Validacao completa real concluida por npm run test:entrega com codigo 0: npm ci em copia isolada, 230 testes internos aprovados (1286,1s), zero falhas e zero ignorados, seguidos de 18 testes de navegador aprovados (1,3min). Inclui simulacao de SQLITE_BUSY no dashboard, resumo de backup, interrupcao de resposta e navegacao Manutencao/Painel/Clientes. Sintaxe dos cinco JavaScript alterados e git diff --check aprovados; scripts privados de diagnostico com parse aprovado. Nenhuma mensagem real enviada.
- Comprovante Windows DPAPI emitido automaticamente. Conferencia posterior contra git archive de arvore temporaria reconheceu o candidato final, sem alterar indice real ou criar commit. Deploy do mesmo candidato, usuario, Windows e Node dentro de 48h reutiliza a aprovacao; ausencia/divergencia repete testes conforme regra existente.
- Pacote oficial 1.4.16 gerado e assinatura Ed25519 verificada. ZIP interno e externo inspecionados: nenhuma entrada privada/banco/sessao/relatorio operacional. ZIP externo final 15.752.613 bytes; hash acompanhante atualizado. Codigo, versao, contexto e auditoria compoem a mesma entrega. Sem commit, push ou deploy de codigo executado; workflow 1.4.16 depende do novo push (anterior 1.4.15 aprovado).
- Depois das 40 exclusoes IP autorizadas: WARP conectado, rotas efetivas de ambas as regioes, quatro conexoes ativas do tunel e prontidao publica confirmada repetidamente. Sem novas falhas no log durante acompanhamento apos a reaplicacao das rotas; WhatsApp conectado. Operador confirmou navegacao do Julian Play e acesso ao Aura TV+ normais com WARP ligado. Falhas durante as trocas de rede foram registradas separadamente. Ajuste operacional ja aplicado; estabilidade de longo prazo e mudancas futuras de DNS exigem acompanhamento, sem promessa de eliminar todo 502 possivel.
- Acao restante para codigo: publicar os oito arquivos alterados e executar deploy 1.4.16; instalacao local recebe pacote oficial atualizado, preservando dados/configuracao/sessao. Ajustes de VPN pertencem somente a este servidor e nao sao distribuidos ao cliente.
## Sincronizacao historica de rendimentos Mercado Pago — 1.4.17 (21/10/2026)

- Diagnostico real somente leitura: arquivo anteriormente disponivel para 20/10 continha apenas saldos inicial/final, sem operacao de rendimento. Solicitado ao provedor um novo relatorio fechado daquele dia; tarefa e consultas privadas guardadas em .codex, sem token no arquivo nem nos logs. Nenhum valor presumido ou lancado manualmente. Recuperacao operacional sera confirmada somente apos arquivo/operacao disponiveis.
- Botao Sincronizar Mercado Pago solicita atualizacao do historico do mes consultado (mes passado fecha no ultimo segundo local; mes corrente vai ate a consulta) e importa dos arquivos disponiveis somente operacoes ausentes. Agendador inclui o mes do dia anterior para recuperar creditos tardios e a virada do mes; mantem horario de 10h e acompanhamento de pendencias. Estado de versao passa a historico-mensal-v3 somente ao concluir, sem sobrescrever configuracoes do cliente.
- Relatorios reais podem retornar date_created em vez de generation_date/last_modified; reconhecimento e ordenacao passam a considerar esse campo. Novas tarefas sao acompanhadas por GET /v1/account/release_report/task/{id}; somente o arquivo exato retornado pela tarefa confirma conclusao. Pendencias legadas sem esse controle usam periodo coberto e geracao posterior a solicitacao. Novas tarefas nao sao apagadas antes da confirmacao. Requisicoes simultaneas compartilham a importacao em andamento no processo. Downloads possuem limite de 15s. Mensagem da interface informa processamento ainda pendente mesmo quando ja importou parte dos rendimentos.
- Rendimento, identificador externo e auditoria gravados atomicamente em conexao exclusiva ao proprio DB_PATH, com rollback e nova conferencia de unicidade dentro da transacao. Repeticao/concorrencia nao adiciona saldo novamente. SOURCE_ID/OPERATION_ID/TRANSACTION_ID preservados; sem ID, usa identidade do conteudo independente do nome do arquivo. Compatibilidade com chaves antigas feita sem recriar lancamento; arquivos lidos dos mais antigos aos recentes. Removidos, valores e edicoes existentes preservados. Datas de novas importacoes usam America/Sao_Paulo; nao reescreve datas historicas existentes. Movimentos com mesmo identificador usam INSERT OR IGNORE.
- Perfis afetados: financeiro administrador, comercial provisionado e instalacao local com Mercado Pago configurado; Mestre nao recebe funcionalidade financeira nem mudanca de permissao. Preserva isolamento DATA_DIR/DB_PATH, bancos, pagamentos, bonus, configuracoes, backups, PM2 e sessao WhatsApp. Sem migracao, seed ou envio de mensagem. Novas instalacoes mantem credenciais vazias. Necessario deploy/atualizacao; sem ajuste manual de valores.
- Regressao direcionada: 12/12 testes aprovados, incluindo dia faltante, relatorios sobrepostos sem ID, date_created, removidos preservados, concorrencia, rollback, mes enviado pelo botao, mes passado e limite UTC/Sao Paulo. Validacao completa por npm run test:entrega e artefatos em andamento antes dos comandos de publicacao. API real pode demorar para concluir relatorios; nao tratar tarefa pendente como rendimento zero.
- Recuperacao operacional confirmada em 21/10: tarefa do novo relatorio fechado de 20/10 passou de data-ready a processed e recebeu arquivo. Conferencia real encontrou a operacao de rendimento, e o monitor da instalacao administradora a importou automaticamente pela deduplicacao existente. Consulta posterior confirmou um unico lancamento e seu vinculo ao identificador do provedor, sem alterar os demais dias. Nao foram digitados valores manualmente, alteradas credenciais ou enviadas mensagens. Rendimento do dia 20 resolvido antes do deploy; melhoria permanente 1.4.17 permanece em validacao.
- Revisao adicional validou que pendencia concluida de mes anterior nao substitui o periodo automatico atual. Primeira execucao completa interrompida para esse ajuste, sem comprovante de aprovacao; suites completas reiniciadas sobre as fontes finais.

- Consulta real a tarefa validou os estados data-ready/processed e o arquivo final. Regressao adicional impede que relatorio antigo com date_created aparente futura confirme tarefa nova. Execucoes preliminares completas foram interrompidas antes da conclusao para incorporar as revisoes; nenhuma foi usada como comprovante. Validacao integral reiniciada sobre o codigo final.

- Conclusao da entrega 1.4.17: npm run test:entrega aprovado com npm ci isolado, 236 testes internos (1310,6s) e 18 testes de navegador (1,2min), sem falhas. Sintaxe dos JavaScript alterados e git diff --check conferidos. Comprovante DPAPI de 48h emitido automaticamente e reconhecido contra candidato git archive, sem alterar indice real nem criar commit.
- Pacote oficial 1.4.17 gerado, manifesto Ed25519 valido e versao interna conferida; pacote sem bancos, sessoes, segredos ou arquivos privados. ZIP externo recriado com hash acompanhante (15.757.421 bytes). Nenhum envio WhatsApp real. Mesmos perfis e dados preservados descritos acima; sem migracao ou ajuste manual depois do deploy.
- Recuperacao do dia 20 ja aplicada pelo monitor existente; correcao permanente do botao aguarda publicacao/deploy. Commit, push e deploy nao executados nesta entrega. Workflow remoto 1.4.17 depende do novo push; workflow da versao publicada 1.4.16 foi confirmado aprovado. Provedor pode levar minutos para processar novo relatorio, acompanhado automaticamente sem duplicacao.

## Implementado: atualizacao de seguranca do Cloudflared — 27/10/2026

- Atualizacao operacional autorizada do servico Windows Cloudflared de 2026.7.3 para 2026.10.4, release oficial mais recente consultada, com correcao posterior ao minimo 2026.10.2 indicado no aviso eMudhra. Fonte: https://blog.cloudflare.com/emudhra-certificate-compromise/ . Versao do aplicativo Julian Play inalterada; sem deploy de codigo.
- Download oficial do repositorio cloudflare/cloudflared; SHA256 conferido com digest da release antes e depois da instalacao: 411b16d40c8d872243efeb52c550053d00af0a8a97fbb32e730fb8aba429eaa8. Executavel anterior preservado em backup privado na .codex, fora de Git e pacotes. Script privado com parse PowerShell aprovado e restauracao prevista em caso de falha.
- Reiniciado somente Cloudflared. Comando do servico conferido identico ao anterior, mantendo token-file, HTTP/2 e demais parametros. Nao alterados WARP, rotas, certificados de origem, verificacao TLS ou configuracao do tunel. Preservados PM2, DATA_DIR/DB_PATH, bancos, configuracoes, backups e sessoes WhatsApp; nenhum envio real.
- Afeta acesso externo do Mestre, administrador e comerciais hospedados neste Windows; instalacoes locais em outros computadores nao foram atualizadas. Validacao efetiva: binario instalado 2026.10.4, servico Running, prontidao publica /ready e pagina inicial do painel com HTTP 200 apos reinicio. Sem teste funcional autenticado dos quatro perfis, sem suite interna/navegador ou geracao de pacote nesta manutencao exclusiva do conector. Nao equivale a validacao de entrega de codigo.
- Limites: reinicio pode interromper conexoes persistentes; nao foi criada replica temporaria e nao se afirma ausencia de interrupcao. Outras maquinas/conectores exigem conferencia propria. Atualizacao aplicada neste servidor, sem acao manual adicional nele; acompanhar saude do tunel. Nenhum segredo registrado.

## Implementado: assinaturas do mesmo responsavel — 1.4.18 (28/10/2026)

- Revisao de duplicados permite reconhecer pares de contratos com mesmo WhatsApp como assinaturas diferentes do mesmo responsavel e desfazer o vinculo. Reconhecimento manual e auditado, sem unir/excluir cadastros ou alterar acessos, pagamentos, vencimentos e historicos. Apenas a coincidencia de telefone daquele par deixa de gerar pendencia; MAC repetido e novos cadastros continuam exigindo revisao. Mudanca posterior do telefone invalida o reconhecimento anterior.
- Migracao formal 023 cria tabela de vinculos no proprio DB_PATH, sem reescrever contratos; backup pre-migracao pelo mecanismo existente. Vinculo e auditoria gravados em transacao exclusiva e atomica. Sem seed ou configuracoes reais como padrao. Interface mostra contratos reconhecidos com acesso a cada ficha e acao de desfazer.
- Comprovantes recebidos por WhatsApp com varias assinaturas exigem escolha explicita: reenviar imagem/PDF com legenda assinatura e o identificador informado pelo robo. Identificador de outro contato e rejeitado; nenhuma cobranca e criada enquanto houver ambiguidade. Mantem conferencia humana antes de renovar, deduplicacao por mensagem e contratos separados. Escolha tambem e exigida para telefones repetidos ainda nao reconhecidos. Usa resolucao LID/telefone existente e digitacao durante a espera configurada; respeita bloqueio de respostas/licenca. Nao modifica fluxo de comandos comerciais/gestao nem envia mensagem real em testes automatizados.
- Perfis: compartilhado entre administrador, comercial provisionado e instalacao local, sempre dentro de DATA_DIR/DB_PATH; Mestre nao ganha rotas de clientes nem muda permissoes. Preserva bancos, configuracoes, backups, sessoes WhatsApp e PM2. Versao do pacote 1.4.18. Necessario deploy/atualizacao para aplicar, seguido de reconhecimento manual dos pares legitimos; nenhum vinculo real aplicado durante desenvolvimento.
- Validacao: seis regressoes direcionadas iniciais aprovadas, incluindo preservacao de contratos/auditoria, MAC, terceiro cadastro, desfazer e comprovante ambiguo/contrato alheio/LID. Adicionados teste simulado de digitacao/telefone real/bloqueio do robo e teste de navegador para reconhecer/desfazer. Sintaxe JavaScript e git diff --check aprovados. Suites completas, pacote/ZIP e teste fisico comercial/gestao ainda pendentes antes da entrega; nao publicar como validado enquanto houver pendencias.
- Limites: vinculo e por par de assinaturas, nao uma nova entidade global de pessoa; nomes Casa/Bar continuam editaveis pelo operador. Campanhas/aniversarios nao foram agrupados por responsavel nesta entrega. Fluxos legados que consultam nome/telefone podem exigir usuario especifico; vinculo nao autoriza renovacao coletiva. Identificacao na legenda requer reenvio da midia; nao guarda comprovante sem contrato.

- Validacao fisica candidata concluida em 28/10: servicos da versao candidata executados com banco ficticio isolado e sessao WhatsApp ja conectada, sem novo QR/inicializacao de navegador e sem alterar clientes reais. Tres respostas enviadas exclusivamente ao contato autorizado: menu comercial, ajuda da gestao e pedido de identificacao da assinatura. Operador confirmou recebimento das tres e estado digitando antes das respostas. Teste nao equivale a recebimento de midia real nem comprova fluxo LID real; esses casos possuem regressao simulada. Nenhum numero pessoal registrado na documentacao.

- Primeira validacao integral: 239 testes internos aprovados, mas navegador terminou com 18 aprovados e uma falha. Causa identificada na preparacao E2E: novos contratos ficticios foram inseridos antes do cadastro de bonus, deslocando seu ID historico. Corrigida somente a ordem de criacao das fixtures; expectativa de bonus preservada. Reexecucao completa do navegador: 19/19 aprovados. Novo npm run test:entrega iniciado nas fontes finais em prioridade Idle, com monitor privado que interrompe apenas sua arvore de testes apos tres respostas locais lentas/falhas consecutivas. Nao usar a execucao anterior como comprovante nem considerar pacote antecipado como liberado; artefatos serao recriados apos aprovacao final.
- Incidente de navegacao durante validacao: operador apresentou 524 em Manutencao. /ready local e publico responderam 200, mas /login local e publico excederam 8s; consulta independente somente leitura de configuracoes concluiu em 97ms. Log da aplicacao registrou interrupcao de /manutencao em aproximadamente 125s. Depois de encerrados os testes, /login respondeu em 28ms local e 150ms publico, sem reiniciar servicos, alterar tunel/WARP ou dados; operador confirmou Manutencao aberta e navegacao mais rapida. Coincidencia temporal sugere disputa por recursos, mas nao comprova causa unica. Novo teste de navegador em baixa prioridade manteve /login em 35ms local e 117ms publico. Nao declarar correcao definitiva do 524 nem atribuir falha somente ao Cloudflare.

- Revisao adicional de privacidade antes da entrega: migracao 023 passa a remover os vinculos quando um cadastro e anonimizado, tem o telefone alterado ou e excluido, evitando reter o telefone antigo na tabela de reconhecimento. Gatilhos executam junto da operacao do cadastro e independem de foreign_keys habilitado na conexao. Oito regressoes direcionadas aprovadas, incluindo preservacao dos demais contratos e limpeza de vinculos/telefone. Repeticao integral anterior interrompida intencionalmente para incluir esta protecao, sem aprovacao reutilizavel. Validacao integral reiniciada nas fontes finais; painel real respondeu 200 em 28ms na conferencia.

## Conclusao da validacao local 1.4.18

- npm run test:entrega final aprovado com codigo 0: npm ci isolado, 240 testes internos aprovados (1349,8s), 19 testes de navegador aprovados (1,3min), zero falhas e zero ignorados. Comprovante DPAPI emitido pelo validador oficial, vigente por 48h para as mesmas fontes, dependencias e Node. Execucao final em prioridade Idle: 96 medidas do login real, maximo 1321ms e nenhuma interrupcao por lentidao. Teste fisico comercial, gestao e escolha da assinatura confirmado anteriormente pelo operador.
- Pacote oficial e ZIP externo recriados depois da aprovacao integral. Manifesto Ed25519 verificado com a chave publica existente; nenhuma chave criada ou substituida. Versao interna 1.4.18 e bytes da migracao 023 conferidos. Ambos ZIPs inspecionados sem bancos, sessoes, segredos, .codex, configuracao privada ou relatorio operacional. ZIP externo: 15.762.550 bytes, SHA256 a357077b28fb4e4823a0e816d37f0b39b084414d952fe83b6f5bb3019cc40003. Artefato anterior preservado privadamente; fontes auxiliares e destinatario de teste nao integram Git/pacotes.
- Codigo e pacote implementados; publicacao, deploy e reconhecimento operacional dos pares legitimos constituem a proxima etapa. Nenhum cadastro real unido, excluido, renovado ou alterado durante os testes. Perfil Mestre nao recebe funcionalidade de clientes; administrador, comercial no servidor e instalacao local compartilham a melhoria dentro do proprio DATA_DIR/DB_PATH. Mesmas limitacoes descritas acima, sem promessa de eliminacao definitiva dos 524.

## Entrega operacional concluida — 1.4.18 (28/10/2026)

- Codigo funcional commitado e enviado a origin/main em 41f13b9420f3ab05e487bf86357dc1368dbeda1b. Workflow Validacao do Julian Play aprovado: https://github.com/Kaka2002/julian-play/actions/runs/40727401870 . Validacao remota final success, sem reexecucao de jobs nem alteracao das expectativas.
- Deploy oficial D:\julian-play\deploy.ps1 concluido com codigo 0, reutilizando o comprovante completo compativel antes de parar producao. Foram reiniciados somente os processos que estavam online: administrador e Mestre. Prontidao dos dois confirmada; administrador local /ready 200 em 31ms, publico /ready 200 em 135ms e /login 200 em 66ms; Mestre porta 9000 /ready 200 em 31ms e /login 200 em 6ms. Sessao e dados preservados pelo procedimento oficial. Primeira chamada auxiliar encerrou na consulta inicial por captura de stderr como RemoteException; roteiro privado foi corrigido para capturar stdout/stderr separados e aguardar codigo real, sem alterar deploy.ps1 ou ignorar validacoes. Nao houve troca de producao naquela primeira tentativa.
- Reconhecido operacionalmente o par legitimo de assinaturas indicado pelo operador, depois de conferir mesmo telefone valido e usuarios distintos. Comparacao antes/depois confirmou todos os campos dos dois cadastros e seus pagamentos inalterados; somente vinculo e auditoria foram gravados. Alerta do par desapareceu. Nenhum cliente foi unido, excluido ou renovado, e nenhuma mensagem foi enviada aos clientes envolvidos. Nomes, numeros e dados pessoais nao registrados aqui.
- Deploy recriou pacote local assinado. Pacote e ZIP externo foram novamente sincronizados e conferidos: manifesto Ed25519 valido, sem arquivos privados/bancos/sessoes. ZIP final de entrega: 15.762.546 bytes, SHA256 c0761b8af5843ee4f4e3759689726e029d505e134b254c31cfc9a2d95c7b9dd4. Esse e o hash vigente, substituindo os hashes de preparacoes anteriores registrados acima. Artefatos continuam fora do Git. Versao anterior do ZIP preservada privadamente.
- Perfis e limites mantidos: melhoria compartilhada por administrador, comercial no servidor e cliente local; Mestre apenas atualizado/validado, sem rotas de clientes. Dados de cada instalacao permanecem isolados. Para outras instalacoes, atualizar pelo pacote oficial e reconhecer manualmente pares legitimos; nao copiar dados do administrador. Campanhas/aniversarios nao foram agrupados por responsavel; fluxos legados de busca podem exigir usuario especifico. Comprovante ambiguo requer reenvio com legenda da assinatura; conferencia humana continua obrigatoria. Incidente 524 nao e declarado definitivamente eliminado: navegacao recuperada sem reinicio durante diagnostico, e validacao final monitorada manteve painel disponivel.
- Este fechamento altera apenas documentacao, sem fontes funcionais, dependencias ou versao. O codigo funcional correspondente permanece aquele aprovado na CI e aplicado pelo deploy. Nao e necessario repetir suites funcionais por este registro operacional.

## Implementado: comprovantes opcionais no historico de pagamentos — 1.4.19 (28/10/2026)

- Historico de cada assinatura oferece Comprovantes; tela de edicao do pagamento permite anexar, visualizar e remover arquivos separadamente do formulario financeiro. Criacao manual/renovacao oferece opcao de abrir a anexacao depois de registrar o pagamento; envio de confirmacao permanece condicionado a opcao existente. Anexar ou remover nao confirma pagamento, renova assinatura, envia WhatsApp ou altera valor/vencimento. Campos financeiros ainda nao salvos permanecem na tela durante upload/remocao.
- JPG, PNG e PDF verificados por conteudo, ate 5 MB por arquivo e cinco anexos por pagamento. Conteudo original guardado em BLOB no proprio DB_PATH com tamanho, tipo, SHA256 e data. Sem arquivos soltos/publicos, sem nomes originais em logs ou auditoria. Arquivo repetido no mesmo pagamento e idempotente; nao sobrescreve anexos anteriores. Exibicao exige sessao, clienteId e pagamentoId corretos, sem cache e com cabecalhos restritivos. Upload e remocao exigem CSRF; remocao pede confirmacao do operador e preserva o pagamento.
- Migracao formal 024 cria tabela/indice/gatilhos, com backup pre-migracao existente. Anexo e auditoria gravados atomicamente em conexao exclusiva; sem alterar contratos/pagamentos anteriores. Backups completos do banco incluem os bytes dos anexos. Anonimizacao e exclusao de cliente ou exclusao fisica do pagamento removem os anexos associados; pagamento excluido logicamente nao permite leitura ou novo anexo. Backups antigos seguem a politica existente, sem promessa de apagar dados de copias historicas. Exportacao JSON de titular nao incorpora bytes de anexos; podem ser consultados pelo pagamento. Comprovantes do robo existentes permanecem no fluxo de pagamentos pendentes, sem conversao/migracao de seus arquivos nesta entrega.
- Compartilhado por administrador, comercial provisionado e cliente local, isolado no respectivo DATA_DIR/DB_PATH. Mestre nao recebe rotas financeiras/clientes. Preserva configuracoes, pagamentos, vencimentos, acessos, assinaturas vinculadas, backups, sessoes WhatsApp e processos PM2. Sem seed nem credenciais/dados reais como padrao. Necessario deploy/atualizacao, sem ajuste manual de dados; comprovante e opcional e inserido pelo operador no pagamento correto.
- Validacao direcionada: quatro testes aprovados cobrindo integridade, permissao por assinatura, sessao/CSRF, limites, duplicidade, preservacao financeira/mensagens, backup e anonimizacao. Cenario de navegador aprovado: pagamento com opcao de anexo, upload, imagem aberta no Chrome, preservacao de edicao nao salva, recarregamento e remocao. Preparacao do cenario corrigida para preencher forma/valor/data obrigatorios e respeitar protecao contra autofill, sem reduzir expectativas. Acrescentadas verificacoes positivas de JPG/PDF; suites integrais e pacote/ZIP pendentes antes da entrega. Nenhum comprovante ou pagamento real alterado durante desenvolvimento.

- Validacao integral anterior interrompida automaticamente pelo monitor apos tres respostas locais lentas/falhas consecutivas; nao gerou aprovacao e nao houve deploy nem reinicio de servicos. Conferencia posterior retornou /login 200 em 32ms no administrador e 164ms no Mestre. Nova validacao completa iniciada em prioridade Idle, mantendo protecao e expectativas; nao se atribui causalidade unica a coincidencia com os testes.

- Validacao integral final aprovada por npm run test:entrega: npm ci em copia isolada, 244 testes internos (1467,0s) e 20 cenarios de navegador (1,5min), sem falhas. Comprovante DPAPI emitido automaticamente para fontes finais, Node e dependencias, vigente por 48h. Monitor realizou 105 consultas locais, maior tempo 599ms, sem interrupcao ou reinicio. Sintaxe dos JavaScript alterados e git diff --check aprovados. Nenhum pagamento/comprovante real modificado; sem envio WhatsApp nesta entrega, que nao altera seu fluxo.

- Pacote e ZIP externo 1.4.19 gerados pelo roteiro oficial; manifesto Ed25519 valido, versao e novos arquivos conferidos, sem bancos/sessoes/arquivos privados. Esta preparacao esta aprovada para publicacao; deploy e CI remota serao registrados apos conclusao. Artefatos fora do Git, versao anterior do ZIP preservada privadamente.

## Fechamento operacional 1.4.19

- Codigo funcional publicado em origin/main: 029748ec100c6fd0f70c0a028da90698c18e580e. Workflow Validacao do Julian Play aprovado, incluindo testes internos, navegador e pacote limpo: https://github.com/Kaka2002/julian-play/actions/runs/40745342221 . Sem reexecucao de jobs, reducao de expectativas ou bypass de validacao.
- Deploy oficial concluido com codigo 0, reutilizando somente o comprovante integral compativel com o candidato. Backups conferidos antes da troca; reiniciados somente administrador e Mestre, que estavam online. Prontidao confirmada nos dois; migracao 024 conferida somente leitura no banco administrador. Sem alterar comprovantes/pagamentos reais durante validacao. Dados/configuracoes/sessoes preservados pelo procedimento oficial.
- Pos-deploy: administrador /ready 200 em 31ms e /login 200 em 18ms; Mestre /ready 200 em 5ms e /login 200 em 6ms; painel publico /ready 200 em 143ms e /login 200 em 84ms. Status administrativo autorizado confirmou WhatsApp conectado. Estas medicoes pontuais nao representam garantia de desempenho permanente.
- Pacote interno recriado pelo deploy; pacote e ZIP externo sincronizados novamente pelo gerador oficial, manifesto Ed25519 valido e fontes novas byte a byte conferidas. Sem arquivos privados, bancos ou sessoes. ZIP final: 15.771.695 bytes; SHA256 9a6b66d52d08152530984de93229884b5d61b58a61946a05fc5bd399b451b87d. Hash acompanhante confere; artefatos fora do Git. Versao anterior preservada privadamente.
- Uso: cliente > historico de pagamentos > Comprovantes; opcional, JPG/PNG/PDF de ate 5 MB, cinco anexos por pagamento. Renovacao pode abrir a anexacao apos registro mediante opcao. Nao requer novo cadastro ou configuracao. Em outras instalacoes comerciais/locais, aplicar o atualizador oficial preservando seus DATA_DIR/DB_PATH; Mestre nao recebe rotas financeiras. Sem acao manual de dados neste servidor. Limites de exportacao JSON e arquivos legados do robo permanecem os descritos acima.
- Este fechamento altera somente documentacao operacional; codigo funcional, dependencias e versao continuam os aprovados nas suites e CI. Nao exige nova execucao funcional para este registro.
## Implementado: comprovantes no historico e layout de leads — 1.4.20 (28/10/2026)

- Historico exibe quantidade de comprovantes em cada pagamento, com singular/plural e indicacao Sem comprovante quando vazio. Acao Gerenciar comprovantes abre a secao do pagamento correto; sem anexo oferece Anexar comprovante. Contagem usa consulta indexada por cliente/pagamento, sem carregar bytes nem consultar outros DATA_DIR.
- Remover comprovante continua disponivel nessa secao, com confirmacao individual e protecao de sessao/CSRF ja existentes. Cancelar preserva arquivo; confirmar remove somente anexo e registra auditoria, sem excluir pagamento, alterar valor/vencimento ou enviar WhatsApp. Indicador do historico reflete anexacao/remocao ao abrir/recarregar a ficha.
- Compartilhado por administrador, comercial provisionado e cliente local. Mestre sem novas rotas ou permissoes. Sem migracao ou configuracao nova. Preserva dados, anexos existentes, contratos, pagamentos, acessos, backups, configuracoes e sessoes. Nenhuma operacao em cliente real durante testes; sem acao manual de dados apos deploy. Limites e armazenamento privado permanecem os da 1.4.19.
- Validacao em andamento: regressao da contagem por pagamento/cliente e cenario de navegador com indicador, acesso a gerenciamento, cancelar/remover e retorno a Sem comprovante. Suites integrais, pacote, publicacao e deploy pendentes; nao considerar esta versao implantada antes do fechamento operacional.
- Escopo 1.4.20 ampliado a pedido do operador: layout do CRM corrige observacoes longas que herdavam white-space nowrap e invadiam as acoes. Texto agora quebra por palavra ou sequencia longa; botoes em grade com celulas de 36px e espacamento, formularios sem margem, tabela com largura definida. Vinculacao permanece abaixo dos botoes. CSS restrito a tabela CRM; sem alterar logica, envios, cadastros ou permissoes. Mesmo alcance dos perfis e preservacao de dados acima. Cenario de navegador acrescentado para 1920px, 1280px e 390px com historico longo ficticio e verificacao geometrica de sobreposicao. Execucao integral em andamento foi interrompida somente na arvore isolada para incorporar esta mudanca, sem aprovacao parcial nem reinicio de producao; suites completas serao reiniciadas nas fontes finais.
- Validacao final 1.4.20: quatro regressoes direcionadas aprovadas; dois cenarios direcionados de navegador aprovados e imagens desktop/celular conferidas. npm run test:entrega aprovado nas fontes finais: npm ci isolado, 244 testes internos (1468,1s) e 21 testes de navegador (1,5min), zero falhas. Sintaxe JavaScript e git diff --check aprovados. Comprovante DPAPI emitido pelo validador oficial; monitor fez 105 consultas ao login real, maior tempo 1156ms, sem interrupcao por lentidao nem reinicio. Testes usam dados ficticios; nenhum lead, pagamento, anexo ou envio real alterado. Pacote e publicacao em preparacao.
- Pacote oficial e ZIP externo 1.4.20 gerados e conferidos antes da publicacao: manifesto Ed25519 valido, versao correta e ausencia de arquivos privados/bancos/sessoes. Artefatos fora do Git; ZIP anterior preservado privadamente. Deploy e CI remota serao registrados no fechamento.

## Fechamento operacional 1.4.20

- Codigo funcional publicado em origin/main: 342522138a778bc70289220539bab4d1f279d94f. Workflow Validacao do Julian Play aprovado, incluindo suites e pacote limpo: https://github.com/Kaka2002/julian-play/actions/runs/40753804121 . Sem bypass ou reexecucao de jobs.
- Deploy oficial concluido com codigo 0, depois da elevacao UAC do Windows. Comprovante integral reconhecido para o candidato antes de parar producao; backups conferidos, somente administrador e Mestre online reiniciados, prontidao confirmada. Sem migracao nova ou ajustes manuais de dados. Nao foram alterados leads, pagamentos ou comprovantes reais durante validacao.
- Pos-deploy: administrador /ready 200 em 31ms e /login 200 em 7ms; Mestre /ready 200 em 3ms e /login 200 em 2ms; publico /ready 200 em 138ms e /login 200 em 55ms. Status autorizado confirmou WhatsApp conectado. Medicoes pontuais, sem garantia de desempenho permanente.
- Pacote interno recriado pelo deploy; gerador oficial sincronizou pacote e ZIP externo. Manifesto Ed25519 valido; fontes funcionais conferidas byte a byte e ausencia de bancos, sessoes e arquivos privados verificada. ZIP final: 15.772.753 bytes; SHA256 d037cf289919ccf82c332a7862b5e7cc43d8d8a28d62cd02251d83cdb7e70cb0. Hash acompanhante confere, artefatos fora do Git e ZIP anterior preservado privadamente.
- Historico mostra quantidade de comprovantes, Gerenciar comprovantes ou Anexar comprovante; remover individualmente exige confirmacao e preserva pagamento/vencimento. Indicador atualiza ao abrir/recarregar a ficha. CRM quebra observacoes longas dentro da coluna e distribui botoes em grade, com vinculacao abaixo. Desktop, tela menor e celular validados. Mesmo alcance administrador/comercial/local; Mestre somente atualizado e validado. Dados, configuracoes, acessos, contratos, backups e sessoes preservados; outras instalacoes recebem atualizador oficial. Nenhuma acao manual necessaria neste servidor.
- Fechamento altera somente documentacao operacional, sem mudar fontes funcionais/dependencias/versao ja aprovadas; nao requer repeticao funcional por este registro.
## Parcial: conector Aura/Sigma de revenda — 1.4.21 (28/10/2026)

- Primeira etapa implementada somente para consulta: tipo Aura/Sigma no cadastro de paineis, teste GET /me, saldo, catalogos paginados de servidores/pacotes e assinatura por usuario exato. Interface apresenta campos legiveis, sem senha, playlist ou token do assinante. Resultado privado sem cache; POST de consulta protegido pela sessao/CSRF existentes. Token editavel somente no cadastro com senha atual, campo vazio preserva segredo, nunca devolvido ao formulario. Base HTTPS restrita ao dominio documentado auratvpainel.com/api/reseller-api/v1, sem redirecionamentos ou credenciais na URL.
- Contrato analisado: Sigma Reseller API OpenAPI 3.1, versao 1.0.0, fornecido pelo operador em llms.txt. Sem copiar credenciais, clientes reais ou capturas para repositorio. GETs sem repeticao automatica; ritmo local por token e espera compartilhada entre consultas do processo, tratamento 429/Retry-After, timeout, JSON/tamanho limitados e mensagens sem corpo remoto. Cota do fornecedor e compartilhada por usuario/tenant entre tokens e outras aplicacoes: limite local nao garante reserva da cota remota. Reinicio perde a espera em memoria; 429 remoto continua sendo respeitado.
- Renovacao automatica Sigma recusada na gravacao do painel, no enfileiramento generico e no transporte de itens antigos da fila. Nao cria/renova acessos, nao importa/vincula contratos ainda, nao altera pagamentos/vencimentos, nao consome creditos nem envia WhatsApp. Escrita, vinculo por ID, reconciliacao de timeout, pacote/telas/fuso e webhooks HMAC permanecem pendentes de implementacao/homologacao; nunca declarar integracao completa nesta etapa.
- Compartilhado por administrador, comercial provisionado e cliente local, dentro do DATA_DIR/DB_PATH proprio; Mestre nao recebe rotas. Sem migracao/seed/configuracao inicial real. Bancos, contratos, pagamentos, configuracoes, anexos, backups, credenciais e sessoes existentes preservados. Sem trocar tipos de paineis existentes automaticamente. Instalacao precisa de chave do cofre para salvar token Sigma; somente este tipo exige base restrita e consulta. Nao modifica os contratos REST genericos existentes.
- Validacao direcionada: sete testes aprovados de contrato, encoding, paginacao, dados filtrados, URL, erros, quotas, criptografia, preservacao do token e bloqueio de envio da fila nos perfis administrador/comercial/local. Mestre conferido sem montagem das rotas. Cenario de navegador em andamento. Primeira tentativa E2E excedeu prazo de inicializacao; segunda identificou seletor incorreto no teste (tabela em vez de cartao). Corrigido somente o seletor, sem reduzir expectativas. Sintaxe/suites integrais e artefatos ainda pendentes antes da entrega.
- API real ainda nao contratada pelo operador. Assinatura de teste foi identificada privadamente, sem gravar telefone/usuario/ID na documentacao. Nenhuma consulta autenticada ao Aura ou mudanca em cliente real realizada. Apos assinatura API ativa, operador deve salvar token no formulario do painel com me.read, customers.read, servers.read e packages.read. Homologacao real de leitura fica pendente ate isso ocorrer; token nao deve ser enviado no chat.
- Regressoes direcionadas finais: oito testes aprovados, incluindo sessao e CSRF reais da rota de consulta. Cenarios de navegador finais: 3/3 aprovados (36,5s), perfil/catalogo/assinatura sem token/senha exibidos. Seletor acessivel corrigido para combobox; os tres fluxos foram separados mantendo prazo e verificacoes. Encerramento do processo isolado de teste corrigido para fechar servidor/banco e permitir saida natural, evitando falha nativa de handles do Node no Windows apos as assercoes. Sem alterar o runtime de producao. Suites completas iniciadas nas fontes finais antes de publicacao.

## Implementado: validade e isolamento de campanhas de indicacao — 1.4.21 (28/10/2026)

- Escopo ampliado pelo operador durante a validacao do Sigma. A validacao integral anterior foi interrompida apenas na arvore isolada, sem comprovante de aprovacao ou deploy. Operador definiu que configurara a data/hora no painel e que a apuracao deve terminar no prazo, preservando bonus ja conquistados.
- Migracao 025 adiciona edicoes de campanha com regra/titulo congelados, validade e encerramento; associa indicacoes e creditos antigos a edicao legada, sem alterar valores, saldos, contratos, vencimentos ou historicos de envio. Registros antigos de disparo sem prova da edicao permanecem rotulados como legados, sem atribuir retrospectivamente uma regra presumida. Novos disparos registram nome correto, meses e edicao. Bonus detalhado exibe edicao por vinculo ao credito original.
- Validade configurada no modelo de indicacao (Brasilia). Ativacao exige prazo futuro; desativar/trocar campanha encerra apuracao anterior. Reativar apos encerramento cria nova edicao. A primeira configuracao de validade da campanha legada ainda ativa preserva seus vinculos na mesma edicao. Antes dessa configuracao, nenhuma campanha e considerada vigente para novos bonus/envios. Novas instalacoes criam modelos de indicacao inativos, sem prazo presumido ou dados reais. Valores/configuracoes/modelos existentes nao sao substituidos por seed.
- Prazo verificado no servidor ao registrar indicacao, apurar credito, montar mensagem, reservar celular e continuar lotes/pausas. Agendador de indicacoes existente confere a cada minuto; consultas tambem efetivam encerramento. Indicacoes nao concluídas expiram, nao migram para nova edicao e indicados antigos nao sao reutilizados. Bonus ja creditados permanecem disponiveis com origem historica; nao viram credito da campanha nova. Pagamentos anteriores ao novo registro sao excluidos da apuracao, conservando exclusao da primeira assinatura, testes, bonus, sem valor e removidos.
- Reserva persistente e atomica por edicao/celular normalizado evita envio duplicado entre cadastros, execucoes, concorrencia, retomadas e reinicios. Retentativa automatica de reserva incerta nao e permitida; falha apos reserva requer revisao manual para evitar duplicidade. Transporte WhatsApp e digitacao configurada preservados. Nenhum disparo real feito na implementacao. Texto inclui prazo da campanha. Reservas privadas no DB_PATH acompanham backup e sao limpas na anonimizacao/exclusao do cliente.
- Perfis: administrador, comercial provisionado e local compartilham a funcionalidade no proprio DATA_DIR/DB_PATH; Mestre nao ganha rotas. Mesmos dados, configuracoes, bancos, sessoes e anexos preservados. Acao manual apos atualizar: definir validade da campanha em Modelos e salvar ativa; sem isso, novos bonus/envios de indicacao ficam bloqueados, sem apagar saldo existente. Apenas as duas regras de indicacao conhecidas (1 mes e 3 meses) podem ser ativadas nesta etapa; nova edicao usa um desses modelos. Nao alterar politica de saldos manuais/aniversarios nem apagar historico.
- Regressoes preliminares de prazo, ausencia de campanha, isolamento de edicoes/pagamentos, saldo conquistado, identificacao e duplicidade/incerteza aprovadas. Rodada concorrente de regressao coincidiu com dois timeouts locais e recuperacao subsequente; encerrada somente a arvore de testes e repetida sequencialmente em Idle com monitor, sem reiniciar producao e sem atribuir causalidade unica. Casos existentes de indicacao foram ajustados para definir prazo explicito, mantendo assercoes financeiras. Suites integrais e pacote ainda pendentes nas fontes finais.
- Validacao fisica: primeira rodada comercial/gestao recebida, mas operador nao viu digitando. Repeticao autorizada com espera de 8s apenas no banco ficticio registrou typing/stop aceitos por cerca de 8s nas duas respostas; operador confirmou visualmente digitando nas duas. Sem mudanca no tempo configurado em producao, sem alterar clientes reais. Cinco cenarios direcionados de navegador (campanha e Sigma) aprovados em 42,5s. Regressao adicional valida prazo imediatamente antes do envio apos digitacao e ausencia de midia persistente para replay expirado. Nova rodada monitorada de regressao interrompida por tres falhas/lentidoes consecutivas, sem aprovacao; painel retornou 200 em 35/4/9ms apos encerramento dos testes e sem reinicio. Execucao integral sera feita sozinha em Idle; nao usar logs parciais como aprovacao.

- Suite integral candidata encontrou fixture de bonus que dependia de campanha ativa padrao sem validade. Execucao interrompida sem aprovacao; teste agora configura prazo explicitamente, sem alterar expectativas de saldo/origem. Regressao especifica aprovada. Validacao integral reiniciada sobre fontes finais. O teste fisico com 8s foi confirmado visualmente nas duas respostas; configuracao real de tempo permanece inalterada.

- Rodada integral com 258 testes internos aprovados (1703s) e 25/26 no navegador identificou cenario legado que assumia campanha ativa apos outro teste desativa-la. Preparacao agora ativa a campanha com validade explicita, mantendo assercoes de regra e edicao de bonus; direcionado aprovado (30,9s). Primeira reexecucao direcionada teve timeout de preparo E2E, sem falha de producao. Nenhuma aprovacao reutilizavel emitida. Validacao integral reiniciada sobre fontes finais, mantendo monitor e baixa prioridade.

## Validacao integral final 1.4.21

- npm run test:entrega aprovado nas fontes finais: 258 testes internos (1641,6s) e 26 cenarios de navegador (2,4min), zero falhas. Copia isolada, dependencias instaladas e comprovante DPAPI de 48h emitido pelo validador oficial. Monitor fez 120 consultas ao painel real, maior tempo 570ms, sem interrupcao por lentidao nem reinicio. Sintaxe dos JavaScript alterados e git diff --check conferidos. Validacao fisica comercial e gestao confirmada pelo operador com digitando nas duas respostas; espera de producao preservada.
- Campanhas implementadas: validade/edicao explicitas, encerramento da apuracao no prazo, preservacao de bonus conquistado, isolamento de pagamentos anteriores e reserva persistente de um celular por edicao. Midia de campanha nao fica em fila persistente para replay apos reinicio; envio incerto nao e repetido automaticamente. Historico legado sem origem comprovada continua identificado como legado. Perfis administrador/comercial/local compartilham comportamento em bancos isolados; Mestre sem rotas novas. Acao manual depois da atualizacao: definir validade em Modelos para habilitar campanha vigente.
- Aura/Sigma permanece parcial: conector de consulta implementado e validado com transporte simulado; API real ainda nao contratada. Ativacao paga e token com escopos minimos pelo operador sao necessarios para homologar leitura real. Criacao, renovacao, importacao e vinculo automatico nao estao habilitados. Nenhuma assinatura real, pagamento ou credito do fornecedor alterado nos testes.
- Dados, saldos conquistados, contratos, anexos, configuracoes, backups e sessoes preservados. Pacote, publicacao, CI remota e deploy aguardam fechamento operacional abaixo.

## Fechamento operacional 1.4.21

- Codigo funcional publicado em origin/main: 39f90cba95f7c77aeab6448122fafb939bbb69f8. Validacao local integral: 258 testes internos e 26 de navegador aprovados. Workflow Validacao do Julian Play aprovado, incluindo testes internos, navegador e pacote limpo: https://github.com/Kaka2002/julian-play/actions/runs/40784757295 . Sem bypass ou reexecucao de jobs.
- Deploy oficial concluido com codigo 0, reutilizando comprovante integral compativel com candidato, dependencias e Node antes de parar producao. Backups conferidos; apenas administrador e Mestre online reiniciados, prontidao confirmada. Migracao 025 conferida somente leitura no banco administrador. Comparacao com backup anterior confirmou totais de clientes, pagamentos e tabelas financeiras de bonus preservados. Nenhum disparo de campanha nem operacao Aura real realizado.
- Pos-deploy: administrador /ready 200 em 34ms e /login 200 em 8ms; Mestre /ready 200 em 3ms e /login 200 em 10ms; publico /ready 200 em 175ms e /login 200 em 70ms. Status autorizado confirmou WhatsApp conectado. Medicoes pontuais, sem garantia de desempenho permanente.
- Pacote recriado pelo deploy e ZIP externo sincronizado pelo gerador oficial. Manifesto Ed25519 valido; fontes funcionais selecionadas e conteudo externo conferidos byte a byte, sem bancos/sessoes/arquivos privados. ZIP final: 15.793.256 bytes; SHA256 b6efe453e175943805e2407c9c43e436ddaf02d097f4a028082ccfd920496a7b. Hash acompanhante confere; artefatos fora do Git, ZIP anterior preservado privadamente.
- Uso/acao manual: em Modelos, editar a campanha de indicacao, definir validade no horario de Brasilia e salvar ativa. Sem prazo, novos bonus/envios ficam bloqueados; saldos conquistados permanecem. Novo envio identifica edicao/regra e reserva um celular por edicao. API Aura/Sigma somente consulta; assinatura paga e token com escopos minimos ainda necessarios para homologar leitura real. Criacao/renovacao e vinculacao automatica continuam pendentes. Nao enviar token pelo chat.
- Administrador, comercial provisionado e cliente local recebem comportamento compartilhado, com bancos e sessoes isolados; Mestre somente atualizado e validado, sem novas rotas de clientes. Outras instalacoes devem receber atualizador oficial, preservando seus dados. Configuracoes, acessos, contratos, comprovantes, backups e sessoes preservados. Fechamento altera somente documentacao, sem fontes funcionais/dependencias/versao, portanto nao exige nova suite funcional por este registro.

## Aniversariantes no dashboard na versão 1.4.22

- Implementado localmente: lembrete dos aniversariantes de hoje em horário de Brasília. O botão sem bônus abre o WhatsApp com a saudação preenchida e exige confirmação do operador. O agendamento anterior de parabéns foi retirado. A revisão do bônus permanece manual; o mês de aniversário é registrado e consumido em transação antes da confirmação por WhatsApp.
- Administrador, comerciais no servidor e instalações locais usam o mesmo fluxo; Mestre sem acesso ao dashboard de clientes. Bancos, configurações personalizadas, vencimentos existentes, backups e sessões são preservados. Sem migração de esquema. Após atualizar, usar o card e revisar o vencimento antes de aplicar o bônus. A abertura do WhatsApp não registra entrega.
- Validação integral interna e de navegador aprovada pelo validador oficial (código 0, comprovante emitido em 04/11/2026 às 09:46). Pacote oficial gerado com manifesto assinado e ZIP externo com SHA-256 conferido. Publicação e deploy pendentes.

## Parabéns pelo robô na versão 1.4.23

- Implementado no administrador, comercial e local: o botão do dashboard dispara apenas a saudação do cliente escolhido pelo WhatsApp conectado ao robô, com digitação e reserva anual no histórico. Bônus continua manual e separado. Mestre mantém seu escopo.
- Preserva bancos, vencimentos, saldos, configurações, backups e sessões. Sem migração. Após atualizar, conectar o WhatsApp do robô se estiver desconectado. Validação integral aprovada (258 testes internos e 26 de navegador), com comprovante oficial de 48 horas. Pacote 1.4.23 gerado e SHA-256 do ZIP externo conferido. Confirmação em aparelho real e publicação pendentes.

## Retorno do envio de aniversário na versão 1.4.24

- Implementado localmente: após 502 reportado ao clicar no envio, o dashboard espera até três segundos pelo resultado. Se o robô ainda estiver processando, volta ao painel e orienta conferir histórico e conversa. A fila, digitação e reserva anual continuam protegendo o envio. O 502 isolado não identifica a causa nem comprova entrega; os dois painéis responderam HTTP 200 na consulta posterior.
- Afeta administrador, comerciais e instalações locais; Mestre mantém seu escopo. Preserva bancos, sessões, backups, vencimentos e bônus. Sem migração. Validar em aparelho autorizado e conferir o histórico antes de repetir um envio incerto. Validação oficial aprovada nas fontes finais: 258 testes internos e 26 de navegador, com comprovante de 48 horas. Pacote 1.4.24 gerado e ZIP externo conferido por SHA-256. Teste em aparelho real e publicação pendentes.

- Bloqueio de reenvio na 1.4.24: card consulta a reserva anual já registrada nas notas da instalação e retira o botão após confirmação ou reserva incerta. O POST continua protegido pela mesma reserva persistente, incluindo notas do envio automático legado. Revisão do bônus permanece disponível separadamente. Sem mudança de esquema ou reprocessamento de dados.

## Acesso ao cadastro pelo vencimento próximo — versão 1.4.27

- A lista de vencimentos próximos do Painel de Controle oferece “Ver cadastro” à direita de cada cliente, junto ao aviso do WhatsApp. O link abre a tela de edição existente pelo ID do cliente.
- Impacto nos perfis: instalação administradora, clientes comerciais no servidor e instalação local recebem o atalho. Painel Mestre sem impacto.
- Bancos, cadastros, configurações, backups e sessões WhatsApp preservados. Sem migração ou ação manual após deploy.
- Validação: sintaxe, diff e renderização para dois IDs aprovados. Em cópia isolada, 263 testes internos e 26 de navegador aprovados. Pacote e ZIP de teste gerados e hash externo conferido. O pacote de teste ficou sem assinatura.

## Correção da extração do candidato no PowerShell 5.1 — versão 1.4.28

- A dupla falha da CI #327 ocorreu na extração do ZIP de git archive. A preparação usa a sobrecarga de dois argumentos do .NET Framework e mantém o destino temporário exclusivo, as validações e o rollback.
- Impacto no deploy Windows do Mestre, administrador e instalações comerciais no servidor. A instalação local recebe a versão atualizada. Bancos, cadastros, configurações, comprovantes, backups, sessões do WhatsApp e integração Lume são preservados. Sem migração ou ação manual após deploy.
- Validação local com Node 20.20.2: 263 testes internos, incluindo a extração real do candidato, 26 de navegador e instalação limpa aprovados. Parse do script e diff conferidos. Pacote e ZIP de teste gerados e hash externo verificado. O pacote de teste ficou sem assinatura.

## Validação remota sob demanda — versão 1.4.28

- A suíte do GitHub passa a rodar sob demanda pela ação Run workflow. Push e pull request deixam de consumir minutos automaticamente. A aprovação local e a validação candidata do deploy continuam obrigatórias.
- Mudança operacional aplicável à entrega dos quatro perfis. Bancos, configurações, backups e sessões são preservados. Sem migração. A confirmação remota fica disponível mediante acionamento manual.
- Validação: Node 20, 263 testes internos, 26 de navegador e instalação limpa aprovados. ZIP de teste conferido por SHA-256. A última execução automática da correção de extração passou no GitHub (45611343272).

## Escolha do plano na cobrança PIX — versão 1.4.29

- No cadastro, a seção PIX do plano permite cobrar o plano atual ou selecionar um plano ativo com preço positivo e duração válida. O servidor consulta o catálogo da instalação pelo ID. O robô envia o QR Code e o modo manual prepara o PIX copia e cola. A proposta usa o PIX estático da instalação e exige chave configurada.
- O envio preserva o contrato atual, os cadastros, bancos, configurações, backups e sessões. O operador confere o pagamento e troca o plano manualmente. O envio do PIX do plano atual conserva a renovação existente, inclusive no Mercado Pago.
- Impacto: administrador, cliente comercial no servidor e instalação local. Painel Mestre sem alteração. Sem migração ou ação manual após deploy.
- Validação: sintaxe JavaScript e diff aprovados. Em cópia isolada com Node 20, passaram 264 testes internos, 26 de navegador e instalação limpa. ZIP de teste gerado e conferido por SHA-256. Nenhum PIX real gerado ou enviado.


## Atualização da biblioteca WhatsApp Web — versão 1.4.30

- Atualiza whatsapp-web.js de 1.34.7 para 1.34.8 após falhas na inicialização com leitura de Socket em módulo nulo. A recuperação da sessão real ainda precisa ser confirmada.
- Afeta a instalação administradora, comerciais no servidor e instalações locais com robô. Painel Mestre sem alteração funcional. Preserva bancos, configurações, backups e sessões. Sem migração.
- Validação isolada com Node 20: suíte interna, 26 testes de navegador e instalação limpa aprovados, com ZIP de teste conferido. Após o deploy, validar conexão, um comando comercial e um de gestão em aparelho real. Nenhuma sessão de produção utilizada nos testes.


## Recuperação da inicialização do WhatsApp em produção — 1.4.30, 27/11/2026

- Na instalação administradora, o HTML entregue pelo WhatsApp Web carregou por HTTPS, mas o módulo de conexão ficou indisponível e o cliente expirou. Perfil novo reproduziu o erro. O cache local 2.3000.1047819263 chegou ao QR em perfil isolado com a configuração do robô.
- Aplicada configuração temporária pelo PM2 somente no administrador. A sessão anterior ficou preservada em seu diretório original. Após parada coordenada, identificado pela porta e trava da instância, o processo residual foi encerrado e o robô subiu com perfil separado, no DATA_DIR. QR disponível para vinculação pelo operador. Remover a fixação somente após homologar novamente a página atual.
- Impacto operacional restrito ao administrador. Mestre, comercial e local sem alterações. Cadastros, configurações, bancos, backups e sessões dos demais perfis preservados. Sem alteração de scripts, migração ou novo deploy. Validação inicial sem envio real; autenticação e comandos comercial e de gestão em aparelho real ficam para depois da vinculação.
- Vinculação concluída pelo operador. Endpoint de saúde confirmou WhatsApp conectado na 1.4.30 e PM2 salvou o perfil novo e o cache temporário. A sessão antiga permanece preservada. Teste em aparelho real confirmou resposta do menu comercial e do comando de gestão às 08:11 (horário de Brasília). O operador confirmou que o indicador “digitando…” apareceu antes da resposta.


## Persistência do perfil recuperado do WhatsApp — versão 1.4.31

- Em 28/11/2026 a tarefa de início recriou o PM2 sem os parâmetros temporários do perfil recuperado e o robô voltou a pedir QR. O WhatsApp pode ler perfil e versão de recuperação em arquivo privado no DATA_DIR, preservando a configuração após recriação do processo. O ambiente explícito mantém precedência.
- Correção compartilhada para administrador, comercial e local quando configurados; Painel Mestre sem efeito funcional. Sem migração, com bancos, cadastros, backups e sessões preservados. A instalação afetada exige configurar o arquivo privado com o perfil já vinculado, antes do deploy. O cache deve continuar disponível e só deve ser removido após homologação da versão atual do WhatsApp Web.
- Validação: 264 testes internos e 26 de navegador com Node 20, instalação limpa e ZIP de teste conferido. Verificação isolada confirmou precedência do ambiente e rejeição de caminho externo. Reconexão em produção pendente.
- Deploy do commit 576c0caa concluído em 28/11/2026. Os dois painéis subiram na 1.4.31, 264 testes candidatos passaram, backups verificados e pacote assinado com ZIP externo atualizado. O robô carregou o cache configurado, mas o WhatsApp permaneceu em UNPAIRED, com QR disponível para vinculação. Nenhuma sessão foi apagada nesta verificação.
- Em 28/11/2026, às 12h12 de Brasília, houve LOGOUT durante a tentativa de vinculação. O teste isolado com a versão atual do WhatsApp Web voltou a chegar ao QR. Reiniciado somente o administrador com a versão atual por override temporário de ambiente, usando o mesmo perfil. O QR voltou a ficar disponível às 12h16. Vinculação e persistência após reinício ainda pendentes. Sem alterações de código, migração ou mudança nos outros perfis.
- Em 28/11/2026, às 12h16 de Brasília, o servidor registrou autenticação e conexão após leitura do QR na versão atual do WhatsApp Web. Saúde confirmou conectado e a rotina salvou o PM2. A seleção da versão atual ainda depende do override temporário quando o processo for recriado pela tarefa do Windows.


## Persistência da versão atual do WhatsApp Web — versão 1.4.32

- O arquivo privado de recuperação no DATA_DIR aceita usarVersaoAtual=true, preservando o perfil vinculado e usando o WhatsApp Web atual sem cache fixo. Arquivos antigos com versão fixa e as variáveis explícitas de ambiente continuam compatíveis.
- Afeta administrador, comercial e local quando configurados. Mestre sem mudança funcional. Preserva sessões, cadastros, configurações, bancos e backups. Sem migração. A opção precisa estar gravada na instalação afetada antes da próxima inicialização.
- Validação: 264 testes internos, 26 de navegador e instalação limpa aprovados com Node 20. ZIP de teste conferido. Preferência privada gravada sem reiniciar o piloto; reconexão após deploy e reinicialização ainda a verificar.

## Modelos de fim de ano — versão 1.4.33

- Em Modelos, o painel de clientes administrador oferece Feliz Natal e Feliz Ano Novo (virada de 2026 para 2027), com três sugestões editáveis, nome do cliente e duas artes Julian Play por tema. O operador escolhe um cliente elegível ou todos e confirma o envio.
- Os disparos passam pela fila proativa, com digitação, janela de campanha, lotes, limites, consentimento e reserva persistente por modelo e telefone. O histórico aparece em Campanhas. Um envio reservado ou incerto não é repetido automaticamente. Após interrupção, uma nova solicitação só considera quem ainda não foi reservado para aquele modelo.
- Disponível no painel administrador. Painel Mestre, provisionamento comercial e instalação local de clientes não recebem a opção. Sem migração, sem alteração de sessões, cadastros ou integração Lume. Após atualizar, escolha o tema, a arte e o público. Nenhum disparo é agendado pela atualização.
- Validação em cópia isolada com Node 20.20.2: 265 testes internos e 27 de navegador aprovados. Pacote de teste sem assinatura e ZIP externo gerados e conferidos, com quatro artes. Envio real em aparelho, publicação e deploy pendentes.

## Prévia dos cartões festivos — versão 1.4.34

- No painel administrador, os dois modelos festivos simulam o cartão com a imagem, a legenda, os negritos e o nome do cliente selecionado. Campanha e seleção vazia usam o nome de exemplo Ana. A prévia atualiza no navegador e não faz solicitações de envio. A sugestão Carinhosa de Natal ganhou novo texto.
- Sem migração ou mudança no envio, no Lume, nos dados ou na sessão do WhatsApp. Outros perfis permanecem sem o recurso. Após atualizar, basta abrir um modelo festivo. Validação sem envio real.
- Node 20.20.2 em cópia isolada: 265 testes internos e 27 de navegador aprovados. Pacote de teste e ZIP externo validados.

## Mensagem Carinhosa de Ano Novo — versão 1.4.35

- Texto da opção Carinhosa do cartão de Ano Novo revisado para agradecer amizade e confiança em 2026 e desejar um bom 2027. A prévia existente reflete a legenda com o nome escolhido ou o exemplo Ana.
- Alteração exclusiva do painel administrador. Mestre, comercial e instalação local seguem com o comportamento anterior. Sem migração ou alterações de banco, sessão, backups, configurações, Lume ou fila. Após deploy, basta abrir o modelo de Ano Novo. Validação sem envio real.
- Validação em cópia isolada com Node 20.20.2: 265 testes internos e 27 de navegador aprovados. Pacote e ZIP externo de teste conferidos.

## Agendamento de cartões festivos — versão 1.4.36

- Em Feliz Natal e Feliz Ano Novo, o administrador pode gravar e cancelar agendamentos com data e hora de Brasília, legenda, arte e público individual ou todos os elegíveis. Legenda e arte são fixadas ao salvar. A seleção de clientes e autorização são verificadas no envio. Mantém limites, janela e reserva por telefone do fluxo de campanha.
- Agendamentos aguardam conexão e disponibilidade dos envios dentro da janela permitida, no mesmo dia. Expiram à meia-noite de Brasília. Se o processo parar durante o envio, o agendamento fica interrompido e exige consulta ao histórico antes de nova tentativa. Nenhum envio incerto é retomado automaticamente.
- Migração aditiva 026 cria somente a agenda no banco de cada instalação. Dados, backups, Lume e sessões preservados. Painéis comercial e local não oferecem a opção. Mestre sem mudança funcional. Após a atualização, somente o operador pode criar um agendamento. Nenhum cartão agendado ou enviado em produção pela entrega.
- Validação em cópia isolada com Node 20.20.2: 266 testes internos e 27 de navegador aprovados. Pacote e ZIP externo de teste conferidos.

## Evita inicialização duplicada do WhatsApp no boot — versão 1.4.37

- Diagnóstico de 01/12/2026: a tarefa de boot executava `pm2 resurrect` e em seguida apagava/recriava administrador e Mestre. O log mostrou o administrador iniciando, recebendo shutdown dois segundos depois e iniciando novamente; no primeiro ciclo houve `LOGOUT` e a sessão foi para `aguardando_qr`. O dump atual do PM2 continha o `DATA_DIR` administrativo correto e o arquivo privado já selecionava o perfil recuperado e a versão atual do WhatsApp Web.
- `start-pm2.ps1` agora mantém processos online restaurados pelo PM2 e só cria pela configuração processos ausentes. O teste de regressão impede a exclusão/reinicialização automática após `resurrect`. Isso remove a corrida de inicialização observada, sem alegar que um logout remoto futuro seja impossível.
- Escopo: inicialização Windows do Painel Mestre, painel administrador e instalações comerciais geridas por esse PM2; instalação local do cliente e fluxos do Lume sem mudança. Bancos, arquivos de sessão, configuração, backups e DATA_DIR preservados; sem migração. Após a nova leitura do QR em 01/12, o servidor voltou a mostrar `CONNECTED`. A correção de boot ainda não foi publicada e deve ser confirmada no próximo reinício real. O candidato combinado 1.4.38 passou 266 testes internos e 27 de navegador com Node 20.20.2; pacote interno e ZIP externo (23 entradas) gerados e conferidos. Publicação pendente.
