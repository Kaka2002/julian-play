const fs = require('fs');
const path = require('path');
const chromium = require('@sparticuz/chromium');
const detectarChromiumLinux = require('./chromiumLinux');
const { Client, LocalAuth } = require('whatsapp-web.js');
const { instalarCompatibilidadeMidia } = require('../services/compatibilidadeMidiaService');
const { limparPerfil, comPrazo, supervisionar } = require('./saudeNavegador');
const {
    pausarParaAtendente,
    responderMensagem,
    responderEncerramentoRapido,
    responderIndisponibilidade,
    registrarTesteLiberadoPorMensagem,
    simularRespostaHumanizada,
    normalizar,
    obterTelefoneClienteMensagem
} = require('../services/conversaService');
const { foiMensagemDoRobo, foiTextoEnviadoPeloRobo, obterResumoEnviosDoRobo, registrarMensagemDoRobo, registrarEnvioDoRobo } = require('../services/mensagensPropriasService');
const { responderConsulta: responderAssistenteWhatsapp, obterTelefoneAssistenteAutorizado } = require('../services/assistenteWhatsappService');
const { licencaPermiteUso } = require('../services/licencaService');
const { roboPodeResponderMensagens } = require('../services/controleOperacaoRoboService');
const { telefoneValido } = require('../services/assinaturasResponsavelService');
const { registrarComprovanteWhatsapp } = require('../services/pagamentoManualService');
const { registrarCicloWhatsApp } = require('../services/diagnosticoSessaoWhatsappService');

const DATA_DIR = process.env.DATA_DIR || (process.env.RENDER ? '/var/data' : path.join(__dirname, '..'));
function lerRecuperacaoWhatsApp() {
    try {
        const arquivo = path.join(DATA_DIR, '.wwebjs_auth-recuperacao.json');
        const dados = JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''));
        if (typeof dados?.perfil !== 'string' || !/^\.wwebjs_auth-[a-z0-9-]+$/i.test(dados.perfil)) return {};
        if (dados.usarVersaoAtual === true) return { perfil: dados.perfil, versaoWeb: '' };
        if (typeof dados.versaoWeb !== 'string' || !/^\d+(?:\.\d+)+$/.test(dados.versaoWeb)) return {};
        return dados;
    } catch (erro) {
        if (erro.code !== 'ENOENT') console.warn('Configuração local de recuperação do WhatsApp inválida.');
        return {};
    }
}

const recuperacao = lerRecuperacaoWhatsApp();
const AUTH_DATA_PATH = process.env.WWEBJS_AUTH_PATH
    || path.join(DATA_DIR, recuperacao.perfil || '.wwebjs_auth');
const CACHE_DATA_PATH = process.env.WWEBJS_CACHE_PATH || path.join(DATA_DIR, '.wwebjs_cache');
const PROJECT_CACHE_DATA_PATH = process.env.WWEBJS_PROJECT_CACHE_PATH || path.join(__dirname, '..', '.wwebjs_cache');
// Cache fixo somente por escolha explícita; HTML antigo não deve substituir
// silenciosamente a versão entregue pelo WhatsApp em todas as inicializações.
const WEB_VERSION_PIN = String(process.env.WWEBJS_WEB_VERSION || recuperacao.versaoWeb || '').trim();
const WEB_VERSION_CACHE_PATHS = [...new Set([CACHE_DATA_PATH, PROJECT_CACHE_DATA_PATH])];

function localizarCacheWebFixado() {
    if (!WEB_VERSION_PIN) return '';
    for (const cachePath of WEB_VERSION_CACHE_PATHS) {
        const arquivo = path.join(cachePath, `${WEB_VERSION_PIN}.html`);
        if (fs.existsSync(arquivo)) return cachePath;
    }

    return '';
}

const WEB_VERSION_CACHE_PATH = localizarCacheWebFixado();
const WEB_VERSION_CACHE_ATIVO = Boolean(WEB_VERSION_CACHE_PATH);
const TAKEOVER_ATIVO = process.env.WWEBJS_TAKEOVER === 'true';
const AUTH_TIMEOUT_MS = Math.min(60000, Math.max(10000, Number(process.env.WWEBJS_AUTH_TIMEOUT_MS) || 60000));
const PROTOCOL_TIMEOUT_MS = Math.min(60000, Math.max(10000, Number(process.env.PUPPETEER_PROTOCOL_TIMEOUT_MS) || 60000));
const RECONEXAO_AUTOMATICA_MAX_TENTATIVAS = Math.max(1, Number(process.env.WWEBJS_RECONEXAO_MAX_TENTATIVAS || 3));
const SESSION_DATA_PATH = path.join(AUTH_DATA_PATH, 'session-julianplay');
const ARQUIVO_AVISOS_FORA_HORARIO = path.join(DATA_DIR, 'database', 'avisos-fora-horario.json');

