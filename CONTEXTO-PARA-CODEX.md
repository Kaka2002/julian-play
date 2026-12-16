# Contexto operacional — Julian Play

- Projeto `D:\julian-play`, branch `main`, Node 20.20.2 para entrega.
- Produção: 1.4.43, commit `42883c44`. Mestre 9000 e Admin 10001 estavam prontos; conexão WhatsApp e comandos comercial/gestão confirmados no celular.
- Candidata: 1.4.44. Confirmação de renovação pelo robô inclui usuário IPTV, senha IPTV e painéis da assinatura em cadastro, baixa manual e histórico. Histórico guarda apenas resumo e ID da assinatura.
- Referências: `clientesRoute.js`, `clientesAcoesRoute.js`, `pagamentosRoute.js`, `utils/helpers.js`, `mensagensPropriasService.js` e `clientes-acoes.test.js`.
- Validação anterior da 1.4.44: 273 testes internos e 27 de navegador no Node 20.20.2; ZIP de teste conferido. Comprovante DPAPI autenticado, com cerca de 80h na verificação; vencido. ZIP 1.4.44 íntegro por SHA-256 e manifesto, com workflow local diferente.
- Pendências: verificar validade atual, renovar a validação se necessário, commit, push, workflow, deploy oficial e teste físico da confirmação no WhatsApp.
- Acompanhar o próximo boot real para confirmar que `pm2 resurrect` preserva sessões. Aura/Sigma aguarda contratação e token mínimo de leitura; escritas seguem bloqueadas.
- Regras permanentes em `AGENTS.md`, validações em `AUDITORIA-MELHORIAS.md` e publicação em `PUBLICACAO.md`.
