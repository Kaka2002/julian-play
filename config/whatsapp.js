const fs = require('fs');
const path = require('path');
const pino = require('pino');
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
const AUTH_DATA_PATH = process.env.BAILEYS_AUTH_PATH || path.join(DATA_DIR, '.baileys_auth');
const CACHE_DATA_PATH = path.join(DATA_DIR, '.wwebjs_cache');
const WEB_VERSION_PIN = '';
const WEB_VERSION_CACHE_ATIVO = false;
const WEB_VERSION_CACHE_PATH = '';
const TAKEOVER_ATIVO = false;
const AUTH_TIMEOUT_MS = Math.min(60000, Math.max(10000, Number(process.env.WWEBJS_AUTH_TIMEOUT_MS) || 60000));
const RECONEXAO_AUTOMATICA_MAX_TENTATIVAS = Math.max(1, Number(process.env.WWEBJS_RECONEXAO_MAX_TENTATIVAS) || 3);
const PROTOCOL_TIMEOUT_MS = 60000;
const ARQUIVO_AVISOS_FORA_HORARIO = path.join(DATA_DIR, 'database', 'avisos-fora-horario.json');
const logger = pino({ level: 'silent' });
let client = null;
let geracaoConexao = 0;
let logoutDetectado = false;
let prazoInicializacao = null;
let gravacaoCredenciais = Promise.resolve();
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
        hourCycle: 'h23'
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
        hourCycle: 'h23'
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

async function removerSessaoLocal() {
    await gravacaoCredenciais;
    try {
        await fs.promises.rename(AUTH_DATA_PATH, AUTH_DATA_PATH + '.backup-' + require('crypto').randomUUID());
    } catch (erro) {
        if (erro.code !== 'ENOENT') throw erro;
    }
}

async function limparClienteDesconectado(anterior, estado = 'desconectado') {
    if (limpandoCliente || client !== anterior) return;
    limpandoCliente = true;
    clearTimeout(prazoInicializacao);
    preservarPerfil = true;
    clearTimeout(tentativaReconexao);
    tentativaReconexao = null;
    client = null;
    conectado = false;
    inicializando = false;
    qrAtual = '';
    statusWhatsApp = estado;
    try {
        await anterior?.destroy();
        await gravacaoCredenciais;
    } catch { console.warn('Falha ao encerrar conexão WhatsApp.'); }
    finally {
        limpandoCliente = false;
        if (!logoutDetectado) agendarReconexao();
    }
}

function jidBaileys(jid) {
    return String(jid || '').replace(/@c\.us$/, '@s.whatsapp.net');
}
function jidPainel(jid) {
    return String(jid || '').replace(/:\d+(?=@)/, '').replace(/@s\.whatsapp\.net$/, '@c.us');
}

