// Pruebas 13, 14 y 22: filtros, cambio de estado y diálogos con teclado.
const { test, expect } = require('@playwright/test');
const { login, settle } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await login(page);
  await page.goto('/historial.html');
  await settle(page);
});

test('13 · filtra por estado y por texto, con estado sin resultados', async ({ page }) => {
  await expect(page.locator('#servicios-conteo')).toHaveText('Mostrando los 6 servicios registrados.');
  await page.getByLabel('Filtrar por estado').selectOption('pendiente');
  await expect(page.getByRole('rowheader')).toHaveCount(2);
  await expect(page.locator('#servicios-conteo')).toContainText('Mostrando 2 de 6 servicios (estado «Pendiente»)');
  // Cada estado se comunica con texto, no sólo con color
  await expect(page.locator('tbody .badge').first()).toHaveText('Pendiente');
  await page.getByLabel('Filtrar por estado').selectOption('completado');
  await expect(page.getByRole('rowheader')).toHaveCount(2);
  await page.getByRole('searchbox', { name: 'Buscar servicios' }).fill('LG');
  await expect(page.getByRole('rowheader')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Buscar servicios' }).fill('no-existe-123');
  await expect(page.getByRole('heading', { name: 'No hay servicios que coincidan' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros' }).first().click();
  await expect(page.getByRole('rowheader')).toHaveCount(6);
});

test('13b · el acceso rápido abre el historial filtrado', async ({ page }) => {
  await page.goto('/dashboard.html');
  await page.getByRole('link', { name: /Ver servicios pendientes/ }).click();
  await settle(page);
  await expect(page.getByLabel('Filtrar por estado')).toHaveValue('pendiente');
  await expect(page.getByRole('rowheader')).toHaveCount(2);
});

test('14 · consulta el detalle y cambia el estado de un servicio', async ({ page }) => {
  await page.getByRole('button', { name: 'Ver detalle de OS-0004' }).click();
  const dlg = page.getByRole('dialog', { name: /Detalle del servicio OS-0004/ });
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('No centrifuga');
  await expect(dlg.getByLabel('Cambiar estado del servicio')).toBeFocused();
  await dlg.getByLabel('Cambiar estado del servicio').selectOption('completado');
  await dlg.getByRole('button', { name: 'Guardar estado' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('#avisos')).toContainText('El estado del servicio OS-0004 se ha actualizado a «Completado».');
  await expect(page.getByRole('row', { name: /OS-0004/ })).toContainText('Completado');
  // Regla: no se puede completar un servicio con fecha futura (OS-0005)
  await page.getByRole('button', { name: 'Ver detalle de OS-0005' }).click();
  await page.getByLabel('Cambiar estado del servicio').selectOption('completado');
  await page.getByRole('button', { name: 'Guardar estado' }).click();
  await expect(page.locator('#detalle-estado-error')).toContainText('No se puede marcar como completado');
  await expect(page.getByLabel('Cambiar estado del servicio')).toHaveAttribute('aria-invalid', 'true');
});

test('14b · elimina un servicio tras confirmar', async ({ page }) => {
  await page.getByRole('button', { name: 'Eliminar OS-0006' }).click();
  const dlg = page.getByRole('dialog', { name: '¿Eliminar esta orden de servicio?' });
  await dlg.getByRole('button', { name: 'Eliminar servicio' }).click();
  await expect(page.getByRole('rowheader', { name: /OS-0006/ })).toHaveCount(0);
  await expect(page.locator('#avisos')).toContainText('OS-0006 se ha eliminado correctamente');
});

test('22 · los diálogos funcionan con teclado: foco inicial, Tab contenido, Escape y retorno del foco', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Ver detalle de OS-0003' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('dialog', { name: /OS-0003/ });
  await expect(dlg).toBeVisible();
  // El foco permanece dentro del diálogo modal al tabular
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('dialog[open]') || document.activeElement === document.body)).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(opener).toBeFocused();
  // Diálogo de confirmación: Espacio activa «Cancelar»
  const del = page.getByRole('button', { name: 'Eliminar OS-0003' });
  await del.focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog', { name: '¿Eliminar esta orden de servicio?' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(del).toBeFocused();
  await expect(page.getByRole('rowheader', { name: /OS-0003/ })).toBeVisible();
});
