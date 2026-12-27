const crypto = require('crypto');
const db = require('../database/sqlite');
const { obterConfiguracoes, salvarConfiguracao } = require('./configuracoesPainel');
const { buscarClientePorId, renovarCliente } = require('./clientes');
const { registrarEventoSistema } = require('./eventosSistema');

function executar(sql, params = []) {
    return db.ready.then(() => new Promise((resolve, reject) => {
        db.run(sql, params, function onRun(err) {
            if (err) return reject(err);
            resolve({ id: this.lastID, changes: this.changes });
        });
    }));
}

function buscarUm(sql, params = []) {
    return db.ready.then(() => new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => err ? reject(err) : resolve(row || null));
    }));
}

function buscarTodos(sql, params = []) {
    return db.ready.then(() => new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows || []));
    }));
}

function moedaNumero(valor) {
    const texto = String(valor || '0').trim().replace(/R\$\s*/gi, '').replace(/\s/g, '');
    const normalizado = texto.includes(',') ?texto.replace(/\./g, '').replace(',', '.') :texto;
    const numero = Number(normalizado);
    return Number.isFinite(numero) ? numero : 0;
}

function moedaTexto(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function notificarEventoPix(config, tipo, nivel, mensagem, detalhes = {}) {
    await registrarEventoSistema('pix', nivel, mensagem, detalhes).catch(err => {
        console.error(`[mercado-pago] Falha ao registrar evento PIX: ${err.message}`);
    });
    if (config?.alertaWebhookUrl) {
        const { enviarWebhook } = require('./monitoramentoComercial');
        await enviarWebhook(config.alertaWebhookUrl, { tipo, nivel, mensagem, detalhes });
    }
}

function estadoEsperaRelatorioMP(config) {
    try {
        const estado = JSON.parse(config.mercadoPagoRelatorioEsperaV1 || '{}');
        return { ate: Number(estado.ate) || 0, falhas: Number(estado.falhas) || 0 };
    } catch (_) { return { ate: 0, falhas: 0 }; }
}

function erroEsperaRelatorioMP(ate) {
    const erro = new Error('Mercado Pago: limite de consultas atingido. Aguarde ate ' + new Date(ate).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + ' para tentar novamente.');
    erro.codigo = 'MP_RELATORIO_EM_ESPERA';
    return erro;
}

async function verificarEsperaRelatorioMP(config) {
    const estado = estadoEsperaRelatorioMP(config || await obterConfiguracoes());
    if (estado.ate > Date.now()) throw erroEsperaRelatorioMP(estado.ate);
    return estado;
}

async function baixarRelatorioMercadoPago(url, options) {
    const estado = await verificarEsperaRelatorioMP();
    const resposta = await fetchMercadoPagoRelay(url, options);
    if (resposta.status === 429) {
        const agora = Date.now();
        const cabecalho = resposta.headers.get('retry-after');
        let servidor = 0;
        if (cabecalho) {
            if (/^\d+$/.test(cabecalho.trim())) servidor = agora + Number(cabecalho.trim()) * 1000;
            else servidor = Date.parse(cabecalho) || 0;
        }
        const falhas = Math.min(estado.falhas + 1, 20);
        const espera = Math.min(3600000, 60000 * Math.pow(2, falhas - 1));
        const ate = Math.max(agora + espera, Number.isFinite(servidor) ? servidor : 0);
        await salvarConfiguracao('mercadoPagoRelatorioEsperaV1', JSON.stringify({ ate, falhas }));
        throw erroEsperaRelatorioMP(ate);
    }
    if (resposta.ok && estado.falhas) {
        await salvarConfiguracao('mercadoPagoRelatorioEsperaV1', JSON.stringify({ ate: 0, falhas: 0 }));
    }
    return resposta;
}

function chaveRelatorioImportadoMP(relatorio) {
    return crypto.createHash('sha256').update(JSON.stringify([
        relatorio.file_name, relatorio.begin_date, relatorio.end_date,
        relatorio.generation_date || relatorio.date_created || relatorio.last_modified || ''
    ])).digest('hex');
}

function fetchMercadoPagoRelay(url, options = {}) {
    const relay = String(process.env.MERCADO_PAGO_RELAY_URL || '').trim();
    if (!relay) return fetch(url, options);
    const destino = new URL(relay);
    if (destino.protocol !== 'https:' || destino.username || destino.password || destino.pathname !== '/' || destino.search || destino.hash) {
        throw new Error('URL do relay Mercado Pago inválida.');
    }
    const arquivo = String(process.env.MERCADO_PAGO_RELAY_SECRET_FILE || '').trim();
    if (!arquivo) throw new Error('Arquivo do segredo do relay Mercado Pago não configurado.');
    const secret = require('fs').readFileSync(arquivo, 'utf8').trim();
    if (!secret) throw new Error('Segredo do relay Mercado Pago indisponivel.');
    const origem = new URL(url);
    return fetch(new URL(destino.origin + origem.pathname + origem.search), {
        ...options, redirect: 'error', headers: { ...options.headers, 'X-Relay-Secret': secret }
    });
}

async function requisicaoMercadoPago(caminho, accessToken, opcoes = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        const resposta = await fetchMercadoPagoRelay(`https://api.mercadopago.com${caminho}`, {
            ...opcoes,
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
                ...(opcoes.headers || {})
            }
        });
        const dados = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
            const detalhe = dados.message || dados.error || `HTTP ${resposta.status}`;
            throw new Error(`Mercado Pago: ${detalhe}`);
        }
        return dados;
    } finally {
        clearTimeout(timer);
    }
}