let client = null;
let falhasInjecao = 0;
let preservarPerfil = false;
const clientesProntos = new WeakSet();
let qrAtual = '';
let inicializando = false;
let inicializacaoIniciadaEm = 0;
let conectado = false;
let tentativaReconexao = null;
let tentativasReconexao = 0;
let statusWhatsApp = 'iniciando';
let ultimoQrEm = null;
let limpandoCliente = false;
let eventosInternosIgnorados = 0;
let eventosInternosIgnoradosTotal = 0;
let ultimoResumoEventosInternos = 0;
let conversasNaoIndividuaisIgnoradas = 0;
let conversasNaoIndividuaisIgnoradasTotal = 0;
let ultimoResumoConversasNaoIndividuais = 0;
let mensagensRecebidasTotal = 0;
let ultimaMensagemRecebidaEm = null;
let ultimaMensagemRecebidaDe = '';
let ultimoEventoIgnoradoEm = null;
let ultimaVerificacaoSaude = null;
let ultimaRecuperacaoWhatsApp = null;
let recuperacaoEmAndamento = false;
const mensagensRecebidasContabilizadas = new Set();
const filasMensagens = new Map();
const mensagensProcessadas = new Set();
const mensagensAssistenteProcessadas = new Set();
const avisosForaHorario = new Set();


function obterHoraSaoPaulo(data = new Date()) {
    const partes = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        hour12: false
    }).formatToParts(data);

    return Number(partes.find(parte => parte.type === 'hour')?.value || '0');
}

function estaNoHorarioIndisponivel(data = new Date()) {
    const hora = obterHoraSaoPaulo(data);
    return hora >= 20 || hora < 8;
}

function obterJanelaForaHorario(data = new Date()) {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hour12: false
    }).formatToParts(data);
    const valores = Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
    const hora = Number(valores.hour || 0);
    const dia = Date.UTC(Number(valores.year), Number(valores.month) - 1, Number(valores.day));
    const inicioDaJanela = hora < 8 ? dia - 24 * 60 * 60 * 1000 : dia;

    return new Date(inicioDaJanela).toISOString().slice(0, 10);
}

function carregarAvisosForaHorario() {
    try {
        if (!fs.existsSync(ARQUIVO_AVISOS_FORA_HORARIO)) return;
        const dados = JSON.parse(fs.readFileSync(ARQUIVO_AVISOS_FORA_HORARIO, 'utf8'));
        const janelaAtual = obterJanelaForaHorario();

        for (const chave of Array.isArray(dados) ? dados : []) {
            if (String(chave).startsWith(`${janelaAtual}:`)) avisosForaHorario.add(String(chave));
        }
    } catch (err) {
        console.log('Nao foi possivel carregar os avisos fora do horario:', err.message);
    }
}

function registrarPrimeiroAvisoForaHorario(telefone) {
    const janelaAtual = obterJanelaForaHorario();
    const chave = `${janelaAtual}:${telefone}`;
    if (avisosForaHorario.has(chave)) return false;

    for (const chaveSalva of avisosForaHorario) {
        if (!chaveSalva.startsWith(`${janelaAtual}:`)) avisosForaHorario.delete(chaveSalva);
    }
    avisosForaHorario.add(chave);

    try {
        fs.mkdirSync(path.dirname(ARQUIVO_AVISOS_FORA_HORARIO), { recursive: true });
        fs.writeFileSync(ARQUIVO_AVISOS_FORA_HORARIO, JSON.stringify([...avisosForaHorario], null, 2));
    } catch (err) {
        console.log('Nao foi possivel salvar o aviso fora do horario:', err.message);
    }

    return true;
}

carregarAvisosForaHorario();

class LocalAuthControlado extends LocalAuth {
    async logout() {
        // A recuperacao por evento do WhatsApp Web preserva o perfil local.
        console.log('Logout recebido; perfil local preservado.');
    }
}

async function removerSessaoLocal() {
    await fs.promises.rm(SESSION_DATA_PATH, {
        recursive: true,
        force: true,
        maxRetries: 8,
        retryDelay: 750
    });
}

async function removerCacheLocal() {
    await fs.promises.rm(CACHE_DATA_PATH, {
        recursive: true,
        force: true,
        maxRetries: 8,
        retryDelay: 750
    });
}

async function limparClienteDesconectado(clienteAtual, estado = 'desconectado') {
    if (limpandoCliente || client !== clienteAtual) return;
    limpandoCliente = true;
    preservarPerfil = true;
    clearTimeout(tentativaReconexao);
    tentativaReconexao = null;
    client = null;
    conectado = false;
    inicializando = false;
    qrAtual = '';
    statusWhatsApp = estado;
    clienteAtual?.pararSupervisao?.(false);
    try {
        if (clienteAtual) await comPrazo(clienteAtual.destroy(), 5000);
    } catch {
        console.warn('Chrome não respondeu ao encerramento normal.');
    }
    try {
        await limparPerfil(SESSION_DATA_PATH);
    } catch {
        statusWhatsApp = 'chrome_em_uso';
        console.warn('Limpeza interrompida. Verifique o Chrome do perfil antes de reconectar.');
    } finally {
        clienteAtual?.pararSupervisao?.();
        limpandoCliente = false;
        if (statusWhatsApp !== 'chrome_em_uso') agendarReconexao();
    }
}

