const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { criarAmbiente, executarIsolado, removerAmbiente } = require('./helpers/isolated');

test('Windows PowerShell aceita os scripts completos de deploy e inicialização', { skip: process.platform !== 'win32' }, () => {
    const script = `
        $ErrorActionPreference = 'Stop'
        foreach ($arquivo in 'deploy.ps1', 'update-windows.ps1', 'start-pm2.ps1') {
            $erros = $null
            $caminho = (Resolve-Path -LiteralPath $arquivo).Path
            [void][System.Management.Automation.Language.Parser]::ParseFile($caminho, [ref]$null, [ref]$erros)
            if ($erros.Count) { throw ($erros -join [Environment]::NewLine) }
        }
    `;
    const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
        { cwd: path.resolve(__dirname, '..'), encoding: 'utf8', timeout: 15000 });
    assert.ifError(r.error);
    assert.equal(r.status, 0, r.stderr);
});

test('WAL, concorrência e cartão festivo com envio lento sem segurar a escrita', () => {
    const ambiente = criarAmbiente();
    try {
        const r = executarIsolado(`
        const assert = require('node:assert/strict');
        const db = require('./database/sqlite');
        const festas = require('./services/agendamentosFestivos');
        const sql = (c, s) => new Promise((ok,no) => c.get(s,(e,r)=>e?no(e):ok(r)));
        (async () => {
            await db.ready;
            const { banco, fechar } = await db.abrirIsolada();
            for (const c of [db,banco]) {
                assert.equal((await sql(c,'PRAGMA journal_mode')).journal_mode,'wal');
                assert.equal((await sql(c,'PRAGMA synchronous')).synchronous,1);
                assert.equal((await sql(c,'PRAGMA busy_timeout')).timeout,8000);
            }
            await sql(banco,'CREATE TABLE concorrencia(id INTEGER PRIMARY KEY)');
            await sql(banco,'BEGIN IMMEDIATE');
            await sql(banco,'INSERT INTO concorrencia VALUES(1)');
            assert.equal((await sql(db,'SELECT COUNT(*) n FROM concorrencia')).n,0);
            await festas.processar({agora:new Date('2026-05-01'),disponivel:async()=>false});
            const cartao = festas.salvar({tema:'teste', publico:'todos', clienteId:null, imagem:'a', texto:'b',
                previstoEm:'2025-01-01',expiraEm:'2030-01-01'});
            const escritas = Array.from({length:12},(_,i)=>db.transacao(async ({executar})=>{
                await executar('INSERT INTO concorrencia VALUES(?)',[i+2]);
            }));
            await sql(banco,'COMMIT');
            await fechar();
            assert.equal(await cartao,true);
            await Promise.all(escritas);
            let envios=0;
            await festas.processar({agora:new Date('2026-05-01'),disponivel:async()=>true,enviar:async()=>{
                envios++;
                await db.transacao(({executar})=>executar('INSERT INTO concorrencia VALUES(14)'));
                return 1;
            }});
            assert.equal(envios,1);
            assert.equal((await festas.listarPorTema('teste'))[0].status,'processado');
            assert.equal((await sql(db,'SELECT COUNT(*) n FROM concorrencia')).n,14);
            await db.encerrar();
            console.log('ok');
        })().catch(e=>{console.error(e);process.exitCode=1});
        `, { ambiente });
        assert.equal(r.stdout,'ok');
    } finally { removerAmbiente(ambiente); }
});

test('sonda detecta página encerrada e limita inicialização sem página', async () => {
    const { supervisionar } = require('../config/saudeNavegador');
    await new Promise(resolve => supervisionar({ pupPage:{ isClosed:()=>true } }, 1000, resolve, 1));
    await new Promise(resolve => supervisionar({}, 5, resolve));
});

