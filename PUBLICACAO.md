# Publicação oficial — Julian Play

## 1.4.52 — Bônus mensal e trimestral

- Node 20.20.2 aprovou 303 testes internos e 30 de navegador em clone isolado de fontes idênticas. O comprovante DPAPI foi autenticado com os resultados das execuções separadas.
- Validar os períodos de 30 e 90 dias, consumo FIFO, histórico sem custo e confirmação pelo WhatsApp antes da publicação.

## 1.4.51 — Renovação por benefício

- Mercado Pago mantém relay opcional por `MERCADO_PAGO_RELAY_URL` e arquivo privado `MERCADO_PAGO_RELAY_SECRET_FILE`. A espera após 429 e a deduplicação de relatórios foram incorporadas da VM.
- Clientes com aviso de bônus programado e saldo positivo continuam no dashboard com indicação dos meses disponíveis. O contador de avisos exclui esses clientes.
- Avisos individuais, em lote e automáticos de 5, 2, 1 dia, vencimento, 1 hora e cobrança de vencidos são ignorados com auditoria.
- A renovação pré-seleciona Benefício / Bônus para esses clientes. A transação atualiza o vencimento, consome o saldo e registra o período sem cobrança como Bônus aplicado.


## 1.4.50 — Baileys

Integração do adaptador Baileys, proteção das sessões e regressões de digitação e fuso. Pareamento, digitação e entrega confirmados pelo titular em instância isolada. Node 20.20.2 aprovou 297 testes internos e 29 de navegador. Comprovante DPAPI válido para estas fontes. Sem reinício dos painéis nesta etapa.

## Candidato 1.4.49 — blindagem integrada

Integração sobre 4a355631. Node 20.20.2 aprovou 289 testes internos e 29 de navegador. Comprovante DPAPI gerado para estas fontes, válido por 48 horas.

Apresente cada comando manual em uma linha isolada iniciada por `Set-Location D:\julian-play;`. Após uma parada ou reversão incompleta, confira o estado esperado dos painéis no PM2 e nas portas antes de liberar outro deploy. O atualizador usa o estado inicial para decidir quais painéis iniciar ao final.

Antes de entregar comandos de commit, push ou deploy, execute `npm run test:entrega` no Node 20.20.2 até todos os testes internos e de navegador passarem sem erros. Confirme o novo comprovante DPAPI para as fontes atuais. Verifique também que os novos testes funcionam com segurança no Ubuntu da CI, incluindo proteção de plataforma para chamadas exclusivas do Windows. A aprovação local deve preceder a entrega dos comandos.

1. Confira versão em `package.json`, lockfile e referências da entrega. Após patch 100, incremente a versão intermediária e zere o patch. Atualize contexto e auditoria com comportamento, testes e pendências.
2. Confira `git status`, revise o diff e execute `git diff --check`. Valide a sintaxe dos arquivos alterados.
   No Windows, confirme que a regressão em `tests/recuperacao-admin.test.js` analisou os três scripts completos com `powershell.exe` 5.1. Uma validação apenas no PowerShell 7 não cobre o interpretador do deploy.
3. Confira se os novos arquivos de código e teste aparecem em `git ls-files` antes da validação. Use `git add -N -- <arquivos>` para incluí-los na lista sem preparar o conteúdo para commit. Use Node 20.20.2 e execute `npm run test:entrega`. A suíte instala dependências em área isolada e executa testes internos e de navegador. Em produção, use baixa prioridade para testes pesados, preservando os serviços.
4. Reutilize o comprovante DPAPI somente se íntegro, com menos de 48 horas e compatível com código, dependências e ambiente. O validador exige o mesmo usuário Windows. Se inválido ou vencido, repita a suíte sem ignorar falhas.
5. Gere o pacote limpo pelo fluxo oficial de entrega. Confira a ausência de `.git`, bancos, sessões, backups, credenciais e arquivos privados. Confira SHA-256 do ZIP e o manifesto assinado. Guarde o pacote em `entrega-cliente-local` fora do Git.
6. Faça commit dos arquivos revisados e push na `main`. Acompanhe `Validacao do Julian Play` até conclusão para o mesmo SHA. Não dispare manualmente se já estiver em execução ou aprovado. Não prossiga com falha ou cancelamento.
7. Use PowerShell como Administrador no servidor, com Node 20.20.2 no PATH. Se houver divergência entre os PIDs do PM2 e os ouvintes das portas, estabilize antes de prosseguir. Execute `D:\julian-play\deploy.ps1`. O fluxo valida `origin/main`, faz backup, atualiza, verifica prontidão e reverte em falha. Confira Mestre 9000, Admin 10001, WhatsApp e pacote oficial.
8. Preserve sessões no boot. Após `pm2 resurrect`, não reinicie Mestre/Admin imediatamente. Registre resultados confirmados e faça a conferência física pendente.

## Saída final obrigatória de publicação

Libere comandos somente após `npm run test:entrega` no Node 20.20.2 terminar sem erros e o DPAPI estar autenticado, vigente e compatível com as fontes. Inclua `PUBLICACAO.md` atualizado no commit da entrega.

Apresente os comandos PowerShell para execução manual em `D:\julian-play`, numerados nesta ordem, um por linha. Substitua os arquivos e a mensagem pelos valores reais da entrega. Confirme que a CI concluiu com sucesso antes do deploy.

1. Commit — `git add -- <arquivos>; if ($LASTEXITCODE -eq 0) { git commit -m "<mensagem>" }`
2. Push — `git push origin main`
3. Conferir CI — `gh run watch (gh run list --workflow validacao.yml --commit (git rev-parse HEAD) --limit 1 --json databaseId --jq '.[0].databaseId') --exit-status`
4. Deploy oficial — `& D:\julian-play\deploy.ps1`
5. Criação do ZIP de entrega — `& D:\julian-play\entrega-cliente-local\USO_INTERNO_NAO_ENVIAR\CRIAR-PACOTE-APP.ps1`

## Entrega isolada 1.4.48

Execute a validação e o commit no clone independente. Nos comandos manuais, após o prefixo padrão, use Set-Location no clone para commit, push e CI. No servidor, exija autorização explícita separada antes de qualquer alteração. Confira arquivos não rastreados que coincidam com os novos arquivos da entrega. Preserve-os fora do checkout antes do deploy autorizado. O comprovante DPAPI pertence ao clone e ao mesmo usuário. A cópia do comprovante para o validador do servidor exige autorização. O deploy verifica as fontes de origin/main e refaz os testes quando necessário. Consulte MIGRACAO-LINUX.md.
