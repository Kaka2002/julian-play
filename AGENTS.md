# Regras de desenvolvimento e entrega

Estas regras se aplicam a toda alteracao neste repositorio. O sistema possui duas formas de execucao que compartilham o mesmo codigo e ambas devem continuar funcionando.

## Continuidade entre sessoes

Antes de iniciar qualquer tarefa, leia tambem `CONTEXTO-PARA-CODEX.md`. Esse
arquivo registra arquitetura, estado operacional, migracoes, Cloudflare e
decisoes que precisam sobreviver ao historico local do Codex.

Depois de mudancas importantes de infraestrutura, arquitetura, entrega ou
operacao, atualize `CONTEXTO-PARA-CODEX.md`. Nunca grave nele senhas, tokens,
cookies, chaves ou outros segredos.

Toda alteracao funcional, correcao, refatoracao relevante, migracao ou mudanca
operacional deve ser documentada na mesma entrega, sem depender do historico
da conversa. Atualize obrigatoriamente:

- `CONTEXTO-PARA-CODEX.md`, com versao, comportamento, impacto nos perfis,
  preservacao de dados e cuidados operacionais;
- `AUDITORIA-MELHORIAS.md`, movendo ou acrescentando o item em Implementado,
  Parcial ou Pendente e registrando limitacoes conhecidas;
- `AGENTS.md`, somente quando a mudanca criar uma regra permanente de
  desenvolvimento, validacao, seguranca, operacao ou entrega.

Documentacao nunca deve conter senhas, tokens, cookies, chaves, dados pessoais
de clientes ou outros segredos.

## Ambientes suportados

### Servidor Windows / computador de produção atual

- Codigo publicado em `D:\julian-play` no computador `Julianelli-CP`.
- O Painel Mestre cria e administra instalacoes isoladas.
- Cada instalacao possui porta, banco, sessao do WhatsApp, processo PM2 e `DATA_DIR` proprios.
- O perfil e definido principalmente por `LICENSE_ROLE`, `LICENSE_CUSTOMER_NAME` e `JULIAN_PLAY_APP_NAME`.
- O deploy oficial e executado por `deploy.ps1` no servidor depois de publicar a versao validada na branch `main`.
- No boot do Windows, `start-pm2.ps1` deve manter cada processo que `pm2 resurrect` restaurar; iniciar pela configuracao somente o que estiver ausente. Nao apagar/reiniciar o administrador ou o Mestre logo apos o `resurrect`, pois duas inicializacoes consecutivas podem disputar a mesma sessao do WhatsApp.

### Instalacao local no computador do cliente

- A entrega oficial fica em `entrega-cliente-local\ENVIAR_AO_CLIENTE`.
- `julian-play-app.zip` deve ser gerado por `entrega-cliente-local\USO_INTERNO_NAO_ENVIAR\CRIAR-PACOTE-APP.ps1`.
- Instalacao e atualizacao usam `INSTALAR-PAINEL.ps1` e `ATUALIZAR-PAINEL.ps1` da pasta de entrega.
- Banco, configuracoes, backups e sessao do WhatsApp existentes devem ser preservados nas atualizacoes.
- O cliente nao recebe `.git`, bancos, sessoes do WhatsApp, backups, arquivos internos do servidor ou segredos.

## Regras para qualquer alteracao

- Versionamento: depois de atingir o patch 100, incrementar o numero intermediario e zerar o patch (por exemplo, 1.3.100 -> 1.4.0).

