/* Vista 1 — Inicio de sesión (autenticación simulada) */
import { DEMO, sesion } from './store.js';
import { initThemeToggle, setupValidation, notify, EMAIL_RE, val, icon } from './ui.js';

if (sesion.get()) window.location.replace('dashboard.html');

initThemeToggle();

const form = document.getElementById('form-login');
const summary = document.getElementById('resumen-errores');
const avisos = document.getElementById('avisos');
const email = document.getElementById('email');
const password = document.getElementById('password');
const toggle = document.getElementById('toggle-password');
const submit = document.getElementById('btn-login');

if (new URLSearchParams(location.search).get('sesion') === 'cerrada') {
  notify(avisos, { type: 'info', title: 'Ha cerrado sesión correctamente.', message: 'Puede volver a iniciar sesión cuando lo necesite.' });
}

// Mostrar / ocultar contraseña: el nombre accesible cambia con el estado.
toggle.addEventListener('click', () => {
  const visible = password.type === 'text';
  password.type = visible ? 'password' : 'text';
  toggle.querySelector('[data-label]').textContent = visible ? 'Mostrar' : 'Ocultar';
  toggle.querySelector('use').setAttribute('href', `assets/icons/sprite.svg#${visible ? 'i-eye' : 'i-eye-off'}`);
});

document.getElementById('usar-demo').addEventListener('click', () => {
  email.value = DEMO.email;
  password.value = DEMO.password;
  validator.clear();
  submit.focus();
});

const validator = setupValidation(form, {
  summary,
  rules: {
    email: (f) => {
      const v = val(f, 'email');
      if (!v) return 'Ingrese su correo electrónico.';
      if (!EMAIL_RE.test(v)) return 'Introduzca un correo electrónico válido, por ejemplo, usuario@correo.com.';
      return '';
    },
    password: (f) => (f.elements.password.value ? '' : 'Ingrese su contraseña.')
  },
  onValid: (data) => {
    const correo = String(data.get('email')).trim().toLowerCase();
    const clave = String(data.get('password'));
    submit.disabled = true;
    submit.setAttribute('aria-disabled', 'true');
    submit.querySelector('[data-label]').textContent = 'Verificando…';
    // Retardo breve que simula la verificación en un servidor.
    window.setTimeout(() => {
      if (correo === DEMO.email && clave === DEMO.password) {
        sesion.start(correo);
        window.location.assign('dashboard.html');
        return;
      }
      submit.disabled = false;
      submit.removeAttribute('aria-disabled');
      submit.querySelector('[data-label]').textContent = 'Iniciar sesión';
      summary.innerHTML = `
        <h2 id="resumen-errores-titulo">${icon('i-alert')}<span>No se pudo iniciar sesión</span></h2>
        <p>El correo o la contraseña no son correctos. Revise que no haya espacios adicionales o utilice las credenciales de demostración que aparecen debajo del formulario.</p>`;
      summary.setAttribute('role', 'group');
      summary.setAttribute('aria-labelledby', 'resumen-errores-titulo');
      summary.hidden = false;
      summary.focus();
    }, 400);
  }
});
