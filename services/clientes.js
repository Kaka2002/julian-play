const db = require('../database/sqlite');
const { agoraSaoPauloInput } = require('../utils/dataHora');
const { normalizarAniversario, marcaEnvioAniversario } = require('../utils/aniversario');
const { protegerCredenciais, revelarCredenciais, migrarCredenciaisExistentes, estaProtegido } = require('./credenciaisClienteService');
const { buscarTipoPlanoPorId, ehPlanoBonusMensal, mesesPlanoBonus } = require('./tiposPlanos');
const { registrarAlteracoesCliente, registrarEventoCliente } = require('./clienteAuditoriaService');
let credenciaisProntas = null;
function garantirCredenciaisProntas() {
    if (!credenciaisProntas) credenciaisProntas = migrarCredenciaisExistentes();
    return credenciaisProntas;
}

function executar(sql, params = []) {
    return db.ready.then(() => new Promise((resolve, reject) => {
        db.run(sql, params, function onRun(err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, changes: this.changes });
        });
    }));
}

function buscarTodos(sql, params = []) {
    return Promise.all([db.ready, garantirCredenciaisProntas()]).then(() => new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) return reject(err);
            resolve((rows || []).map(revelarCredenciais));
        });
    }));
}

function buscarUm(sql, params = []) {
    return Promise.all([db.ready, garantirCredenciaisProntas()]).then(() => new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) return reject(err);
            resolve(revelarCredenciais(row));
        });
    }));
}

function limparTexto(valor) {
    return String(valor || '').trim();
}

const DDIS_TELEFONE = ['1', '33', '34', '39', '44', '49', '52', '54', '56', '57', '591', '595', '598', '351'];
const PAISES_TELEFONE = {
    BR: '55',
    US: '1',
    CA: '1',
    PT: '351',
    ES: '34',
    IT: '39',
    FR: '33',
    DE: '49',
    GB: '44',
    MX: '52',
    AR: '54',
    CL: '56',
    UY: '598',
    PY: '595',
    BO: '591',
    CO: '57'
};

function normalizarTelefone(telefone) {
    const textoOriginal = limparTexto(telefone);
    let numeros = textoOriginal.replace(/\D/g, '');

    if (!numeros) return '';
    if (textoOriginal.startsWith('+')) return /^\d{10,15}$/.test(numeros) ? numeros : '';
    if (textoOriginal.includes('@lid') || (numeros.length > 13 && !numeros.startsWith('55'))) {
        return '';
    }
    if (numeros.startsWith('55') && numeros.length > 13) {
        numeros = `55${numeros.slice(-11)}`;
    }
    if (numeros.startsWith('55')) return numeros;
    if (numeros.length === 11 && /^1[1-9]9/.test(numeros)) return `55${numeros}`;
    if (DDIS_TELEFONE.some(ddi => numeros.startsWith(ddi) && numeros.length > ddi.length + 6)) return numeros;
    if (numeros.length === 11 && numeros.startsWith('1')) return numeros;
    if (numeros.length > 11) return numeros;

    return `55${numeros}`;
}

function normalizarTelefoneComDdi(ddi, telefone) {
    const codigo = limparTexto(ddi).replace(/\D/g, '') || '55';
    let numero = limparTexto(telefone).replace(/\D/g, '');

    if (!numero) return '';

    if (numero.startsWith(codigo) && numero.length > codigo.length + 6) {
        numero = numero.slice(codigo.length);
    }

    if (codigo === '55') {
        return normalizarTelefone(`${codigo}${numero}`);
    }

    return `${codigo}${numero}`;
}

function normalizarLista(valor) {
    if (Array.isArray(valor)) return valor.map(limparTexto).filter(Boolean);
    if (!valor) return [];
    return [limparTexto(valor)].filter(Boolean);
}

function normalizarListaComVazios(valor) {
    if (Array.isArray(valor)) return valor.map(limparTexto);
    if (valor === undefined || valor === null) return [];
    return [limparTexto(valor)];
}

function serializarLista(valor) {
    return JSON.stringify(normalizarLista(valor));
}

function normalizarTags(valor) {
    const itens = Array.isArray(valor)
        ? valor
        : String(valor || '').split(',');

    return itens
        .map(limparTexto)
        .filter(Boolean)
        .join(', ');
}

function telefoneSemDdi(telefone) {
    const numeros = String(telefone || '').replace(/\D/g, '');
    if (numeros.startsWith('55') && numeros.length > 11) return numeros.slice(2);
    return numeros;
}

function normalizarMac(valor) {
    const limpo = limparTexto(valor)
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 12);

    return limpo.match(/.{1,2}/g)?.join(':') || '';
}

