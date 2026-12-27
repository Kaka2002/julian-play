const { agoraSaoPauloInput, partesDataHora } = require('../utils/dataHora');

function nomePlanoBonus(meses) {
    if (meses === 1) return 'Bônus Mensal (30 dias)';
    if (meses === 3) return 'Bônus Trimestral (90 dias)';
    throw new Error('Selecione o bônus mensal ou trimestral.');
}

// Datas do contrato são horários civis de São Paulo, sem fuso no formulário.
function periodoBonus(cliente, dias, agora = agoraSaoPauloInput(), inicioInformado = '') {
    if (![30, 90].includes(dias)) throw new Error('Selecione 30 ou 90 dias de bônus.');
    const partes = partesDataHora(cliente.dataVencimento || cliente.vencimento, '23:59');
    const atual = partes ? `${partes.ano}-${partes.mes}-${partes.dia}T${partes.hora}:${partes.minuto}` : '';
    const inicioEscolhido = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicioInformado) ? inicioInformado : '';
    const inicio = atual && atual > agora ? atual : (inicioEscolhido || agora.slice(0, 10) + 'T23:59');
    const data = new Date(inicio + ':00Z');
    if (Number.isNaN(data.getTime())) throw new Error('Vencimento inválido para aplicar bônus.');
    data.setUTCDate(data.getUTCDate() + dias);
    const novo = data.toISOString().slice(0, 16);
    return { inicio, dataVencimento: novo, vencimento: novo.slice(0, 10) };
}

async function justificativaBonus(get, all, operacaoId, meses) {
    const { ORIGENS } = require('./bonusService');
    const origens = await all(`SELECT DISTINCT c.campanhaChave FROM bonus_baixas b
        JOIN bonus_creditos c ON c.id = b.creditoId WHERE b.operacaoId = ? ORDER BY c.id`, [operacaoId]);
    const nomes = origens.map(o => ORIGENS[o.campanhaChave] || o.campanhaChave).filter(Boolean);
    return `Sem custo — Aplicação de ${meses} ${meses === 1 ? 'mês' : 'meses'} de bônus${nomes.length ? ' (' + nomes.join(', ') + ')' : ''}.`;
}

async function enviarConfirmacaoBonus(cliente, pagamento, { conectado, enviar, marcar, montar }) {
    if (!conectado) {
        await marcar(pagamento.id, false, 'WhatsApp desconectado');
        return 'Bônus aplicado. WhatsApp desconectado; confirmação pendente.';
    }
    try {
        const envio = await enviar(montar(cliente, pagamento, true));
        if (envio?.semConfirmacao || !envio?.mensagemId) {
            await marcar(pagamento.id, false, 'Envio incerto. Confira o WhatsApp antes de reenviar.');
            return 'Bônus aplicado. Confira a confirmação no WhatsApp antes de reenviar.';
        }
        await marcar(pagamento.id, true);
        return 'Bônus aplicado e confirmação enviada ao cliente.';
    } catch (erro) {
        await marcar(pagamento.id, false, erro.message);
        return 'Bônus aplicado. Não foi possível confirmar o envio; confira o WhatsApp antes de reenviar.';
    }
}

module.exports = { nomePlanoBonus, periodoBonus, justificativaBonus, enviarConfirmacaoBonus };
