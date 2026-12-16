# Auditoria de melhorias — Julian Play

- 1.4.44, candidata: dados IPTV e painéis na confirmação de renovação pelo robô. Cadastro, baixa manual e histórico cobertos. Validação anterior: 273 testes internos e 27 de navegador no Node 20.20.2; ZIP de teste conferido. DPAPI autenticado e vencido (cerca de 80h). SHA-256 e manifesto do ZIP válidos; workflow local difere do pacote. Renovar validação e pacote. Pendentes publicação e teste físico.
- 1.4.43, produção: evento LOGOUT preserva perfil WhatsApp e usa estado atualizado na reconexão. Sem migração. Mestre/Admin prontos, sessão preservada após reabrir painel e comandos comercial/gestão confirmados no celular. 271 testes internos e 27 de navegador.
- 1.4.42: envio manual de confirmação pendente pelo histórico, com bloqueio de disparos simultâneos. Sem migração. 268 testes internos e 27 de navegador.
- 1.4.41: confirmação após baixa manual permanece pendente em falha ou desconexão. 1.4.40: paginação de vencimentos e retorno ao topo. 1.4.39: mídia exige legenda ou seleção explícita.
- 1.4.38: envios falhos ficam ocultos na central, incertos aguardam revisão. 1.4.37: boot inicia apenas processos PM2 ausentes.
- 1.4.21–22: indicações isoladas por edição e validade, com reserva de celular; Aura/Sigma limitado a leitura.
- Pendências: observar boot real, homologar leitura Aura/Sigma com token mínimo após contratação e manter edição/validade de indicações ativas. Lume permanece opt-in privado do Admin.