function normalizarMoeda(valor) {
    const texto = limparTexto(valor).replace(/[^\d,.-]/g, '');
    if (!texto) return '';

    const numero = texto.includes(',')
        ? Number(texto.replace(/\./g, '').replace(',', '.'))
        : Number(texto);

    if (!Number.isFinite(numero)) return '';

    return numero.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function moedaParaNumero(valor) {
    const texto = limparTexto(valor).replace(/[^\d,.-]/g, '');
    if (!texto) return 0;

    const normalizado = texto.includes(',')
        ? texto.replace(/\./g, '').replace(',', '.')
        : texto;
    const numero = Number(normalizado);

    return Number.isFinite(numero) ? numero : 0;
}

function normalizarAcessosApp(dados = {}) {
    const apps = normalizarListaComVazios(dados.acessoAppNome);
    const dispositivos = normalizarListaComVazios(dados.acessoDispositivo);
    const paineis = normalizarListaComVazios(dados.acessoPainel);
    const locais = normalizarListaComVazios(dados.acessoLocalInstalacao);
    const urls = normalizarListaComVazios(dados.acessoUrlAtivarAplicativo);
    const macs = normalizarListaComVazios(dados.acessoEnderecoMac);
    const ids = normalizarListaComVazios(dados.acessoIdAplicativo);
    const usuarios = normalizarListaComVazios(dados.acessoUsuario);
    const senhas = normalizarListaComVazios(dados.acessoSenha);
    const total = Math.max(apps.length, dispositivos.length, paineis.length, locais.length, urls.length, macs.length, ids.length, usuarios.length, senhas.length);
    const acessos = [];

    for (let index = 0; index < total; index += 1) {
        const acesso = {
            app: limparTexto(apps[index]),
            dispositivo: limparTexto(dispositivos[index]),
            painel: limparTexto(paineis[index]),
            usuario: limparTexto(usuarios[index]),
            senha: limparTexto(senhas[index]),
            localInstalacao: limparTexto(locais[index]),
            urlAtivarAplicativo: limparTexto(urls[index]),
            enderecoMac: normalizarMac(macs[index]),
            idAplicativo: limparTexto(ids[index])
        };

        if (acesso.app || acesso.dispositivo || acesso.painel || acesso.usuario || acesso.senha || acesso.localInstalacao || acesso.urlAtivarAplicativo || acesso.enderecoMac || acesso.idAplicativo) {
            acessos.push(acesso);
        }
    }

    if (!acessos.length && (limparTexto(dados.enderecoMac) || limparTexto(dados.idAplicativo))) {
        acessos.push({
            app: normalizarLista(dados.appsInstalados)[0] || '',
            dispositivo: normalizarLista(dados.dispositivosSelecionados)[0] || '',
            painel: normalizarLista(dados.paineisSelecionados)[0] || '',
            usuario: limparTexto(dados.usuario),
            senha: limparTexto(dados.senha),
            localInstalacao: '',
            urlAtivarAplicativo: '',
            enderecoMac: normalizarMac(dados.enderecoMac),
            idAplicativo: limparTexto(dados.idAplicativo)
        });
    }

    return JSON.stringify(acessos);
}

function acessosDoCliente(dados = {}) {
    const acessos = JSON.parse(normalizarAcessosApp(dados));
    if (!Array.isArray(acessos)) return [];

    // A tela principal e a grade de acessos precisam apontar para os mesmos
    // painéis. Quando um painel e removido da tela principal, eliminamos
    // somente a referência daquela conexão, preservando os demais dados dela.
    if (!dados.paineisSelecionadosPresentes) return acessos;

    const paineisSelecionados = new Set(normalizarLista(dados.paineisSelecionados));
    return acessos.map(acesso => {
        if (!acesso.painel || paineisSelecionados.has(acesso.painel)) return acesso;
        return { ...acesso, painel: '' };
    });
}

function listaUnicaComAcessos(lista, acessos, campo) {
    const valores = [
        ...normalizarLista(lista),
        ...acessos.map(acesso => acesso[campo])
    ]
        .map(limparTexto)
        .filter(Boolean);

    return JSON.stringify([...new Set(valores)]);
}

function clienteEstaEmTeste(cliente = {}) {
    return String(cliente.status || '').toLowerCase() === 'teste'
        || String(cliente.plano || '').toLowerCase().includes('teste');
}

function gerarCredenciais() {
    const baseTempo = Date.now().toString(36).slice(-5);
    const aleatorio = Math.random().toString(36).slice(2, 5);

    return {
        usuario: `jp${baseTempo}${aleatorio}`.toLowerCase(),
        senha: Math.random().toString(36).slice(2, 8).toUpperCase()
    };
}

function montarCliente(dados = {}) {
    const paisTelefone = limparTexto(dados.paisTelefone).toUpperCase();
    const ddiPais = PAISES_TELEFONE[paisTelefone] || '';
    const ddi = ddiPais || limparTexto(dados.ddiTelefone).replace(/\D/g, '');
    let numero = limparTexto(dados.telefone).replace(/\D/g, '');

    if (ddi && numero.startsWith(ddi) && numero.length > 11) {
        numero = numero.slice(ddi.length);
    }

    const telefone = ddi ? normalizarTelefoneComDdi(ddi, numero) : normalizarTelefone(dados.telefone);

    if (!limparTexto(dados.nome)) {
        throw new Error('Informe o nome do cliente.');
    }

    if (!telefone) {
        throw new Error('Informe o telefone do cliente.');
    }

    const acessos = acessosDoCliente(dados);
    const acessosApp = JSON.stringify(acessos);
    const paineisSelecionados = normalizarLista(dados.paineisSelecionados);
    const paineisForamInformados = Boolean(dados.paineisSelecionadosPresentes);

    return {
        nome: limparTexto(dados.nome),
        telefone,
        ddiTelefone: ddi || '55',
        paisTelefone: paisTelefone || (ddi === '1' ? 'US' : 'BR'),
        usuario: limparTexto(dados.usuario),
        senha: limparTexto(dados.senha),
        plano: limparTexto(dados.plano),
        aparelho: limparTexto(dados.aparelho),
        vencimento: limparTexto(dados.dataVencimento || dados.vencimento).slice(0, 10),
        nascimento: normalizarAniversario(dados.nascimento),
        tipoPlanoId: limparTexto(dados.tipoPlanoId),
        diasContrato: Number(dados.diasContrato || 0),
        bonusDiasManual: String(dados.bonusDiasManual || '') === '1',
        valorPlano: normalizarMoeda(dados.valorPlano),
        assinaturaApp: normalizarMoeda(dados.assinaturaApp),
        validadeApp: limparTexto(dados.validadeApp),
        dataValidadeApp: limparTexto(dados.dataValidadeApp),
        horasTeste: limparTexto(dados.horasTeste),
        dataInicio: limparTexto(dados.dataInicio),
        dataVencimento: limparTexto(dados.dataVencimento),
        appsInstalados: listaUnicaComAcessos(dados.appsInstalados, acessos, 'app'),
        dispositivosSelecionados: listaUnicaComAcessos(dados.dispositivosSelecionados, acessos, 'dispositivo'),
        paineisSelecionados: paineisForamInformados
            ? JSON.stringify(paineisSelecionados)
            : listaUnicaComAcessos(dados.paineisSelecionados, acessos, 'painel'),
        conexoesPainel: Math.max(0, Number.parseInt(dados.conexoesPainel || 0, 10) || 0),
        appInstalado: dados.appInstalado ? 1 : 0,
        usuarioApp: limparTexto(dados.usuarioApp),
        senhaApp: limparTexto(dados.senhaApp),
        enderecoMac: normalizarMac(dados.enderecoMac),
        idAplicativo: limparTexto(dados.idAplicativo),
        acessosApp,
        observacoes: limparTexto(dados.observacoes),
        origem: limparTexto(dados.origem),
        indicadoPor: limparTexto(dados.indicadoPor),
        tags: normalizarTags(dados.tags),
        bonusMeses: Math.max(0, Number.parseInt(dados.bonusMeses || 0, 10) || 0),
        statusAvisoBonus: ['nao_programado', 'programado', 'aplicado'].includes(String(dados.statusAvisoBonus || ''))
            ? String(dados.statusAvisoBonus)
            : (dados.avisoBonusIndicacaoAtivo ? 'programado' : 'nao_programado'),
        avisoBonusIndicacaoAtivo: 0,
        whatsappMarketingConsentimento: dados.whatsappMarketingConsentimento ? 1 : 0,
        whatsappMarketingConsentidoEm: dados.whatsappMarketingConsentimento
            ? (limparTexto(dados.whatsappMarketingConsentidoEm) || new Date().toISOString())
            : '',
        whatsappOptOutEm: dados.whatsappMarketingConsentimento ? '' : limparTexto(dados.whatsappOptOutEm),
        status: limparTexto(dados.status) || 'ativo'
    };
}

function dataBaseBonus(cliente = {}) {
    const valor = cliente.dataVencimento || cliente.vencimento || '';
    const texto = String(valor || '').trim();
    const data = texto
        ? new Date(texto.length <= 10 ? `${texto}T23:59:00` : texto)
        : new Date();

    const agora = new Date();
    if (Number.isNaN(data.getTime()) || data < agora) return agora;
    return data;
}

function adicionarMesesData(dataBase, meses) {
    const data = new Date(dataBase.getTime());
    const diaOriginal = data.getDate();

    data.setMonth(data.getMonth() + Number(meses || 0));

    if (data.getDate() !== diaOriginal) {
        data.setDate(0);
    }

    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    const hora = String(data.getHours()).padStart(2, '0');
    const minuto = String(data.getMinutes()).padStart(2, '0');

    return {
        vencimento: `${ano}-${mes}-${dia}`,
        dataVencimento: `${ano}-${mes}-${dia}T${hora}:${minuto}`
    };
}

function dataParaCampos(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    const hora = String(data.getHours()).padStart(2, '0');
    const minuto = String(data.getMinutes()).padStart(2, '0');

    return {
        vencimento: `${ano}-${mes}-${dia}`,
        dataVencimento: `${ano}-${mes}-${dia}T${hora}:${minuto}`
    };
}

function adicionarDiasData(dataBase, dias) {
    const data = new Date(dataBase.getTime());
    data.setDate(data.getDate() + Number(dias || 0));
    return dataParaCampos(data);
}

function mesesPorDiasContrato(dias) {
    const mapa = {
        30: 1,
        90: 3,
        180: 6,
        365: 12
    };

    return mapa[Number(dias || 0)] || 0;
}

function adicionarPeriodoContrato(dataBase, dias) {
    const meses = mesesPorDiasContrato(dias);

    if (meses) {
        return adicionarMesesData(dataBase, meses);
    }

    return adicionarDiasData(dataBase, dias);
}

function dataBaseRenovacao(cliente = {}) {
    const valor = cliente.dataVencimento || cliente.vencimento || '';
    const data = valor
        ? new Date(String(valor).length <= 10 ? `${valor}T23:59:00` : valor)
        : new Date();
    const agora = new Date();

    if (Number.isNaN(data.getTime()) || data < agora) return agora;
    return data;
}

function dataPagamentoRenovacao(dataPagamento) {
    const data = new Date(String(dataPagamento || ''));
    return Number.isNaN(data.getTime()) ? new Date() : data;
}

function agoraLocalInput() {
    return agoraSaoPauloInput();
}

function calcularVencimentoTeste() {
    const vencimento = new Date();
    vencimento.setDate(vencimento.getDate() + 1);
    return vencimento.toISOString().slice(0, 10);
}

function parseValidadeTeste(valor) {
    const texto = limparTexto(valor).replace(/\s+às\s+/i, ' ').replace(/\s+as\s+/i, ' ');
    const isoMatch = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:T|\s)?(\d{2})?:?(\d{2})?/);

    if (isoMatch) {
        const [, ano, mes, dia, horaBruta = '23', minutoBruto = '59'] = isoMatch;
        const vencimento = `${ano}-${mes}-${dia}`;

        return {
            vencimento,
            dataVencimento: `${vencimento}T${horaBruta || '23'}:${minutoBruto || '59'}`
        };
    }

    const match = texto.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/);

    if (!match) return {};

    const [, diaBruto, mesBruto, anoBruto, horaBruta = '23', minutoBruto = '59'] = match;
    const ano = anoBruto.length === 2 ? `20${anoBruto}` : anoBruto;
    const mes = mesBruto.padStart(2, '0');
    const dia = diaBruto.padStart(2, '0');
    const hora = horaBruta.padStart(2, '0');
    const minuto = minutoBruto.padStart(2, '0');
    const vencimento = `${ano}-${mes}-${dia}`;

    return {
        vencimento,
        dataVencimento: `${vencimento}T${hora}:${minuto}`
    };
}

async function cadastrarOuAtualizarCliente({ telefone, nome, aparelho, plano = 'Teste gratis' }) {
    const telefoneNormalizado = normalizarTelefone(telefone);
    const credenciais = gerarCredenciais();
    const vencimento = calcularVencimentoTeste();

    if (!telefoneNormalizado) return null;

    const resultado = await executar(
        `INSERT INTO clientes (
            nome, telefone, usuario, senha, plano, aparelho, vencimento, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            limparTexto(nome) || 'Cliente',
            telefoneNormalizado,
            credenciais.usuario,
            protegerCredenciais({ senha: credenciais.senha }).senha,
            plano,
            limparTexto(aparelho),
            vencimento,
            'teste'
        ]
    );

    return buscarClientePorId(resultado.id);
}
async function cadastrarClienteTesteParcial({ telefone, nome, aparelho }) {
    const telefoneNormalizado = normalizarTelefone(telefone);
    const nomeCliente = limparTexto(nome) || 'Cliente';
    const dispositivo = limparTexto(aparelho);
    const dispositivosSelecionados = dispositivo ? JSON.stringify([dispositivo]) : JSON.stringify([]);

    if (!telefoneNormalizado || !dispositivo) return null;

    const clienteExistente = await buscarClienteTestePorTelefone(telefoneNormalizado);

    if (clienteExistente?.id) {
        await executar(
            `UPDATE clientes SET
                nome = ?,
                telefone = ?,
                plano = ?,
                aparelho = ?,
                dispositivosSelecionados = ?,
                status = ?,
                atualizadoEm = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                nomeCliente,
                telefoneNormalizado,
                'Teste grátis',
                dispositivo,
                dispositivosSelecionados,
                'teste',
                clienteExistente.id
            ]
        );

        return buscarClientePorId(clienteExistente.id);
    }

    const resultado = await executar(
        `INSERT INTO clientes (
            nome, telefone, plano, aparelho, dispositivosSelecionados, status
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            nomeCliente,
            telefoneNormalizado,
            'Teste grátis',
            dispositivo,
            dispositivosSelecionados,
            'teste'
        ]
    );

    return buscarClientePorId(resultado.id);
}
async function cadastrarTesteLiberadoPorAtendente(dados = {}) {
    const telefone = normalizarTelefone(dados.telefone);
    const nome = limparTexto(dados.nome);
    const aparelho = limparTexto(dados.aparelho);
    const aplicativo = limparTexto(dados.aplicativo);
    const painel = limparTexto(dados.painel);
    const usuario = limparTexto(dados.usuario);
    const senha = limparTexto(dados.senha);
    const validade = parseValidadeTeste(dados.validade);
    const inicio = parseValidadeTeste(dados.dataInicio);
    const dataInicio = inicio.dataVencimento || limparTexto(dados.dataInicio);

    if (!telefone || !nome || !aparelho || !usuario || !senha) {
        return null;
    }

    const vencimento = validade.vencimento || calcularVencimentoTeste();
    const dataVencimento = validade.dataVencimento || `${vencimento}T23:59`;
    const dispositivosSelecionados = JSON.stringify([aparelho]);
    const appsInstalados = aplicativo ? JSON.stringify([aplicativo]) : JSON.stringify([]);
    const paineisSelecionados = painel ? JSON.stringify([painel]) : JSON.stringify([]);
    const ddiTeste = telefone.startsWith('55') ? '55' : '';
    const paisTeste = ddiTeste === '55' ? 'BR' : '';
    const clienteExistente = await buscarClienteTestePorTelefone(telefone);

    if (clienteExistente?.id) {
        await executar(
            `UPDATE clientes SET
                nome = ?,
                telefone = ?,
                ddiTelefone = ?,
                paisTelefone = ?,
                usuario = ?,
                senha = ?,
                plano = ?,
                aparelho = ?,
                vencimento = ?,
                dataInicio = COALESCE(NULLIF(?, ''), dataInicio, CURRENT_TIMESTAMP),
                dataVencimento = ?,
                appsInstalados = ?,
                dispositivosSelecionados = ?,
                paineisSelecionados = ?,
                conexoesPainel = ?,
                appInstalado = ?,
                status = ?,
                atualizadoEm = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                nome,
                telefone,
                ddiTeste,
                paisTeste,
                usuario,
                protegerCredenciais({ senha }).senha,
                'Teste grátis',
                aparelho,
                vencimento,
                dataInicio,
                dataVencimento,
                appsInstalados,
                dispositivosSelecionados,
                paineisSelecionados,
                0,
                aplicativo ? 1 : 0,
                'teste',
                clienteExistente.id
            ]
        );

        return buscarClientePorId(clienteExistente.id);
    }

    const resultado = await executar(
        `INSERT INTO clientes (
            nome, telefone, ddiTelefone, paisTelefone, usuario, senha, plano, aparelho, vencimento,
            dataInicio, dataVencimento, appsInstalados, dispositivosSelecionados,
            paineisSelecionados, appInstalado, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(NULLIF(?, ''), CURRENT_TIMESTAMP), ?, ?, ?, ?, ?, ?)`,
        [
            nome,
            telefone,
            ddiTeste,
            paisTeste,
            usuario,
            protegerCredenciais({ senha }).senha,
            'Teste grátis',
            aparelho,
            vencimento,
            dataInicio,
            dataVencimento,
            appsInstalados,
            dispositivosSelecionados,
            paineisSelecionados,
            aplicativo ? 1 : 0,
            'teste'
        ]
    );

    return buscarClientePorId(resultado.id);
}
function buscarClientePorTelefone(telefone) {
    return buscarUm(
        `SELECT * FROM clientes
        WHERE telefone = ?
        ORDER BY
            CASE WHEN status = 'teste' OR plano LIKE '%Teste%' THEN 1 ELSE 0 END ASC,
            datetime(atualizadoEm) DESC,
            id DESC
        LIMIT 1`,
        [normalizarTelefone(telefone)]
    );
}

