/* Vista 4 — Registro de servicios técnicos */
import { clientes, servicios, TIPOS_EQUIPO, TIPOS_SERVICIO, isoDate } from './store.js';
import { initShell, setupValidation, notify, escapeHtml, formatDate, badge, val, announce } from './ui.js';

initShell();

const form = document.getElementById('form-servicio');
const summary = document.getElementById('resumen-errores');
const avisos = document.getElementById('avisos');
const selCliente = document.getElementById('cliente');
const selTipo = document.getElementById('tipo-equipo');
const fecha = document.getElementById('fecha');
const falla = document.getElementById('falla');
const contador = document.getElementById('falla-contador');
const ultimoBox = document.getElementById('ultimo-equipo');
const ultimoTexto = document.getElementById('ultimo-equipo-texto');
const codigo = document.getElementById('orden-codigo');

const MIN_DATE = '2020-01-01';
const MAX_DATE = isoDate(365);
fecha.min = MIN_DATE;
fecha.max = MAX_DATE;
document.getElementById('fecha-ayuda').textContent = `Entre el ${formatDate(MIN_DATE)} y el ${formatDate(MAX_DATE)}.`;

/* ---------- Opciones dinámicas ---------- */
function fillClientes(selectedId = '') {
  const list = clientes.all();
  selCliente.innerHTML = '<option value="">Seleccione un cliente</option>' +
    list.map((c) => `<option value="${c.id}">${escapeHtml(c.nombre)}</option>`).join('');
  if (selectedId && list.some((c) => c.id === selectedId)) selCliente.value = selectedId;
}
selTipo.insertAdjacentHTML('beforeend', TIPOS_EQUIPO.map((t) => `<option>${escapeHtml(t)}</option>`).join(''));
const marcas = [...new Set(['LG', 'Samsung', 'Indurama', 'Whirlpool', 'Mabe', 'Electrolux', 'Daewoo', 'Midea', 'Carrier', 'Frigidaire', ...servicios.all().map((s) => s.marca)])].sort();
document.getElementById('marcas').innerHTML = marcas.map((m) => `<option value="${escapeHtml(m)}"></option>`).join('');

function resetDefaults() {
  fecha.value = isoDate(0);
  form.elements.estado.value = 'pendiente';
  codigo.textContent = `(código asignado: ${servicios.nextCode()})`;
  updateCounter();
  updateUltimoEquipo();
}

function updateCounter() {
  contador.textContent = `${falla.value.length} de 500 caracteres.`;
}
falla.addEventListener('input', updateCounter);

/* ---------- Entrada redundante (3.3.7): reutilizar el último equipo del cliente ---------- */
let ultimo = null;
function updateUltimoEquipo() {
  ultimo = selCliente.value ? servicios.byCliente(selCliente.value)[0] || null : null;
  ultimoBox.hidden = !ultimo;
  if (ultimo) ultimoTexto.textContent = `${ultimo.tipoEquipo} ${ultimo.marca}, modelo ${ultimo.modelo} (orden ${ultimo.codigo}).`;
}
selCliente.addEventListener('change', updateUltimoEquipo);
document.getElementById('usar-ultimo-equipo').addEventListener('click', () => {
  if (!ultimo) return;
  selTipo.value = ultimo.tipoEquipo;
  form.elements.marca.value = ultimo.marca;
  form.elements.modelo.value = ultimo.modelo;
  announce(`Se han rellenado el tipo de equipo, la marca y el modelo: ${ultimo.tipoEquipo} ${ultimo.marca} ${ultimo.modelo}.`);
  falla.focus();
});

