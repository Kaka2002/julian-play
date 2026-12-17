const fs=require('fs'); const os=require('os'); const path=require('path'); const {spawnSync}=require('child_process'); const test=require('node:test'); const assert=require('node:assert/strict');
const {criarAmbiente,executarIsolado,removerAmbiente,repoRoot}=require('./helpers/isolated');

test('trava de processo substitui PID reutilizado e protege a instancia ativa',()=>{
 const pasta=fs.mkdtempSync(path.join(os.tmpdir(),'julian-trava-processo-'));const arquivo=path.join(pasta,'.julian-play-admin.pid');
 try{
  const {criarGerenciadorTravaProcesso}=require('../services/travaProcessoService');
  fs.writeFileSync(arquivo,'13188');
  const reaproveitado=criarGerenciadorTravaProcesso({caminho:arquivo,instancia:'julian-play-admin',pidAtual:50000,inicioAtualMs:Date.parse('2026-08-05T12:00:00.000Z'),execucaoId:'execucao-atual',plataforma:'win32',processoExisteFn:()=>true,consultarProcessoFn:()=>({nome:'KAPSService',iniciadoEm:'2026-08-05T10:00:00.000Z'})});
  const adquirido=reaproveitado.adquirir();assert.equal(adquirido.adquirida,true);assert.equal(adquirido.substituiuObsoleta,true);
  let atual=JSON.parse(fs.readFileSync(arquivo,'utf8'));assert.equal(atual.pid,50000);assert.equal(atual.execucaoId,'execucao-atual');assert.equal(reaproveitado.liberar(),true);

  fs.writeFileSync(arquivo,`${JSON.stringify({versao:2,pid:60000,instancia:'julian-play-admin',iniciadoEm:'2026-08-05T11:59:55.000Z',execucaoId:'execucao-ativa'})}\n`);
  const bloqueado=criarGerenciadorTravaProcesso({caminho:arquivo,instancia:'julian-play-admin',pidAtual:50001,inicioAtualMs:Date.parse('2026-08-05T12:00:01.000Z'),execucaoId:'execucao-nova',plataforma:'win32',processoExisteFn:()=>true,consultarProcessoFn:()=>({nome:'node',iniciadoEm:'2026-08-05T11:59:55.000Z'})});
  assert.equal(bloqueado.adquirir().adquirida,false);assert.equal(JSON.parse(fs.readFileSync(arquivo,'utf8')).execucaoId,'execucao-ativa');

  const outroNode=criarGerenciadorTravaProcesso({caminho:arquivo,instancia:'julian-play-admin',pidAtual:50002,inicioAtualMs:Date.parse('2026-08-05T12:00:02.000Z'),execucaoId:'execucao-apos-reuso',plataforma:'win32',processoExisteFn:()=>true,consultarProcessoFn:()=>({nome:'node',iniciadoEm:'2026-08-05T10:00:00.000Z'})});
  assert.equal(outroNode.adquirir().adquirida,true);atual=JSON.parse(fs.readFileSync(arquivo,'utf8'));assert.equal(atual.pid,50002);assert.equal(atual.execucaoId,'execucao-apos-reuso');assert.equal(outroNode.liberar(),true);

  fs.writeFileSync(arquivo,`${JSON.stringify({versao:2,pid:60001,instancia:'julian-play-admin',iniciadoEm:'2026-08-05T11:59:55.000Z',execucaoId:'execucao-em-encerramento'})}\n`);
  let relogio=0;let consultas=0;
  const aguardandoTroca=criarGerenciadorTravaProcesso({caminho:arquivo,instancia:'julian-play-admin',pidAtual:50003,inicioAtualMs:Date.parse('2026-08-05T12:00:03.000Z'),execucaoId:'execucao-depois-da-troca',plataforma:'win32',processoExisteFn:()=>++consultas<2,consultarProcessoFn:()=>({nome:'node',iniciadoEm:'2026-08-05T11:59:55.000Z'}),agoraFn:()=>relogio,pausarFn:ms=>{relogio+=ms}});
  const aposTroca=aguardandoTroca.adquirir({tempoEsperaMs:100,intervaloEsperaMs:20});assert.equal(aposTroca.adquirida,true);assert.equal(aposTroca.aguardouMs,20);atual=JSON.parse(fs.readFileSync(arquivo,'utf8'));assert.equal(atual.execucaoId,'execucao-depois-da-troca');assert.equal(aguardandoTroca.liberar(),true);
 }finally{fs.rmSync(pasta,{recursive:true,force:true});}
});

test('backup e restauracao recuperam o banco anterior',()=>{
 const ambiente=criarAmbiente();
 try{
  const criado=executarIsolado(`(async()=>{const c=require('./services/configuracoesPainel');const m=require('./services/manutencao');const db=require('./database/sqlite');await c.salvarConfiguracao('nomeEmpresaRobo','Antes');const b=await m.criarBackupManual();await c.salvarConfiguracao('nomeEmpresaRobo','Depois');process.stdout.write(b.nome);db.close()})().catch(e=>{console.error(e);process.exit(1)})`,{ambiente});
  const caminhoManifesto=path.join(ambiente.backupDir,`${criado.stdout}.json`);assert.ok(fs.existsSync(caminhoManifesto));const manifesto=JSON.parse(fs.readFileSync(caminhoManifesto,'utf8'));assert.equal(manifesto.integridade,'ok');assert.equal(manifesto.restauracaoTeste,'aprovada');assert.match(manifesto.hashSha256,/^[a-f0-9]{64}$/);assert.ok(manifesto.tamanho>0);
  const exportado=executarIsolado(`(async()=>{const m=require('./services/manutencao');const db=require('./database/sqlite');const a=await m.exportarBackupCriptografado(${JSON.stringify(criado.stdout)},'senha-forte-teste');process.stdout.write(a);db.close()})().catch(e=>{console.error(e);process.exit(1)})`,{ambiente});const bufferCriptografado=fs.readFileSync(exportado.stdout);assert.equal(bufferCriptografado.subarray(0,8).toString(),'JPLAYBK2');assert.equal(bufferCriptografado.includes(Buffer.from('SQLite format 3')),false);
  const restaurado=executarIsolado(`(async()=>{const m=require('./services/manutencao');const db=require('./database/sqlite');process.stdout.write(JSON.stringify(await m.restaurarBackup(${JSON.stringify(criado.stdout)})));db.close()})().catch(e=>{console.error(e);process.exit(1)})`,{ambiente});
  assert.equal(JSON.parse(restaurado.stdout).restaurado,criado.stdout);
  const verificado=executarIsolado(`(async()=>{const c=require('./services/configuracoesPainel');const db=require('./database/sqlite');process.stdout.write((await c.obterConfiguracoes()).nomeEmpresaRobo);db.close()})().catch(e=>{console.error(e);process.exit(1)})`,{ambiente});
  assert.equal(verificado.stdout,'Antes');
 }finally{removerAmbiente(ambiente)}
});

