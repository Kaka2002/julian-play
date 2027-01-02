const db = require('../database/sqlite');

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

function idValido(valor, campo) {
    const id = Number.parseInt(valor, 10);
    if (!Number.isFinite(id) || id <= 0) throw new Error(`Selecione ${campo}.`);
    return id;
}

function normalizarTelefone(valor) { return String(valor || '').replace(/\D/g, ''); }
function normalizarMac(valor) { return String(valor || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase(); }

async function validarClientesDistintos(indicadorId, indicadoId) {
    if (indicadorId === indicadoId) throw new Error('O cliente não pode indicar a si mesmo.');
    const clientes = await buscarTodos('SELECT id, nome, telefone, enderecoMac, status, plano, valorPlano FROM clientes WHERE id IN (?, ?)', [indicadorId, indicadoId]);
    const indicador = clientes.find(item => Number(item.id) === indicadorId);
    const indicado = clientes.find(item => Number(item.id) === indicadoId);
    if (!indicador || !indicado) throw new Error('Um dos clientes selecionados não foi encontrado.');
    const telefoneIndicador = normalizarTelefone(indicador.telefone);
    const telefoneIndicado = normalizarTelefone(indicado.telefone);
    if (telefoneIndicador && telefoneIndicador === telefoneIndicado) {
        throw new Error('A indicação não pode usar o mesmo telefone do indicador. Revise antes de registrar.');
    }
    const macIndicador = normalizarMac(indicador.enderecoMac);
    const macIndicado = normalizarMac(indicado.enderecoMac);
    if (macIndicador && macIndicador === macIndicado) {
        throw new Error('A indicação não pode usar o mesmo MAC do indicador. Revise antes de registrar.');
    }
    return { indicador, indicado };
}

const REGRAS = {
    campanha_amizade_presente: { titulo: 'Amizade que vale presente', indicados: 1, pagamentos: 1, meses: 1 },
    campanha_indique_ganhe_tres_meses: { titulo: 'Indique e ganhe 3 meses', indicados: 2, pagamentos: 2, meses: 3 }
};

async function obterCampanhaAtiva() {
    await require('./modelosMensagem').listarModelos();
    return require('./campanhaValidadeService').campanhaAtiva();
}

async function registrarIndicacao(dados = {}) {
    const indicadorId = idValido(dados.indicadorClienteId, 'quem indicou');
    const indicadoId = idValido(dados.indicadoClienteId, 'o cliente indicado');
    const clientes = await validarClientesDistintos(indicadorId, indicadoId);
    const participacao = clientes.indicado.status === 'ativo' && Boolean(clientes.indicado.plano) && Number.parseFloat(String(clientes.indicado.valorPlano || '0').replace(',', '.')) > 0 && !/teste|b[oô]nus/i.test(clientes.indicado.plano || '') ? 'ativa' : 'aguardando_assinatura';
    const ativa = await obterCampanhaAtiva();
    const campanha = ativa;
    if (dados.campanhaChave && !REGRAS[dados.campanhaChave]) throw new Error('Campanha de indicação inválida.');
    if (!campanha || dados.edicaoId && Number(dados.edicaoId) !== Number(campanha.id) || dados.campanhaChave && dados.campanhaChave!==campanha.chave) throw new Error('Nenhuma campanha vigente para esta indicação. Defina a validade e ative a campanha em Modelos.');
    const base=await buscarUm(`SELECT COALESCE(MAX(id),0) AS ate,COUNT(*) AS quantidade FROM cliente_pagamentos WHERE clienteId=? AND COALESCE(excluidoEm,'')='' AND CAST(REPLACE(COALESCE(valorTotal,'0'),',','.') AS REAL)>0 AND lower(COALESCE(formaPagamento,'')) NOT LIKE '%bonus%' AND lower(COALESCE(formaPagamento,'')) NOT LIKE '%bônus%' AND lower(COALESCE(plano,'')) NOT LIKE '%teste%'`,[indicadoId]);
    // Um indicado não pode ser reaproveitado em outra campanha ou por outro indicador.
    const existente = await buscarUm("SELECT id FROM programa_indicacoes WHERE indicadoClienteId = ? AND status <> 'cancelada'", [indicadoId]);
    if (existente) throw new Error('Este indicado já participa de uma indicação ou já gerou benefício.');
    const anterior = await buscarUm('SELECT id,campanhaEdicaoId FROM programa_indicacoes WHERE indicadorClienteId = ? AND indicadoClienteId = ?', [indicadorId, indicadoId]);
    if(anterior && Number(anterior.campanhaEdicaoId)!==Number(campanha.id))throw new Error('Este indicado pertence ao histórico de outra edição e não pode ser reaproveitado.');
    let id;
    if (anterior) {
        const resultado = await executar(`UPDATE programa_indicacoes SET status = ?, campanhaChave = ?, beneficioMeses = ?,
            motivoCancelamento = '', campanhaEdicaoId=?,pagamentoAteId=?,assinaturaInicialRegistrada=?,atualizadoEm = CURRENT_TIMESTAMP WHERE id = ? AND status = 'cancelada'
            AND NOT EXISTS (SELECT 1 FROM programa_indicacoes WHERE indicadoClienteId = ? AND status <> 'cancelada')
            AND EXISTS (SELECT 1 FROM indicacao_campanhas e JOIN modelos_mensagem m ON m.campanhaEdicaoId=e.id
                WHERE e.id=? AND e.status='ativa' AND m.ativo=1 AND e.validadeEm>?)`,
        [participacao, campanha.chave, campanha.meses,campanha.id,base.ate,base.quantidade?1:0, anterior.id, indicadoId,campanha.id,new Date().toISOString()]);
        if (!resultado.changes) throw new Error('Este indicado já participa de uma indicação.');
        id = anterior.id;
    } else {
        const resultado = await executar(`INSERT INTO programa_indicacoes
            (indicadorClienteId, indicadoClienteId, campanhaChave, beneficioMeses, status,campanhaEdicaoId,pagamentoAteId,assinaturaInicialRegistrada)
            SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS
                (SELECT 1 FROM programa_indicacoes WHERE indicadoClienteId = ? AND status <> 'cancelada')
                AND EXISTS (SELECT 1 FROM indicacao_campanhas e JOIN modelos_mensagem m ON m.campanhaEdicaoId=e.id WHERE e.id=? AND e.status='ativa' AND m.ativo=1 AND e.validadeEm>?)`,
        [indicadorId, indicadoId, campanha.chave, campanha.meses, participacao,campanha.id,base.ate,base.quantidade?1:0, indicadoId,campanha.id,new Date().toISOString()]);
        if (!resultado.changes) throw new Error('Este indicado já participa de uma indicação.');
        id = resultado.id;
    }
    await processarCreditosIndicacoes();
    return { id, ...clientes, reativada: Boolean(anterior) };
}

// O primeiro ciclo pago representa a assinatura inicial; somente os seguintes são renovações.
const pagamentosValidosSql = `(SELECT MAX(0, COUNT(DISTINCT COALESCE(NULLIF(pagamento.vencimentoNovo, ''), 'pagamento:' || pagamento.id)) - CASE WHEN indicacao.assinaturaInicialRegistrada=1 THEN 0 ELSE 1 END)
    FROM cliente_pagamentos pagamento
    WHERE pagamento.clienteId = indicado.id
        AND pagamento.id>indicacao.pagamentoAteId
        AND NOT EXISTS (SELECT 1 FROM cliente_pagamentos anterior WHERE anterior.clienteId=pagamento.clienteId AND anterior.id<=indicacao.pagamentoAteId AND COALESCE(anterior.excluidoEm,'')='' AND COALESCE(pagamento.vencimentoNovo,'')<>'' AND anterior.vencimentoNovo=pagamento.vencimentoNovo)
        AND (pagamento.excluidoEm IS NULL OR pagamento.excluidoEm = '')
        AND lower(COALESCE(pagamento.formaPagamento, '')) NOT LIKE '%bônus%'
        AND lower(COALESCE(pagamento.formaPagamento, '')) NOT LIKE '%bonus%'
        AND lower(COALESCE(pagamento.plano, '')) NOT LIKE '%teste%'
        AND CAST(CASE WHEN instr(COALESCE(pagamento.valorTotal, '0'), ',') > 0 THEN REPLACE(REPLACE(pagamento.valorTotal, '.', ''), ',', '.') ELSE pagamento.valorTotal END AS REAL) > 0)`;

const consultaIndicacoes = `SELECT indicacao.*, indicador.nome AS indicadorNome, indicador.telefone AS indicadorTelefone,
    indicado.nome AS indicadoNome, indicado.telefone AS indicadoTelefone, indicado.dataVencimento AS indicadoDataVencimento,
    CASE WHEN indicacao.status IN ('aguardando_assinatura','aguardando_campanha') THEN 0 ELSE ${pagamentosValidosSql} END AS pagamentosValidos
    FROM programa_indicacoes indicacao
    JOIN clientes indicador ON indicador.id = indicacao.indicadorClienteId
    JOIN clientes indicado ON indicado.id = indicacao.indicadoClienteId
    ORDER BY indicacao.id`;

async function listarIndicacoes() {
    const campanha = await obterCampanhaAtiva();
    const itens = (await buscarTodos(consultaIndicacoes)).map(item => ({
        ...item, regra: REGRAS[item.campanhaChave], campanhaAtiva: Number(item.campanhaEdicaoId) === Number(campanha?.id)
    }));
    return { itens, campanha, resumos: [] };
}

function adicionarMeses(dataTexto, meses) {
    const data = new Date(String(dataTexto || '').length <= 10 ? `${dataTexto}T12:00:00` : dataTexto);
    if (Number.isNaN(data.getTime())) return '';
    data.setMonth(data.getMonth() + Math.max(0, Number(meses || 0)));
    return data.toISOString().slice(0, 10);
}

async function listarResumoIndicacoesPainel() {
    const { itens } = await listarIndicacoes();
    const grupos = new Map();
    for (const item of itens.filter(item => item.status === 'ativa' && item.regra && item.campanhaAtiva)) {
        const chave = `${item.indicadorClienteId}:${item.campanhaEdicaoId}`;
        const grupo = grupos.get(chave) || { indicadorId: item.indicadorClienteId, indicadorNome: item.indicadorNome, campanha: item.regra, itens: [] };
        grupo.itens.push(item);
        grupos.set(chave, grupo);
    }
    return [...grupos.values()].map(grupo => {
        const { campanha, itens: indicados } = grupo;
        const prontos = indicados.filter(item => Number(item.pagamentosValidos) >= campanha.pagamentos);
        const faltamIndicados = Math.max(0, campanha.indicados - prontos.length);
        const pendencias = indicados.map(item => {
            const faltamPagamentos = Math.max(0, campanha.pagamentos - Number(item.pagamentosValidos || 0));
            return {
                nome: item.indicadoNome,
                pagos: Number(item.pagamentosValidos || 0),
                faltamPagamentos,
                previsao: faltamPagamentos ? adicionarMeses(item.indicadoDataVencimento, faltamPagamentos - 1) : ''
            };
        });
        const previsoes = pendencias.filter(item => item.faltamPagamentos > 0 && item.previsao).map(item => item.previsao).sort();
        return {
            ...grupo,
            registrados: indicados.length,
            prontos: prontos.length,
            faltamIndicados,
            pendencias,
            previsaoLiberacao: faltamIndicados ? '' : (previsoes.at(-1) || ''),
            prontoParaCredito: faltamIndicados === 0 && pendencias.every(item => item.faltamPagamentos === 0)
        };
    }).sort((a, b) => a.prontoParaCredito === b.prontoParaCredito ? String(a.indicadorNome).localeCompare(String(b.indicadorNome), 'pt-BR') : a.prontoParaCredito ? -1 : 1);
}

let processamento = null;
function processarCreditosIndicacoes() {
    if (processamento) return processamento;
    processamento = creditarElegiveis().finally(() => { processamento = null; });
    return processamento;
}

async function creditarElegiveis() {
    await db.ready;
    await require('./modelosMensagem').listarModelos();
    // Sem trabalho, a verificacao periodica permanece somente leitura.
    // A transacao abaixo relê todas as regras antes de efetivar um credito.
    const transicao = await buscarUm(`SELECT 1 FROM programa_indicacoes i JOIN clientes c ON c.id=i.indicadoClienteId
        WHERE (i.status='ativa' AND (c.status IN ('teste','pendente') OR lower(COALESCE(c.plano,'')) LIKE '%teste%'))
        OR (i.status='aguardando_assinatura' AND c.status='ativo' AND COALESCE(c.plano,'')<>''
            AND lower(c.plano) NOT LIKE '%teste%' AND lower(c.plano) NOT LIKE '%bonus%' AND lower(c.plano) NOT LIKE '%bônus%'
            AND CAST(REPLACE(COALESCE(c.valorPlano,'0'),',','.') AS REAL)>0) LIMIT 1`);
    if (!transicao) {
        const campanha = await obterCampanhaAtiva();
        const regraAtual = campanha && REGRAS[campanha.chave];
        if (!regraAtual) return [];
        const itens = await buscarTodos(consultaIndicacoes);
        const grupos = new Map();
        for (const item of itens) {
            if (item.status !== 'ativa' || Number(item.campanhaEdicaoId)!==Number(campanha.id) || item.pagamentosValidos < regraAtual.pagamentos) continue;
            if (itens.some(outro => outro.indicadoClienteId === item.indicadoClienteId && outro.status === 'beneficio_liberado')) continue;
            const grupo = grupos.get(item.indicadorClienteId) || new Set();
            grupo.add(item.indicadoClienteId);
            grupos.set(item.indicadorClienteId, grupo);
        }
        if (![...grupos.values()].some(grupo => grupo.size >= regraAtual.indicados)) return [];
    }
    // Conexão exclusiva: nenhuma operação de outra rota entra nesta transação.
    const { banco: conexao, fechar } = await db.abrirIsolada();
    const run = (sql, params = []) => new Promise((resolve, reject) => conexao.run(sql, params, function(err) {
        err ? reject(err) : resolve({ id: this.lastID, changes: this.changes });
    }));
    const all = (sql, params = []) => new Promise((resolve, reject) => conexao.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows)));
    let transacao = false;
    try {
        await run('BEGIN IMMEDIATE');
        transacao = true;
        await run("UPDATE programa_indicacoes SET status = 'aguardando_assinatura' WHERE status = 'ativa' AND indicadoClienteId IN (SELECT id FROM clientes WHERE status IN ('teste', 'pendente') OR lower(COALESCE(plano, '')) LIKE '%teste%')");
        await run("UPDATE programa_indicacoes SET status = 'ativa' WHERE status = 'aguardando_assinatura' AND indicadoClienteId IN (SELECT id FROM clientes WHERE status = 'ativo' AND lower(COALESCE(plano, '')) NOT LIKE '%teste%' AND lower(COALESCE(plano, '')) NOT LIKE '%bonus%' AND lower(COALESCE(plano, '')) NOT LIKE '%bônus%' AND COALESCE(plano, '') <> '' AND CAST(REPLACE(COALESCE(valorPlano, '0'), ',', '.') AS REAL) > 0)");
        await require('./campanhaValidadeService').encerrar({run,all});
        const ativas = await all("SELECT m.chave,e.id,e.validadeEm FROM modelos_mensagem m JOIN indicacao_campanhas e ON e.id=m.campanhaEdicaoId WHERE m.plano='campanha' AND m.ativo=1 AND e.status='ativa' AND e.validadeEm>?",[new Date().toISOString()]);
        const chave = ativas.length === 1 ? ativas[0].chave : '';
        const regra = REGRAS[chave];
        const creditos = [];
        if (regra) {
            const itens = await all(consultaIndicacoes);
            const grupos = new Map();
            for (const item of itens) {
                if (item.status !== 'ativa' || Number(item.campanhaEdicaoId)!==Number(ativas[0]?.id) || item.pagamentosValidos < regra.pagamentos) continue;
                // Protege também vínculos legados duplicados para o mesmo indicado.
                if (itens.some(outro => outro.indicadoClienteId === item.indicadoClienteId && outro.status === 'beneficio_liberado')) continue;
                const grupo = grupos.get(item.indicadorClienteId) || [];
                if (!grupo.some(outro => outro.indicadoClienteId === item.indicadoClienteId)) grupo.push(item);
                grupos.set(item.indicadorClienteId, grupo);
            }
            const usados = new Set();
            for (const [clienteId, grupo] of grupos) {
                const disponiveis = grupo.filter(item => !usados.has(item.indicadoClienteId));
                while (disponiveis.length >= regra.indicados) {
                    if(new Date().toISOString()>=ativas[0].validadeEm)break;
                    const lote = disponiveis.splice(0, regra.indicados);
                    const credito = await run('INSERT INTO indicacao_creditos (indicadorClienteId, campanhaChave, meses,campanhaEdicaoId) VALUES (?, ?, ?, ?)', [clienteId, chave, regra.meses,ativas[0].id]);
                    for (const item of lote) {
                        await run(`UPDATE programa_indicacoes SET status = 'beneficio_liberado', creditoId = ?, beneficioMeses = ?,
                            beneficioLiberadoEm = CURRENT_TIMESTAMP, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?`, [credito.id, regra.meses, item.id]);
                        usados.add(item.indicadoClienteId);
                    }
                    await run('UPDATE clientes SET bonusMeses = COALESCE(bonusMeses, 0) + ?, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ?', [regra.meses, clienteId]);
                    await run('INSERT INTO cliente_notas (clienteId, texto) VALUES (?, ?)', [clienteId,
                        `Campanha ${regra.titulo}: ${regra.meses} mês(es) de bônus creditado(s) automaticamente após ${regra.indicados} indicação(ões) com ${regra.pagamentos} mensalidade(s) paga(s). Crédito ${credito.id}. Aplicação e aviso permanecem manuais.`]);
                    creditos.push({ clienteId, meses: regra.meses, creditoId: credito.id });
                }
            }
        }
        await run('COMMIT');
        transacao = false;
        return creditos;
    } catch (erro) {
        if (transacao) await run('ROLLBACK');
        throw erro;
    } finally {
        await fechar();
    }
}

async function cancelarIndicacao(indicacaoId, motivo = '') {
    const id = idValido(indicacaoId, 'a indicação');
    const resultado = await executar(`UPDATE programa_indicacoes SET status = 'cancelada', motivoCancelamento = ?, atualizadoEm = CURRENT_TIMESTAMP WHERE id = ? AND status IN ('ativa', 'aguardando_assinatura')`, [String(motivo || '').trim().slice(0, 300), id]);
    if (!resultado.changes) throw new Error('A indicação não está ativa ou já gerou um crédito.');
}

let agendador = null;
function iniciarCreditosIndicacoes() {
    if (agendador) return;
    const verificar = () => processarCreditosIndicacoes().catch(erro => console.error('Falha no crédito de indicações:', erro.message));
    verificar();
    agendador = setInterval(verificar, 60000);
    agendador.unref();
}

module.exports = { registrarIndicacao, listarIndicacoes, listarResumoIndicacoesPainel, cancelarIndicacao, obterCampanhaAtiva, processarCreditosIndicacoes, iniciarCreditosIndicacoes };
