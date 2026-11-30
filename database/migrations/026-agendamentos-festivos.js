module.exports = {
    versao: '2026-11-30-026-agendamentos-festivos',
    nome: 'Agendamentos de cartões festivos',
    async up({ exec }) {
        await exec(`
            CREATE TABLE agendamentos_festivos (
                id INTEGER PRIMARY KEY,
                tema TEXT NOT NULL,
                publico TEXT NOT NULL CHECK(publico IN ('individual','todos')),
                clienteId INTEGER REFERENCES clientes(id) ON DELETE CASCADE,
                imagem TEXT NOT NULL,
                texto TEXT NOT NULL,
                previstoEm TEXT NOT NULL,
                expiraEm TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'agendado',
                campanhaId INTEGER REFERENCES campanhas(id) ON DELETE SET NULL,
                CHECK ((publico = 'todos' AND clienteId IS NULL) OR (publico = 'individual' AND clienteId IS NOT NULL))
            );
            CREATE INDEX idx_festas_pendentes ON agendamentos_festivos(status, previstoEm);
            CREATE UNIQUE INDEX idx_festas_agendamento_unico
                ON agendamentos_festivos(tema, publico, COALESCE(clienteId, 0), previstoEm)
                WHERE status IN ('agendado', 'executando');
            CREATE TRIGGER limpar_agendamentos_festivos_cliente AFTER UPDATE OF anonimizadoEm ON clientes
                WHEN COALESCE(NEW.anonimizadoEm, '') != ''
                BEGIN DELETE FROM agendamentos_festivos WHERE clienteId = NEW.id; END;
            CREATE TRIGGER limpar_agendamentos_festivos_excluido AFTER DELETE ON clientes
                BEGIN DELETE FROM agendamentos_festivos WHERE clienteId = OLD.id; END;
        `);
    }
};
