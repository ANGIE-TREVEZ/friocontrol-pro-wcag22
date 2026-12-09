/* Verifica el túnel de ngrok activo y genera la evidencia del despliegue.
   Requiere: servidor en :8080 y `ngrok http 8080` en ejecución (API local en :4040).
   - Obtiene la URL pública HTTPS real desde la API local de ngrok.
   - Comprueba que responde (HTTP 200) y que sirve FríoControl Pro.
   - Comprueba que NO expone archivos privados (package.json, .git, tests).
   - Captura el prototipo cargado por la URL pública y el inspector de ngrok.
   - Registra la URL y la fecha de verificación en informes/datos-informe.json.
   Uso: node scripts/ngrok-evidence.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const EV = path.join(ROOT, 'evidencias');
const SKIP = { 'ngrok-skip-browser-warning': '1' };

(async () => {
  const api = await fetch('http://127.0.0.1:4040/api/tunnels').then((r) => r.json());
  const tunnel = api.tunnels.find((t) => t.public_url.startsWith('https://') && /:8080$/.test(t.config.addr));
  if (!tunnel) throw new Error('No hay un túnel HTTPS hacia el puerto 8080.');
  const url = tunnel.public_url.replace(/\/$/, '');
  console.log('URL pública:', url);

  const home = await fetch(url + '/', { headers: SKIP });
  const body = await home.text();
  if (home.status !== 200 || !body.includes('FríoControl Pro')) throw new Error(`Respuesta inesperada: ${home.status}`);
  const privados = {};
  for (const p of ['/package.json', '/.git/config', '/tests/helpers.js', '/../package.json', '/informes/datos-informe.json']) {
    privados[p] = (await fetch(url + p, { headers: SKIP })).status;
  }
  console.log('Rutas privadas (deben ser 404/403):', privados);
  if (Object.values(privados).some((s) => s === 200)) throw new Error('Se expone un archivo privado.');

  const verificado = new Date();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: SKIP, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(url + '/');
  const shot = await page.screenshot();
  await page.getByLabel('Correo electrónico').fill('tecnico@friocontrol.demo');
  await page.locator('#password').fill('Demo2026!');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.waitForURL(/dashboard\.html$/);
  await page.waitForTimeout(600);
  const shotDash = await page.screenshot();

  // Las cinco vistas deben cargar por la URL pública (con la sesión de demostración iniciada).
  const vistas = { 'index.html': null, 'dashboard.html': null, 'clientes.html': null, 'servicios.html': null, 'historial.html': null };
  for (const v of Object.keys(vistas)) {
    if (v === 'index.html') { vistas[v] = (await fetch(url + '/index.html', { headers: SKIP })).status; continue; }
    const r = await page.goto(`${url}/${v}`);
    await page.waitForLoadState('networkidle');
    const h1 = await page.locator('h1').first().textContent();
    vistas[v] = `${r.status()} · «${h1.trim()}»`;
  }
  console.log('Vistas por la URL pública:', vistas);
  await page.goto(url + '/dashboard.html');

  // Composición: la captura real del navegador con una barra que indica la URL realmente visitada.
  const b64 = (buf) => 'data:image/png;base64,' + buf.toString('base64');
  const composed = await browser.newPage({ viewport: { width: 1480, height: 1060 } });
  await composed.setContent(`<!DOCTYPE html><html lang="es"><meta charset="utf-8"><body style="margin:0;font-family:system-ui,sans-serif;background:#e2e8f0">
    <div style="background:#1e293b;color:#fff;padding:12px 20px;display:flex;gap:16px;align-items:center">
      <span style="background:#334155;border-radius:999px;padding:8px 16px;font-family:monospace;font-size:16px;flex:1">🔒 ${url}/</span>
      <span style="font-size:14px">HTTP ${home.status} · verificado el ${verificado.toLocaleString('es')}</span>
    </div>
    <div style="padding:10px 20px"><img src="${b64(shot)}" style="width:100%;border:1px solid #94a3b8;display:block"></div>
    <p style="margin:0 20px 10px;font-size:13px;color:#334155">Captura real (Playwright) del prototipo cargado a través del túnel HTTPS de ngrok hacia el servidor local en el puerto 8080.</p>
  </body></html>`);
  await composed.screenshot({ path: path.join(EV, '39-despliegue-ngrok.png'), fullPage: true });
  fs.writeFileSync(path.join(EV, '40-despliegue-ngrok-panel.png'), shotDash);

  // Inspector web local de ngrok (muestra el túnel y las peticiones recibidas)
  try {
    const insp = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await insp.goto('http://127.0.0.1:4040/inspect/http', { timeout: 10000 });
    await insp.waitForTimeout(1500);
    // No se guarda: el inspector muestra la IP pública del equipo (dato personal).
    void insp;
  } catch (e) {
    console.log('Inspector no capturado:', e.message);
  }
  await browser.close();

  const datosPath = path.join(ROOT, 'informes', 'datos-informe.json');
  const datos = JSON.parse(fs.readFileSync(datosPath, 'utf8'));
  datos.ngrokUrl = url + '/';
  datos.ngrokVerificado = verificado.toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' });
  fs.writeFileSync(datosPath, JSON.stringify(datos, null, 2) + '\n');
  console.log('Evidencias: 39-despliegue-ngrok.png, 40-despliegue-ngrok-panel.png');
})().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
