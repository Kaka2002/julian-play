const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { executarIsolado, removerAmbiente } = require('./helpers/isolated');
const win = process.platform === 'win32';

test('Bash aceita instalação, inicialização e atualização', () => {
    const bash = win ? path.join(process.env.ProgramFiles, 'Git', 'bin', 'bash.exe') : 'bash';
    for (const arquivo of ['install-linux.sh', 'scripts/iniciar-linux.sh', 'update-linux.sh']) {
        const r = spawnSync(bash, ['-n', arquivo], { encoding: 'utf8' });
        assert.equal(r.status, 0, r.stderr || String(r.error));
    }
});

test('Chromium do Ubuntu em ARM64 e x64 precede o fallback', () => {
    const detectar = require('../config/chromiumLinux');
    for (const exe of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium']) {
        assert.equal(detectar(p => p === exe), exe);
    }
    assert.equal(detectar(() => false), undefined);
    assert.match(fs.readFileSync('config/whatsapp.js', 'utf8'), /detectarChromiumLinux\(\)/);
});

test('PowerShell 5.1 gera e analisa restauração sem executar o snapshot', { skip: !win }, () => {
    const comando = [
        "$ErrorActionPreference='Stop'",
        '$t=$null;$e=$null',
        '$f=(Resolve-Path scripts/criar-snapshot-windows.ps1).Path',
        '[void][Management.Automation.Language.Parser]::ParseFile($f,[ref]$t,[ref]$e)',
        'if ($e.Count) {throw $e[0]}',
        '$s=& $f -Ensaio',
        '[void][Management.Automation.Language.Parser]::ParseInput($s,[ref]$t,[ref]$e)',
        'if ($e.Count) {throw $e[0]}',
        '$s'
    ].join(';');
    const r = spawnSync('powershell.exe', ['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',comando], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /pm2.cmd resurrect/);
    assert.match(r.stdout, /-Confirmar/);
    assert.doesNotMatch(r.stdout, /pm2.cmd restart/);
});

test('Importação exclui perfis, locks e Lume e não sobrescreve arquivos', () => {
    const { copiar } = require('../scripts/dados-linux');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jp-linux-'));
    try {
        const origem = path.join(dir, 'origem');
        const destino = path.join(dir, 'destino');
        fs.mkdirSync(origem);
        for (const nome of ['.wwebjs_auth', '.lume-whatsapp.json','SingletonLock','admin.pid','modelo.json']) {
            fs.writeFileSync(path.join(origem, nome), '{}');
        }
        copiar(origem, destino);
        assert.deepEqual(fs.readdirSync(destino), ['modelo.json']);
        assert.throws(() => copiar(origem, destino));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('Lista SQL pagina sem N+1 e mantém os filtros de renovação', () => {
    const resultado = executarIsolado(`(async()=>{
        const db = require('./database/sqlite');
        await db.ready;
        const { listarClientes } = require('./services/clientes');
        await new Promise((ok,no)=>db.run("WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<3000) INSERT INTO clientes(nome,telefone,status,plano,vencimento) SELECT printf('Teste %05d',x),x,'expirado','Teste','2020-01-01' FROM n",e=>e?no(e):ok()));
        await listarClientes({limite:1});
        let qtd=0;
        for(const nome of ['get','all','run']){
            const original=db[nome].bind(db);
            db[nome]=(...args)=>{qtd++;return original(...args)};
        }
        const inicio=performance.now();
        const pagina=await listarClientes({}, {pagina:2,porPagina:5});
        const tempo=performance.now()-inicio;
        const consultas=qtd;
        const filtros={renovacao:'teste_vencido',busca:'Teste 000'};
        const esperado=await listarClientes(filtros);
        const fim=await listarClientes(filtros,{pagina:999,porPagina:5});
        process.stdout.write(JSON.stringify({tempo,consultas,total:pagina.total,id:pagina.itens[0].id,
            esperado:esperado.slice(95).map(c=>c.id),fim:fim.itens.map(c=>c.id)}));
        process.exit(0);
    })().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const r = JSON.parse(resultado.stdout);
        assert.equal(r.total,3000);
        assert.equal(r.id,6);
        assert.deepEqual(r.fim,r.esperado);
        assert.ok(r.consultas <= 3);
        console.log('Página SQL com 3000 registros em ' + r.tempo.toFixed(1) + ' ms');
        assert.ok(r.tempo < 500);
    } finally { removerAmbiente(resultado.ambiente); }
});

test('Importação descarta sessões e preserva dados no banco de ensaio', async () => {
    const sqlite = require('sqlite3');
    const { validar } = require('../scripts/dados-linux');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jp-import-'));
    const arquivo = path.join(dir, 'teste.db');
    const db = new sqlite.Database(arquivo);
    try {
        await new Promise((ok, no) => db.exec("PRAGMA journal_mode=WAL; CREATE TABLE sessoes_painel(id); INSERT INTO sessoes_painel VALUES (1); CREATE TABLE planos(id); INSERT INTO planos VALUES(2)", e => e ? no(e) : ok()));
        await validar(arquivo, false);
        const linha = await new Promise((ok, no) => db.get('SELECT (SELECT count(*) FROM sessoes_painel) AS sessoes, id FROM planos', (e, r) => e ? no(e) : ok(r)));
        assert.deepEqual(linha, { sessoes: 0, id: 2 });
    } finally {
        await new Promise(resolve => db.close(resolve));
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
