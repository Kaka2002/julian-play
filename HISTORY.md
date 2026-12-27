# Histórico do Julian Play

## 1.4.51 — Renovação por benefício

- Mercado Pago mantém relay opcional por `MERCADO_PAGO_RELAY_URL` e arquivo privado `MERCADO_PAGO_RELAY_SECRET_FILE`. A espera após 429 e a deduplicação de relatórios foram incorporadas da VM.
- Clientes com aviso de bônus programado e saldo positivo continuam no dashboard com indicação dos meses disponíveis. O contador de avisos exclui esses clientes.
- Avisos individuais, em lote e automáticos de 5, 2, 1 dia, vencimento, 1 hora e cobrança de vencidos são ignorados com auditoria.
- A renovação pré-seleciona Benefício / Bônus para esses clientes. A transação atualiza o vencimento, consome o saldo e registra o período sem cobrança como Bônus aplicado.
