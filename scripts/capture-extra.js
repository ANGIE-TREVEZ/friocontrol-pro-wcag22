/* Genera evidencias complementarias a partir de resultados reales:
   - evidencias/axe-resumen.html  (resumen de test-results/axe/*.json)
   - evidencias/pruebas-resumen.html (resumen de test-results/resultados.json)
   - capturas PNG de: análisis de contraste, resumen axe, resumen de pruebas,
     informe HTML de Playwright y, si existe, informe de Lighthouse.
   Uso: node scripts/capture-extra.js  (después de npm test y npm run contrast) */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const EV = path.join(ROOT, 'evidencias');
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const css = `body{font-family:system-ui,sans-serif;margin:24px;color:#0f1b2d}h1{font-size:22px;margin:0 0 6px}p{color:#475569;margin:0 0 12px}
table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #d3dce8;padding:5px 8px;text-align:left}th{background:#eaf1f9}
.ok{color:#166534;font-weight:700}.ko{color:#b42318;font-weight:700}.kpi{display:flex;gap:12px;margin:12px 0}.kpi div{border:1px solid #d3dce8;border-radius:8px;padding:10px 14px}.kpi strong{display:block;font-size:22px}`;

function axeSummary() {
  const dir = path.join(ROOT, 'test-results', 'axe');
  if (!fs.existsSync(dir)) return null;
  const items = fs.readdirSync(dir).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const totalV = items.reduce((n, i) => n + i.violaciones.length, 0);
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Resumen axe-core — FríoControl Pro</title><style>${css}</style></head><body>
<h1>Auditoría automatizada con axe-core ${esc(items[0].axe)}</h1>
<p>Etiquetas: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice. Generado a partir de test-results/axe/*.json (${new Date().toLocaleString('es')}).</p>
<div class="kpi"><div>Estados auditados<strong>${items.length}</strong></div><div>Violaciones<strong>${totalV}</strong></div><div>Comprobaciones superadas (suma)<strong>${items.reduce((n, i) => n + i.aprobadas, 0)}</strong></div><div>Revisión manual sugerida<strong>${items.reduce((n, i) => n + i.incompletas.length, 0)}</strong></div></div>
<table><thead><tr><th>Estado auditado</th><th>Ruta</th><th>Reglas superadas</th><th>Violaciones</th><th>Incompletas</th></tr></thead><tbody>
${items.map((i) => `<tr><td>${esc(i.estado)}</td><td>${esc(new URL(i.url).pathname)}</td><td>${i.aprobadas}</td><td class="${i.violaciones.length ? 'ko' : 'ok'}">${i.violaciones.length}</td><td>${i.incompletas.length}</td></tr>`).join('\n')}
</tbody></table></body></html>`;
  fs.writeFileSync(path.join(EV, 'axe-resumen.html'), html);
  return { estados: items.length, violaciones: totalV, aprobadas: items.reduce((n, i) => n + i.aprobadas, 0), incompletas: items.reduce((n, i) => n + i.incompletas.length, 0), version: items[0].axe };
}

function testsSummary() {
  const file = path.join(ROOT, 'test-results', 'resultados.json');
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = [];
  const walk = (suite, prefix) => {
    for (const s of suite.suites || []) walk(s, s.title.endsWith('.js') ? s.title : (prefix ? `${prefix} › ${s.title}` : s.title));
    for (const spec of suite.specs || []) {
      for (const t of spec.tests) {
        const r = t.results[t.results.length - 1];
        rows.push({ file: suite.file || prefix, title: spec.title, status: r.status, ms: r.duration });
      }
    }
  };
  for (const s of data.suites) walk(s, s.title);
  const passed = rows.filter((r) => r.status === 'passed').length;
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Resultados de pruebas — FríoControl Pro</title><style>${css} td,th{font-size:12px;padding:3px 6px}</style></head><body>
<h1>Resultados de pruebas automatizadas (Playwright ${esc(data.config.version)})</h1>
<p>Proyecto chromium, viewport 1440×900 salvo pruebas responsivas. Ejecutado el ${new Date(data.stats.startTime).toLocaleString('es')} · duración ${(data.stats.duration / 1000).toFixed(1)} s.</p>
<div class="kpi"><div>Pruebas<strong>${rows.length}</strong></div><div>Aprobadas<strong class="ok">${passed}</strong></div><div>Fallidas<strong class="${rows.length - passed ? 'ko' : 'ok'}">${rows.length - passed}</strong></div></div>
<table><thead><tr><th>Archivo</th><th>Prueba</th><th>Resultado</th><th>ms</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${esc(path.basename(r.file || ''))}</td><td>${esc(r.title)}</td><td class="${r.status === 'passed' ? 'ok' : 'ko'}">${r.status === 'passed' ? '✔ aprobada' : '✘ ' + esc(r.status)}</td><td>${r.ms}</td></tr>`).join('\n')}
</tbody></table></body></html>`;
  fs.writeFileSync(path.join(EV, 'pruebas-resumen.html'), html);
  return { total: rows.length, aprobadas: passed, fallidas: rows.length - passed, duracion: data.stats.duration, version: data.config.version, inicio: data.stats.startTime, filas: rows };
}

function lighthouseSummary() {
  const dir = path.join(ROOT, 'informes', 'lighthouse');
  if (!fs.existsSync(dir)) return null;
  const out = {};
  for (const n of ['login', 'dashboard', 'clientes', 'servicios', 'historial']) {
    const f = path.join(dir, `${n}.report.json`);
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    out[n] = {
      url: j.finalDisplayedUrl,
      version: j.lighthouseVersion,
      fecha: j.fetchTime,
      puntuaciones: Object.fromEntries(Object.entries(j.categories).map(([k, v]) => [k, v.score === null ? null : Math.round(v.score * 100)])),
      fallidas: Object.values(j.audits).filter((a) => a.scoreDisplayMode === 'binary' && a.score === 0).map((a) => a.id)
    };
  }
  return Object.keys(out).length ? out : null;
}

(async () => {
  fs.mkdirSync(EV, { recursive: true });
  const summary = { axe: axeSummary(), pruebas: testsSummary(), lighthouse: lighthouseSummary() };
  fs.writeFileSync(path.join(ROOT, 'informes', 'resumen-resultados.json'), JSON.stringify(summary, null, 2));

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const cap = async (file, out, opts = {}) => {
    if (!fs.existsSync(file)) return console.log('omitido:', path.relative(ROOT, file));
    await page.goto('file://' + file);
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(EV, out), ...opts });
    console.log('captura:', out);
  };
  await cap(path.join(EV, 'contraste.html'), '34-analisis-contraste.png', { fullPage: true });
  await cap(path.join(EV, 'axe-resumen.html'), '35-axe-resumen.png', { fullPage: true });
  await cap(path.join(EV, 'pruebas-resumen.html'), '36-resultados-pruebas.png', { fullPage: true });
  await cap(path.join(ROOT, 'playwright-report', 'index.html'), '37-informe-playwright.png');
  await cap(path.join(ROOT, 'informes', 'lighthouse', 'clientes.report.html'), '38-lighthouse-clientes.png');
  await browser.close();
  console.log(JSON.stringify({ axe: summary.axe, pruebas: summary.pruebas && { total: summary.pruebas.total, aprobadas: summary.pruebas.aprobadas } }, null, 1));
})();
