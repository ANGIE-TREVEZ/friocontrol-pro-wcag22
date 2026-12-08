// Pruebas 1–4 y 23: inicio y cierre de sesión.
const { test, expect } = require('@playwright/test');
const { DEMO, login } = require('./helpers');

test.describe('Inicio de sesión', () => {
  test('01 · inicia sesión con credenciales válidas', async ({ page }) => {
    await login(page);
    await expect(page).toHaveTitle('Panel de control — FríoControl Pro');
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de control' })).toBeVisible();
  });

  test('02 · muestra errores con campos vacíos y mueve el foco al resumen', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    const summary = page.locator('#resumen-errores');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Hay 2 errores');
    await expect(page.locator('#email-error')).toContainText('Ingrese su correo electrónico.');
    await expect(page.locator('#password-error')).toContainText('Ingrese su contraseña.');
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#email')).toHaveAttribute('aria-describedby', /email-error/);
    // El enlace del resumen lleva el foco al campo
    await summary.getByRole('link', { name: /Ingrese su correo/ }).click();
    await expect(page.locator('#email')).toBeFocused();
  });

  test('03 · valida el formato del correo y conserva lo escrito', async ({ page }) => {
    await page.goto('/');
    await page.locator('#email').fill('usuario-sin-arroba');
    await page.locator('#password').fill('algo');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.locator('#email-error')).toContainText('Introduzca un correo electrónico válido, por ejemplo, usuario@correo.com');
    await expect(page.locator('#email')).toHaveValue('usuario-sin-arroba');
    await expect(page.locator('#password-error')).toBeHidden();
  });

  test('03b · informa de credenciales incorrectas sin bloquear', async ({ page }) => {
    await page.goto('/');
    await page.locator('#email').fill(DEMO.email);
    await page.locator('#password').fill('incorrecta');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.locator('#resumen-errores')).toContainText('El correo o la contraseña no son correctos');
    await expect(page).toHaveURL(/\/$|index\.html/);
  });

  test('04 · muestra y oculta la contraseña con nombre accesible actualizado', async ({ page }) => {
    await page.goto('/');
    const pwd = page.locator('#password');
    await pwd.fill('Secreta123');
    await expect(pwd).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Mostrar contraseña' }).click();
    await expect(pwd).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ocultar contraseña' }).press('Enter');
    await expect(pwd).toHaveAttribute('type', 'password');
  });

  test('04b · admite pegar credenciales y autocompletado (3.3.8)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#email')).toHaveAttribute('autocomplete', 'username');
    await expect(page.locator('#password')).toHaveAttribute('autocomplete', 'current-password');
    // Simula un pegado: no hay manejadores que lo bloqueen
    const blocked = await page.locator('#password').evaluate((el) => {
      const ev = new Event('paste', { bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(blocked).toBe(false);
    await page.getByRole('button', { name: 'Rellenar con las credenciales de demostración' }).click();
    await expect(page.locator('#email')).toHaveValue(DEMO.email);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page).toHaveURL(/dashboard\.html$/);
  });

  test('23 · cierra la sesión y protege las vistas internas', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/index\.html\?sesion=cerrada/);
    await expect(page.getByText('Ha cerrado sesión correctamente.')).toBeVisible();
    await page.goto('/historial.html');
    await expect(page).toHaveURL(/index\.html$/);
  });
});
