const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../config/whatsapp'), 'utf8');
function contexto() {
 const c = vm.createContext({ Date, Math, AUTH_TIMEOUT_MS:300000, PROTOCOL_TIMEOUT_MS:300000, inicializacaoIniciadaEm:Date.now(), inicializando:false, limpandoCliente:false, conectado:false, statusWhatsApp:'sessao_presa', clientesProntos:new WeakSet(), ultimaVerificacaoSaude:null });
 vm.runInContext(source.slice(source.indexOf('async function verificarSaudeWhatsApp()'), source.indexOf('async function recuperarWhatsAppAutomaticamente')), c);
 return c;
}
test('saude recupera cliente pronto apos oscilacao sem novo ready', async()=>{
 const c=contexto();c.client={getState:async()=> 'CONNECTED'};c.clientesProntos.add(c.client);
 assert.equal((await c.verificarSaudeWhatsApp()).ok,true);assert.equal(c.conectado,true);assert.equal(c.statusWhatsApp,'conectado');
});
test('CONNECTED antes de ready nao libera envio',async()=>{
 const c=contexto();c.client={getState:async()=> 'CONNECTED'};await c.verificarSaudeWhatsApp();assert.equal(c.conectado,false);
});
test('consulta antiga nao rebaixa cliente substituido',async()=>{
 const c=contexto();let resolver;c.client={getState:()=>new Promise(r=>resolver=r)};
 const p=c.verificarSaudeWhatsApp();c.client={};c.conectado=true;resolver('UNPAIRED');await p;assert.equal(c.conectado,true);
});
test('recuperacao nao interrompe inicializacao em andamento',async()=>{
 const c=contexto();c.inicializando=true;
 vm.runInContext(source.slice(source.indexOf('async function recuperarWhatsAppAutomaticamente'),source.indexOf('function getStatusWhatsApp')),c);
 assert.equal((await c.recuperarWhatsAppAutomaticamente()).status,'ignorado');
});

test('evento de logout fecha o cliente e tenta reconectar preservando o perfil', async () => {
 const c = contexto();
 let fechamentos = 0;
 let reconexoes = 0;
 const cliente = { destroy: async () => { fechamentos++; } };
 Object.assign(c, {
  preservarPerfil: false, clearTimeout, comPrazo: p => p, limparPerfil: async () => {}, SESSION_DATA_PATH: 'teste',
  client: cliente, qrAtual: 'anterior', tentativaReconexao: null,
  esperar: async () => {}, registrarCicloWhatsApp() {}, console,
  removerSessaoLocal: () => assert.fail('A recuperação por evento não pode apagar o perfil'),
  agendarReconexao: () => { reconexoes++; }
 });
 vm.runInContext(source.slice(source.indexOf('async function limparClienteDesconectado'), source.indexOf('async function obterExecutablePath')), c);
 const evento = source.slice(source.indexOf("client.on('disconnected'"), source.indexOf("client.on('message'"));
 vm.runInContext("const clienteDestaInicializacao = client; client.on = (_, handler) => globalThis.desconectar = handler;" + evento, c);
 c.desconectar('LOGOUT');
 await new Promise(resolve => setImmediate(resolve));
 assert.equal(c.preservarPerfil, true);
 assert.equal(fechamentos, 1);
 assert.equal(reconexoes, 1);
 assert.equal(c.client, null);
 assert.equal(c.qrAtual, '');
});

test('recuperacao automatica ignora cliente que ja voltou a conectar', async () => {
 const c = contexto();
 c.conectado = true;
 vm.runInContext(source.slice(source.indexOf('async function recuperarWhatsAppAutomaticamente'), source.indexOf('function getStatusWhatsApp')), c);
 assert.equal((await c.recuperarWhatsAppAutomaticamente({ limparSessao: true })).status, 'ignorado');
});

test('monitor considera a conexao restaurada durante a verificacao de saude', async () => {
 const monitor = fs.readFileSync(require.resolve('../services/monitoramentoComercial'), 'utf8');
 let conectado = false;
 const c = vm.createContext({
  alertaDesconexaoEnviado: false, desconectadoDesde: 1,
  reinicioSuaveTentado: true, novoQrTentado: true, ultimaAcaoRecuperacaoEm: 1,
  recuperarWhatsAppSeNecessario: () => assert.fail('A conexão já voltou')
 });
 vm.runInContext(monitor.slice(monitor.indexOf('async function verificarWhatsAppInteligente'), monitor.indexOf('async function executarMonitoramento')), c);
 await c.verificarWhatsAppInteligente({}, {}, { conectado }, {
  verificarSaudeWhatsApp: async () => { conectado = true; return { ok: true }; },
  getStatusWhatsApp: () => ({ conectado, status: 'conectado' })
 });
 assert.equal(c.desconectadoDesde, null);
 assert.equal(c.reinicioSuaveTentado, false);
});
