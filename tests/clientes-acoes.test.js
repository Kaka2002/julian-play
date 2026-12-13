const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tempBase = process.env.TEST_TEMP_DIR || path.resolve(__dirname, '..', '.tools', 'temp');
fs.mkdirSync(tempBase, { recursive: true });
const testDataDir = fs.mkdtempSync(path.join(tempBase, 'clientes-acoes-'));
process.env.DATA_DIR = testDataDir;
process.env.DB_PATH = path.join(testDataDir, 'clientes.db');
process.env.BACKUP_DIR = path.join(testDataDir, 'backups');
process.env.NODE_ENV = 'test';
const criarRoute = require('../routes/clientesAcoesRoute');
const { formatarAcessoListaRenovacao } = require('../utils/helpers');
const db = require('../database/sqlite');
test.after(async () => {
    await db.encerrar();
    fs.rmSync(testDataDir, { recursive: true, force: true });
});

test('PIX manual prepara sem consultar WhatsApp nem registrar envio', async () => {
    let tela;
    let opcoes;
    const executar = preparar({
        buscarClientePorId: async () => ({ id: 7, nome: 'Teste', telefone: '5511999999999', plano: 'Mensal', valorPlano: '30,00' }),
        buscarPlanoPorNome: () => ({ nome: 'Mensal' }),
        prepararPlanoPixDoPlanoCliente: () => ({ nome: 'Mensal', valor: '30,00' }),
        prepararPixEnvioManual: async (_, opts) => { opcoes = opts; return 'PIX teste'; },
        getStatusWhatsApp: () => assert.fail('Nao consultar conexao'),
        adicionarNotaCliente: () => assert.fail('Nao registrar entrega'),
        renderizar: async (_, dados) => { tela = dados.conteudo; }
    });
    await executar('post', '/clientes/:id/enviar-pix-plano', { body: { modoEnvio: 'manual' } });
    assert.equal(opcoes.clienteId, 7);
    assert.match(tela, /wa.me\/5511999999999\?text=PIX%20teste/);
});

test('Proposta PIX usa as condicoes do catalogo e preserva o cadastro no envio', async () => {
    const cliente = { id: 7, nome: 'Teste', telefone: '5511999999999', plano: 'Mensal', tipoPlanoId: 1, diasContrato: 30, valorPlano: '30,00' };
    const plano = { id: 2, nome: 'Anual', dias: 365, valor: '300,00' };
    const executar = preparar({
        buscarClientePorId: async () => cliente,
        listarTiposPlanos: async () => [plano],
        planoDisponivelParaPix: () => true,
        prepararPlanoPixDoPlanoCliente: dados => ({ nome: dados.plano, valor: dados.valorPlano }),
        getStatusWhatsApp: () => ({ conectado: true }),
        getClient: () => ({}),
        resolverDestinoWhatsApp: async () => '5511999999999@c.us',
        enviarQRCodePIXParaDestino: async (_client, _destino, pix, opcoes) => {
            assert.deepEqual(pix, { nome: 'Anual', valor: '300,00' });
            assert.equal(opcoes.clienteId, 7);
            assert.equal(opcoes.tipo, 'proposta');
            assert.equal(opcoes.tipoPlanoId, 2);
            assert.equal(opcoes.diasContrato, 365);
            assert.equal(opcoes.valorPlano, '300,00');
            return true;
        },
        adicionarNotaCliente: async () => {}
    });
    const invalido = await executar('post', '/clientes/:id/enviar-pix-plano', { body: { planoCobrancaId: '999' } });
    assert.match(invalido.url, /Selecione um plano ativo/);
    const resultado = await executar('post', '/clientes/:id/enviar-pix-plano', { body: { planoCobrancaId: '2', valorPlano: '0,01' } });
    assert.match(resultado.url, /PIX do plano enviado ao cliente/);
    assert.equal(cliente.tipoPlanoId, 1);
    assert.equal(cliente.valorPlano, '30,00');
});

test('previa manual escapa conteudo e nao cria link com telefone invalido', () => {
    const { telaEnvioManual } = require('../services/envioManualService');
    const html = telaEnvioManual({ id: 7, nome: '<img>', telefone: '123' }, '</textarea><script>alert(1)</script>');
    assert.ok(!html.includes('https://wa.me/'));
    assert.ok(!html.includes('</textarea><script>alert'));
    assert.match(html, /&lt;img&gt;/);
});

