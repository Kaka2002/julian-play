#requires -Version 5.1
param([switch]$Ensaio, [switch]$AutorizarCopia)
$ErrorActionPreference = 'Stop'
$restaurar = @'
#requires -RunAsAdministrator
param([switch]$Confirmar)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path .\CONCLUIDO)) { throw 'Snapshot incompleto' }
foreach ($item in (Get-Content .\hashes.json -Raw | ConvertFrom-Json)) {
    if ((Get-FileHash -LiteralPath $item.path).Hash -ne $item.hash) { throw 'Hash divergente' }
}
if (!$Confirmar) { Write-Host 'Integridade OK. Use -Confirmar com Linux desligado.'; return }
if ((Read-Host "Autoriza substituir o Windows ativo com Linux desligado? Digite RESTAURAR") -cne "RESTAURAR") { throw "Sem autorizacao" }
if ((node -v) -ne 'v20.20.2') { throw 'Use Node 20.20.2' }
$idRestore = [guid]::NewGuid().ToString('N')
foreach ($dir in 'julian-play','JulianPlayDados') {
    robocopy ".\$dir" "D:\$dir.$idRestore" /E /SL /SJ /R:1 /W:1 /NFL /NDL
    if ($LASTEXITCODE -ge 8) { throw 'Erro na copia de restauracao' }
}
Push-Location "D:\julian-play.$idRestore"
$env:PUPPETEER_SKIP_DOWNLOAD='true'
npm.cmd ci
if ($LASTEXITCODE) { throw 'Falha nas dependencias' }
Pop-Location
$apps = pm2.cmd jlist | node -e "console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0,'utf8')).filter(p=>p.name!=='pm2-logrotate').map(p=>({name:p.name,pid:p.pid,pm2_env:{status:p.pm2_env.status}}))))" | ConvertFrom-Json
if ($LASTEXITCODE -or ($apps | Where-Object { $_.name -notin 'julian-master','julian-play-admin' })) { throw "Confira PM2 $LASTEXITCODE $($apps.Count)" }
foreach ($app in $apps) {
    pm2.cmd delete $app.name
    if ($LASTEXITCODE) { throw 'Falha na parada' }
}
if (Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 9000,10001) { throw 'Portas ocupadas' }
foreach ($dir in 'julian-play','JulianPlayDados') {
    if (Test-Path "D:\$dir") { Rename-Item "D:\$dir" "$dir.anterior.$idRestore" }
    Rename-Item "D:\$dir.$idRestore" $dir
}
$homePm = if ($env:PM2_HOME) { $env:PM2_HOME } else { "$HOME\.pm2" }
Copy-Item .\dump.pm2 "$homePm\dump.pm2" -Force
pm2.cmd resurrect
if ($LASTEXITCODE) { throw 'Falha no resurrect' }
foreach ($port in 9000,10001) {
    for ($i=0; $i -lt 60; $i++) {
        try { Invoke-WebRequest "http://127.0.0.1:$port/ready" -UseBasicParsing -TimeoutSec 3 | Out-Null; break }
        catch { Start-Sleep 2 }
    }
    if ($i -eq 60) { throw "Sem prontidao em $port" }
}
'@
if ($Ensaio) { return $restaurar }
if (!$AutorizarCopia -or (Read-Host "Autorizacao explicita para criar apenas a copia VSS? Digite COPIAR") -cne "COPIAR") { throw "Sem autorizacao" }
if ($env:OS -ne "Windows_NT") { throw "Somente Windows" }
if ($PSVersionTable.PSEdition -ne "Desktop") { throw "Use Windows PowerShell 5.1" }
[Diagnostics.Process]::GetCurrentProcess().PriorityClass = "Idle"
if (!([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))) { throw 'Execute como Administrador' }
$dest = 'D:\JulianPlayBackupPreLinux'
New-Item -Path $dest -ItemType Directory | Out-Null
icacls $dest /inheritance:r /grant:r "*$([Security.Principal.WindowsIdentity]::GetCurrent().User.Value):(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
if ($LASTEXITCODE) { throw 'Falha ACL' }
try {
    Set-Location $dest
    $env:NODE_PATH = Join-Path (Split-Path $PSScriptRoot) "node_modules"
    node -e "require('sqlite3')"
    if ($LASTEXITCODE) { throw "Instale as dependencias no clone isolado" }
    $homePm = if ($env:PM2_HOME) { $env:PM2_HOME } else { "$HOME\.pm2" }
    Copy-Item "$homePm\dump.pm2" $dest
    node -e "const p=JSON.parse(require('fs').readFileSync(process.argv[1]));if(p.length!==2||!['julian-master','julian-play-admin'].every(n=>p.some(a=>a.name===n)))process.exit(1)" "$dest\dump.pm2"
    if ($LASTEXITCODE) { throw "Dump PM2 ausente ou inesperado" }
    'VSS' | Set-Content "$dest\estado.txt"
    $shadow = ([wmiclass]'Win32_ShadowCopy').Create('D:\','ClientAccessible')
    if ($shadow.ReturnValue) { throw "Falha VSS $($shadow.ReturnValue)" }
    $copy = Get-WmiObject Win32_ShadowCopy -Filter "ID='$($shadow.ShadowID)'"
    try {
        cmd.exe /c mklink /d "$dest\volume" "$($copy.DeviceObject)\" | Out-Null
        if ($LASTEXITCODE) { throw 'Falha no caminho VSS' }
        foreach ($dir in 'julian-play','JulianPlayDados') {
            $dir | Set-Content "$dest\estado.txt"
            robocopy "$dest\volume\$dir" "$dest\$dir" /E /SL /SJ /R:1 /W:1 /MT:1 /NFL /NDL /NP /XD node_modules "$dest\volume\julian-play\.tools\temp" /LOG+:"$dest\copia.log"
            if ($LASTEXITCODE -ge 8) { throw "Falha ao copiar $dir" }
        }
    } finally {
        if ([IO.Directory]::Exists("$dest\volume")) { [IO.Directory]::Delete("$dest\volume") }
        $copy.Delete()
    }
    'Checkpoint' | Set-Content "$dest\estado.txt"
    @'
const fs=require("fs"), path=require("path"), sqlite=require("sqlite3");
function* bancos(dir) {
    for(const f of fs.readdirSync(dir,{withFileTypes:true})) {
        const p=path.join(dir,f.name);
        if(f.isSymbolicLink())throw Error("Link recusado");
        if(!fs.realpathSync(p).startsWith("D:\\JulianPlayBackupPreLinux\\"))throw Error("Fora da copia");
        if(f.isDirectory() && (dir==="D:\\JulianPlayBackupPreLinux\\JulianPlayDados" || path.basename(dir)==="clientes")) yield* bancos(p);
        if(f.isFile() && /\.(db|sqlite|sqlite3)$/i.test(f.name)) yield p;
    }
}
(async()=>{
    for(const dir of ["D:\\JulianPlayBackupPreLinux\\JulianPlayDados","D:\\JulianPlayBackupPreLinux\\julian-play"])
        for(const file of bancos(dir)) await new Promise((ok,fail)=>{
            const db=new sqlite.Database(file,sqlite.OPEN_READWRITE,e=>{
                if(e)return fail(e);
                db.configure("busyTimeout",10000);
                db.get("PRAGMA wal_checkpoint(TRUNCATE)",(err,row)=>db.close(closeErr=>{
                    if(err||closeErr||row.busy||row.log!==row.checkpointed)fail(err||closeErr||Error(JSON.stringify(row)));
                    else ok();
                }));
            });
        });
})().catch(e=>{fs.writeFileSync("D:/JulianPlayBackupPreLinux/checkpoint.log",e.code||e.message);process.exitCode=1});
'@ | node
    if ($LASTEXITCODE) { throw 'Checkpoint incompleto' }
    'Verificando' | Set-Content "$dest\estado.txt"
    $restaurar | Set-Content "$dest\RESTAURAR-WINDOWS.ps1" -Encoding UTF8
    Push-Location $dest
    try {
        $files = @('dump.pm2','julian-play\.julian-play-install.json','julian-play\.julian-master-install.json','JulianPlayDados\admin\clientes.db','JulianPlayDados\master\master.db','julian-play\package-lock.json')
        $files | ForEach-Object { @{path=$_;hash=(Get-FileHash -LiteralPath $_).Hash} } | ConvertTo-Json | Set-Content hashes.json
        Get-Date -Format o | Set-Content CONCLUIDO
    } finally { Pop-Location }
} catch {
    $_ | Out-String | Set-Content "$dest\erro.txt"
    throw
}
