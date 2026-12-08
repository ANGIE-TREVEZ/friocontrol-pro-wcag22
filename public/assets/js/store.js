/* =========================================================
   Capa de datos del prototipo (LocalStorage).
   Todos los datos son ficticios y sólo existen en el navegador.
   ========================================================= */

const KEYS = {
  clientes: 'fcp.clientes',
  servicios: 'fcp.servicios',
  seed: 'fcp.seed.v1',
  sesion: 'fcp.sesion',
  tema: 'fcp.tema'
};

export const DEMO = {
  email: 'tecnico@friocontrol.demo',
  password: 'Demo2026!',
  nombre: 'Técnico de demostración'
};

export const ESTADOS = {
  pendiente: { label: 'Pendiente', icon: 'i-clock' },
  en_proceso: { label: 'En proceso', icon: 'i-cog' },
  completado: { label: 'Completado', icon: 'i-check' },
  cancelado: { label: 'Cancelado', icon: 'i-x-circle' }
};

export const TIPOS_EQUIPO = [
  'Refrigeradora',
  'Congelador',
  'Aire acondicionado split',
  'Aire acondicionado de ventana',
  'Cámara frigorífica',
  'Vitrina refrigerada',
  'Lavadora',
  'Secadora',
  'Cocina u horno',
  'Microondas',
  'Otro electrodoméstico'
];

export const TIPOS_SERVICIO = {
  preventivo: 'Mantenimiento preventivo',
  correctivo: 'Reparación (correctivo)',
  instalacion: 'Instalación',
  diagnostico: 'Diagnóstico técnico'
};

function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/** Fecha ISO (AAAA-MM-DD) relativa a hoy, en hora local. */
export function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/* ---------- Datos ficticios iniciales ---------- */
function seed() {
  if (localStorage.getItem(KEYS.seed)) return;
  const now = Date.now();
  const clientes = [
    { nombre: 'María Fernanda López Castro', email: 'maria.lopez@ejemplo.com', telefono: '+593 99 123 4567', direccion: 'Calle Las Palmeras 123, Barrio Centro' },
    { nombre: 'Carlos Andrés Rivas Mora', email: 'carlos.rivas@ejemplo.com', telefono: '(02) 245 6789', direccion: 'Av. Los Nevados 45 y Calle Sur, Edificio Polar, piso 3' },
    { nombre: 'Restaurante El Buen Sabor', email: 'contacto@buensabor-ejemplo.com', telefono: '098 765 4321', direccion: 'Pasaje Los Olivos 8, Local 2' },
    { nombre: 'Lucía Valentina Pérez Ortiz', email: 'lucia.perez@ejemplo.com', telefono: '+593 2 600 1122', direccion: 'Urbanización Altos del Valle, casa 17' },
    { nombre: 'Jorge Enrique Salazar Vega', email: 'jorge.salazar@ejemplo.com', telefono: '097 111 2233', direccion: 'Calle 10 de Agosto 310 y Bolívar' }
  ].map((c, i) => ({ ...c, id: uid(), creado: now - (10 - i) * 86400000 }));

  const s = (i, data) => ({ id: uid(), codigo: `OS-${String(i).padStart(4, '0')}`, creado: now - (20 - i) * 3600000, ...data });
  const servicios = [
    s(1, { clienteId: clientes[0].id, tipoEquipo: 'Refrigeradora', marca: 'Indurama', modelo: 'RI-480', falla: 'No enfría la parte inferior y forma escarcha en el congelador.', tipoServicio: 'correctivo', fecha: isoDate(-12), estado: 'completado', observaciones: 'Se reemplazó el termostato y se limpió el condensador.' }),
    s(2, { clienteId: clientes[2].id, tipoEquipo: 'Cámara frigorífica', marca: 'Frigoking', modelo: 'CF-2000', falla: 'Temperatura inestable durante la noche; alarma de alta temperatura.', tipoServicio: 'diagnostico', fecha: isoDate(-6), estado: 'en_proceso', observaciones: 'Pendiente de repuesto del ventilador del evaporador.' }),
    s(3, { clienteId: clientes[1].id, tipoEquipo: 'Aire acondicionado split', marca: 'LG', modelo: 'Dual Inverter 12000 BTU', falla: 'Gotea agua en la unidad interior y hace ruido al arrancar.', tipoServicio: 'preventivo', fecha: isoDate(-3), estado: 'completado', observaciones: 'Limpieza de filtros y destape del drenaje.' }),
    s(4, { clienteId: clientes[3].id, tipoEquipo: 'Lavadora', marca: 'Whirlpool', modelo: 'WWI16BSHLA', falla: 'No centrifuga y muestra el código de error F21.', tipoServicio: 'correctivo', fecha: isoDate(-1), estado: 'pendiente', observaciones: '' }),
    s(5, { clienteId: clientes[4].id, tipoEquipo: 'Aire acondicionado de ventana', marca: 'Samsung', modelo: 'AW12', falla: 'Instalación nueva en dormitorio principal.', tipoServicio: 'instalacion', fecha: isoDate(2), estado: 'pendiente', observaciones: 'El cliente solicita visita en la mañana.' }),
    s(6, { clienteId: clientes[2].id, tipoEquipo: 'Vitrina refrigerada', marca: 'Metalfrío', modelo: 'VB-40', falla: 'La iluminación interior parpadea y el compresor se detiene.', tipoServicio: 'diagnostico', fecha: isoDate(-20), estado: 'cancelado', observaciones: 'El cliente reprogramará la visita.' })
  ];
  write(KEYS.clientes, clientes);
  write(KEYS.servicios, servicios);
  localStorage.setItem(KEYS.seed, '1');
}
seed();

