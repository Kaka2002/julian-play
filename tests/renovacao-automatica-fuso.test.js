const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

process.env.TZ = 'UTC';

test('agendamento diário usa 09:00 de São Paulo com servidor UTC', async () => {
    assert.equal(new Date('2026-12-19T03:00:00Z').getTimezoneOffset(), 0);
    let instante = Date.parse('2026-12-19T03:00:00Z');
    let verificar, envios = 0;
    const consultas = [];
    class Relogio extends Date {
        constructor(...args) { super(...(args.length ? args : [instante])); }
        static now() { return instante; }
    }
    const clientes = {
        listarClientesParaAvisosProgramados: async () => { envios++; return []; },
        listarClientesParaAvisoUmaHora: async (...args) => { consultas.push(args); return []; },
        listarClientesVencidosPorDiasParaAviso: async () => [],
        listarTestesGratisParaAvisoPorHorario: async () => [],
        listarTestesGratisExpiradosParaAviso: async () => []
    };
    const mod = { exports: {} };
    const contexto = {
        Date: Relogio, Intl, module: mod,
        process: { env: { RENOVACAO_HORA_ENVIO: '9', RENOVACAO_MINUTO_ENVIO: '0' } },
        console: { log() {} },
        setInterval: callback => { verificar = callback; return 1; },
        require: nome => {
            if (nome === './clientes') return clientes;
            if (nome === './licencaService') return { licencaPermiteUso: async () => true };
            if (nome === './pixService') return { listarPlanosComerciais: async () => [] , montarPlanosPadraoComerciais: () => [] };
            return {};
        }
    };
    vm.runInNewContext(fs.readFileSync(require.resolve('../services/renovacaoAutomatica.js'), 'utf8'), contexto);
    const aguardar = () => new Promise(resolve => setImmediate(resolve));
    mod.exports.iniciarAgendadorRenovacao({ getClient: () => ({}), getStatusWhatsApp: () => ({ conectado: true }) });
    await aguardar();
    assert.equal(envios, 0);
    assert.equal(consultas[0][0], '2026-12-19T00:00:00');
    instante = Date.parse('2026-12-19T11:59:00Z');
    await verificar();
    await aguardar();
    assert.equal(envios, 0);
    instante = Date.parse('2026-12-19T12:00:00Z');
    await verificar();
    await aguardar();
    assert.equal(envios, 1);
    await verificar();
    await aguardar();
    assert.equal(envios, 1);
    instante = Date.parse('2026-12-20T03:00:00Z');
    await verificar();
    await aguardar();
    assert.equal(envios, 1);
    instante = Date.parse('2026-12-20T12:00:00Z');
    await verificar();
    await aguardar();
    assert.equal(envios, 2);
});
