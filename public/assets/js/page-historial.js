/* Vista 5 — Historial de servicios (búsqueda, filtros, detalle, estado, eliminación) */
import { clientes, servicios, ESTADOS, TIPOS_SERVICIO, isoDate } from './store.js';
import { initShell, badge, escapeHtml, formatDate, icon, notify, confirmDialog, openDialog, withLoading, setupValidation, announce } from './ui.js';

initShell();

const search = document.getElementById('buscar-servicio');
const filtro = document.getElementById('filtro-estado');
const results = document.getElementById('servicios-resultados');
const count = document.getElementById('servicios-conteo');
const avisos = document.getElementById('avisos');
const dlg = document.getElementById('dialogo-detalle');
const formEstado = document.getElementById('form-estado');
const selEstado = document.getElementById('detalle-estado');

const params = new URLSearchParams(location.search);
if (params.get('estado') && ESTADOS[params.get('estado')]) filtro.value = params.get('estado');

const nombreCliente = (id) => clientes.get(id)?.nombre || 'Cliente eliminado';

function actionsFor(s) {
  const code = escapeHtml(s.codigo);
  return `
    <button type="button" class="btn btn--secondary btn--sm" data-detail="${s.id}">${icon('i-eye')}<span>Ver detalle<span class="sr-only"> de ${code}</span></span></button>
    <button type="button" class="btn btn--danger-outline btn--sm" data-delete="${s.id}">${icon('i-trash')}<span>Eliminar<span class="sr-only"> ${code}</span></span></button>`;
}