function csvLinhas(texto) {
    const linhas = String(texto || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
    if (linhas.length < 2) return [];
    const separador = linhas[0].includes(';') ?';' :',';
    const colunas = linhas.shift().split(separador).map(item => item.trim().replace(/^"|"$/g, '').toUpperCase());
    return linhas.map(linha => {
        const valores = linha.split(separador).map(item => item.trim().replace(/^"|"$/g, ''));
        return Object.fromEntries(colunas.map((coluna, indice) => [coluna, valores[indice] || '']));
    });
}

function saldoDoRelatorio(linhas, relatorio) {
    const totais = linhas.filter(item => String(item.RECORD_TYPE).toLowerCase() === 'total');
    if (totais.length !== 1 || !Number.isFinite(Date.parse(relatorio.end_date))) return null;
    const credito = Number(totais[0].NET_CREDIT_AMOUNT);
    const debito = Number(totais[0].NET_DEBIT_AMOUNT);
    if (totais[0].NET_CREDIT_AMOUNT === '' || totais[0].NET_DEBIT_AMOUNT === '' || !Number.isFinite(credito) || !Number.isFinite(debito)) return null;
    return { valor: credito - debito, inicio: relatorio.begin_date, fim: relatorio.end_date, geradoEm: relatorio.generation_date || relatorio.date_created || relatorio.last_modified || '', arquivo: relatorio.file_name, consultadoEm: new Date().toISOString() };
}

async function obterSaldoRelatorioMercadoPago() {
    const config = await obterConfiguracoes();
    try {
        const saldo = JSON.parse(config.saldoRelatorioMercadoPago || 'null');
        return saldo && Number.isFinite(saldo.valor) && Number.isFinite(Date.parse(saldo.fim)) ? saldo : null;
    } catch (_) { return null; }
}

async function guardarSaldoRelatorio(linhas, relatorio) {
    const saldo = saldoDoRelatorio(linhas, relatorio);
    if (!saldo) return null;
    const anterior = await obterSaldoRelatorioMercadoPago();
    if (anterior && Date.parse(anterior.fim) > Date.parse(saldo.fim)) return anterior;
    if (anterior && anterior.fim === saldo.fim && Date.parse(anterior.geradoEm) > Date.parse(saldo.geradoEm)) return anterior;
    await salvarConfiguracao('saldoRelatorioMercadoPago', JSON.stringify(saldo));
    return saldo;
}

async function consultarSaldoRelatorioMercadoPago() {
    const config = await obterConfiguracoes();
    await verificarEsperaRelatorioMP(config);
    const token = config.mercadoPagoAccessToken;
    if (!token) throw new Error('Configure o Access Token do Mercado Pago em Manutenção.');
    const lista = await requisicaoMercadoPago('/v1/account/release_report/list', token);
    const relatorio = (Array.isArray(lista) ? lista : []).filter(item => relatorioDisponivel(item) && item.file_name && Number.isFinite(Date.parse(item.end_date)))
        .sort((a, b) => Date.parse(b.end_date) - Date.parse(a.end_date) || Date.parse(b.generation_date || 0) - Date.parse(a.generation_date || 0))[0];
    if (!relatorio) throw new Error('Nenhum relatório Mercado Pago disponível para consultar o saldo.');
    const resposta = await baixarRelatorioMercadoPago(`https://api.mercadopago.com/v1/account/release_report/${encodeURIComponent(relatorio.file_name)}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
    if (!resposta.ok) throw new Error(`Falha ao consultar saldo do relatório Mercado Pago (HTTP ${resposta.status}).`);
    const saldo = await guardarSaldoRelatorio(csvLinhas(await resposta.text()), relatorio);
    if (!saldo) throw new Error('O relatório não possui um saldo total válido. O saldo anterior foi preservado.');
    return saldo;
}

function valorRelatorio(item) {
    const valor = item.NET_CREDIT_AMOUNT || item.NET_AMOUNT || item.SETTLEMENT_NET_AMOUNT || item.TOTAL_AMOUNT || item.AMOUNT || '0';
    return moedaNumero(valor);
}

const COLUNAS_RELATORIO_FINANCEIRO = ['DATE', 'SOURCE_ID', 'EXTERNAL_REFERENCE', 'RECORD_TYPE', 'DESCRIPTION', 'NET_CREDIT_AMOUNT', 'NET_DEBIT_AMOUNT', 'GROSS_AMOUNT', 'MP_FEE_AMOUNT', 'PAYMENT_METHOD'];

function configuracaoRelatorioAusente(erro) {
    return /(?:\b404\b|configuration not found for user|configura[çc][aã]o.*(?:n[aã]o encontrada|not found))/i.test(String(erro?.message || ''));
}

function dataRelatorio(item) {
    const bruto = String(item.DATE || item.DATE_CREATED || item.RELEASE_DATE || '').trim();
    const data = new Date(bruto);
    return Number.isNaN(data.getTime()) ? diaSaoPaulo() : diaSaoPaulo(data);
}

function diaSaoPaulo(data = new Date()) {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(data).reduce((resultado, parte) => {
        resultado[parte.type] = parte.value;
        return resultado;
    }, {});
    return `${partes.year}-${partes.month}-${partes.day}`;
}

function intervaloRelatorioDoDia(data = diaSaoPaulo(), fim = new Date()) {
    return {
        // A API Mercado Pago aceita o UTC do exemplo oficial somente até os
        // segundos. Com milissegundos ela responde, de modo enganoso, que a
        // data obrigatória não foi enviada.
        begin_date: dataUtcSemMilissegundos(`${data}T00:00:00-03:00`),
        end_date: dataUtcSemMilissegundos(fim)
    };
}

function dataUtcSemMilissegundos(valor) {
    return new Date(valor).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function relatorioIncluiDia(relatorio = {}, data = diaSaoPaulo()) {
    const inicio = Date.parse(relatorio.begin_date);
    const fim = Date.parse(relatorio.end_date);
    const inicioDia = Date.parse(`${data}T00:00:00-03:00`);
    return Number.isFinite(inicio) && Number.isFinite(fim) && Number.isFinite(inicioDia)
        && inicio < inicioDia + 86400000 && fim >= inicioDia;
}

function periodoSincronizacaoRendimentos(opcoes = {}) {
    const hoje = diaSaoPaulo();
    const mes = String(opcoes.mes || '').trim();
    if (mes && !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error('Informe um mes valido para sincronizar.');
    if (mes && mes > hoje.slice(0, 7)) throw new Error('Nao e possivel sincronizar um mes futuro.');
    // Inclui o mes do dia anterior na virada do mes para recuperar creditos tardios.
    const ontem = new Date(Date.parse(`${hoje}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
    const inicio = `${mes || ontem.slice(0, 7)}-01`;
    let fim = new Date();
    if (mes && mes < hoje.slice(0, 7)) {
        const proximo = new Date(`${mes}-01T03:00:00Z`);
        proximo.setUTCMonth(proximo.getUTCMonth() + 1);
        fim = new Date(proximo.getTime() - 1000);
    }
    return intervaloRelatorioDoDia(inicio, fim);
}

async function solicitarRelatorioDoDia(accessToken, config, relatorios = [], opcoes = {}) {
    const hoje = diaSaoPaulo();
    const pendente = relatorioManualPendente(config);
    // Um relatório agendado pode ter o intervalo do dia, mas ter sido gerado
    // antes de um rendimento recente. Por isso, a primeira consulta do dia
    // sempre solicita seu próprio arquivo e acompanha esse arquivo específico.
    const intervalo = periodoSincronizacaoRendimentos(opcoes);
    const mesmoPeriodo = pendente?.inicio === intervalo.begin_date && pendente?.dia === hoje;
    if (pendente && (!relatorioManualFoiProcessado(relatorios, pendente) || (!opcoes.atualizarHistorico && mesmoPeriodo))) return { solicitado: false, pendente };
    const resposta = await requisicaoMercadoPago('/v1/account/release_report', accessToken, {
        method: 'POST',
        body: JSON.stringify(intervalo)
    });
    await salvarConfiguracao('ultimaSolicitacaoRelatorioRendimentosMP', hoje);
    const solicitacao = {
        dia: hoje,
        inicio: intervalo.begin_date,
        fim: intervalo.end_date,
        arquivo: String(resposta?.file_name || resposta?.fileName || ''),
        tarefa: String(resposta?.id || resposta?.report_id || ''),
        acompanharTarefa: Boolean(resposta?.id || resposta?.report_id),
        solicitadoEm: new Date().toISOString()
    };
    await salvarConfiguracao('relatorioManualRendimentosMPPendente', JSON.stringify(solicitacao));
    return { solicitado: true, pendente: solicitacao };
}

function relatorioManualPendente(config = {}) {
    try {
        const pendente = JSON.parse(String(config.relatorioManualRendimentosMPPendente || ''));
        return pendente && typeof pendente === 'object' ? pendente : null;
    } catch (_) {
        return null;
    }
}

function relatorioManualFoiProcessado(relatorios = [], pendente = null) {
    if (!pendente?.dia) return true;
    if (pendente.acompanharTarefa && !pendente.arquivo) return false;
    return relatorios.some(relatorio => {
        if (!relatorioDisponivel(relatorio) || !relatorio.file_name) return false;
        if (pendente.arquivo) return relatorio.file_name === pendente.arquivo;
        // O identificador da tarefa é diferente do identificador do relatório
        // retornado na listagem. Por isso, a confirmação é feita pelo período
        // solicitado e pelo momento de geração do arquivo, não pelo ID da tarefa.
        const geradoEm = new Date(relatorio.generation_date || relatorio.date_created || relatorio.last_modified || 0).getTime();
        const solicitadoEm = new Date(pendente.solicitadoEm || 0).getTime();
        const incluiPeriodo = pendente.inicio && pendente.fim
            ? Date.parse(relatorio.begin_date) <= Date.parse(pendente.inicio) && Date.parse(relatorio.end_date) >= Date.parse(pendente.fim)
            : relatorioIncluiDia(relatorio, pendente.dia);
        return incluiPeriodo
            && Number.isFinite(geradoEm)
            && Number.isFinite(solicitadoEm)
            && geradoEm >= solicitadoEm - 1000;
    });
}

function relatorioDisponivel(relatorio = {}) {
    // A listagem de relatórios da conta usa "enabled" quando o arquivo já
    // pode ser baixado; outras contas retornam "processed" para o mesmo estado.
    return ['processed', 'enabled'].includes(String(relatorio.status || '').toLowerCase());
}

function ehRendimentoMercadoPago(item = {}) {
    const descricao = [item.RECORD_TYPE, item.DESCRIPTION, item.TRANSACTION_TYPE, item.TYPE]
        .map(valor => String(valor || '').toLowerCase())
        .join(' ');
    return /asset[_\s-]*management[_\s-]*(?:gain|yield|return)?|\brendimentos?\b/.test(descricao);
}

async function garantirRelatorioMercadoPago(accessToken) {
    let configuracao = null;
    try { configuracao = await requisicaoMercadoPago('/v1/account/release_report/config', accessToken); } catch (erro) {
        // Algumas contas retornam 400 com esta mensagem enquanto ainda não possuem relatório configurado.
        // Isso equivale à ausência de configuração e deve iniciar a criação automática abaixo.
        if (!configuracaoRelatorioAusente(erro)) throw erro;
    }
    const configuracaoDesejada = {
        file_name_prefix: configuracao?.file_name_prefix || 'julian-play-financeiro',
        include_withdrawal_at_end: true,
        execute_after_withdrawal: false,
        display_timezone: 'GMT-03',
        // No relatório diário, o Mercado Pago aceita somente a hora e o tipo.
        // "value" é reservado para a posição semanal ou mensal e gera "Invalid frequency" em daily.
        frequency: { hour: 3, type: 'daily' },
        columns: COLUNAS_RELATORIO_FINANCEIRO.map(key => ({ key }))
    };
    if (!configuracao) {
        configuracao = await requisicaoMercadoPago('/v1/account/release_report/config', accessToken, { method: 'POST', body: JSON.stringify(configuracaoDesejada) });
    } else {
        const atuais = new Set((configuracao.columns || []).map(coluna => coluna.key));
        if (COLUNAS_RELATORIO_FINANCEIRO.some(coluna => !atuais.has(coluna))) {
            configuracao = await requisicaoMercadoPago('/v1/account/release_report/config', accessToken, { method: 'PUT', body: JSON.stringify({ ...configuracao, ...configuracaoDesejada }) });
        }
    }
    configuracao = await requisicaoMercadoPago('/v1/account/release_report/config', accessToken);
    if (!configuracao.scheduled) await requisicaoMercadoPago('/v1/account/release_report/schedule', accessToken, { method: 'POST' });
    return configuracao;
}

function movimentosDoRelatorio(linhas, arquivo) {
    return linhas.map((item, indice) => {
        const tipo = String(item.RECORD_TYPE || '').toLowerCase();
        const descricao = String(item.DESCRIPTION || item.TRANSACTION_TYPE || '').toLowerCase();
        const credito = moedaNumero(item.NET_CREDIT_AMOUNT || '0');
        const debito = moedaNumero(item.NET_DEBIT_AMOUNT || '0');
        const identificador = String(item.SOURCE_ID || item.OPERATION_ID || item.TRANSACTION_ID || `${arquivo}:${item.DATE || item.DATE_CREATED || ''}:${tipo}:${descricao}:${credito}:${debito}:${indice}`);
        return { identificador, data: dataRelatorio(item), tipo, descricao, credito, debito };
    }).filter(item => item.tipo !== 'subtotal' && item.tipo !== 'total' && item.tipo !== 'available_balance' && (item.credito || item.debito));
}

let importacaoRendimentosEmAndamento = null;
function importarRendimentosMercadoPago(opcoes = {}) {
    if (importacaoRendimentosEmAndamento) return importacaoRendimentosEmAndamento;
    importacaoRendimentosEmAndamento = executarImportacaoRendimentosMercadoPago(opcoes)
        .finally(() => { importacaoRendimentosEmAndamento = null; });
    return importacaoRendimentosEmAndamento;
}

async function atualizarArquivoRelatorioPendente(accessToken, config) {
    const pendente = relatorioManualPendente(config);
    if (!pendente?.acompanharTarefa || !pendente.tarefa || pendente.arquivo) return;
    const tarefa = await requisicaoMercadoPago(`/v1/account/release_report/task/${encodeURIComponent(pendente.tarefa)}`, accessToken);
    if (['failed', 'error', 'cancelled', 'canceled'].includes(String(tarefa.status || '').toLowerCase())) {
        throw new Error('Mercado Pago nao concluiu o relatorio solicitado. A pendencia foi preservada para verificacao.');
    }
    if (!tarefa.file_name) return;
    pendente.arquivo = String(tarefa.file_name);
    config.relatorioManualRendimentosMPPendente = JSON.stringify(pendente);
    await salvarConfiguracao('relatorioManualRendimentosMPPendente', config.relatorioManualRendimentosMPPendente);
}

async function executarImportacaoRendimentosMercadoPago(opcoes = {}) {
    const config = await obterConfiguracoes();
    try { await verificarEsperaRelatorioMP(config); } catch (erro) {
        if (erro.codigo !== 'MP_RELATORIO_EM_ESPERA' || opcoes.atualizarHistorico) throw erro;
        return { arquivo: '', importados: 0, movimentosImportados: 0, pendente: true, solicitadoHoje: false };
    }
    const accessToken = String(config.mercadoPagoAccessToken || '').trim();
    if (!accessToken) throw new Error('Configure primeiro o Access Token do Mercado Pago em Manutenção.');
    await atualizarArquivoRelatorioPendente(accessToken, config);
    if (!opcoes.somenteDisponiveis) await garantirRelatorioMercadoPago(accessToken);
    const lista = await requisicaoMercadoPago('/v1/account/release_report/list', accessToken);
    const relatorios = Array.isArray(lista) ?lista : [];
    const solicitacao = opcoes.somenteDisponiveis
        ? { solicitado: false, pendente: relatorioManualPendente(config) }
        : await solicitarRelatorioDoDia(accessToken, config, relatorios, opcoes);
    const solicitadoHoje = solicitacao.solicitado;
    const relatorioPendente = solicitacao.pendente;
    const relatoriosProcessados = relatorios
        .filter(item => relatorioDisponivel(item) && item.file_name)
        .sort((a, b) => new Date(a.generation_date || a.date_created || a.last_modified || 0) - new Date(b.generation_date || b.date_created || b.last_modified || 0));
    if (!relatoriosProcessados.length) {
        return { arquivo: '', importados: 0, movimentosImportados: 0, pendente: true, solicitadoHoje };
    }
    const { criarRendimentoMercadoPagoSeAusente } = require('./rendimentosFinanceirosService');
    let importados = 0; let movimentosImportados = 0;
    let concluidos = {};
    try {
        const dados = JSON.parse(config.mercadoPagoRelatoriosImportadosV1 || '{}');
        if (dados && typeof dados === 'object' && !Array.isArray(dados)) concluidos = dados;
    } catch (_) { /* Reprocessa com deduplicacao se o controle estiver invalido. */ }
    for (const relatorio of relatoriosProcessados) {
        const chave = chaveRelatorioImportadoMP(relatorio);
        if (concluidos[chave]) continue;
        const resposta = await baixarRelatorioMercadoPago(`https://api.mercadopago.com/v1/account/release_report/${encodeURIComponent(relatorio.file_name)}`, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15000) });
        if (!resposta.ok) throw new Error(`Mercado Pago: não foi possível baixar o relatório (${resposta.status}).`);
        const linhas = csvLinhas(await resposta.text());
        await guardarSaldoRelatorio(linhas, relatorio);
        const movimentos = movimentosDoRelatorio(linhas, relatorio.file_name);
        for (const movimento of movimentos) {
            const existe = await buscarUm('SELECT id FROM movimentos_mercado_pago WHERE identificadorExterno = ?', [movimento.identificador]);
            if (existe) continue;
            const gravado = await executar(`INSERT OR IGNORE INTO movimentos_mercado_pago (identificadorExterno, dataMovimento, tipoRegistro, descricao, credito, debito, arquivoRelatorio)
                VALUES (?, ?, ?, ?, ?, ?, ?)`, [movimento.identificador, movimento.data, movimento.tipo, movimento.descricao, moedaTexto(movimento.credito), moedaTexto(movimento.debito), relatorio.file_name]);
            movimentosImportados += gravado.changes;
        }
        for (const item of linhas) {
            if (!ehRendimentoMercadoPago(item)) continue;
            const valor = valorRelatorio(item); if (valor <= 0) continue;
            const anterior = `${relatorio.file_name}:${item.DATE_CREATED || item.DATE || ''}:${valor}`;
            const identidade = JSON.stringify(Object.keys(item).sort().map(chave => [chave, String(item[chave]).trim()]));
            const identificador = String(item.SOURCE_ID || item.OPERATION_ID || item.TRANSACTION_ID || `sem-id:${crypto.createHash('sha256').update(identidade).digest('hex')}`);
            const rendimento = await criarRendimentoMercadoPagoSeAusente({ descricao: 'Rendimento Mercado Pago', valor: moedaTexto(valor), dataRecebimento: dataRelatorio(item), instituicao: 'Mercado Pago', observacoes: `Importado do relatório ${relatorio.file_name}. Operação: ${identificador}` }, identificador, relatorio.file_name, [anterior]);
            if (rendimento) importados += 1;
        }
        concluidos[chave] = true;
        await salvarConfiguracao('mercadoPagoRelatoriosImportadosV1', JSON.stringify(concluidos));
    }
    const hoje = diaSaoPaulo();
    const manualProcessado = relatorioManualFoiProcessado(relatorios, relatorioPendente);
    const pendente = solicitadoHoje || !manualProcessado;
    if (!solicitadoHoje && manualProcessado && relatorioPendente?.dia) {
        await salvarConfiguracao('relatorioManualRendimentosMPPendente', '');
    }
    const arquivo = relatoriosProcessados.at(-1)?.file_name || '';
    await registrarEventoSistema('rendimento_mercado_pago', 'info', 'Extrato e rendimentos Mercado Pago sincronizados.', { arquivo, importados, movimentosImportados, pendente });
    return { arquivo, importados, movimentosImportados, pendente, solicitadoHoje };
}

