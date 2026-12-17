const db = require('../database/sqlite');

function executar(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (erro) {
            if (erro) return reject(erro);
            resolve(this.changes > 0);
        });
    });
}

function listar(sql, params) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (erro, registros) => erro ? reject(erro) : resolve(registros));
    });
}

function salvar({ tema, publico, clienteId, imagem, texto, previstoEm, expiraEm }) {
    return executar(`INSERT OR IGNORE INTO agendamentos_festivos
        (tema, publico, clienteId, imagem, texto, previstoEm, expiraEm) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [tema, publico, clienteId, imagem, texto, previstoEm, expiraEm]);
}

function listarPorTema(tema) {
    return listar(`SELECT a.id, a.publico, a.previstoEm, a.status, a.campanhaId, c.nome
        FROM agendamentos_festivos a LEFT JOIN clientes c ON c.id = a.clienteId
        WHERE a.tema = ? ORDER BY a.status = 'agendado' DESC, a.previstoEm DESC, a.id DESC LIMIT 30`, [tema]);
}

function cancelar(id, tema) {
    return executar("UPDATE agendamentos_festivos SET status = 'cancelado' WHERE id = ? AND tema = ? AND status = 'agendado'", [id, tema]);
}

function registrarInterrupcao() {
    return executar("UPDATE agendamentos_festivos SET status = 'interrompido' WHERE status = 'executando'");
}

async function processar({ agora = new Date(), disponivel, enviar }) {
    const instante = agora.toISOString();
    // A sondagem a cada 15 s não precisa disputar a escrita quando não há nada a expirar.
    const vencidos = await listar("SELECT 1 FROM agendamentos_festivos WHERE status = 'agendado' AND expiraEm <= ? LIMIT 1", [instante]);
    if (vencidos.length) {
        await executar("UPDATE agendamentos_festivos SET status = 'expirado' WHERE status = 'agendado' AND expiraEm <= ?", [instante]);
    }
    if (!await disponivel()) return;
    const [registro] = await listar(`SELECT * FROM agendamentos_festivos
        WHERE status = 'agendado' AND previstoEm <= ? AND expiraEm > ?
        ORDER BY previstoEm, id LIMIT 1`, [instante, instante]);
    if (!registro) return;
    const reservado = await executar("UPDATE agendamentos_festivos SET status = 'executando' WHERE id = ? AND status = 'agendado'", [registro.id]);
    if (!reservado) return;
    try {
        const campanhaId = await enviar(registro);
        await executar("UPDATE agendamentos_festivos SET status = ?, campanhaId = ? WHERE id = ?",
            [campanhaId ? 'processado' : 'sem_envio', campanhaId || null, registro.id]);
    } catch {
        await executar("UPDATE agendamentos_festivos SET status = 'interrompido' WHERE id = ?", [registro.id]);
    }
}

module.exports = { salvar, listarPorTema, cancelar, registrarInterrupcao, processar };