async function obterExecutablePath() {
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        if (fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
            return process.env.PUPPETEER_EXECUTABLE_PATH;
        }

        console.log('PUPPETEER_EXECUTABLE_PATH nao encontrado, usando deteccao automatica:', process.env.PUPPETEER_EXECUTABLE_PATH);
    }

    if (process.platform === 'win32') {
        const caminhosChrome = [
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
        ];

        const caminho = caminhosChrome.find(fs.existsSync);
        if (caminho) return caminho;

        throw new Error('Google Chrome nao encontrado. Instale o Chrome ou defina PUPPETEER_EXECUTABLE_PATH.');
    }

    if (process.platform === 'linux') {
        const sistema = detectarChromiumLinux();
        if (sistema) return sistema;
    }
    return chromium.executablePath();
}

function obterPuppeteerArgs() {
    const argsBase = process.platform === 'win32' || (process.platform === 'linux' && detectarChromiumLinux()) ? [] : chromium.args;

    return [
        ...argsBase,
        ...(process.platform === 'linux' ? ['--renderer-process-limit=2'] : []),
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-default-apps',
        '--disable-sync',
        '--disable-background-networking',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-features=Translate,AudioServiceOutOfProcess',
        '--mute-audio',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-zygote'
    ];
}

function getMessageId(message) {
    return message?.id?._serialized || `${message.from}:${message.timestamp}:${message.body}`;
}

function jaProcessouMensagem(message) {
    const id = getMessageId(message);

    if (mensagensProcessadas.has(id)) return true;

    mensagensProcessadas.add(id);

    if (mensagensProcessadas.size > 500) {
        const [primeiro] = mensagensProcessadas;
        mensagensProcessadas.delete(primeiro);
    }

    return false;
}

function agendarReconexao() {
    if (tentativaReconexao) return;

    if (['aguardando_qr', 'falha_autenticacao', 'pareamento_necessario'].includes(statusWhatsApp)) {
        console.log(`Reconexao automatica pausada: status ${statusWhatsApp} exige uma acao no celular.`);
        return;
    }

    if (tentativasReconexao >= RECONEXAO_AUTOMATICA_MAX_TENTATIVAS) {
        console.log(`Reconexao automatica interrompida apos ${tentativasReconexao} tentativa(s), preservando a sessao atual.`);
        return;
    }

    tentativaReconexao = setTimeout(() => {
        tentativaReconexao = null;

        if (statusWhatsApp === 'aguardando_qr') {
            console.log('Reconexao pausada: aguardando leitura do QR Code atual');
            return;
        }

        tentativasReconexao += 1;
        console.log(`Tentativa segura de reconexao do WhatsApp (${tentativasReconexao}/${RECONEXAO_AUTOMATICA_MAX_TENTATIVAS}).`);
        iniciarWhatsApp();
    }, 5000);
}

function ehComandoControle(texto) {
    return ['0', 'voltar', 'menu', 'sair', 'encerrar'].includes(texto);
}

function obterTelefoneMensagem(message) {
    return message?.fromMe && message?.to ? message.to : message.from;
}

function ehConversaCliente(message) {
    const telefone = obterTelefoneMensagem(message);
    return Boolean(telefone && /@(c\.us|lid)$/.test(String(telefone)));
}

function obterTextoMensagem(message) {
    return message?.body ||
        message?._data?.body ||
        message?._data?.caption ||
        message?._data?.text ||
        '';
}

function obterTipoMensagem(message) {
    return message?.type ||
        message?._data?.type ||
        message?._data?.subtype ||
        'desconhecido';
}

async function obterTelefoneParaComprovante(message) {
    return telefoneValido(await obterTelefoneClienteMensagem(message));
}

function legendaIndicaComprovantePix(message) {
    const legenda = normalizar(obterTextoMensagem(message)).trim();
    return /\bcomprovante\s+(?:do\s+)?pix\b|\bpix\s+(?:pago|realizado|efetuado)\b|\bpaguei\s+(?:o\s+)?pix\b/.test(legenda)
        || /^assinatura\s+\d+$/.test(legenda);
}

async function registrarComprovantePixRecebido(message, mediaRecebida) {
    if (!message?.hasMedia) return { registrado: false, motivo: 'sem_midia' };
    try {
        const media = mediaRecebida || await message.downloadMedia();
        const telefoneReal = await obterTelefoneParaComprovante(message);
        const escolha = obterTextoMensagem(message).match(/^\s*assinatura\s+(\d+)\s*$/i);
        const resultado = await registrarComprovanteWhatsapp({
            clienteId: escolha ? Number(escolha[1]) : undefined,
            telefone: telefoneReal,
            messageId: getMessageId(message),
            mimetype: media?.mimetype,
            arquivo: media?.data ? Buffer.from(media.data, 'base64') : Buffer.alloc(0)
        });
        if (resultado.motivo === 'selecionar_assinatura') {
            if (!(await licencaPermiteUso()) || !(await roboPodeResponderMensagens())) return resultado;
            const resposta = 'Encontrei mais de uma assinatura neste WhatsApp. Para vincular o comprovante corretamente, reenvie a imagem ou PDF com uma destas legendas:\n\n'
                + resultado.assinaturas.map(c => 'assinatura ' + c.id + ' — ' + c.nome).join('\n')
                + '\n\nEscreva na legenda somente assinatura e o número escolhido. Nenhum pagamento foi confirmado.';
            await simularRespostaHumanizada(message, telefoneReal ? telefoneReal + '@c.us' : '');
            registrarEnvioDoRobo(obterTelefoneMensagem(message), resposta);
            const enviada = await client.sendMessage(telefoneReal + '@c.us', resposta, { sendSeen: false });
            registrarMensagemDoRobo(enviada);
        } else if (resultado.registrado) {
            pausarParaAtendente(obterTelefoneMensagem(message), 'Comprovante PIX recebido', 'comprovante_pix');
            console.log(`[pix] Comprovante recebido pelo WhatsApp: cobrança ${resultado.cobrancaId}, cliente ${resultado.clienteId}.`);
        } else if (resultado.duplicado) {
            console.log(`[pix] Comprovante do WhatsApp já registrado: cobrança ${resultado.cobrancaId}.`);
        } else {
            console.log(`[pix] Mídia recebida não registrada como comprovante: ${resultado.motivo}.`);
        }
        return resultado;
    } catch (err) {
        console.log(`[pix] Falha ao registrar comprovante recebido pelo WhatsApp: ${err.message}`);
        return { registrado: false, motivo: 'erro' };
    }
}

