// Pruebas 6–9: registro, edición, búsqueda y eliminación de clientes.
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await login(page);
  await page.goto('/clientes.html');
});

async function fillCliente(page, { nombre, email, telefono, direccion }) {
  await page.getByLabel('Nombre completo').fill(nombre);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Teléfono').fill(telefono);
  await page.getByLabel('Dirección').fill(direccion);
}

test('06 · registra un cliente nuevo y lo muestra en el listado', async ({ page }) => {
  await fillCliente(page, { nombre: 'Ana Gabriela Torres', email: 'ana.torres@ejemplo.com', telefono: '+593 98 555 0101', direccion: 'Calle Los Pinos 77' });
  await page.getByRole('button', { name: 'Registrar cliente' }).click();
  const aviso = page.locator('#avisos .notice--success');
  await expect(aviso).toContainText('El cliente «Ana Gabriela Torres» se ha registrado correctamente.');
  await expect(aviso).toBeFocused();
  await expect(page.locator('#avisos')).toHaveAttribute('role', 'status');
  await expect(page.getByRole('rowheader', { name: 'Ana Gabriela Torres' })).toBeVisible();
  await expect(page.locator('#clientes-conteo')).toHaveText('6 clientes registrados.');
  await expect(page.getByLabel('Nombre completo')).toHaveValue('');
});

test('06b · valida el formulario de clientes con mensajes específicos', async ({ page }) => {
  await fillCliente(page, { nombre: 'Ana', email: 'ana@', telefono: '12-ab', direccion: '' });
  await page.getByRole('button', { name: 'Registrar cliente' }).click();
  await expect(page.locator('#resumen-errores')).toBeFocused();
  await expect(page.locator('#resumen-errores')).toContainText('Hay 4 errores');
  await expect(page.locator('#nombre-error')).toContainText('al menos un apellido');
  await expect(page.locator('#cliente-email-error')).toContainText('usuario@correo.com');
  await expect(page.locator('#telefono-error')).toContainText('sólo puede contener números');
  await expect(page.locator('#direccion-error')).toContainText('Ingrese la dirección');
  // Datos conservados
  await expect(page.getByLabel('Nombre completo')).toHaveValue('Ana');
  // Duplicado de correo
  await fillCliente(page, { nombre: 'Otra Persona', email: 'maria.lopez@ejemplo.com', telefono: '099 000 1111', direccion: 'Calle 1 y 2' });
  await page.getByRole('button', { name: 'Registrar cliente' }).click();
  await expect(page.locator('#cliente-email-error')).toContainText('Ya existe un cliente con este correo');
  // Teléfonos válidos en distintos formatos no se rechazan
  for (const tel of ['0991234567', '+1 (555) 123-4567', '02 245 6789']) {
    await page.getByLabel('Teléfono').fill(tel);
    await page.getByLabel('Teléfono').blur();
    await expect(page.locator('#telefono-error')).toBeHidden();
  }
});

test('07 · edita un cliente existente', async ({ page }) => {
  await page.getByRole('button', { name: 'Editar a Carlos Andrés Rivas Mora' }).click();
  await expect(page.getByRole('heading', { name: 'Editar cliente: Carlos Andrés Rivas Mora' })).toBeVisible();
  await expect(page.getByLabel('Nombre completo')).toBeFocused();
  await page.getByLabel('Teléfono').fill('099 222 3344');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.locator('#avisos')).toContainText('se han actualizado correctamente');
  await expect(page.getByRole('row', { name: /Carlos Andrés Rivas Mora/ })).toContainText('099 222 3344');
  await expect(page.getByRole('heading', { name: 'Registrar cliente' })).toBeVisible();
});

test('08 · busca clientes y muestra el estado sin resultados', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Buscar clientes' });
  await search.fill('restaurante');
  await expect(page.locator('#clientes-conteo')).toHaveText('1 de 5 clientes coinciden con «restaurante».');
  await expect(page.getByRole('rowheader')).toHaveCount(1);
  await search.fill('zzzz-no-existe');
  await expect(page.getByRole('heading', { name: 'No se encontraron clientes' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar búsqueda' }).click();
  await expect(search).toBeFocused();
  await expect(page.getByRole('rowheader')).toHaveCount(5);
});

test('09 · elimina un cliente sólo tras confirmar (Cancelar / Escape / Confirmar)', async ({ page }) => {
  const del = page.getByRole('button', { name: 'Eliminar a Jorge Enrique Salazar Vega' });
  await del.click();
  const dialog = page.getByRole('dialog', { name: '¿Eliminar este cliente?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toBeHidden();
  await expect(del).toBeFocused();
  await expect(page.getByRole('rowheader', { name: 'Jorge Enrique Salazar Vega' })).toBeVisible();

  await del.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('rowheader', { name: 'Jorge Enrique Salazar Vega' })).toBeVisible();

  await del.click();
  await dialog.getByRole('button', { name: 'Eliminar cliente' }).click();
  await expect(page.getByRole('rowheader', { name: 'Jorge Enrique Salazar Vega' })).toHaveCount(0);
  await expect(page.locator('#avisos')).toContainText('se ha eliminado correctamente');
  await expect(page.getByRole('searchbox', { name: 'Buscar clientes' })).toBeFocused();
});