test('auth timeout e Client.inject limpam cache da instância e interrompem a repetição', () => {
    const ambiente = criarAmbiente();
    try {
        const r = executarIsolado(`
        const assert = require('node:assert/strict');
        const fs = require('fs'), path = require('path');
        const perfil = path.join(process.env.DATA_DIR,'.wwebjs_auth','session-julianplay');
        const outro = perfil+'-outro';
        const caches = ['Cache','Code Cache','Service Worker/CacheStorage','Service Worker/ScriptCache'];
        const dados = ['IndexedDB','Local Storage','Network/Cookies','Service Worker/Database'];
        for(const dir of [perfil,outro]) for(const nome of [...caches,...dados]){
            const pasta=path.join(dir,'Default',nome);
            fs.mkdirSync(pasta,{recursive:true});
            fs.writeFileSync(path.join(pasta,'teste'),'preservar');
        }
        let total=0, fechamentos=0, concluida;
        // Simular somente a consulta externa a processos do Windows.
        require('child_process').execFile = (exe,args,opts,cb)=>cb(null,'');
        const controle = require('./config/saudeNavegador');
        const real = controle.limparPerfil;
        controle.limparPerfil = async dir=>{
            assert.equal(dir,perfil);
            assert.equal(fechamentos,++total);
            await real(dir);
            concluida();
        };
        const lib=require('whatsapp-web.js');
        lib.Client=class extends require('events').EventEmitter {
            constructor(opts){super();assert.ok(opts.authTimeoutMs<=60000)}
            async initialize(){await this.inject()}
            async inject(){throw total ? Error('Waiting failed: 300000ms exceeded at Client.inject') : 'auth timeout'}
            async destroy(){fechamentos++}
        };
        require('./services/compatibilidadeMidiaService').instalarCompatibilidadeMidia=()=>{};
        const wa=require('./config/whatsapp');
        (async()=>{
            await require('./database/sqlite').ready;
            for(let i=0;i<2;i++){
                const fim=new Promise(resolve=>{concluida=resolve});
                await Promise.all([fim,wa.iniciarWhatsApp()]);
                assert.equal(wa.getStatusWhatsApp().preservarPerfil,true);
                assert.equal((await wa.recuperarWhatsAppAutomaticamente({limparSessao:true})).status,'ignorado');
                assert.equal(wa.getStatusWhatsApp().status,i?'pareamento_necessario':'erro');
            }
            assert.equal((await wa.recuperarWhatsAppAutomaticamente({limparSessao:true})).status,'ignorado');
            assert.equal(total,2);
            for(const nome of caches) assert.ok(!fs.existsSync(path.join(perfil,'Default',nome)));
            for(const dir of [perfil,outro]) for(const nome of dir===perfil?dados:[...dados,...caches]){
                assert.equal(fs.readFileSync(path.join(dir,'Default',nome,'teste'),'utf8'),'preservar');
            }
            await require('./database/sqlite').encerrar();
            console.log('ok');
        })().catch(e=>{console.error(e);process.exitCode=1});
        `, { ambiente, env:{ PUPPETEER_EXECUTABLE_PATH:process.execPath, WWEBJS_AUTH_PATH:'' } });
        assert.match(r.stdout,/ok$/);
    } finally { removerAmbiente(ambiente); }
});

