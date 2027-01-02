## 1.4.51 — Renovação por benefício

- Validação Ubuntu em 27/12/2026 concluída. Bloqueio auditado com ID 615 e deduplicação confirmada. O registro fictício e sua auditoria temporária foram removidos após a leitura.
- Envio único de gestão via Baileys confirmado na fila SQLite, registro 579, status `enviado`, ID `3EB04BA48CCB323C647BF5`. PM2 permaneceu ativo sem reinício.

- Mercado Pago mantém relay opcional por `MERCADO_PAGO_RELAY_URL` e arquivo privado `MERCADO_PAGO_RELAY_SECRET_FILE`. A espera após 429 e a deduplicação de relatórios foram incorporadas da VM.
- Clientes com aviso de bônus programado e saldo positivo continuam no dashboard com indicação dos meses disponíveis. O contador de avisos exclui esses clientes.
- Avisos individuais, em lote e automáticos de 5, 2, 1 dia, vencimento, 1 hora e cobrança de vencidos são ignorados com auditoria.
- A renovação pré-seleciona Benefício / Bônus para esses clientes. A transação atualiza o vencimento, consome o saldo e registra o período sem cobrança como Bônus aplicado.

## Produção Ubuntu 1.4.50 — 21/12/2026

- Google Cloud `julian-play-server`, projeto `vital-analogy-512519-m0`, zona `us-central1-a`. Tipo `e2-micro` (Always Free sujeito às condições e cotas do GCP), Ubuntu 24.04 x64, cerca de 1 GB RAM, swap de 4 GB e ZRAM de 60% da RAM. Código em `/opt/julian-play` e dados persistentes em `/var/lib/julian-play`.
- PM2 sob `julian`, com `PM2_HOME=/home/julian/.pm2`. `julian-master` na porta 9000 e `julian-play-admin` na 10001 estavam online, com `/ready` HTTP 200 e versão 1.4.50. Cloudflare Tunnel expõe `https://painel.julianplay.com.br`; serviço cloudflared ativo.
- WhatsApp usa `@whiskeysockets/baileys` em `config/whatsapp.js` e `services/conversaService.js`. Sessão persistente em `/var/lib/julian-play/.baileys_auth` com permissão 700. Reconexão automática salvo logout, presença de digitação renovada a cada 3 s e DDI internacional preservado sem adicionar 55 indevidamente. Último evento verificado `conectado`.
- `services/mercadoPagoService.js` usa o Worker `https://mp-relay.kaka2002.workers.dev` devido ao timeout de saída direta para a API. O cabeçalho `X-Relay-Secret` é obtido de arquivo privado na VM. O serviço respeita Retry-After, aplica espera progressiva após 429 e marca relatórios concluídos para evitar novos downloads. Sincronização registrada com sucesso às 15:23:14 UTC e 188 relatórios marcados como concluídos.
- O script `/usr/local/bin/backup-julian-play.sh` valida os quatro bancos SQLite com `quick_check`, inclui a sessão Baileys e mantém cópias compactadas em `/var/backups/julian-play` por 7 dias. O cron em `/etc/cron.d/julian-play-backup` está configurado como `30 3 * * *`. Com o fuso atual America/Sao_Paulo, o journal confirmou 03:30 de Brasília / 06:30 UTC. O horário informado de 00:30 / 03:30 UTC permanece pendente de ajuste do agendamento.
- Windows desativado em 21/12/2026. `pm2 delete all` e `pm2 kill` concluídos. Portas 9000 e 10001 sem ouvintes, PIDs anteriores ausentes. `dump.pm2` e `dump.pm2.bak` verificados como `[]`. A tarefa `Julian Play - Iniciar PM2` está `Disabled`. Uma conexão transitória em `TIME_WAIT` não representa processo ouvindo.

## 1.4.50 — Migração Baileys

