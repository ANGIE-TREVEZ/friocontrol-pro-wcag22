/* Cálculo de relaciones de contraste WCAG 2.x a partir de los tokens reales
   de public/assets/css/tokens.css, para los temas claro y oscuro.
   Uso: node scripts/contrast.js  → genera informes/Contraste.md y evidencias/contraste.html */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CSS = fs.readFileSync(path.join(ROOT, 'public/assets/css/tokens.css'), 'utf8');

function parseBlock(selectorRegex) {
  const m = CSS.match(selectorRegex);
  if (!m) throw new Error('Bloque de tema no encontrado');
  const vars = {};
  for (const [, name, value] of m[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)) vars[name] = value.toLowerCase();
  return vars;
}

const THEMES = {
  claro: parseBlock(/:root\[data-theme="light"\]\s*\{([\s\S]*?)\n\}/),
  oscuro: parseBlock(/:root\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)
};

function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// [descripción, primer plano, fondo, mínimo exigido, criterio]
const PAIRS = [
  ['Texto principal sobre fondo de página', 'color-text', 'color-bg', 4.5, '1.4.3'],
  ['Texto principal sobre tarjetas', 'color-text', 'color-surface', 4.5, '1.4.3'],
  ['Texto principal sobre superficie secundaria', 'color-text', 'color-surface-2', 4.5, '1.4.3'],
  ['Texto secundario sobre fondo de página', 'color-text-muted', 'color-bg', 4.5, '1.4.3'],
  ['Texto secundario sobre tarjetas', 'color-text-muted', 'color-surface', 4.5, '1.4.3'],
  ['Texto secundario sobre superficie secundaria', 'color-text-muted', 'color-surface-2', 4.5, '1.4.3'],
  ['Enlaces sobre tarjetas', 'color-link', 'color-surface', 4.5, '1.4.3'],
  ['Enlaces sobre fondo de página', 'color-link', 'color-bg', 4.5, '1.4.3'],
  ['Texto de botón principal', 'color-on-primary', 'color-primary', 4.5, '1.4.3'],
  ['Texto de botón principal (hover)', 'color-on-primary', 'color-primary-hover', 4.5, '1.4.3'],
  ['Texto del menú lateral', 'color-sidebar-text', 'color-sidebar', 4.5, '1.4.3'],
  ['Texto atenuado del menú lateral', 'color-sidebar-muted', 'color-sidebar', 4.5, '1.4.3'],
  ['Estado «Completado» / aviso de éxito', 'color-success', 'color-success-bg', 4.5, '1.4.3'],
  ['Estado «Pendiente» / aviso de atención', 'color-warning', 'color-warning-bg', 4.5, '1.4.3'],
  ['Mensajes de error sobre su fondo', 'color-danger', 'color-danger-bg', 4.5, '1.4.3'],
  ['Mensajes de error junto a campos', 'color-danger', 'color-surface', 4.5, '1.4.3'],
  ['Aviso informativo', 'color-info', 'color-info-bg', 4.5, '1.4.3'],
  ['Estado «En proceso»', 'color-progress', 'color-progress-bg', 4.5, '1.4.3'],
  ['Estado «Cancelado»', 'color-neutral', 'color-neutral-bg', 4.5, '1.4.3'],
  ['Borde de campos de formulario vs. tarjeta', 'color-border-strong', 'color-surface', 3, '1.4.11'],
  ['Borde de campos de formulario vs. fondo', 'color-border-strong', 'color-bg', 3, '1.4.11'],
  ['Indicador de foco vs. fondo de página', 'color-focus', 'color-bg', 3, '1.4.11 / 2.4.7'],
  ['Indicador de foco vs. tarjeta', 'color-focus', 'color-surface', 3, '1.4.11 / 2.4.7'],
  ['Botón principal vs. tarjeta', 'color-primary', 'color-surface', 3, '1.4.11'],
  ['Borde de botón «Eliminar» vs. tarjeta', 'color-danger', 'color-surface', 3, '1.4.11']
];

