/* Vista 3 — Gestión de clientes (registrar, editar, buscar, eliminar) */
import { clientes, servicios } from './store.js';
import { initShell, setupValidation, notify, confirmDialog, escapeHtml, icon, val, EMAIL_RE, phoneError, announce } from './ui.js';

initShell();

const form = document.getElementById('form-cliente');
const summary = document.getElementById('resumen-errores');
const avisos = document.getElementById('avisos');
const idField = document.getElementById('cliente-id');
const formTitle = document.getElementById('form-titulo');
const submitBtn = document.getElementById('btn-guardar-cliente');
const cancelBtn = document.getElementById('btn-cancelar-edicion');
const search = document.getElementById('buscar-cliente');
const results = document.getElementById('clientes-resultados');
const count = document.getElementById('clientes-conteo');

/* ---------- Listado ---------- */
function actionsFor(c) {
  const name = escapeHtml(c.nombre);
  return `
    <button type="button" class="btn btn--secondary btn--sm" data-edit="${c.id}">${icon('i-edit')}<span>Editar<span class="sr-only"> a ${name}</span></span></button>
    <button type="button" class="btn btn--danger-outline btn--sm" data-delete="${c.id}">${icon('i-trash')}<span>Eliminar<span class="sr-only"> a ${name}</span></span></button>
    <a class="btn btn--ghost btn--sm" href="servicios.html?cliente=${encodeURIComponent(c.id)}">${icon('i-wrench')}<span>Nuevo servicio<span class="sr-only"> para ${name}</span></span></a>`;
}

function render() {
  const term = search.value.trim();
  const list = clientes.search(term);
  const total = clientes.all().length;
  count.textContent = term
    ? `${list.length} de ${total} clientes coinciden con «${term}».`
    : `${total} ${total === 1 ? 'cliente registrado' : 'clientes registrados'}.`;

  if (!list.length) {
    results.innerHTML = `
      <div class="empty-state">
        ${icon('i-search')}
        <h3>${term ? 'No se encontraron clientes' : 'No hay clientes registrados'}</h3>
        <p>${term ? `Ningún cliente coincide con «${escapeHtml(term)}». Revise la ortografía o busque por otro dato.` : 'Use el formulario para registrar el primer cliente.'}</p>
        ${term ? '<button type="button" class="btn btn--secondary" data-clear-search>Limpiar búsqueda</button>' : ''}
      </div>`;
    return;
  }

  const nServ = (id) => servicios.byCliente(id).length;
  results.innerHTML = `
    <div class="view-table table-wrap">
      <table class="data-table">
        <caption>Listado de clientes (${list.length})</caption>
        <thead>
          <tr><th scope="col">Cliente</th><th scope="col">Contacto</th><th scope="col">Dirección</th><th scope="col">Servicios</th><th scope="col">Acciones</th></tr>
        </thead>
        <tbody>
          ${list.map((c) => `
          <tr>
            <th scope="row">${escapeHtml(c.nombre)}</th>
            <td>${escapeHtml(c.email)}<span class="cell-sub">${escapeHtml(c.telefono)}</span></td>
            <td>${escapeHtml(c.direccion)}</td>
            <td>${nServ(c.id)}</td>
            <td><div class="actions">${actionsFor(c)}</div></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <ul class="view-cards record-list" aria-label="Listado de clientes (${list.length})">
      ${list.map((c) => `
      <li class="record">
        <h3>${escapeHtml(c.nombre)}</h3>
        <dl>
          <div><dt>Correo:</dt><dd>${escapeHtml(c.email)}</dd></div>
          <div><dt>Teléfono:</dt><dd>${escapeHtml(c.telefono)}</dd></div>
          <div><dt>Dirección:</dt><dd>${escapeHtml(c.direccion)}</dd></div>
          <div><dt>Servicios:</dt><dd>${nServ(c.id)}</dd></div>
        </dl>
        <div class="btn-row">${actionsFor(c)}</div>
      </li>`).join('')}
    </ul>`;
}

search.addEventListener('input', render);

results.addEventListener('click', async (e) => {
  if (e.target.closest('[data-clear-search]')) {
    search.value = '';
    render();
    search.focus();
    return;
  }
  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) { startEdit(editBtn.dataset.edit); return; }

  const delBtn = e.target.closest('[data-delete]');
  if (delBtn) {
    const c = clientes.get(delBtn.dataset.delete);
    if (!c) return;
    const n = servicios.byCliente(c.id).length;
    const ok = await confirmDialog({
      title: '¿Eliminar este cliente?',
      message: `Se eliminará a «${c.nombre}»${n ? ` y sus ${n} ${n === 1 ? 'servicio asociado' : 'servicios asociados'}` : ''}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar cliente',
      returnFocus: () => search
    });
    if (!ok) { announce('Eliminación cancelada.'); return; }
    if (idField.value === c.id) cancelEdit(false);
    clientes.remove(c.id);
    render();
    notify(avisos, { type: 'success', title: `El cliente «${c.nombre}» se ha eliminado correctamente.` });
  }
});