async function criarCobrancaMercadoPago(plano = {}, opcoes = {}) {
    const clienteId = Number.parseInt(opcoes.clienteId || 0, 10);
    if (!clienteId) return null;

    const config = await obterConfiguracoes();
    if (config.pixProvedor !== 'mercado_pago') return null;
    const accessToken = String(config.mercadoPagoAccessToken || '').trim();
    if (!accessToken) throw new Error('Configure o Access Token do Mercado Pago na tela Manutencao.');

    const cliente = await buscarClientePorId(clienteId);
    if (!cliente) throw new Error('Cliente nao encontrado para gerar a cobranca PIX.');
    const valorTotalNumero = moedaNumero(plano.valorNumero || plano.valorTotal || plano.total || plano.valor);
    if (valorTotalNumero <= 0) throw new Error('A cobranca do Mercado Pago precisa ter valor maior que zero.');

    const referencia = `JP-${clienteId}-${crypto.randomUUID()}`;
    const planoNome = String(opcoes.plano || plano.nome || cliente.plano || 'Plano').trim();
    const diasContrato = Number.parseInt(opcoes.diasContrato || plano.dias || cliente.diasContrato || 0, 10);
    if (diasContrato <= 0) throw new Error('O plano precisa ter dias de contrato para renovacao automatica.');
    const valorPlano = opcoes.valorPlano || plano.valorPlano || cliente.valorPlano || moedaTexto(valorTotalNumero);
    const assinaturaApp = opcoes.assinaturaApp || plano.assinaturaApp || '0,00';
    const email = String(opcoes.email || config.mercadoPagoEmailPagador || `cliente${clienteId}@julianplay.com.br`).trim();

    await executar(
        `INSERT INTO cobrancas_pix (
            referencia, provedor, clienteId, plano, tipoPlanoId, diasContrato,
            valorPlano, assinaturaApp, valorTotal, status
        ) VALUES (?, 'mercado_pago', ?, ?, ?, ?, ?, ?, ?, 'criando')`,
        [referencia, clienteId, planoNome, opcoes.tipoPlanoId || cliente.tipoPlanoId || '', diasContrato,
            valorPlano, assinaturaApp, moedaTexto(valorTotalNumero)]
    );

    try {
        const corpo = {
            transaction_amount: Number(valorTotalNumero.toFixed(2)),
            description: `${planoNome} - ${cliente.nome}`.slice(0, 120),
            payment_method_id: 'pix',
            external_reference: referencia,
            payer: { email }
        };
        if (/^https:\/\//i.test(String(config.mercadoPagoWebhookUrl || ''))) {
            corpo.notification_url = config.mercadoPagoWebhookUrl;
        }

        const pagamento = await requisicaoMercadoPago('/v1/payments', accessToken, {
            method: 'POST',
            headers: { 'X-Idempotency-Key': referencia },
            body: JSON.stringify(corpo)
        });
        const dadosPix = pagamento.point_of_interaction?.transaction_data || {};
        if (!dadosPix.qr_code || !dadosPix.qr_code_base64) {
            throw new Error('Mercado Pago nao retornou o QR Code PIX.');
        }

        await executar(
            `UPDATE cobrancas_pix SET provedorPagamentoId = ?, status = ?, qrCode = ?, atualizadoEm = CURRENT_TIMESTAMP
             WHERE referencia = ?`,
            [String(pagamento.id), pagamento.status || 'pending', dadosPix.qr_code, referencia]
        );
        await notificarEventoPix(
            config,
            'pix_cobranca_criada',
            'info',
            `PIX Mercado Pago gerado para ${cliente.nome}: ${planoNome}, R$ ${moedaTexto(valorTotalNumero)}.`,
            { clienteId, cliente: cliente.nome, plano: planoNome, valor: moedaTexto(valorTotalNumero), mercadoPagoPagamentoId: String(pagamento.id) }
        );
        return {
            referencia,
            pagamentoId: String(pagamento.id),
            qrCode: dadosPix.qr_code,
            qrCodeBase64: dadosPix.qr_code_base64,
            status: pagamento.status || 'pending'
        };
    } catch (err) {
        await executar(
            `UPDATE cobrancas_pix SET status = 'erro', erro = ?, atualizadoEm = CURRENT_TIMESTAMP WHERE referencia = ?`,
            [err.message, referencia]
        );
        await notificarEventoPix(
            config,
            'pix_cobranca_erro',
            'erro',
            `Falha ao gerar PIX Mercado Pago para ${cliente.nome}: ${err.message}`,
            { clienteId, cliente: cliente.nome, plano: planoNome, valor: moedaTexto(valorTotalNumero) }
        );
        throw err;
    }
}

