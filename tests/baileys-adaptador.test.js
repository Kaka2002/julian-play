const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const fonte = fs.readFileSync(require.resolve('../config/whatsapp'), 'utf8');
function contexto() {
 const ctx = vm.createContext({ Date, Intl, Buffer, console, logger:{}, conectado:true, client:null });
 vm.runInContext(fonte.slice(fonte.indexOf('function jidBaileys'), fonte.indexOf('function getMessageId')),ctx);
 return ctx;
}
test('LID usa o mapeamento real e preserva a presença no endereço original', async () => {
 const c=contexto(); const chamadas=[];
 const sock={ user:{id:'123:2@s.whatsapp.net'}, signalRepository:{lidMapping:{getPNForLID:async lid=>{chamadas.push(lid);return '5511999999999@s.whatsapp.net';}}},
  sendPresenceUpdate:async (...args)=>chamadas.push(args) };
 const lib={normalizeMessageContent:x=>x,getContentType:()=> 'conversation'};
 const cliente=c.criarClienteBaileys(sock,lib); c.client=cliente;
 const msg=await cliente.adaptarMensagem({key:{remoteJid:'123@lid',id:'abc'},message:{conversation:'olá'}});
 assert.equal(msg.from,'5511999999999@c.us'); assert.equal(msg.chatIdPresenca,'123@lid');
 await cliente.enviarEstadoDigitacao(msg.chatIdPresenca,'typing');
 assert.deepEqual(chamadas,['123@lid',['composing','123@lid']]);
 assert.equal(await cliente.getState(),'CONNECTED');
});
test('LID desconhecido permanece sem telefone e não é convertido em número', async () => {
 const c=contexto();const cliente=c.criarClienteBaileys({}, {normalizeMessageContent:x=>x,getContentType:()=> 'conversation'});
 const msg=await cliente.adaptarMensagem({key:{remoteJid:'123@lid'},message:{conversation:'oi'}});
 assert.equal(msg.from,'123@lid');
});
test('envio de mídia preserva legenda e destino', async () => {
 const c=contexto();let chamada;
 const cliente=c.criarClienteBaileys({sendMessage:async (...args)=>{chamada=args;return {key:{id:'enviado'}};}},{});
 const r=await cliente.sendMessage('5511999999999@c.us',{data:Buffer.from('imagem').toString('base64'),mimetype:'image/png'},{caption:'PIX'});
 assert.equal(chamada[0],'5511999999999@s.whatsapp.net');assert.equal(chamada[1].image.toString(),'imagem');
 assert.equal(chamada[1].caption,'PIX');assert.equal(r.id._serialized,'enviado');
});
test('horários de São Paulo mantêm limites mesmo com servidor UTC', () => {
 const c=vm.createContext({Date,Intl});
 vm.runInContext(fonte.slice(fonte.indexOf('function obterHoraSaoPaulo'),fonte.indexOf('function carregarAvisosForaHorario')),c);
 assert.equal(c.estaNoHorarioIndisponivel(new Date('2026-12-19T10:59:00Z')),true);
 assert.equal(c.estaNoHorarioIndisponivel(new Date('2026-12-19T11:00:00Z')),false);
 assert.equal(c.estaNoHorarioIndisponivel(new Date('2026-12-19T23:00:00Z')),true);
 assert.equal(c.obterJanelaForaHorario(new Date('2026-12-19T03:00:00Z')),'2026-12-18');
});
test('biblioteca instalada oferece as funções usadas pelo adaptador',async()=>{
 const b=await import('@whiskeysockets/baileys');
 for(const nome of ['makeWASocket','useMultiFileAuthState','normalizeMessageContent','getContentType','downloadMediaMessage']) assert.equal(typeof b[nome],'function',nome);
});