function ehEventoInternoWhatsapp(message) {
    const tipo = normalizar(obterTipoMensagem(message));
    const subtipo = normalizar(message?._data?.subtype || '');
    const texto = normalizar(obterTextoMensagem(message));
    const tiposInternos = new Set([
        'e2e_notification',
        'notification_template',
        'notification',
        'protocol',
        'ciphertext'
    ]);

    return !texto && !message?.hasMedia && (tiposInternos.has(tipo) || tiposInternos.has(subtipo));
}

function registrarEventoInternoIgnorado(message) {
    eventosInternosIgnorados += 1;
    eventosInternosIgnoradosTotal += 1;
    ultimoEventoIgnoradoEm = new Date().toISOString();
    const agora = Date.now();

    if (agora - ultimoResumoEventosInternos < 60000) return;

    console.log(
        `Eventos internos do WhatsApp ignorados: ${eventosInternosIgnorados} ` +
        `(ultimo tipo=${obterTipoMensagem(message)}, origem=${obterTelefoneMensagem(message) || '-'})`
    );
    eventosInternosIgnorados = 0;
    ultimoResumoEventosInternos = agora;
}

function registrarConversaNaoIndividualIgnorada(message) {
    conversasNaoIndividuaisIgnoradas += 1;
    conversasNaoIndividuaisIgnoradasTotal += 1;
    ultimoEventoIgnoradoEm = new Date().toISOString();
    const agora = Date.now();

    if (agora - ultimoResumoConversasNaoIndividuais < 60000) return;

    console.log(
        `Conversas não individuais ignoradas: ${conversasNaoIndividuaisIgnoradas} ` +
        `(ultima origem=${obterTelefoneMensagem(message) || '-'})`
    );
    conversasNaoIndividuaisIgnoradas = 0;
    ultimoResumoConversasNaoIndividuais = agora;
}

function registrarMensagemRecebidaCliente(message) {
    if (message?.fromMe) return;

    const id = message?.id?._serialized || '';
    if (id) {
        if (mensagensRecebidasContabilizadas.has(id)) return;
        mensagensRecebidasContabilizadas.add(id);
        if (mensagensRecebidasContabilizadas.size > 500) {
            const [primeiro] = mensagensRecebidasContabilizadas;
            mensagensRecebidasContabilizadas.delete(primeiro);
        }
    }

    mensagensRecebidasTotal += 1;
    ultimaMensagemRecebidaEm = new Date().toISOString();
    ultimaMensagemRecebidaDe = obterTelefoneMensagem(message) || '';
}

function ehMidiaPropria(message) {
    if (message?.hasMedia) return true;

    const tipo = normalizar(obterTipoMensagem(message));
    return [
        'image',
        'video',
        'audio',
        'ptt',
        'document',
        'sticker'
    ].includes(tipo);
}

function ehRespostaAutomaticaWhatsapp(texto) {
    const normalizado = normalizar(texto || '');
    return normalizado.includes('agradece sua mensagem') &&
        normalizado.includes('nao estamos disponiveis no momento');
}

async function removerRespostaAutomaticaForaDoHorario(message) {
    if (estaNoHorarioIndisponivel()) return;

    try {
        if (typeof message?.delete === 'function') {
            await message.delete(true);
            console.log('Resposta automática de indisponibilidade removida fora do horário permitido:', obterTelefoneMensagem(message));
            return;
        }

        console.log('Resposta automática de indisponibilidade detectada fora do horário, mas não foi possível remover:', obterTelefoneMensagem(message));
    } catch (err) {
        console.log('Falha ao remover resposta automática de indisponibilidade fora do horário:', err.message);
    }
}