async function processarPagamentoMercadoPago(provedorPagamentoId) {
    const config = await obterConfiguracoes();
    if (config.pixProvedor !== 'mercado_pago' || !config.mercadoPagoAccessToken) return { ignorado: true };
    const pagamento = await requisicaoMercadoPago(`/v1/payments/${encodeURIComponent(provedorPagamentoId)}`, config.mercadoPagoAccessToken);
    const referencia = String(pagamento.external_reference || '');
    const cobranca = await buscarUm(
        `SELECT * FROM cobrancas_pix WHERE referencia = ? AND provedor = 'mercado_pago' LIMIT 1`,
        [referencia]
    );
    if (!cobranca) return { ignorado: true, motivo: 'cobranca_nao_encontrada' };
    if (cobranca.status === 'aprovado') return { duplicado: true, cobranca };

    await executar(
        `UPDATE cobrancas_pix SET provedorPagamentoId = ?, status = ?, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?`,
        [String(pagamento.id), pagamento.status || 'pending', cobranca.id]
    );
    if (pagamento.status !== 'approved') return { pendente: true, status: pagamento.status, cobranca };

    const valorEsperado = moedaNumero(cobranca.valorTotal);
    const valorRecebido = Number(pagamento.transaction_amount || 0);
    if (Math.abs(valorEsperado - valorRecebido) > 0.009) {
        await executar(`UPDATE cobrancas_pix SET status = 'valor_divergente', erro = ?, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?`,
            [`Esperado ${valorEsperado}; recebido ${valorRecebido}`, cobranca.id]);
        const clienteDivergente = await buscarClientePorId(cobranca.clienteId);
        await notificarEventoPix(
            config,
            'pix_valor_divergente',
            'alerta',
            `PIX com valor divergente para ${clienteDivergente?.nome || `cliente ${cobranca.clienteId}`}: esperado R$ ${moedaTexto(valorEsperado)}, recebido R$ ${moedaTexto(valorRecebido)}.`,
            { clienteId: cobranca.clienteId, plano: cobranca.plano, valorEsperado: moedaTexto(valorEsperado), valorRecebido: moedaTexto(valorRecebido), mercadoPagoPagamentoId: String(pagamento.id) }
        );
        throw new Error('Valor recebido diverge da cobranca registrada.');
    }

    const bloqueio = await executar(
        `UPDATE cobrancas_pix SET status = 'processando', atualizadoEm = CURRENT_TIMESTAMP
         WHERE id = ? AND status NOT IN ('aprovado', 'processando')`,
        [cobranca.id]
    );
    if (!bloqueio.changes) return { duplicado: true, cobranca };

    try {
        const renovacao = await renovarCliente({
            clienteId: cobranca.clienteId,
            tipoPlanoId: cobranca.tipoPlanoId,
            plano: cobranca.plano,
            diasContrato: cobranca.diasContrato,
            valorPlano: cobranca.valorPlano,
            assinaturaApp: cobranca.assinaturaApp,
            formaPagamento: 'PIX Mercado Pago',
            dataPagamento: String(pagamento.date_approved || '').slice(0, 16),
            observacoes: `Confirmado automaticamente. Mercado Pago: ${pagamento.id}. Referencia: ${referencia}.`
        });
        await executar(
            `UPDATE cobrancas_pix SET status = 'aprovado', pagamentoId = ?, aprovadoEm = ?, erro = '', atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?`,
            [renovacao.pagamentoId, pagamento.date_approved || new Date().toISOString(), cobranca.id]
        );
        let filaPainel = { criadas: 0 };
        try {
            filaPainel = await require('./renovacaoPainelService').enfileirarRenovacoesDaCobranca(cobranca.id);
        } catch (erroFila) {
            await notificarEventoPix(config, 'pix_fila_painel_pendente', 'alerta',
                `PIX aprovado e renovacao interna concluida, mas a fila do painel sera reconciliada: ${erroFila.message}`,
                { clienteId: cobranca.clienteId, cobrancaId: cobranca.id, erro: erroFila.message });
        }
        await notificarEventoPix(
            config,
            'pix_pagamento_aprovado',
            'sucesso',
            `PIX aprovado e cliente renovado: ${renovacao.cliente?.nome || cobranca.clienteId}, ${renovacao.plano}, R$ ${renovacao.valorTotal}. Novo vencimento: ${renovacao.vencimentoNovo}.`,
            { clienteId: cobranca.clienteId, cliente: renovacao.cliente?.nome || '', plano: renovacao.plano, valor: renovacao.valorTotal, vencimentoNovo: renovacao.vencimentoNovo, mercadoPagoPagamentoId: String(pagamento.id), renovacoesPainelEnfileiradas: filaPainel.criadas }
        );
        return { aprovado: true, renovacao, filaPainel, cobranca: { ...cobranca, status: 'aprovado' } };
    } catch (err) {
        await executar(`UPDATE cobrancas_pix SET status = 'erro_renovacao', erro = ?, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?`, [err.message, cobranca.id]);
        await notificarEventoPix(
            config,
            'pix_renovacao_erro',
            'erro',
            `PIX aprovado, mas a renovacao automatica falhou para o cliente ${cobranca.clienteId}: ${err.message}`,
            { clienteId: cobranca.clienteId, plano: cobranca.plano, valor: cobranca.valorTotal, mercadoPagoPagamentoId: String(pagamento.id) }
        );
        throw err;
    }
}