function compute() {
  const rows = [];
  for (const [tema, vars] of Object.entries(THEMES)) {
    for (const [desc, fg, bg, min, crit] of PAIRS) {
      const r = ratio(vars[fg], vars[bg]);
      rows.push({ tema, desc, fg: vars[fg], bg: vars[bg], ratio: Math.round(r * 100) / 100, min, crit, ok: r >= min });
    }
  }
  // Valores fijos fuera de los tokens (botón de peligro y foco del menú lateral)
  const extra = [
    ['claro', 'Texto de botón «Eliminar» (relleno)', '#ffffff', THEMES.claro['color-danger'], 4.5, '1.4.3'],
    ['oscuro', 'Texto de botón «Eliminar» (relleno)', '#1a0806', THEMES.oscuro['color-danger'], 4.5, '1.4.3'],
    ['claro', 'Foco en el menú lateral', '#ffd166', THEMES.claro['color-sidebar'], 3, '2.4.7'],
    ['oscuro', 'Foco en el menú lateral', '#ffd166', THEMES.oscuro['color-sidebar'], 3, '2.4.7'],
    ['claro', 'Texto del panel de bienvenida (inicio de sesión)', '#ffffff', '#0a2a4f', 4.5, '1.4.3'],
    ['claro', 'Texto secundario del panel de bienvenida', '#e6eef8', '#0a2a4f', 4.5, '1.4.3'],
    ['claro', 'Indicador de página actual (menú)', '#8cc4ff', THEMES.claro['color-sidebar'], 3, '1.4.11'],
    ['oscuro', 'Indicador de página actual (menú)', '#8cc4ff', THEMES.oscuro['color-sidebar'], 3, '1.4.11']
  ];
  for (const [tema, desc, fg, bg, min, crit] of extra) {
    const r = ratio(fg, bg);
    rows.push({ tema, desc, fg, bg, ratio: Math.round(r * 100) / 100, min, crit, ok: r >= min });
  }
  return rows;
}

module.exports = { compute, ratio };

if (require.main === module) {
  const rows = compute();
  const fmt = (n) => n.toFixed(2).replace('.', ',');
  const md = [
    '# Análisis de contraste (WCAG 1.4.3 y 1.4.11)',
    '',
    `Generado automáticamente con \`node scripts/contrast.js\` el ${new Date().toLocaleString('es')} a partir de \`public/assets/css/tokens.css\`.`,
    'Fórmula de luminancia relativa y relación de contraste de WCAG 2.2.',
    '',
    '| Tema | Elemento | Primer plano | Fondo | Relación | Mínimo | Criterio | Resultado |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.tema} | ${r.desc} | \`${r.fg}\` | \`${r.bg}\` | ${fmt(r.ratio)}:1 | ${fmt(r.min)}:1 | ${r.crit} | ${r.ok ? 'Cumple' : '**No cumple**'} |`),
    '',
    `**Resumen:** ${rows.filter((r) => r.ok).length} de ${rows.length} combinaciones cumplen el mínimo exigido.`
  ].join('\n');
  fs.mkdirSync(path.join(ROOT, 'informes'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'informes/Contraste.md'), md + '\n');

  const sw = (c) => `<span style="display:inline-block;width:1rem;height:1rem;border:1px solid #888;vertical-align:middle;background:${c}"></span> <code>${c}</code>`;
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Análisis de contraste — FríoControl Pro</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;color:#0f1b2d}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 12px;color:#475569}
table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #d3dce8;padding:5px 8px;text-align:left}th{background:#eaf1f9}
.ok{color:#166534;font-weight:700}.ko{color:#b42318;font-weight:700}.demo{padding:2px 8px;border-radius:4px;font-weight:600}</style></head><body>
<h1>Análisis de contraste — FríoControl Pro</h1>
<p>Relaciones calculadas con la fórmula de WCAG 2.2 sobre los tokens CSS reales (scripts/contrast.js). ${rows.filter((r) => r.ok).length} de ${rows.length} combinaciones cumplen.</p>
<table><thead><tr><th>Tema</th><th>Elemento</th><th>Muestra</th><th>Primer plano</th><th>Fondo</th><th>Relación</th><th>Mínimo</th><th>Criterio</th><th>Resultado</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${r.tema}</td><td>${r.desc}</td><td><span class="demo" style="color:${r.fg};background:${r.bg}">Aa</span></td><td>${sw(r.fg)}</td><td>${sw(r.bg)}</td><td><strong>${fmt(r.ratio)}:1</strong></td><td>${fmt(r.min)}:1</td><td>${r.crit}</td><td class="${r.ok ? 'ok' : 'ko'}">${r.ok ? '✔ Cumple' : '✘ No cumple'}</td></tr>`).join('\n')}
</tbody></table></body></html>`;
  fs.mkdirSync(path.join(ROOT, 'evidencias'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'evidencias/contraste.html'), html);
  const fails = rows.filter((r) => !r.ok);
  console.log(`${rows.length - fails.length}/${rows.length} combinaciones cumplen.`);
  fails.forEach((f) => console.log('NO CUMPLE:', f.tema, f.desc, f.ratio));
  process.exitCode = fails.length ? 1 : 0;
}
