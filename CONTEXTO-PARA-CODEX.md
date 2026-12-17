# Contexto operacional — Julian Play

## 1.4.45 — Dashboard sem recarga, recuperação do WhatsApp e concorrência SQLite

- Dashboard em `/clientes` (destino de `/`). A cada 30 s, busca fragmentos autenticados dos indicadores, receita, WhatsApp e vencimentos. Mantém três por página, rolagem, seleção e máscara monetária. Falhas preservam a tela. Referências em `routes/clientesRoute.js`, `services/securityService.js` e `tests/e2e/painel.spec.js`.

- Admin Windows, candidato local sobre a produção 1.4.44 (1f7f9546). Validação de entrega aprovada no Node 20.20.2 com DPAPI confirmado. Aguardando publicação manual.
- `config/whatsapp.js`, `config/saudeNavegador.js` e `config/perfil-whatsapp.ps1` limitam a subida a 70 s, preservam autenticação e interrompem após duas falhas de injeção ou saúde. Manutenção orienta pareamento manual. `start-pm2.ps1` mantém instâncias restauradas e só limpa locks de perfil livre.
- `database/conexao.js` centraliza WAL, NORMAL, espera de 8 s e fila de transações isoladas. Backup e restauração usam a API SQLite. Git e ZIP excluem arquivos auxiliares WAL, SHM e journal. Cartões evitam escrita ociosa. Regressões em `tests/recuperacao-admin.test.js`. Validações e pendências em `AUDITORIA-MELHORIAS.md`.

## Referência anterior

- Projeto `D:\julian-play`, branch `main`, Node 20.20.2 para entrega.
- Produção: 1.4.44, commit `1f7f9546`, desde 16/12/2026. CI aprovada, deploy via `deploy.ps1`, pacote local assinado e comandos comercial e de gestão confirmados fisicamente no WhatsApp.
- Entrega 1.4.44. Confirmação de renovação pelo robô inclui usuário IPTV, senha IPTV e painéis da assinatura em cadastro, baixa manual e histórico. Histórico guarda apenas resumo e ID da assinatura.
- Referências: `clientesRoute.js`, `clientesAcoesRoute.js`, `pagamentosRoute.js`, `utils/helpers.js`, `mensagensPropriasService.js` e `clientes-acoes.test.js`.
- Validação da 1.4.44: 273 testes internos e 27 de navegador no Node 20.20.2; DPAPI válido na entrega e CI aprovada.
- Acompanhar o próximo boot real para confirmar que `pm2 resurrect` preserva sessões. Aura/Sigma aguarda contratação e token mínimo de leitura; escritas seguem bloqueadas.
- Regras permanentes em `AGENTS.md`, validações em `AUDITORIA-MELHORIAS.md` e publicação em `PUBLICACAO.md`.
