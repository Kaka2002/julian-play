# Auditoria de melhorias — Julian Play

- 1.4.45, candidato local sobre 1.4.44. Dashboard validado no Chrome com 502 e retomada na página 2, preservando rolagem, seleção, CSRF e máscara. SQLite com escritas concorrentes e restauração sem checkpoint automático. Chrome do WhatsApp, sessão e PM2 simulados. Após corrigir a consulta de prioridades, npm run test:entrega no Node 20.20.2 aprovou 278 testes internos e 28 de navegador. DPAPI confirmado para 274 fontes. Sintaxe e git diff --check aprovados. Pendem CI, deploy, ZIP assinado, boot real, testes físicos comercial e de gestão e medição das rotas.

- 1.4.44, produção desde 16/12/2026, commit `1f7f9546`: dados IPTV e painéis na confirmação de renovação em cadastro, baixa manual e histórico. 273 testes internos e 27 de navegador aprovados, CI aprovada, deploy via `deploy.ps1`, pacote local assinado e comandos comercial e de gestão confirmados fisicamente no WhatsApp.
- 1.4.43, produção: evento LOGOUT preserva perfil WhatsApp e usa estado atualizado na reconexão. Sem migração. Mestre/Admin prontos, sessão preservada após reabrir painel e comandos comercial/gestão confirmados no celular. 271 testes internos e 27 de navegador.
- 1.4.42: envio manual de confirmação pendente pelo histórico, com bloqueio de disparos simultâneos. Sem migração. 268 testes internos e 27 de navegador.
- 1.4.41: confirmação após baixa manual permanece pendente em falha ou desconexão. 1.4.40: paginação de vencimentos e retorno ao topo. 1.4.39: mídia exige legenda ou seleção explícita.
- 1.4.38: envios falhos ficam ocultos na central, incertos aguardam revisão. 1.4.37: boot inicia apenas processos PM2 ausentes.
- 1.4.21–22: indicações isoladas por edição e validade, com reserva de celular; Aura/Sigma limitado a leitura.
- Pendências: observar boot real, homologar leitura Aura/Sigma com token mínimo após contratação e manter edição/validade de indicações ativas. Lume permanece opt-in privado do Admin.
