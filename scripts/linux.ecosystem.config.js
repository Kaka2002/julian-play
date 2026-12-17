'use strict';
if (process.platform !== 'linux' || process.cwd() !== '/opt/julian-play') throw Error('Somente Linux');
const admin = require('../ecosystem.config').apps[0];
const master = require('../master/ecosystem.config').apps[0];
const settings = require('../.julian-play-install.json');
const data = '/var/lib/julian-play';
// Limita o heap V8 de cada painel. Chromium tem limite de renderizadores no Linux.
admin.node_args = ['--max-old-space-size=256'];
master.node_args = ['--max-old-space-size=192'];
admin.max_memory_restart = '400M';
master.max_memory_restart = '300M';
const common = { TRUST_PROXY: '1', PANEL_COOKIE_SECURE: '1', TZ: 'America/Sao_Paulo' };
Object.assign(admin.env, common, {
    DB_PATH: data + '/admin/clientes.db',
    JULIAN_BIND_HOST: '127.0.0.1',
    PANEL_USER: settings.panelUser || '',
    PANEL_PASSWORD_HASH: settings.panelPasswordHash || '',
    WWEBJS_AUTH_PATH: '/home/julian/snap/chromium/common/whatsapp',
    PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH
});
Object.assign(master.env, common, {
    MASTER_CADDY_DIR: data + '/master/caddy',
    CADDY_EXE: '/usr/bin/false',
    CADDY_CONFIG: data + '/master/Caddyfile'
});
module.exports = { apps: [master, admin] };