function buscarClienteTestePorTelefone(telefone) {
    return buscarUm(
        `SELECT * FROM clientes
        WHERE telefone = ?
            AND (status = 'teste' OR plano LIKE '%Teste%')
        ORDER BY datetime(atualizadoEm) DESC, id DESC
        LIMIT 1`,
        [normalizarTelefone(telefone)]
    );
}

function buscarClientePorNomeOuTelefone(valor) {
    const termo = `%${valor}%`;

    return buscarUm(
        `SELECT * FROM clientes
        WHERE telefone LIKE ?
            OR nome LIKE ?
            OR usuario LIKE ?
            OR usuarioApp LIKE ?
            OR paineisSelecionados LIKE ?
        ORDER BY atualizadoEm DESC
        LIMIT 1`,
        [termo, termo, termo, termo, termo]
    );
}

function buscarClientePorUsuarioIPTV(usuario) {
    return buscarUm('SELECT * FROM clientes WHERE usuario = ? LIMIT 1', [limparTexto(usuario)]);
}

async function listarClientesAtivosComerciais() {
    await atualizarStatusAutomaticoClientes();

    return buscarTodos(
        `SELECT * FROM clientes
        WHERE status = 'ativo'
            AND (plano IS NULL OR plano NOT LIKE '%Teste%')
            AND whatsappMarketingConsentimento = 1
            AND (whatsappOptOutEm IS NULL OR whatsappOptOutEm = '')
            AND telefone IS NOT NULL
            AND telefone != ''
        ORDER BY nome ASC`
    );
}

function consultarLista(sql, params) {
    return db.ready.then(() => new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
    }));
}

async function atualizarStatusAutomaticoClientes() {
    const agora = agoraSaoPauloISO();
    // A consulta da lista não deve disputar a trava de escrita quando nenhum
    // vencimento mudou de estado. As condições das atualizações são repetidas
    // no SELECT e no UPDATE para preservar a validação no momento da gravação.
    const [mudancas] = await consultarLista(`SELECT
        SUM(CASE WHEN (status IN ('ativo', 'teste') OR (status = 'pendente' AND (plano IS NULL OR plano NOT LIKE '%Teste%'))) AND datetime(replace(COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59'), 'T', ' ')) < datetime(replace(?, 'T', ' ')) THEN 1 ELSE 0 END) AS expirar,
        SUM(CASE WHEN status = 'expirado' AND datetime(replace(COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59'), 'T', ' ')) >= datetime(replace(?, 'T', ' ')) THEN 1 ELSE 0 END) AS ativar
        FROM clientes WHERE status IN ('ativo', 'pendente', 'teste', 'expirado') AND vencimento IS NOT NULL AND vencimento != ''`, [agora, agora]);

    if (mudancas?.expirar) await executar(
        `UPDATE clientes SET
            status = 'expirado',
            atualizadoEm = CURRENT_TIMESTAMP
        WHERE (status IN ('ativo', 'teste') OR (status = 'pendente' AND (plano IS NULL OR plano NOT LIKE '%Teste%')))
            AND vencimento IS NOT NULL
            AND vencimento != ''
            AND datetime(replace(COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59'), 'T', ' ')) < datetime(replace(?, 'T', ' '))`,
        [agora]
    );

    if (mudancas?.ativar) await executar(
        `UPDATE clientes SET
            status = 'ativo',
            atualizadoEm = CURRENT_TIMESTAMP
        WHERE status = 'expirado'
            AND vencimento IS NOT NULL
            AND vencimento != ''
            AND datetime(replace(COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59'), 'T', ' ')) >= datetime(replace(?, 'T', ' '))`,
        [agora]
    );
}

async function listarClientes(filtros = {}, paginacao = null) {
    await atualizarStatusAutomaticoClientes();

    const busca = limparTexto(filtros.busca);
    const status = limparTexto(filtros.status);
    const params = [];
    const where = [];

    if (busca) {
        where.push(`(
            nome LIKE ? OR telefone LIKE ? OR usuario LIKE ? OR usuarioApp LIKE ?
            OR enderecoMac LIKE ? OR idAplicativo LIKE ? OR plano LIKE ?
            OR appsInstalados LIKE ? OR dispositivosSelecionados LIKE ?
            OR paineisSelecionados LIKE ? OR origem LIKE ? OR indicadoPor LIKE ? OR tags LIKE ?
        )`);
        const termo = `%${busca}%`;
        params.push(
            termo, termo, termo, termo, termo, termo, termo,
            termo, termo, termo, termo, termo, termo
        );
    }

    if (status === 'inadimplente') {
        where.push("status = 'expirado' AND (plano IS NULL OR plano NOT LIKE ?)");
        params.push('%Teste%');
    } else if (status) {
        where.push('status = ?');
        params.push(status);
    }

    if (limparTexto(filtros.origem)) {
        where.push('origem LIKE ?');
        params.push(`%${limparTexto(filtros.origem)}%`);
    }

    if (limparTexto(filtros.tag)) {
        where.push('tags LIKE ?');
        params.push(`%${limparTexto(filtros.tag)}%`);
    }

    const bonus = limparTexto(filtros.bonus);
    if (bonus === 'disponivel') {
        where.push('COALESCE(bonusMeses, 0) > 0');
    } else if (bonus === 'programado') {
        where.push("COALESCE(bonusMeses, 0) > 0 AND statusAvisoBonus = 'programado'");
    } else if (bonus === 'aplicado') {
        where.push("statusAvisoBonus = 'aplicado'");
    }

    if (paginacao) {
        const renovacao = limparTexto(filtros.renovacao);
        // Datas ISO sem hora são UTC em new Date(). Com hora sem offset são locais.
        const valor = "COALESCE(NULLIF(dataVencimento, ''), vencimento)";
        const dia = `date(${valor}, CASE WHEN length(${valor}) = 10 OR upper(substr(${valor},-1)) = 'Z'
            OR substr(${valor},-6,1) IN ('+', '-') THEN 'localtime' ELSE '+0 days' END)`;
        const hoje = "date('now','localtime')";
        if (renovacao === 'hoje') where.push(`${dia} = ${hoje}`);
        if (renovacao === 'tres_dias') where.push(`${dia} BETWEEN ${hoje} AND date('now','localtime','+3 days')`);
        if (renovacao === 'teste_vencido') where.push(`plano LIKE '%Teste%' AND ${dia} < ${hoje}`);
        const filtro = where.length ? 'WHERE ' + where.join(' AND ') : '';
        const [{ total }] = await consultarLista(`SELECT COUNT(*) AS total FROM clientes ${filtro}`, params);
        const { porPagina } = paginacao;
        const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
        const pagina = Math.min(totalPaginas, Math.max(1, paginacao.pagina));
        const itens = total ? await consultarLista(
            `SELECT id, nome, telefone, ddiTelefone, paisTelefone, origem, indicadoPor, nascimento,
                bonusMeses, tags, plano, horasTeste, diasContrato, valorPlano, dataInicio,
                dataVencimento, vencimento, appsInstalados, validadeApp, dataValidadeApp,
                appInstalado, dispositivosSelecionados, status
             FROM clientes ${filtro} ORDER BY nome COLLATE NOCASE, id LIMIT ? OFFSET ?`,
            [...params, porPagina, (pagina - 1) * porPagina]
        ) : [];
        return { itens, total, pagina, totalPaginas, porPagina };
    }
    const limite = Number(filtros.limite || 0);
    const limiteSql = limite > 0 ? 'LIMIT ?' : '';
    if (limite > 0) params.push(limite);

    const clientes = await buscarTodos(
        `SELECT * FROM clientes
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY nome COLLATE NOCASE ASC
        ${limiteSql}`,
        params
    );

    const renovacao = limparTexto(filtros.renovacao);
    if (!renovacao) return clientes;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const limiteTresDias = new Date(hoje);
    limiteTresDias.setDate(limiteTresDias.getDate() + 3);

    return clientes.filter(cliente => {
        const vencimentoTexto = cliente.dataVencimento || cliente.vencimento;
        if (!vencimentoTexto) return false;
        const vencimento = new Date(vencimentoTexto);
        if (Number.isNaN(vencimento.getTime())) return false;
        const dia = new Date(vencimento);
        dia.setHours(0, 0, 0, 0);
        if (renovacao === 'hoje') return dia.getTime() === hoje.getTime();
        if (renovacao === 'tres_dias') return dia >= hoje && dia <= limiteTresDias;
        if (renovacao === 'teste_vencido') return /teste/i.test(cliente.plano || '') && dia < hoje;
        return true;
    });
}

