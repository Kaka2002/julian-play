# Contexto operacional atual

## Projeto e versão
- Projeto Julian Play, automação de atendimento e gestão via WhatsApp; repositório `D:\julian-play`, branch principal `main`, Node.js 20. Versão atual: **1.4.42** (`package.json`).
- Dois modos compartilham código: servidor Windows (`Julianelli-CP`) e instalação local do cliente. O Painel Mestre provisiona instalações isoladas. Perfis: Mestre, administrador, comercial no servidor e cliente local.
- Perfil deriva principalmente de `LICENSE_ROLE`, `LICENSE_CUSTOMER_NAME` e `JULIAN_PLAY_APP_NAME`; autorização de administrador usa a regra central `instalacaoAdministrador()`.

## Isolamento e dados
- Cada instalação tem porta, processo PM2, `DATA_DIR`, `DB_PATH`, banco e sessão WhatsApp próprios. Nunca compartilhar ou atravessar dados/sessões.
- Atualização preserva bancos, configurações, backups, anexos e `.wwebjs_auth`; defaults não sobrescrevem configurações gravadas.
- Entrega cliente: `D:\julian-play\entrega-cliente-local\ENVIAR_AO_CLIENTE`. Gerador: `D:\julian-play\entrega-cliente-local\USO_INTERNO_NAO_ENVIAR\CRIAR-PACOTE-APP.ps1`. Instalação/atualização: `INSTALAR-PAINEL.ps1` / `ATUALIZAR-PAINEL.ps1` na entrega. Não enviar `.git`, dados, sessões, backups, arquivos internos nem segredos.
- Pacote oficial é recriado pelo deploy bem-sucedido. ZIP externo é artefato separado, nunca Git. Chaves privadas e dados permanecem fora do repositório/pacote.

## Produção, deploy e PM2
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
- Entrega atual em código: 1.4.42, “Enviar pelo robô” no histórico para confirmação de renovação de pagamento aprovado. Validação integral registrada: 268 testes internos e 27 de navegador, Node 20.20.2; comprovante DPAPI de 48h e pacote assinado/ZIP conferidos. **Deploy está pendente**; conferir vigência/compatibilidade do comprovante antes de `main`/deploy.
- Após deploy, validar `/ready` e os dois painéis; operador envia somente pelo histórico desejado, com WhatsApp conectado. Nenhum envio real foi feito na validação.
- Pendências adicionais vigentes: confirmar correção de boot PM2 no próximo reinício real; homologar consulta Aura/Sigma após contratação e token mínimo. Não habilitar escritas.
