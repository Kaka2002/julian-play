const test = require('node:test');
const assert = require('node:assert/strict');
const { executarIsolado, removerAmbiente } = require('./helpers/isolated');

function isolado(codigo) {
    const resultado = executarIsolado(`(async () => {
        const assert = require('node:assert/strict');
        const db = require('./database/sqlite');
        await db.ready;
        const run = (sql, p = []) => new Promise((ok, no) => db.run(sql, p, function(e) { e ? no(e) : ok(this); }));
        const get = (sql, p = []) => new Promise((ok, no) => db.get(sql, p, (e, r) => e ? no(e) : ok(r)));
        ${codigo}
        await db.encerrar();
        console.log('OK');
    })().catch(e => { console.error(e); process.exit(1); });`);
    try { assert.match(resultado.stdout, /OK$/); } finally { removerAmbiente(resultado.ambiente); }
}

test('avisos automáticos de 5, 2, 1 dia, vencimento, uma hora e vencidos ignoram bônus e auditam', () => isolado(`
    const DataReal = Date;
    global.Date = class extends DataReal {
        constructor(...args) { super(...(args.length ? args : ['2026-12-15T15:00:00Z'])); }
        static now() { return new DataReal('2026-12-15T15:00:00Z').getTime(); }
    };
    let envios = 0;
    require('./services/mensagemService').enviarMensagem = async () => { envios++; return true; };
    const renovacao = require('./services/renovacaoAutomatica');
    for (const data of ['2026-12-20', '2026-12-17', '2026-12-16', '2026-12-15', '2026-12-15', '2026-12-13', '2026-12-10']) {
        const hora = data === '2026-12-15' && !(await get("SELECT id FROM clientes WHERE dataVencimento = ?", [data + 'T12:30:00'])) ? 'T12:30:00' : 'T23:59:00';
        await run("INSERT INTO clientes(nome,telefone,plano,status,vencimento,dataVencimento,bonusMeses,statusAvisoBonus) VALUES ('Teste','5511999990000','Mensal','ativo',?,?,1,'programado')", [data, data + hora]);
    }
    const opcoes = { getClient: () => ({}), getStatusWhatsApp: () => ({ conectado: true }) };
    await renovacao.verificarRenovacoes(opcoes);
    await renovacao.verificarClientesVencendoUmaHora(opcoes);
    await renovacao.verificarClientesVencidosPorDias(opcoes);
    await renovacao.verificarClientesVencendoUmaHora(opcoes);
    assert.equal(envios, 0);
    assert.equal((await get("SELECT COUNT(*) total FROM cliente_auditoria WHERE tipo='aviso_vencimento_ignorado'")).total, 8);
`));

test('renovação por benefício consome saldo uma vez e registra período sem cobrança', () => isolado(`
    const clientes = require('./services/clientes');
    const { FORMA_BENEFICIO } = require('./services/avisoBonusService');
    await require('./services/tiposPlanos').listarTiposPlanos();
    const cadastro = await run("INSERT INTO clientes(nome,telefone,plano,status,vencimento,dataVencimento,valorPlano,bonusMeses,statusAvisoBonus) VALUES ('Teste','5511999990000','Mensal','ativo','2099-01-01','2099-01-01T12:00','35,00',3,'programado')");
    const dados = { clienteId: cadastro.lastID, diasContrato: 90, formaPagamento: FORMA_BENEFICIO };
    const resultado = await clientes.renovarCliente(dados);
    assert.equal(resultado.valorTotal, '0,00');
    assert.equal(resultado.cliente.bonusMeses, 0);
    assert.equal(resultado.cliente.statusAvisoBonus, 'aplicado');
    assert.equal(resultado.cliente.valorPlano, '35,00');
    assert.ok(resultado.vencimentoNovo.startsWith('2099-04-01'));
    assert.equal((await get('SELECT COUNT(*) total FROM bonus_baixas')).total, 1);
    assert.equal((await get('SELECT SUM(meses) total FROM bonus_baixas')).total, 3);
    await assert.rejects(clientes.renovarCliente(dados), /saldo de bônus/i);
`));
