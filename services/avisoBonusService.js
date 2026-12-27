const db = require('../database/sqlite');

const FORMA_BENEFICIO = 'Benefício / Bônus (sem cobrança)';

function temAvisoBonusProgramado(cliente = {}) {
    return String(cliente.statusAvisoBonus || '') === 'programado'
        && Number(cliente.bonusMeses || 0) > 0;
}

// Registra uma vez por cliente, vencimento e rotina, inclusive nos ciclos de 30 segundos.
async function registrarAvisoVencimentoIgnorado(cliente, origem, responsavel = 'sistema') {
    await db.ready;
    const motivo = `Aviso de bônus programado; vencimento ${cliente.dataVencimento || cliente.vencimento || ''}; rotina ${origem}.`;
    return new Promise((resolve, reject) => db.run(`INSERT INTO cliente_auditoria
        (clienteId, tipo, responsavel, origem, motivo)
        SELECT ?, 'aviso_vencimento_ignorado', ?, ?, ? WHERE NOT EXISTS (
            SELECT 1 FROM cliente_auditoria WHERE clienteId = ? AND tipo = 'aviso_vencimento_ignorado' AND motivo = ?
        )`, [cliente.id, responsavel, origem, motivo, cliente.id, motivo], err => err ? reject(err) : resolve()));
}

module.exports = { FORMA_BENEFICIO, temAvisoBonusProgramado, registrarAvisoVencimentoIgnorado };
