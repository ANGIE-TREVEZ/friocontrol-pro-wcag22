// Pruebas 25 y 26: auditoría automatizada con axe-core y contraste en ambos temas.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('node:fs');
const path = require('node:path');
const { login, settle } = require('./helpers');
const { compute } = require('../scripts/contrast');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const OUT = path.join(__dirname, '..', 'test-results', 'axe');

async function audit(page, name) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({
    estado: name,
    url: page.url(),
    axe: results.testEngine.version,
    violaciones: results.violations.map((v) => ({ id: v.id, impacto: v.impact, ayuda: v.help, nodos: v.nodes.map((n) => n.target.join(' ')) })),
    aprobadas: results.passes.length,
    incompletas: results.incomplete.map((v) => v.id),
    reglasNoAplicables: results.inapplicable.length
  }, null, 2));
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary, `Violaciones axe en ${name}`).toEqual([]);
}

for (const theme of ['light', 'dark']) {
  test.describe(`axe-core · tema ${theme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('fcp.tema', t), theme);
    });

    test(`25 · inicio de sesión (inicial y con errores) [${theme}]`, async ({ page }) => {
      await page.goto('/');
      await audit(page, `login-${theme}`);
      await page.getByRole('button', { name: 'Iniciar sesión' }).click();
      await expect(page.locator('#resumen-errores')).toBeVisible();
      await audit(page, `login-errores-${theme}`);
    });

    test(`25 · panel de control [${theme}]`, async ({ page }) => {
      await login(page);
      await settle(page);
      await audit(page, `dashboard-${theme}`);
    });

    test(`25 · clientes: listado, errores, éxito, sin resultados y diálogo [${theme}]`, async ({ page }) => {
      await login(page);
      await page.goto('/clientes.html');
      await audit(page, `clientes-${theme}`);
      await page.getByRole('button', { name: 'Registrar cliente' }).click();
      await audit(page, `clientes-errores-${theme}`);
      await page.getByLabel('Nombre completo').fill('Ana Gabriela Torres');
      await page.getByLabel('Correo electrónico').fill('ana.torres@ejemplo.com');
      await page.getByLabel('Teléfono').fill('099 555 0101');
      await page.getByLabel('Dirección').fill('Calle Los Pinos 77');
      await page.getByRole('button', { name: 'Registrar cliente' }).click();
      await expect(page.locator('.notice--success')).toBeVisible();
      await audit(page, `clientes-exito-${theme}`);
      await page.getByRole('searchbox', { name: 'Buscar clientes' }).fill('zzzz');
      await audit(page, `clientes-sin-resultados-${theme}`);
      await page.getByRole('searchbox', { name: 'Buscar clientes' }).fill('');
      await page.getByRole('button', { name: /^Eliminar a/ }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await audit(page, `clientes-dialogo-${theme}`);
    });

    test(`25 · servicios: formulario, errores y registro correcto [${theme}]`, async ({ page }) => {
      await login(page);
      await page.goto('/servicios.html');
      await audit(page, `servicios-${theme}`);
      await page.getByRole('button', { name: 'Registrar servicio' }).click();
      await audit(page, `servicios-errores-${theme}`);
      await page.getByLabel('Cliente', { exact: false }).first().selectOption({ index: 1 });
      await page.getByLabel('Tipo de equipo').selectOption('Congelador');
      await page.getByLabel('Marca').fill('Electrolux');
      await page.getByLabel('Modelo').fill('EFC-300');
      await page.getByLabel('Descripción de la falla').fill('No mantiene la temperatura adecuada.');
      await page.getByRole('radio', { name: 'Instalación' }).check();
      await page.getByRole('button', { name: 'Registrar servicio' }).click();
      await expect(page.locator('.notice--success')).toBeVisible();
      await audit(page, `servicios-exito-${theme}`);
    });

    test(`25 · historial: listado, filtro vacío y diálogo de detalle [${theme}]`, async ({ page }) => {
      await login(page);
      await page.goto('/historial.html');
      await settle(page);
      await audit(page, `historial-${theme}`);
      await page.getByRole('searchbox', { name: 'Buscar servicios' }).fill('no-existe');
      await audit(page, `historial-sin-resultados-${theme}`);
      await page.getByRole('button', { name: 'Limpiar filtros' }).first().click();
      await page.getByRole('button', { name: 'Ver detalle de OS-0002' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await audit(page, `historial-detalle-${theme}`);
    });

    test(`25 · vista móvil con menú abierto (375 px) [${theme}]`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await login(page);
      await page.goto('/historial.html');
      await settle(page);
      await page.getByRole('button', { name: 'Menú', exact: true }).click();
      await audit(page, `movil-menu-${theme}`);
    });
  });
}

test('26 · contraste de los tokens en ambos temas (cálculo WCAG)', async () => {
  const rows = compute();
  const fails = rows.filter((r) => !r.ok).map((r) => `${r.tema}: ${r.desc} ${r.ratio}:1 < ${r.min}:1`);
  expect(fails).toEqual([]);
  expect(rows.filter((r) => r.tema === 'claro').length).toBeGreaterThan(20);
  expect(rows.filter((r) => r.tema === 'oscuro').length).toBeGreaterThan(20);
});

for (const theme of ['light', 'dark']) {
  test(`26 · axe color-contrast sobre todas las vistas renderizadas [${theme}]`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('fcp.tema', t), theme);
    await login(page);
    for (const p of ['dashboard.html', 'clientes.html', 'servicios.html', 'historial.html']) {
      await page.goto('/' + p);
      await settle(page);
      const r = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(r.violations.map((v) => v.nodes.map((n) => n.target.join(' ')).join(', ')), `${p} ${theme}`).toEqual([]);
    }
  });
}