async function prepararUsoPlanoBonusMensal(cliente, existente) {
    const tipoPlanoId = Number.parseInt(cliente.tipoPlanoId, 10);
    if (!tipoPlanoId) return { ativo: false };

    const tipoPlano = await buscarTipoPlanoPorId(tipoPlanoId);
    if (!tipoPlano || !ehPlanoBonusMensal(tipoPlano)) return { ativo: false };

    if (!existente?.id) {
        throw new Error('O plano Bônus Mensal só pode ser usado por um cliente que já possua bônus disponível.');
    }

    const { periodoBonus, nomePlanoBonus } = require('./renovacaoBonusService');
    let vencimentoNovo = limparTexto(cliente.dataVencimento || cliente.vencimento);
    const meses = mesesPlanoBonus(tipoPlano);
    const dias = meses * 30;
    const mesmoPeriodo = Number(existente.tipoPlanoId) === tipoPlanoId
        && String(existente.dataVencimento || '') === String(cliente.dataVencimento || '');
    if (!mesmoPeriodo) {
        const inicioInformado = cliente.dataInicio !== existente.dataInicio ? cliente.dataInicio : '';
        const periodo = periodoBonus(existente, dias, undefined, inicioInformado);
        cliente.dataInicio = periodo.inicio;
        cliente.dataVencimento = periodo.dataVencimento;
        cliente.vencimento = periodo.vencimento;
        vencimentoNovo = periodo.dataVencimento;
    }
    cliente.plano = nomePlanoBonus(meses);
    cliente.diasContrato = dias;
    cliente.valorPlano = existente.valorPlano;
    cliente.assinaturaApp = existente.assinaturaApp;
    cliente.status = 'ativo';

    const pagamentoExistente = await buscarUm(
        `SELECT id, diasContrato FROM cliente_pagamentos
         WHERE clienteId = ?
           AND formaPagamento IN (?, ?)
           AND vencimentoNovo = ?
           AND (excluidoEm IS NULL OR excluidoEm = '')
         LIMIT 1`,
        [existente.id, 'Bônus mensal', require('./avisoBonusService').FORMA_BENEFICIO, vencimentoNovo]
    );

    if (pagamentoExistente) {
        if (Number(pagamentoExistente.diasContrato) !== dias) throw new Error('Este vencimento já possui outro período de bônus registrado. Confira as datas.');
        // Reabrir e salvar o mesmo contrato não pode descontar o bônus outra vez.
        cliente.bonusMeses = Math.max(0, Number.parseInt(existente.bonusMeses || 0, 10) || 0);
        return { ativo: true, deveRegistrar: false };
    }

    const saldoAnterior = Math.max(0, Number.parseInt(existente.bonusMeses || 0, 10) || 0);
    if (saldoAnterior < meses) {
        throw new Error(`Este cliente não possui bônus disponível suficiente. Necessário: ${meses} mês(es).`);
    }

    cliente.bonusMeses = saldoAnterior - meses;
    return {
        ativo: true,
        deveRegistrar: true,
        saldoAnterior,
        meses,
        dias,
        saldoRestante: cliente.bonusMeses,
        vencimentoNovo
    };
}

function dadosPagamentoBonusMensal(cliente, usoBonus) {
    return [
        cliente.id,
        cliente.tipoPlanoId,
        cliente.plano,
        usoBonus.dias || usoBonus.meses * 30,
        '0,00',
        '0,00',
        '0,00',
        require('./avisoBonusService').FORMA_BENEFICIO,
        agoraLocalInput(),
        '',
        usoBonus.vencimentoNovo,
        usoBonus.justificativa || `Sem custo — Aplicação de ${usoBonus.meses} mês(es) de bônus.`,
        0
    ];
}

async function atualizarClienteComUsoBonusMensal(sqlAtualizacao, paramsAtualizacao, cliente, usoBonus) {
    await db.ready;

    const sqlPagamento = `INSERT INTO cliente_pagamentos (
            clienteId, tipoPlanoId, plano, diasContrato, valorPlano, assinaturaApp,
            valorTotal, formaPagamento, dataPagamento, vencimentoAnterior,
            vencimentoNovo, observacoes, mensagemEnviada
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    return require('./bonusService').comTransacaoBonus(async ({ run, get, all }) => {
        const resultado = await run(sqlAtualizacao, paramsAtualizacao);
        if (!resultado.changes) throw new Error('O saldo foi alterado. Atualize a ficha antes de usar o bônus.');
        const operacao = await get('SELECT MAX(id) AS id FROM bonus_operacoes WHERE clienteId = ?', [cliente.id]);
        const justificativa = await require('./renovacaoBonusService').justificativaBonus(get, all, operacao.id, usoBonus.meses);
        usoBonus.justificativa = justificativa;
        const pagamento = await run(sqlPagamento, dadosPagamentoBonusMensal(cliente, usoBonus));
        await run("UPDATE bonus_operacoes SET tipo = 'uso', pagamentoId = ? WHERE id = ? AND clienteId = ?", [pagamento.id, operacao.id, cliente.id]);
        return { changes: 1, pagamento };
    });
}

async function registrarNotaUsoPlanoBonusMensal(cliente, usoBonus, pagamento) {
    if (!usoBonus?.deveRegistrar || !pagamento?.id) return;
    await adicionarNotaCliente(
        cliente.id,
        `Bônus mensal utilizado: ${usoBonus.meses} mês(es) sem cobrança. Saldo restante: ${usoBonus.saldoRestante}. Registro ${pagamento.id} enviado ao Financeiro.`
    );
}

async function salvarCliente(dados, contextoAuditoria = {}) {
    const cliente = montarCliente(dados);
    const anteriorTeste = Number(dados.id) > 0 ? await buscarClientePorId(Number(dados.id)) : null;
    require('./regrasTesteService').prepararPeriodoTeste(cliente, anteriorTeste);
    let clienteProtegido = protegerCredenciais(cliente);
    const idCliente = Number.parseInt(dados.id, 10);

    if (Number.isFinite(idCliente) && idCliente > 0) {
        // Se uma credencial foi cifrada por uma chave antiga, ela e exibida
        // vazia para nao derrubar o painel. Ao salvar campos nao relacionados,
        // preservamos o valor original no banco em vez de apagá-lo.
        const existente = await db.ready.then(() => new Promise((resolve, reject) => {
            db.get('SELECT * FROM clientes WHERE id = ?', [idCliente], (err, row) => {
                if (err) return reject(err);
                resolve(row || null);
            });
        }));
        if (existente) {
            for (const campo of ['senha', 'senhaApp', 'acessosApp']) {
                if (!cliente[campo] && estaProtegido(existente[campo])) {
                    clienteProtegido[campo] = existente[campo];
                }
            }
        }

        const preservarCreditoAutomatico = existente && dados.bonusMesesOriginal !== undefined;
        if (preservarCreditoAutomatico) {
            const original = Math.max(0, Number.parseInt(dados.bonusMesesOriginal, 10) || 0);
            cliente.bonusMeses = Math.max(0, Number(existente.bonusMeses || 0) + cliente.bonusMeses - original);
        }
        cliente.avisoBonusIndicacaoAtivo = cliente.statusAvisoBonus === 'programado' ? 1 : 0;
        const usoBonus = await prepararUsoPlanoBonusMensal(cliente, existente);
        const periodoAtualizado = String(cliente.dataInicio || '') !== String(existente.dataInicio || '')
            || String(cliente.dataVencimento || '') !== String(existente.dataVencimento || '');
        const avisoEstavaProgramado = existente.statusAvisoBonus === 'programado'
            || Number(existente.avisoBonusIndicacaoAtivo || 0) === 1;
        if (usoBonus.deveRegistrar || (periodoAtualizado && avisoEstavaProgramado)) {
            const aindaTemBonus = Number(cliente.bonusMeses) > 0;
            cliente.statusAvisoBonus = aindaTemBonus ? 'programado' : 'aplicado';
            cliente.avisoBonusIndicacaoAtivo = aindaTemBonus ? 1 : 0;
        }

        const sqlAtualizacao = `UPDATE clientes SET
                nome = ?,
                telefone = ?,
                ddiTelefone = ?,
                paisTelefone = ?,
                usuario = ?,
                senha = ?,
                plano = ?,
                aparelho = ?,
                vencimento = ?,
                nascimento = ?,
                tipoPlanoId = ?,
                diasContrato = ?,
                valorPlano = ?,
                assinaturaApp = ?,
                validadeApp = ?,
                dataValidadeApp = ?,
                horasTeste = ?,
                dataInicio = ?,
                dataVencimento = ?,
                appsInstalados = ?,
                dispositivosSelecionados = ?,
                paineisSelecionados = ?,
                conexoesPainel = ?,
                appInstalado = ?,
                usuarioApp = ?,
                senhaApp = ?,
                enderecoMac = ?,
                idAplicativo = ?,
                acessosApp = ?,
                observacoes = ?,
                origem = ?,
                indicadoPor = ?,
                tags = ?,
                bonusMeses = ${preservarCreditoAutomatico && !usoBonus.ativo ? 'MAX(0, COALESCE(bonusMeses, 0) + ?)' : '?'},
                statusAvisoBonus = ?,
                avisoBonusIndicacaoAtivo = ?,
                whatsappMarketingConsentimento = ?,
                whatsappMarketingConsentidoEm = ?,
                whatsappOptOutEm = ?,
                status = ?,
                atualizadoEm = CURRENT_TIMESTAMP
            WHERE id = ?${usoBonus.deveRegistrar ? ` AND COALESCE(bonusMeses, 0) = ${usoBonus.saldoAnterior}` : ''}`;
        const paramsAtualizacao = [
                cliente.nome,
                cliente.telefone,
                cliente.ddiTelefone,
                cliente.paisTelefone,
                cliente.usuario,
                clienteProtegido.senha,
                cliente.plano,
                cliente.aparelho,
                cliente.vencimento,
                cliente.nascimento,
                cliente.tipoPlanoId,
                cliente.diasContrato,
                cliente.valorPlano,
                cliente.assinaturaApp,
                cliente.validadeApp,
                cliente.dataValidadeApp,
                cliente.horasTeste,
                cliente.dataInicio,
                cliente.dataVencimento,
                cliente.appsInstalados,
                cliente.dispositivosSelecionados,
                cliente.paineisSelecionados,
                cliente.conexoesPainel,
                cliente.appInstalado,
                cliente.usuarioApp,
                clienteProtegido.senhaApp,
                cliente.enderecoMac,
                cliente.idAplicativo,
                clienteProtegido.acessosApp,
                cliente.observacoes,
                cliente.origem,
                cliente.indicadoPor,
                cliente.tags,
                preservarCreditoAutomatico && !usoBonus.ativo ? cliente.bonusMeses - Number(existente.bonusMeses || 0) : cliente.bonusMeses,
                cliente.statusAvisoBonus,
                cliente.avisoBonusIndicacaoAtivo,
                cliente.whatsappMarketingConsentimento,
                cliente.whatsappMarketingConsentidoEm,
                cliente.whatsappOptOutEm,
                cliente.status,
                idCliente
            ];
        const resultado = usoBonus.deveRegistrar
            ? await atualizarClienteComUsoBonusMensal(sqlAtualizacao, paramsAtualizacao, { id: idCliente, ...cliente }, usoBonus)
            : await executar(sqlAtualizacao, paramsAtualizacao);

        if (!resultado.changes) {
            throw new Error(`Cliente ${idCliente} nao foi encontrado para atualizacao.`);
        }

        const clienteAtualizado = await buscarClientePorId(idCliente);
        await registrarNotaUsoPlanoBonusMensal(clienteAtualizado, usoBonus, resultado.pagamento);
        await registrarAlteracoesCliente(idCliente, revelarCredenciais(existente), clienteAtualizado, contextoAuditoria);
        if (resultado.pagamento?.id) clienteAtualizado.bonusPagamentoId = resultado.pagamento.id;
        return clienteAtualizado;
    }

    const planoEscolhido = Number.parseInt(cliente.tipoPlanoId, 10)
        ? await buscarTipoPlanoPorId(cliente.tipoPlanoId)
        : null;
    if (planoEscolhido && ehPlanoBonusMensal(planoEscolhido)) {
        throw new Error('Cadastre o cliente primeiro e conceda bônus antes de usar o plano Bônus Mensal.');
    }

    const credenciais = gerarCredenciais();

    const resultado = await executar(
        `INSERT INTO clientes (
            nome, telefone, ddiTelefone, paisTelefone, usuario, senha, plano, aparelho, vencimento,
            nascimento, tipoPlanoId, diasContrato, valorPlano, assinaturaApp,
            validadeApp, dataValidadeApp, horasTeste, dataInicio, dataVencimento, appsInstalados,
            dispositivosSelecionados, paineisSelecionados, conexoesPainel, appInstalado,
            usuarioApp, senhaApp, enderecoMac, idAplicativo, acessosApp, observacoes, origem, indicadoPor, tags, bonusMeses, statusAvisoBonus, avisoBonusIndicacaoAtivo,
            whatsappMarketingConsentimento, whatsappMarketingConsentidoEm, whatsappOptOutEm, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            cliente.nome,
            cliente.telefone,
            cliente.ddiTelefone,
            cliente.paisTelefone,
            cliente.usuario || credenciais.usuario,
            protegerCredenciais({ senha: cliente.senha || credenciais.senha }).senha,
            cliente.plano,
            cliente.aparelho,
            cliente.vencimento,
            cliente.nascimento,
            cliente.tipoPlanoId,
            cliente.diasContrato,
            cliente.valorPlano,
            cliente.assinaturaApp,
            cliente.validadeApp,
            cliente.dataValidadeApp,
            cliente.horasTeste,
            cliente.dataInicio,
            cliente.dataVencimento,
            cliente.appsInstalados,
            cliente.dispositivosSelecionados,
            cliente.paineisSelecionados,
            cliente.conexoesPainel,
            cliente.appInstalado,
            cliente.usuarioApp,
            clienteProtegido.senhaApp,
            cliente.enderecoMac,
            cliente.idAplicativo,
            clienteProtegido.acessosApp,
            cliente.observacoes,
            cliente.origem,
            cliente.indicadoPor,
            cliente.tags,
            cliente.bonusMeses,
            cliente.statusAvisoBonus,
            cliente.avisoBonusIndicacaoAtivo,
            cliente.whatsappMarketingConsentimento,
            cliente.whatsappMarketingConsentidoEm,
            cliente.whatsappOptOutEm,
            cliente.status
        ]
    );

    const clienteCriado = await buscarClientePorId(resultado.id);
    await registrarEventoCliente(resultado.id, 'criacao', 'Cliente criado.', contextoAuditoria);
    return clienteCriado;
}