function render() {
  const term = search.value.trim();
  const estado = filtro.value;
  const list = servicios.search(term, estado);
  const total = servicios.all().length;
  const filtrado = term || estado;
  const partes = [];
  if (estado) partes.push(`estado «${ESTADOS[estado].label}»`);
  if (term) partes.push(`búsqueda «${term}»`);
  count.textContent = filtrado
    ? `Mostrando ${list.length} de ${total} servicios (${partes.join(' y ')}).`
    : `Mostrando los ${total} servicios registrados.`;

  if (!list.length) {
    results.innerHTML = `
      <div class="empty-state">
        ${icon('i-inbox')}
        <h3>${filtrado ? 'No hay servicios que coincidan' : 'No hay servicios registrados'}</h3>
        <p>${filtrado ? 'Pruebe con otro término de búsqueda o cambie el filtro de estado.' : 'Registre la primera orden de servicio.'}</p>
        ${filtrado ? '<button type="button" class="btn btn--secondary" data-clear>Limpiar filtros</button>' : '<a class="btn btn--primary" href="servicios.html">Registrar servicio</a>'}
      </div>`;
    return;
  }

  results.innerHTML = `
    <div class="view-table table-wrap">
      <table class="data-table">
        <caption>Servicios registrados (${list.length})</caption>
        <thead>
          <tr><th scope="col">Orden</th><th scope="col">Cliente</th><th scope="col">Equipo</th><th scope="col">Tipo de servicio</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr>
        </thead>
        <tbody>
          ${list.map((s) => `
          <tr>
            <th scope="row">${escapeHtml(s.codigo)}<span class="cell-sub">${formatDate(s.fecha)}</span></th>
            <td>${escapeHtml(nombreCliente(s.clienteId))}</td>
            <td>${escapeHtml(s.tipoEquipo)}<span class="cell-sub">${escapeHtml(s.marca)} · ${escapeHtml(s.modelo)}</span></td>
            <td>${escapeHtml(TIPOS_SERVICIO[s.tipoServicio] || '')}</td>
            <td>${badge(s.estado)}</td>
            <td><div class="actions">${actionsFor(s)}</div></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <ul class="view-cards record-list" aria-label="Servicios registrados (${list.length})">
      ${list.map((s) => `
      <li class="record">
        <div class="record__top">
          <h3>${escapeHtml(s.codigo)} · ${escapeHtml(s.tipoEquipo)}</h3>
          ${badge(s.estado)}
        </div>
        <dl>
          <div><dt>Cliente:</dt><dd>${escapeHtml(nombreCliente(s.clienteId))}</dd></div>
          <div><dt>Equipo:</dt><dd>${escapeHtml(s.marca)} · ${escapeHtml(s.modelo)}</dd></div>
          <div><dt>Servicio:</dt><dd>${escapeHtml(TIPOS_SERVICIO[s.tipoServicio] || '')}</dd></div>
          <div><dt>Fecha:</dt><dd>${formatDate(s.fecha)}</dd></div>
        </dl>
        <div class="btn-row">${actionsFor(s)}</div>
      </li>`).join('')}
    </ul>`;
}

search.addEventListener('input', render);
filtro.addEventListener('change', render);
function clearFilters() {
  search.value = '';
  filtro.value = '';
  render();
  search.focus();
}
document.getElementById('limpiar-filtros').addEventListener('click', clearFilters);

/* ---------- Detalle y cambio de estado ---------- */
let current = null;
function openDetail(id) {
  current = servicios.get(id);
  if (!current) return;
  const s = current;
  dlg.querySelector('[data-codigo]').textContent = s.codigo;
  const row = (label, value, full = false) => `<div${full ? ' class="full"' : ''}><dt>${label}</dt><dd>${value}</dd></div>`;
  document.getElementById('detalle-datos').innerHTML = [
    row('Cliente', escapeHtml(nombreCliente(s.clienteId))),
    row('Estado actual', badge(s.estado)),
    row('Tipo de equipo', escapeHtml(s.tipoEquipo)),
    row('Marca y modelo', `${escapeHtml(s.marca)} · ${escapeHtml(s.modelo)}`),
    row('Tipo de servicio', escapeHtml(TIPOS_SERVICIO[s.tipoServicio] || '')),
    row('Fecha', formatDate(s.fecha)),
    row('Descripción de la falla', escapeHtml(s.falla), true),
    row('Observaciones', s.observaciones ? escapeHtml(s.observaciones) : 'Sin observaciones.', true)
  ].join('');
  validator.clear();
  selEstado.value = s.estado;
  openDialog(dlg, { initialFocus: selEstado, returnFocus: () => search });
}

dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));

const validator = setupValidation(formEstado, {
  rules: {
    'detalle-estado': () => {
      if (!current) return '';
      if (selEstado.value === 'completado' && current.fecha > isoDate(0)) {
        return `No se puede marcar como completado un servicio programado para el ${formatDate(current.fecha)}. Espere a la fecha del servicio o elija otro estado.`;
      }
      return '';
    }
  },
  onValid: () => {
    const nuevo = selEstado.value;
    if (nuevo === current.estado) {
      dlg.close();
      announce('El estado no ha cambiado.');
      return;
    }
    servicios.update(current.id, { estado: nuevo });
    const code = current.codigo;
    dlg.close();
    render();
    notify(avisos, { type: 'success', title: `El estado del servicio ${code} se ha actualizado a «${ESTADOS[nuevo].label}».` });
  }
});

/* ---------- Acciones de la lista ---------- */
results.addEventListener('click', async (e) => {
  if (e.target.closest('[data-clear]')) { clearFilters(); return; }
  const det = e.target.closest('[data-detail]');
  if (det) { openDetail(det.dataset.detail); return; }
  const del = e.target.closest('[data-delete]');
  if (del) {
    const s = servicios.get(del.dataset.delete);
    if (!s) return;
    const ok = await confirmDialog({
      title: '¿Eliminar esta orden de servicio?',
      message: `Se eliminará la orden ${s.codigo} (${s.tipoEquipo} ${s.marca}) de ${nombreCliente(s.clienteId)}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar servicio',
      returnFocus: () => search
    });
    if (!ok) { announce('Eliminación cancelada.'); return; }
    servicios.remove(s.id);
    render();
    notify(avisos, { type: 'success', title: `La orden de servicio ${s.codigo} se ha eliminado correctamente.` });
  }
});

withLoading(results, render);
