const fs = require('node:fs');

module.exports = function detectarChromiumLinux(existe = fs.existsSync) {
    return ['/snap/bin/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existe);
};