async function processarMensagemEmFila(message, options = {}) {
    if (!message) return;

    if (!ehConversaCliente(message)) {
        registrarConversaNaoIndividualIgnorada(message);
        return;
    }

    if (ehEventoInternoWhatsapp(message)) {
        registrarEventoInternoIgnorado(message);
        return;
    }

    const textoMensagem = obterTextoMensagem(message);
    const texto = normalizar(textoMensagem);
    const mensagemDoRobo = foiMensagemDoRobo(message) || (message.fromMe && foiTextoEnviadoPeloRobo(textoMensagem));

    if (message.fromMe && mensagemDoRobo) {
        console.log('Mensagem do robô ignorada sem registrar conteúdo.');
        return;
    }

    const telefoneMensagem = obterTelefoneMensagem(message);
    const telefoneAssistente = await obterTelefoneAssistenteAutorizado({
        telefone: telefoneMensagem,
        client,
        resolverTelefone: () => obterTelefoneClienteMensagem(message)
    });

    if (texto && !message.fromMe && !mensagemDoRobo && await licencaPermiteUso()
        && telefoneAssistente) {
        try {
            const idAssistente = getMessageId(message);
            if (mensagensAssistenteProcessadas.has(idAssistente)) return;
            mensagensAssistenteProcessadas.add(idAssistente);
            if (mensagensAssistenteProcessadas.size > 500) {
                mensagensAssistenteProcessadas.delete(mensagensAssistenteProcessadas.values().next().value);
            }
            const respostaAssistente = await responderAssistenteWhatsapp({
                texto: textoMensagem,
                telefone: telefoneAssistente
            });
            if (respostaAssistente) {
                await simularRespostaHumanizada(message, `${telefoneAssistente}@c.us`);
                registrarEnvioDoRobo(telefoneMensagem, respostaAssistente);
                const enviada = await client.sendMessage(telefoneMensagem, respostaAssistente, { sendSeen: false });
                registrarMensagemDoRobo(enviada);
                console.log(`Assistente administrativo respondeu: ${telefoneMensagem}`);
                return;
            }
        } catch (err) {
            console.log(`Assistente administrativo falhou: ${err.message}`);
            // O assistente é opcional: uma falha na consulta ou no envio dele
            // nunca pode impedir o atendimento comercial já existente.
        }
    }

    if (message.fromMe) {
        if (!texto) {
            console.log(`Mensagem própria vazia ignorada: ${obterTelefoneMensagem(message)} tipo=${obterTipoMensagem(message)}`);
            return;
        }

        if (ehRespostaAutomaticaWhatsapp(textoMensagem)) {
            removerRespostaAutomaticaForaDoHorario(message);
            console.log('Resposta automática do WhatsApp ignorada sem pausar atendimento:', obterTelefoneMensagem(message));
            return;
        }

        if (ehMidiaPropria(message)) {
            console.log(`Mensagem própria de mídia ignorada sem pausar atendimento: ${obterTelefoneMensagem(message)} tipo=${obterTipoMensagem(message)}`);
            return;
        }

        const telefone = obterTelefoneMensagem(message);
        pausarParaAtendente(telefone, 'Atendimento manual', 'manual');
        registrarTesteLiberadoPorMensagem(message).catch((err) => {
            console.log('Erro ao registrar teste liberado:', err.message);
        });
        console.log('Mensagem própria ignorada sem registrar conteúdo.');
        return;
    }

    let mensagemMarcadaComoProcessada = false;
    if (message.hasMedia) {
        if (jaProcessouMensagem(message)) return;
        mensagemMarcadaComoProcessada = true;
        const legendaComprovante = legendaIndicaComprovantePix(message);
        if (legendaComprovante) {
            const media = await message.downloadMedia().catch(() => null);
            if (['image/jpeg', 'image/png', 'application/pdf'].includes(String(media?.mimetype || '').toLowerCase())) {
                await registrarComprovantePixRecebido(message, media);
                return;
            }
        }
        // Mídia de suporte não é comprovante por si só. Se houver legenda,
        // deixa o atendimento normal responder ao texto; mídia sem legenda é ignorada.
        if (!texto) {
            if (jaProcessouMensagem(message)) return;
            console.log(`Mídia sem legenda ignorada: ${obterTelefoneMensagem(message)} tipo=${obterTipoMensagem(message)}`);
            return;
        }
    }

    if (!texto) {
        console.log(`Mensagem individual vazia ignorada: ${obterTelefoneMensagem(message)} tipo=${obterTipoMensagem(message)}`);
        return;
    }

    if (!mensagemMarcadaComoProcessada && jaProcessouMensagem(message)) return;

    const telefone = obterTelefoneMensagem(message);

    if (texto === 'sair' || texto === 'encerrar') {
        filasMensagens.delete(telefone);
        console.log('Encerramento solicitado para:', telefone);
    }

    const filaAtual = filasMensagens.get(telefone) || Promise.resolve();

    const proximaFila = filaAtual
        .catch(() => {})
        .then(async () => {
            if (!(await roboPodeResponderMensagens())) {
                console.log(`Mensagem ignorada: respostas automáticas do robô estão desligadas (${telefone}).`);
                return;
            }

            if (!(await licencaPermiteUso())) {
                console.log('Mensagem ignorada: licença expirada ou bloqueada.');
                return;
            }

            if (texto === 'sair' || texto === 'encerrar') {
                return responderEncerramentoRapido(message);
            }

            if (estaNoHorarioIndisponivel()) {
                console.log(`Mensagem recebida fora do horário de atendimento: ${telefone} hora=${obterHoraSaoPaulo()}`);
                if (!registrarPrimeiroAvisoForaHorario(telefone)) {
                    console.log(`Aviso fora do horario ja enviado nesta noite para: ${telefone}`);
                    return;
                }
                return responderIndisponibilidade(message);
            }

            return responderMensagem(message);
        })
        .catch((err) => {
            console.log('Erro no evento message:', err);
        })
        .finally(() => {
            if (filasMensagens.get(telefone) === proximaFila) {
                filasMensagens.delete(telefone);
            }
        });

    filasMensagens.set(telefone, proximaFila);
}