/* ---------- Formulario: registro y edición ---------- */
function startEdit(id) {
  const c = clientes.get(id);
  if (!c) return;
  validator.clear();
  idField.value = c.id;
  form.elements.nombre.value = c.nombre;
  form.elements.email.value = c.email;
  form.elements.telefono.value = c.telefono;
  form.elements.direccion.value = c.direccion;
  formTitle.textContent = `Editar cliente: ${c.nombre}`;
  submitBtn.querySelector('[data-label]').textContent = 'Guardar cambios';
  cancelBtn.hidden = false;
  form.elements.nombre.focus();
}

function cancelEdit(moveFocus = true) {
  form.reset();
  idField.value = '';
  validator.clear();
  formTitle.textContent = 'Registrar cliente';
  submitBtn.querySelector('[data-label]').textContent = 'Registrar cliente';
  cancelBtn.hidden = true;
  if (moveFocus) form.elements.nombre.focus();
}
cancelBtn.addEventListener('click', () => { cancelEdit(); announce('Edición cancelada.'); });

const validator = setupValidation(form, {
  summary,
  rules: {
    nombre: (f) => {
      const v = val(f, 'nombre');
      if (!v) return 'Ingrese su nombre completo.';
      if (v.length < 3) return 'El nombre es demasiado corto. Escriba al menos 3 caracteres.';
      if (!/\s/.test(v)) return 'Escriba el nombre y al menos un apellido (o la razón social completa). Ejemplo: Ana Torres.';
      return '';
    },
    'cliente-email': (f) => {
      const v = val(f, 'email');
      if (!v) return 'Ingrese el correo electrónico del cliente.';
      if (!EMAIL_RE.test(v)) return 'Introduzca un correo electrónico válido, por ejemplo, usuario@correo.com.';
      if (clientes.emailExists(v, idField.value || null)) return 'Ya existe un cliente con este correo electrónico. Use otro correo o edite el cliente existente.';
      return '';
    },
    telefono: (f) => phoneError(val(f, 'telefono')),
    direccion: (f) => {
      const v = val(f, 'direccion');
      if (!v) return 'Ingrese la dirección del cliente.';
      if (v.length < 5) return 'La dirección es demasiado corta. Incluya calle y número.';
      return '';
    }
  },
  onValid: (data) => {
    const payload = {
      nombre: String(data.get('nombre')).trim().replace(/\s+/g, ' '),
      email: String(data.get('email')).trim().toLowerCase(),
      telefono: String(data.get('telefono')).trim(),
      direccion: String(data.get('direccion')).trim()
    };
    const editing = idField.value;
    if (editing) {
      clientes.update(editing, payload);
      cancelEdit(false);
      render();
      notify(avisos, { type: 'success', title: `Los datos de «${payload.nombre}» se han actualizado correctamente.`, focus: true });
    } else {
      clientes.add(payload);
      form.reset();
      validator.clear();
      search.value = '';
      render();
      notify(avisos, {
        type: 'success',
        title: `El cliente «${payload.nombre}» se ha registrado correctamente.`,
        message: 'Ya puede registrar un servicio técnico para este cliente.',
        focus: true
      });
    }
  }
});

// Permite abrir la edición directamente: clientes.html?editar=<id>
const editarParam = new URLSearchParams(location.search).get('editar');
render();
if (editarParam) startEdit(editarParam);
