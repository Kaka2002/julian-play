#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
[[ $(uname -s) == Linux && $EUID == 0 && ${1:-} == --confirmar-linux ]] || exit 2
[[ $(uname -r) != *[Mm]icrosoft* && ! -e /proc/sys/fs/binfmt_misc/WSLInterop && ! -d /mnt/d/julian-play ]] || exit 2
source /etc/os-release
[[ $ID == ubuntu && $VERSION_ID =~ ^(22|24)\.04$ ]] || exit 2
case $(uname -m) in
    aarch64) arch=arm64 ;;
    x86_64) arch=x64 ;;
    *) exit 2 ;;
esac
cd /opt/julian-play
[[ $(pwd -P) == /opt/julian-play && -d .git && ! -e .julian-master-install.json && ! -e .julian-play-install.json ]] || exit 2
admin=${2:?dominio Admin}
master=${3:?dominio Mestre}
email=${4:?email Certbot}
[[ $admin != "$master" ]] || exit 2
for host in "$admin" "$master"; do
    [[ $host =~ ^([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$ ]] || exit 2
done
[[ ! -e /etc/nginx/sites-enabled/julian-play ]] || exit 2
umask 022
# Swap dedicado para VMs pequenas. Preserve qualquer swap existente.
if [[ ! -e /swapfile ]]; then
    install -m 600 /dev/null /swapfile
    if ! fallocate -l 4G /swapfile; then
        dd if=/dev/zero of=/swapfile bs=1M count=4096 status=none
    fi
    mkswap /swapfile
fi
[[ -f /swapfile && ! -L /swapfile && $(stat -c %s /swapfile) == 4294967296 ]] || { echo 'Swap existente diferente de 4 GiB; confira manualmente.' >&2; exit 1; }
chmod 600 /swapfile
if ! swapon --show=NAME --noheadings | grep -Fxq /swapfile; then
    swapon /swapfile
fi
if ! grep -Eq '^/swapfile[[:space:]]' /etc/fstab; then
    printf '/swapfile none swap sw 0 0\n' >> /etc/fstab
fi
printf 'vm.swappiness=10\n' > /etc/sysctl.d/99-julian-play-swap.conf
sysctl -p /etc/sysctl.d/99-julian-play-swap.conf
apt-get update
apt-get install -y ca-certificates curl git build-essential python3 sqlite3 nginx certbot python3-certbot-nginx snapd xz-utils
if [[ $(node -v 2>/dev/null || true) != v20.20.2 ]]; then
    tmp=$(mktemp -d)
    (
        cd "$tmp"
        dist=https://nodejs.org/dist/v20.20.2
        file=node-v20.20.2-linux-$arch.tar.xz
        curl -fsSLO "$dist/$file"
        curl -fsSLO "$dist/SHASUMS256.txt"
        grep -F "  $file" SHASUMS256.txt | sha256sum -c -
        tar -xJf "$file" -C /usr/local --strip-components=1
    )
fi
[[ $(node -v) == v20.20.2 && $(node -p process.arch) == "$arch" ]]
command -v pm2 >/dev/null || npm install -g pm2@6
if [[ ! -x /usr/bin/chromium && ! -x /usr/bin/chromium-browser && ! -x /snap/bin/chromium ]]; then
    systemctl enable --now snapd.socket
    snap wait system seed.loaded
    snap install chromium
fi
id julian >/dev/null 2>&1 || useradd --create-home --shell /bin/bash julian
[[ $(stat -c %U .) == julian ]] || { echo 'Clone como julian'; exit 1; }
install -d -o julian -g julian -m 700 /var/lib/julian-play /home/julian/snap/chromium/common/whatsapp
umask 077
runuser -u julian -- env PUPPETEER_SKIP_DOWNLOAD=true npm ci --omit=dev
if [[ -n ${5:-} ]]; then
    runuser -u julian -- node scripts/dados-linux.js importar "$5" "$admin" "$master" --confirmar-linux
else
    read -rsp 'Senha inicial do Mestre (12+ caracteres): ' senha
    echo
    read -rsp 'Senha inicial do Admin (12+ caracteres): ' painel
    echo
    printf '%s\n%s\n' "$senha" "$painel" | runuser -u julian -- node scripts/dados-linux.js novo - "$admin" "$master" --confirmar-linux
    unset senha painel
fi
umask 022
for pair in "$admin:10001" "$master:9000"; do
    cat <<EOF
server {
    listen 80;
    server_name ${pair%:*};
    client_max_body_size 30m;
    location / {
        proxy_pass http://127.0.0.1:${pair#*:};
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Real-IP \$remote_addr;
    }
}
EOF
done > /etc/nginx/sites-available/julian-play
ln -s /etc/nginx/sites-{available,enabled}/julian-play
nginx -t
systemctl enable --now nginx
systemctl reload nginx
certbot --nginx --redirect --non-interactive --agree-tos -m "$email" -d "$admin" -d "$master"
pm2 startup systemd -u julian --hp /home/julian
runuser -u julian -- bash scripts/iniciar-linux.sh --confirmar-linux
