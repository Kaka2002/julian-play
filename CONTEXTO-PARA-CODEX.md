# Contexto operacional atual

## Projeto e versão
- Projeto Julian Play, automação de atendimento e gestão via WhatsApp; repositório `D:\julian-play`, branch principal `main`, Node.js 20. Versão atual: **1.4.44** (`package.json`).
- Dois modos compartilham código: servidor Windows (`Julianelli-CP`) e instalação local do cliente. O Painel Mestre provisiona instalações isoladas. Perfis: Mestre, administrador, comercial no servidor e cliente local.
- Perfil deriva principalmente de `LICENSE_ROLE`, `LICENSE_CUSTOMER_NAME` e `JULIAN_PLAY_APP_NAME`; autorização de administrador usa a regra central `instalacaoAdministrador()`.

## Isolamento e dados
- Cada instalação tem porta, processo PM2, `DATA_DIR`, `DB_PATH`, banco e sessão WhatsApp próprios. Nunca compartilhar ou atravessar dados/sessões.
- Atualização preserva bancos, configurações, backups, anexos e `.wwebjs_auth`; defaults não sobrescrevem configurações gravadas.
- Entrega cliente: `D:\julian-play\entrega-cliente-local\ENVIAR_AO_CLIENTE`. Gerador: `D:\julian-play\entrega-cliente-local\USO_INTERNO_NAO_ENVIAR\CRIAR-PACOTE-APP.ps1`. Instalação/atualização: `INSTALAR-PAINEL.ps1` / `ATUALIZAR-PAINEL.ps1` na entrega. Não enviar `.git`, dados, sessões, backups, arquivos internos nem segredos.
- Pacote oficial é recriado pelo deploy bem-sucedido. ZIP externo é artefato separado, nunca Git. Chaves privadas e dados permanecem fora do repositório/pacote.

## Produção, deploy e PM2
- O workflow `Validacao do Julian Play` roda no push da `main` e pode ser acionado manualmente. Valida testes e pacote local. O deploy oficial segue pelo PowerShell.
- Deploy oficial no servidor: `D:\julian-play\deploy.ps1`; ele valida `origin/main`, prepara cópia isolada, faz backup, atualiza, verifica prontidão e reverte em falha; após sucesso gera pacote cliente.
- Boot Windows: tarefa chama `D:\julian-play\start-pm2.ps1`. `pm2 resurrect` preserva processos restaurados; script inicia apenas os ausentes e salva se alterou a lista. Não reiniciar/apagar Mestre ou administrador logo após resurrect: inicializações concorrentes podem disputar a sessão WhatsApp.
- `D:\julian-play\ecosystem.config.js` define processos e `DATA_DIR`; mantenha cada instalação isolada. Deploy mantém AMPLAYTV parada conforme configuração operacional do script.
- Não reinicie serviços de produção durante testes. Em testes pesados no próprio servidor, use baixa prioridade e monitore painéis; diante de degradação persistente, encerre somente a árvore isolada de testes.

## WhatsApp e integrações
- Manter indicador “digitando…” durante espera configurada em qualquer automação, inclusive gestão. Para LID, usar associação real LID/telefone do WhatsApp Web, nunca seu identificador interno como número. Alterações exigem regressão e teste em aparelho real: comando comercial e comando de gestão.
- Sessões e perfil/cache de WhatsApp são privados no `DATA_DIR`; não apagar sessão nem forçar QR como diagnóstico. Confirmar estado antes de intervir; revisar histórico antes de repetir envio incerto.
- Lume Player é opt-in privado apenas no administrador; transporte simulado em testes. Arquivos `.lume-whatsapp.json` e `.lume-whatsapp-envios` nunca entram em Git/pacote. Sem envios reais sem destinatário autorizado.
- Aura/Sigma permanece somente consulta e requer contratação/credencial privada com escopos mínimos para homologação real. Nenhuma escrita, renovação ou vínculo automático está habilitado; ver auditoria.

## Estado para retomada
- **1.4.44 — dados da lista na confirmação de renovação.** Cadastro, baixa manual e histórico pelo robô incluem Usuário IPTV, Senha IPTV e os painéis cadastrados após o vencimento. Campos ausentes são indicados. Administrador, comercial e local. Ver auditoria para validação e entrega.
- Produção em 10/12/2026: administrador (10001) e Mestre (9000) responderam `ready: true` na 1.4.43, commit `42883c44`. Pacote local 1.4.43 com SHA-256 conferido. Validação prévia: 271 testes internos e 27 de navegador.
- Após o pareamento por QR, o WhatsApp continuou conectado ao fechar e reabrir o Painel Administrador. O servidor confirmou `CONNECTED`. Carlo confirmou que os comandos comercial e de gestão funcionaram no WhatsApp pelo celular.
- Pendências adicionais vigentes: confirmar correção de boot PM2 no próximo reinício real; homologar consulta Aura/Sigma após contratação e token mínimo. Não habilitar escritas.