test('atualizacao local preserva banco, WhatsApp, backups e configuracao',()=>{
 const atualizar=fs.readFileSync(path.join(repoRoot,'entrega-cliente-local','ENVIAR_AO_CLIENTE','ATUALIZAR-PAINEL.ps1'),'utf8');
 const instalar=fs.readFileSync(path.join(repoRoot,'install-windows.ps1'),'utf8');
 for(const item of ['clientes.db','.wwebjs_auth','.wwebjs_cache','backups'])assert.match(atualizar,new RegExp(item.replace('.', '\\.'),'i'));
 assert.match(atualizar,/Preservando configuracao local/i);
 assert.match(atualizar,/Get-FileHash[\s\S]*SHA256/i);
 assert.match(atualizar,/function AguardarPainelPronto[\s\S]*\/ready[\s\S]*Invoke-RestMethod/);
 assert.match(atualizar,/AguardarPainelPronto -porta \$Porta[\s\S]*Start-Process \$urlPainel/);
 assert.match(atualizar,/tempoMaximoSegundos = 120/);
 const paradaLocal=atualizar.match(/function PararPm2Local[\s\S]*?\r?\n}/)?.[0]||'';
 assert.match(paradaLocal,/\('stop', \$nomeProcesso\)/);
 assert.match(paradaLocal,/\('delete', \$nomeProcesso\)/);
 assert.doesNotMatch(paradaLocal,/\('save'|\('kill'/);
 assert.match(instalar,/Get-ScheduledTask[\s\S]*preservarTarefaExistente[\s\S]*outra instalacao valida e foi preservada/);
 assert.match(instalar,/installMode -eq 'local'[\s\S]*processosPausados = @\(\$NomeProcesso\)[\s\S]*Parando as instalacoes Julian Play/);
 const linhaMaster=instalar.indexOf("AdicionarProcessoJulian $nomes 'julian-master'"); const condicao=instalar.indexOf('if (Test-Path -LiteralPath $arquivoMaster)');
 assert.ok(linhaMaster>condicao,'julian-master somente deve ser incluido dentro da configuracao master');
});

test('pacote local exclui a configuracao privada do Painel Mestre',()=>{
 const gerador=fs.readFileSync(path.join(repoRoot,'entrega-cliente-local','USO_INTERNO_NAO_ENVIAR','CRIAR-PACOTE-APP.ps1'),'utf8');
 assert.match(gerador,/\.julian-master-install\.json/);
 assert.match(gerador,/\$pastasIgnoradas[\s\S]*\.julian-master-install\.json/);
});

test('Git e pacote excluem arquivos auxiliares de transações SQLite', () => {
    const ignorados = fs.readFileSync(path.join(repoRoot, '.gitignore'), 'utf8').split(/\r?\n/);
    const gerador = fs.readFileSync(path.join(repoRoot, 'entrega-cliente-local', 'USO_INTERNO_NAO_ENVIAR', 'CRIAR-PACOTE-APP.ps1'), 'utf8');
    const regras = Array.from(gerador.matchAll(/if \(\$nome -match '([^']+)'\) \{ return \$true \}/g), m => new RegExp(m[1], 'i'));
    for (const sufixo of ['-wal', '-shm', '-journal']) {
        assert.ok(ignorados.includes('*' + sufixo));
        assert.ok(regras.some(regra => regra.test('clientes.db' + sufixo)));
    }
});

test('pacote local exclui temporarios de desenvolvimento',()=>{
 const gerador=fs.readFileSync(path.join(repoRoot,'entrega-cliente-local','USO_INTERNO_NAO_ENVIAR','CRIAR-PACOTE-APP.ps1'),'utf8');
 assert.match(gerador,/\$pastasIgnoradas[\s\S]*\.tools/);
});
test('artefato externo de entrega tem nome fixo e nao acumula ZIPs',()=>{
 const ignorados=fs.readFileSync(path.join(repoRoot,'.gitignore'),'utf8');
 const deploy=fs.readFileSync(path.join(repoRoot,'deploy.ps1'),'utf8');
 const gerador=fs.readFileSync(path.join(repoRoot,'entrega-cliente-local','USO_INTERNO_NAO_ENVIAR','GERAR-ARTEFATOS-ENTREGA.ps1'),'utf8');
 assert.match(ignorados,/entrega-cliente-local\/\*\*\/\*\.zip/);
 assert.doesNotMatch(deploy,/GERAR-ARTEFATOS-ENTREGA\.ps1/);
 assert.match(gerador,/ENVIAR_AO_CLIENTE\.zip/);
 assert.match(gerador,/Get-FileHash[^\n]+SHA256/);
 assert.match(gerador,/JULIAN-PLAY-\*\.zip/);
 assert.match(gerador,/ENVIAR_AO_CLIENTE-v\*\.zip/);
 assert.doesNotMatch(gerador,/Select-Object -Skip \$Retencao/);
});

test('GitHub Actions valida o projeto sob demanda sem acessar o VPS encerrado',()=>{
 const legado=path.join(repoRoot,'.github','workflows','deploy-vps.yml');
 const workflow=fs.readFileSync(path.join(repoRoot,'.github','workflows','validacao.yml'),'utf8');
 assert.equal(fs.existsSync(legado),false);
 assert.match(workflow,/^  push:\r?\n    branches:\r?\n      - main\r?$/m);
 assert.doesNotMatch(workflow,/^  pull_request:/m);
 assert.match(workflow,/CRIAR-PACOTE-APP\.ps1[\s\S]*test:pacote-limpo/);
 assert.match(workflow,/workflow_dispatch:/);
 assert.match(workflow,/runs-on:\s*windows-latest/);
 assert.match(workflow,/npm ci/);
 assert.match(workflow,/run:\s*npm test/);
 assert.match(workflow,/npm run test:e2e/);
 assert.match(workflow,/npm run test:pacote-limpo/);
 assert.doesNotMatch(workflow,/VPS_HOST|VPS_USER|VPS_SSH_KEY|ssh\s|deploy\.ps1/i);
});

test('monitoramento publico permanece desativado',()=>{
 const workflow=path.join(repoRoot,'.github','workflows','monitoramento-publico.yml');
 assert.equal(fs.existsSync(workflow),false);
});

test('deploy prepara e testa a versao antes da parada e possui rollback automatico',()=>{
 const atualizar=fs.readFileSync(path.join(repoRoot,'update-windows.ps1'),'utf8');
 const deploy=fs.readFileSync(path.join(repoRoot,'deploy.ps1'),'utf8');
 const normalizador=path.join(repoRoot,'scripts','normalizar-pm2-jlist.js');
 const indicePreparar=atualizar.indexOf('$pastaRelease = PrepararRelease');
 const indicePrepararSeguro=atualizar.indexOf('$resultadoPreparacao = @(PrepararRelease');
 const indiceParar=atualizar.indexOf("Etapa 'Parando somente os processos que estavam online'");
 assert.equal(indicePreparar,-1,'o retorno da preparacao nao pode ser atribuido diretamente sem validacao');
 assert.ok(indicePrepararSeguro>=0&&indiceParar>indicePrepararSeguro,'a versao candidata deve ser aprovada antes de parar producao');
 assert.match(atualizar,/& \$Comando\.Source @Argumentos \| Out-Host[\s\S]*\$codigoSaida = \$LASTEXITCODE/);
 assert.match(atualizar,/Select-Object -Last 1/);
 assert.match(atualizar,/A preparacao nao devolveu uma pasta de release valida/);
 assert.match(atualizar,/julian-play-release-\*/);
 assert.match(atualizar,/\$dependenciasAlteradas = -not \$PularDependencias/);
 assert.doesNotMatch(atualizar,/git\.Source diff[\s\S]*package\.json package-lock\.json/);
 assert.match(atualizar,/Argumentos\s+@\('ci',\s*'--omit=dev'\)/);
 assert.match(atualizar,/Argumentos\s+@\('test'\)/);
 assert.match(atualizar,/estavaOnline/);
 assert.match(atualizar,/Invoke-RestMethod[^\n]+\/ready/);
 assert.match(atualizar,/reset', '--hard', \$commitAntesAtualizacao/);
 assert.match(atualizar,/node_modules-rejeitado/);
 assert.match(atualizar,/Rollback confirmado/);
 assert.match(atualizar,/PM2_HOME[\s\S]*\.pm2/);
 assert.match(atualizar,/configMaster\.dataDir[\s\S]*master\.db/);
 assert.match(atualizar,/verificar-banco-sqlite\.js/);
 assert.match(atualizar,/CalcularSha256Arquivo/);
 assert.match(atualizar,/normalizar-pm2-jlist\.js/);
 assert.match(atualizar,/TempoMaximoSegundos = 45/);
 assert.match(atualizar,/Banco ainda esta sendo liberado/);
 assert.match(atualizar,/EncerrarNodeOrfaoNaPortaDaInstalacao/);
 assert.match(atualizar,/Get-NetTCPConnection -State Listen -LocalPort \$porta/);
 assert.match(atualizar,/Solicitando parada de \$nomeProcesso no PM2 antes do backup/);
 assert.match(atualizar,/\$pm2\.Source stop \$nomeProcesso/);
 assert.match(atualizar,/Encerrando Node orfao/);
 assert.match(atualizar,/\$estadoPrincipal\.porta = \$portaInstalacao/);
 assert.doesNotMatch(atualizar,/\$estadoPrincipal\.port = \$portaInstalacao/);
 assert.match(atualizar,/ObterListaPm2 \$pm2 \$node/);
 assert.match(atualizar,/Porta nao identificada antes de parar producao/);
 assert.match(atualizar,/recriando pela configuracao do projeto/);
 assert.match(atualizar,/ConcluirParadaJulian \$estado[\s\S]*ConfirmarParadaJulian \$pm2 \$node \$estadosAntes[\s\S]*Etapa 'Criando backups/);
 assert.match(atualizar,/WaitForExit\(\$restante\)/);
 assert.match(atualizar,/\| Out-Null/);
 assert.ok(fs.existsSync(normalizador));
 const selecaoProcessos=atualizar.match(/function ObterProcessosJulian[\s\S]*?return @\(\$nomes\)\r?\n}/)?.[0]||'';
 assert.match(selecaoProcessos,/AdicionarProcessoJulian \$nomes \$nomePrincipal/);
 assert.match(selecaoProcessos,/julian-play-admin/);
 assert.match(selecaoProcessos,/julian-play-cliente/);
 assert.match(selecaoProcessos,/configMaster\.clientsDir/);
 assert.doesNotMatch(selecaoProcessos,/Where-Object \{ \$_\.name -like 'julian-\*' \}/);
 assert.match(atualizar,/restart \$estado\.nome \| Out-Null\r?\n/);
 assert.doesNotMatch(atualizar,/restart \$estado\.nome --update-env/);
 assert.doesNotMatch(atualizar,/\$env:JULIAN_PLAY_DATA_DIR = \$PastaDados/);
 const iniciar=atualizar.match(/function IniciarProcessosAnteriores[\s\S]*?\r?\n}/)?.[0]||'';
 assert.match(iniciar,/nome -notin \$ProcessosParaManterParados/);
 assert.doesNotMatch(iniciar,/stop \$processo/);
 assert.match(deploy,/update-windows\.ps1/);
 assert.match(deploy,/pm2\.cmd/);
 assert.match(deploy,/jlist --silent/);
 assert.match(deploy,/PowerShell como Administrador/);
 assert.doesNotMatch(deploy,/git\.Source pull|npm\s+ci/);
});

test('lista do PM2 aceita chaves de ambiente que diferem somente por maiusculas',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-pm2-json-'));
 try{
  const entrada=path.join(raiz,'jlist.json');
  fs.writeFileSync(entrada,JSON.stringify([
   {
    name:'julian-play-admin',
    username:'minusculo',
    USERNAME:'maiusculo',
    pm2_env:{status:'online',PORT:'10001',segredo:'nao-exportar',env:{PORT:'9999'}}
   },
   {
    name:'julian-master',
    pm2_env:{status:'online',PORT:'9999',MASTER_PORT:'9000',MASTER_SESSION_SECRET:'nao-exportar'}
   }
  ]));
  const resultado=spawnSync(process.execPath,[path.join(repoRoot,'scripts','normalizar-pm2-jlist.js'),entrada],{encoding:'utf8'});
  assert.equal(resultado.status,0,resultado.stderr||resultado.stdout);
  assert.deepEqual(JSON.parse(resultado.stdout),[
   {name:'julian-play-admin',pm2_env:{status:'online',PORT:'10001'}},
   {name:'julian-master',pm2_env:{status:'online',PORT:'9000'}}
  ]);
  assert.doesNotMatch(resultado.stdout,/username|maiusculo|segredo|nao-exportar/);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('executor do deploy mostra stdout sem mistura-lo ao retorno da funcao',()=>{
 const fonte=fs.readFileSync(path.join(repoRoot,'update-windows.ps1'),'utf8');
 const funcao=fonte.match(/function ExecutarComando[\s\S]*?\r?\n}/)?.[0]||'';
 assert.match(funcao,/\| Out-Host/);
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-deploy-output-'));
 try{
  const script=path.join(raiz,'validar.ps1');
  fs.writeFileSync(script,`${funcao}\r\n$ErrorActionPreference='Stop'\r\n$cmd=Get-Command cmd.exe\r\n$retorno=@(ExecutarComando -Comando $cmd -Argumentos @('/d','/c','echo saida-visivel') -MensagemErro 'falhou')\r\nif($retorno.Count -ne 0){throw 'A saida do comando escapou pelo pipeline.'}\r\n$detectouFalha=$false\r\ntry{ExecutarComando -Comando $cmd -Argumentos @('/d','/c','exit 7') -MensagemErro 'falha-esperada'}catch{if($_.Exception.Message -match 'Codigo 7'){$detectouFalha=$true}else{throw}}\r\nif(-not $detectouFalha){throw 'O codigo de saida nativo foi perdido.'}\r\nWrite-Output 'retorno-limpo'\r\n`);
  const resultado=spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',script],{encoding:'utf8'});
  assert.equal(resultado.status,0,resultado.stderr||resultado.stdout);
  assert.match(resultado.stdout,/saida-visivel/);
  assert.match(resultado.stdout,/retorno-limpo/);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('PM2 aguarda prontidao e encerra processos por mensagem no Windows',()=>{
 const bot=fs.readFileSync(path.join(repoRoot,'bot.js'),'utf8');
 const mestre=fs.readFileSync(path.join(repoRoot,'master','app.js'),'utf8');
 const ecossistema=fs.readFileSync(path.join(repoRoot,'ecosystem.config.js'),'utf8');
 const ecossistemaMestre=fs.readFileSync(path.join(repoRoot,'master','ecosystem.config.js'),'utf8');
 for(const configuracao of [ecossistema,ecossistemaMestre]){
  assert.match(configuracao,/wait_ready:\s*true/);
  assert.match(configuracao,/shutdown_with_message:\s*true/);
  assert.match(configuracao,/min_uptime/);
  assert.match(configuracao,/max_restarts/);
 }
 for(const aplicacao of [bot,mestre]){
  assert.match(aplicacao,/process\.send\('ready'\)/);
  assert.match(aplicacao,/mensagem === 'shutdown'/);
 }
 assert.match(bot,/bancoAplicacao\.encerrar\(\)/);
 assert.match(mestre,/masterDb\.encerrar\(\)/);
});

test('inicializacao PM2 mantém processos restaurados e recupera ausentes sem iniciar AMPLAYTV',()=>{
    const script=fs.readFileSync(path.join(repoRoot,'start-pm2.ps1'),'utf8');
    assert.match(script,/pm2\.Source resurrect/);
    assert.match(script,/\.julian-play-install\.json/);
    assert.match(script,/IniciarProcessoPm2SeNecessario/);
    assert.match(script,/TestarProcessoPm2Online/);
    assert.match(script,/ja foi restaurado pelo PM2; mantendo a instancia ativa/);
    assert.doesNotMatch(script,/pm2\.Source delete \$Nome/);
    assert.match(script,/start \$ArquivoEcossistema --only \$Nome --update-env/);
    assert.match(script,/julian-play-admin/);
    assert.match(script,/\.julian-master-install\.json/);
    assert.match(script,/master\\ecosystem\.config\.js/);
    assert.match(script,/save --force/);
    assert.doesNotMatch(script,/julian-amplaytv/);
});
test('configuracao registrada vence DATA_DIR herdado pelo PM2',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-instalacao-runtime-'));
 try{
  const dadosRegistrados=path.join(raiz,'dados-registrados');
  fs.writeFileSync(path.join(raiz,'.julian-play-install.json'),JSON.stringify({appName:'julian-play-admin',port:10001,dataDir:dadosRegistrados,installMode:'server'}));
  const runtime=require('../config/instalacaoRuntime');
  const env={DATA_DIR:path.join(raiz,'dados-errados'),JULIAN_PLAY_DATA_DIR:path.join(raiz,'dados-errados'),PORT:'9000'};
  const resolvida=runtime.aplicarDiretorioRegistrado({appDir:raiz,env});
  assert.equal(resolvida.appName,'julian-play-admin');
  assert.equal(resolvida.port,'10001');
  assert.equal(resolvida.dataDir,dadosRegistrados);
  assert.equal(resolvida.conflitoDataDir,true);
  assert.equal(env.DATA_DIR,dadosRegistrados);
  assert.equal(env.JULIAN_PLAY_DATA_DIR,dadosRegistrados);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('processo PM2 de outra instalacao nao herda DATA_DIR do arquivo raiz',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-play-instalacao-isolada-'));
 try{
  fs.writeFileSync(path.join(raiz,'.julian-play-install.json'),JSON.stringify({appName:'julian-play-admin',port:10001,dataDir:path.join(raiz,'admin')}));
  const runtime=require('../config/instalacaoRuntime');
  const dadosCliente=path.join(raiz,'cliente-local');
  const resolvida=runtime.resolverConfiguracaoInstalacao({appDir:raiz,env:{JULIAN_PLAY_APP_NAME:'julian-play-cliente',DATA_DIR:dadosCliente,PORT:'10000'}});
  assert.equal(resolvida.appName,'julian-play-cliente');
  assert.equal(resolvida.dataDir,dadosCliente);
  assert.equal(resolvida.port,'10000');
  assert.equal(resolvida.registroPertenceAoProcesso,false);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('chave do cofre fica persistida no DATA_DIR e nao depende de troca do token de licenca',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-play-cofre-'));
 try{
  const runtime=require('../config/instalacaoRuntime');
  const primeira=runtime.obterChaveCofrePersistente({dataDir:raiz,env:{LICENSE_ADMIN_TOKEN:'token-legado'}});
  const segunda=runtime.obterChaveCofrePersistente({dataDir:raiz,env:{LICENSE_ADMIN_TOKEN:'token-renovado'}});
  assert.equal(primeira,'token-legado');
  assert.equal(segunda,'token-legado');
  assert.ok(fs.existsSync(runtime.caminhoChaveCofre(raiz)));
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('chave herdada do ambiente do PM2 e gravada no cofre na primeira inicializacao',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-play-cofre-pm2-'));
 try{
  const runtime=require('../config/instalacaoRuntime');
  const chave=runtime.obterChaveCofrePersistente({dataDir:raiz,env:{JULIAN_SECRET_KEY:'chave-herdada-do-pm2'}});
  assert.equal(chave,'chave-herdada-do-pm2');
  assert.equal(JSON.parse(fs.readFileSync(path.join(raiz,'.julian-play-cofre.json'),'utf8')).chaveCofre,chave);
 }finally{fs.rmSync(raiz,{recursive:true,force:true});}
});

test('migracao servidor para local preserva instalacao independente e exige corte confirmado',()=>{
 const exportar=fs.readFileSync(path.join(repoRoot,'scripts','migracao-servidor-local','1-EXPORTAR-NO-SERVIDOR.ps1'),'utf8');
 const importar=fs.readFileSync(path.join(repoRoot,'scripts','migracao-servidor-local','2-IMPORTAR-NESTE-COMPUTADOR.ps1'),'utf8');
 const exportarAmbiente=fs.readFileSync(path.join(repoRoot,'scripts','migracao-servidor-local','3-EXPORTAR-AMBIENTE-SEGURO-NO-SERVIDOR.ps1'),'utf8');
 const exportarAmplay=fs.readFileSync(path.join(repoRoot,'scripts','migracao-servidor-local','4-EXPORTAR-AMPLAYTV-PARADA-NO-SERVIDOR.ps1'),'utf8');
 const importarAmplay=fs.readFileSync(path.join(repoRoot,'scripts','migracao-servidor-local','5-IMPORTAR-AMPLAYTV-PARADA-NESTE-COMPUTADOR.ps1'),'utf8');
 assert.match(exportar,/pm2\.cmd[\s\S]*stop[\s\S]*julian-play/);
 assert.match(exportar,/\.wwebjs_auth/);
 assert.match(exportar,/'assets'/);
 assert.match(exportar,/avisos-fora-horario\.json/);
 assert.match(exportar,/'migrations'/);
 assert.match(exportar,/clientes_backup_antes_manutencao\.db/);
 assert.match(exportar,/LastWriteTime = \$agora/);
 assert.match(exportar,/tar\.exe -a -c -f/);
 assert.match(exportar,/Get-FileHash[\s\S]*SHA256/);
 assert.match(exportar,/not \$exportacaoConcluida[\s\S]*religados automaticamente/);
 assert.match(importar,/ConfirmarServidorParado/);
 assert.match(importar,/GetFullPath\(\$DadosAdministrador\)[\s\S]*C:\\JulianPlay\\dados/);
 assert.match(importar,/D:\\JulianPlayDados\\admin/);
 assert.match(importar,/D:\\MigracaoJulianPlay\\Temporario/);
 assert.match(importar,/PRAGMA quick_check/);
 assert.match(importar,/Nome reconstruido pelo SHA-256/);
 assert.match(importar,/HashSet\[string\]/);
 assert.match(importar,/ExecutarPm2Opcional/);
 assert.match(importar,/cmd\.exe \/d \/c/);
 assert.match(importar,/AmbienteSeguro/);
 assert.match(importar,/JULIAN_SECRET_KEY/);
 assert.match(importar,/MASTER_PASSWORD_HASH/);
 assert.match(importar,/PANEL_TOTP_SECRET/);
 assert.match(importar,/O ambiente seguro deve ficar fora do repositorio/);
 assert.match(importar,/LimparAmbienteSeguro/);
 assert.match(importar,/adaptar-cadastro-local\.js/);
 assert.match(importar,/julian-play-admin/);
 assert.match(importar,/'assets','database','migrations'/);
 assert.match(exportarAmbiente,/dump\.pm2/);
 assert.match(exportarAmbiente,/LICENSE_ADMIN_TOKEN/);
 assert.match(exportarAmbiente,/MASTER_PASSWORD_HASH/);
 assert.doesNotMatch(exportarAmbiente,/Write-Host\s+\$json/);
 assert.match(importar,/ExecutarPm2Opcional 'stop' 'julian-amplaytv'/);
 assert.match(exportarAmplay,/ConfirmarParada/);
 assert.match(exportarAmplay,/pm2\.cmd pid/);
 assert.match(exportarAmplay,/Get-NetTCPConnection/);
 assert.match(exportarAmplay,/\.wwebjs_cache/);
 assert.match(exportarAmplay,/Get-FileHash/);
 assert.match(exportarAmplay,/tar\.exe/);
 assert.doesNotMatch(exportarAmplay,/pm2\.cmd start/);
 assert.match(importarAmplay,/ConfirmarOrigemParada/);
 assert.match(importarAmplay,/D:\\JulianPlayDados\\clientes\\amplaytv/);
 assert.match(importarAmplay,/processoConfirmadoParado/);
 assert.match(importarAmplay,/JULIAN_SECRET_KEY/);
 assert.match(importarAmplay,/LICENSE_ADMIN_TOKEN como chave legada do cofre/);
 assert.match(importarAmplay,/materialCofre/);
 assert.match(importarAmplay,/adaptar-cliente-parado\.js/);
 assert.match(importarAmplay,/function NormalizarCaminhoRelativo/);
 assert.doesNotMatch(importarAmplay,/TrimStart\('\.','\\\\'\)/);
 assert.match(importarAmplay,/ExecutarPm2Opcional 'delete' \$ProcessoPm2/);
 assert.doesNotMatch(importarAmplay,/& pm2\.cmd start/);
});

test('adaptacao do cadastro mestre usa SQL parametrizado em arquivo proprio',async()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-play-master-')); const banco=path.join(raiz,'master.db');
 const sqlite3=require('sqlite3').verbose();
 try{
  await new Promise((resolve,reject)=>{
   const db=new sqlite3.Database(banco);
   db.run('CREATE TABLE instalacoes (processoPm2 TEXT, porta INTEGER, pastaDados TEXT)',erro=>{
    if(erro){db.close();return reject(erro)}
    db.run('INSERT INTO instalacoes (processoPm2,porta,pastaDados) VALUES (?,?,?)',['julian-play',10000,'C:\\bots\\julian-play'],erroInsercao=>db.close(erroFechamento=>erroInsercao||erroFechamento?reject(erroInsercao||erroFechamento):resolve()));
   });
  });
  const script=path.join(repoRoot,'scripts','migracao-servidor-local','adaptar-cadastro-local.js');
  const resultado=spawnSync(process.execPath,[script],{encoding:'utf8',env:{...process.env,JULIAN_MASTER_DB:banco,JULIAN_ADMIN_DATA:'D:\\JulianPlayDados\\admin'}});
  assert.equal(resultado.status,0,resultado.stderr||resultado.stdout);
  const linha=await new Promise((resolve,reject)=>{const db=new sqlite3.Database(banco);db.get('SELECT * FROM instalacoes',(erro,row)=>db.close(erroFechamento=>erro||erroFechamento?reject(erro||erroFechamento):resolve(row)))});
  assert.deepEqual(linha,{processoPm2:'julian-play-admin',porta:10001,pastaDados:'D:\\JulianPlayDados\\admin'});
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('adaptacao da AMPLAYTV aponta para o disco D e mantem o robo parado',async()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-play-amplay-')); const banco=path.join(raiz,'master.db');
 const sqlite3=require('sqlite3').verbose();
 try{
  await new Promise((resolve,reject)=>{
   const db=new sqlite3.Database(banco);
   db.run('CREATE TABLE instalacoes (slug TEXT, processoPm2 TEXT, porta INTEGER, pastaDados TEXT, status TEXT, detalheStatus TEXT, atualizadoEm DATETIME)',erro=>{
    if(erro){db.close();return reject(erro)}
    db.run('INSERT INTO instalacoes (slug,processoPm2,porta,pastaDados,status) VALUES (?,?,?,?,?)',['amplaytv','julian-amplaytv',11004,'C:\\JulianPlayClientes\\amplaytv','ativo'],erroInsercao=>db.close(erroFechamento=>erroInsercao||erroFechamento?reject(erroInsercao||erroFechamento):resolve()));
   });
  });
  const script=path.join(repoRoot,'scripts','migracao-servidor-local','adaptar-cliente-parado.js');
  const resultado=spawnSync(process.execPath,[script],{encoding:'utf8',env:{...process.env,JULIAN_MASTER_DB:banco,JULIAN_CLIENT_SLUG:'amplaytv',JULIAN_CLIENT_DATA:'D:\\JulianPlayDados\\clientes\\amplaytv',JULIAN_CLIENT_PROCESS:'julian-amplaytv',JULIAN_CLIENT_PORT:'11004'}});
  assert.equal(resultado.status,0,resultado.stderr||resultado.stdout);
  const linha=await new Promise((resolve,reject)=>{const db=new sqlite3.Database(banco);db.get('SELECT processoPm2,porta,pastaDados,status,detalheStatus FROM instalacoes WHERE slug=?',['amplaytv'],(erro,row)=>db.close(erroFechamento=>erro||erroFechamento?reject(erro||erroFechamento):resolve(row))) });
  assert.deepEqual(linha,{processoPm2:'julian-amplaytv',porta:11004,pastaDados:'D:\\JulianPlayDados\\clientes\\amplaytv',status:'parado',detalheStatus:'Dados migrados para o computador local; robo mantido parado.'});
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('exportador do ambiente PM2 seleciona segredos sem mostra-los no terminal',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-play-pm2-'));
 try{
  const dump=path.join(raiz,'dump.pm2'); const destino=path.join(raiz,'ambiente-seguro.json');
  fs.writeFileSync(dump,JSON.stringify([
   {name:'julian-play',username:'minusculo',USERNAME:'maiusculo',LICENSE_ADMIN_TOKEN:'token-nao-exibir',env:{JULIAN_SECRET_KEY:'chave-nao-exibir',PANEL_TOTP_SECRET:'totp-nao-exibir'}},
   {name:'julian-master',env:{MASTER_USER:'mestre',MASTER_PASSWORD_HASH:'hash-nao-exibir',LICENSE_ADMIN_TOKEN:'token-nao-exibir'}},
   {name:'julian-amplaytv',env:{PANEL_USER:'cliente',PANEL_PASSWORD_HASH:'hash-cliente-nao-exibir',LICENSE_ADMIN_TOKEN:'token-cliente-nao-exibir',JULIAN_SECRET_KEY:'chave-cliente-nao-exibir'}}
  ]));
  const script=path.join(repoRoot,'scripts','migracao-servidor-local','3-EXPORTAR-AMBIENTE-SEGURO-NO-SERVIDOR.ps1');
  const resultado=spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',script,'-Destino',destino,'-DumpPm2',dump],{encoding:'utf8'});
  assert.equal(resultado.status,0,resultado.stderr||resultado.stdout);
  assert.doesNotMatch(resultado.stdout,/token-nao-exibir|chave-nao-exibir|totp-nao-exibir|hash-nao-exibir/);
  const ambiente=JSON.parse(fs.readFileSync(destino,'utf8'));
  assert.equal(ambiente.admin.LICENSE_ADMIN_TOKEN,'token-nao-exibir');
  assert.equal(ambiente.admin.JULIAN_SECRET_KEY,'chave-nao-exibir');
  assert.equal(ambiente.master.MASTER_USER,'mestre');
  assert.equal(ambiente.master.MASTER_PASSWORD_HASH,'hash-nao-exibir');
  assert.equal(ambiente.amplaytv.PANEL_USER,'cliente');
  assert.equal(ambiente.amplaytv.PANEL_PASSWORD_HASH,'hash-cliente-nao-exibir');
  assert.equal(ambiente.amplaytv.JULIAN_SECRET_KEY,'chave-cliente-nao-exibir');
  const fonteExportador=fs.readFileSync(script,'utf8');
  assert.doesNotMatch(fonteExportador,/ConvertFrom-Json/);
  assert.doesNotMatch(fonteExportador,/Get-FileHash/);
  assert.match(fonteExportador,/Security\.Cryptography\.SHA256/);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('deploy reutiliza somente comprovante completo integro e correspondente ao candidato',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-validacao-reuso-'));
 const origem=path.join(raiz,'origem'),candidato=path.join(raiz,'candidato');
 fs.mkdirSync(path.join(origem,'scripts'),{recursive:true});fs.mkdirSync(candidato);
 const validador=require('../scripts/validar-entrega');
 const fontes={'scripts/validar-entrega.js':'// validador ficticio de regressao\n','package-lock.json':'{"lockfileVersion":3}\n','package.json':'{"name":"fixture"}\n','app.js':'console.log("ok");\n','README.md':'Documento\n','arquivo.gitkeep':'\n','arquivo.bin':Buffer.from([255,0,13,10])};
 try{
  for(const [nome,texto] of Object.entries(fontes)){fs.mkdirSync(path.dirname(path.join(origem,nome)),{recursive:true});fs.writeFileSync(path.join(origem,nome),texto);fs.mkdirSync(path.dirname(path.join(candidato,nome)),{recursive:true});fs.writeFileSync(path.join(candidato,nome),texto)}
  for(const args of [['init','-q'],['add','.']]){const r=spawnSync('git',args,{cwd:origem,encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr)}
  assert.equal(validador.verificar(candidato,origem),false);
  const comandos=[];const dados=validador.validarEntrega(origem,{executar:(_,args)=>comandos.push(args.join(' '))});
  assert.deepEqual(comandos,['ci','test','run test:e2e']);assert.equal(validador.verificar(candidato,origem),true);
  fs.writeFileSync(path.join(candidato,'app.js'),fontes['app.js'].replace(/\n/g,'\r\n'));
  assert.equal(validador.verificar(candidato,origem),true,'CRLF e LF representam o mesmo codigo Git');
  fs.writeFileSync(path.join(candidato,'arquivo.gitkeep'),'\r\n');assert.equal(validador.verificar(candidato,origem),true);
  fs.writeFileSync(path.join(candidato,'arquivo.bin'),Buffer.from([255,0,10]));assert.equal(validador.verificar(candidato,origem),false);fs.writeFileSync(path.join(candidato,'arquivo.bin'),fontes['arquivo.bin']);
  fs.appendFileSync(path.join(candidato,'README.md'),'Documento atualizado');assert.equal(validador.verificar(candidato,origem),true);
  fs.writeFileSync(path.join(candidato,'app.js'),'codigo alterado');assert.equal(validador.verificar(candidato,origem),false);
  fs.writeFileSync(path.join(candidato,'app.js'),fontes['app.js']);
  fs.writeFileSync(path.join(candidato,'package-lock.json'),'dependencias diferentes');assert.equal(validador.verificar(candidato,origem),false);
  fs.writeFileSync(path.join(candidato,'package-lock.json'),fontes['package-lock.json']);
  fs.writeFileSync(path.join(candidato,'extra.js'),'codigo novo');assert.equal(validador.verificar(candidato,origem),false);fs.unlinkSync(path.join(candidato,'extra.js'));
  assert.equal(validador.verificar(candidato,origem,{agora:dados.aprovadoEm+49*60*60*1000}),false);
  assert.equal(validador.verificar(candidato,origem,{ambiente:{node:'outro',plataforma:process.platform,arquitetura:process.arch}}),false);
  const comprovante=path.join(origem,'.codex','validacoes','aprovacao.json');const registro=JSON.parse(fs.readFileSync(comprovante,'utf8'));registro.protegido='AAAA';fs.writeFileSync(comprovante,JSON.stringify(registro));assert.equal(validador.verificar(candidato,origem),false);
  assert.throws(()=>validador.validarEntrega(origem,{executar:()=>{throw Error('suite recusada')}}),/suite recusada/);assert.equal(fs.existsSync(comprovante),false);
  assert.throws(()=>validador.validarEntrega(origem,{executar:(_,args)=>{if(args[0]==='test')fs.appendFileSync(path.join(origem,'app.js'),'mudou durante o teste')}}),/fontes mudaram/);assert.equal(fs.existsSync(comprovante),false);
  const atualizar=fs.readFileSync(path.join(repoRoot,'update-windows.ps1'),'utf8');assert.match(atualizar,/--verificar \$pastaRelease \$diretorioProjeto/);assert.match(atualizar,/if \(-not \$aprovacaoLocal\)[\s\S]*Argumentos @\('test'\)/);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});

test('preparacao real do deploy usa comprovante do git archive e volta ao teste quando o commit muda',()=>{
 const raiz=fs.mkdtempSync(path.join(os.tmpdir(),'julian-validacao-release-'));
 const origem=path.join(raiz,'origem');fs.mkdirSync(path.join(origem,'scripts'),{recursive:true});
 const validador=require('../scripts/validar-entrega');
 try{
  fs.copyFileSync(path.join(repoRoot,'scripts','validar-entrega.js'),path.join(origem,'scripts','validar-entrega.js'));
  fs.writeFileSync(path.join(origem,'package-lock.json'),'{"lockfileVersion":3}\n');fs.writeFileSync(path.join(origem,'app.js'),'console.log("teste");\n');
  const git=(args)=>{const r=spawnSync('git',args,{cwd:origem,encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr);return r.stdout.trim()};
  git(['init','-q']);git(['add','.']);git(['-c','user.name=Regressao','-c','user.email=regressao@example.invalid','commit','-qm','fixture']);git(['-c','user.name=Regressao','-c','user.email=regressao@example.invalid','commit','--allow-empty','-qm','candidato']);
  validador.validarEntrega(origem,{executar:()=>{}});
  const script=path.join(raiz,'preparar.ps1');
  fs.writeFileSync(script,`param($Projeto,$Fonte,$Commit,$NodeExe)
$ErrorActionPreference='Stop'
$diretorioProjeto=$Projeto
Set-Location $Projeto
$global:ChamouTestes=$false
function Etapa($texto) { }
function ValidarPowerShell($arquivo) { }
function ExecutarComando { param($Comando,$Argumentos,$MensagemErro,$Diretorio)
 if($Comando.Source -eq 'npm-simulado') { $global:ChamouTestes=$true; throw 'fallback de testes' }
 Push-Location $Diretorio
 try { & $Comando.Source @Argumentos | Out-Host; if($LASTEXITCODE -ne 0){throw $MensagemErro} } finally {Pop-Location}
}
$tokens=$null;$erros=$null
$ast=[Management.Automation.Language.Parser]::ParseFile($Fonte,[ref]$tokens,[ref]$erros)
$funcao=$ast.Find({param($item) $item -is [Management.Automation.Language.FunctionDefinitionAst] -and $item.Name -eq 'PrepararRelease'},$true)
. ([scriptblock]::Create($funcao.Extent.Text))
$release=$null
try {
 $retorno=@(PrepararRelease -Git ([pscustomobject]@{Source=(Get-Command git.exe).Source}) -Npm ([pscustomobject]@{Source='npm-simulado'}) -Node ([pscustomobject]@{Source=$NodeExe}) -CommitAlvo $Commit -InstalarDependencias $false)
 $release=[string]($retorno | Select-Object -Last 1)
 if($global:ChamouTestes){throw 'Testes repetidos sem necessidade'}
 Write-Output 'REUSO_CONFIRMADO'
} catch { if($global:ChamouTestes){Write-Output 'FALLBACK_CONFIRMADO'}else{throw} }
finally {
 if($release -and (Test-Path -LiteralPath $release)) {
  $alvo=[IO.Path]::GetFullPath($release);$permitido=[IO.Path]::GetFullPath($env:TEMP).TrimEnd('\\')+'\\'
  if(-not $alvo.StartsWith($permitido,[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($alvo) -notlike 'julian-play-release-*'){throw 'Limpeza fora do temporario'}
  Remove-Item -LiteralPath $alvo -Recurse -Force
 }
}
`);
  const executar=()=>spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',script,origem,path.join(repoRoot,'update-windows.ps1'),git(['rev-parse','HEAD']),process.execPath],{encoding:'utf8',windowsHide:true,timeout:30000});
  let r=executar();assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/REUSO_CONFIRMADO/);assert.doesNotMatch(r.stdout,/FALLBACK_CONFIRMADO/);
  fs.appendFileSync(path.join(origem,'app.js'),'// novo commit\n');git(['add','app.js']);git(['-c','user.name=Regressao','-c','user.email=regressao@example.invalid','commit','-qm','mudanca']);
  r=executar();assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/FALLBACK_CONFIRMADO/);
 }finally{fs.rmSync(raiz,{recursive:true,force:true})}
});
