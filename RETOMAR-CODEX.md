# Retomada

- Projeto em `D:\julian-play`, candidata 1.4.44; branch principal `main`.
- 1.4.44 inclui os dados IPTV da assinatura na confirmação de renovação pelo robô. Validação local e ZIP de teste conferidos. Commit, deploy e teste físico pendentes.
- 1.4.43 preserva o perfil WhatsApp após desconexão e usa o estado atual para recuperar a conexão. Inclui a confirmação pendente no histórico da 1.4.42.
- Node 20.20.2: 271 testes internos e 27 de navegador aprovados, comprovante DPAPI emitido. ZIP de teste conferido com assinatura de teste.
- **1.4.43 em produção.** Mestre e administrador prontos, pacote local conferido. WhatsApp conectado após fechar e reabrir o painel. Carlo confirmou que os comandos comercial e de gestão funcionaram no WhatsApp pelo celular.
- Operador aciona o envio no histórico com WhatsApp conectado; nenhuma mensagem real foi enviada na validação.
- Observar `start-pm2.ps1` no próximo boot para confirmar que `pm2 resurrect` não reinicia processos existentes.
- Outras pendências: homologar leitura Aura/Sigma após contratação e token mínimo; escrita/renovação segue bloqueada.