test('modelo manual funciona desconectado sem enviar nem registrar nota', async () => {
    let tela;
    const executar = preparar({
        buscarClientePorId: async () => ({ id: 7, nome: 'Teste' }),
        buscarModeloPorId: async () => ({ id: 1, ativo: 1 }),
        getStatusWhatsApp: () => ({ conectado: false }), getClient: () => null,
        obterConfiguracoes: async () => ({}), telefoneCampanhaAmizade: () => '', formatarTelefoneCampanha: () => '',
        montarMensagemModeloManual: async () => 'Aviso preenchido', modeloManualEnviaPix: () => false,
        enviarMensagemWhatsAppComFallback: () => assert.fail('Nao enviar'),
        adicionarNotaCliente: () => assert.fail('Nao registrar nota'),
        renderizar: async (_, dados) => { tela = dados.conteudo; }
    });
    await executar('post', '/clientes/:id/enviar-modelo', { body: { modoEnvio: 'manual', modeloId: '1' } });
    assert.match(tela, /Aviso preenchido/);
});

function preparar(deps = {}) {
    const router = criarRoute({
        montarUrlClienteMensagem: (id, mensagem) => `${id}:${mensagem}`,
        montarUrlListaClientesMensagem: mensagem => mensagem,
        logControleClientes() {},
        ...deps
    });
    return async (metodo, caminho, req = {}) => {
        const route = router.stack.find(item => item.route?.path === caminho && item.route.methods[metodo]);
        assert.ok(route, `Rota ausente: ${metodo} ${caminho}`);
        const res = { redirect(url) { this.url = url; }, status(code) { this.code = code; return this; } };
        await route.route.stack[0].handle({ method: metodo.toUpperCase(), params: { id: '7' }, body: {}, query: {}, ...req }, res);
        return res;
    };
}

test('confirmação do robô usa os dados IPTV da assinatura e aceita cadastros antigos', () => {
    assert.equal(formatarAcessoListaRenovacao({
        usuario: 'lista-teste', senha: 'senha-ficticia', usuarioApp: 'outro-login',
        senhaApp: 'outra-senha', paineisSelecionados: '["Painel A","Painel B"]'
    }), '\n*Usuário:* lista-teste\n*Senha:* senha-ficticia\n*Painel:* Painel A, Painel B');
    assert.equal(formatarAcessoListaRenovacao({ paineisSelecionados: 'Painel antigo' }),
        '\n*Usuário:* Não informado\n*Senha:* Não informada\n*Painel:* Painel antigo');
});

test('histórico do robô registra a assinatura e o resumo sem gravar as credenciais', t => {
    const interacoes = require('../services/interacoesRoboService');
    const { registrarEnvioDoRobo, foiTextoEnviadoPeloRobo } = require('../services/mensagensPropriasService');
    const registrar = t.mock.method(interacoes, 'registrarInteracaoRoboSilenciosa', () => {});
    const texto = '*Senha:* senha-ficticia';
    registrarEnvioDoRobo('5511999999999@c.us', texto, { clienteId: 7, resumo: 'Confirmação de renovação' });
    assert.equal(foiTextoEnviadoPeloRobo(texto), true);
    assert.equal(registrar.mock.callCount(), 1);
    const [registro] = registrar.mock.calls[0].arguments;
    assert.equal(registro.clienteId, 7);
    assert.equal(registro.resumo, 'Confirmação de renovação');
    assert.doesNotMatch(JSON.stringify(registro), /senha-ficticia/);
});

