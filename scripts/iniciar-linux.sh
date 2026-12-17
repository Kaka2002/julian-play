#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
[[ ${1:-} == --confirmar-linux && $(uname -s) == Linux && $(id -un) == julian && $(pwd -P) == /opt/julian-play && ! -e /proc/sys/fs/binfmt_misc/WSLInterop ]]
for bin in /snap/bin/chromium /usr/bin/chromium /usr/bin/chromium-browser; do
    if [[ -x $bin ]]; then export PUPPETEER_EXECUTABLE_PATH=$bin; break; fi
done
"${PUPPETEER_EXECUTABLE_PATH:?Chromium ausente}" --version
node -e "require('sqlite3')"
pm2 startOrRestart scripts/linux.ecosystem.config.js --update-env
for port in 10001 9000; do
    curl --max-time 4 --retry 30 --retry-delay 2 --retry-all-errors -fsS "http://127.0.0.1:$port/ready" |
        node -e "if(JSON.parse(require('fs').readFileSync(0)).ready!==true)process.exit(1)"
done
pm2 save
