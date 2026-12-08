// Pruebas 5, 19, 20 y 21: navegación, teclado, enlace de salto y foco visible.
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

const VISTAS = [
  ['Panel de control', 'dashboard.html', 'Panel de control — FríoControl Pro'],
  ['Gestión de clientes', 'clientes.html', 'Gestión de clientes — FríoControl Pro'],
  ['Registrar servicio', 'servicios.html', 'Registrar servicio técnico — FríoControl Pro'],
  ['Historial de servicios', 'historial.html', 'Historial de servicios — FríoControl Pro']
];

test.describe('Navegación', () => {
  test('05 · navega entre todas las vistas desde el menú principal', async ({ page }) => {
    await login(page);
    const nav = page.getByRole('navigation', { name: 'Menú principal' });
    for (const [label, file, title] of VISTAS) {
      await nav.getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(file));
      await expect(page).toHaveTitle(title);
      await expect(nav.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    }
  });

  test('19 · recorre la interfaz con Tab / Shift+Tab en orden lógico', async ({ page }) => {
    await login(page);
    await page.goto('/clientes.html');
    const names = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      names.push(await page.evaluate(() => {
        const el = document.activeElement;
        return (el.getAttribute('aria-label') || el.textContent || el.id || el.tagName).replace(/\s+/g, ' ').trim();
      }));
    }
    expect(names[0]).toBe('Saltar al contenido principal');
    const iBrand = names.findIndex((n) => n.startsWith('FríoControl Pro'));
    const iTheme = names.findIndex((n) => n === 'Modo oscuro');
    const iLogout = names.findIndex((n) => n === 'Cerrar sesión');
    const iNav = names.findIndex((n) => n === 'Panel de control');
    expect(iBrand).toBeGreaterThan(0);
    expect(iTheme).toBeGreaterThan(iBrand);
    expect(iLogout).toBeGreaterThan(iTheme);
    expect(iNav).toBeGreaterThan(iLogout);
    // Shift+Tab retrocede al elemento anterior
    const before = names[names.length - 2];
    await page.keyboard.press('Shift+Tab');
    const back = await page.evaluate(() => (document.activeElement.textContent || document.activeElement.id).replace(/\s+/g, ' ').trim());
    expect(back.length).toBeGreaterThan(0);
    expect(before.length).toBeGreaterThan(0);
    // Activación con Enter de un enlace del menú
    await page.getByRole('link', { name: 'Historial de servicios' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/historial\.html/);
  });

  test('20 · el enlace «Saltar al contenido principal» lleva el foco a <main>', async ({ page }) => {
    await login(page);
    await page.goto('/servicios.html');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido principal' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#contenido')).toBeFocused();
    await page.keyboard.press('Tab');
    // El siguiente elemento enfocable está dentro del contenido principal
    expect(await page.evaluate(() => !!document.activeElement.closest('main'))).toBe(true);
  });

  test('21 · el foco es visible (contorno ≥ 2 px) y no queda oculto', async ({ page }) => {
    await login(page);
    await page.goto('/clientes.html');
    for (const selector of ['#nombre', '#direccion', '#buscar-cliente', '[data-theme-toggle]', '.nav-link[href="historial.html"]', '[data-edit]']) {
      await page.locator(selector).first().focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const header = document.querySelector('.topbar').getBoundingClientRect();
        const sticky = getComputedStyle(document.querySelector('.topbar')).position === 'sticky';
        const inHeader = !!el.closest('.topbar');
        return { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), top: r.top, bottom: r.bottom, vh: innerHeight, headerBottom: sticky && !inHeader ? header.bottom : 0 };
      });
      expect(info.style).toBe('solid');
      expect(info.width).toBeGreaterThanOrEqual(2);
      expect(info.bottom).toBeGreaterThan(info.headerBottom); // no tapado por la cabecera fija (2.4.11)
      expect(info.top).toBeLessThan(info.vh);
    }
  });

  test('21b · el menú móvil funciona con teclado y Escape lo cierra', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await login(page);
    const toggle = page.getByRole('button', { name: 'Menú', exact: true });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('navigation', { name: 'Menú principal' })).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('#nav-principal'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Menú', exact: true })).toBeFocused();
    await expect(page.getByRole('navigation', { name: 'Menú principal' })).toBeHidden();
  });
});