function buscarClientePorId(id) {
    return buscarUm('SELECT * FROM clientes WHERE id = ?', [id]);
}

async function aplicarBonusCliente(id, quantidade = 1, anoAniversario = null) {
    const meses = Number.parseInt(quantidade, 10);
    if (!Number.isFinite(meses) || meses <= 0) {
        throw new Error('Informe a quantidade de bonus a aplicar.');
    }

    const cliente = await buscarClientePorId(id);
    if (!cliente) {
        throw new Error('Cliente nao encontrado.');
    }

    const saldo = Number.parseInt(cliente.bonusMeses || 0, 10) || 0;
    const saldoDisponivel = saldo + (anoAniversario ? 1 : 0);
    if (saldoDisponivel < meses) {
        throw new Error(`Saldo de bonus insuficiente. Disponivel: ${saldo}.`);
    }

    const saldoRestante = saldoDisponivel - meses;

    await require('./bonusService').comTransacaoBonus(async ({ run, get }) => {
        if (anoAniversario) {
            const credito = await run(`UPDATE clientes SET bonusMeses = COALESCE(bonusMeses, 0) + 1, ultimoAvisoAniversario = ?
                WHERE id = ? AND nascimento = ? AND COALESCE(ultimoAvisoAniversario, '') <> ?`,
                [anoAniversario, id, cliente.nascimento, anoAniversario]);
            if (!credito.changes) throw new Error('O bônus de aniversário já foi aplicado ou o cadastro mudou. Atualize a ficha.');
        }
        const resultado = await run('UPDATE clientes SET bonusMeses = ?, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ? AND bonusMeses = ?', [saldoRestante, id, saldoDisponivel]);
        if (!resultado.changes) throw new Error('O saldo foi alterado. Atualize a ficha.');
        const operacao = await get('SELECT MAX(id) AS id FROM bonus_operacoes WHERE clienteId = ?', [id]);
        await run("UPDATE bonus_operacoes SET tipo = 'uso' WHERE id = ? AND clienteId = ?", [operacao.id, id]);
    });

    await adicionarNotaCliente(
        id,
        `Bonus aplicado manualmente: ${meses} mes(es). Vencimento informado: ${cliente.dataVencimento || cliente.vencimento || 'não informado'}. Saldo restante: ${saldoRestante}.`
    );

    return {
        cliente: await buscarClientePorId(id),
        meses,
        saldoAnterior: saldoDisponivel,
        saldoRestante,
        vencimento: cliente.vencimento,
        dataVencimento: cliente.dataVencimento || cliente.vencimento
    };
}

