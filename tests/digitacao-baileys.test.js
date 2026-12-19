const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const fonte = fs.readFileSync(require.resolve('../services/conversaService.js'), 'utf8');
const trecho = (inicio, fim) => fonte.slice(fonte.indexOf(inicio), fonte.indexOf(fim));

test('digitação usa o JID original do WhatsApp e encerra o indicador', async () => {
    const eventos = [];
    const contexto = {
        DIGITACAO_ATIVA: true,
        obterDestinoMensagem: m => m.from,
        enviarEstadoDigitacao: async (_, jid, estado) => { eventos.push([jid, estado]); return true; },
        esperarMantendoDigitacao: async () => {},
        esperarPromessaEnquantoDigita: async () => {},
        console
    };
    vm.runInNewContext(trecho('async function simularDigitacao(', 'function tempoRespostaHumanizada('), contexto);
    await contexto.simularDigitacao({ client: {}, from: '5511999990000@c.us', chatIdPresenca: '123456789@lid' }, 3000);
    assert.deepEqual(eventos, [['123456789@lid', 'typing'], ['123456789@lid', 'stop']]);
});

test('renova o indicador durante a espera', async () => {
    let tempo = 0, renovacoes = 0;
    const contexto = {
        Date: { now: () => tempo },
        esperar: async ms => { tempo += ms; },
        enviarEstadoDigitacao: async () => { renovacoes++; return true; }
    };
    vm.runInNewContext(trecho('async function esperarMantendoDigitacao(', 'async function esperarPromessaEnquantoDigita('), contexto);
    await contexto.esperarMantendoDigitacao({}, '123@lid', 8000);
    assert.equal(tempo, 8000);
    assert.equal(renovacoes, 2);
});