test('boot mantém PM2 online, remove só locks órfãos e recuperação encerra só filho do perfil', {skip:process.platform!=='win32'}, () => {
    const ambiente = criarAmbiente('julian boot ');
    try {
        const raiz = ambiente.root;
        const perfil = path.join(ambiente.dataDir,'.wwebjs_auth-teste','session-julianplay');
        fs.mkdirSync(perfil,{recursive:true});
        fs.mkdirSync(path.join(raiz,'config'));
        for(const nome of ['start-pm2.ps1','config/perfil-whatsapp.ps1']) fs.copyFileSync(nome,path.join(raiz,nome));
        fs.writeFileSync(path.join(raiz,'ecosystem.config.js'),'');
        fs.writeFileSync(path.join(raiz,'.julian-play-install.json'),JSON.stringify({dataDir:ambiente.dataDir,appName:'julian-play-admin'}));
        fs.writeFileSync(path.join(ambiente.dataDir,'.wwebjs_auth-recuperacao.json'),JSON.stringify({perfil:'.wwebjs_auth-teste',usarVersaoAtual:true}));
        for(const n of ['SingletonLock','SingletonCookie','SingletonSocket','Cookies']) fs.writeFileSync(path.join(perfil,n),'ok');
        const ps = String.raw`
$ErrorActionPreference='Stop'
$env:WWEBJS_AUTH_PATH=''
Set-Location -LiteralPath $env:RAIZ_TESTE
$perfilTeste=$env:PERFIL_TESTE
$global:online=1
$global:inicios=0
$global:restauracoes=0
$global:ativos=@()
$global:parados=@()
function Get-Command { [pscustomobject]@{Source='Pm2Simulado'} }
function Pm2Simulado {
    $global:LASTEXITCODE=0
    switch ($args[0]) {
        'pid' { $global:online }
        'start' { $global:inicios++ }
        'resurrect' { $global:restauracoes++ }
        'save' {}
        default { throw 'Operacao inesperada' }
    }
}
function Get-CimInstance {
    if($args[0] -eq 'Win32_OperatingSystem'){return @{LastBootUpTime=(Get-Date).AddDays(-1)}}
    $global:ativos
}
function Get-Process {
    param($Id)
    $p=[pscustomobject]@{Id=$Id;StartTime=$inicio}
    Add-Member -InputObject $p -MemberType ScriptMethod -Name WaitForExit -Value {return $true}
    $p
}
function Stop-Process {
    param($InputObject,[switch]$Force)
    $global:parados+=$InputObject.Id
    $global:ativos=@($global:ativos|Where-Object { $_.ProcessId -ne $InputObject.Id })
}
function ConferirLocks([bool]$existe) {
    foreach($nome in 'SingletonLock','SingletonCookie','SingletonSocket'){
        if((Test-Path -LiteralPath (Join-Path $perfilTeste $nome)) -ne $existe){throw "Lock incorreto $nome"}
    }
}
& .\start-pm2.ps1
ConferirLocks $true
if($global:inicios -or $global:restauracoes){throw 'Reiniciou ativo'}
$global:online=0
$inicio=Get-Date
$correto=@{ProcessId=12;ParentProcessId=44;CreationDate=$inicio;CommandLine='chrome.exe "--user-data-dir='+$perfilTeste+'"'}
$outro=@{ProcessId=13;ParentProcessId=44;CreationDate=$inicio;CommandLine='chrome.exe --user-data-dir="'+$perfilTeste+'-outro"'}
$global:ativos=@($correto,$outro)
& .\start-pm2.ps1
ConferirLocks $true
$global:ativos=@($outro)
& .\start-pm2.ps1
ConferirLocks $false
if($global:restauracoes -ne 2 -or $global:inicios -ne 2 -or $global:parados.Count){throw 'Boot incorreto'}
$global:ativos=@($correto,$outro)
try {
    & .\config\perfil-whatsapp.ps1 -Sessao $perfilTeste -ProcessoPai 99
    throw 'Perfil ocupado deveria ser bloqueado'
} catch { if ($_.Exception.Message -ne 'Perfil ainda ocupado.') {throw} }
if ($global:parados.Count) {throw 'Encerrou filho de outro processo'}
& .\config\perfil-whatsapp.ps1 -Sessao $perfilTeste -ProcessoPai 44
if(($global:parados -join ',') -ne '12'){throw 'Processo incorreto'}
`;
        const r = spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',ps],
            { cwd:raiz, env:{...process.env,RAIZ_TESTE:raiz,PERFIL_TESTE:perfil}, encoding:'utf8', timeout:90000 });
        assert.ifError(r.error);
        assert.equal(r.status,0,r.stderr);
        assert.equal(fs.readFileSync(path.join(perfil,'Cookies'),'utf8'),'ok');
    } finally { removerAmbiente(ambiente); }
});