- Referência 1.4.49, 08ed22cc, e stash Baileys 93a4d435. Adaptador em config/whatsapp.js mantém horários de São Paulo, limite de reconexões e bloqueio após logout. LID exige mapeamento real. Novo QR manual preserva a sessão anterior em pasta privada.
- Dependências fixadas em package.json e lockfile para Node 20. Proteção de sessões em instalação, pacote, provisionamento e importação. Regressões em tests/baileys-adaptador.test.js e testes de saúde.
- Pareamento, digitação e entrega física de teste confirmados pelo titular às 11:08 e 11:12. Integração 1.4.50 validada com 297 testes internos e 29 de navegador. DPAPI confirmado. Sem reinício dos painéis. Ferramenta e dados temporários do teste encerrados. Snapshot rastreado seguro preservado.

# Contexto operacional — Julian Play

## 1.4.53 — Indicação pessoal e avisos no topo

- O vínculo pessoal fica em aguardando_campanha, sem edição, contagem de renovações ou bônus retroativo. A ficha preserva o indicador. O servidor confere a edição ao registrar uma participação com campanha. Testes locais no Node 20.20.2 aprovaram 304 internos e 30 de navegador. A rota isolada confirmou novo teste grátis com indicador e aviso antes do formulário.

## 1.4.52 — Bônus mensal e trimestral

- Publicação da versão 1.4.52 confirmada. A validação física de envio comercial e de gestão permanece pendente.
- Validação local com Node 20.20.2 aprovou 303 testes internos e 30 de navegador. As suítes foram executadas separadamente no clone de fontes idênticas após oscilação do teste de tempo no staging. Comprovante DPAPI autenticado.
- O editor e a renovação oferecem 30 ou 90 dias conforme o saldo. O servidor calcula dias civis, preserva o preço contratado e registra o período sem cobrança.
- A transação consome créditos FIFO, registra a campanha na justificativa e mantém o aviso programado até zerar o saldo. A ficha exibe créditos ativos e recarrega após salvar.
- A confirmação usa a fila WhatsApp existente e marca Enviada somente com confirmação. Envios incertos exigem conferência manual. Referências em serviços de clientes e renovação de bônus e nas rotas de clientes.
- Regressões em `tests/bonus-historico.test.js`, `tests/aviso-bonus.test.js` e `tests/indicacoes-automaticas.test.js`.

## Renovação diária em São Paulo

- `services/renovacaoAutomatica.js` usa a data de America/Sao_Paulo e relógio de 00 a 23 para o disparo diário e as janelas de vencimento. A aritmética de datas civis usa UTC para evitar dependência do fuso do sistema.
- O horário padrão permanece 09:00, configurável por RENOVACAO_HORA_ENVIO e RENOVACAO_MINUTO_ENVIO. O teste em UTC confirmou ausência de disparo à meia-noite e às 08:59, com disparo às 09:00.
- Em 19/12/2026, conforme informado pelo usuário, o fuso da VM julian-play-server mudou de Etc/UTC para America/Sao_Paulo e o alertaWebhookUrl obsoleto foi limpo. A proteção do código independe desse ajuste.
- Validações locais aprovadas. Produção não foi reiniciada nem alterada nesta tarefa.


## 1.4.48 — Lista de clientes e preparação Ubuntu

- Clone separado. A rota /clientes/todos usa contagem, ordenação estável por nome e ID, limite e deslocamento no SQLite. Carrega só campos da tabela e mantém filtros e ações. Serviços de exportação conservam a lista inteira. Referências em services/clientes.js, database/sqlite.js, routes/clientesRoute.js e tests/migracao-linux.test.js.
- Scripts inativos para Ubuntu ARM64/x64, importação privada e snapshot VSS. Proteção do Windows em AGENTS.md. O script revisado só faz checkpoint na cópia e exige autorização. Procedimentos e limites em MIGRACAO-LINUX.md.
- Incidente anterior à trava. Login local e externo expiraram apesar da prontidão e de quatro conexões do túnel. O PM2 forçou o encerramento do Admin após 30 s. Login externo voltou e WhatsApp reconectou sem QR. Houve disputa de disco. O log de navegação interrompida por si só não identifica a causa. Não executar a versão preliminar do snapshot.

## 1.4.47 — Parada antes do backup

