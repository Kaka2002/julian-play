'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { criarHashSenha } = require('../services/passwordService');
const sqlite = require('sqlite3');
const root = '/var/lib/julian-play';
const secret = () => crypto.randomBytes(32).toString('hex');

function copiar(origem, destino) {
    const tipo = fs.lstatSync(origem);
    if (tipo.isSymbolicLink()) throw Error('Link recusado');
    if (tipo.isDirectory()) {
        fs.mkdirSync(destino, { mode: 0o700 });
        for (const nome of fs.readdirSync(origem)) {
            if (/^(?:\.?wwebjs|\.baileys_auth|\.lume-whatsapp|singleton)|\.(?:pid|lock|exe|cmd|ps1|c?js)$/i.test(nome)) continue;
            copiar(path.join(origem, nome), path.join(destino, nome));
        }
    } else if (tipo.isFile()) {
        fs.copyFileSync(origem, destino, fs.constants.COPYFILE_EXCL);
        fs.chmodSync(destino, 0o600);
    } else throw Error('Arquivo especial recusado');
}

async function validar(arquivo, mestre) {
    const db = await new Promise((ok, erro) => {
        const banco = new sqlite.Database(arquivo, sqlite.OPEN_READWRITE, e => e ? erro(e) : ok(banco));
    });
    const sql = (q, p = []) => new Promise((ok, erro) => db.all(q, p, (e, rows) => e ? erro(e) : ok(rows)));
    try {
        const [wal] = await sql('PRAGMA wal_checkpoint(TRUNCATE)');
        if (wal.busy || wal.log !== wal.checkpointed) throw Error('WAL incompleto');
        const rows = await sql('PRAGMA integrity_check');
        if (rows.length !== 1 || rows[0].integrity_check !== 'ok') throw Error('Banco inválido');
        if (mestre) {
            for (const item of await sql('SELECT id,pastaDados,processoPm2 FROM instalacoes')) {
                const nome = path.win32.basename(item.pastaDados);
                if (!/^[\w-]+$/.test(nome)) throw Error('Pasta inválida');
                const pasta = item.processoPm2 === 'julian-play-admin' ? root + '/admin' : root + '/clientes/' + nome;
                await sql('UPDATE instalacoes SET pastaDados=? WHERE id=?', [pasta, item.id]);
            }
        } else {
            await sql('DELETE FROM sessoes_painel');
        }
    } finally {
        await new Promise((ok, erro) => db.close(e => e ? erro(e) : ok()));
    }
}

async function preparar(modo, pacote, dominio, mestre, base = root) {
    if (!['novo', 'importar'].includes(modo) || fs.readdirSync(base).length) throw Error('Destino deve estar vazio');
    let admin, master;
    if (modo === 'novo') {
        const [senha, painel] = fs.readFileSync(0, 'utf8').split('\n');
        if (senha?.length < 12 || !painel || painel.length < 12 || senha === painel) throw Error('Use senhas distintas com 12+ caracteres');
        const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
        const licenseAdminToken = secret();
        const licensePublicKey = publicKey.export({ type: 'spki', format: 'pem' });
        admin = { licenseAdminToken, licensePublicKey, panelUser: 'admin', panelPasswordHash: criarHashSenha(painel) };
        master = { licenseAdminToken, licensePublicKey, user: 'admin', passwordHash: criarHashSenha(senha),
            licenseSigningSecret: secret(), licenseSigningPrivateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
    } else {
        const ler = nome => {
            const arquivo = path.join(pacote, '.julian-' + nome + '-install.json');
            if (!fs.lstatSync(arquivo).isFile()) throw Error('Configuração inválida');
            return JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''));
        };
        admin = ler('play');
        master = ler('master');
        if (admin.appName !== 'julian-play-admin' || admin.installMode === 'local' ||
            !master.passwordHash || !master.licenseSigningPrivateKey || !admin.licenseAdminToken) throw Error('Pacote incompleto ou perfil incompatível');
        for (const dir of ['admin', 'master', 'clientes']) {
            const pasta = path.join(pacote, dir);
            if (dir === 'clientes' && !fs.existsSync(pasta)) continue;
            if (!fs.lstatSync(pasta).isDirectory()) throw Error('Diretório inválido');
            const pastas = dir === 'clientes' ? fs.readdirSync(pasta).map(nome => {
                if (!/^[\w-]+$/.test(nome)) throw Error('Cliente inválido');
                return path.join(dir, nome);
            }) : [dir];
            for (const sub of pastas) {
                const de = path.join(pacote, sub);
                if (!fs.lstatSync(de).isDirectory()) throw Error('Link recusado');
                const para = path.join(base, sub);
                fs.mkdirSync(para, { recursive: true });
                const banco = dir === 'master' ? 'master.db' : 'clientes.db';
                for (const nome of [banco, banco + '-wal', '.julian-play-cofre.json', 'assets', 'database',
                    'comprovantes-pagamentos', 'mensagens-informativas', 'license-private-key.pem']) {
                    const origem = path.join(de, nome);
                    if (nome === banco || fs.existsSync(origem)) copiar(origem, path.join(para, nome));
                }
                await validar(path.join(para, banco), dir === 'master');
            }
        }
    }
    for (const dir of ['admin', 'master', 'clientes']) fs.mkdirSync(path.join(base, dir), { recursive: true });
    Object.assign(admin, { appName: 'julian-play-admin', dataDir: root + '/admin', port: 10001, domain: dominio, installMode: 'server' });
    Object.assign(master, { sessionSecret: secret(), dataDir: root + '/master', port: 9000, domain: mestre,
        clientsDir: root + '/clientes', archiveDir: root + '/clientes/_arquivados',
        licenseSigningPrivateKeyPath: root + '/master/license-private-key.pem' });
    for (const [nome, dados] of [['play', admin], ['master', master]]) {
        fs.writeFileSync('.julian-' + nome + '-install.json', JSON.stringify(dados), { flag: 'wx', mode: 0o600 });
    }
}

if (require.main === module) {
    if (process.argv[6] !== '--confirmar-linux' || process.platform !== 'linux' || process.cwd() !== '/opt/julian-play' || process.getuid() === 0 ||
        fs.existsSync('/proc/sys/fs/binfmt_misc/WSLInterop')) throw Error('Somente servidor Linux isolado');
    process.umask(0o077);
    preparar(...process.argv.slice(2, 6)).catch(() => { console.error('Preparação interrompida. Confira a área privada.'); process.exitCode = 1; });
}
module.exports = { copiar, validar };
