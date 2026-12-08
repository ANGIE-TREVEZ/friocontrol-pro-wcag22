/* =========================================================
   Utilidades de interfaz compartidas:
   iconos, tema, menú móvil, cierre de sesión, avisos accesibles,
   diálogos de confirmación y validación de formularios.
   ========================================================= */
import { ESTADOS, sesion, preferencias } from './store.js';

const SPRITE = 'assets/icons/sprite.svg';

/** Icono decorativo (oculto para lectores de pantalla). */
export function icon(name, cls = '') {
  return `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="${SPRITE}#${name}"></use></svg>`;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** 2026-12-08 → «8 de diciembre de 2026». */
export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Insignia de estado: icono + texto (no depende sólo del color, 1.4.1). */
export function badge(estado) {
  const e = ESTADOS[estado] || { label: estado, icon: 'i-info' };
  return `<span class="badge badge--${escapeHtml(estado)}">${icon(e.icon)}<span>${e.label}</span></span>`;
}

/* ---------- Tema claro / oscuro ---------- */
export function initThemeToggle() {
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const sync = () => btn.setAttribute('aria-pressed', String(preferencias.getTheme() === 'dark'));
    sync();
    btn.addEventListener('click', () => {
      const next = preferencias.getTheme() === 'dark' ? 'light' : 'dark';
      preferencias.setTheme(next);
      sync();
      announce(next === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado');
    });
  });
}

/* ---------- Región de anuncios breve (para cambios sin aviso visible) ---------- */
let announcer;
export function announce(text) {
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.className = 'sr-only';
    announcer.setAttribute('role', 'status');
    announcer.id = 'anuncios';
    document.body.appendChild(announcer);
  }
  announcer.textContent = '';
  window.setTimeout(() => { announcer.textContent = text; }, 50);
}

/* ---------- Estructura común de las vistas internas ---------- */
export function initShell() {
  initThemeToggle();

  const s = sesion.get();
  document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = s?.nombre || 'Usuario'; });

  // Menú móvil (botón de divulgación)
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('nav-principal');
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('[data-label]').textContent = open ? 'Cerrar menú' : 'Menú';
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  // Cerrar sesión
  document.querySelectorAll('[data-logout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sesion.end();
      window.location.assign('index.html?sesion=cerrada');
    });
  });
}

/* ---------- Avisos persistentes (éxito / error / información) ----------
   Se insertan dentro de un contenedor con role="status", por lo que
   los lectores de pantalla los anuncian (4.1.3). No desaparecen solos. */
export function notify(container, { type = 'success', title, message = '', focus = false, actionsHtml = '' }) {
  const iconName = { success: 'i-check', error: 'i-alert', info: 'i-info', warning: 'i-alert' }[type];
  const prefix = { success: 'Éxito: ', error: 'Error: ', info: 'Información: ', warning: 'Atención: ' }[type];
  container.innerHTML = `
    <div class="notice notice--${type}" tabindex="-1">
      ${icon(iconName, 'icon--lg')}
      <div class="notice__body">
        <p class="notice__title"><span class="sr-only">${prefix}</span>${escapeHtml(title)}</p>
        ${message ? `<p>${escapeHtml(message)}</p>` : ''}
        ${actionsHtml}
      </div>
      <button type="button" class="btn btn--ghost btn--sm" data-dismiss>${icon('i-x')}<span class="sr-only">Cerrar aviso</span></button>
    </div>`;
  const box = container.firstElementChild;
  box.querySelector('[data-dismiss]').addEventListener('click', () => {
    container.innerHTML = '';
    const main = document.getElementById('contenido');
    if (main) main.focus();
  });
  if (focus) box.focus();
  return box;
}

/* ---------- Diálogo de confirmación (elemento <dialog> nativo) ----------
   - Foco inicial en «Cancelar» (opción segura).
   - Escape cierra y equivale a cancelar.
   - Al cerrar, el foco vuelve al control que lo abrió o a un respaldo. */