test('histórico envia confirmação pelo robô uma vez e reutiliza o pagamento aprovado', async () => {
    const cliente = { id: 7, telefone: '5511999999999' };
    const pagamento = { id: 11, vencimentoNovo: '2027-01-07', mensagemEnviada: 0 };
    let aprovado = false;
    let conectado = false;
    let envios = 0;
    let concluirEnvio;
    let iniciarEnvio;
    const envioIniciado = new Promise(resolve => { iniciarEnvio = resolve; });
    const envioPendente = new Promise(resolve => { concluirEnvio = resolve; });
    const executar = preparar({
        buscarClientePorId: async () => cliente,
        buscarPagamentoCliente: async (id, pagamentoId) => {
            assert.deepEqual([id, pagamentoId], ['7', '11']);
            return pagamento;
        },
        confirmarPendenciaPix: async (id, pagamentoId) => {
            assert.deepEqual([id, pagamentoId], [7, 11]);
            return aprovado;
        },
        montarMensagemRenovacaoConfirmada: (cadastro, registro, enviarPeloRobo) => {
            assert.equal(enviarPeloRobo, true);
            assert.equal(cadastro, cliente);
            assert.equal(registro, pagamento);
            return 'Renovação confirmada';
        },
        getStatusWhatsApp: () => ({ conectado }),
        getClient: () => ({}),
        enviarMensagemWhatsAppComFallback: async (_, telefone, texto, descricao, opcoes) => {
            assert.equal(telefone, cliente.telefone);
            assert.equal(texto, 'Renovação confirmada');
            assert.equal(descricao, 'Envio da renovação pelo histórico');
            assert.deepEqual(opcoes, { clienteIdRenovacao: cliente.id });
            envios++;
            iniciarEnvio();
            await envioPendente;
        },
        marcarPagamentoMensagem: async (id, enviado) => {
            assert.deepEqual([id, enviado], [11, true]);
            pagamento.mensagemEnviada = 1;
        }
    });
    const enviar = () => executar('post', '/clientes/:id/pagamentos/:pagamentoId/enviar-pelo-robo', {
        params: { id: '7', pagamentoId: '11' }
    });
    assert.match((await enviar()).url, /confirmados manualmente no Financeiro/);
    aprovado = true;
    assert.match((await enviar()).url, /Conecte o WhatsApp/);
    assert.equal(pagamento.mensagemEnviada, 0);
    conectado = true;
    const primeiroEnvio = enviar();
    await envioIniciado;
    assert.match((await enviar()).url, /já está sendo enviada/);
    concluirEnvio();
    assert.match((await primeiroEnvio).url, /enviada pelo robô/);
    assert.match((await enviar()).url, /já consta como enviada/);
    assert.equal(envios, 1);
});

test('cadastro encaminha status, consentimento e autoria ao servico central', async () => {
    let recebido;
    const executar = preparar({
        buscarAlertasCadastroCliente: async () => [],
        salvarCliente: async (dados, auditoria) => { recebido = { dados, auditoria }; return { ...dados, id: 7 }; },
        clienteEhTeste: () => false
    });
    const body = { id: '7', status: 'inativo', whatsappMarketingConsentimento: '0', motivoAlteracao: 'Solicitacao' };
    const res = await executar('post', '/clientes/salvar', { body, usuarioPainel: 'operador-teste' });
    assert.equal(recebido.dados, body);
    assert.deepEqual(recebido.auditoria, { responsavel: 'operador-teste', origem: 'painel_cliente', motivo: 'Solicitacao' });
    assert.match(res.url, /clientes\/todos/);
});

test('ficha carrega historicos e elegibilidade de exclusao do mesmo cliente', async () => {
    const ids = [];
    let tela;
    const lista = async id => { ids.push(id); return []; };
    const executar = preparar({
        buscarClientePorId: async () => ({ id: 7 }), obterListasCliente: async () => ({}),
        listarNotasCliente: lista, listarPagamentosCliente: lista, listarAtendimentosCliente: lista,
        listarHistoricoBonus: async id => { ids.push(id); return { creditos: [], baixas: [] }; },
        listarAvisosRenovacaoCliente: async id => { ids.push(id); return []; },
        listarAuditoriaCliente: lista, listarInteracoesCliente: async cliente => lista(cliente.id),
        buscarAlertasCadastroCliente: async () => [], obterConfiguracoes: async () => ({}),
        verificarExclusaoDefinitivaCliente: async id => { ids.push(id); return { permitida: false }; },
        formularioCliente: (cliente, listas, opcoes) => { tela = opcoes; return 'ficha'; },
        renderizar: async () => {}
    });
    await executar('get', '/clientes/:id/editar', { query: { linha: '2' } });
    assert.deepEqual(ids, [7, 7, 7, 7, 7, 7, 7, 7]);
    assert.deepEqual(tela.historicoBonus.creditos, []);
    assert.deepEqual(tela.avisosBonus, []);
    assert.equal(tela.exclusaoDefinitiva.permitida, false);
    assert.equal(tela.paginaLinha, '2');
    assert.equal(tela.aplicarBonusGuiado, false);
});

