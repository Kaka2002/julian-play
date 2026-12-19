const fs = require('fs/promises');
const path = require('path');
const { execFile } = require('child_process');
const executar = require('util').promisify(execFile);

async function limparPerfil(sessao) {
    const perfil = path.resolve(sessao);
    if (process.platform === 'win32') {
        await executar('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
            '-File', path.join(__dirname, 'perfil-whatsapp.ps1'), '-Sessao', perfil,
            '-ProcessoPai', String(process.pid)], { windowsHide: true, timeout: 12000 });
    } else {
        // Sem prova de propriedade não remover locks de outro navegador.
        try {
            await fs.lstat(path.join(perfil, 'SingletonLock'));
            throw new Error('Perfil ocupado.');
        } catch (erro) { if (erro.code !== 'ENOENT') throw erro; }
    }
    for (const cache of ['Default/Cache', 'Default/Code Cache', 'Default/Service Worker/CacheStorage',
        'Default/Service Worker/ScriptCache']) {
        let alvo = perfil;
        for (const parte of ['.', ...cache.split('/')]) {
            alvo = path.join(alvo, parte);
            const info = await fs.lstat(alvo).catch(err => {
                if (err.code !== 'ENOENT') throw err;
            });
            if (!info) break;
            if (info.isSymbolicLink()) throw new Error('Cache redirecionado.');
            if (alvo === path.join(perfil, cache)) await fs.rm(alvo, { recursive: true, force: true });
        }
    }
}

async function comPrazo(operacao, ms) {
    let timer;
    try {
        return await Promise.race([operacao, new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Tempo limite do navegador')), ms);
        })]);
    } finally { clearTimeout(timer); }
}

function supervisionar(cliente, limite, falhar, intervalo = 5000, falhasLimite = 2) {
    let sondando = false;
    let falhas = 0;
    let encerrado = false;
    const prazo = setTimeout(() => parar(true), limite);
    const sonda = setInterval(async () => {
        const pagina = cliente.pupPage;
        if (sondando || !pagina) return;
        sondando = true;
        try {
            if (pagina.isClosed() || cliente.pupBrowser?.isConnected() === false) return parar(true);
            await comPrazo(pagina.evaluate(() => document.readyState), intervalo);
            falhas = 0;
        } catch {
            // Uma navegação normal pode substituir o contexto de execução.
            if (++falhas >= falhasLimite) parar(true);
        } finally { sondando = false; }
    }, intervalo);
    function parar(falhou = false) {
        if (encerrado) return;
        encerrado = true;
        clearTimeout(prazo);
        clearInterval(sonda);
        if (falhou) falhar();
    }
    return () => parar();
}

module.exports = { limparPerfil, comPrazo, supervisionar };