let confirmEl;
function ensureConfirmDialog() {
  if (confirmEl) return confirmEl;
  confirmEl = document.createElement('dialog');
  confirmEl.className = 'modal';
  confirmEl.id = 'dialogo-confirmacion';
  confirmEl.setAttribute('aria-labelledby', 'dialogo-confirmacion-titulo');
  confirmEl.setAttribute('aria-describedby', 'dialogo-confirmacion-mensaje');
  confirmEl.innerHTML = `
    <form method="dialog">
      <div class="modal__header">
        <h2 id="dialogo-confirmacion-titulo">${icon('i-alert')}<span data-title></span></h2>
      </div>
      <div class="modal__body">
        <p id="dialogo-confirmacion-mensaje" data-message></p>
      </div>
      <div class="modal__footer">
        <button type="submit" class="btn btn--secondary" value="cancelar" data-cancel>Cancelar</button>
        <button type="submit" class="btn btn--danger" value="confirmar" data-confirm>${icon('i-trash')}<span data-confirm-label>Eliminar</span></button>
      </div>
    </form>`;
  document.body.appendChild(confirmEl);
  return confirmEl;
}

export function confirmDialog({ title, message, confirmLabel = 'Eliminar', returnFocus = null }) {
  const dlg = ensureConfirmDialog();
  const opener = document.activeElement;
  dlg.querySelector('[data-title]').textContent = title;
  dlg.querySelector('[data-message]').textContent = message;
  dlg.querySelector('[data-confirm-label]').textContent = confirmLabel;
  dlg.returnValue = '';
  dlg.showModal();
  dlg.querySelector('[data-cancel]').focus();
  return new Promise((resolve) => {
    dlg.addEventListener('close', () => {
      const ok = dlg.returnValue === 'confirmar';
      resolve(ok);
      // Se espera a que la vista se actualice antes de devolver el foco.
      window.setTimeout(() => {
        const target = (opener && opener.isConnected) ? opener : (typeof returnFocus === 'function' ? returnFocus() : returnFocus);
        if (target && target.isConnected) target.focus();
      }, 0);
    }, { once: true });
  });
}

/** Abre un diálogo existente y devuelve el foco al control que lo abrió al cerrarse. */
export function openDialog(dlg, { initialFocus, returnFocus } = {}) {
  const opener = document.activeElement;
  dlg.showModal();
  if (initialFocus) initialFocus.focus();
  dlg.addEventListener('close', () => {
    window.setTimeout(() => {
      const target = (opener && opener.isConnected) ? opener : (typeof returnFocus === 'function' ? returnFocus() : returnFocus);
      if (target && target.isConnected) target.focus();
    }, 0);
  }, { once: true });
}

/* ---------- Validación de formularios ----------
   rules: { idCampo: (form) => mensaje | '' }
   - Muestra el mensaje junto al campo (icono + texto «Error:»).
   - Marca aria-invalid y asocia el error con aria-describedby (3.3.1).
   - Muestra un resumen enlazado y le mueve el foco.
   - Conserva los datos introducidos. */