- A CI da 1.4.46 aprovou `fffd53ae`. O deploy e a reversão bloquearam a troca de arquivos após a parada incompleta do Admin. O atualizador da 1.4.47 registra PID, criação e descendentes Node/Chrome do titular de cada porta antes da parada. Confere novamente a identidade antes do encerramento forçado, remove o PID obsoleto da instância e consulta PM2 e ouvintes antes do backup.

## 1.4.46 — Supervisão PM2 no Windows

- O deploy de `b837ebf1` parou na leitura do atualizador, antes de interromper serviços. Em `ObterEstadoProcessos`, a subexpressão `$(if (...){ ... })` preserva o horário de início para PID positivo e retorna nulo nos demais casos. A regressão em `tests/recuperacao-admin.test.js` analisa os scripts inteiros de deploy, atualização e boot com Windows PowerShell 5.1 sem executá-los.

- Produção recuperada na 1.4.45. O PM2 apontava para PIDs diferentes dos ouvintes. Admin e Mestre foram cadastrados novamente e salvos, com portas e prontidão confirmadas. Nenhuma tarefa concorrente foi comprovada.
- Candidato 1.4.46 em update-windows.ps1, deploy.ps1, start-pm2.ps1, supervisor.js e scripts/normalizar-pm2-jlist.js. Boot e atualização exclusivos, bloqueio de PID divergente e de troca de módulos com processos ativos. Reversão inclui estados transitórios. Duas leituras de prontidão com os mesmos PIDs. Supervisor local bloqueado no Admin Windows. Regressões em tests/recuperacao-admin.test.js. Entrega local e DPAPI aprovados no Node 20.20.2. Aguardando publicação manual.

## 1.4.45 — Dashboard sem recarga, recuperação do WhatsApp e concorrência SQLite

- Dashboard em `/clientes` (destino de `/`). A cada 30 s, busca fragmentos autenticados dos indicadores, receita, WhatsApp e vencimentos. Mantém três por página, rolagem, seleção e máscara monetária. Falhas preservam a tela. Referências em `routes/clientesRoute.js`, `services/securityService.js` e `tests/e2e/painel.spec.js`.

- Admin Windows em produção (b6a085ab). CI aprovada. Deploy e reversão falharam na supervisão. Recuperação operacional descrita acima.
- `config/whatsapp.js`, `config/saudeNavegador.js` e `config/perfil-whatsapp.ps1` limitam a subida a 70 s, preservam autenticação e interrompem após duas falhas de injeção ou saúde. Manutenção orienta pareamento manual. `start-pm2.ps1` mantém instâncias restauradas e só limpa locks de perfil livre.
- `database/conexao.js` centraliza WAL, NORMAL, espera de 8 s e fila de transações isoladas. Backup e restauração usam a API SQLite. Git e ZIP excluem arquivos auxiliares WAL, SHM e journal. Cartões evitam escrita ociosa. Regressões em `tests/recuperacao-admin.test.js`. Validações e pendências em `AUDITORIA-MELHORIAS.md`.

## Referência anterior

- Projeto `D:\julian-play`, branch `main`, Node 20.20.2 para entrega.
- Produção anterior: 1.4.44, commit `1f7f9546`, desde 16/12/2026. CI aprovada, deploy via `deploy.ps1`, pacote local assinado e comandos comercial e de gestão confirmados fisicamente no WhatsApp.
- Entrega 1.4.44. Confirmação de renovação pelo robô inclui usuário IPTV, senha IPTV e painéis da assinatura em cadastro, baixa manual e histórico. Histórico guarda apenas resumo e ID da assinatura.
- Referências: `clientesRoute.js`, `clientesAcoesRoute.js`, `pagamentosRoute.js`, `utils/helpers.js`, `mensagensPropriasService.js` e `clientes-acoes.test.js`.
- Validação da 1.4.44: 273 testes internos e 27 de navegador no Node 20.20.2; DPAPI válido na entrega e CI aprovada.
- Acompanhar o próximo boot real para confirmar que `pm2 resurrect` preserva sessões. Aura/Sigma aguarda contratação e token mínimo de leitura; escritas seguem bloqueadas.
- Regras permanentes em `AGENTS.md`, validações em `AUDITORIA-MELHORIAS.md` e publicação em `PUBLICACAO.md`.
