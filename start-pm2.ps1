$ErrorActionPreference = 'Stop'

$pm2 = Get-Command pm2.cmd -ErrorAction SilentlyContinue
if (-not $pm2) {
    $pm2 = Get-Command pm2 -ErrorAction SilentlyContinue
}

if (-not $pm2) {
    throw 'PM2 nao foi encontrado no PATH deste usuario.'
}

$env:PM2_HOME = Join-Path $env:USERPROFILE '.pm2'

# Quando o Windows acabou de ligar, aguarda a rede e os servicos basicos antes
# de abrir os Chromes invisiveis do WhatsApp. Isso preserva a sessao existente
# e reduz a chance de o cliente ficar preso em "Aguardando QR Code" no boot.
try {
    $iniciadoEm = (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
    $segundosDesdeBoot = [int][Math]::Floor(((Get-Date) - $iniciadoEm).TotalSeconds)
    $esperaInicial = [Math]::Max(0, 25 - $segundosDesdeBoot)
    if ($esperaInicial -gt 0) {
        Write-Output "Aguardando $esperaInicial segundo(s) apos o boot antes de iniciar o PM2."
        Start-Sleep -Seconds $esperaInicial
    }
} catch {
    Write-Warning "Nao foi possivel verificar o tempo desde o boot: $($_.Exception.Message)"
}

function TestarProcessoPm2Online {
    param([Parameter(Mandatory = $true)][string]$Nome)

    $pids = @(& $pm2.Source pid $Nome 2>$null)
    if ($LASTEXITCODE -ne 0) {
        return $false
    }

    foreach ($linha in $pids) {
        $pidEncontrado = 0
        if ([int]::TryParse(([string]$linha).Trim(), [ref]$pidEncontrado) -and $pidEncontrado -gt 0) {
            return $true
        }
    }

    return $false
}

function LimparLocksPainel {
    param([string]$Dados)
    if (!$Dados) { return }
    $auth = $env:WWEBJS_AUTH_PATH
    if (!$auth) {
        $auth = Join-Path $Dados '.wwebjs_auth'
        $arquivo = Join-Path $Dados '.wwebjs_auth-recuperacao.json'
        if (Test-Path -LiteralPath $arquivo -PathType Leaf) {
            $rec = Get-Content -LiteralPath $arquivo -Raw | ConvertFrom-Json
            if ($rec.perfil -match '^\.wwebjs_auth-[a-z0-9-]+$' -and
                ($rec.usarVersaoAtual -eq $true -or $rec.versaoWeb -match '^\d+(?:\.\d+)+$')) {
                $auth = Join-Path $Dados $rec.perfil
            }
        }
    }
    if (![IO.Path]::IsPathRooted($auth)) { $auth = Join-Path $PSScriptRoot $auth }
    . (Join-Path $PSScriptRoot 'config\perfil-whatsapp.ps1')
    LimparPerfilWhatsApp -Perfil (Join-Path $auth 'session-julianplay')
}

function IniciarProcessoPm2SeNecessario {
    param(
        [Parameter(Mandatory = $true)][string]$Nome,
        [Parameter(Mandatory = $true)][string]$ArquivoEcossistema
    )

    if (-not (Test-Path -LiteralPath $ArquivoEcossistema -PathType Leaf)) {
        throw "Arquivo de configuracao PM2 ausente: $ArquivoEcossistema"
    }

    # O dump salvo pelo deploy ja contem o DATA_DIR isolado de cada processo.
    # Reiniciar aqui logo apos o resurrect abre o WhatsApp duas vezes no boot e
    # pode invalidar a sessao local; so recria processos que nao foram restaurados.
    if (TestarProcessoPm2Online -Nome $Nome) {
        Write-Host "$Nome ja foi restaurado pelo PM2; mantendo a instancia ativa." -ForegroundColor DarkGray
        return $false
    }

    $porta = if ($ArquivoEcossistema -eq $ecossistemaPainel) { [int]$instalacao.port } else { [int]$master.port }
    if ($porta -gt 0 -and (Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object LocalPort -eq $porta)) {
        throw "Porta $porta ja ocupada. Inicio duplicado bloqueado."
    }
    if ($ArquivoEcossistema -eq $ecossistemaPainel) {
        try { LimparLocksPainel -Dados $instalacao.dataDir }
        catch { Write-Warning 'Locks preservados porque nao foi possivel confirmar o perfil livre.' }
    }

    & $pm2.Source start $ArquivoEcossistema --only $Nome --update-env
    if ($LASTEXITCODE -ne 0) {
        throw "Nao foi possivel iniciar o processo PM2 $Nome. Codigo $LASTEXITCODE."
    }

    return $true
}

# Uma execucao por instalacao, inclusive entre sessoes do Windows.
$diretorioTrava = Join-Path $PSScriptRoot '.tools'
[void][IO.Directory]::CreateDirectory($diretorioTrava)
$travaJulian = [IO.File]::Open((Join-Path $diretorioTrava 'supervisao.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
$configuracaoInstalacao = Join-Path $PSScriptRoot '.julian-play-install.json'
$ecossistemaPainel = Join-Path $PSScriptRoot 'ecosystem.config.js'
$alterouLista = $false

if (Test-Path -LiteralPath $configuracaoInstalacao -PathType Leaf) {
    $instalacao = Get-Content -LiteralPath $configuracaoInstalacao -Raw | ConvertFrom-Json
    $nomePainel = ([string]$instalacao.appName).Trim()

    # Restaurar o dump somente se nenhum painel ja estiver ativo.
    $ativosPm2 = @(& $pm2.Source pid $nomePainel 2>$null)
    if ($LASTEXITCODE -ne 0) { throw 'Consulta ao PM2 falhou.' }
    if ($nomePainel -eq 'julian-play-admin') { $ativosPm2 += @(& $pm2.Source pid julian-master 2>$null) }
    if ($LASTEXITCODE -ne 0) { throw 'Consulta ao PM2 falhou.' }
    if (!($ativosPm2 | Where-Object { ([string]$_).Trim() -match '^[1-9][0-9]*$' })) {
        if ($instalacao.port) {
            $portasBoot = @([int]$instalacao.port)
            if ($nomePainel -eq 'julian-play-admin') { $portasBoot += 9000 }
            if (Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object LocalPort -in $portasBoot) {
                throw 'Porta ja ocupada antes de restaurar PM2.'
            }
        }
        & $pm2.Source resurrect
        if ($LASTEXITCODE -ne 0) { throw 'Falha ao restaurar PM2.' }
    }
    if ($nomePainel) {
        if (IniciarProcessoPm2SeNecessario -Nome $nomePainel -ArquivoEcossistema $ecossistemaPainel) {
            $alterouLista = $true
        }
    }

    if ($nomePainel -eq 'julian-play-admin') {
        $configuracaoMaster = Join-Path $PSScriptRoot '.julian-master-install.json'
        $ecossistemaMaster = Join-Path $PSScriptRoot 'master\ecosystem.config.js'

        if (Test-Path -LiteralPath $configuracaoMaster -PathType Leaf) {
            $master = Get-Content -LiteralPath $configuracaoMaster -Raw | ConvertFrom-Json
            $nomeMaster = ([string]$master.appName).Trim()
            if (-not $nomeMaster) {
                $nomeMaster = 'julian-master'
            }

            if (IniciarProcessoPm2SeNecessario -Nome $nomeMaster -ArquivoEcossistema $ecossistemaMaster) {
                $alterouLista = $true
            }
        }
    }
}

if ($alterouLista) {
    & $pm2.Source save --force
    if ($LASTEXITCODE -ne 0) {
        throw "PM2 save terminou com codigo $LASTEXITCODE."
    }
}

} finally { $travaJulian.Dispose() }
