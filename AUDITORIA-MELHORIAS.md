# Auditoria de melhorias

## Implementado
- **1.4.43 — recuperação do WhatsApp:** evento LOGOUT preserva o perfil local. O monitor usa o estado recém-verificado antes de recuperar a conexão. Administrador, comercial e local, sem migração.
- **1.4.42 — confirmação de renovação pelo robô no histórico.** Pagamento aprovado com confirmação pendente pode ser enviado pelo WhatsApp conectado; envio simultâneo do mesmo pagamento é bloqueado no processo. Impacto: administrador, comerciais do servidor e instalação local; Mestre sem mudança funcional. Preserva pagamentos, contratos, vencimentos, anexos, configurações, sessões e backups; sem migração. Operador aciona manualmente no histórico após deploy. Validação integral registrada: 268 internos + 27 navegador, Node 20.20.2; pacote assinado e ZIP conferidos; nenhum envio real.
- **1.4.41 — confirmação após baixa manual:** registra renovação e tenta confirmar por WhatsApp; falha/desconexão mantém mensagem não enviada. Histórico permite abrir texto para revisão manual. Mesmos perfis, dados preservados, sem migração. Validado integralmente: 267 internos + 27 navegador.
- **1.4.40 — dashboard:** três vencimentos por página e botão voltar ao topo. Administrador/comercial/local; sem mudança de dados ou Mestre. Validado integralmente: 267 internos + 27 navegador.
- **1.4.39 — comprovantes explícitos:** cobrança só por JPG/PNG/PDF com legenda PIX ou seleção `assinatura <id>` quando solicitada; mídia de suporte mantém fluxo normal e mídia sem legenda é ignorada. Implantado em produção em 03/12/2026; pacote assinado e ZIP conferidos. Incidente de mídia de suporte que abriu cobrança foi corrigido e auditado após backup verificado.
- **1.4.38 — Central de Pendências:** não lista envios `falhou`; mantém `incerto` para revisão manual. Dados/fila preservados; sem migração. Validado: 266 internos + 27 navegador; produção confirmou 1.4.38 em 02/12/2026.
- **1.4.37 — boot PM2:** mantém processos restaurados por `pm2 resurrect` e inicia somente ausentes, evitando reinicialização duplicada da sessão. Correção ainda requer confirmação no próximo reinício real.
- **Indicações (1.4.21/1.4.22):** edição/validade verificadas no backend; bônus conquistado permanece, edições isoladas e telefone reservado persistentemente por edição. Dados/sessões preservados. Operador deve manter campanha ativa com prazo explícito.
- **Aura/Sigma (1.4.21):** consulta protegida por escopo mínimo, token privado e transporte simulado; escritas/renovações bloqueadas.

## Parcial / pendente
- **Entrega 1.4.43:** produção confirmada em 10/12/2026 nos dois painéis, pacote oficial com versão e SHA-256 conferidos. Passaram 271 testes internos e 27 de navegador no Node 20.20.2. Após o pareamento, a conexão persistiu ao fechar e reabrir o painel. Carlo confirmou que os comandos comercial e de gestão funcionaram no WhatsApp pelo celular.
- **Boot PM2/WhatsApp:** observar próximo reinício real e confirmar que processos restaurados não reiniciam, sessões seguem conectadas e não há disputa por sessão. Não apagar sessão nem reiniciar processos para diagnóstico sem evidência e procedimento coordenado.
- **Aura/Sigma:** API real ainda depende de contratação/ativação e token salvo pelo operador no cofre da instalação com apenas `me.read`, `customers.read`, `servers.read`, `packages.read`. Homologar leitura em assinatura autorizada. Criação/renovação, vínculo por ID, reconciliação de timeout, homologação de pacote/telas/vencimento/créditos e webhooks ainda não estão implementados/habilitados; nunca usar REST genérica para renovar.
- **Indicações:** definir e salvar edição/validade no painel antes de novos bônus/envios. Reserva incerta requer revisão manual; não repetir automaticamente. Origem de registros legados não deve ser presumida.
- **Comprovantes:** validar intenção explícita e assinatura correta se telefone ambíguo; nunca escolher cadastro mais recente. Arquivos manuais ficam privados, associados ao pagamento/cliente e incluídos nos backups.
- **Lume:** integração opt-in ainda depende de configuração privada no administrador; testar serviço simulado. Ativação e envio reais só para destinatário autorizado; nunca em comerciais.
- **Workflow GitHub `Validacao do Julian Play`:** execução completa é manual (`workflow_dispatch`); acompanhar até resultado final se acionada.

## Critério para novas entregas
- Registrar implementação, perfis afetados, dados preservados, validações reais e ação manual nesta auditoria e em `CONTEXTO-PARA-CODEX.md`. Regras permanentes ficam em `AGENTS.md`; não duplicá-las aqui.
- Antes de fornecer comandos de publicação: `npm run test:entrega` aprovado no Node principal do workflow, suites internas e de navegador completas, pacote e ZIP gerados/conferidos; `git diff --check` e sintaxe aplicável. Comprovante reutilizável só DPAPI oficial íntegro, compatível e vigente por 48h.
- Produção usa `D:\julian-play\deploy.ps1`, que deve validar candidato, backup, isolamento, prontidão e rollback e recriar pacote cliente. Informar resultados efetivos e comandos prontos de revisão/commit/push, deploy, pacote/ZIP e instalação/atualização.