1. Identificar se a mudanca e compartilhada, exclusiva do Painel Mestre, exclusiva de uma instalacao administradora ou exclusiva de cliente comercial/local.
2. Nao usar a existencia de `LICENSE_CUSTOMER_NAME` como unica indicacao de permissao. Para diferenciar administrador e cliente, usar a regra central `instalacaoAdministrador()` quando aplicavel.
3. Manter dados de cada instalacao dentro do respectivo `DATA_DIR`/`DB_PATH`. Nunca fazer uma instalacao ler ou alterar o banco ou a sessao de outra.
4. Valores iniciais de uma instalacao nova nao podem sobrescrever valores ja gravados em `configuracoes`.
5. Alteracoes de interface condicionadas por perfil devem ter a mesma protecao na rota ou servico que executa a acao. Esconder somente o botao nao e suficiente.
6. Operacoes centralizadas no Painel Mestre nao devem ser duplicadas no painel administrador de clientes.
7. Nao alterar scripts de instalacao ou atualizacao sem confirmar que banco, `.wwebjs_auth`, backups, configuracao local e processos PM2 continuam preservados.
8. Nao colocar dados reais da JULIAN PLAY como padrao de novas instalacoes. Nome da empresa, imagens e dados PIX devem iniciar vazios para o cliente preencher.
9. Nao executar seed de demonstracao em instalacoes reais.
10. Nao incluir `entrega-cliente-local\ENVIAR_AO_CLIENTE.zip` ou `julian-play-app.zip` no Git. Esses arquivos sao artefatos gerados.
11. Registrar no contexto e na auditoria toda nova funcionalidade, correcao e
    refatoracao relevante na mesma alteracao de codigo.
12. Ao documentar, informar quais dos quatro perfis sao afetados, quais dados
    sao preservados, quais testes foram executados e se existe acao manual
    necessaria depois do deploy.
13. Preservar a resposta humanizada do WhatsApp: todo fluxo automático, inclusive o Assistente de gestão, deve manter o estado visual de “digitando…” durante a espera configurada. Para mensagens identificadas por LID, resolver o telefone real pela associação LID/telefone do WhatsApp Web; nunca usar o número interno do LID como telefone. Ao alterar esse fluxo, validar um comando comercial e um comando de gestão em aparelho real, além do teste de regressão.

## Validacao obrigatoria

Depois de alterar JavaScript:

```powershell
node --check caminho\arquivo-alterado.js
```

Depois de alterar PowerShell, validar o parse do arquivo. Antes da entrega, executar tambem:

```powershell
git diff --check
powershell -NoProfile -ExecutionPolicy Bypass -File .\entrega-cliente-local\USO_INTERNO_NAO_ENVIAR\CRIAR-PACOTE-APP.ps1
```

Quando a alteracao afetar configuracoes iniciais, validar usando um banco temporario novo e confirmar separadamente que configuracoes existentes continuam prevalecendo.

Quando a alteracao afetar perfil ou permissao, validar ao menos os cenarios:

- Painel Mestre;
- painel de clientes administrador;
- cliente comercial provisionado no servidor;
- instalacao local do cliente.

## Entrega obrigatoria ao concluir uma alteracao

### Sequencia operacional

Quando o deploy for acionado pelo servidor de produção, a sequência é: validar
localmente, fazer commit e push, executar o deploy assim que o código estiver
disponível, validar os dois painéis e gerar o pacote e o ZIP. Se uma validação
remota for acionada, acompanhe-a em paralelo. Se falhar, interrompa ou reverta a
atualização conforme o erro.

Sempre informar comandos prontos para:

1. revisar, adicionar somente os arquivos da mudanca, criar commit e fazer push para `origin main`;
2. atualizar manualmente a produção com `D:\julian-play\deploy.ps1`;
3. gerar ou recriar o pacote `ENVIAR_AO_CLIENTE` localmente;
4. gerar o ZIP externo da pasta para envio;
5. instalar uma nova copia local ou atualizar uma instalacao local existente, conforme o caso.

O `deploy.ps1` deve recriar o pacote de instalacao local no servidor depois de uma atualizacao bem-sucedida.

Antes do commit final, confirmar que codigo, versao, `CONTEXTO-PARA-CODEX.md` e
`AUDITORIA-MELHORIAS.md` descrevem a mesma entrega. Antes do push para `main`,
valide localmente o candidato exato com `npm run test:entrega`, usando a mesma
versao principal do Node declarada no workflow. A suite completa do GitHub
`Validacao do Julian Play` e manual (`workflow_dispatch`). Quando acionada,
acompanhe ate o resultado final. Se a API estiver indisponivel ou limitada,
informe que a confirmacao remota ficou pendente.