async function registrarBonusAniversario(id, ano) {
    await executar(
        `UPDATE clientes SET
            bonusMeses = COALESCE(bonusMeses, 0) + 1,
            ultimoAvisoAniversario = ?,
            atualizadoEm = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [String(ano), id]
    );

    await adicionarNotaCliente(id, `Bonus de aniversario liberado manualmente: 1 mes (${ano}).`);
    return buscarClientePorId(id);
}

function listarNotasCliente(clienteId) {
    return buscarTodos(
        `SELECT * FROM cliente_notas
        WHERE clienteId = ?
        ORDER BY datetime(criadoEm) DESC, id DESC`,
        [clienteId]
    );
}

async function campanhaAmizadeJaEnviada(clienteId) {
    const nota = await buscarUm(
        `SELECT id
        FROM cliente_notas
        WHERE clienteId = ?
            AND texto LIKE 'Campanha "Amizade que vale presente" enviada pelo WhatsApp%'
        LIMIT 1`,
        [clienteId]
    );

    return Boolean(nota);
}

async function adicionarNotaCliente(clienteId, texto) {
    const conteudo = limparTexto(texto);
    if (!conteudo) {
        throw new Error('Informe a nota do atendimento.');
    }

    await executar(
        `INSERT INTO cliente_notas (clienteId, texto)
        VALUES (?, ?)`,
        [clienteId, conteudo]
    );

    await executar(
        `UPDATE clientes SET atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?`,
        [clienteId]
    );
}

function listarPagamentosCliente(clienteId) {
    return buscarTodos(
        `SELECT p.*,
            (COALESCE(p.vencimentoNovo, '') <> ''
                AND COALESCE(p.formaPagamento, '') <> 'Cadastro inicial'
                AND EXISTS (
                    SELECT 1 FROM cobrancas_pix c
                    WHERE c.pagamentoId = p.id
                      AND c.clienteId = p.clienteId
                      AND c.provedor IN ('paypal_manual', 'manual', 'pix_comprovante_whatsapp')
                      AND c.status = 'aprovado'
                )
                AND NOT EXISTS (
                    SELECT 1 FROM cobrancas_pix c
                    WHERE c.pagamentoId = p.id
                      AND c.provedor = 'mercado_pago'
                      AND c.status = 'aprovado'
                )) AS permiteEnvioManual,
            (SELECT COUNT(*) FROM cliente_pagamento_comprovantes c
            WHERE c.clienteId=p.clienteId AND c.pagamentoId=p.id) AS quantidadeComprovantes
        FROM cliente_pagamentos p
        WHERE p.clienteId = ?
            AND (p.excluidoEm IS NULL OR p.excluidoEm = '')
        ORDER BY datetime(p.criadoEm) DESC, p.id DESC`,
        [clienteId]
    );
}

function buscarPagamentoCliente(clienteId, pagamentoId) {
    return buscarUm(
        `SELECT * FROM cliente_pagamentos
        WHERE id = ?
            AND clienteId = ?
            AND (excluidoEm IS NULL OR excluidoEm = '')`,
        [pagamentoId, clienteId]
    );
}

function listarReceitaMensalFinanceira() {
    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `SELECT
            clientes.*,
            (
                SELECT COUNT(*)
                FROM cliente_pagamentos pagamentosTotal
                WHERE pagamentosTotal.clienteId = clientes.id
            ) AS totalPagamentos,
            pagamento.plano AS pagamentoPlano,
            pagamento.diasContrato AS pagamentoDiasContrato,
            pagamento.valorPlano AS pagamentoValorPlano,
            pagamento.assinaturaApp AS pagamentoAssinaturaApp
        FROM clientes
        LEFT JOIN cliente_pagamentos pagamento
            ON pagamento.id = (
                SELECT pagamentoAtual.id
                FROM cliente_pagamentos pagamentoAtual
                WHERE pagamentoAtual.clienteId = clientes.id
                    AND (pagamentoAtual.excluidoEm IS NULL OR pagamentoAtual.excluidoEm = '')
                ORDER BY datetime(COALESCE(NULLIF(pagamentoAtual.dataPagamento, ''), pagamentoAtual.criadoEm)) DESC, pagamentoAtual.id DESC
                LIMIT 1
            )
        WHERE clientes.status = 'ativo'
            AND clientes.plano NOT LIKE '%Teste%'
        ORDER BY clientes.nome COLLATE NOCASE ASC`
    ));
}

function listarPagamentosFinanceiro(filtros = {}) {
    const status = limparTexto(filtros.status || 'validos');
    const mes = limparTexto(filtros.mes);
    const dataInicio = limparTexto(filtros.dataInicio);
    const dataFim = limparTexto(filtros.dataFim);
    const busca = limparTexto(filtros.busca);
    const params = [];
    const where = [];
    const campoData = "COALESCE(NULLIF(pagamento.dataPagamento, ''), pagamento.criadoEm)";

    if (status === 'removidos') {
        where.push("pagamento.excluidoEm IS NOT NULL AND pagamento.excluidoEm != ''");
    } else if (status === 'todos') {
        // Sem filtro de status.
    } else {
        where.push("(pagamento.excluidoEm IS NULL OR pagamento.excluidoEm = '')");
    }

    if (dataInicio) {
        where.push(`date(${campoData}) >= date(?)`);
        params.push(dataInicio.slice(0, 10));
    }

    if (dataFim) {
        where.push(`date(${campoData}) <= date(?)`);
        params.push(dataFim.slice(0, 10));
    }

    if (!dataInicio && !dataFim && mes) {
        where.push(`substr(${campoData}, 1, 7) = ?`);
        params.push(mes.slice(0, 7));
    }

    if (busca) {
        where.push('(clientes.nome LIKE ? OR clientes.telefone LIKE ? OR pagamento.plano LIKE ? OR pagamento.formaPagamento LIKE ?)');
        const termo = `%${busca}%`;
        params.push(termo, termo, termo, termo);
    }

    return buscarTodos(
        `SELECT
            pagamento.*,
            clientes.nome AS clienteNome,
            clientes.telefone AS clienteTelefone,
            clientes.status AS clienteStatus
        FROM cliente_pagamentos pagamento
        INNER JOIN clientes ON clientes.id = pagamento.clienteId
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY datetime(COALESCE(NULLIF(pagamento.dataPagamento, ''), pagamento.criadoEm)) DESC, pagamento.id DESC`,
        params
    );
}

async function renovarPorBeneficio(dados = {}) {
    const id = Number(dados.clienteId || dados.id);
    const escolhido = dados.tipoPlanoId ? await buscarTipoPlanoPorId(dados.tipoPlanoId) : null;
    if (dados.tipoPlanoId && !escolhido) throw new Error('Selecione um plano de bônus válido.');
    const meses = escolhido ? mesesPlanoBonus(escolhido) : Number(dados.diasContrato) / 30;
    const nome = require('./renovacaoBonusService').nomePlanoBonus(meses);
    const dias = meses * 30;
    if (!Number.isSafeInteger(id) || id <= 0 || (dados.tipoPlanoId && !meses)) {
        throw new Error('Informe o cliente e selecione um plano de bônus válido.');
    }
    const resultado = await require('./bonusService').comTransacaoBonus(async ({ run, get, all }) => {
        const cliente = await get('SELECT * FROM clientes WHERE id = ?', [id]);
        if (!cliente || Number(cliente.bonusMeses) <= 0) {
            throw new Error('Este cliente não possui saldo de bônus disponível.');
        }
        if (Number(cliente.bonusMeses) < meses) throw new Error('Saldo de bônus insuficiente.');
        const plano = await get('SELECT * FROM tipos_planos WHERE nome = ? AND ativo = 1 LIMIT 1', [meses === 1 ? 'Bônus Mensal' : 'Bônus Trimestral']);
        if (!plano) throw new Error('O plano de benefício está indisponível.');
        const { inicio, ...novo } = require('./renovacaoBonusService').periodoBonus(cliente, dias);
        const anterior = cliente.dataVencimento || cliente.vencimento || '';
        const dataPagamento = limparTexto(dados.dataPagamento) || agoraLocalInput();
        await run(`UPDATE clientes SET plano = ?, tipoPlanoId = ?, diasContrato = ?, dataInicio = ?,
            vencimento = ?, dataVencimento = ?, status = 'ativo', bonusMeses = bonusMeses - ?,
            statusAvisoBonus = ?, avisoBonusIndicacaoAtivo = ?, atualizadoEm = CURRENT_TIMESTAMP
            WHERE id = ?`, [nome, plano.id, dias, inicio, novo.vencimento, novo.dataVencimento, meses,
                cliente.bonusMeses > meses ? 'programado' : 'aplicado', cliente.bonusMeses > meses ? 1 : 0, id]);
        const operacao = await get('SELECT MAX(id) AS id FROM bonus_operacoes WHERE clienteId = ?', [id]);
        const justificativa = await require('./renovacaoBonusService').justificativaBonus(get, all, operacao.id, meses);
        const pagamento = await run(`INSERT INTO cliente_pagamentos
            (clienteId, tipoPlanoId, plano, diasContrato, valorPlano, assinaturaApp, valorTotal,
             formaPagamento, dataPagamento, vencimentoAnterior, vencimentoNovo, observacoes)
            VALUES (?, ?, ?, ?, '0,00', '0,00', '0,00', ?, ?, ?, ?, ?)`,
            [id, plano.id, nome, dias, require('./avisoBonusService').FORMA_BENEFICIO, dataPagamento, anterior, novo.dataVencimento, justificativa]);
        await run("UPDATE bonus_operacoes SET tipo = 'uso', pagamentoId = ? WHERE id = ? AND clienteId = ?",
            [pagamento.id, operacao.id, id]);
        await run('INSERT INTO cliente_notas (clienteId, texto) VALUES (?, ?)',
            [id, `Bônus aplicado: ${dias} dia(s), ${meses} mês(es) de saldo, sem cobrança.`]);
        return { pagamentoId: pagamento.id, plano: nome, diasContrato: dias, valorPlano: '0,00',
            assinaturaApp: '0,00', valorTotal: '0,00', formaPagamento: require('./avisoBonusService').FORMA_BENEFICIO,
            dataPagamento, vencimentoAnterior: anterior, vencimentoNovo: novo.dataVencimento };
    });
    return { ...resultado, cliente: await buscarClientePorId(id) };
}

async function renovarCliente(dados = {}) {
    if (dados.formaPagamento === require('./avisoBonusService').FORMA_BENEFICIO) return renovarPorBeneficio(dados);
    if (dados.tipoPlanoId && ehPlanoBonusMensal(await buscarTipoPlanoPorId(dados.tipoPlanoId) || {})) {
        throw new Error('Selecione Benefício / Bônus para renovar sem cobrança.');
    }
    const clienteId = Number.parseInt(dados.clienteId || dados.id, 10);
    if (!clienteId) {
        throw new Error('Cliente invalido para renovacao.');
    }

    const cliente = await buscarClientePorId(clienteId);
    if (!cliente) {
        throw new Error('Cliente nao encontrado.');
    }

    const plano = limparTexto(dados.plano);
    const tipoPlanoId = limparTexto(dados.tipoPlanoId);
    const diasContrato = Number.parseInt(dados.diasContrato || 0, 10);
    const valorPlano = normalizarMoeda(dados.valorPlano);
    const assinaturaApp = normalizarMoeda(dados.assinaturaApp);
    const formaPagamento = limparTexto(dados.formaPagamento);
    const dataPagamento = limparTexto(dados.dataPagamento) || agoraLocalInput();

    if (!plano) {
        throw new Error('Escolha o plano da renovacao.');
    }

    if (!diasContrato || diasContrato <= 0) {
        throw new Error('O plano escolhido precisa ter dias de contrato.');
    }

    if (!formaPagamento) {
        throw new Error('Informe a forma de pagamento.');
    }

    const reiniciarPeriodo = dados.reiniciarPeriodo === true || String(dados.reiniciarPeriodo || '') === '1';
    const base = reiniciarPeriodo
        ? dataPagamentoRenovacao(dataPagamento)
        : dataBaseRenovacao(cliente);
    const inicioRenovacao = dataParaCampos(base).dataVencimento;
    const vencimentoAnterior = cliente.dataVencimento || cliente.vencimento || '';
    const vencimentoNovo = adicionarPeriodoContrato(base, diasContrato);
    const total = moedaParaNumero(valorPlano) + moedaParaNumero(assinaturaApp);
    const valorTotal = normalizarMoeda(total.toFixed(2));

    await executar(
        `UPDATE clientes SET
            plano = ?,
            tipoPlanoId = ?,
            diasContrato = ?,
            valorPlano = ?,
            assinaturaApp = ?,
            dataInicio = ?,
            vencimento = ?,
            dataVencimento = ?,
            status = 'ativo',
            atualizadoEm = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [
            plano,
            tipoPlanoId,
            diasContrato,
            valorPlano,
            assinaturaApp,
            inicioRenovacao,
            vencimentoNovo.vencimento,
            vencimentoNovo.dataVencimento,
            clienteId
        ]
    );

    const pagamento = await executar(
        `INSERT INTO cliente_pagamentos (
            clienteId, tipoPlanoId, plano, diasContrato, valorPlano, assinaturaApp,
            valorTotal, formaPagamento, dataPagamento, vencimentoAnterior,
            vencimentoNovo, observacoes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            clienteId,
            tipoPlanoId,
            plano,
            diasContrato,
            valorPlano,
            assinaturaApp,
            valorTotal,
            formaPagamento,
            dataPagamento,
            vencimentoAnterior,
            vencimentoNovo.dataVencimento,
            limparTexto(dados.observacoes)
        ]
    );

    await adicionarNotaCliente(
        clienteId,
        `Renovacao registrada: ${plano}, ${diasContrato} dias, R$ ${valorTotal}, pagamento ${formaPagamento}. Novo vencimento: ${vencimentoNovo.dataVencimento}.`
    );

    return {
        cliente: await buscarClientePorId(clienteId),
        pagamentoId: pagamento.id,
        plano,
        diasContrato,
        valorPlano,
        assinaturaApp,
        valorTotal,
        formaPagamento,
        dataPagamento,
        vencimentoAnterior,
        vencimentoNovo: vencimentoNovo.dataVencimento
    };
}

async function registrarPagamentoAssinaturaInicial(clienteId) {
    const id = Number.parseInt(clienteId, 10);
    if (!id) {
        throw new Error('Cliente invalido para registrar pagamento.');
    }

    const cliente = await buscarClientePorId(id);
    if (!cliente) {
        throw new Error('Cliente nao encontrado.');
    }

    const pagamentoExistente = await buscarUm(
        `SELECT id
        FROM cliente_pagamentos
        WHERE clienteId = ?
            AND (excluidoEm IS NULL OR excluidoEm = '')
        ORDER BY datetime(COALESCE(NULLIF(dataPagamento, ''), criadoEm)) DESC, id DESC
        LIMIT 1`,
        [id]
    );

    if (pagamentoExistente) {
        return {
            pagamentoId: pagamentoExistente.id,
            criado: false,
            cliente
        };
    }

    const plano = limparTexto(cliente.plano);
    const tipoPlanoId = limparTexto(cliente.tipoPlanoId);
    const diasContrato = Number.parseInt(cliente.diasContrato || 0, 10);
    const valorPlano = normalizarMoeda(cliente.valorPlano);
    const assinaturaApp = normalizarMoeda(cliente.assinaturaApp);
    const total = moedaParaNumero(valorPlano) + moedaParaNumero(assinaturaApp);
    const valorTotal = normalizarMoeda(total.toFixed(2));
    const vencimentoNovo = limparTexto(cliente.dataVencimento || cliente.vencimento);

    if (!plano) {
        throw new Error('Informe o plano antes de registrar no financeiro.');
    }

    if (total <= 0) {
        throw new Error('Informe o valor do plano ou da assinatura app antes de registrar no financeiro.');
    }

    if (!vencimentoNovo) {
        throw new Error('Informe a data de vencimento antes de registrar no financeiro.');
    }

    const pagamento = await executar(
        `INSERT INTO cliente_pagamentos (
            clienteId, tipoPlanoId, plano, diasContrato, valorPlano, assinaturaApp,
            valorTotal, formaPagamento, dataPagamento, vencimentoAnterior,
            vencimentoNovo, observacoes, mensagemEnviada
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            id,
            tipoPlanoId,
            plano,
            diasContrato || 0,
            valorPlano,
            assinaturaApp,
            valorTotal,
            'Cadastro inicial',
            agoraLocalInput(),
            '',
            vencimentoNovo,
            'Assinatura inicial registrada ao enviar a confirmacao para o cliente.',
            1
        ]
    );

    await adicionarNotaCliente(
        id,
        `Assinatura inicial registrada no financeiro: ${plano}, R$ ${valorTotal}. Vencimento: ${vencimentoNovo}.`
    );

    return {
        pagamentoId: pagamento.id,
        criado: true,
        cliente,
        plano,
        diasContrato,
        valorPlano,
        assinaturaApp,
        valorTotal,
        formaPagamento: 'Cadastro inicial',
        vencimentoNovo
    };
}

