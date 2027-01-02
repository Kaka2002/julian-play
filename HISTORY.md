# Histórico do Julian Play

## 1.4.53 — Indicação pessoal e avisos no topo

- O cadastro aceita indicações pessoais sem campanha vigente. Os erros de salvamento aparecem no topo dos formulários.

## 1.4.52 — Bônus mensal e trimestral

- Publicação da versão 1.4.52 concluída em 27/12/2026.
- Validação local com Node 20.20.2 concluiu 303 testes internos e 30 de navegador em clone isolado.
- Planos de 30 e 90 dias aplicam benefício sem cobrança e consomem os créditos mais antigos primeiro.
- O aviso permanece programado enquanto houver saldo. A ficha mostra créditos ativos, justificativa financeira e confirmação da renovação pelo WhatsApp.

## 1.4.51 — Renovação por benefício

- Em 27/12/2026, validação Ubuntu concluída. Auditoria temporária de bloqueio ID 615 e deduplicação confirmadas. Envio único via Baileys registrado na fila 579 como `enviado`, ID `3EB04BA48CCB323C647BF5`. Sem reinício do PM2.

- Mercado Pago mantém relay opcional por `MERCADO_PAGO_RELAY_URL` e arquivo privado `MERCADO_PAGO_RELAY_SECRET_FILE`. A espera após 429 e a deduplicação de relatórios foram incorporadas da VM.
- Clientes com aviso de bônus programado e saldo positivo continuam no dashboard com indicação dos meses disponíveis. O contador de avisos exclui esses clientes.
- Avisos individuais, em lote e automáticos de 5, 2, 1 dia, vencimento, 1 hora e cobrança de vencidos são ignorados com auditoria.
- A renovação pré-seleciona Benefício / Bônus para esses clientes. A transação atualiza o vencimento, consome o saldo e registra o período sem cobrança como Bônus aplicado.
