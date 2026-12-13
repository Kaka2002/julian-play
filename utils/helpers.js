const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizarTexto(texto) {
    return (texto || '')
        .toString()
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function getSaudacao() {
    const hora = new Date().getHours() - 3;

    if (hora >= 5 && hora < 12) return 'Bom dia';
    if (hora >= 12 && hora < 18) return 'Boa tarde';
    return 'Boa noite';
}

function isPalavraChave(texto) {
    const textoNormalizado = normalizarTexto(texto);

    return /\b(oi|ola|dia|tarde|noite|gratis|teste)\b/.test(textoNormalizado);
}

function isPedidoTeste(texto) {
    const textoNormalizado = normalizarTexto(texto);

    return /\b(gratis|teste)\b/.test(textoNormalizado);
}

function isMensagemConfirmacao(texto) {
    const textoNormalizado = normalizarTexto(texto);

    return /^(ok|okay|blz|beleza|certo|certinho|sim|ta|tá|obrigado|obrigada|vlw|valeu|show|legal|perfeito)$/i.test(textoNormalizado);
}

function lerListaSalva(valor) {
    if (Array.isArray(valor)) return valor.map(String);
    if (!valor) return [];

    try {
        const lista = JSON.parse(valor);
        return Array.isArray(lista) ?lista.map(String) : [];
    } catch (err) {
        return String(valor).split(',').map(item => item.trim()).filter(Boolean);
    }
}

function formatarAcessoListaRenovacao(cliente) {
    const paineis = lerListaSalva(cliente.paineisSelecionados).map(painel => painel.trim()).filter(Boolean);
    return `\n*Usuário:* ${cliente.usuario || 'Não informado'}\n*Senha:* ${cliente.senha || 'Não informada'}\n*Painel:* ${paineis.join(', ') || 'Não informado'}`;
}

module.exports = {
    formatarAcessoListaRenovacao,
    lerListaSalva,
    delay,
    getSaudacao,
    isMensagemConfirmacao,
    isPalavraChave,
    isPedidoTeste,
    normalizarTexto
};
