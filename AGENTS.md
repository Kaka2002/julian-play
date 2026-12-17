# Regras do Projeto — Julian Play

- Leia `CONTEXTO-PARA-CODEX.md` antes de alterar o projeto. Para publicação, leia `PUBLICACAO.md`.
- Windows/PM2 e instalação local são isolados. Perfis Mestre, Administrador, Comercial e Local. Admin usa exclusivamente `instalacaoAdministrador()`; proteja ações no backend sem duplicar funções do Mestre.
- Isole bancos, sessões e anexos por `DATA_DIR` e `DB_PATH`. Preserve configurações existentes; instalações novas não recebem dados reais ou seed.
- Nunca versione segredos, dados de clientes, arquivos privados, `.codex/validacoes` ou pacotes de entrega.
- WhatsApp mantém “digitando...” durante a espera. Resolva LID pelo mapeamento real do WhatsApp Web. Alterações exigem regressão e teste físico comercial e de gestão.
- Isole contratos, pagamentos e vencimentos por assinatura. Telefone ambíguo exige `assinatura <id>`. Cobrança por mídia exige JPG/PNG/PDF com legenda explícita de PIX ou seleção solicitada. Ignore mídia sem legenda.
- Guarde comprovantes manuais no `DATA_DIR` privado e nos backups. Lume é opt-in privado apenas no Admin; não habilite em comerciais nem empacote `.lume-whatsapp*`. Envio real exige destinatário autorizado.
- Aura/Sigma permanece somente leitura, com escopos mínimos no cofre. Escritas, renovações e REST genérica bloqueadas.
- Valide edição e validade de indicações no backend. Preserve bônus conquistados, separe edições e não repita envios incertos automaticamente.
- Valide JavaScript com `node --check` e a sintaxe PowerShell. Após patch 100, incremente a versão intermediária e zere o patch.
- Execute testes de entrega, geração de ZIP e deploy quando solicitados. Siga `PUBLICACAO.md`.
- Não reinicie produção durante testes. Após `pm2 resurrect`, inicie apenas processos ausentes; não reinicie Mestre/Admin imediatamente.

## Proteção inviolável do Windows
- Prepare e teste migração e snapshot exclusivamente em clone isolado, com scripts inativos. Nunca mova, altere ou pare código ativo, configurações, bancos, sessões, serviços ou processos de produção durante a preparação.
- Antes de qualquer execução de snapshot, migração, troca, restauração, deploy ou intervenção no Windows ativo, pergunte e obtenha autorização explícita e específica do usuário. Autorização de teste ou publicação de fontes não autoriza tocar na produção.
- Use apenas cópia privada para checkpoint e importação. Nunca rode os scripts Linux no Windows ou WSL. Nunca execute o snapshot real durante validações.
