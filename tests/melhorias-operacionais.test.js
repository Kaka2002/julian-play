const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { executarIsolado, removerAmbiente } = require('./helpers/isolated');
const repoRoot = path.join(__dirname, '..');

test('controle monetário mascara campos sem alterar valores e reutiliza preferência', () => {
    const vm = require('node:vm');
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    const inicio = fonte.indexOf("            const botaoValores = document.querySelector('.money-visibility-toggle');");
    const fim = fonte.indexOf('\n        })();', inicio);
    const script = fonte.slice(inicio, fim).replace('${JSON.stringify(ativo)}', '"financeiro"').replaceAll('\\\\', '\\');
    for (const preferencia of ['0', '1']) {
        let clicar;
        const campo = { type: 'text', value: '123,45', dataset: {}, style: {} };
        const valor = { dataset: { moneyOriginal: 'R$ 123,45' }, textContent: '' };
        const botao = { setAttribute() {}, addEventListener: (_, fn) => { clicar = fn; } };
        let salvo = preferencia;
        vm.runInNewContext(`(() => {${script}})()`, {
            NodeFilter: { SHOW_TEXT: 4 },
            document: {
                querySelector: () => botao,
                createTreeWalker: () => ({ nextNode: () => false }),
                querySelectorAll: seletor => seletor === '.money-value' ? [valor] : [campo],
                body: { classList: { toggle() {} } }
            },
            window: { localStorage: { getItem: () => salvo, setItem: (_, v) => { salvo = v; } } }
        });
        assert.equal(campo.type, 'text');
        assert.equal(campo.style.webkitTextSecurity, preferencia === '1' ? 'none' : 'disc');
        assert.equal(valor.textContent, preferencia === '1' ? 'R$ 123,45' : 'R$ ***');
        clicar();
        assert.equal(campo.type, 'text');
        assert.equal(campo.style.webkitTextSecurity, preferencia === '1' ? 'disc' : 'none');
        assert.equal(campo.value, '123,45');
        assert.equal(salvo, preferencia === '1' ? '0' : '1');
    }
});

test('recarga automática preserva a tela durante 502 e falha de conexão', async () => {
    const vm = require('node:vm');
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    const trecho = fonte.slice(fonte.indexOf('function autoAtualizarPaginaScript('), fonte.indexOf('\nfunction listaClientes('));
    const script = trecho.slice(trecho.indexOf('<script>') + 8, trecho.lastIndexOf('</script>')).replace('${Number(intervaloMs)}', '30000');
    let agora = 0;
    let modo = '502';
    let navegacoes = 0;
    const intervalos = [];
    const eventos = {};
    const documento = { hidden: false, activeElement: null, querySelectorAll: () => [], addEventListener: (nome, fn) => { eventos[nome] = fn; } };
    const contexto = {
        URL, AbortController, Date: class extends Date { static now() { return agora; } },
        document: documento,
        window: { location: { href: 'https://exemplo.test/clientes', replace: () => { navegacoes++; } } },
        setInterval: fn => intervalos.push(fn), setTimeout: () => 1, clearTimeout: () => {},
        fetch: async () => {
            if (modo === 'rede') throw new Error('falha de rede');
            return { ok: modo === 'ok', headers: { get: () => 'text/html' } };
        }
    };
    vm.runInNewContext(script, contexto);
    const atualizar = intervalos[1];
    agora = 30000;
    await atualizar();
    assert.equal(navegacoes, 0);
    modo = 'rede';
    await atualizar();
    assert.equal(navegacoes, 0);
    modo = 'ok';
    documento.hidden = true;
    await atualizar();
    assert.equal(navegacoes, 0);
    documento.hidden = false;
    eventos.visibilitychange();
    await atualizar();
    assert.equal(navegacoes, 0);
    agora += 16000;
    documento.activeElement = { tagName: 'INPUT' };
    await atualizar();
    assert.equal(navegacoes, 0);
    documento.activeElement = null;
    await atualizar();
    assert.equal(navegacoes, 1);
});

test('resposta humanizada protege digitacao para LID e assistente de gestão', () => {
    const conversa = fs.readFileSync(path.join(repoRoot, 'services', 'conversaService.js'), 'utf8');
    const whatsapp = fs.readFileSync(path.join(repoRoot, 'config', 'whatsapp.js'), 'utf8');
    assert.match(conversa, /getContactLidAndPhone/);
    assert.match(conversa, /sendChatstate\(state, chatId\)/);
    assert.match(conversa, /async function simularRespostaHumanizada/);
    assert.match(whatsapp, /simularRespostaHumanizada\(message, `\$\{telefoneAssistente\}@c\.us`\)/);
});

