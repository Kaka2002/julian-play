# Migração segura para Ubuntu — Julian Play 1.4.48

## Proteção inviolável

A preparação termina no clone isolado, com os scripts inativos. Nunca mova, altere ou pare código em uso, configurações, bancos, sessões, PM2, túnel ou serviços do Windows durante preparação ou testes. Pergunte e obtenha autorização explícita do usuário antes de cada captura real, transferência, troca de ambiente, alteração no Windows ativo ou restauração. A aprovação de uma etapa não libera as outras. Não execute estes comandos durante a validação de entrega. Nunca use WSL ou diretórios compartilhados com a produção.

## Ponto de retorno

1. Após autorização específica, reserve uma janela de baixa utilização. Confira espaço no D, usuário do PM2, Node 20.20.2, dependências do clone, dump atualizado e ausência de destino anterior. Preserve capturas anteriores. Use Windows PowerShell 5.1 administrativo no clone, com `& .\scripts\criar-snapshot-windows.ps1 -AutorizarCopia` e responda à pergunta. Sem autorização, somente `-Ensaio` devolve o texto da restauração.
2. O script usa VSS em D e copia projeto, Git, configurações locais, dados e anexos, excluindo node_modules e .tools/temp. Copia o dump já salvo sem controlar o daemon. O checkpoint roda nos bancos operacionais privados com seus WAL, antes de finalizar o snapshot. VSS congela um instante do volume, sem garantir uma transação comum entre bancos. O dump fica em outro volume e precisa corresponder aos painéis.
3. Confirme `CONCLUIDO`, zero falhas em copia.log e hashes dos arquivos críticos. Guarde o backup com acesso restrito e uma cópia criptografada fora do disco. Nunca envie o snapshot completo ao servidor, Git, suporte ou pacote comercial. Ele contém chaves e sessões. Ensaie a recuperação em host descartável equivalente sem acesso a canais reais.
4. **Somente após nova autorização específica de reversão**, isole o Linux, preserve alterações posteriores e confira o que será substituído. O restaurador da 1.4.48 valida hashes sem `-Confirmar`. Para a restauração autorizada, feche terminais e programas que mantenham as pastas abertas, use o mesmo usuário administrativo, Node, npm e PM2 do Windows original e execute a partir de outra pasta.

```powershell
Set-Location D:\JulianPlayBackupPreLinux; & .\RESTAURAR-WINDOWS.ps1 -Confirmar
```

Confira o script gerado da captura escolhida antes de usar. Ele prepara diretórios novos e dependências antes da parada, guarda os diretórios anteriores por renomeação e restaura o dump. Uma falha entre trocas exige conferir os pares de diretórios antes de prosseguir. Não repita automaticamente. Após resurrect preserve os processos restaurados. Confira PIDs, portas, /ready, login, túnel e WhatsApp. PIDs, conexões e validade de sessões externas podem mudar.

## Ubuntu e Oracle Cloud

1. Use uma VM Ubuntu 22.04 ou 24.04 dedicada em aarch64 ou x86_64. Na [Oracle Cloud](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), confira elegibilidade Always Free da forma Ampere A1, região, quota, disco e custo antes de provisionar. No VCN, lista de segurança ou NSG e firewall local, permita TCP 80 e 443. Restrinja SSH à origem administrativa. Nunca exponha 9000 ou 10001. Use dois nomes DNS de homologação, sem alterar o túnel ativo. Confira também os registros AAAA.
2. O instalador fixa [Node 20](https://nodejs.org/en/about/previous-releases) em 20.20.2 por compatibilidade. A linha está fora de suporte. Avalie uma versão mantida antes da exposição pública. Use repositório confiável, chave de leitura e revise o SHA aprovado. Em uma VM nova prepare o clone com o usuário dedicado.

```bash
sudo apt-get update
sudo apt-get install -y git
sudo useradd --create-home --shell /bin/bash julian
sudo install -d -m 750 -o julian -g julian /opt/julian-play
sudo -u julian -H git clone --branch main "$URL_GIT" /opt/julian-play
cd /opt/julian-play
```

3. Escolha uma única modalidade. Instalação vazia cria credenciais independentes para o usuário admin dos dois painéis, sem cadastros. Substitua domínios e e-mail.

```bash
sudo bash install-linux.sh --confirmar-linux painel.exemplo.com mestre.exemplo.com operador@exemplo.com
```

4. Para migrar, após autorização, monte um pacote mínimo a partir de uma captura consistente e recente. Envie por SSH para uma pasta privada 0700 do usuário julian. Confira hashes na origem e no destino. Nunca reutilize uma captura antiga sem reconciliar pagamentos, avisos e lançamentos posteriores. Não execute os dois robôs simultaneamente. Em homologação use dados fictícios e bloqueie integrações externas.

```text
entrada/
  .julian-play-install.json
  .julian-master-install.json
  admin/clientes.db
  admin/.julian-play-cofre.json
  master/master.db
  master/license-private-key.pem
  clientes/<pasta>/clientes.db
```

Inclua WAL correspondente quando presente e as pastas privadas assets, database, comprovantes-pagamentos e mensagens-informativas de cada instalação. Preserve cada cofre. Planos, modelos, contratos e configurações ficam nos bancos. Não transfira perfis Chromium, .lume-whatsapp*, logs, locks, node_modules ou executáveis. Confira se a chave de assinatura está no JSON do Mestre. O assistente recusa destino ocupado, verifica bancos na cópia, limpa sessões de painel, renova o segredo de sessão Mestre e ajusta caminhos. Não usa o código de processos comerciais do Windows.

```bash
sudo bash install-linux.sh --confirmar-linux painel.exemplo.com mestre.exemplo.com operador@exemplo.com /home/julian/entrada
```

5. Confira certificados e renovação, `sudo -u julian -H pm2 list`, `systemctl status pm2-julian`, `curl -fsS http://127.0.0.1:10001/ready` e `curl -fsS http://127.0.0.1:9000/ready`. Confira login HTTPS, 2FA, reCAPTCHA, licenças, planos, modelos, anexos e totais por assinatura. Os perfis do [Chromium Snap](https://snapcraft.io/install/chromium/ubuntu) ficam em /home/julian/snap/chromium/common. Faça pareamento limpo apenas após autorização de corte. Testes físicos comercial e gestão exigem destinatário autorizado. Lume permanece desabilitado.
6. Escopo operacional limitado ao Admin e Mestre. Provisionamento comercial, Caddy e comandos específicos do Windows não são convertidos automaticamente. Não ative comerciais nem altere DNS de produção antes de homologação específica, verificação de restauração e autorização.

## Atualização Linux

Na janela autorizada, confira cópia externa e acesso à main aprovada. Execute `cd /opt/julian-play && sudo -u julian -H bash update-linux.sh --confirmar-linux`. A trava evita concorrência. O script para apenas os dois painéis Linux, verifica parada, faz checkpoint e backup íntegro de ambos os bancos e preserva dados e configurações em /var/lib/julian-play/rollback.*. Atualiza por avanço direto, instala dependências e salva PM2 após as duas prontidões. Se falhar, conserve o diretório indicado. Verifique o estado do PM2, a versão salva em commit e a integridade do backup. Recupere as duas pastas e configurações como conjunto em área limpa, reinstale dependências do mesmo commit e valide antes de liberar tráfego. Não há reversão automática.
