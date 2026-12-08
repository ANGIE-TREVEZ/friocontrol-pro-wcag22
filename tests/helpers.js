// Utilidades compartidas por las pruebas.
const { expect } = require('@playwright/test');

const DEMO = { email: 'tecnico@friocontrol.demo', password: 'Demo2026!' };

async function login(page) {
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill(DEMO.email);
  await page.getByLabel('Contraseña', { exact: false }).first().fill(DEMO.password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/dashboard\.html$/);
}

/** Espera a que las listas con estado de carga terminen. */
async function settle(page) {
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
}

async function setTheme(page, theme) {
  await page.evaluate((t) => localStorage.setItem('fcp.tema', t), theme);
}

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

module.exports = { DEMO, login, settle, setTheme, noHorizontalOverflow };