function marcarPagamentoMensagem(pagamentoId, enviado, erro = '') {
    return executar(
        `UPDATE cliente_pagamentos SET
            mensagemEnviada = ?,
            erroMensagem = ?
        WHERE id = ?`,
        [enviado ? 1 : 0, limparTexto(erro), pagamentoId]
    );
}

async function removerPagamentoCliente(clienteId, pagamentoId) {
    const pagamento = await buscarUm(
        'SELECT * FROM cliente_pagamentos WHERE id = ? AND clienteId = ?',
        [pagamentoId, clienteId]
    );

    if (!pagamento) {
        throw new Error('Pagamento nao encontrado no historico deste cliente.');
    }

    await executar(
        `UPDATE cliente_pagamentos SET
            excluidoEm = CURRENT_TIMESTAMP
        WHERE id = ? AND clienteId = ?`,
        [pagamentoId, clienteId]
    );

    await adicionarNotaCliente(
        clienteId,
        `Pagamento removido do historico: ${pagamento.plano}, R$ ${pagamento.valorTotal || '0,00'}, registrado em ${pagamento.dataPagamento || pagamento.criadoEm}.`
    );

    return pagamento;
}

async function atualizarPagamentoCliente(clienteId, pagamentoId, dados = {}) {
    const pagamento = await buscarPagamentoCliente(clienteId, pagamentoId);

    if (!pagamento) {
        throw new Error('Pagamento nao encontrado no historico deste cliente.');
    }

    const plano = limparTexto(dados.plano) || pagamento.plano;
    const diasContrato = Number.parseInt(dados.diasContrato || pagamento.diasContrato || 0, 10) || 0;
    const valorPlano = normalizarMoeda(dados.valorPlano);
    const assinaturaApp = normalizarMoeda(dados.assinaturaApp);
    const valorTotal = normalizarMoeda((moedaParaNumero(valorPlano) + moedaParaNumero(assinaturaApp)).toFixed(2));
    const formaPagamento = limparTexto(dados.formaPagamento) || pagamento.formaPagamento;
    const dataPagamento = limparTexto(dados.dataPagamento) || pagamento.dataPagamento;
    const vencimentoNovo = limparTexto(dados.vencimentoNovo) || pagamento.vencimentoNovo;
    const observacoes = limparTexto(dados.observacoes);

    await executar(
        `UPDATE cliente_pagamentos SET
            plano = ?,
            diasContrato = ?,
            valorPlano = ?,
            assinaturaApp = ?,
            valorTotal = ?,
            formaPagamento = ?,
            dataPagamento = ?,
            vencimentoNovo = ?,
            observacoes = ?
        WHERE id = ? AND clienteId = ?`,
        [
            plano,
            diasContrato,
            valorPlano,
            assinaturaApp,
            valorTotal,
            formaPagamento,
            dataPagamento,
            vencimentoNovo,
            observacoes,
            pagamentoId,
            clienteId
        ]
    );

    await adicionarNotaCliente(
        clienteId,
        `Pagamento editado no historico: ${plano}, R$ ${valorTotal}, pagamento ${formaPagamento}.`
    );

    return buscarPagamentoCliente(clienteId, pagamentoId);
}

function buscarAlertasCadastroCliente(dados = {}) {
    const idAtual = limparTexto(dados.id);
    const nome = limparTexto(dados.nome);
    const telefone = dados.ddiTelefone
        ? normalizarTelefoneComDdi(dados.ddiTelefone, dados.telefone)
        : normalizarTelefone(dados.telefone);
    const telefoneCurto = telefoneSemDdi(telefone);
    const params = [];
    const condicoes = [];

    if (telefoneCurto) {
        condicoes.push("replace(replace(replace(replace(telefone, '+', ''), '-', ''), ' ', ''), '(', '') LIKE ?");
        params.push(`%${telefoneCurto}`);
    }

    if (nome) {
        condicoes.push('nome LIKE ?');
        params.push(`%${nome}%`);
    }

    if (!condicoes.length) return Promise.resolve([]);

    const filtroId = idAtual ? 'AND id != ?' : '';
    if (idAtual) params.push(idAtual);

    return buscarTodos(
        `SELECT
            clientes.*,
            (
                SELECT texto FROM cliente_notas
                WHERE cliente_notas.clienteId = clientes.id
                ORDER BY datetime(criadoEm) DESC, id DESC
                LIMIT 1
            ) AS ultimaNota
        FROM clientes
        WHERE (${condicoes.join(' OR ')})
            ${filtroId}
            AND (
                tags LIKE '%Problematico%'
                OR tags LIKE '%Problemático%'
                OR status IN ('suspenso', 'cancelado')
            )
        ORDER BY datetime(atualizadoEm) DESC, id DESC
        LIMIT 5`,
        params
    );
}

function listarClientesParaAviso(dataLimite) {
    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `SELECT * FROM clientes
        WHERE status IN ('ativo', 'teste', 'pendente', 'expirado')
            AND vencimento IS NOT NULL
            AND vencimento != ''
            AND date(vencimento) <= date(?)
            AND (
                ultimoAvisoRenovacao IS NULL
                OR ultimoAvisoRenovacao != vencimento
            )
        ORDER BY vencimento ASC`,
        [dataLimite]
    ));
}

function hojeSaoPauloISO() {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const mapa = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
    return `${mapa.year}-${mapa.month}-${mapa.day}`;
}

function agoraSaoPauloISO() {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).formatToParts(new Date());

    const mapa = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
    return `${mapa.year}-${mapa.month}-${mapa.day}T${mapa.hour}:${mapa.minute}:${mapa.second}`;
}

function listarClientesParaAvisosProgramados() {
    const hoje = hojeSaoPauloISO();

    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `WITH candidatos AS (
            SELECT
                clientes.*,
                CAST(julianday(date(vencimento)) - julianday(date(?)) AS INTEGER) AS diasAntes
            FROM clientes
            WHERE status IN ('ativo', 'teste', 'pendente')
                AND (plano IS NULL OR plano NOT LIKE '%Teste%')
                AND vencimento IS NOT NULL
                AND vencimento != ''
        )
        SELECT candidatos.*, COALESCE((
            SELECT GROUP_CONCAT(bonus.campanhaChave, '|') FROM bonus_creditos bonus
            WHERE bonus.clienteId = candidatos.id AND bonus.saldo > 0
        ), '') AS campanhasBonus
        FROM candidatos
        WHERE diasAntes IN (0, 1, 2, 5)
            AND NOT EXISTS (
                SELECT 1 FROM avisos_renovacao
                WHERE avisos_renovacao.clienteId = candidatos.id
                    AND avisos_renovacao.vencimento = candidatos.vencimento
                    AND avisos_renovacao.diasAntes = candidatos.diasAntes
            )
        ORDER BY diasAntes DESC, nome ASC`,
        [hoje]
    ));
}

function listarClientesVencidosParaCobranca(codigoAviso) {
    const agoraIso = agoraSaoPauloISO();

    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `WITH candidatos AS (
            SELECT
                clientes.*,
                COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59') AS vencimentoEfetivo
            FROM clientes
            WHERE status IN ('ativo', 'pendente', 'expirado')
                AND plano NOT LIKE '%Teste%'
                AND vencimento IS NOT NULL
                AND vencimento != ''
        )
        SELECT * FROM candidatos
        WHERE datetime(replace(vencimentoEfetivo, 'T', ' ')) < datetime(replace(?, 'T', ' '))
            AND NOT EXISTS (
                SELECT 1 FROM avisos_renovacao
                WHERE avisos_renovacao.clienteId = candidatos.id
                    AND avisos_renovacao.vencimento = candidatos.vencimentoEfetivo
                    AND avisos_renovacao.diasAntes = ?
            )
        ORDER BY vencimentoEfetivo ASC, nome ASC`,
        [agoraIso, Number(codigoAviso)]
    ));
}