test('renovacao duplicada e bloqueada dentro da instancia e isolada entre instancias', async () => {
    let renovacoes = 0;
    const deps = {
        renovarCliente: async () => { renovacoes++; return { cliente: { id: 7 }, pagamentoId: 1 }; },
        registrarEventoCliente: async () => {}
    };
    const executar = preparar(deps);
    await executar('post', '/clientes/:id/renovar');
    const repetida = await executar('post', '/clientes/:id/renovar');
    assert.equal(renovacoes, 1);
    assert.match(repetida.url, /duplicado/);
    await preparar(deps)('post', '/clientes/:id/renovar');
    assert.equal(renovacoes, 2);
});

test('renovacao permite tentar novamente apos falha do servico', async () => {
    let tentativas = 0;
    const executar = preparar({
        renovarCliente: async () => { if (++tentativas === 1) throw Error('falha simulada'); return { cliente: { id: 7 } }; },
        registrarEventoCliente: async () => {}
    });
    await executar('post', '/clientes/:id/renovar');
    const res = await executar('post', '/clientes/:id/renovar');
    assert.equal(tentativas, 2);
    assert.match(res.url, /sucesso/);
});

test('bonus nao altera saldo quando o WhatsApp esta desconectado', async () => {
    const executar = preparar({
        buscarClientePorId: async () => ({ id: 7 }), getStatusWhatsApp: () => ({ conectado: false }),
        getClient: () => null, aplicarBonusCliente: async () => assert.fail('Nao deve aplicar bonus')
    });
    const res = await executar('post', '/clientes/:id/aplicar-bonus');
    assert.match(res.url, /Bônus não aplicado/);
});

test('envio manual de PIX prioriza o LID retornado pelo WhatsApp', async () => {
    let destinoRecebido = '';
    const executar = preparar({
        buscarClientePorId: async () => ({
            id: 7,
            nome: 'Cliente LID',
            telefone: '5512991322058',
            plano: 'Mensal',
            valorPlano: '35,00',
            dataVencimento: '2099-10-01T23:59'
        }),
        getStatusWhatsApp: () => ({ conectado: true }),
        getClient: () => ({
            info: { wid: { _serialized: '5511999999999@c.us' } },
            getNumberId: async () => ({ _serialized: '251251358990367@lid' })
        }),
        buscarPlanoPorNome: () => ({ nome: 'Mensal', valor: '35,00' }),
        prepararPlanoPixDoPlanoCliente: () => ({ nome: 'Mensal', valor: '35,00', valorNumero: 35 }),
        resolverDestinoWhatsApp: async () => '251251358990367@lid',
        enviarQRCodePIXParaDestino: async (_client, destino) => {
            destinoRecebido = destino;
            return true;
        },
        adicionarNotaCliente: async () => {}
    });

    const res = await executar('post', '/clientes/:id/enviar-pix-plano');
    assert.equal(destinoRecebido, '251251358990367@lid', res.url);
    assert.match(res.url, /PIX do plano enviado ao cliente/);
});

test('exclusao direta continua encaminhando para privacidade sem remover dados', async () => {
    const res = await preparar()('post', '/clientes/:id/excluir');
    assert.match(res.url, /exclusao direta foi desativada/);
});

test('roteador principal monta as acoes uma unica vez com dependencias reais', () => {
    const { executarIsolado, removerAmbiente } = require('./helpers/isolated');
    const resultado = executarIsolado(`(async()=>{const router=require('./routes/clientesRoute');const db=require('./database/sqlite');await db.ready;const rotas=[];function visitar(r){for(const l of r.stack||[]){if(l.route)rotas.push(l.route.path);else if(l.handle?.stack)visitar(l.handle)}}visitar(router);process.stdout.write(JSON.stringify({salvar:rotas.filter(p=>p==='/clientes/salvar').length,editar:rotas.filter(p=>p==='/clientes/:id/editar').length,renovar:rotas.filter(p=>p==='/clientes/:id/renovar').length}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`, { env: { DISABLE_WHATSAPP: '1' } });
    try { assert.deepEqual(JSON.parse(resultado.stdout), { salvar: 1, editar: 1, renovar: 1 }); }
    finally { removerAmbiente(resultado.ambiente); }
});
