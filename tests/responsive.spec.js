// Pruebas 24, 27 y 28: diseño responsivo, ampliación/reajuste y movimiento reducido.
const { test, expect } = require('@playwright/test');
const { login, settle, noHorizontalOverflow } = require('./helpers');

const WIDTHS = [320, 375, 390, 768, 1024, 1440];
const PAGES = ['index.html', 'dashboard.html', 'clientes.html', 'servicios.html', 'historial.html'];

for (const width of WIDTHS) {
  test(`24 · sin desplazamiento horizontal y objetivos táctiles adecuados a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await login(page);
    for (const p of PAGES) {
      if (p === 'index.html') {
        await page.evaluate(() => localStorage.removeItem('fcp.sesion'));
        await page.goto('/index.html');
      } else {
        await page.evaluate(() => localStorage.setItem('fcp.sesion', JSON.stringify({ email: 'tecnico@friocontrol.demo', nombre: 'Técnico de demostración' })));
        await page.goto('/' + p);
        await settle(page);
      }
      expect(await noHorizontalOverflow(page), `${p} a ${width}px`).toBe(true);
      // Botones y campos visibles ≥ 24×24 px (2.5.8); el diseño apunta a 44×44 px
      const small = await page.evaluate(() => Array.from(document.querySelectorAll('button, input:not([type=hidden]):not([type=radio]), select, textarea, .btn'))
        .filter((el) => el.offsetParent !== null)
        .map((el) => { const r = el.getBoundingClientRect(); return { id: el.id || el.textContent.trim().slice(0, 30), w: r.width, h: r.height }; })
        .filter((r) => r.w < 44 || r.h < 44));
      expect(small, `${p} controles menores de 44 px`).toEqual([]);
    }
  });
}

test('24b · en móvil el historial se presenta como tarjetas y en escritorio amplio como tabla', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await login(page);
  await page.goto('/historial.html');
  await settle(page);
  await expect(page.locator('.view-cards')).toBeVisible();
  await expect(page.locator('.view-table')).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator('.view-table')).toBeVisible();
  await expect(page.getByRole('table', { name: /Servicios registrados/ })).toBeVisible();
});

test('27 · texto al 200 % y reajuste equivalente a 320 px sin pérdida de contenido', async ({ page }) => {
  // 1280 px al 400 % = 320 px CSS (1.4.10). Se emula con viewport de 320 px.
  // 1.4.4: se duplica el tamaño de letra raíz (200 %) en un viewport de 640 px.
  await page.setViewportSize({ width: 640, height: 800 });
  await login(page);
  for (const p of ['dashboard.html', 'clientes.html', 'servicios.html', 'historial.html']) {
    await page.goto('/' + p);
    await page.addStyleTag({ content: 'html{font-size:200% !important}' });
    await settle(page);
    expect(await noHorizontalOverflow(page), `${p} al 200 %`).toBe(true);
    // Los botones principales siguen visibles y utilizables
    await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // El texto no queda recortado por alturas fijas: ningún elemento con overflow oculto recorta su contenido
    const clipped = await page.evaluate(() => Array.from(document.querySelectorAll('main *')).filter((el) => {
      const cs = getComputedStyle(el);
      return (cs.overflow === 'hidden' || cs.overflowY === 'hidden') && el.scrollHeight > el.clientHeight + 2 && !el.classList.contains('sr-only');
    }).length);
    expect(clipped).toBe(0);
  }
  // Espaciado del texto (1.4.12)
  await page.goto('/servicios.html');
  await page.addStyleTag({ content: '*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}p{margin-bottom:2em !important}' });
  expect(await noHorizontalOverflow(page)).toBe(true);
  // El foco sigue visible ampliado
  await page.getByLabel('Marca').focus();
  await expect(page.getByLabel('Marca')).toBeInViewport();
});

test.describe('movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });
  test('28 · con prefers-reduced-motion se desactivan transiciones y animaciones', async ({ page }) => {
    await login(page);
    await page.goto('/historial.html');
    const spinner = await page.evaluate(() => {
      const el = document.createElement('span');
      el.className = 'spinner';
      document.body.appendChild(el);
      return getComputedStyle(el).animationName;
    });
    expect(spinner).toBe('none');
    const transition = await page.locator('.btn').first().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(transition).toBeLessThanOrEqual(0.01);
  });
});

test.describe('movimiento normal', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('28b · sin la preferencia, las transiciones son breves (≤ 150 ms)', async ({ page }) => {
    await page.goto('/');
    const transition = await page.locator('.btn').first().evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(transition).toBeGreaterThan(0);
    expect(transition).toBeLessThanOrEqual(0.15);
  });
});