async function iniciarWhatsApp() {
    if (statusWhatsApp === 'pareamento_necessario') return;
    if (limpandoCliente) {
        console.log('Inicializacao pausada: cliente anterior ainda esta sendo limpo');
        return;
    }

    if (inicializando) {
        console.log('Inicializacao do WhatsApp ja esta em andamento');
        return;
    }

    if (conectado && client) {
        console.log('WhatsApp ja esta conectado');
        return;
    }

    if (client && ['iniciando', 'autenticado', 'aguardando_qr', 'conectando'].includes(statusWhatsApp)) {
        console.log(`Cliente WhatsApp ja existe com status ${statusWhatsApp}`);
        return;
    }

    let candidato = null;
    inicializando = true;
    inicializacaoIniciadaEm = Date.now();
    statusWhatsApp = 'iniciando';
    registrarCicloWhatsApp('iniciando');

    try {
        const executablePath = await obterExecutablePath();

        console.log('Chrome encontrado:', executablePath);
        if (WEB_VERSION_CACHE_ATIVO) {
            console.log(`WhatsApp Web fixado em ${WEB_VERSION_PIN} usando cache ${WEB_VERSION_CACHE_PATH}`);
        } else {
            console.log('Usando a versao Web atual do WhatsApp, sem cache HTML fixado.');
        }

        client = new Client({
            authStrategy: new LocalAuthControlado({
                clientId: 'julianplay',
                dataPath: AUTH_DATA_PATH
            }),
            takeoverOnConflict: TAKEOVER_ATIVO,
            takeoverTimeoutMs: 30000,
            authTimeoutMs: AUTH_TIMEOUT_MS,
            puppeteer: {
                executablePath,
                headless: true,
                protocolTimeout: PROTOCOL_TIMEOUT_MS,
                args: obterPuppeteerArgs()
            },
            ...(WEB_VERSION_CACHE_ATIVO
                ? {
                    webVersion: WEB_VERSION_PIN,
                    webVersionCache: {
                        type: 'local',
                        path: WEB_VERSION_CACHE_PATH,
                        strict: true
                    }
                }
                : { webVersionCache: { type: 'none' } })
        });

        candidato = client;
        instalarCompatibilidadeMidia(client);
        const clienteDestaInicializacao = client;
        console.log('Iniciando cliente WhatsApp...');

        client.on('loading_screen', (percent, message) => {
            console.log(`Carregando: ${percent}% - ${message}`);
        });

        client.on('qr', (qr) => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            if (statusWhatsApp !== 'aguardando_qr') registrarCicloWhatsApp('aguardando_qr');
            client.pararSupervisao?.();
            inicializando = false;
            qrAtual = qr;
            ultimoQrEm = new Date();
            statusWhatsApp = 'aguardando_qr';
            console.log('QR Code gerado');
        });

        client.on('authenticated', () => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            if (conectado) return;
            registrarCicloWhatsApp('autenticado');
            statusWhatsApp = 'autenticado';
            qrAtual = '';
            console.log('Autenticado');
        });

        client.on('change_state', (state) => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            registrarCicloWhatsApp('estado', { estado: state });
            if (state === 'CONNECTED') {
                statusWhatsApp = conectado ? 'conectado' : 'conectando';
            }

            console.log('Estado alterado:', state);
        });

        client.on('ready', () => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            if (conectado) return;

            client.pararSupervisao?.();
            falhasInjecao = 0;
            preservarPerfil = false;
            clientesProntos.add(clienteDestaInicializacao);
            conectado = true;
            registrarCicloWhatsApp('conectado');
            inicializando = false;
            statusWhatsApp = 'conectado';
            qrAtual = '';
            tentativasReconexao = 0;
            console.log('WhatsApp conectado');
        });

        client.on('auth_failure', (msg) => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            registrarCicloWhatsApp('falha_autenticacao');
            conectado = false;
            inicializando = false;
            statusWhatsApp = 'falha_autenticacao';
            if (/auth timeout/i.test(String(msg))) void falhaInjecao();
            else void limparClienteDesconectado(clienteDestaInicializacao, 'falha_autenticacao');
        });

        client.on('disconnected', (reason) => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            registrarCicloWhatsApp('desconectado', { motivo: reason, logout: reason === 'LOGOUT' });
            const clienteAtual = clienteDestaInicializacao;
            conectado = false;
            inicializando = false;
            qrAtual = '';
            statusWhatsApp = 'desconectado';
            console.log('Desconectado:', reason);
            limparClienteDesconectado(clienteAtual).catch((err) => {
                console.log('Falha na limpeza apos desconexao:', err.message);
            });
        });

        client.on('message', async (message) => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            if (ehEventoInternoWhatsapp(message)) {
                registrarEventoInternoIgnorado(message);
                return;
            }

            if (!ehConversaCliente(message)) {
                registrarConversaNaoIndividualIgnorada(message);
                return;
            }

            registrarMensagemRecebidaCliente(message);
            console.log('Mensagem recebida de:', message.from);
            processarMensagemEmFila(message);
        });

        client.on('message_create', async (message) => {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            if (ehEventoInternoWhatsapp(message)) {
                registrarEventoInternoIgnorado(message);
                return;
            }

            if (!ehConversaCliente(message)) {
                registrarConversaNaoIndividualIgnorada(message);
                return;
            }

            registrarMensagemRecebidaCliente(message);
            console.log(`Mensagem recebida via reserva${message.fromMe ? ' (fromMe)' : ''}.`);
            processarMensagemEmFila(message);
        });

        // A biblioteca também chama inject em navegações após initialize.
        const injetar = client.inject.bind(client);
        client.inject = async () => {
            try {
                await injetar();
            } catch (erro) {
                if (client !== clienteDestaInicializacao || limpandoCliente) return;
                if (erro?.name === 'AbortError') return;
                await falhaInjecao();
            }
        };
        function falhaInjecao() {
            if (client !== clienteDestaInicializacao || limpandoCliente) return;
            falhasInjecao++;
            console.warn('Falha na injeção ou na saúde da página do WhatsApp.');
            return limparClienteDesconectado(clienteDestaInicializacao,
                falhasInjecao >= 2 ? 'pareamento_necessario' : 'erro');
        }
        let liberar;
        const interrompida = new Promise(resolve => { liberar = resolve; });
        const parar = supervisionar(client, AUTH_TIMEOUT_MS + 10000, falhaInjecao);
        client.pararSupervisao = (concluido = true) => { parar(); if (concluido) liberar(); };
        await Promise.race([client.initialize(), interrompida]);
    } catch (err) {
        if (client !== candidato || limpandoCliente) return;
        const injecao = /auth timeout|Client\.inject|Waiting failed:.*ms exceeded/i.test(String(err?.stack || err));
        if (injecao) falhasInjecao++;
        console.warn('Não foi possível inicializar o WhatsApp.', err?.name || 'Erro');
        await limparClienteDesconectado(candidato, falhasInjecao >= 2 ? 'pareamento_necessario' : 'erro');
    }
}