/* ---------- Último servicio registrado ---------- */
function renderUltimo() {
  const box = document.getElementById('ultimo-servicio');
  const last = servicios.all().sort((a, b) => b.creado - a.creado)[0];
  if (!last) { box.innerHTML = '<p class="hint">Aún no hay servicios registrados.</p>'; return; }
  const c = clientes.get(last.clienteId);
  box.innerHTML = `
    <p><strong>${escapeHtml(last.codigo)}</strong> · ${escapeHtml(c ? c.nombre : 'Cliente eliminado')}</p>
    <p>${escapeHtml(last.tipoEquipo)} ${escapeHtml(last.marca)} — ${formatDate(last.fecha)}</p>
    <p>${badge(last.estado)}</p>
    <a href="historial.html">Ver todas las órdenes en el historial</a>`;
}

/* ---------- Validación ---------- */
const validator = setupValidation(form, {
  summary,
  rules: {
    cliente: (f) => (val(f, 'cliente') ? '' : 'Seleccione el cliente que solicita el servicio.'),
    'tipo-equipo': (f) => (val(f, 'tipoEquipo') ? '' : 'Seleccione el tipo de equipo.'),
    marca: (f) => {
      const v = val(f, 'marca');
      if (!v) return 'Ingrese la marca del equipo. Ejemplo: LG.';
      if (v.length < 2) return 'La marca debe tener al menos 2 caracteres.';
      return '';
    },
    modelo: (f) => (val(f, 'modelo') ? '' : 'Ingrese el modelo del equipo. Si no lo conoce, escriba «Desconocido».'),
    falla: (f) => {
      const v = val(f, 'falla');
      if (!v) return 'Describa la falla que presenta el equipo.';
      if (v.length < 10) return `La descripción es muy breve (${v.length} caracteres). Escriba al menos 10 caracteres explicando el problema.`;
      return '';
    },
    'tipo-servicio': (f) => (f.elements.tipoServicio.value ? '' : 'Seleccione el tipo de servicio.'),
    fecha: (f) => {
      const v = val(f, 'fecha');
      if (!v) return 'Indique la fecha del servicio con el formato día/mes/año.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return 'La fecha no es válida. Use el formato día/mes/año.';
      if (v < MIN_DATE || v > MAX_DATE) return `La fecha debe estar entre el ${formatDate(MIN_DATE)} y el ${formatDate(MAX_DATE)}.`;
      if (val(f, 'estado') === 'completado' && v > isoDate(0)) return 'Un servicio completado no puede tener una fecha futura. Cambie la fecha o el estado.';
      return '';
    },
    estado: (f) => (val(f, 'estado') ? '' : 'Seleccione el estado del servicio.'),
    observaciones: (f) => (val(f, 'observaciones').length > 500 ? 'Las observaciones no pueden superar los 500 caracteres.' : '')
  },
  onValid: (data) => {
    const item = servicios.add({
      clienteId: String(data.get('cliente')),
      tipoEquipo: String(data.get('tipoEquipo')),
      marca: String(data.get('marca')).trim(),
      modelo: String(data.get('modelo')).trim(),
      falla: String(data.get('falla')).trim(),
      tipoServicio: String(data.get('tipoServicio')),
      fecha: String(data.get('fecha')),
      estado: String(data.get('estado')),
      observaciones: String(data.get('observaciones') || '').trim()
    });
    const c = clientes.get(item.clienteId);
    form.reset();
    validator.clear();
    resetDefaults();
    renderUltimo();
    notify(avisos, {
      type: 'success',
      title: `El servicio se ha registrado correctamente con el código ${item.codigo}.`,
      message: `${TIPOS_SERVICIO[item.tipoServicio]} de ${item.tipoEquipo} ${item.marca} para ${c ? c.nombre : 'el cliente'}, el ${formatDate(item.fecha)}.`,
      actionsHtml: '<p style="margin-top:var(--space-2)"><a href="historial.html">Ver el servicio en el historial</a></p>',
      focus: true
    });
  }
});

document.getElementById('btn-limpiar').addEventListener('click', () => {
  form.reset();
  validator.clear();
  resetDefaults();
  announce('Formulario restablecido.');
  selCliente.focus();
});

// Preselección desde Gestión de clientes: servicios.html?cliente=<id>
fillClientes(new URLSearchParams(location.search).get('cliente') || '');
resetDefaults();
renderUltimo();
