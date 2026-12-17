#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
[[ $(uname -s) == Linux && $(id -un) == julian && ${1:-} == --confirmar-linux ]]
[[ $(uname -r) != *[Mm]icrosoft* && ! -e /proc/sys/fs/binfmt_misc/WSLInterop && ! -d /mnt/d/julian-play ]]
cd /opt/julian-play
[[ $(pwd -P) == /opt/julian-play && $(node -v) == v20.20.2 ]]
exec 9>/var/lib/julian-play/update.lock
flock -n 9
[[ $(git branch --show-current) == main && -z $(git status --porcelain) ]]
git fetch origin main
git merge-base --is-ancestor HEAD origin/main
backup=$(mktemp -d /var/lib/julian-play/rollback.XXXXXXXX)
git rev-parse HEAD > "$backup/commit"
cp .julian-{master,play}-install.json "$backup/"
export PUPPETEER_SKIP_DOWNLOAD=true
pm2 stop julian-play-admin julian-master
trap 'echo "Falha. Confira PM2 e restaure a partir de $backup antes de prosseguir." >&2' ERR
pm2 jlist | node -e "
const apps=JSON.parse(require('fs').readFileSync(0));
for(const name of ['julian-play-admin','julian-master']) {
    const p=apps.filter(a=>a.name===name);
    if(p.length!==1 || p[0].pm2_env.status!=='stopped')process.exit(1)
}"
for db in admin/clientes.db master/master.db; do
    src=/var/lib/julian-play/$db
    [[ -s $src ]] || exit 1
    checkpoint=$(sqlite3 -bail "$src" 'PRAGMA wal_checkpoint(TRUNCATE)')
    [[ $checkpoint == '0|0|0' || $checkpoint == '0|-1|-1' ]] || exit 1
    sqlite3 -bail "$src" ".backup '$backup/${db#*/}'"
    [[ $(sqlite3 -readonly "$backup/${db#*/}" 'PRAGMA integrity_check') == ok ]] || exit 1
done
cp -a /var/lib/julian-play/{admin,master} "$backup/"
git pull --ff-only origin main
npm ci --omit=dev
bash scripts/iniciar-linux.sh --confirmar-linux