export function setupValidation(form, { rules, summary, onValid }) {
  let attempted = false;

  const controlsOf = (id) => {
    const el = document.getElementById(id);
    if (!el) return [];
    if (el.tagName === 'FIELDSET') return Array.from(el.querySelectorAll('input'));
    return [el];
  };

  function setError(id, msg) {
    const host = document.getElementById(id);
    const errEl = document.getElementById(`${id}-error`);
    const controls = controlsOf(id);
    const describedTarget = host;
    const base = (describedTarget.dataset.describedby ??= describedTarget.getAttribute('aria-describedby') || '');
    if (msg) {
      errEl.innerHTML = `${icon('i-alert')}<span><span class="sr-only">Error: </span>${escapeHtml(msg)}</span>`;
      errEl.hidden = false;
      controls.forEach((c) => c.setAttribute('aria-invalid', 'true'));
      describedTarget.setAttribute('aria-describedby', `${base} ${id}-error`.trim());
    } else {
      errEl.innerHTML = '';
      errEl.hidden = true;
      controls.forEach((c) => c.removeAttribute('aria-invalid'));
      if (base) describedTarget.setAttribute('aria-describedby', base);
      else describedTarget.removeAttribute('aria-describedby');
    }
  }

  function focusField(id) {
    const controls = controlsOf(id);
    const target = controls.find((c) => c.checked) || controls[0];
    if (target) target.focus();
  }

  function renderSummary(errors) {
    if (!summary) return;
    if (!errors.length) { summary.hidden = true; summary.innerHTML = ''; return; }
    const n = errors.length;
    summary.innerHTML = `
      <h2 id="${summary.id}-titulo">${icon('i-alert')}<span>${n === 1 ? 'Hay 1 error en el formulario' : `Hay ${n} errores en el formulario`}</span></h2>
      <p>Corrija los siguientes campos. Los datos que ya escribió se han conservado.</p>
      <ul>${errors.map((e) => `<li><a href="#${e.id}" data-field="${e.id}">${escapeHtml(e.msg)}</a></li>`).join('')}</ul>`;
    summary.setAttribute('role', 'group');
    summary.setAttribute('aria-labelledby', `${summary.id}-titulo`);
    summary.hidden = false;
  }

  if (summary) {
    summary.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-field]');
      if (!a) return;
      e.preventDefault();
      focusField(a.dataset.field);
    });
  }

  function validateAll() {
    const errors = [];
    for (const id of Object.keys(rules)) {
      const msg = rules[id](form) || '';
      setError(id, msg);
      if (msg) errors.push({ id, msg });
    }
    return errors;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    attempted = true;
    const errors = validateAll();
    renderSummary(errors);
    if (errors.length) {
      if (summary) summary.focus();
      else focusField(errors[0].id);
      return;
    }
    onValid(new FormData(form));
  });

  // Tras el primer intento, los campos se revalidan mientras se corrigen:
  // - «input»: sólo en campos ya marcados con error (el mensaje se actualiza o desaparece).
  // - «change»: en listas, botones de opción y fechas, que cambian al seleccionar.
  // No se valida al perder el foco para evitar desplazamientos del diseño
  // justo cuando el usuario pulsa otro control.
  const revalidate = (e) => {
    if (!attempted) return;
    const t = e.target;
    if (e.type === 'input' && t.getAttribute('aria-invalid') !== 'true') return;
    if (e.type === 'change' && !(t.tagName === 'SELECT' || t.type === 'radio' || t.type === 'checkbox' || t.type === 'date')) return;
    const host = e.target.closest('fieldset[id]') && rules[e.target.closest('fieldset[id]').id] ? e.target.closest('fieldset[id]') : e.target;
    if (!host.id || !rules[host.id]) return;
    setError(host.id, rules[host.id](form) || '');
    if (summary && !summary.hidden) {
      const remaining = Object.keys(rules).map((id) => ({ id, msg: rules[id](form) || '' })).filter((x) => x.msg);
      if (!remaining.length) renderSummary([]);
    }
  };
  form.addEventListener('input', revalidate);
  form.addEventListener('change', revalidate);

  return {
    clear() {
      attempted = false;
      Object.keys(rules).forEach((id) => setError(id, ''));
      renderSummary([]);
    },
    setFieldError(id, msg) {
      setError(id, msg);
    }
  };
}

/* ---------- Reglas reutilizables ---------- */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const val = (form, name) => String(form.elements[name]?.value ?? '').trim();

/** Teléfono flexible: admite +, espacios, guiones y paréntesis; exige entre 7 y 15 dígitos. */
export function phoneError(value) {
  if (!value) return 'Ingrese un número de teléfono.';
  if (!/^[+()\d\s.-]+$/.test(value)) return 'El teléfono sólo puede contener números, espacios, guiones, paréntesis y el signo +. Ejemplo: +593 99 123 4567.';
  const digits = value.replace(/\D/g, '').length;
  if (digits < 7 || digits > 15) return `El teléfono debe tener entre 7 y 15 dígitos (tiene ${digits}). Ejemplo: 099 123 4567.`;
  return '';
}

/** Muestra un estado de carga breve y accesible mientras se preparan los datos. */
export function withLoading(container, render, delay = 250) {
  container.setAttribute('aria-busy', 'true');
  container.innerHTML = `<div class="loading" role="status"><span class="spinner" aria-hidden="true"></span><span>Cargando datos…</span></div>`;
  window.setTimeout(() => {
    render();
    container.removeAttribute('aria-busy');
  }, delay);
}
