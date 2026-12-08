/* Vista 2 — Panel de control */
import { stats, servicios, clientes, TIPOS_SERVICIO } from './store.js';
import { initShell, badge, escapeHtml, formatDate, withLoading, icon } from './ui.js';

initShell();

const s = stats();
const set = (key, value, hint) => {
  document.querySelector(`[data-stat="${key}"]`).textContent = String(value);
  document.querySelector(`[data-stat-hint="${key}"]`).textContent = hint;
};
set('clientes', s.clientes, s.clientes === 1 ? '1 cliente en el directorio' : `${s.clientes} clientes en el directorio`);
set('pendientes', s.pendientes, `${s.soloPendientes} por iniciar y ${s.enProceso} en proceso`);
set('completados', s.completados, `de ${s.total} servicios registrados`);
set('equipos', s.equipos, 'Equipos distintos atendidos');

const recientes = document.getElementById('recientes');
withLoading(recientes, () => {
  const lista = servicios.all().slice(0, 5);
  if (!lista.length) {
    recientes.innerHTML = `
      <div class="empty-state">
        ${icon('i-inbox')}
        <h3>Todavía no hay servicios registrados</h3>
        <p>Registre la primera orden para verla aquí.</p>
        <a class="btn btn--primary" href="servicios.html">${icon('i-plus')}<span>Registrar servicio</span></a>
      </div>`;
    return;
  }
  recientes.innerHTML = `<ul class="recent-list">${lista.map((sv) => {
    const c = clientes.get(sv.clienteId);
    return `<li>
      <div class="recent__main">
        <strong>${escapeHtml(sv.codigo)} · ${escapeHtml(sv.tipoEquipo)} ${escapeHtml(sv.marca)}</strong>
        <span class="cell-sub">${escapeHtml(c ? c.nombre : 'Cliente eliminado')} · ${escapeHtml(TIPOS_SERVICIO[sv.tipoServicio] || '')} · ${formatDate(sv.fecha)}</span>
      </div>
      ${badge(sv.estado)}
    </li>`;
  }).join('')}</ul>`;
});

// Distribución por estado: número en texto + barra decorativa.
const total = Math.max(s.total, 1);
const porEstado = { pendiente: s.soloPendientes, en_proceso: s.enProceso, completado: s.completados, cancelado: s.cancelados };
document.getElementById('distribucion').innerHTML = Object.entries(porEstado).map(([estado, n]) => `
  <li>
    <span>${badge(estado)}</span>
    <span class="nowrap"><strong>${n}</strong> <span class="cell-sub" style="display:inline">${n === 1 ? 'servicio' : 'servicios'} (${Math.round((n / total) * 100)} %)</span></span>
  </li>`).join('');

