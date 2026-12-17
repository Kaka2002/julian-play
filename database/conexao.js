const sqlite3 = require('sqlite3');

const ESPERA_MS = 8000;

function configurar(banco) {
    banco.configure('busyTimeout', ESPERA_MS);
    return new Promise((resolve, reject) => {
        banco.get('PRAGMA journal_mode = WAL', (erro, linha) => {
            if (erro) return reject(erro);
            if (linha?.journal_mode !== 'wal') return reject(new Error('SQLite sem WAL.'));
            banco.exec('PRAGMA synchronous = NORMAL', err => err ? reject(err) : resolve());
        });
    });
}

// Apenas um escritor isolado por vez. Esperar em JS deixa threads livres
// para o COMMIT do titular e para as consultas do painel.
let fila = Promise.resolve();
async function abrirIsolada(arquivo) {
    let liberar;
    const anterior = fila;
    fila = new Promise(resolve => { liberar = resolve; });
    await anterior;
    let banco;
    try {
        banco = await new Promise((resolve, reject) => {
            const c = new sqlite3.Database(arquivo, sqlite3.OPEN_READWRITE, err => err ? reject(err) : resolve(c));
        });
        await configurar(banco);
        return { banco, fechar: () => new Promise((resolve, reject) => banco.close(err => {
            liberar();
            err ? reject(err) : resolve();
        })) };
    } catch (erro) {
        banco?.close();
        liberar();
        throw erro;
    }
}

async function transacao(arquivo, acao) {
    const { banco, fechar } = await abrirIsolada(arquivo);
    const executar = (sql, params = []) => new Promise((resolve, reject) => banco.run(sql, params, function (err) {
        err ? reject(err) : resolve({ id: this.lastID, alteracoes: this.changes });
    }));
    const buscarTodos = (sql, params = []) => new Promise((resolve, reject) =>
        banco.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows)));
    try {
        await executar('BEGIN IMMEDIATE');
        await acao({ executar, buscarTodos });
        await executar('COMMIT');
    } catch (erro) {
        await executar('ROLLBACK').catch(() => {});
        throw erro;
    } finally {
        await fechar();
    }
}

// A API de backup inclui páginas confirmadas ainda no WAL e restaura
// atomicamente pelo SQLite, sem sobrescrever o arquivo de uma conexão aberta.
function copiarBanco(banco, arquivo, exportar = true) {
    return new Promise((resolve, reject) => {
        const copia = banco.backup(arquivo, 'main', 'main', exportar, erro => {
            if (erro) return reject(erro);
            copia.step(-1, (err, completo) => copia.finish(falha => {
                if (err || falha) return reject(err || falha);
                if (!completo) return reject(new Error('Cópia SQLite incompleta.'));
                resolve();
            }));
        });
    });
}

module.exports = { configurar, abrirIsolada, transacao, copiarBanco, ESPERA_MS };
