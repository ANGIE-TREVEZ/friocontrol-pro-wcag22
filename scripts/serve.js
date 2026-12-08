/* Servidor estático mínimo para el prototipo.
   - Sirve EXCLUSIVAMENTE la carpeta public/ (nada de tests, informes, node_modules ni configuración).
   - Bloquea archivos ocultos y rutas que intenten salir de public/ (path traversal).
   - Puerto por defecto 8080 (variable PORT para cambiarlo). */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', 'public');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, ...SECURITY_HEADERS });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Método no permitido');
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(res, 400, 'Solicitud no válida');
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  // Rechaza segmentos ocultos (.git, .env, etc.)
  if (pathname.split('/').some((seg) => seg.startsWith('.'))) return send(res, 404, 'No encontrado');

  const file = path.resolve(ROOT, '.' + pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'Prohibido');

  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return send(res, 404, '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Página no encontrada — FríoControl Pro</title><h1>Página no encontrada</h1><p><a href="/">Volver al inicio de sesión</a></p></html>', 'text/html; charset=utf-8');
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Cache-Control': 'no-cache', ...SECURITY_HEADERS });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`FríoControl Pro disponible en http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
  console.log(`Sirviendo únicamente: ${ROOT}`);
});
