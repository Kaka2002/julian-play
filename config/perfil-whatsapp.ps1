param([string]$Sessao, [int]$ProcessoPai)

function ObterChromePerfil {
    param([string]$Perfil)
    $filtro = "Name='chrome.exe' OR Name='chromium.exe' OR Name='chrome-headless-shell.exe'"
    foreach ($item in Get-CimInstance Win32_Process -Filter $filtro -ErrorAction Stop) {
        if (-not $item.CommandLine) { throw 'Chrome sem linha de comando verificavel.' }
        $padrao = '(?:^|\s)(?:"--user-data-dir=([^"]+)"|--user-data-dir(?:=|\s+)(?:"([^"]+)"|([^\s"]+)))(?=\s|$)'
        if ($item.CommandLine -match $padrao) {
            $dir = "$($Matches[1])$($Matches[2])$($Matches[3])"
            if ([IO.Path]::GetFullPath($dir).TrimEnd('\') -eq $Perfil) { $item }
        }
    }
}

function LimparPerfilWhatsApp {
    param([string]$Perfil, [int]$Pai = 0)
    $Perfil = [IO.Path]::GetFullPath($Perfil).TrimEnd('\')
    if ([IO.Path]::GetFileName($Perfil) -ne 'session-julianplay') { throw 'Perfil invalido.' }
    if (-not (Test-Path -LiteralPath $Perfil -PathType Container)) { return }
    foreach ($pasta in @($Perfil, (Split-Path -Parent $Perfil))) {
        if ((Get-Item -LiteralPath $pasta -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
            throw 'Perfil redirecionado.'
        }
    }
    $ativos = @(ObterChromePerfil $Perfil)
    if ($ativos.Count -and !$Pai) { return }
    foreach ($chrome in $ativos) {
        if ($chrome.ParentProcessId -ne $Pai) { continue }
        # Revalidar PID e criacao antes de encerrar somente o filho desta instancia.
        $alvo = Get-Process -Id $chrome.ProcessId -ErrorAction SilentlyContinue
        if ($alvo -and [Math]::Abs(($alvo.StartTime - $chrome.CreationDate).TotalMilliseconds) -lt 1) {
            Stop-Process -InputObject $alvo -Force -ErrorAction Stop
            if (!$alvo.WaitForExit(3000)) { throw 'Chrome ainda ativo.' }
        }
    }
    if (@(ObterChromePerfil $Perfil).Count) { throw 'Perfil ainda ocupado.' }
    foreach ($nome in 'SingletonLock','SingletonCookie','SingletonSocket') {
        $arquivo = Join-Path $Perfil $nome
        if (Test-Path -LiteralPath $arquivo -PathType Leaf) {
            Remove-Item -LiteralPath $arquivo -Force -ErrorAction Stop
        }
    }
}

if ($Sessao) {
    $ErrorActionPreference = 'Stop'
    LimparPerfilWhatsApp -Perfil $Sessao -Pai $ProcessoPai
}