function criarClienteBaileys(sock, biblioteca) {
    const fachada = {
        get info() {
            const id = jidPainel(sock.user?.id);
            const user = id.split('@')[0];
            return { wid: { user, _serialized: id }, me: { user } };
        },
        getState: async () => conectado && client === fachada ? 'CONNECTED' : 'DISCONNECTED',
        destroy: () => sock.end(undefined),
        getNumberId: async (numero) => {
            const [resultado] = await sock.onWhatsApp(String(numero).split('@')[0]);
            const endereco = jidPainel(resultado?.jid);
            return resultado?.exists ? { _serialized: endereco, user: endereco.split('@')[0] } : null;
        },
        getChatById: async (jid) => ({
            id: { _serialized: jidPainel(jid) },
            sendStateTyping: () => sock.sendPresenceUpdate('composing', jidBaileys(jid)),
            sendStateRecording: () => sock.sendPresenceUpdate('recording', jidBaileys(jid)),
            clearState: () => sock.sendPresenceUpdate('paused', jidBaileys(jid)),
            sendMessage: (texto, opcoes) => fachada.sendMessage(jid, texto, opcoes)
        }),
        enviarEstadoDigitacao: (jid, estado) => sock.sendPresenceUpdate(
            estado === 'typing' ? 'composing' : 'paused', jidBaileys(jid)
        ),
        sendMessage: async (jid, conteudo, opcoes = {}) => {
            let payload;
            if (typeof conteudo === 'string') payload = { text: conteudo };
            else if (conteudo?.data && conteudo?.mimetype) {
                const buffer = Buffer.from(conteudo.data, 'base64');
                const mime = conteudo.mimetype;
                payload = opcoes.sendMediaAsDocument ? { document: buffer, mimetype: mime, fileName: conteudo.filename, caption: opcoes.caption }
                    : mime.startsWith('image/') ? { image: buffer, caption: opcoes.caption }
                    : mime.startsWith('video/') ? { video: buffer, caption: opcoes.caption }
                    : mime.startsWith('audio/') ? { audio: buffer, mimetype: mime }
                    : { document: buffer, mimetype: mime, fileName: conteudo.filename, caption: opcoes.caption };
            } else payload = conteudo;
            const enviada = await sock.sendMessage(jidBaileys(jid), payload, opcoes.quoted ? { quoted: opcoes.quoted } : {});
            return { id: { _serialized: enviada?.key?.id || '' }, fromMe: true, to: jidPainel(jid), body: typeof conteudo === 'string' ? conteudo : '' };
        },
        adaptarMensagem: async (original) => {
            const key = original.key || {};
            let remoto = key.remoteJid || '';
            if (remoto.endsWith('@lid')) {
                const alternativo = key.remoteJidAlt || '';
                const pn = alternativo.endsWith('@s.whatsapp.net') ? alternativo
                    : await sock.signalRepository?.lidMapping?.getPNForLID(remoto).catch(() => null);
                if (pn) remoto = pn;
            }
            const endereco = jidPainel(remoto);
            const conteudo = biblioteca.normalizeMessageContent(original.message) || {};
            const tipo = biblioteca.getContentType(conteudo) || '';
            const midia = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage'].includes(tipo);
            const detalhe = conteudo[tipo] || {};
            const body = conteudo.conversation || conteudo.extendedTextMessage?.text || detalhe.caption || '';
            const chat = await fachada.getChatById(endereco);
            return {
                client: fachada,
                chatIdPresenca: key.remoteJid || endereco,
                id: { _serialized: key.id || '', id: key.id || '', remote: endereco, fromMe: !!key.fromMe },
                from: key.fromMe ? jidPainel(sock.user?.id) : endereco, to: endereco,
                fromMe: !!key.fromMe, body, hasMedia: midia,
                type: midia ? tipo.replace('Message', '') : 'chat',
                timestamp: Number(original.messageTimestamp || 0), _data: { body, caption: detalhe.caption },
                getChat: async () => chat,
                getContact: async () => ({ id: { _serialized: endereco, user: endereco.split('@')[0] }, number: endereco.split('@')[0] }),
                reply: texto => fachada.sendMessage(endereco, texto, { quoted: original }),
                delete: () => sock.sendMessage(remoto, { delete: key }),
                downloadMedia: async () => {
                    const buffer = await biblioteca.downloadMediaMessage(original, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
                    return { mimetype: detalhe.mimetype, data: buffer.toString('base64'), filename: detalhe.fileName };
                }
            };
        }
    };
    return fachada;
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
    if (tentativaReconexao || logoutDetectado) return;
    if (tentativasReconexao >= RECONEXAO_AUTOMATICA_MAX_TENTATIVAS) {
        console.log('Reconexao automatica interrompida; sessao preservada.');
        return;
    }

    if (['aguardando_qr', 'falha_autenticacao', 'pareamento_necessario'].includes(statusWhatsApp)) {
        console.log(`Reconexao automatica pausada: status ${statusWhatsApp} exige uma acao no celular.`);
        return;
    }

    tentativaReconexao = setTimeout(() => {
        tentativaReconexao = null;

        if (statusWhatsApp === 'aguardando_qr') {
            console.log('Reconexao pausada: aguardando leitura do QR Code atual');
            return;
        }

        tentativasReconexao += 1;
        console.log(`Tentativa de reconexao do WhatsApp (${tentativasReconexao}).`);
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

async function iniciarWhatsApp({ carregarBiblioteca = () => import('@whiskeysockets/baileys') } = {}) {
    if (limpandoCliente || inicializando || client || logoutDetectado || ['pareamento_necessario', 'falha_autenticacao'].includes(statusWhatsApp)) return;
    const geracao = ++geracaoConexao;
    inicializando = true;
    inicializacaoIniciadaEm = Date.now();
    statusWhatsApp = 'iniciando';
    registrarCicloWhatsApp('iniciando');
    let candidato = null;
    try {
        const biblioteca = await carregarBiblioteca();
        const { state, saveCreds } = await biblioteca.useMultiFileAuthState(AUTH_DATA_PATH);
        if (geracao !== geracaoConexao) return;
        const sock = biblioteca.makeWASocket({ auth: state, logger, markOnlineOnConnect: false, printQRInTerminal: false, syncFullHistory: false });
        candidato = criarClienteBaileys(sock, biblioteca);
        client = candidato;
        gravacaoCredenciais = Promise.resolve();
        sock.ev.on('creds.update', () => {
            if (client !== candidato) return;
            gravacaoCredenciais = gravacaoCredenciais.then(() => saveCreds())
                .catch(() => console.warn('Falha ao salvar credenciais WhatsApp.'));
        });
        prazoInicializacao = setTimeout(() => {
            if (client === candidato && inicializando) void limparClienteDesconectado(candidato, 'erro');
        }, AUTH_TIMEOUT_MS);
        prazoInicializacao.unref?.();
        sock.ev.on('connection.update', update => {
            if (client !== candidato || limpandoCliente) return;
            if (update.qr) {
                clearTimeout(prazoInicializacao);
                if (statusWhatsApp !== 'aguardando_qr') registrarCicloWhatsApp('aguardando_qr');
                qrAtual = update.qr;
                ultimoQrEm = new Date();
                inicializando = false;
                statusWhatsApp = 'aguardando_qr';
            }
            if (update.isNewLogin) {
                qrAtual = '';
                statusWhatsApp = 'autenticado';
            }
            if (update.connection === 'open') {
                clearTimeout(prazoInicializacao);
                clientesProntos.add(candidato);
                conectado = true;
                inicializando = false;
                preservarPerfil = false;
                statusWhatsApp = 'conectado';
                qrAtual = '';
                tentativasReconexao = 0;
                registrarCicloWhatsApp('conectado');
            }
            if (update.connection === 'close') {
                const codigo = update.lastDisconnect?.error?.output?.statusCode;
                const logout = codigo === biblioteca.DisconnectReason.loggedOut;
                logoutDetectado = logout;
                registrarCicloWhatsApp('desconectado', { motivo: String(codigo || ''), logout });
                void limparClienteDesconectado(candidato, logout ? 'falha_autenticacao' : 'desconectado');
            }
        });
        sock.ev.on('messages.upsert', ({ messages, type }) => {
            if (type !== 'notify' || client !== candidato) return;
            for (const original of messages) {
                if (!original.message || !original.key?.remoteJid) continue;
                void candidato.adaptarMensagem(original).then(message => {
                    if (client !== candidato || limpandoCliente) return;
                    // Um LID sem mapeamento real não identifica um telefone de cliente.
                    if (String(obterTelefoneMensagem(message)).endsWith('@lid')) return;
                    if (ehEventoInternoWhatsapp(message)) return registrarEventoInternoIgnorado(message);
                    if (!ehConversaCliente(message)) return registrarConversaNaoIndividualIgnorada(message);
                    registrarMensagemRecebidaCliente(message);
                    return processarMensagemEmFila(message);
                }).catch(err => console.warn('Falha no processamento WhatsApp:', err.message));
            }
        });
    } catch (err) {
        if (geracao !== geracaoConexao) return;
        inicializando = false;
        conectado = false;
        statusWhatsApp = 'erro';
        console.warn('Não foi possível inicializar o WhatsApp:', err.message);
        if (candidato && client === candidato) await limparClienteDesconectado(candidato, 'erro');
        else agendarReconexao();
    }
}

async function encerrarWhatsApp() {
    registrarCicloWhatsApp('encerramento_solicitado');
    ++geracaoConexao;
    clearTimeout(prazoInicializacao);
    clearTimeout(tentativaReconexao);
    tentativaReconexao = null;
    const anterior = client;
    client = null;
    conectado = false;
    inicializando = false;
    statusWhatsApp = 'encerrando';
    qrAtual = '';
    if (anterior) await anterior.destroy();
    await gravacaoCredenciais;
}

async function reiniciarWhatsApp({ motivo = 'reinicio manual' } = {}) {
    await encerrarWhatsApp();
    if (!logoutDetectado) tentativasReconexao = 0;
    await iniciarWhatsApp();
    return { status: statusWhatsApp, motivo };
}

async function gerarNovoQrCodeWhatsApp({ motivo = 'novo QR Code manual' } = {}) {
    if (limpandoCliente) throw new Error('Aguarde o encerramento do cliente anterior.');
    await encerrarWhatsApp();
    await removerSessaoLocal();
    logoutDetectado = false;
    statusWhatsApp = 'reconectando';
    ultimoQrEm = null;
    falhasInjecao = 0;
    tentativasReconexao = 0;
    await iniciarWhatsApp();
    return { status: statusWhatsApp, authDataPath: AUTH_DATA_PATH, cacheDataPath: CACHE_DATA_PATH };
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
    if (logoutDetectado && !manual) return { status: 'ignorado', motivo: 'Novo pareamento manual necessário.' };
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
