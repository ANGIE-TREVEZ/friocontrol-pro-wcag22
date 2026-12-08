// Pruebas 16–18: modo oscuro, modo claro y persistencia del tema.
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

const bg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.use({ colorScheme: 'light' });

test('16 · activa el modo oscuro', async ({ page }) => {
  await login(page);
  const toggle = page.getByRole('button', { name: 'Modo oscuro' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await bg(page)).toBe('rgb(11, 18, 32)');
  await expect(page.locator('#anuncios')).toHaveText('Modo oscuro activado');
});

test('17 · vuelve al modo claro', async ({ page }) => {
  await login(page);
  const toggle = page.getByRole('button', { name: 'Modo oscuro' });
  await toggle.click();
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await bg(page)).toBe('rgb(243, 246, 250)');
});

test('18 · el tema elegido persiste entre vistas, recargas y en el inicio de sesión', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Modo oscuro' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/historial.html');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('fcp.tema'))).toBe('dark');
});

test.describe('preferencia del sistema', () => {
  test.use({ colorScheme: 'dark' });
  test('18b · sin preferencia guardada respeta prefers-color-scheme', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
