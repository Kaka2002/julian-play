# Retomada

- Projeto em `D:\julian-play`, versão 1.4.42; branch principal `main`.
- Código atual adiciona envio pelo robô para confirmação pendente no histórico de pagamento aprovado.
- Validação integral registrada: 268 testes internos + 27 de navegador, Node 20.20.2; comprovante DPAPI de 48h e pacote assinado/ZIP conferidos.
- **Próximo passo: deploy 1.4.42 ainda pendente.** Antes, conferir candidato e validade/compatibilidade do comprovante.
- Deploy pelo servidor: `D:\julian-play\deploy.ps1`; após sucesso validar `/ready`, painéis Mestre/administrador e pacote cliente.
- Operador aciona o envio no histórico com WhatsApp conectado; nenhuma mensagem real foi enviada na validação.
- Observar `start-pm2.ps1` no próximo boot para confirmar que `pm2 resurrect` não reinicia processos existentes.
- Outras pendências: homologar leitura Aura/Sigma após contratação e token mínimo; escrita/renovação segue bloqueada.