async function verificarCobrancasPendentesMercadoPago() {
    const config = await obterConfiguracoes();
    if (config.pixProvedor !== 'mercado_pago' || !config.mercadoPagoAccessToken) {
        return { verificadas: 0, aprovadas: 0, erros: 0 };
    }

    const cobrancas = await buscarTodos(
        `SELECT provedorPagamentoId FROM cobrancas_pix
         WHERE provedor = 'mercado_pago'
           AND status IN ('pending', 'in_process', 'authorized')
           AND provedorPagamentoId IS NOT NULL
         ORDER BY datetime(criadoEm) ASC
         LIMIT 30`
    );
    let aprovadas = 0;
    let erros = 0;
    for (const cobranca of cobrancas) {
        try {
            const resultado = await processarPagamentoMercadoPago(cobranca.provedorPagamentoId);
            if (resultado.aprovado) aprovadas += 1;
        } catch (err) {
            erros += 1;
            console.error(`[mercado-pago] Falha ao verificar cobranca ${cobranca.provedorPagamentoId}: ${err.message}`);
        }
    }
    return { verificadas: cobrancas.length, aprovadas, erros };
}

async function listarConfirmacoesPixPendentes(limite = 30) {
    return buscarTodos(
        `SELECT cobranca.id AS cobrancaId, cobranca.pagamentoId, cobranca.plano,
                cobranca.valorTotal, cobranca.aprovadoEm,
                pagamento.vencimentoNovo, cliente.id AS clienteId,
                cliente.nome, cliente.telefone
         FROM cobrancas_pix cobranca
         INNER JOIN cliente_pagamentos pagamento ON pagamento.id = cobranca.pagamentoId
         INNER JOIN clientes cliente ON cliente.id = cobranca.clienteId
         WHERE cobranca.provedor = 'mercado_pago'
           AND cobranca.status = 'aprovado'
           AND COALESCE(pagamento.mensagemEnviada, 0) = 0
         ORDER BY datetime(cobranca.atualizadoEm) ASC
         LIMIT ?`,
        [Math.max(1, Math.min(100, Number(limite) || 30))]
    );
}

