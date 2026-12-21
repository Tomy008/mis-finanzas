// Actualiza VERSION en sw.js según el contenido. Correr antes de subir cambios: node pruebas/version.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), raiz = path.join(__dirname, '..'), sw = path.join(raiz, 'sw.js');
let t = fs.readFileSync(sw, 'utf8'); const h = crypto.createHash('sha256');
for (const f of eval(t.match(/const ARCHIVOS = (\[.*?\]);/)[1])) if (f !== './') h.update(fs.readFileSync(path.join(raiz, f)));
fs.writeFileSync(sw, t.replace(/const VERSION = '.*?'/, `const VERSION = '${h.digest('hex').slice(0, 12)}'`)); console.log('listo');