async function encerrarWhatsApp() {
    registrarCicloWhatsApp('encerramento_solicitado');
    if (tentativaReconexao) {
        clearTimeout(tentativaReconexao);
        tentativaReconexao = null;
    }

    conectado = false;
    inicializando = false;
    statusWhatsApp = 'encerrando';

    if (!client) return;

    try {
        const anterior = client;
        client = null;
        anterior.pararSupervisao?.();
        await comPrazo(anterior.destroy(), 5000);
        console.log('Cliente WhatsApp encerrado com seguranca');
    } catch (err) {
        console.log('Erro ao encerrar cliente WhatsApp:', err.message);
    } finally {
        client = null;
    }
}

async function reiniciarWhatsApp({ motivo = 'reinicio manual' } = {}) {
    statusWhatsApp = 'reconectando';
    qrAtual = '';

    await encerrarWhatsApp();
    try { await limparPerfil(SESSION_DATA_PATH); }
    catch (err) { statusWhatsApp = 'chrome_em_uso'; throw err; }

    conectado = false;
    inicializando = false;

    console.log(`WhatsApp reiniciado: ${motivo}`);

    await iniciarWhatsApp();

    return {
        status: statusWhatsApp,
        motivo
    };
}

async function gerarNovoQrCodeWhatsApp({ motivo = 'novo QR Code manual' } = {}) {
    if (limpandoCliente) throw new Error('Aguarde o encerramento do navegador anterior.');
    statusWhatsApp = 'reconectando';
    qrAtual = '';
    ultimoQrEm = null;

    await encerrarWhatsApp();
    try { await limparPerfil(SESSION_DATA_PATH); }
    catch (err) { statusWhatsApp = 'chrome_em_uso'; throw err; }
    falhasInjecao = 0;
    tentativasReconexao = 0;
    await removerSessaoLocal();
    await removerCacheLocal();

    conectado = false;
    inicializando = false;
    statusWhatsApp = 'aguardando_qr';

    console.log(`Sessao local do WhatsApp removida. Um novo QR Code sera gerado. Motivo: ${motivo}`);

    await iniciarWhatsApp();

    return {
        status: statusWhatsApp,
        authDataPath: AUTH_DATA_PATH,
        cacheDataPath: CACHE_DATA_PATH
    };
}