async function listarConfirmacoesPixControlePendentes(limite = 30) {
    return buscarTodos(
        `SELECT cobranca.id AS cobrancaId, cobranca.referencia,
                cobranca.provedor, cobranca.provedorPagamentoId, cobranca.plano,
                cobranca.valorTotal, cobranca.aprovadoEm,
                (SELECT group_concat(fila.protocolo || ' (' || fila.status || ')', ', ')
                 FROM renovacoes_painel_fila fila WHERE fila.cobrancaId = cobranca.id) AS protocolosPainel,
                pagamento.vencimentoNovo, cliente.id AS clienteId,
                cliente.nome, cliente.telefone
         FROM cobrancas_pix cobranca
         INNER JOIN cliente_pagamentos pagamento ON pagamento.id = cobranca.pagamentoId
         INNER JOIN clientes cliente ON cliente.id = cobranca.clienteId
         WHERE cobranca.provedor IN ('mercado_pago', 'paypal')
           AND cobranca.status = 'aprovado'
           AND COALESCE(cobranca.controleMensagemEnviada, 0) = 0
         ORDER BY datetime(cobranca.atualizadoEm) ASC
         LIMIT ?`,
        [Math.max(1, Math.min(100, Number(limite) || 30))]
    );
}

function marcarConfirmacaoPixControle(cobrancaId, enviada, erro = '') {
    return executar(
        `UPDATE cobrancas_pix SET
            controleMensagemEnviada = ?,
            controleMensagemErro = ?,
            atualizadoEm = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [enviada ? 1 : 0, String(erro || '').slice(0, 500), cobrancaId]
    );
}

module.exports = {
    criarCobrancaMercadoPago,
    processarPagamentoMercadoPago,
    verificarCobrancasPendentesMercadoPago,
    listarConfirmacoesPixPendentes,
    listarConfirmacoesPixControlePendentes,
    marcarConfirmacaoPixControle,
    importarRendimentosMercadoPago,
    obterSaldoRelatorioMercadoPago,
    consultarSaldoRelatorioMercadoPago,
    saldoDoRelatorio
};