test('supervisão rejeita PID divergente, reinício pendente e porta ocupada antes da troca', {skip:process.platform!=='win32'}, () => {
    const fonte = fs.readFileSync('update-windows.ps1','utf8');
    const funcoes = fonte.slice(fonte.indexOf('function ConfirmarTitularJulian'),fonte.indexOf('function PararProcessosOnline'));
    const script = funcoes + `
$ErrorActionPreference='Stop'
function Get-NetTCPConnection { if ($dono) { [pscustomobject]@{LocalPort=10001;OwningProcess=$dono} } }
function ObterListaPm2 { $item }
$item=[pscustomobject]@{name='julian-play-admin';pid=101;pm2_env=@{status='online'}}
$estados=@{admin=@{nome=$item.name;porta=10001;estavaOnline=$true}}
$dono=101
ConfirmarTitularJulian $item 10001
function ExigirBloqueio($acao) {
    try { & $acao } catch { if ($_.Exception.Message -match 'PID|incompleta') { return }; throw }
    throw 'Aceitou estado inseguro'
}
$dono=202
ExigirBloqueio { ConfirmarTitularJulian $item 10001 }
$item.pid=0
ExigirBloqueio { ConfirmarTitularJulian $item 10001 }
$item.pm2_env.status='stopped'
ExigirBloqueio { ConfirmarParadaJulian $null $null $estados }
$dono=0
foreach($status in 'waiting restart','launching'){
    $item.pm2_env.status=$status
    ExigirBloqueio { ConfirmarParadaJulian $null $null $estados }
}
$item.pm2_env.status='stopped'
ConfirmarParadaJulian $null $null $estados
Write-Output 'ok'
`;
    const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);
    assert.equal(r.stdout.trim(),'ok');
    assert.match(fonte,/ConfirmarParadaJulian \$pm2 \$node \$estadosAntes\s+if \(\$atualizouCodigo\)/);
    assert.doesNotMatch(fonte,/startOrReload/);
});

test('parada presa força somente o Node registrado e preserva PID reutilizado', {skip:process.platform!=='win32'}, () => {
    const fonte = fs.readFileSync('update-windows.ps1','utf8');
    const funcao = fonte.slice(fonte.indexOf('function ConcluirParadaJulian'),fonte.indexOf('function EncerrarNodeOrfao'));
    const script = funcao + `
$ErrorActionPreference='Stop'
$inicio=Get-Date
$global:encerrados=@()
function Get-Process($Id) {
    if ($global:encerrados -contains $Id) { return }
    $p=[pscustomobject]@{Id=$Id;ProcessName='node';StartTime=$inicio;Handle=1;HasExited=$false}
    if ($Id -eq 43) { $p.StartTime=$inicio.AddSeconds(10) }
    Add-Member -InputObject $p -MemberType ScriptMethod -Name WaitForExit -Value { $global:encerrados -contains $this.Id }
    $p
}
function Stop-Process($InputObject,[switch]$Force) {
    if (!$Force) { throw 'Faltou parada forcada' }
    $global:encerrados+=$InputObject.Id
}
$env:PM2_HOME=$env:TEMP
function Test-Path { $true }
function Get-ChildItem { foreach ($n in 'teste-1.pid','teste-2.pid','teste-outro-1.pid') { @{Name=$n;FullName=$n} } }
function Get-Content($LiteralPath) { if ($LiteralPath -eq 'teste-2.pid') { return '43' }; '42' }
function Remove-Item($LiteralPath) { $global:removidos+=@($LiteralPath) }
$global:removidos=@()
$arvore=@(foreach ($idTeste in 42,43) { @{ProcessId=$idTeste;CreationDate=$inicio;Name='node.exe'} })
ConcluirParadaJulian @{nome='teste';arvore=$arvore;pidOriginal=42}
if (($global:encerrados -join ',') -ne '42') { throw 'Processos incorretos' }
if (($global:removidos -join ',') -ne 'teste-1.pid') { throw 'Arquivo PID incorreto' }
`;
    const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{encoding:'utf8'});
    assert.ifError(r.error);
    assert.equal(r.status,0,r.stderr);
});

test('supervisor local não cria outro bot no Admin Windows', {skip:process.platform!=='win32'}, () => {
    const ambiente = criarAmbiente();
    try {
        const cwd = ambiente.root;
        fs.copyFileSync('supervisor.js',path.join(cwd,'supervisor.js'));
        fs.writeFileSync(path.join(cwd,'.julian-play-install.json'),JSON.stringify({appName:'julian-play-admin'}));
        const r = spawnSync(process.execPath,['supervisor.js'],{cwd,encoding:'utf8',timeout:5000});
        assert.equal(r.status,1);
        assert.match(r.stderr,/Admin gerenciado pelo PM2/);
    } finally { removerAmbiente(ambiente); }
});