14. A integracao Lume Player e opt-in por configuracao privada no DATA_DIR da instalacao administradora. Nunca incluir .lume-whatsapp.json ou .lume-whatsapp-envios em Git ou pacotes, nem habilitar em clientes comerciais. Validar com servico simulado; envios reais somente para destinatarios autorizados.

15. Desenvolver e criar arquivos auxiliares do Julian Play em D:\julian-play. Usar .codex para rascunhos locais que nao devem integrar Git nem pacotes. Nao criar novas copias de desenvolvimento no C:. Manter dados e chaves privadas nos DATA_DIR isolados, fora dos artefatos de entrega.

16. Antes de fornecer comandos de commit, push e deploy de uma entrega, executar a suite interna completa e a suite de navegador, corrigir falhas e gerar/conferir pacote e ZIP. Informar os resultados efetivos; testes direcionados nao substituem essa validacao de entrega. A validacao candidata do deploy permanece obrigatoria: pode reutilizar somente comprovante local integro, vigente e correspondente ao codigo candidato, dependencias e Node. Ausencia ou divergencia exige os testes normais, sem flag manual para ignorar falhas.

17. Para registrar aprovacao reutilizavel, usar npm run test:entrega. Ele instala dependencias e executa as suites completas em copia isolada no D:, verifica que as fontes nao mudaram e protege o comprovante com DPAPI do Windows por 48 horas. Nao versionar/distribuir .codex/validacoes; nao emitir comprovantes manualmente a partir de testes parciais ou de logs antigos. O deploy mantem preparo isolado, sintaxe, backup, preservacao de dados, prontidao e rollback.

18. Assinaturas diferentes podem compartilhar o WhatsApp do responsavel. Preservar contratos, acessos, pagamentos e vencimentos separados. Reconhecimento de vinculo deve ser manual, auditado e reversivel; nao ocultar coincidencias de MAC. Comprovantes por telefone ambiguo exigem identificacao explicita de uma assinatura pertencente ao mesmo contato, sem escolher o cadastro mais recente automaticamente.

19. Ao validar no mesmo Windows que hospeda producao, executar testes pesados em prioridade reduzida e acompanhar a resposta real do painel. Em degradacao persistente, interromper somente a arvore isolada de testes e preservar a producao; nao reiniciar servicos nem distribuir fontes sem a aprovacao integral obrigatoria. Relatar interferencias observadas sem afirmar causalidade apenas por coincidencia temporal.

20. Comprovantes manuais devem pertencer ao pagamento e ao cliente indicados, permanecer privados no DATA_DIR/DB_PATH e acompanhar backups. Anexar/remover nao altera valores, contratos, vencimentos ou envios. Validar conteudo, limites, sessao e CSRF; preservar bytes originais, idempotencia, auditoria e limpeza na anonimizacao. Nunca incluir comprovantes reais em Git, logs, pacotes ou fixtures.

21. Conector Aura/Sigma deve respeitar o contrato de revenda e escopos minimos, manter token no cofre da instalacao e nunca enviar renovacao pela API REST generica. A etapa de consulta nao pode habilitar escritas; criacao/renovacao futuras exigem vinculo por ID, reconciliacao apos timeout e homologacao explicita de pacote, telas, vencimento e creditos antes de automacao. Testes reais somente em assinatura identificada e autorizada pelo operador.

22. Campanhas de indicacao exigem edicao e validade explicitas. Prazo e campanha vigente devem ser verificados no backend para cadastro, credito, envio e retomada. Encerrar apuracao nao remove bonus ja conquistado; indicacoes/pagamentos de edicoes anteriores nao podem alimentar outra. Disparo deve reservar persistentemente um celular normalizado por edicao e nao repetir envio incerto. Historico deve guardar regra/meses/edicao reais, sem inventar origem de registros legados.

23. Mídia recebida no WhatsApp não é comprovante por si só. Registrar cobrança somente para JPG/PNG/PDF com legenda explícita de PIX/comprovante ou a escolha `assinatura <id>` solicitada para distinguir contratos; mídia de suporte com legenda deve continuar no atendimento normal e mídia sem legenda deve ser ignorada.
