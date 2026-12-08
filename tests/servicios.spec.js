// Pruebas 10, 11, 12 y 15: registro de servicios, validación, persistencia y panel.
const { test, expect } = require('@playwright/test');
const { login, settle } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await login(page);
});

async function readStat(page, key) {
  await page.goto('/dashboard.html');
  return Number(await page.locator(`[data-stat="${key}"]`).textContent());
}

async function fillServicio(page) {
  await page.getByLabel('Cliente', { exact: false }).first().selectOption({ label: 'Lucía Valentina Pérez Ortiz' });
  await page.getByLabel('Tipo de equipo').selectOption('Congelador');
  await page.getByLabel('Marca').fill('Electrolux');
  await page.getByLabel('Modelo').fill('EFC-300');
  await page.getByLabel('Descripción de la falla').fill('El congelador no mantiene la temperatura y hace ruido.');
  await page.getByRole('radio', { name: 'Diagnóstico técnico' }).check();
  await page.getByLabel('Estado del servicio').selectOption('pendiente');
  await page.getByLabel('Observaciones').fill('Llamar antes de llegar.');
}

test('10 · registra una orden de servicio completa', async ({ page }) => {
  await page.goto('/servicios.html');
  await fillServicio(page);
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  const aviso = page.locator('#avisos .notice--success');
  await expect(aviso).toContainText('El servicio se ha registrado correctamente con el código OS-0007.');
  await expect(aviso).toBeFocused();
  await expect(page.getByLabel('Marca')).toHaveValue('');
  await expect(page.locator('#ultimo-servicio')).toContainText('OS-0007');
});

test('11 · impide registrar servicios incompletos y señala cada campo', async ({ page }) => {
  await page.goto('/servicios.html');
  await page.getByLabel('Marca').fill('LG');
  await page.getByLabel('Descripción de la falla').fill('Ruido');
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  const summary = page.locator('#resumen-errores');
  await expect(summary).toBeFocused();
  await expect(summary).toContainText('Hay 5 errores');
  await expect(page.locator('#cliente-error')).toContainText('Seleccione el cliente');
  await expect(page.locator('#tipo-equipo-error')).toContainText('Seleccione el tipo de equipo.');
  await expect(page.locator('#modelo-error')).toContainText('Ingrese el modelo');
  await expect(page.locator('#falla-error')).toContainText('al menos 10 caracteres');
  await expect(page.locator('#tipo-servicio-error')).toContainText('Seleccione el tipo de servicio.');
  await expect(page.getByLabel('Tipo de equipo')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Marca')).toHaveValue('LG');
  // Fecha fuera de rango y regla de negocio de fecha futura
  await page.getByLabel('Fecha del servicio').fill('2019-05-01');
  await page.getByLabel('Fecha del servicio').blur();
  await expect(page.locator('#fecha-error')).toContainText('La fecha debe estar entre');
  const future = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel('Fecha del servicio').fill(future);
  await page.getByLabel('Estado del servicio').selectOption('completado');
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  await expect(page.locator('#fecha-error')).toContainText('no puede tener una fecha futura');
});

test('12 · los datos persisten después de recargar', async ({ page }) => {
  await page.goto('/servicios.html');
  await fillServicio(page);
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  await expect(page.locator('#avisos')).toContainText('OS-0007');
  await page.reload();
  await page.goto('/historial.html');
  await settle(page);
  await expect(page.getByRole('rowheader', { name: /OS-0007/ })).toBeVisible();
  await page.reload();
  await settle(page);
  await expect(page.getByRole('rowheader', { name: /OS-0007/ })).toBeVisible();
});

test('12b · reutiliza el equipo anterior del cliente (entrada redundante 3.3.7)', async ({ page }) => {
  await page.goto('/servicios.html');
  await page.getByLabel('Cliente', { exact: false }).first().selectOption({ label: 'Carlos Andrés Rivas Mora' });
  await expect(page.locator('#ultimo-equipo')).toBeVisible();
  await page.getByRole('button', { name: 'Usar los datos de ese equipo' }).click();
  await expect(page.getByLabel('Marca')).toHaveValue('LG');
  await expect(page.getByLabel('Tipo de equipo')).toHaveValue('Aire acondicionado split');
  await expect(page.getByLabel('Descripción de la falla')).toBeFocused();
});

test('15 · el panel de control se actualiza con los nuevos registros', async ({ page }) => {
  const pend0 = await readStat(page, 'pendientes');
  const eq0 = await readStat(page, 'equipos');
  const cli0 = await readStat(page, 'clientes');
  await page.goto('/servicios.html');
  await fillServicio(page);
  await page.getByRole('button', { name: 'Registrar servicio' }).click();
  await expect(page.locator('#avisos')).toContainText('registrado correctamente');
  expect(await readStat(page, 'pendientes')).toBe(pend0 + 1);
  expect(await readStat(page, 'equipos')).toBe(eq0 + 1);
  await settle(page);
  await expect(page.locator('#recientes')).toContainText('OS-0007');
  await page.goto('/clientes.html');
  await page.getByLabel('Nombre completo').fill('Pedro Pablo Ruiz');
  await page.getByLabel('Correo electrónico').fill('pedro.ruiz@ejemplo.com');
  await page.getByLabel('Teléfono').fill('099 765 4321');
  await page.getByLabel('Dirección').fill('Av. Central 500');
  await page.getByRole('button', { name: 'Registrar cliente' }).click();
  expect(await readStat(page, 'clientes')).toBe(cli0 + 1);
});
