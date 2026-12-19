- Ferramenta manual scripts/testar-baileys-isolado.js usa porta 10099 e pasta temporária própria. Recebimento sem respostas automáticas e envio único mediante confirmação. Validação local completa aprovada após repetição do teste de desempenho. Pareamento físico pendente.
## 1.4.50 — Migração Baileys

- Pareamento, digitação e entrega confirmados pelo titular no teste isolado. Node 20.20.2 aprovou 297 testes internos e 29 de navegador. DPAPI confirmado.
- Painéis preservados. Conferência física nos perfis comercial e gestão após publicação pendente.

- Sintaxe JavaScript e PowerShell conferida. Regressões de adaptador, fuso, saúde e recuperação em teste local. Validação completa em andamento. Pareamento e envio físico pendentes.

# Auditoria de melhorias — Julian Play

- 1.4.48. Clone independente no disco C, baixa prioridade, Node 20.20.2. npm run test:entrega aprovou 288 internos e 29 de navegador. DPAPI renovado e confirmado contra 283 fontes. Consulta com 3.000 registros fictícios em 2,3 ms e GET autenticado com HTML em 76,5 ms no cenário E2E separado. Bash -n, node --check, Windows PowerShell 5.1 e git diff --check aprovados. Sem garantia de tempo em produção. Pendem homologação Ubuntu x64/ARM64, ensaio completo de restauração, testes físicos comercial e gestão, CI e deploy autorizado. Nunca execute o snapshot preliminar ou trate cópia em curso como backup validado.

- 1.4.47. Regressão de parada presa com PID reutilizado e arquivo PID obsoleto aprovada. Entrega local no Node 20.20.2 com 282 testes internos e 28 de navegador. Após o rollback anterior, Mestre e Admin recuperados com prontidão em duas leituras e PIDs compatíveis com as portas. Identificação das duas árvores confirmada por leitura em Windows PowerShell administrativo. Pendem CI e deploy desta versão.

- 1.4.46, CI 50095624149 aprovada para `b837ebf1`. Erro de leitura do atualizador reproduzido no Windows PowerShell 5.1 antes da parada. Correção local aprovada no Node 20.20.2 por `npm run test:entrega` com 281 testes internos, incluindo análise dos três scripts completos, e 28 de navegador. DPAPI confirmado para 274 fontes. Pendem nova CI, deploy, boot real e conferência física.
- Na recuperação anterior, PM2 em produção com um daemon e apenas um processo por painel, PIDs confirmados nas portas 9000 e 10001, ready e zero reinícios após recuperação. Save confirmado e WhatsApp conectado pelo log. Mesmos PIDs e ready após 29 minutos.
- 1.4.45, CI 50081721083 aprovada. Deploy e reversão sem prontidão no PM2. Serviços recuperados na 1.4.45. Dashboard validado no Chrome com 502 e retomada na página 2, preservando rolagem, seleção, CSRF e máscara. SQLite com escritas concorrentes e restauração sem checkpoint automático. Chrome do WhatsApp, sessão e PM2 simulados. Após corrigir a consulta de prioridades, npm run test:entrega no Node 20.20.2 aprovou 278 testes internos e 28 de navegador. DPAPI confirmado para 274 fontes. Sintaxe e git diff --check aprovados. Pendem conferência de pacote e medição das rotas.

- 1.4.44, produção desde 16/12/2026, commit `1f7f9546`: dados IPTV e painéis na confirmação de renovação em cadastro, baixa manual e histórico. 273 testes internos e 27 de navegador aprovados, CI aprovada, deploy via `deploy.ps1`, pacote local assinado e comandos comercial e de gestão confirmados fisicamente no WhatsApp.
- 1.4.43, produção: evento LOGOUT preserva perfil WhatsApp e usa estado atualizado na reconexão. Sem migração. Mestre/Admin prontos, sessão preservada após reabrir painel e comandos comercial/gestão confirmados no celular. 271 testes internos e 27 de navegador.
- 1.4.42: envio manual de confirmação pendente pelo histórico, com bloqueio de disparos simultâneos. Sem migração. 268 testes internos e 27 de navegador.
- 1.4.41: confirmação após baixa manual permanece pendente em falha ou desconexão. 1.4.40: paginação de vencimentos e retorno ao topo. 1.4.39: mídia exige legenda ou seleção explícita.
- 1.4.38: envios falhos ficam ocultos na central, incertos aguardam revisão. 1.4.37: boot inicia apenas processos PM2 ausentes.
- 1.4.21–22: indicações isoladas por edição e validade, com reserva de celular; Aura/Sigma limitado a leitura.
- Pendências: observar boot real, homologar leitura Aura/Sigma com token mínimo após contratação e manter edição/validade de indicações ativas. Lume permanece opt-in privado do Admin.

## Renovação diária em São Paulo — 19/12/2026

- Ajustados o relógio civil (00–23), a data de referência e a aritmética de vencimentos em services/renovacaoAutomatica.js.
- node --check aprovado. Teste isolado tests/renovacao-automatica-fuso.test.js aprovado com TZ=UTC. Confirma ausência de disparo à meia-noite e às 08:59, disparo às 09:00 e uma execução por dia.
- Ajustes operacionais informados pelo usuário na VM julian-play-server: fuso Etc/UTC alterado para America/Sao_Paulo e alertaWebhookUrl obsoleto limpo. Sem verificação remota nesta tarefa.
- Produção permaneceu sem reinício. Aplicação do código na VM não realizada nesta tarefa.

### Entrega integrada 1.4.49

- Integração sobre origin/main 4a355631, preservando a migração Linux. Node 20.20.2: npm run test:entrega aprovou 289 testes internos e 29 de navegador. DPAPI gerado com validade de 48 horas.