function listarClientesParaAvisoUmaHora(agoraIso, limiteIso, codigoAviso) {
    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `WITH candidatos AS (
            SELECT
                clientes.*,
                COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59') AS vencimentoEfetivo
            FROM clientes
            WHERE status IN ('ativo', 'pendente')
                AND (plano IS NULL OR plano NOT LIKE '%Teste%')
                AND vencimento IS NOT NULL
                AND vencimento != ''
        )
        SELECT * FROM candidatos
        WHERE datetime(replace(vencimentoEfetivo, 'T', ' ')) > datetime(replace(?, 'T', ' '))
            AND datetime(replace(vencimentoEfetivo, 'T', ' ')) <= datetime(replace(?, 'T', ' '))
            AND NOT EXISTS (
                SELECT 1 FROM avisos_renovacao
                WHERE avisos_renovacao.clienteId = candidatos.id
                    AND avisos_renovacao.vencimento = candidatos.vencimentoEfetivo
                    AND avisos_renovacao.diasAntes = ?
            )
        ORDER BY vencimentoEfetivo ASC, nome ASC`,
        [agoraIso, limiteIso, Number(codigoAviso)]
    ));
}

function listarClientesVencidosPorDiasParaAviso(agoraIso, diasVencidos, codigoAviso) {
    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `WITH candidatos AS (
            SELECT
                clientes.*,
                COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59') AS vencimentoEfetivo
            FROM clientes
            WHERE status IN ('ativo', 'pendente', 'expirado')
                AND (plano IS NULL OR plano NOT LIKE '%Teste%')
                AND vencimento IS NOT NULL
                AND vencimento != ''
        )
        SELECT * FROM candidatos
        WHERE CAST(julianday(date(?)) - julianday(date(vencimentoEfetivo)) AS INTEGER) = ?
            AND datetime(replace(vencimentoEfetivo, 'T', ' ')) < datetime(replace(?, 'T', ' '))
            AND NOT EXISTS (
                SELECT 1 FROM avisos_renovacao
                WHERE avisos_renovacao.clienteId = candidatos.id
                    AND avisos_renovacao.vencimento = candidatos.vencimentoEfetivo
                    AND avisos_renovacao.diasAntes = ?
            )
        ORDER BY vencimentoEfetivo ASC, nome ASC`,
        [agoraIso, Number(diasVencidos), agoraIso, Number(codigoAviso)]
    ));
}

function listarTestesGratisParaAvisoPorHorario(agoraIso, limiteIso, codigoAviso) {
    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `WITH candidatos AS (
            SELECT
                clientes.*,
                COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59') AS vencimentoEfetivo
            FROM clientes
            WHERE status IN ('teste', 'ativo', 'expirado')
                AND (status = 'teste' OR plano LIKE '%Teste%')
                AND COALESCE(horasTeste, '') <> ''
                AND vencimento IS NOT NULL
                AND vencimento != ''
        )
        SELECT * FROM candidatos
        WHERE datetime(replace(vencimentoEfetivo, 'T', ' ')) > datetime(replace(?, 'T', ' '))
            AND datetime(replace(vencimentoEfetivo, 'T', ' ')) <= datetime(replace(?, 'T', ' '))
            AND NOT EXISTS (
                SELECT 1 FROM avisos_renovacao
                WHERE avisos_renovacao.clienteId = candidatos.id
                    AND avisos_renovacao.vencimento = candidatos.vencimentoEfetivo
                    AND avisos_renovacao.diasAntes = ?
            )
        ORDER BY vencimentoEfetivo ASC, nome ASC`,
        [agoraIso, limiteIso, Number(codigoAviso)]
    ));
}

function listarTestesGratisExpiradosParaAviso(agoraIso, codigoAviso) {
    return atualizarStatusAutomaticoClientes().then(() => buscarTodos(
        `WITH candidatos AS (
            SELECT
                clientes.*,
                COALESCE(NULLIF(dataVencimento, ''), vencimento || 'T23:59:59') AS vencimentoEfetivo
            FROM clientes
            WHERE status IN ('teste', 'ativo', 'expirado')
                AND (status = 'teste' OR plano LIKE '%Teste%')
                AND COALESCE(horasTeste, '') <> ''
                AND vencimento IS NOT NULL
                AND vencimento != ''
        )
        SELECT * FROM candidatos
        WHERE datetime(replace(vencimentoEfetivo, 'T', ' ')) <= datetime(replace(?, 'T', ' '))
            AND NOT EXISTS (
                SELECT 1 FROM avisos_renovacao
                WHERE avisos_renovacao.clienteId = candidatos.id
                    AND avisos_renovacao.vencimento = candidatos.vencimentoEfetivo
                    AND avisos_renovacao.diasAntes = ?
            )
        ORDER BY vencimentoEfetivo ASC, nome ASC`,
        [agoraIso, Number(codigoAviso)]
    ));
}

function listarClientesParaAvisoAntigo(dataLimite) {
    return buscarTodos(
        `SELECT * FROM clientes
        WHERE status IN ('ativo', 'teste')
            AND vencimento IS NOT NULL
            AND vencimento != ''
            AND date(vencimento) <= date(?)
            AND (
                ultimoAvisoRenovacao IS NULL
                OR ultimoAvisoRenovacao != vencimento
            )
        ORDER BY vencimento ASC`,
        [dataLimite]
    );
}

function listarClientesAniversarioHoje(ano, incluirBonusAplicado = false) {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const valores = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
    const mesDia = `${valores.month}-${valores.day}`;

    const marca = marcaEnvioAniversario(ano);
    return buscarTodos(
        `SELECT clientes.*, (
            SELECT CASE WHEN n.texto LIKE ? THEN 'enviado' ELSE 'revisar' END
            FROM cliente_notas n
            WHERE n.clienteId = clientes.id AND substr(n.texto, 1, length(?)) = ?
            ORDER BY n.id DESC LIMIT 1
        ) AS statusParabens FROM clientes
        WHERE nascimento IS NOT NULL
            AND nascimento != ''
            AND (
                nascimento = ?
                OR substr(nascimento, 6, 5) = ?
            )
            AND status NOT IN ('cancelado', 'suspenso')
            AND COALESCE(anonimizadoEm, '') = ''
            AND (
                ? = 1 OR ultimoAvisoAniversario IS NULL
                OR ultimoAvisoAniversario != ?
            )
        ORDER BY nome ASC`,
        [marca + ' Parabéns enviados.%', marca, marca, mesDia, mesDia, Number(incluirBonusAplicado), String(ano)]
    );
}

function registrarAvisoRenovacao(id, vencimento) {
    return executar(
        `UPDATE clientes SET
            ultimoAvisoRenovacao = ?,
            atualizadoEm = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [vencimento, id]
    );
}

async function registrarAvisoRenovacaoProgramado(id, vencimento, diasAntes) {
    await executar(
        `INSERT OR IGNORE INTO avisos_renovacao (clienteId, vencimento, diasAntes)
        VALUES (?, ?, ?)`,
        [id, vencimento, Number(diasAntes)]
    );

    return registrarAvisoRenovacao(id, `${vencimento}:${diasAntes}`);
}

async function avisoRenovacaoProgramadoExiste(id, vencimento, diasAntes) {
    const aviso = await buscarUm(
        `SELECT id
        FROM avisos_renovacao
        WHERE clienteId = ? AND vencimento = ? AND diasAntes = ?
        LIMIT 1`,
        [id, vencimento, Number(diasAntes)]
    );

    return Boolean(aviso);
}

function listarAvisosRenovacaoCliente(clienteId, vencimento) {
    const id = Number.parseInt(clienteId, 10);
    if (!id || !limparTexto(vencimento)) return Promise.resolve([]);

    return buscarTodos(
        `SELECT diasAntes, enviadoEm
        FROM avisos_renovacao
        WHERE clienteId = ? AND vencimento = ?
        ORDER BY diasAntes DESC, datetime(enviadoEm) DESC`,
        [id, limparTexto(vencimento)]
    );
}

function registrarAvisoAniversario(id, ano) {
    return registrarBonusAniversario(id, ano);
}

async function registrarOptOutWhatsapp(telefone) {
    const cliente = await buscarClientePorTelefone(telefone);
    if (!cliente) return null;
    await executar(
        `UPDATE clientes SET
            whatsappMarketingConsentimento = 0,
            whatsappOptOutEm = ?,
            atualizadoEm = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [new Date().toISOString(), cliente.id]
    );
    await adicionarNotaCliente(cliente.id, 'Cliente solicitou não receber campanhas pelo WhatsApp.');
    return buscarClientePorId(cliente.id);
}

module.exports = {
    cadastrarOuAtualizarCliente,
    buscarClientePorTelefone,
    buscarClientePorNomeOuTelefone,
    buscarClientePorUsuarioIPTV,
    cadastrarClienteTesteParcial,
    cadastrarTesteLiberadoPorAtendente,
    listarClientesAtivosComerciais,
    listarClientes,
    salvarCliente,
    buscarClientePorId,
    aplicarBonusCliente,
    listarPagamentosCliente,
    buscarPagamentoCliente,
    listarReceitaMensalFinanceira,
    listarPagamentosFinanceiro,
    renovarCliente,
    registrarPagamentoAssinaturaInicial,
    marcarPagamentoMensagem,
    atualizarPagamentoCliente,
    removerPagamentoCliente,
    listarNotasCliente,
    campanhaAmizadeJaEnviada,
    adicionarNotaCliente,
    buscarAlertasCadastroCliente,
    listarClientesParaAviso,
    listarClientesParaAvisosProgramados,
    listarClientesVencidosParaCobranca,
    listarClientesParaAvisoUmaHora,
    listarClientesVencidosPorDiasParaAviso,
    listarTestesGratisParaAvisoPorHorario,
    listarTestesGratisExpiradosParaAviso,
    listarClientesAniversarioHoje,
    registrarAvisoRenovacao,
    registrarAvisoRenovacaoProgramado,
    avisoRenovacaoProgramadoExiste,
    listarAvisosRenovacaoCliente,
    registrarAvisoAniversario,
    registrarBonusAniversario,
    registrarOptOutWhatsapp,
    atualizarStatusAutomaticoClientes,
    normalizarTelefone
};