async function verificarSaudeWhatsApp() {
    const verificadoEm = new Date().toISOString();
    const clienteVerificado = client;

    if (!client) {
        ultimaVerificacaoSaude = {
            ok: false,
            estado: 'sem_cliente',
            erro: '',
            verificadoEm
        };
        return ultimaVerificacaoSaude;
    }

    try {
        const estado = await clienteVerificado.getState();
        if (client !== clienteVerificado || limpandoCliente) return { ok: false, estado: 'cliente_substituido', erro: '', verificadoEm };
        const ok = estado === 'CONNECTED';
        // Restaurar somente clientes que ja completaram ready.
        if (ok && clientesProntos.has(clienteVerificado)) {
            conectado = true;
            inicializando = false;
            statusWhatsApp = 'conectado';
        }

        if (conectado && !ok) {
            conectado = false;
            statusWhatsApp = estado ? `sessao_${String(estado).toLowerCase()}` : 'sessao_presa';
        }

        ultimaVerificacaoSaude = {
            ok,
            estado: estado || 'sem_estado',
            erro: '',
            verificadoEm
        };
    } catch (err) {
        if (client !== clienteVerificado || limpandoCliente) return { ok: false, estado: 'cliente_substituido', erro: '', verificadoEm };
        if (conectado) {
            conectado = false;
            statusWhatsApp = 'sessao_presa';
        }

        ultimaVerificacaoSaude = {
            ok: false,
            estado: 'erro',
            erro: err.message,
            verificadoEm
        };
    }

    return ultimaVerificacaoSaude;
}

async function recuperarWhatsAppAutomaticamente({ limparSessao = false, manual = false, motivo = 'recuperacao automatica' } = {}) {
    if (conectado) return { status: 'ignorado', motivo: 'WhatsApp ja conectado' };
    if (inicializando && Date.now() - inicializacaoIniciadaEm < AUTH_TIMEOUT_MS + 15000) {
        return { status: 'ignorado', motivo: 'inicializacao ainda em andamento; sessao preservada' };
    }
    if (limpandoCliente) {
        return { status: 'ignorado', motivo: 'limpeza de cliente anterior em andamento' };
    }
    if (!manual && (['pareamento_necessario', 'chrome_em_uso'].includes(statusWhatsApp) || (limparSessao && preservarPerfil))) {
        return { status: 'ignorado', motivo: 'Ação manual necessária. Sessão preservada.' };
    }
    if (recuperacaoEmAndamento) {
        return {
            status: 'ignorado',
            motivo: 'recuperacao ja em andamento'
        };
    }

    recuperacaoEmAndamento = true;
    ultimaRecuperacaoWhatsApp = {
        tipo: limparSessao ? 'novo_qr' : 'reinicio',
        motivo,
        status: 'executando',
        iniciadoEm: new Date().toISOString(),
        concluidoEm: null,
        erro: ''
    };

    try {
        const resultado = limparSessao
            ? await gerarNovoQrCodeWhatsApp({ motivo })
            : await reiniciarWhatsApp({ motivo });

        ultimaRecuperacaoWhatsApp.status = ['erro', 'chrome_em_uso', 'pareamento_necessario'].includes(resultado.status) ? 'erro' : 'sucesso';
        ultimaRecuperacaoWhatsApp.concluidoEm = new Date().toISOString();
        ultimaRecuperacaoWhatsApp.resultado = resultado.status || '';

        return resultado;
    } catch (err) {
        ultimaRecuperacaoWhatsApp.status = 'erro';
        ultimaRecuperacaoWhatsApp.concluidoEm = new Date().toISOString();
        ultimaRecuperacaoWhatsApp.erro = err.message;
        throw err;
    } finally {
        recuperacaoEmAndamento = false;
    }
}

function getQrCode() {
    return qrAtual;
}

function getClient() {
    return client;
}

function getStatusWhatsApp() {
    const enviosRobo = obterResumoEnviosDoRobo();

    return {
        status: statusWhatsApp,
        conectado,
        inicializando,
        temQr: Boolean(qrAtual),
        ultimoQrEm,
        authDataPath: AUTH_DATA_PATH,
        cacheDataPath: CACHE_DATA_PATH,
        webVersion: WEB_VERSION_PIN,
        webVersionCacheAtivo: WEB_VERSION_CACHE_ATIVO,
        webVersionCachePath: WEB_VERSION_CACHE_PATH || '',
        takeoverAtivo: TAKEOVER_ATIVO,
        authTimeoutMs: AUTH_TIMEOUT_MS,
        protocolTimeoutMs: PROTOCOL_TIMEOUT_MS,
        numeroConectado: client?.info?.wid?.user || '',
        mensagensRecebidasTotal,
        ultimaMensagemRecebidaEm,
        ultimaMensagemRecebidaDe,
        ultimoEnvioRoboEm: enviosRobo.ultimoEnvioEm,
        ultimoEnvioRoboPara: enviosRobo.ultimoEnvioPara,
        eventosInternosIgnoradosTotal,
        conversasNaoIndividuaisIgnoradasTotal,
        ultimoEventoIgnoradoEm,
        ultimaVerificacaoSaude,
        ultimaRecuperacaoWhatsApp,
        recuperacaoEmAndamento,
        preservarPerfil
    };
}

module.exports = {
    iniciarWhatsApp,
    encerrarWhatsApp,
    reiniciarWhatsApp,
    gerarNovoQrCodeWhatsApp,
    verificarSaudeWhatsApp,
    recuperarWhatsAppAutomaticamente,
    getQrCode,
    getClient,
    getStatusWhatsApp
};