test('Dashboard oferece prioridades do dia e acesso direto à Central de Pendências', () => {
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes/clientesRoute.js'), 'utf8');
    assert.match(fonte, /<h2 class="panel-title">Prioridades do dia<\/h2>/);
    assert.match(fonte, /href="\/pendencias">Abrir Central de Pendências/);
    assert.match(fonte, /const pendencias = await listarPendenciasOperacionais\(\{\}, \{ operacional: \{ whatsapp, sistema \} \}\)/);
    assert.match(fonte, /href="\$\{escapar\(item\.href \|\| '\/pendencias'\)\}">Revisar/);
    assert.match(fonte, /filter\(item => item\.tipo !== 'mensagem'\)/);
    assert.match(fonte, /clientesComVencimentoEmDestaque = new Set\(proximos\.map/);
    assert.match(fonte, /\['cliente_vencendo', 'teste_vencendo'\]\.includes\(item\.tipo\)/);
    assert.match(fonte, /clientesComVencimentoEmDestaque\.has\(String\(item\.clienteId\)\)/);
    assert.match(fonte, /const prioridadesDoDiaHtml = prioridadesAdministrativas\.length \?/);
    assert.match(fonte, /paginarItens\(prioridadesAdministrativas, paginaPrioridades, 3\)/);
    assert.match(fonte, /parametroPagina: 'paginaPrioridades'/);
    const dashboard = fonte.slice(fonte.indexOf('function dashboard('), fonte.indexOf('function tabelaClientes('));
    assert.ok(dashboard.indexOf('dashboard-campaign') < dashboard.indexOf('${receitaMensalCard'));
    assert.ok(dashboard.indexOf('${receitaMensalCard') < dashboard.indexOf('Clientes com Vencimento Próximo'));
    assert.ok(dashboard.indexOf('Clientes com Vencimento Próximo') < dashboard.lastIndexOf('${prioridadesDoDiaHtml}'));
    assert.match(dashboard, /const bonusProgramados = clientes/);
    assert.match(dashboard, /dashboard-bonus-track/);
    assert.match(dashboard, /bonusProgramados\.slice\(0, 3\)/);
    assert.match(dashboard, /bonusAplicadosMes/);
    assert.match(dashboard, /aplicado\(s\) neste mês/);
    assert.match(fonte, /name="bonus" onchange="this\.form\.submit\(\)" aria-label="Filtrar clientes por bônus"/);
    assert.match(fonte, /\['disponivel', 'Bônus disponível'\]/);
    assert.match(fonte, /\['programado', 'Bônus programado'\]/);
    assert.match(fonte, /\['aplicado', 'Bônus aplicado'\]/);
});

test('painel alterna entre modo claro e noturno sem gravar configuração do cliente', () => {
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(fonte, /class="navlink theme-toggle"/);
    assert.match(fonte, /julianPlayTema/);
    assert.match(fonte, /data-tema="noturno"/);
    assert.match(fonte, /atualizarTema\(document\.documentElement\.dataset\.tema !== 'noturno'\)/);
    assert.match(fonte, /Alternar modo noturno/);
    assert.match(fonte, /Alternar modo claro/);
    assert.match(fonte, /flex-wrap: nowrap;/);
    assert.match(fonte, /overflow-x: auto;/);
    assert.match(fonte, /\.theme-toggle \{[\s\S]*background: transparent;/);
    assert.match(fonte, /html\[data-tema="noturno"\] \.app-chip,[\s\S]*\.device-chip,[\s\S]*\.selected-chip/);
    assert.match(fonte, /html\[data-tema="noturno"\] \.installed-chip \{ background: #153d32;/);
    assert.match(fonte, /html\[data-tema="noturno"\] \.revenue-real,[\s\S]*\.clients-table \{ background: #1b2a3e;/);
    assert.match(fonte, /html\[data-tema="noturno"\] \.revenue-bar \{ background: #35475e;/);
    assert.match(fonte, /html\[data-tema="noturno"\] \.model-choice \{ background: linear-gradient\(180deg, #1d2c41, #18263a\);/);
    assert.match(fonte, /html\[data-tema="noturno"\] \.danger-zone \{ background: #2d2530; border-color: #70424e; color: #e4edf9;/);
    assert.match(fonte, /html\[data-tema="noturno"\] body::before \{[\s\S]*mix-blend-mode: screen;/);
    assert.match(fonte, /linear-gradient\(145deg, #101b2b 0%, #13273a 48%, #18243d 100%\)/);
    assert.match(fonte, /function bandeiraPaisTelefone\(cliente = \{\}\)/);
    assert.doesNotMatch(fonte, /flagcdn\.com/);
    assert.match(fonte, /\/assets\/flags\/\$\{String\(codigo \|\| 'BR'\)\.toLowerCase\(\)\}\.png/);
    assert.match(fonte, /cliente-editor-form/);
    assert.match(fonte, /\$\{escapar\(item\.pais\)\} - \$\{escapar\(item\.codigo\)\} \(\+\$\{escapar\(item\.ddi\)\}\)/);
    assert.match(fonte, /grid-template-columns: minmax\(150px, 180px\) minmax\(110px, 1fr\)/);
    assert.match(fonte, /form\[method="get"\] input\[name="busca"\]/);
    assert.match(fonte, /instant-search-clear/);
    assert.match(fonte, /filtrarResultadosVisiveis\(\);/);
    assert.match(fonte, /atualizarTodosClientes\(\);/);
    assert.match(fonte, /id="clientes-resultados"/);
    assert.match(fonte, /url\.searchParams\.set\('porPagina', campo\.value\.trim\(\) \?'100'/);
    assert.match(fonte, /campo\.value = '';/);
});

test('manutenção permite alternar a visualização somente das senhas de confirmação', () => {
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(fonte, /function campoSenhaConfirmacao\(attrs = ''\)/);
    assert.match(fonte, /data-password-toggle/);
    assert.match(fonte, /password-toggle-button/);
    assert.match(fonte, /campo\.type = mostrar \?'text' : 'password'/);
    assert.match(fonte, /Mostrar senha/);
    assert.match(fonte, /Ocultar senha/);
    assert.match(fonte, /action="\/manutencao\/backups\/testar-restauracao"[\s\S]*campoSenhaConfirmacao/);
    assert.match(fonte, /action="\/manutencao\/backups\/exportar"[\s\S]*campoSenhaConfirmacao/);
});

test('Atendimentos usa filtros responsivos sem alterar envio da busca e status', () => {
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes/clientesRoute.js'), 'utf8');
    assert.match(fonte, /class="atendimentos-filters" method="get" action="\/atendimentos"/);
    assert.match(fonte, /name="busca" aria-label="Buscar cliente ou motivo"/);
    assert.match(fonte, /name="status" aria-label="Filtrar atendimentos por status" onchange="this.form.submit\(\)"/);
    assert.match(fonte, /\.atendimentos-filters \{\s*display: flex;/);
    assert.match(fonte, /\.atendimentos-filters input, \.atendimentos-filters select \{ flex-basis: 100%;/);
});

test('CRM distribui relatório e preserva ações e dados dos leads', () => {
    const vm = require('node:vm');
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes/clientesRoute.js'), 'utf8');
    const trecho = fonte.slice(fonte.indexOf('function tabelaLeads('), fonte.indexOf('function telaEditarLead('));
    const contexto = vm.createContext({
        escapar: valor => String(valor).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        icon: () => '', classeStatusLead: () => 'muted', rotuloStatusLead: valor => valor,
        formatarDataHoraCurta: valor => valor, cardsFunilCrm: () => '', formularioLead: () => ''
    });
    vm.runInContext(trecho, contexto);
    const html = contexto.telaCrm({
        leads: [{ id: 7, nome: 'Lead <teste>', observacoes: 'Texto longo '.repeat(50), status: 'novo' }],
        clientes: [{ id: 3, nome: 'Cliente teste' }],
        relatorio: { porStatus: [{ nome: 'novo', quantidade: 1 }], porOrigem: [{ nome: 'Indicação', quantidade: 1 }] }
    });
    assert.match(html, /class="crm-report-grid"/);
    assert.equal((html.match(/class="crm-report-row"/g) || []).length, 2);
    assert.doesNotMatch(html, /class="client-row"/);
    for (const label of ['Lead', 'Funil', 'Agenda', 'Histórico', 'Ações']) {
        assert.ok(html.includes(`data-label="${label}"`));
    }
    for (const acao of ['enviar', 'status', 'criar-cliente', 'editar', 'excluir', 'converter']) {
        assert.ok(html.includes(`/crm/7/${acao}`));
    }
    assert.match(html, /Lead &lt;teste>/);
    assert.match(html, /value="3"/);
    assert.match(html, /@media\(max-width:640px\)/);
    assert.match(contexto.telaCrm({}), /Nenhum lead encontrado/);
    assert.equal((contexto.telaCrm({}).match(/Sem dados\./g) || []).length, 2);
});

test('CRM oferece planos cadastrados e envia abordagem identificada ao lead', () => {
    const vm = require('node:vm');
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes/clientesRoute.js'), 'utf8');
    const rotasCrm = fs.readFileSync(path.join(repoRoot, 'routes/crmRoute.js'), 'utf8');
    const inicio = fonte.indexOf('function mensagemLeadPadrao(');
    const fim = fonte.indexOf('function cardsFunilCrm(', inicio);
    const contexto = vm.createContext({
        ehPlanoBonusMensal: plano => plano.nome === 'Bônus Mensal'
    });
    vm.runInContext(fonte.slice(inicio, fim), contexto);

    const mensagem = contexto.mensagemLeadPadrao(
        { nome: 'André', interesse: 'Mensal' },
        { nomeEmpresaRobo: 'Julian Play' },
        [
            { nome: 'Bônus Mensal', valor: 'valor a consultar', valorConfigurado: false },
            { nome: 'Mensal', valor: '35,00', valorConfigurado: true },
            { nome: 'Anual', valor: '300,00', valorConfigurado: true }
        ]
    );

    assert.match(mensagem, /Aqui é da \*Julian Play\*/);
    assert.match(mensagem, /\*1\* - Mensal \(R\$ 35,00\)/);
    assert.match(mensagem, /\*2\* - Anual \(R\$ 300,00\)/);
    assert.doesNotMatch(mensagem, /Bônus Mensal/);
    assert.match(mensagem, /número do plano/);
    assert.match(fonte, /label: 'Plano de interesse'/);
    assert.match(fonte, /listarPlanosComerciais\(\)/);
    assert.match(rotasCrm, /mensagemLeadPadrao\(lead, config, planos\)/);
});

test('upload multipart ignora o campo CSRF e extrai o arquivo real', () => {
    const { extrairArquivoMultipart, validarCsrfMultipart } = require('../services/uploadMultipartService');
    const boundary = 'julian-play-boundary';
    const csrf = 'a'.repeat(64);
    const png = Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        Buffer.from('imagem-de-teste')
    ]);
    const corpo = Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="_csrf"\r\n\r\n${csrf}\r\n`),
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="logo"; filename="Logo 1.png"\r\nContent-Type: image/png\r\n\r\n`),
        png,
        Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);

    const upload = extrairArquivoMultipart(corpo, boundary, 'logo');
    assert.equal(upload.filename, 'Logo 1.png');
    assert.equal(upload.campo, 'logo');
    assert.equal(upload.campos._csrf, csrf);
    assert.deepEqual(upload.buffer, png);
    assert.doesNotThrow(() => validarCsrfMultipart({ headers: { cookie: `julian_csrf=${csrf}` } }, upload));
    assert.throws(
        () => validarCsrfMultipart({ headers: { cookie: `julian_csrf=${'b'.repeat(64)}` } }, upload),
        /expirada ou invalida/i
    );
});

test('upload de imagem rejeita texto com extensao PNG', () => {
    const { validarImagemUpload } = require('../services/uploadMultipartService');
    assert.throws(
        () => validarImagemUpload('logo.png', Buffer.from('a'.repeat(64))),
        /imagem valida/
    );
});

test('tela do WhatsApp permite voltar ao painel', () => {
    const fs = require('fs');
    const rota = fs.readFileSync(path.join(__dirname, '..', 'routes', 'qrRoute.js'), 'utf8');
    assert.match(rota,/class="voltar-painel" href="\/clientes">Voltar ao painel/);
});

test('tela do WhatsApp permanece protegida pelo login do painel', () => {
    const fs = require('fs');
    const bot = fs.readFileSync(path.join(__dirname, '..', 'bot.js'), 'utf8');
    assert.ok(bot.indexOf('app.use(protegerPainel);') < bot.indexOf("app.use('/', qrRoute);"));
});

test('inicializacao do painel restaura a chave persistente do cofre antes dos servicos', () => {
    const fs = require('fs');
    const bot = fs.readFileSync(path.join(__dirname, '..', 'bot.js'), 'utf8');
    assert.match(bot, /obterChaveCofrePersistente/);
    assert.ok(bot.indexOf('process.env.JULIAN_SECRET_KEY = obterChaveCofrePersistente') < bot.indexOf("require('./services/authService')"));
});

test('inicializacao do WhatsApp possui recuperacao segura e limitada', () => {
    const fs = require('fs');
    const whatsapp = fs.readFileSync(path.join(__dirname, '..', 'config', 'whatsapp.js'), 'utf8');
    const bot = fs.readFileSync(path.join(__dirname, '..', 'bot.js'), 'utf8');
    assert.match(whatsapp, /WWEBJS_RECONEXAO_MAX_TENTATIVAS/);
    assert.match(whatsapp, /Reconexao automatica interrompida/);
    assert.match(whatsapp, /agendarReconexao\(\);/);
    assert.match(bot, /agendarSupervisaoInicialWhatsApp/);
    assert.match(bot, /\[45000, 120000\]/);
    assert.match(bot, /limparSessao: false/);
});

test('WhatsApp usa Web atual por padrão, permite cache explícito e não repete texto sem resposta', () => {
    const whatsapp = fs.readFileSync(path.join(__dirname, '..', 'config', 'whatsapp.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(__dirname, '..', 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(whatsapp, /WWEBJS_WEB_VERSION/);
    assert.doesNotMatch(whatsapp, /2\.3000\.1047557390/);
    assert.match(whatsapp, /if \(!WEB_VERSION_PIN\) return ''/);
    assert.match(whatsapp, /webVersionCache: \{ type: 'none' \}/);
    assert.match(whatsapp, /webVersionCache:\s*\{/);
    assert.match(whatsapp, /strict:\s*true/);
    const vm = require('node:vm');
    const configuracao = whatsapp.slice(whatsapp.indexOf('const DATA_DIR ='), whatsapp.indexOf('const TAKEOVER_ATIVO ='));
    const perfilRecuperado = '.wwebjs_auth-recuperado';
    const usarVersaoAtual = vm.runInNewContext(configuracao + '; [AUTH_DATA_PATH, WEB_VERSION_CACHE_ATIVO];', {
        process: { env: { DATA_DIR: 'dados' } },
        __dirname,
        path,
        fs: {
            readFileSync: () => JSON.stringify({ perfil: perfilRecuperado, usarVersaoAtual: true, versaoWeb: '2.3000.1' }),
            existsSync: () => true
        }
    });
    assert.equal(usarVersaoAtual[0], path.join('dados', perfilRecuperado));
    assert.equal(usarVersaoAtual[1], false);
    const politica = whatsapp.slice(whatsapp.indexOf('const WEB_VERSION_PIN ='), whatsapp.indexOf('const TAKEOVER_ATIVO ='));
    for (const [env, recuperacao, esperado] of [
        [{}, {}, false],
        [{ WWEBJS_WEB_VERSION: 'versao-teste' }, {}, true],
        [{}, { versaoWeb: '2.3000.1' }, true]
    ]) {
        const contexto = { process: { env }, recuperacao, path, fs: { existsSync: () => true }, CACHE_DATA_PATH: 'cache', PROJECT_CACHE_DATA_PATH: 'projeto' };
        vm.createContext(contexto);
        vm.runInContext(politica + '; resultado = WEB_VERSION_CACHE_ATIVO;', contexto);
        assert.equal(contexto.resultado, esperado);
    }
    assert.match(clientes, /waitUntilMsgSent:\s*true/);
    assert.match(clientes, /nao repetindo para evitar duplicidade/);
});

test('manutencao oferece recuperacao segura do WhatsApp sem apagar a sessao', () => {
    const fs = require('fs');
    const clientes = fs.readFileSync(path.join(__dirname, '..', 'routes', 'clientesRoute.js'), 'utf8');
    const whatsapp = fs.readFileSync(path.join(__dirname, '..', 'routes', 'manutencaoWhatsappRoute.js'), 'utf8');
    assert.match(clientes, /action="\/manutencao\/whatsapp\/reconectar"/);
    assert.match(whatsapp, /router\.post\('\/manutencao\/whatsapp\/reconectar'/);
    assert.match(whatsapp, /recuperarWhatsAppAutomaticamente\(\{\s*limparSessao: false,/);
});

test('saude do robo usa textos em portugues acentuados', () => {
    const fs = require('fs');
    const rota = fs.readFileSync(path.join(__dirname, '..', 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /Saúde do robô/);
    assert.match(rota, /atendimento automático está recebendo e respondendo mensagens/);
    assert.match(rota, /Corrigir conexão/);
    assert.match(rota, /WhatsApp do robô/);
    assert.doesNotMatch(rota, /Saude do robo/);
});

test('pagina de campanhas exibe campanhas disponiveis e permite disparo', () => {
    const fs = require('fs');
    const rota = fs.readFileSync(path.join(__dirname, '..', 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /Campanhas disponíveis/);
    assert.match(rota, /action="\/clientes\/disparar-amizade-presente"/);
    assert.match(rota, /totalElegiveis/);
    assert.match(rota, /Fora do horário permitido/);
    assert.match(rota, /Aguarde a janela permitida/);

    const rotaDisparo = rota.slice(rota.indexOf("router.post('/clientes/disparar-amizade-presente'"));
    assert.ok(
        rotaDisparo.indexOf('if (!campanhaDentroHorario(config))') < rotaDisparo.indexOf('const campanha = await criarCampanha'),
        'o horário deve ser validado antes de criar o histórico da campanha'
    );
});

test('aniversario aceita somente dia e mes sem inventar ano', () => {
    const aniversario = require('../utils/aniversario');
    assert.equal(aniversario.normalizarAniversario('08/04'), '04-08');
    assert.equal(aniversario.normalizarAniversario('1998-04-08'), '04-08');
    assert.equal(aniversario.formatarAniversario('04-08'), '08/04');
    assert.equal(aniversario.normalizarAniversario('29/02'), '02-29');
    assert.throws(() => aniversario.normalizarAniversario('31/04'), /DD\/MM/);
});

test('cadastro e aviso anual usam aniversario sem ano', () => {
    const resultado = executarIsolado(`(async()=>{const c=require('./services/clientes');const partes=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(partes.map(x=>[x.type,x.value]));const salvo=await c.salvarCliente({nome:'Cliente Aniversario',telefone:'5511999991234',nascimento:v.day+'/'+v.month,status:'ativo'});const lista=await c.listarClientesAniversarioHoje(new Date().getFullYear());let invalida=false;try{await c.salvarCliente({nome:'Data Invalida',telefone:'5511999994321',nascimento:'31/04'})}catch(e){invalida=/DD\\/MM/.test(e.message)}process.stdout.write(JSON.stringify({nascimento:salvo.nascimento,encontrado:lista.some(x=>x.id===salvo.id),invalida}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.match(retorno.nascimento, /^\d{2}-\d{2}$/);
        assert.equal(retorno.encontrado, true);
        assert.equal(retorno.invalida, true);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('campo de endereco MAC aceita todas as letras e numeros na tela', () => {
    const fs = require('fs');
    const rota = fs.readFileSync(path.join(__dirname, '..', 'routes', 'clientesRoute.js'), 'utf8');
    const inicio = rota.indexOf('function formatarMac(valor)');
    const fim = rota.indexOf('function atualizarPlano()', inicio);
    const codigo = rota.slice(inicio, fim);
    const formatarMac = Function(`${codigo}; return formatarMac;`)();

    assert.equal(formatarMac('g1-h2:i3.j4/k5 l6'), 'G1:H2:I3:J4:K5:L6');
    assert.equal(formatarMac('z9y8x7w6v5u4'), 'Z9:Y8:X7:W6:V5:U4');
});

test('modelo de teste expirado convida para assinatura e inclui planos dinamicos', () => {
    const resultado = executarIsolado(`(async()=>{const m=require('./services/modelosMensagem');const modelos=await m.listarModelos();const modelo=modelos.find(item=>item.chave===m.CHAVE_MODELO_TESTE_EXPIRADO_ASSINATURA);const mensagem=await m.montarMensagemTesteExpiradoAssinatura({nome:'Ana Cliente'},'1 - Mensal — R$ 35,00\\n2 - Trimestral — R$ 96,00');process.stdout.write(JSON.stringify({modelo:{plano:modelo?.plano,titulo:modelo?.titulo,ativo:modelo?.ativo},mensagem}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.deepEqual(retorno.modelo, {
            plano: 'teste_expirado',
            titulo: 'Teste grátis encerrado — convite para assinatura',
            ativo: 1
        });
        assert.match(retorno.mensagem, /Olá, \*Ana\*!/);
        assert.match(retorno.mensagem, /Mensal — R\$ 35,00/);
        assert.match(retorno.mensagem, /Trimestral — R\$ 96,00/);
        assert.match(retorno.mensagem, /responda \*atendente\*/i);
        const renovacao = fs.readFileSync(path.join(repoRoot, 'services', 'renovacaoAutomatica.js'), 'utf8');
        const mensagens = fs.readFileSync(path.join(repoRoot, 'services', 'mensagemService.js'), 'utf8');
        assert.match(renovacao, /await montarMensagemTesteExpiradoAssinatura\(cliente, menuRenovacao\(planos\)\)/);
        assert.match(mensagens, /function sinalizarDigitacao/);
        assert.match(mensagens, /await sinalizarDigitacao\(client, to\)/);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('servidor preserva endereco MAC alfanumerico ao salvar cliente', () => {
    const resultado = executarIsolado(`(async()=>{const c=require('./services/clientes');const salvo=await c.salvarCliente({nome:'Cliente MAC',telefone:'5511999999876',enderecoMac:'z9-y8:x7.w6/v5 u4',acessoAppNome:['Aplicativo'],acessoEnderecoMac:['g1-h2:i3.j4/k5 l6'],status:'ativo'});process.stdout.write(JSON.stringify({legado:salvo.enderecoMac,acesso:JSON.parse(salvo.acessosApp)[0].enderecoMac}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            legado: 'Z9:Y8:X7:W6:V5:U4',
            acesso: 'G1:H2:I3:J4:K5:L6'
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('salva e atualiza quem indicou o cliente sem alterar a origem', () => {
    const resultado = executarIsolado(`(async()=>{const c=require('./services/clientes');const criado=await c.salvarCliente({nome:'Cliente Indicado',telefone:'5511999998010',origem:'Indicação pessoal',indicadoPor:'Maria da Silva',status:'ativo'});const atualizado=await c.salvarCliente({...criado,indicadoPor:'João Santos'});process.stdout.write(JSON.stringify({origem:atualizado.origem,indicadoPor:atualizado.indicadoPor}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            origem: 'Indicação pessoal',
            indicadoPor: 'João Santos'
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('busca clientes por MAC, usuario IPTV, dispositivo, painel e indicador', () => {
    const resultado = executarIsolado(`(async()=>{
        const c=require('./services/clientes');
        await c.salvarCliente({
            nome:'Cliente Busca Ampliada',telefone:'5511999998123',usuario:'iptv-especial',
            enderecoMac:'Z9:Y8:X7:W6:V5:U4',dispositivosSelecionados:['Fire TV Sala'],
            paineisSelecionados:['Sigma Genial'],origem:'Indicação pessoal',indicadoPor:'Parceiro Ouro',status:'ativo'
        });
        const termos=['Z9:Y8','iptv-especial','Fire TV Sala','Sigma Genial','Parceiro Ouro'];
        const encontrados=[];
        for(const termo of termos) encontrados.push((await c.listarClientes({busca:termo})).map(x=>x.nome));
        process.stdout.write(JSON.stringify(encontrados));process.exit(0);
    })().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const encontrados = JSON.parse(resultado.stdout);
        assert.equal(encontrados.length, 5);
        encontrados.forEach(lista => assert.deepEqual(lista, ['Cliente Busca Ampliada']));
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('auditoria registra alteracoes operacionais com responsavel e sem senhas', () => {
    const resultado = executarIsolado(`(async()=>{
        const c=require('./services/clientes');const a=require('./services/clienteAuditoriaService');
        const criado=await c.salvarCliente({nome:'Cliente Auditável',telefone:'5511999998222',plano:'Mensal',senha:'segredo-antigo',bonusMeses:2,status:'ativo'},{responsavel:'admin',origem:'painel_cliente'});
        await c.salvarCliente({...criado,plano:'Trimestral',senha:'segredo-novo',bonusMeses:1,paineisSelecionados:['Painel Novo']},{responsavel:'operador',origem:'painel_cliente',motivo:'Renovação solicitada'});
        const eventos=await a.listarAuditoriaCliente(criado.id);
        process.stdout.write(JSON.stringify(eventos));process.exit(0);
    })().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const eventos = JSON.parse(resultado.stdout);
        assert.ok(eventos.some(item => item.campo === 'Plano' && item.valorAnterior === 'Mensal' && item.valorNovo === 'Trimestral'));
        assert.ok(eventos.some(item => item.campo === 'Bônus disponíveis' && item.responsavel === 'operador'));
        assert.ok(eventos.some(item => item.campo === 'Painéis' && item.motivo === 'Renovação solicitada'));
        assert.equal(JSON.stringify(eventos).includes('segredo-antigo'), false);
        assert.equal(JSON.stringify(eventos).includes('segredo-novo'), false);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('filtros de renovacao separam hoje, tres dias e teste vencido', () => {
    const resultado = executarIsolado(`(async()=>{
        const c=require('./services/clientes');
        const iso=(dias)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+dias);return d.toISOString().slice(0,19)};
        await c.salvarCliente({nome:'Vence Hoje',telefone:'5511999998301',plano:'Mensal',dataVencimento:iso(0),status:'ativo'});
        await c.salvarCliente({nome:'Vence Em Dois',telefone:'5511999998302',plano:'Mensal',dataVencimento:iso(2),status:'ativo'});
        await c.salvarCliente({nome:'Teste Vencido',telefone:'5511999998303',plano:'Teste Grátis',dataInicio:iso(-3),dataVencimento:iso(-2),horasTeste:'24 horas',status:'expirado'});
        const nomes=async renovacao=>(await c.listarClientes({renovacao})).map(x=>x.nome).sort();
        process.stdout.write(JSON.stringify({hoje:await nomes('hoje'),tres:await nomes('tres_dias'),teste:await nomes('teste_vencido')}));process.exit(0);
    })().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.deepEqual(retorno.hoje, ['Vence Hoje']);
        assert.deepEqual(retorno.tres, ['Vence Em Dois', 'Vence Hoje']);
        assert.deepEqual(retorno.teste, ['Teste Vencido']);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('lista de clientes preserva tabela limpa sem caixas de selecao em lote', () => {
    const rota = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /router\.post\('\/clientes\/acoes-lote'/);
    assert.match(rota, /\.slice\(0, 50\)/);
    assert.doesNotMatch(rota, /id="form-acoes-lote"/);
    assert.doesNotMatch(rota, /form="form-acoes-lote"/);
    assert.match(rota, /req\.usuarioPainel/);
});

test('cards operacionais exibem informacoes completas sem reticencias', () => {
    const rota = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /\.client-summary-metrics \.metric-value[\s\S]*white-space: normal/);
    assert.doesNotMatch(rota, /rotuloCurto\(origem/);
    assert.doesNotMatch(rota, /rotuloCurto\(ultimaInteracao/);
});

test('layout oferece botao de voltar ao topo somente em paginas longas e roladas', () => {
    const rota = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /class="back-to-top"/);
    assert.match(rota, /documentElement\.scrollHeight > window\.innerHeight \+ 160/);
    assert.match(rota, /window\.scrollY > 80/);
    assert.match(rota, /window\.scrollTo\(\{ top: 0, behavior: 'smooth' \}\)/);
    assert.match(rota, /aria-label="Voltar ao topo da página"/);
});

test('historicos da ficha respeitam o espacamento interno dos paineis', () => {
    const rota = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /\.panel > \.form-section[\s\S]*padding-left: 28px/);
    assert.match(rota, /class="fields panel-content"/);
    assert.match(rota, /\.panel-content \{[\s\S]*padding: 28px/);
});

test('paginacoes permitem escolher quantidade com padrao inicial de cinco', () => {
    const rota = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /const OPCOES_POR_PAGINA = \[5, 10, 20, 40, 60, 80, 100\]/);
    assert.match(rota, /function quantidadePorPagina\(valor, padrao = 5\)/);
    assert.match(rota, /aria-label="Quantidade por página"/);
    assert.match(rota, /parametroPorPagina = 'porPagina'/);
    assert.match(rota, /parametroPorPagina: 'historicoPorPagina'/);
    assert.match(rota, /parametroPorPagina: 'linhaPorPagina'/);
    assert.match(rota, /const FINANCEIRO_POR_PAGINA = 5/);
    assert.match(rota, /const DASHBOARD_VENCIMENTOS_POR_PAGINA = 3/);
});

test('dashboard mantem tres vencimentos por pagina e permite rolagem', () => {
    const rota = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /ativo === 'painel' \? 'dashboard-page'/);
    assert.match(rota, /@media \(min-width: 981px\) \{[\s\S]*\.dashboard-page \.dashboard-metrics \.metric/);
    assert.match(rota, /function quantidadeVencimentosDashboard\(\) \{\s*return DASHBOARD_VENCIMENTOS_POR_PAGINA;/);
    assert.doesNotMatch(rota, /window\.innerHeight - lista\.getBoundingClientRect\(\)\.top/);
    assert.match(rota, /DASHBOARD_VENCIMENTOS_POR_PAGINA = 3/);
    assert.match(rota, /data-dashboard-due-list/);
    assert.match(rota, /mostrarQuantidade: false/);
    assert.match(rota, /class="back-to-top"/);
    assert.match(rota, /window\.scrollTo\(\{ top: 0, behavior: 'smooth' \}\)/);
});

test('aba do navegador usa a logo configurada como icone', () => {
    const rotaClientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    const rotaLogin = fs.readFileSync(path.join(repoRoot, 'routes', 'authRoute.js'), 'utf8');

    assert.match(rotaClientes, /<link rel="icon" href="\$\{escapar\(logoUrl \|\| '\/assets\/Logo\.png'\)\}">/);
    assert.match(rotaLogin, /<link rel="icon" href="\$\{escapar\(logoUrl \|\| '\/assets\/Logo\.png'\)\}">/);
});

test('Bônus Mensal consome um crédito uma única vez e registra no Financeiro', () => {
    const resultado = executarIsolado(`(async()=>{
        const c=require('./services/clientes');
        const p=require('./services/tiposPlanos');
        const db=require('./database/sqlite');
        const planos=await p.listarTiposPlanos();
        const mensal=planos.find(x=>x.nome==='Mensal');
        const bonus=planos.find(x=>x.nome==='Bônus Mensal');
        const base={nome:'Cliente Bônus',telefone:'5511999998011',tipoPlanoId:String(mensal.id),plano:'Mensal',diasContrato:30,valorPlano:'35,00',dataInicio:'2026-08-01T00:00',dataVencimento:'2026-09-01T23:59',bonusMeses:2,status:'ativo'};
        const criado=await c.salvarCliente(base);
        const primeiro=await c.salvarCliente({...criado,tipoPlanoId:String(bonus.id),dataInicio:'2026-09-02T00:00',dataVencimento:'2026-10-02T23:59'});
        if(primeiro.valorPlano !== '35,00') throw new Error('valor contratado alterado pelo bônus');
        const repetido=await c.salvarCliente({...primeiro,tipoPlanoId:String(bonus.id),dataInicio:'2026-09-02T00:00',dataVencimento:'2026-10-02T23:59'});
        const segundo=await c.salvarCliente({...repetido,tipoPlanoId:String(bonus.id),dataInicio:'2026-10-03T00:00',dataVencimento:'2026-11-03T23:59'});
        let semSaldo=false;
        try { await c.salvarCliente({...segundo,tipoPlanoId:String(bonus.id),dataInicio:'2026-11-04T00:00',dataVencimento:'2026-12-04T23:59'}); } catch (erro) { semSaldo=/não possui bônus disponível/i.test(erro.message); }
        await db.ready;
        const pagamentos=await new Promise((ok,no)=>db.all("SELECT plano, valorTotal, formaPagamento FROM cliente_pagamentos WHERE clienteId=? ORDER BY id",[criado.id],(e,r)=>e?no(e):ok(r)));
        const notas=await c.listarNotasCliente(criado.id);
        process.stdout.write(JSON.stringify({primeiroSaldo:primeiro.bonusMeses,repetidoSaldo:repetido.bonusMeses,segundoSaldo:segundo.bonusMeses,semSaldo,pagamentos,temNota:notas.some(x=>x.texto.includes('Bônus mensal utilizado'))}));
        process.exit(0);
    })().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.equal(retorno.primeiroSaldo, 1);
        assert.equal(retorno.repetidoSaldo, 1);
        assert.equal(retorno.segundoSaldo, 0);
        assert.equal(retorno.semSaldo, true);
        assert.deepEqual(retorno.pagamentos, [
            { plano: 'Bônus Mensal', valorTotal: '0,00', formaPagamento: 'Bônus mensal' },
            { plano: 'Bônus Mensal', valorTotal: '0,00', formaPagamento: 'Bônus mensal' }
        ]);
        assert.equal(retorno.temNota, true);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('painel removido nao e reintroduzido pelas conexoes do cliente', () => {
    const resultado = executarIsolado(`(async()=>{const c=require('./services/clientes');const base={nome:'Cliente Painel',telefone:'5511999996789',paineisSelecionados:['Painel A','Painel Sigma'],paineisSelecionadosPresentes:'1',acessoAppNome:['App A','App Sigma'],acessoPainel:['Painel A','Painel Sigma'],status:'ativo'};const criado=await c.salvarCliente(base);const atualizado=await c.salvarCliente({...base,id:criado.id,paineisSelecionados:['Painel A']});process.stdout.write(JSON.stringify({paineis:JSON.parse(atualizado.paineisSelecionados),acessos:JSON.parse(atualizado.acessosApp).map(item=>item.painel)}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            paineis: ['Painel A'],
            acessos: ['Painel A', '']
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('migracao remove ano de aniversarios ISO existentes', () => {
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');await db.ready;const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,e=>e?no(e):ok()));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));await run("INSERT INTO clientes(nome,telefone,nascimento) VALUES('Legado','5511999999999','1998-04-08')");await require('./database/migrations/007-aniversario-dia-mes').up({run});const cliente=await get("SELECT nascimento FROM clientes WHERE nome='Legado'");process.stdout.write(JSON.stringify(cliente));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { nascimento: '04-08' });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('cliente novo exige consentimento explicito para entrar em campanhas', () => {
    const resultado = executarIsolado(`(async()=>{const c=require('./services/clientes');const agora=new Date();const vencimento=new Date(agora.getTime()+30*86400000);const base={nome:'Cliente Teste',telefone:'5511999990000',tipoPlanoId:'1',diasContrato:30,valorPlano:'10,00',dataInicio:agora.toISOString(),dataVencimento:vencimento.toISOString(),status:'ativo'};const sem=await c.salvarCliente(base);const antes=await c.listarClientesAtivosComerciais();const com=await c.salvarCliente({...base,id:sem.id,whatsappMarketingConsentimento:'1'});const depois=await c.listarClientesAtivosComerciais();process.stdout.write(JSON.stringify({sem:sem.whatsappMarketingConsentimento,antes:antes.length,com:com.whatsappMarketingConsentimento,depois:depois.length}));})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { sem: 0, antes: 0, com: 1, depois: 1 });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('backup verificado pode ser copiado para armazenamento externo', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const m=require('./services/manutencao');const b=await m.criarBackupAutomatico();const externa=path.join(${JSON.stringify(require('os').tmpdir())},'julian-play-backup-externo-'+Date.now());const destino=await m.copiarBackupExterno(b.nome,externa);const exercicio=await m.executarExercicioRestauracaoMensal('',{caminhoArquivo:destino,origem:'externa'});process.stdout.write(JSON.stringify({db:fs.existsSync(destino),manifesto:fs.existsSync(destino+'.json'),status:exercicio.status,origem:exercicio.origem,hash:exercicio.hashSha256}));fs.rmSync(externa,{recursive:true,force:true});})().catch(e=>{console.error(e);process.exit(1)})`, {timeout:90000});
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.equal(retorno.db, true);
        assert.equal(retorno.manifesto, true);
        assert.equal(retorno.status, 'aprovado');
        assert.equal(retorno.origem, 'externa');
        assert.match(retorno.hash, /^[a-f0-9]{64}$/);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('painel só confirma cópia fora do computador após cópia externa recente', () => {
    const resultado = executarIsolado(`(()=>{const m=require('./services/manutencao');const local=m.avaliarDestinoBackupExterno({backupExternoAtivo:'1',backupExternoPasta:'C:\\Backups'});const pendente=m.avaliarDestinoBackupExterno({backupExternoAtivo:'1',backupExternoPasta:'C:\\Backups',backupExternoForaComputador:'1'});const fora=m.avaliarDestinoBackupExterno({backupExternoAtivo:'1',backupExternoPasta:'C:\\Backups',backupExternoForaComputador:'1',ultimoBackupExterno:new Date().toISOString()});const outroDestino=m.avaliarDestinoBackupExterno({backupExternoAtivo:'1',backupExternoPasta:'C:\\Backups',backupExternoForaComputador:'1',ultimoBackupExterno:new Date().toISOString(),ultimoBackupExternoPasta:'C:\\OutraPasta'});process.stdout.write(JSON.stringify({local:local.protegidaContraPerdaDoComputador,pendente:pendente.protegidaContraPerdaDoComputador,nivelPendente:pendente.nivel,fora:fora.protegidaContraPerdaDoComputador,nivelFora:fora.nivel,outroDestino:outroDestino.protegidaContraPerdaDoComputador}))})()`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { local: false, pendente: false, nivelPendente: 'fora_computador_pendente', fora: true, nivelFora: 'fora_computador', outroDestino: false });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('copia externa mantem somente os cinco backups mais recentes', () => {
    const resultado = executarIsolado(`(()=>{const fs=require('fs');const path=require('path');const os=require('os');const m=require('./services/manutencao');const pasta=fs.mkdtempSync(path.join(os.tmpdir(),'julian-retencao-externa-'));for(let i=1;i<=7;i+=1){const nome='clientes-2026010'+i+'-00000'+i+'.db';const arquivo=path.join(pasta,nome);fs.writeFileSync(arquivo,'backup-'+i);fs.writeFileSync(arquivo+'.json',JSON.stringify({i}));const data=new Date(Date.UTC(2026,0,i));fs.utimesSync(arquivo,data,data);fs.utimesSync(arquivo+'.json',data,data)}fs.writeFileSync(path.join(pasta,'nao-remover.txt'),'preservar');const retencao=m.aplicarRetencaoBackupsExternos(pasta,5);const arquivos=fs.readdirSync(pasta);const retorno={retencao,bancos:arquivos.filter(x=>x.endsWith('.db')).sort(),manifestos:arquivos.filter(x=>x.endsWith('.db.json')).length,outro:arquivos.includes('nao-remover.txt')};fs.rmSync(pasta,{recursive:true,force:true});process.stdout.write(JSON.stringify(retorno))})()`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.equal(retorno.retencao.removidos, 2);
        assert.equal(retorno.retencao.mantidos, 5);
        assert.equal(retorno.retencao.maximo, 5);
        assert.deepEqual(retorno.bancos, [
            'clientes-20260103-000003.db',
            'clientes-20260104-000004.db',
            'clientes-20260105-000005.db',
            'clientes-20260106-000006.db',
            'clientes-20260107-000007.db'
        ]);
        assert.equal(retorno.manifestos, 5);
        assert.equal(retorno.outro, true);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('backup manual atualiza automaticamente o armazenamento externo configurado', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const os=require('os');const m=require('./services/manutencao');const c=require('./services/configuracoesPainel');const externa=path.join(os.tmpdir(),'julian-play-backup-manual-externo-'+Date.now());const criado=await m.criarBackupManualComCopiaExterna({backupExternoAtivo:'1',backupExternoPasta:externa});const config=await c.obterConfiguracoes();const retorno={nome:criado.backup.nome,copia:criado.copiaExterna,erro:criado.erroCopiaExterna,db:fs.existsSync(criado.copiaExterna),manifesto:fs.existsSync(criado.copiaExterna+'.json'),ultimoBackupExterno:config.ultimoBackupExterno,ultimoBackupExternoPasta:config.ultimoBackupExternoPasta};fs.rmSync(externa,{recursive:true,force:true});process.stdout.write(JSON.stringify(retorno));})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.match(retorno.nome, /^clientes-\d{8}-\d{6}\.db$/);
        assert.equal(retorno.erro, '');
        assert.equal(retorno.db, true);
        assert.equal(retorno.manifesto, true);
        assert.ok(retorno.copia.endsWith(retorno.nome));
        assert.match(retorno.ultimoBackupExterno, /^20\d{2}-\d{2}-\d{2}T/);
        assert.equal(retorno.ultimoBackupExternoPasta, retorno.copia.replace(/\\[^\\]+$/, ''));
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('falha da copia externa nao elimina o backup manual local', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const os=require('os');const m=require('./services/manutencao');const alvo=path.join(os.tmpdir(),'julian-play-destino-invalido-'+Date.now());fs.writeFileSync(alvo,'arquivo impede a criacao da pasta');const criado=await m.criarBackupManualComCopiaExterna({backupExternoAtivo:'1',backupExternoPasta:alvo});const retorno={local:fs.existsSync(criado.backup.caminho),copia:criado.copiaExterna,erro:criado.erroCopiaExterna};fs.rmSync(alvo,{force:true});process.stdout.write(JSON.stringify(retorno));})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const retorno = JSON.parse(resultado.stdout);
        assert.equal(retorno.local, true);
        assert.equal(retorno.copia, '');
        assert.ok(retorno.erro.length > 0);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('backup aplica retencao diaria semanal mensal e comprova restauracao isolada', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const m=require('./services/manutencao');const db=require('./database/sqlite');await db.ready;const criado=await m.criarBackupAutomatico();const pasta=path.dirname(criado.caminho);const agora=new Date('2026-07-28T12:00:00Z');const criar=(nome,data)=>{const destino=path.join(pasta,nome);fs.copyFileSync(criado.caminho,destino);fs.copyFileSync(criado.caminho+'.json',destino+'.json');fs.utimesSync(destino,new Date(data),new Date(data));return destino};criar('clientes-auto-duplicado.db','2026-07-28T08:00:00Z');criar('clientes-auto-semana.db','2026-07-20T08:00:00Z');criar('clientes-auto-mes.db','2026-06-15T08:00:00Z');criar('clientes-auto-antigo.db','2024-01-15T08:00:00Z');fs.utimesSync(criado.caminho,agora,agora);const politica=m.aplicarPoliticaRetencaoBackups({dias:7,semanas:8,meses:6,agora});const nomes=fs.readdirSync(pasta).filter(x=>x.endsWith('.db'));const teste=await m.executarExercicioRestauracaoMensal(criado.nome);const relatorio=m.obterRelatorioUltimaRestauracao();process.stdout.write(JSON.stringify({removidos:politica.removidos,duplicado:nomes.includes('clientes-auto-duplicado.db'),semanal:nomes.includes('clientes-auto-semana.db'),mensal:nomes.includes('clientes-auto-mes.db'),antigo:nomes.includes('clientes-auto-antigo.db'),status:teste.status,mesmo:relatorio.backup===criado.nome,tabelas:teste.tabelas>0}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            removidos: 2,
            duplicado: false,
            semanal: true,
            mensal: true,
            antigo: false,
            status: 'aprovado',
            mesmo: true,
            tabelas: true
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('TOTP aceita somente codigo atual da chave configurada', () => {
    const resultado = executarIsolado(`const s=require('./services/securityService');const segredo='JBSWY3DPEHPK3PXP';const atual=(()=>{const crypto=require('crypto');const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';for(const c of segredo)bits+=a.indexOf(c).toString(2).padStart(5,'0');const bytes=[];for(let i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.slice(i,i+8),2));const contador=Buffer.alloc(8);contador.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=crypto.createHmac('sha1',Buffer.from(bytes)).update(contador).digest();const o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1000000).padStart(6,'0')})();process.stdout.write(JSON.stringify([s.validarTotp(segredo,atual),s.validarTotp(segredo,'000000')]))`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), [true, false]);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('cofre cifra segredos e detecta chave incorreta', () => {
    const resultado = executarIsolado(`const c=require('./services/cofreSegredosService');const x=c.proteger('paypalClientSecret','segredo-real');process.stdout.write(JSON.stringify({cifrado:x.startsWith('jplay:v1:'),claro:c.revelar('paypalClientSecret',x)}))`, { env: { JULIAN_SECRET_KEY: 'chave-de-teste-segura' } });
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { cifrado: true, claro: 'segredo-real' });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('configuracao antiga em texto e migrada sem alterar o valor usado', () => {
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');await db.ready;await new Promise((ok,fail)=>db.run("INSERT INTO configuracoes(chave,valor) VALUES('paypalClientSecret','legado')",e=>e?fail(e):ok()));const c=require('./services/configuracoesPainel');const config=await c.obterConfiguracoes();const linha=await new Promise((ok,fail)=>db.get("SELECT valor FROM configuracoes WHERE chave='paypalClientSecret'",(e,r)=>e?fail(e):ok(r)));process.stdout.write(JSON.stringify({usado:config.paypalClientSecret,cifrado:linha.valor.startsWith('jplay:v1:')}));})().catch(e=>{console.error(e);process.exit(1)})`, { env: { LICENSE_ADMIN_TOKEN: 'token-persistente-da-instalacao' } });
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { usado: 'legado', cifrado: true });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('segredo opcional com chave indisponivel nao bloqueia o acesso ao painel nem sobrescreve o cofre', () => {
    const cifrado = executarIsolado(`const c=require('./services/cofreSegredosService');process.stdout.write(c.proteger('mercadoPagoAccessToken','token-original'))`, { env: { JULIAN_SECRET_KEY: 'chave-original' } });
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');await db.ready;const run=(sql,params=[])=>new Promise((ok,no)=>db.run(sql,params,e=>e?no(e):ok()));const get=(sql,params=[])=>new Promise((ok,no)=>db.get(sql,params,(e,row)=>e?no(e):ok(row)));await run("INSERT INTO configuracoes(chave,valor) VALUES('mercadoPagoAccessToken',?),('painelUsuario','admin'),('painelSenhaHash','hash')",[${JSON.stringify(cifrado.stdout)}]);const config=require('./services/configuracoesPainel');const auth=require('./services/authService');const lido=await config.obterConfiguracoes();const acesso=await config.obterConfiguracoesAcesso();const configurado=await auth.acessoConfigurado();const bruto=await get("SELECT valor FROM configuracoes WHERE chave='mercadoPagoAccessToken'");process.stdout.write(JSON.stringify({indisponivel:lido.segredosIndisponiveis,usuario:acesso.painelUsuario,senha:acesso.painelSenhaHash,configurado,preservado:bruto.valor===${JSON.stringify(cifrado.stdout)}}));db.close()})().catch(e=>{console.error(e);process.exit(1)})`, { env: { JULIAN_SECRET_KEY: 'chave-diferente' } });
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            indisponivel: ['mercadoPagoAccessToken'],
            usuario: 'admin',
            senha: 'hash',
            configurado: true,
            preservado: true
        });
    } finally {
        removerAmbiente(cifrado.ambiente);
        removerAmbiente(resultado.ambiente);
    }
});

test('kit de recuperacao inclui banco e chave somente dentro do pacote cifrado', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const crypto=require('crypto');const m=require('./services/manutencao');const b=await m.criarBackupAutomatico();const arquivo=await m.exportarBackupCriptografado(b.nome,'senha-de-recuperacao-forte');const dados=fs.readFileSync(arquivo);const salt=dados.subarray(8,24),iv=dados.subarray(24,36),tag=dados.subarray(36,52);const d=crypto.createDecipheriv('aes-256-gcm',crypto.scryptSync('senha-de-recuperacao-forte',salt,32),iv);d.setAuthTag(tag);const pacote=JSON.parse(Buffer.concat([d.update(dados.subarray(52)),d.final()]));process.stdout.write(JSON.stringify({magic:dados.subarray(0,8).toString(),formato:pacote.formato,temBanco:!!pacote.bancoBase64,token:pacote.recuperacao.licenseAdminToken}));})().catch(e=>{console.error(e);process.exit(1)})`, { env: { LICENSE_ADMIN_TOKEN: 'TOKEN-RECUPERAVEL' } });
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { magic: 'JPLAYBK2', formato: 'JPLAYBK2', temBanco: true, token: 'TOKEN-RECUPERAVEL' });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('credencial da API do painel e cifrada no banco e aberta no servico', () => {
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');const a=require('./services/appsDispositivos');await db.ready;const painel=await a.salvarPainel({nome:'Painel Seguro',apiUrl:'https://api.exemplo.test',apiUsuario:'usuario-api',apiToken:'token-api'});const bruto=await new Promise((ok,fail)=>db.get('SELECT apiUsuario,apiToken FROM paineis WHERE id=?',[painel.id],(e,r)=>e?fail(e):ok(r)));const aberto=await a.buscarPainelPorId(painel.id);process.stdout.write(JSON.stringify({usuarioCifrado:bruto.apiUsuario.startsWith('jplay:v1:'),tokenCifrado:bruto.apiToken.startsWith('jplay:v1:'),usuario:aberto.apiUsuario,token:aberto.apiToken}));})().catch(e=>{console.error(e);process.exit(1)})`, { env: { LICENSE_ADMIN_TOKEN: 'token-da-instalacao' } });
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { usuarioCifrado: true, tokenCifrado: true, usuario: 'usuario-api', token: 'token-api' });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('senhas de clientes sao cifradas sem quebrar leitura e acessos do app', () => {
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');const c=require('./services/clientes');const salvo=await c.salvarCliente({nome:'Cliente Cofre',telefone:'551188887777',senha:'senha-iptv',senhaApp:'senha-app',acessoApp:['Aplicativo'],acessoSenha:['senha-conexao'],tipoPlanoId:'1',diasContrato:30,valorPlano:'10,00',dataInicio:'2026-07-28T10:00',dataVencimento:'2026-08-28T23:59',status:'ativo'});const bruto=await new Promise((ok,fail)=>db.get('SELECT senha,senhaApp,acessosApp FROM clientes WHERE id=?',[salvo.id],(e,r)=>e?fail(e):ok(r)));const aberto=await c.buscarClientePorId(salvo.id);process.stdout.write(JSON.stringify({senhaCifrada:bruto.senha.startsWith('jplay:v1:'),appCifrada:bruto.senhaApp.startsWith('jplay:v1:'),acessosCifrados:bruto.acessosApp.startsWith('jplay:v1:'),senha:aberto.senha,senhaApp:aberto.senhaApp,acessoSenha:JSON.parse(aberto.acessosApp)[0].senha}));})().catch(e=>{console.error(e);process.exit(1)})`, { env: { LICENSE_ADMIN_TOKEN: 'token-cliente-seguro' } });
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), { senhaCifrada: true, appCifrada: true, acessosCifrados: true, senha: 'senha-iptv', senhaApp: 'senha-app', acessoSenha: 'senha-conexao' });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('pagamento manual exige comprovante, identificador unico e registra estorno sem reduzir acesso', () => {
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');await db.ready;const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,function(e){e?no(e):ok({id:this.lastID,changes:this.changes})}));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));const plano=await run("INSERT INTO tipos_planos(nome,dias,valor) VALUES('Mensal',30,'35,00')");const cliente=await run("INSERT INTO clientes(nome,telefone,plano,tipoPlanoId,diasContrato,valorPlano,dataInicio,dataVencimento,vencimento,status) VALUES(?,?,?,?,?,?,?,?,?,?)",['Cliente Manual','5511999999999','Mensal',plano.id,30,'35,00','2026-07-28T10:00','2026-08-27T23:59','2026-08-27','ativo']);const s=require('./services/pagamentoManualService');await s.registrarCobrancaManual({referencia:'MAN-1',provedor:'paypal_manual',clienteId:cliente.id,plano:'Mensal',tipoPlanoId:plano.id,diasContrato:30,valorPlano:'35,00',valorTotal:35});const cob=await get("SELECT id FROM cobrancas_pix WHERE referencia='MAN-1'");let sem=false;try{await s.confirmarPagamentoManual(cob.id,{identificadorManual:'PAYPAL-1',conferidoPor:'admin'})}catch(e){sem=/comprovante/i.test(e.message)}await s.registrarComprovanteManual(cob.id,'teste.png');const ok=await s.confirmarPagamentoManual(cob.id,{identificadorManual:'PAYPAL-1',conferidoPor:'admin'});const dup=await s.confirmarPagamentoManual(cob.id,{identificadorManual:'PAYPAL-1',conferidoPor:'admin'});const antes=await get('SELECT dataVencimento FROM clientes WHERE id=?',[cliente.id]);await s.estornarPagamentoManual(cob.id,{motivo:'Estorno confirmado no PayPal',estornadoPor:'admin'});const depois=await get('SELECT dataVencimento FROM clientes WHERE id=?',[cliente.id]);const final=await get('SELECT status,conferidoPor,identificadorManual,estornadoPor,motivoEstorno FROM cobrancas_pix WHERE id=?',[cob.id]);const pagamento=await get('SELECT excluidoEm FROM cliente_pagamentos WHERE id=?',[ok.renovacao.pagamentoId]);process.stdout.write(JSON.stringify({sem,aprovado:ok.aprovado,duplicado:dup.duplicado,status:final.status,conferidoPor:final.conferidoPor,id:final.identificadorManual,estornadoPor:final.estornadoPor,receitaRemovida:!!pagamento.excluidoEm,acessoMantido:antes.dataVencimento===depois.dataVencimento}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            sem: true,
            aprovado: true,
            duplicado: true,
            status: 'estornado',
            conferidoPor: 'admin',
            id: 'PAYPAL-1',
            estornadoPor: 'admin',
            receitaRemovida: true,
            acessoMantido: true
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('migracoes formais preservam banco existente, criam backup e sao idempotentes', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const all=(s,p=[])=>new Promise((ok,no)=>db.all(s,p,(e,r)=>e?no(e):ok(r)));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));const runner=require('./database/migrations/runner');const estado=await runner.obterEstadoMigracoes(db);const backups=fs.readdirSync(path.join(db.dataDir,'backups')).filter(x=>x.startsWith('pre-migracao-')&&x.endsWith('.db'));const antes=backups.length;const segunda=await runner.executarMigracoesFormais({db,dbPath:db.dbPath,dataDir:db.dataDir});const colunas=await all('PRAGMA table_info(cobrancas_pix)');const sessoes=await get("SELECT name FROM sqlite_master WHERE type='table' AND name='sessoes_painel'");process.stdout.write(JSON.stringify({total:estado.aplicadas.filter(x=>x.versao.includes('-00')).length,backup:backups.length>0,idempotente:segunda.status,novoBackup:fs.readdirSync(path.join(db.dataDir,'backups')).filter(x=>x.startsWith('pre-migracao-')&&x.endsWith('.db')).length===antes,comprovante:colunas.some(x=>x.name==='comprovanteArquivo'),sessoes:!!sessoes}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const dados = JSON.parse(resultado.stdout);
        assert.ok(dados.total >= 8);
        delete dados.total;
        assert.deepEqual(dados, {
            backup: true,
            idempotente: 'sem_alteracoes',
            novoBackup: true,
            comprovante: true,
            sessoes: true
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('checksum CRLF legado e normalizado com backup sem desativar a integridade', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const runner=require('./database/migrations/runner');const migracao=runner.migrations[0];const legado=runner.checksumMigracaoLegadoCrlf(migracao);const atual=runner.checksumMigracao(migracao);const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,e=>e?no(e):ok()));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));await run('UPDATE schema_migrations SET checksum=? WHERE versao=?',[legado,migracao.versao]);const antes=fs.readdirSync(path.join(db.dataDir,'backups')).filter(x=>x.startsWith('pre-migracao-')&&x.endsWith('.db')).length;const relatorio=await runner.executarMigracoesFormais({db,dbPath:db.dbPath,dataDir:db.dataDir});const registrada=await get('SELECT checksum FROM schema_migrations WHERE versao=?',[migracao.versao]);const depois=fs.readdirSync(path.join(db.dataDir,'backups')).filter(x=>x.startsWith('pre-migracao-')&&x.endsWith('.db')).length;process.stdout.write(JSON.stringify({formatosDistintos:legado!==atual,status:relatorio.status,normalizada:relatorio.checksumsNormalizados.includes(migracao.versao),checksumAtual:registrada.checksum===atual,backupCriado:depois===antes+1}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            formatosDistintos: true,
            status: 'sucesso',
            normalizada: true,
            checksumAtual: true,
            backupCriado: true
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('checksum realmente divergente continua bloqueando a inicializacao', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const runner=require('./database/migrations/runner');const migracao=runner.migrations[0];const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,e=>e?no(e):ok()));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));await run('UPDATE schema_migrations SET checksum=? WHERE versao=?',['checksum-adulterado',migracao.versao]);const antes=fs.readdirSync(path.join(db.dataDir,'backups')).filter(x=>x.startsWith('pre-migracao-')&&x.endsWith('.db')).length;let bloqueou=false;try{await runner.executarMigracoesFormais({db,dbPath:db.dbPath,dataDir:db.dataDir})}catch(e){bloqueou=/Checksum divergente/.test(e.message)}const registrada=await get('SELECT checksum FROM schema_migrations WHERE versao=?',[migracao.versao]);const depois=fs.readdirSync(path.join(db.dataDir,'backups')).filter(x=>x.startsWith('pre-migracao-')&&x.endsWith('.db')).length;process.stdout.write(JSON.stringify({bloqueou,inalterado:registrada.checksum==='checksum-adulterado',semBackupDesnecessario:depois===antes}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            bloqueou: true,
            inalterado: true,
            semBackupDesnecessario: true
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('falha em migracao formal executa rollback e gera relatorio', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const runner=require('./database/migrations/runner');let falhou=false;try{await runner.executarMigracoesFormais({db,dbPath:db.dbPath,dataDir:db.dataDir,lista:[{versao:'teste-rollback',nome:'Teste rollback',async up({exec}){await exec('CREATE TABLE tabela_que_deve_sumir(id INTEGER)');throw new Error('falha simulada')}}]})}catch(e){falhou=/revertida/.test(e.message)}const get=s=>new Promise((ok,no)=>db.get(s,(e,r)=>e?no(e):ok(r)));const tabela=await get("SELECT name FROM sqlite_master WHERE name='tabela_que_deve_sumir'");const versao=await get("SELECT versao FROM schema_migrations WHERE versao='teste-rollback'");const relatorio=JSON.parse(fs.readFileSync(path.join(db.dataDir,'migrations','ultimo-relatorio.json'),'utf8'));process.stdout.write(JSON.stringify({falhou,tabela:!!tabela,versao:!!versao,status:relatorio.status,backup:fs.existsSync(relatorio.backup)}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            falhou: true,
            tabela: false,
            versao: false,
            status: 'erro',
            backup: true
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('otimizacao do banco cria backup, limpa somente dados descartaveis e valida integridade', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,function(e){e?no(e):ok(this.changes)}));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));await run("INSERT INTO mensagens_saida_fila(protocolo,tipo,destino,descricao,payloadProtegido,status,tentativas,maxTentativas,criadoEm,atualizadoEm,concluidoEm) VALUES(?,?,?,?,?,'enviado',1,3,?,?,?)",['teste-enviado','imagem','5511999999999@c.us','Concluida','x'.repeat(1024*1024),new Date().toISOString(),new Date().toISOString(),new Date().toISOString()]);await run("INSERT INTO mensagens_saida_fila(protocolo,tipo,destino,descricao,payloadProtegido,status,tentativas,maxTentativas,criadoEm,atualizadoEm) VALUES(?,?,?,?,?,'falhou',1,3,?,?)",['teste-falhou','texto','5511888888888@c.us','Falha','preservar',new Date().toISOString(),new Date().toISOString()]);await run('INSERT INTO sessoes_painel(tokenHash,usuario,criadoEm,expiraEm,ultimoAcessoEm,revogadaEm) VALUES(?,?,?,?,?,?)',['antiga','admin','2020-01-01',1,'2020-01-01','2020-01-01']);const m=require('./services/manutencao');const r=await m.otimizarBancoDados({});const enviado=await get("SELECT payloadProtegido FROM mensagens_saida_fila WHERE protocolo='teste-enviado'");const falhou=await get("SELECT payloadProtegido FROM mensagens_saida_fila WHERE protocolo='teste-falhou'");const sessao=await get("SELECT tokenHash FROM sessoes_painel WHERE tokenHash='antiga'");const check=await get('PRAGMA quick_check');process.stdout.write(JSON.stringify({backup:fs.existsSync(path.join(db.dataDir,'backups',r.backup)),enviado:enviado.payloadProtegido,falhou:falhou.payloadProtegido,sessao:!!sessao,check:check.quick_check,limpos:r.payloadsConcluidosLimpos,sessoes:r.sessoesAntigasRemovidas}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            backup: true,
            enviado: '',
            falhou: 'preservar',
            sessao: false,
            check: 'ok',
            limpos: 1,
            sessoes: 1
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('catalogos possuem modulo de rotas proprio sem duplicacao no arquivo de clientes', () => {
    const catalogos = fs.readFileSync(path.join(repoRoot, 'routes', 'catalogosRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    for (const rota of ['/planos', '/apps', '/dispositivos']) {
        assert.match(catalogos, new RegExp(`router\\.get\\('${rota.replace('/', '\\/')}'`));
        assert.doesNotMatch(clientes, new RegExp(`router\\.get\\('${rota.replace('/', '\\/')}'`));
    }
    assert.match(clientes, /router\.use\(criarCatalogosRoute\(/);
});

test('paineis possuem modulo proprio e preservam senha nas acoes criticas', () => {
    const paineis = fs.readFileSync(path.join(repoRoot, 'routes', 'paineisRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(paineis, /router\.get\('\/paineis'/);
    assert.match(paineis, /router\.post\('\/paineis\/:id\/testar', confirmarSenhaAcaoCritica/);
    assert.match(paineis, /router\.post\('\/paineis\/salvar', confirmarSenhaAcaoCritica/);
    assert.doesNotMatch(clientes, /router\.(?:get|post)\('\/paineis/);
    assert.match(clientes, /router\.use\(criarPaineisRoute\(/);
});

test('manutencao de banco e backups possui modulo proprio com protecoes', () => {
    const manutencao = fs.readFileSync(path.join(repoRoot, 'routes', 'manutencaoBackupsRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(manutencao, /router\.get\('\/manutencao'/);
    assert.match(manutencao, /\/manutencao\/banco\/otimizar', bloquearManutencaoRestritaCliente, confirmarSenhaAcaoCritica/);
    assert.match(manutencao, /\/manutencao\/restaurar', bloquearManutencaoRestritaCliente, confirmarSenhaAcaoCritica/);
    assert.match(manutencao, /\/manutencao\/backups\/exportar', bloquearManutencaoRestritaCliente, confirmarSenhaAcaoCritica/);
    assert.doesNotMatch(clientes, /router\.(?:get|post)\('\/manutencao\/(?:backup|banco\/otimizar|restaurar|diagnostico)/);
    assert.match(clientes, /router\.use\(criarManutencaoBackupsRoute\(/);
});

test('retencao remove somente eventos operacionais antigos com backup', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,function(e){e?no(e):ok(this.changes)}));const all=(s,p=[])=>new Promise((ok,no)=>db.all(s,p,(e,r)=>e?no(e):ok(r)));await run("INSERT INTO eventos_sistema(tipo,nivel,mensagem,criadoEm) VALUES('whatsapp','info','operacional antigo','2020-01-01')");await run("INSERT INTO eventos_sistema(tipo,nivel,mensagem,criadoEm) VALUES('pix','sucesso','financeiro antigo','2020-01-01')");await run("INSERT INTO eventos_sistema(tipo,nivel,mensagem,criadoEm) VALUES('seguranca_login','alerta','seguranca antiga','2020-01-01')");await run("INSERT INTO eventos_sistema(tipo,nivel,mensagem,criadoEm) VALUES('whatsapp','info','operacional recente',datetime('now'))");const m=require('./services/manutencao');const previa=(await m.obterStatusSistema({})).retencaoEventos;const r=await m.limparEventosAntigosComBackup(365,{});const restantes=await all("SELECT mensagem FROM eventos_sistema WHERE mensagem LIKE '%antigo' OR mensagem LIKE '%recente' ORDER BY mensagem");process.stdout.write(JSON.stringify({previa:previa.totalRemovivel,removidos:r.removidos,backup:fs.existsSync(path.join(db.dataDir,'backups',r.backup)),restantes:restantes.map(x=>x.mensagem)}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        const dados = JSON.parse(resultado.stdout);
        assert.equal(dados.previa, 1);
        assert.equal(dados.removidos, 1);
        assert.equal(dados.backup, true);
        assert.deepEqual(dados.restantes, ['financeiro antigo', 'operacional recente']);
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('retencao preserva eventos antigos de seguranca e privacidade', () => {
    const resultado = executarIsolado(`(async()=>{const db=require('./database/sqlite');await db.ready;const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,e=>e?no(e):ok()));const all=(s,p=[])=>new Promise((ok,no)=>db.all(s,p,(e,r)=>e?no(e):ok(r)));await run("INSERT INTO eventos_sistema(tipo,nivel,mensagem,criadoEm) VALUES('seguranca_login','alerta','seguranca preservada','2020-01-01')");await run("INSERT INTO eventos_sistema(tipo,nivel,mensagem,criadoEm) VALUES('privacidade_cliente','info','privacidade preservada','2020-01-01')");const e=require('./services/eventosSistema');await e.aplicarRetencaoEventos(365);const r=await all("SELECT tipo FROM eventos_sistema WHERE mensagem LIKE '%preservada' ORDER BY tipo");process.stdout.write(JSON.stringify(r.map(x=>x.tipo)));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try { assert.deepEqual(JSON.parse(resultado.stdout), ['privacidade_cliente', 'seguranca_login']); }
    finally { removerAmbiente(resultado.ambiente); }
});

test('CRM possui modulo proprio sem duplicar endpoints no roteador historico', () => {
    const crm = fs.readFileSync(path.join(repoRoot, 'routes', 'crmRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(crm, /router\.get\('\/crm'/);
    assert.match(crm, /router\.post\('\/crm\/:id\/enviar'/);
    assert.match(crm, /vincularLeadAoCliente/);
    assert.doesNotMatch(clientes, /router\.(?:get|post)\('\/crm/);
    assert.match(clientes, /router\.use\(criarCrmRoute\(/);
});

test('Atendimentos possui modulo proprio e preserva notas e envio WhatsApp', () => {
    const atendimentos = fs.readFileSync(path.join(repoRoot, 'routes', 'atendimentosRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(atendimentos, /router\.get\('\/atendimentos'/);
    assert.match(atendimentos, /router\.post\('\/clientes\/:id\/atendimentos'/);
    assert.match(atendimentos, /mensagemAtendimentoPadrao\(atendimento\)/);
    assert.match(atendimentos, /adicionarNotaCliente/);
    assert.doesNotMatch(clientes, /router\.(?:get|post)\('\/atendimentos/);
    assert.match(clientes, /router\.use\(criarAtendimentosRoute\(/);
});

test('Financeiro possui modulo proprio e preserva exportacao CSV UTF-8', () => {
    const financeiro = fs.readFileSync(path.join(repoRoot, 'routes', 'financeiroRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(financeiro, /router\.get\('\/financeiro'/);
    assert.match(financeiro, /router\.get\('\/financeiro\/exportar\.csv'/);
    assert.match(financeiro, /\\uFEFF/);
    assert.doesNotMatch(clientes, /router\.get\('\/financeiro/);
    assert.match(clientes, /router\.use\(criarFinanceiroRoute\(/);
});

test('controles do WhatsApp em Manutencao possuem modulo proprio e restricao por perfil', () => {
    const whatsapp = fs.readFileSync(path.join(repoRoot, 'routes', 'manutencaoWhatsappRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(whatsapp, /\/manutencao\/whatsapp\/protecao/);
    assert.match(whatsapp, /\/manutencao\/whatsapp\/novo-qr/);
    assert.match(whatsapp, /\/manutencao\/whatsapp\/reconectar/);
    assert.match(whatsapp, /\/manutencao\/whatsapp\/numero/);
    assert.match(whatsapp, /if \(instalacaoAdministrador\(\)\)/);
    assert.doesNotMatch(clientes, /router\.post\('\/manutencao\/whatsapp/);
    assert.match(clientes, /router\.use\(criarManutencaoWhatsappRoute\(/);
});

test('configuracoes da Manutencao possuem modulo proprio e preservam protecoes', () => {
    const configuracoes = fs.readFileSync(path.join(repoRoot, 'routes', 'manutencaoConfiguracoesRoute.js'), 'utf8');
    const clientes = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    for (const rota of ['licenca', 'robo', 'pix', 'pix-provedor', 'paypal', 'monitoramento', 'acesso']) {
        assert.match(configuracoes, new RegExp(`/manutencao/${rota}`));
    }
    assert.match(configuracoes, /bloquearManutencaoRestritaCliente/);
    assert.match(configuracoes, /confirmarSenhaAcaoCritica/);
    assert.match(configuracoes, /bloquearMonitoramentoOperacional/);
    assert.match(configuracoes, /exigirEnvioPainelPermitido/);
    assert.match(configuracoes, /fs\.writeFileSync\(path\.join\(assetsDir/);
    assert.doesNotMatch(clientes, /router\.post\('\/manutencao\/(?:licenca|robo'|pix|pix-provedor|paypal|monitoramento|acesso)/);
    assert.match(clientes, /router\.use\(criarManutencaoConfiguracoesRoute\(/);
});

function ambienteImagemMenu({ retorno, direto = false, falhar = false } = {}) {
    const vm = require('node:vm');
    const envios = [];
    const ids = [];
    const logs = [];
    const enviar = async (midia, opcoes) => {
        envios.push({ midia, opcoes });
        if (falhar) throw new Error('envio recusado');
        return retorno;
    };
    const contexto = vm.createContext({
        module: { exports: {} }, __dirname: path.join(repoRoot, 'services'),
        process: { env: {} }, console: { log: (...args) => logs.push(args.join(' ')) },
        setTimeout: () => 0,
        require: nome => {
            if (nome === 'fs') return { existsSync: () => true, statSync: () => ({ size: 100 }) };
            if (nome === 'path') return path;
            if (nome === 'whatsapp-web.js') return { MessageMedia: { fromFilePath: () => ({ mimetype: 'image/png' }) } };
            if (nome === './mensagensPropriasService') return { registrarEnvioDoRobo() {}, registrarMensagemDoRobo: msg => ids.push(msg) };
            if (nome === './filaMensagensService') return { enfileirarEnvio: fn => fn() };
            throw new Error(`Dependencia inesperada: ${nome}`);
        }
    });
    vm.runInContext(fs.readFileSync(path.join(repoRoot, 'services/assetService.js'), 'utf8'), contexto);
    const message = {
        from: 'teste@lid', client: { sendMessage: (_destino, midia, opcoes) => enviar(midia, opcoes) },
        getChat: async () => { if (direto) throw new Error('chat indisponivel'); return { sendMessage: enviar }; }
    };
    return { contexto, message, envios, ids, logs };
}

for (const direto of [false, true]) {
    for (const retorno of [undefined, null, {}, { id: {} }]) {
        test(`Menu sem ID nao repete imagem, documento ou texto (direto=${direto}, retorno=${JSON.stringify(retorno)})`, async () => {
            const a = ambienteImagemMenu({ retorno, direto });
            Object.assign(a.contexto, {
                obterPerfilRobo: async () => ({}), simularDigitacao: async () => {}, tempoRespostaHumanizada: () => 0,
                adicionarOpcaoSair: texto => texto, obterDestinoMensagem: msg => msg.from
            });
            const fonte = fs.readFileSync(path.join(repoRoot, 'services/conversaService.js'), 'utf8');
            require('node:vm').runInContext(fonte.slice(fonte.indexOf('async function responderComDigitacao('), fonte.indexOf('async function responderEncerramentoRapido(')), a.contexto);
            await a.contexto.responderComDigitacao(a.message, 'Menu de teste', 'menu.png');
            assert.equal(a.envios.length, 1);
            assert.equal(a.envios[0].midia.mimetype, 'image/png');
            assert.equal(a.envios[0].opcoes.caption, 'Menu de teste');
            assert.equal(a.envios[0].opcoes.sendMediaAsDocument, undefined);
            assert.equal(a.envios[0].opcoes.waitUntilMsgSent, undefined);
            assert.equal(a.ids.length, 0);
            assert.ok(a.logs.some(log => log.includes('nao repetindo')));
            assert.ok(!a.logs.some(log => log.startsWith('Imagem enviada:')));
        });
    }
}

test('Imagem com ID preserva registro e imagem sem legenda nao repete retorno vazio', async () => {
    const retorno = { id: { _serialized: 'id-teste' } };
    const a = ambienteImagemMenu({ retorno });
    assert.equal(await a.contexto.module.exports.enviarImagemComLegenda(a.message, 'menu.png', 'Menu'), true);
    assert.equal(a.envios.length, 1);
    assert.equal(a.ids[0], retorno);
    const b = ambienteImagemMenu({ direto: true });
    assert.equal(await b.contexto.module.exports.enviarImagem(b.message, 'menu.png'), true);
    assert.equal(b.envios.length, 1);
});

test('ficha do cliente oferece cópia segura para campos textuais e URLs de acesso', () => {
    const fs = require('fs');
    const rota = fs.readFileSync(path.join(__dirname, '..', 'routes', 'clientesRoute.js'), 'utf8');
    assert.match(rota, /function ativarCopiaDosCampos/);
    assert.match(rota, /navigator\.clipboard\.writeText\(valor\)/);
    assert.match(rota, /copy-field-button/);
    assert.match(rota, /ativarCopiaDosCampos\(novaLinha\)/);
    assert.match(rota, /const camposSemCopia = new Set\(\['indicadoPor', 'valorPlano', 'assinaturaApp'\]\)/);
    assert.match(rota, /campo\.list \|\| camposSemCopia\.has\(campo\.name\)/);
});

test('comprovante PIX recebido pelo WhatsApp fica pendente uma vez e renova apos conferencia', () => {
    const resultado = executarIsolado(`(async()=>{const fs=require('fs');const path=require('path');const db=require('./database/sqlite');await db.ready;const run=(s,p=[])=>new Promise((ok,no)=>db.run(s,p,function(e){e?no(e):ok({id:this.lastID,changes:this.changes})}));const get=(s,p=[])=>new Promise((ok,no)=>db.get(s,p,(e,r)=>e?no(e):ok(r)));const plano=await run("INSERT INTO tipos_planos(nome,dias,valor) VALUES('Trimestral',90,'96,00')");const cliente=await run("INSERT INTO clientes(nome,telefone,plano,tipoPlanoId,diasContrato,valorPlano,dataInicio,dataVencimento,vencimento,status) VALUES(?,?,?,?,?,?,?,?,?,?)",['Cliente PIX','5511998887777','Trimestral',plano.id,90,'96,00','2026-09-03T10:00','2026-12-02T23:59','2026-12-02','ativo']);const s=require('./services/pagamentoManualService');const imagem=Buffer.from('89504e470d0a1a0a0000000','hex');const primeiro=await s.registrarComprovanteWhatsapp({telefone:'5511998887777',messageId:'whatsapp-msg-1',mimetype:'image/png',arquivo:imagem});const segundo=await s.registrarComprovanteWhatsapp({telefone:'5511998887777',messageId:'whatsapp-msg-1',mimetype:'image/png',arquivo:imagem});const pendente=await get('SELECT * FROM cobrancas_pix WHERE id=?',[primeiro.cobrancaId]);const existeArquivo=fs.existsSync(path.join(db.dataDir,'comprovantes-pagamentos',pendente.comprovanteArquivo));const ok=await s.confirmarPagamentoManual(primeiro.cobrancaId,{identificadorManual:'PIX-TESTE-1',conferidoPor:'admin'});const pagamento=await get('SELECT formaPagamento,plano FROM cliente_pagamentos WHERE id=?',[ok.renovacao.pagamentoId]);process.stdout.write(JSON.stringify({registrado:primeiro.registrado,pendente:pendente.status,arquivo:existeArquivo,duplicado:segundo.duplicado,aprovado:ok.aprovado,forma:pagamento.formaPagamento,plano:pagamento.plano}));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})`);
    try {
        assert.deepEqual(JSON.parse(resultado.stdout), {
            registrado: true,
            pendente: 'aguardando_conferencia',
            arquivo: true,
            duplicado: true,
            aprovado: true,
            forma: 'PIX (comprovante WhatsApp)',
            plano: 'Trimestral'
        });
    } finally {
        removerAmbiente(resultado.ambiente);
    }
});

test('painel separa receita recorrente da receita realmente recebida no mês', () => {
    const vm = require('node:vm');
    const fonte = fs.readFileSync(path.join(repoRoot, 'routes', 'clientesRoute.js'), 'utf8');
    const inicio = fonte.indexOf('function diasPlanoCliente(');
    const fim = fonte.indexOf('function calcularDiasRestantes(', inicio);
    const contexto = vm.createContext({
        clienteEhTeste: cliente => cliente.status === 'teste',
        numeroMoeda: valor => Number(String(valor || '0').replace(',', '.')) || 0
    });
    vm.runInContext(fonte.slice(inicio, fim), contexto);
    const recorrente = contexto.calcularReceitaMensal([{ status: 'ativo', plano: 'Mensal', diasContrato: 30, valorPlano: '35,00', assinaturaApp: '10,00' }]);
    const real = contexto.calcularReceitaRealDoMes([{ valorTotal: '45,00' }]);
    const analise = contexto.calcularAnaliseReceitaMensal({ total: 35 }, [{ plano: 'Trimestral', valorPlano: '96,00', valorTotal: '96,00', diasContrato: 90 }], [{ nome: 'Mensal', valor: '35,00' }]);
    assert.equal(recorrente.total, 35);
    assert.equal(real.total, 45);
    assert.equal(real.pagamentos, 1);
    assert.equal(analise.vendasAntecipadas.quantidade, 1);
    assert.equal(analise.vendasAntecipadas.total, 96);
    assert.equal(analise.vendasAntecipadas.quantidade, 1);
    assert.equal(analise.vendasAntecipadas.total, 96);
    assert.equal(Math.round(analise.vendasAntecipadas.percentualDesconto), 9);
    assert.match(fonte, /Receita recebida neste mês/);
    assert.match(fonte, /Vendas antecipadas no mês/);
    assert.match(fonte, /Trimestral.*Semestral.*Anual/);
    assert.doesNotMatch(fonte.slice(fonte.indexOf('function receitaMensalCard('), fonte.indexOf('function cardVencimento(')), /variação não é tratada como valor em atraso/);
    assert.match(fonte, /Variação de caixa/);
    assert.match(fonte, /listarPagamentosFinanceiro\(\{ mes: mesAtualInput\(\), status: 'validos' \}\)/);
    assert.match(fonte, /Mensal recorrente/);
    assert.match(fonte, /Variação de caixa/);
    assert.match(fonte, /Saldo do mês/);
    assert.match(fonte, /listarReceitaMensalFinanceira\(\)/);
});

test('Menu de planos exclui Bônus Mensal e renumera somente planos comerciais', () => {
    const menuPlanos = require('../menus/planos');
    const menu = menuPlanos([
        { nome: 'Bônus Mensal', valor: '0,00' },
        { nome: 'Mensal', valor: '35,00' },
        { nome: 'Trimestral', valor: '96,00' }
    ], 'Julian Play');

    assert.doesNotMatch(menu, /Bônus Mensal/);
    assert.match(menu, /\*1\* - Mensal\nR\$ 35,00/);
    assert.match(menu, /\*2\* - Trimestral\nR\$ 96,00/);
});

test('Erro explicito de imagem ainda permite resposta reserva', async () => {
    const a = ambienteImagemMenu({ falhar: true });
    assert.equal(await a.contexto.module.exports.enviarImagemComLegenda(a.message, 'menu.png', 'Menu'), false);
    assert.ok(a.envios.some(envio => envio.opcoes.sendMediaAsDocument));
    assert.equal(a.ids.length, 0);
});

test('Compatibilidade remove colisao de ID da midia e preserva MsgKey e legenda', async () => {
    const vm = require('node:vm');
    const { corrigirMidiaNoNavegador } = require('../services/compatibilidadeMidiaService');
    const contexto = vm.createContext({ window: { WWebJS: {} } });
    vm.runInContext(`window.WWebJS.sendMessage = async function(mediaOptions) {
        const extraOptions = {};
        const message = { id: 'chave-real', ...mediaOptions, ...extraOptions, };
        if ('__x_id' in message) throw new Error('Data passed to getter must include an id');
        return message;
    };`, contexto);
    await assert.rejects(contexto.window.WWebJS.sendMessage({ __x_id: undefined }), /Data passed/);
    vm.runInContext('(' + corrigirMidiaNoNavegador.toString() + ')()', contexto);
    const corrigida = contexto.window.WWebJS.sendMessage;
    const msg = await corrigida({ __x_id: undefined, caption: 'Menu', type: 'image' });
    assert.equal(msg.id, 'chave-real');
    assert.equal(msg.caption, 'Menu');
    assert.equal(msg.type, 'image');
    assert.equal('__x_id' in msg, false);
    vm.runInContext('(' + corrigirMidiaNoNavegador.toString() + ')()', contexto);
    assert.equal(contexto.window.WWebJS.sendMessage, corrigida);
    vm.runInContext('window.WWebJS.sendMessage = async function() {};', contexto);
    assert.throws(() => vm.runInContext('(' + corrigirMidiaNoNavegador.toString() + ')()', contexto), /nao reconhecida/);
});

test('Compatibilidade reconhece fonte real instalada e pode reaplicar apos reinjecao', () => {
    const vm = require('node:vm');
    const { corrigirMidiaNoNavegador } = require('../services/compatibilidadeMidiaService');
    const { LoadUtils } = require('whatsapp-web.js/src/util/Injected/Utils');
    const contexto = vm.createContext({ window: {} });
    for (let i = 0; i < 2; i++) {
        vm.runInContext('(' + LoadUtils.toString() + ')()', contexto);
        vm.runInContext('(' + corrigirMidiaNoNavegador.toString() + ')()', contexto);
        assert.ok(contexto.window.WWebJS.sendMessage.toString().includes('delete message.__x_id;'));
    }
});

test('Compatibilidade prepara midia antes de enviar e nao altera texto nem repete falha', async () => {
    const { instalarCompatibilidadeMidia } = require('../services/compatibilidadeMidiaService');
    const ordem = [];
    const client = {
        pupPage: { evaluate: async () => { ordem.push('preparar'); } },
        sendMessage: async function(destino, conteudo, opcoes) {
            assert.equal(this, client);
            ordem.push('enviar');
            return { destino, conteudo, opcoes };
        }
    };
    instalarCompatibilidadeMidia(client);
    const media = { mimetype: 'image/png', data: 'teste' };
    const result = await client.sendMessage('teste@lid', media, { caption: 'Menu' });
    assert.equal(result.conteudo, media);
    assert.deepEqual(ordem, ['preparar', 'enviar']);
    ordem.length = 0;
    await client.sendMessage('teste@lid', 'Texto');
    assert.deepEqual(ordem, ['enviar']);
    ordem.length = 0;
    client.pupPage.evaluate = async () => { throw new Error('incompativel'); };
    await assert.rejects(client.sendMessage('teste@lid', media), /incompativel/);
    assert.equal(ordem.length, 0);
});