const norm = (v) => String(v || '').trim().toLowerCase();

/* ---------- Clientes ---------- */
export const clientes = {
  all() {
    return read(KEYS.clientes).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  },
  get(id) {
    return read(KEYS.clientes).find((c) => c.id === id) || null;
  },
  emailExists(email, exceptId = null) {
    return read(KEYS.clientes).some((c) => norm(c.email) === norm(email) && c.id !== exceptId);
  },
  add(data) {
    const list = read(KEYS.clientes);
    const item = { id: uid(), creado: Date.now(), ...data };
    list.push(item);
    write(KEYS.clientes, list);
    return item;
  },
  update(id, data) {
    const list = read(KEYS.clientes).map((c) => (c.id === id ? { ...c, ...data } : c));
    write(KEYS.clientes, list);
    return list.find((c) => c.id === id);
  },
  /** Elimina el cliente y sus servicios asociados. Devuelve el número de servicios eliminados. */
  remove(id) {
    write(KEYS.clientes, read(KEYS.clientes).filter((c) => c.id !== id));
    const all = read(KEYS.servicios);
    const kept = all.filter((s) => s.clienteId !== id);
    write(KEYS.servicios, kept);
    return all.length - kept.length;
  },
  search(term) {
    const t = norm(term);
    const list = this.all();
    if (!t) return list;
    return list.filter((c) => [c.nombre, c.email, c.telefono, c.direccion].some((v) => norm(v).includes(t)));
  }
};

/* ---------- Servicios ---------- */
export const servicios = {
  all() {
    return read(KEYS.servicios).sort((a, b) => (b.fecha.localeCompare(a.fecha)) || (b.creado - a.creado));
  },
  get(id) {
    return read(KEYS.servicios).find((s) => s.id === id) || null;
  },
  byCliente(clienteId) {
    return this.all().filter((s) => s.clienteId === clienteId);
  },
  nextCode() {
    const max = read(KEYS.servicios).reduce((m, s) => Math.max(m, parseInt(String(s.codigo).replace(/\D/g, ''), 10) || 0), 0);
    return `OS-${String(max + 1).padStart(4, '0')}`;
  },
  add(data) {
    const list = read(KEYS.servicios);
    const item = { id: uid(), codigo: this.nextCode(), creado: Date.now(), ...data };
    list.push(item);
    write(KEYS.servicios, list);
    return item;
  },
  update(id, data) {
    const list = read(KEYS.servicios).map((s) => (s.id === id ? { ...s, ...data } : s));
    write(KEYS.servicios, list);
    return list.find((s) => s.id === id);
  },
  remove(id) {
    write(KEYS.servicios, read(KEYS.servicios).filter((s) => s.id !== id));
  },
  search(term, estado = '') {
    const t = norm(term);
    const nombres = Object.fromEntries(read(KEYS.clientes).map((c) => [c.id, c.nombre]));
    return this.all().filter((s) => {
      if (estado && s.estado !== estado) return false;
      if (!t) return true;
      return [s.codigo, nombres[s.clienteId], s.tipoEquipo, s.marca, s.modelo, s.falla].some((v) => norm(v).includes(t));
    });
  }
};

/* ---------- Estadísticas del panel ---------- */
export function stats() {
  const cs = read(KEYS.clientes);
  const ss = read(KEYS.servicios);
  const count = (estado) => ss.filter((s) => s.estado === estado).length;
  const equipos = new Set(ss.map((s) => [s.clienteId, norm(s.tipoEquipo), norm(s.marca), norm(s.modelo)].join('|')));
  return {
    clientes: cs.length,
    pendientes: count('pendiente') + count('en_proceso'),
    soloPendientes: count('pendiente'),
    enProceso: count('en_proceso'),
    completados: count('completado'),
    cancelados: count('cancelado'),
    equipos: equipos.size,
    total: ss.length
  };
}

/* ---------- Sesión simulada y preferencias ---------- */
export const sesion = {
  get() {
    try { return JSON.parse(localStorage.getItem(KEYS.sesion)); } catch { return null; }
  },
  start(email) {
    localStorage.setItem(KEYS.sesion, JSON.stringify({ email, nombre: DEMO.nombre, inicio: Date.now() }));
  },
  end() {
    localStorage.removeItem(KEYS.sesion);
  }
};

export const preferencias = {
  getTheme() { return document.documentElement.getAttribute('data-theme') || 'light'; },
  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(KEYS.tema, theme);
  }
};
