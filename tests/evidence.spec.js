// Captura de evidencias reales del prototipo (carpeta evidencias/).
// Ejecutar con: npm run evidence
const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { login, settle } = require('./helpers');

const DIR = path.join(__dirname, '..', 'evidencias');
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(DIR, `${name}.png`), ...opts });

test.describe.configure({ mode: 'serial' });

async function asTheme(page, theme) {
  await page.addInitScript((t) => localStorage.setItem('fcp.tema', t), theme);
}

test('evidencias · vistas principales en modo claro', async ({ page }) => {
  await asTheme(page, 'light');
  await page.goto('/');
  await shot(page, '01-login-claro');
  await login(page);
  await settle(page);
  await shot(page, '03-dashboard-claro');
  await page.goto('/clientes.html');
  await shot(page, '05-clientes-claro');
  await page.goto('/servicios.html');
  await shot(page, '07-servicios-claro');
  await page.goto('/historial.html');
  await settle(page);
  await shot(page, '11-historial-claro');
});

test('evidencias · vistas principales en modo oscuro', async ({ page }) => {
  await asTheme(page, 'dark');
  await page.goto('/');
  await shot(page, '02-login-oscuro');
  await login(page);
  await settle(page);
  await shot(page, '04-dashboard-oscuro');
  await page.goto('/clientes.html');
  await shot(page, '06-clientes-oscuro');
  await page.goto('/servicios.html');
  await shot(page, '08-servicios-oscuro');
  await page.goto('/historial.html');
  await settle(page);
  await shot(page, '12-historial-oscuro');
});

test('evidencias · validaciones y registro correcto', async ({ page }) => {
  await asTheme(page, 'light');
  await page.goto('/');
  await page.locator('#email').fill('usuario-incorrecto');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('#resumen-errores')).toBeVisible();
  await shot(page, '13-login-errores');

  await login(page);
  await page.goto('/servicios.html');
  await page.getByLabel('Marca').fill('LG');
  await page.getByLabel('Descripción de la falla').fill('Ruido');
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  await expect(page.locator('#resumen-errores')).toBeFocused();
  await shot(page, '14-servicios-errores', { fullPage: true });

  await page.getByLabel('Cliente', { exact: false }).first().selectOption({ label: 'Lucía Valentina Pérez Ortiz' });
  await page.getByLabel('Tipo de equipo').selectOption('Congelador');
  await page.getByLabel('Marca').fill('Electrolux');
  await page.getByLabel('Modelo').fill('EFC-300');
  await page.getByLabel('Descripción de la falla').fill('El congelador no mantiene la temperatura y hace ruido.');
  await page.getByRole('radio', { name: 'Diagnóstico técnico' }).check();
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  await expect(page.locator('.notice--success')).toBeFocused();
  await shot(page, '15-servicios-exito');

  await page.goto('/clientes.html');
  await page.getByLabel('Nombre completo').fill('Ana');
  await page.getByLabel('Correo electrónico').fill('ana@correo');
  await page.getByRole('button', { name: 'Registrar cliente' }).click();
  await shot(page, '16-clientes-errores');
  await page.getByLabel('Nombre completo').fill('Ana Gabriela Torres');
  await page.getByLabel('Correo electrónico').fill('ana.torres@ejemplo.com');
  await page.getByLabel('Teléfono').fill('+593 98 555 0101');
  await page.getByLabel('Dirección').fill('Calle Los Pinos 77');
  await page.getByRole('button', { name: 'Registrar cliente' }).click();
  await expect(page.locator('.notice--success')).toBeVisible();
  await shot(page, '17-clientes-exito');
});

test('evidencias · diálogos y búsqueda', async ({ page }) => {
  await asTheme(page, 'light');
  await login(page);
  await page.goto('/clientes.html');
  await page.getByRole('searchbox', { name: 'Buscar clientes' }).fill('zzzz');
  await shot(page, '18-clientes-sin-resultados');
  await page.getByRole('searchbox', { name: 'Buscar clientes' }).fill('');
  await page.getByRole('button', { name: 'Eliminar a Jorge Enrique Salazar Vega' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, '19-dialogo-confirmacion');
  await page.keyboard.press('Escape');

  await page.goto('/historial.html');
  await settle(page);
  await page.getByLabel('Filtrar por estado').selectOption('pendiente');
  await shot(page, '20-historial-filtro-pendiente');
  await page.getByRole('button', { name: 'Ver detalle de OS-0004' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, '21-historial-detalle');
});

test('evidencias · navegación con teclado y foco visible', async ({ page }) => {
  await asTheme(page, 'light');
  await login(page);
  await page.goto('/clientes.html');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido principal' })).toBeFocused();
  await shot(page, '22-teclado-enlace-salto');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
  await shot(page, '23-teclado-foco-menu');
  await page.getByLabel('Correo electrónico').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await shot(page, '24-teclado-foco-campo');

  await page.evaluate(() => localStorage.setItem('fcp.tema', 'dark'));
  await page.goto('/historial.html');
  await settle(page);
  await page.getByRole('searchbox', { name: 'Buscar servicios' }).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await shot(page, '25-teclado-foco-oscuro');
});

test('evidencias · móvil y tablet', async ({ browser }) => {
  const mobile = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: 'light' });
  const page = await mobile.newPage();
  await login(page);
  await settle(page);
  await shot(page, '26-movil-dashboard');
  await page.getByRole('button', { name: 'Menú', exact: true }).click();
  await shot(page, '27-movil-menu-abierto');
  await page.goto('/historial.html');
  await settle(page);
  await shot(page, '28-movil-historial');
  await page.goto('/servicios.html');
  await shot(page, '29-movil-servicios');
  await mobile.close();

  const narrow = await browser.newContext({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p2 = await narrow.newPage();
  await p2.addInitScript(() => localStorage.setItem('fcp.tema', 'dark'));
  await p2.goto('/');
  await shot(p2, '30-movil-320-login-oscuro');
  await narrow.close();

  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1.5, colorScheme: 'light' });
  const p3 = await tablet.newPage();
  await login(p3);
  await settle(p3);
  await shot(p3, '31-tablet-dashboard');
  await p3.goto('/clientes.html');
  await shot(p3, '32-tablet-clientes');
  await tablet.close();
});

test('evidencias · ampliación de texto al 200 %', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await asTheme(page, 'light');
  await login(page);
  await page.goto('/servicios.html');
  await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await shot(page, '33-texto-200');
});
