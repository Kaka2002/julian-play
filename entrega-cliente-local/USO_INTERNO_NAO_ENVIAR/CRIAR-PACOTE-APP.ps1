param(
    [string]$Destino = (Join-Path (Split-Path -Parent $PSScriptRoot) 'ENVIAR_AO_CLIENTE\julian-play-app.zip')
)

$ErrorActionPreference = 'Stop'
$raizProjeto = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$temporario = Join-Path $env:TEMP ("julian-play-app-{0}" -f ([guid]::NewGuid().ToString('N')))

& (Join-Path $PSScriptRoot 'COMPILAR-INSTALADOR.ps1')

function DeveIgnorarCaminho($item) {
    $nome = $item.Name
    $relativo = $item.FullName.Substring($raizProjeto.Length).TrimStart('\', '/')
    $partes = $relativo -split '[\\/]'
    $pastasIgnoradas = @(
        '.git',
        'node_modules',
        'test-results',
        'playwright-report',
        'outputs',
        '.wwebjs_auth',
        '.wwebjs_auth_backup',
        '.wwebjs_cache',
        '.wwebjs_cache_backup',
        'backups',
        'entrega-cliente-local',
        '.agents',
        '.codex',
        '.tools',
        '.julian-master-install.json',
        'data'
    )

    foreach ($parte in $partes) {
        if ($pastasIgnoradas -contains $parte) { return $true }
        if ($parte -like '.baileys_auth*') { return $true }
        if ($parte -like '.wwebjs_auth*') { return $true }
        if ($parte -like '.wwebjs_cache*') { return $true }
    }

    if ($nome -like '*.zip' -or $nome -like '*.zip.sha256') { return $true }
    if ($nome -like '.env*') { return $true }
    if ($nome -like 'ambiente-seguro*.json') { return $true }
    if ($nome -like '*private*key*.pem') { return $true }
    if ($relativo -match '^database[\\/]conversas\.json$') { return $true }

    if ($nome -match '-(wal|shm|journal)$') { return $true }
    if ($nome -like '*.db') { return $true }
    if ($nome -like '*.sqlite') { return $true }
    if ($nome -like '*.sqlite3') { return $true }
    if ($nome -like '*.log') { return $true }
    if ($nome -like '.julian-*-install.json') { return $true }
    if ($nome -like '.lume-whatsapp*') { return $true }
    if ($nome -in @('AGENTS.md', 'CONTEXTO-PARA-CODEX.md', 'AUDITORIA-MELHORIAS.md')) { return $true }

    return $false
}

New-Item -ItemType Directory -Path $temporario -Force | Out-Null

Get-ChildItem -LiteralPath $raizProjeto -Force -Recurse | ForEach-Object {
    if (DeveIgnorarCaminho $_) { return }

    $relativo = $_.FullName.Substring($raizProjeto.Length).TrimStart('\', '/')
    $destinoItem = Join-Path $temporario $relativo

    if ($_.PSIsContainer) {
        New-Item -ItemType Directory -Path $destinoItem -Force | Out-Null
        return
    }

    New-Item -ItemType Directory -Path (Split-Path -Parent $destinoItem) -Force | Out-Null
    Copy-Item -LiteralPath $_.FullName -Destination $destinoItem -Force
}

$configMestre = Join-Path $raizProjeto '.julian-master-install.json'
if (Test-Path -LiteralPath $configMestre) {
    try {
        $dadosMestre = Get-Content -LiteralPath $configMestre -Raw | ConvertFrom-Json
        if ($dadosMestre.licensePublicKey) {
            $pastaConfigPacote = Join-Path $temporario 'config'
            New-Item -ItemType Directory -Path $pastaConfigPacote -Force | Out-Null
            [IO.File]::WriteAllText(
                (Join-Path $pastaConfigPacote 'license-public-key.pem'),
                [string]$dadosMestre.licensePublicKey,
                (New-Object Text.UTF8Encoding($false))
            )
        }
    } catch {
        Write-Warning 'Nao foi possivel incluir a chave publica de licenca no pacote.'
    }
}
$chavePublica = Join-Path $raizProjeto 'config\license-public-key.pem'
if (Test-Path -LiteralPath $chavePublica) { Copy-Item -LiteralPath $chavePublica -Destination (Join-Path (Split-Path -Parent $Destino) 'license-public-key.pem') -Force }
$verificador = Join-Path $raizProjeto 'scripts\verificar-manifesto-pacote.js'
if (Test-Path -LiteralPath $verificador) { Copy-Item -LiteralPath $verificador -Destination (Join-Path (Split-Path -Parent $Destino) 'verificar-manifesto-pacote.js') -Force }

if (Test-Path -LiteralPath $Destino) {
    Remove-Item -LiteralPath $Destino -Force
}

New-Item -ItemType Directory -Path (Split-Path -Parent $Destino) -Force | Out-Null
Compress-Archive -Path (Join-Path $temporario '*') -DestinationPath $Destino -Force
$hash = (Get-FileHash -LiteralPath $Destino -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$Destino.sha256", "$hash  $([IO.Path]::GetFileName($Destino))`r`n", (New-Object Text.UTF8Encoding($false)))
& node (Join-Path $raizProjeto 'scripts\gerar-manifesto-pacote.js') $Destino
if ($LASTEXITCODE -ne 0) { Write-Warning 'Manifesto nao assinado: configure LICENSE_PRIVATE_KEY no Painel Mestre antes da distribuicao.' }
$tempBaseVerificado = [IO.Path]::GetFullPath($env:TEMP).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$tempAlvoVerificado = [IO.Path]::GetFullPath($temporario)
if (-not $tempAlvoVerificado.StartsWith($tempBaseVerificado, [StringComparison]::OrdinalIgnoreCase) -or (Split-Path -Leaf $tempAlvoVerificado) -notlike 'julian-play-app-*') { throw 'Diretorio temporario fora do destino esperado.' }
Remove-Item -LiteralPath $temporario -Recurse -Force

Write-Host "Pacote criado: $Destino" -ForegroundColor Green
Write-Host "SHA-256: $hash" -ForegroundColor Green
Write-Host 'Envie ao cliente somente a pasta ENVIAR_AO_CLIENTE.' -ForegroundColor Yellow
