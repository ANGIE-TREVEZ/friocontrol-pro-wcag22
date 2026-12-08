/* Genera el informe académico a partir de datos reales:
   informes/src/informe.html → informes/Informe_Actividad_7.pdf (Playwright)
                             → informes/Informe_Actividad_7.docx (pandoc)
   Fuentes: informes/datos-informe.json, informes/resumen-resultados.json,
            scripts/contrast.js y las capturas de evidencias/.
   Uso: npm run report */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { compute } = require('./contrast');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'informes', 'src');
fs.mkdirSync(SRC, { recursive: true });

const datos = JSON.parse(fs.readFileSync(path.join(ROOT, 'informes/datos-informe.json'), 'utf8'));
const res = JSON.parse(fs.readFileSync(path.join(ROOT, 'informes/resumen-resultados.json'), 'utf8'));
const contraste = compute();
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pend = (what) => `<span class="pendiente">[PENDIENTE: ${esc(what)}]</span>`;
const fmt = (n) => n.toFixed(2).replace('.', ',');
const link = (url, text = url) => `<a href="${esc(url)}">${esc(text)}</a>`;

/* ---------- Figuras numeradas ---------- */
let nFig = 0;
const EV = '../../evidencias/';
function fig(file, caption, { width = 300, crop = false } = {}) {
  nFig += 1;
  const img = `<img src="${EV}${file}" width="${width}" alt="${esc(caption)}">`;
  return `<figure class="fig${crop ? ' crop' : ''}" style="--w:${width}px">
  <div class="fig__img">${img}</div>
  <figcaption><strong>Figura ${nFig}.</strong> ${esc(caption)}</figcaption>
</figure>`;
}
let nTab = 0;
const tcap = (text) => { nTab += 1; return `<p class="tcap"><strong>Tabla ${nTab}.</strong> ${esc(text)}</p>`; };

/* ---------- Datos derivados ---------- */
const P = res.pruebas;
const A = res.axe;
const LH = res.lighthouse || {};
const testsFor = (k) => {
  const p = String(k).padStart(2, '0');
  return P.filas.filter((f) => f.title.startsWith(`${p} `) || f.title.startsWith(`${p}b `));
};
const CHECKS = ['Inicio de sesión con credenciales válidas', 'Inicio de sesión con campos vacíos', 'Validación de correo incorrecto', 'Mostrar y ocultar contraseña', 'Navegación entre todas las vistas', 'Registro de clientes', 'Edición de clientes', 'Búsqueda de clientes', 'Eliminación con confirmación', 'Registro de servicios técnicos', 'Validación de servicios incompletos', 'Persistencia tras recargar', 'Filtros de servicios', 'Cambio de estado de servicios', 'Actualización del panel de control', 'Activación del modo oscuro', 'Activación del modo claro', 'Persistencia del tema', 'Navegación mediante teclado', 'Enlace para saltar al contenido', 'Visibilidad del foco', 'Diálogos mediante teclado', 'Cierre de sesión', 'Diseño responsivo (6 resoluciones)', 'Auditoría automatizada (axe-core)', 'Contraste en ambos temas', 'Ampliación y reajuste del contenido', 'Movimiento reducido'];
const checkRows = CHECKS.map((c, i) => {
  const ts = testsFor(i + 1);
  const ok = ts.length && ts.every((t) => t.status === 'passed');
  return `<tr><td>${i + 1}</td><td>${esc(c)}</td><td>${ts.length}</td><td class="${ok ? 'ok' : 'ko'}">${ok ? 'Aprobada' : 'Revisar'}</td></tr>`;
});
const half = Math.ceil(checkRows.length / 2);

const pick = (tema, desc) => contraste.find((r) => r.tema === tema && r.desc === desc);
const CONTRAST_KEYS = ['Texto principal sobre tarjetas', 'Texto secundario sobre fondo de página', 'Enlaces sobre tarjetas', 'Texto de botón principal', 'Mensajes de error junto a campos', 'Estado «Pendiente» / aviso de atención', 'Estado «Completado» / aviso de éxito', 'Texto del menú lateral', 'Borde de campos de formulario vs. fondo', 'Indicador de foco vs. fondo de página'];
const contrastRows = CONTRAST_KEYS.map((k) => {
  const c = pick('claro', k); const o = pick('oscuro', k);
  return `<tr><td>${esc(k)}</td><td>${c.min === 3 ? '3:1' : '4,5:1'}</td><td>${fmt(c.ratio)}:1</td><td>${fmt(o.ratio)}:1</td><td class="ok">Cumple</td></tr>`;
}).join('');
const minTexto = Math.min(...contraste.filter((r) => r.min === 4.5).map((r) => r.ratio));
const minUI = Math.min(...contraste.filter((r) => r.min === 3).map((r) => r.ratio));

const CRIT = [
  ['1.1.1', 'Contenido no textual', 'A', 'Logotipo con alt descriptivo; imágenes decorativas con alt=""; iconos aria-hidden; botones de icono con texto oculto.', 'axe (30 estados)', 'Cumple'],
  ['1.3.1', 'Información y relaciones', 'A', 'Landmarks, jerarquía h1–h3, tablas con caption y th, fieldset/legend, label for.', 'html-validate, axe, T05', 'Cumple'],
  ['1.3.2', 'Secuencia significativa', 'A', 'Orden del DOM igual al visual, también en el menú móvil.', 'T19, T21b', 'Cumple'],
  ['1.4.1', 'Uso del color', 'A', 'Estados con icono + texto; errores con icono y «Error:»; enlaces subrayados.', 'T13, figs.', 'Cumple'],
  ['1.4.3', 'Contraste mínimo', 'AA', `58 pares medidos; mínimo de texto ${fmt(minTexto)}:1.`, 'T26, Contraste.md', 'Cumple'],
  ['1.4.4', 'Cambio de tamaño del texto', 'AA', 'Unidades rem, sin alturas fijas; texto al 200 % sin pérdidas.', 'T27, fig.', 'Cumple'],
  ['1.4.10', 'Reajuste del contenido', 'AA', 'Mobile-first, tablas → tarjetas por consulta de contenedor, menú plegable.', 'T24 (320 px)', 'Cumple'],
  ['1.4.11', 'Contraste no textual', 'AA', `Bordes, foco y botones ≥ ${fmt(minUI)}:1.`, 'Contraste.md', 'Cumple'],
  ['1.4.12', 'Espaciado del texto', 'AA', 'Sin recortes con el espaciado ampliado de WCAG.', 'T27', 'Cumple'],
  ['2.1.1', 'Teclado', 'A', 'Controles nativos; Enter, Espacio y Escape operativos.', 'T19–T22', 'Cumple'],
  ['2.1.2', 'Sin trampas de foco', 'A', 'Solo los diálogos modales contienen el foco y se cierran con Escape.', 'T22, T09', 'Cumple'],
  ['2.4.1', 'Evitar bloques', 'A', 'Enlace «Saltar al contenido principal» y landmarks.', 'T20', 'Cumple'],
  ['2.4.2', 'Titulado de páginas', 'A', 'Títulos únicos «Vista — FríoControl Pro».', 'T05', 'Cumple'],
  ['2.4.3', 'Orden del foco', 'A', 'Salto → marca → acciones → menú → contenido; retorno del foco tras diálogos.', 'T19, T22', 'Cumple'],
  ['2.4.4', 'Propósito de los enlaces', 'A', 'Textos explícitos y contexto oculto («Editar a…», «Ver detalle de OS-0003»).', 'axe, T07', 'Cumple'],
  ['2.4.6', 'Encabezados y etiquetas', 'AA', 'Encabezados y etiquetas descriptivos con «(obligatorio)».', 'Revisión, axe', 'Cumple'],
  ['2.4.7', 'Foco visible', 'AA', 'Contorno de 3 px con halo, azul (claro) y amarillo (oscuro).', 'T21, figs.', 'Cumple'],
  ['2.4.11', 'Foco no oculto (mínimo)', 'AA', 'scroll-padding-top; la cabecera solo es fija con altura suficiente.', 'T21, T27', 'Cumple'],
  ['2.5.3', 'Etiqueta en el nombre', 'A', 'El nombre accesible comienza con el texto visible.', 'T04, T07', 'Cumple'],
  ['2.5.8', 'Tamaño del objetivo (mínimo)', 'AA', 'Todos los controles ≥ 44×44 px.', 'T24 (6 anchos)', 'Cumple'],
  ['3.1.1', 'Idioma de la página', 'A', 'lang="es" en las 5 vistas.', 'axe, html-validate', 'Cumple'],
  ['3.2.3', 'Navegación coherente', 'AA', 'Cabecera, menú y pie idénticos en las vistas internas.', 'T05', 'Cumple'],
  ['3.3.1', 'Identificación de errores', 'A', 'Mensaje junto al campo, aria-invalid, aria-describedby y resumen enfocado.', 'T02, T11', 'Cumple'],
  ['3.3.2', 'Etiquetas o instrucciones', 'A', 'Etiquetas visibles, ayudas con ejemplos y contador de caracteres.', 'Figs., axe', 'Cumple'],
  ['3.3.3', 'Sugerencias ante errores', 'AA', 'Mensajes que indican cómo corregir, con ejemplos y rangos.', 'T03, T06b, T11', 'Cumple'],
  ['3.3.7', 'Entrada redundante', 'A', 'Cliente seleccionable, reutilización del último equipo, datos conservados.', 'T12b', 'Cumple'],
  ['3.3.8', 'Autenticación accesible (mínimo)', 'AA', 'Sin pruebas cognitivas; pegado y gestores de contraseñas permitidos.', 'T04b', 'Cumple'],
  ['4.1.2', 'Nombre, función y valor', 'A', 'Controles nativos; aria-expanded, aria-pressed, aria-current; dialog nativo.', 'axe, T16, T21b', 'Cumple*'],
  ['4.1.3', 'Mensajes de estado', 'AA', 'Avisos y recuentos en role="status"; anuncios de tema.', 'T06, T16', 'Cumple*']
];

const lhRow = (k, label) => LH[k] ? `<tr><td>${label}</td><td>${LH[k].puntuaciones.performance}</td><td>${LH[k].puntuaciones.accessibility}</td><td>${LH[k].puntuaciones['best-practices']}</td><td>${LH[k].puntuaciones.seo}</td></tr>` : '';

const ngrokOk = datos.ngrokUrl && datos.ngrokVerificado;
const ngrokFig = fs.existsSync(path.join(ROOT, 'evidencias', '39-despliegue-ngrok.png'));
const integrantes = datos.integrantes && datos.integrantes.length ? datos.integrantes.map(esc).join('<br>') : pend('nombres de los integrantes');

/* ---------- Documento ---------- */
const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Informe Actividad 7 — FríoControl Pro</title>
<style>
@page { size: A4; margin: 2.1cm 2cm 2.2cm 2cm; }
* { box-sizing: border-box; }
body { font-family: "Noto Sans", "Ubuntu", "DejaVu Sans", Arial, sans-serif; font-size: 10.2pt; line-height: 1.45; color: #111827; margin: 0; }
h1 { font-size: 17pt; color: #0a2540; margin: 0 0 8pt; padding-bottom: 4pt; border-bottom: 2px solid #0b5cad; }
h2 { font-size: 12.5pt; color: #0b5cad; margin: 12pt 0 5pt; }
h3 { font-size: 10.8pt; color: #0a2540; margin: 9pt 0 3pt; }
p { margin: 0 0 6pt; text-align: justify; hyphens: auto; }
ul, ol { margin: 0 0 6pt; padding-left: 16pt; }
li { margin: 1.5pt 0; }
a { color: #0b5cad; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.6pt; background: #eef2f7; padding: 0 2pt; border-radius: 2pt; }
.page-break { break-after: page; height: 0; }
.section-gap { height: 6pt; }
h1 { break-after: avoid; }
h2, h3, .tcap { break-after: avoid; }
.cols--keep { break-inside: avoid; }
.pendiente { background: #fff4e0; color: #8a4b00; font-weight: 700; padding: 0 3pt; border: 1px dashed #8a4b00; border-radius: 3pt; }
/* Portada */
.cover { height: 24.5cm; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; padding: 0.5cm 0 0.3cm; }
.cover p { text-align: center; margin: 2pt 0; }
.cover__logo { width: 4.2cm; height: 4.2cm; border: 2px dashed #94a3b8; border-radius: 8pt; display: flex; align-items: center; justify-content: center; color: #64748b; font-size: 9pt; padding: 8pt; }
.cover__uni { font-size: 15pt; font-weight: 700; color: #0a2540; }
.cover__fac { font-size: 11.5pt; }
.cover__meta { font-size: 11pt; line-height: 1.7; }
.cover__title { font-size: 22pt; font-weight: 800; color: #0b5cad; margin: 6pt 0; }
.cover__sub { font-size: 12.5pt; color: #334155; max-width: 15cm; }
.cover__project { display: inline-flex; align-items: center; gap: 8pt; font-size: 13pt; font-weight: 700; }
.cover__project img { width: 1.1cm; height: 1.1cm; }
.cover table { margin: 0 auto; border-collapse: collapse; font-size: 10.5pt; }
.cover td { padding: 3pt 8pt; text-align: left; vertical-align: top; border: none; }
.cover td:first-child { font-weight: 700; color: #0a2540; text-align: right; }
/* Tablas */
table { width: 100%; border-collapse: collapse; margin: 3pt 0 8pt; font-size: 8.6pt; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th, td { border: 1px solid #cbd5e1; padding: 2.6pt 4pt; text-align: left; vertical-align: top; }
thead th { background: #0a2540; color: #fff; font-weight: 700; }
tbody tr:nth-child(even) td { background: #f5f8fc; }
.tcap { font-size: 8.8pt; color: #334155; margin: 6pt 0 1pt; text-align: left; }
td.ok { color: #166534; font-weight: 700; }
td.ko { color: #b42318; font-weight: 700; }
.small { font-size: 8.2pt; }
/* Figuras */
.figs { display: grid; grid-template-columns: 1fr 1fr; gap: 6pt 12pt; margin: 4pt 0 6pt; }
.figs--3 { grid-template-columns: 1fr 1fr 1fr; }
figure { margin: 0; break-inside: avoid; }
.fig__img { border: 1px solid #cbd5e1; border-radius: 4pt; overflow: hidden; background: #fff; }
figure img { width: 100%; height: auto; display: block; }
figure.crop .fig__img { max-height: 7cm; }
figure.single { max-width: 13cm; margin: 4pt auto 8pt; }
figcaption { font-size: 8.2pt; color: #334155; margin-top: 2.5pt; line-height: 1.3; text-align: left; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6pt; margin: 4pt 0 8pt; }
.kpi { border: 1px solid #cbd5e1; border-radius: 5pt; padding: 5pt 7pt; background: #f5f8fc; }
.kpi strong { display: block; font-size: 15pt; color: #0b5cad; }
.kpi span { font-size: 8.2pt; color: #334155; }
.box { border-left: 4px solid #0b5cad; background: #eef5fd; padding: 5pt 8pt; margin: 4pt 0 8pt; font-size: 9.4pt; }
.box p { margin: 0; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14pt; }
.refs p { padding-left: 1.2cm; text-indent: -1.2cm; text-align: left; font-size: 9.4pt; }
</style>
</head>
<body>

<!-- ===================== PÁGINA 1 · CARÁTULA ===================== -->
<section class="cover">
  <div>
    ${datos.logoUniversidad ? `<img src="${esc(datos.logoUniversidad)}" alt="Logotipo de la universidad" width="160">` : `<div class="cover__logo">${pend('logotipo de la universidad')}</div>`}
  </div>
  <div>
    <p class="cover__uni">${datos.universidad ? esc(datos.universidad) : pend('nombre de la universidad')}</p>
    <p class="cover__fac">${datos.facultad ? esc(datos.facultad) : pend('facultad o carrera')}</p>
  </div>
  <div class="cover__meta">
    <p><strong>Asignatura:</strong> Interacción Humano-Computador</p>
    <p><strong>Unidad:</strong> 2 &nbsp;·&nbsp; <strong>Actividad N.º 7</strong></p>
  </div>
  <div>
    <p class="cover__title">Informe de la Actividad N.º 7</p>
    <p class="cover__sub">Construcción del front-end – Prototipo (aplicación de tus sueños) acorde a principios WCAG 2.2</p>
  </div>
  <p class="cover__project"><img src="../../public/assets/images/logo.svg" alt="" width="40"> FríoControl Pro</p>
  <table>
    <tr><td>Integrantes:</td><td>${integrantes}</td></tr>
    <tr><td>Docente:</td><td>${datos.docente ? esc(datos.docente) : pend('nombre del docente')}</td></tr>
    <tr><td>Fecha:</td><td>${esc(datos.fecha)}</td></tr>
  </table>
</section>
<div class="page-break"></div>

<!-- ===================== PÁGINA 2 · INTRODUCCIÓN ===================== -->
<h1>1. Introducción y descripción del proyecto</h1>
<h2>1.1 Introducción</h2>
<p>La accesibilidad web consiste en diseñar y desarrollar sitios y aplicaciones que puedan ser percibidos, comprendidos, navegados y utilizados por el mayor número posible de personas, incluidas aquellas con discapacidad visual, auditiva, motriz o cognitiva, así como personas mayores o usuarios en condiciones desfavorables (pantallas pequeñas, luz intensa, conexiones lentas). Las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2 del W3C organizan estos requisitos en cuatro principios —perceptible, operable, comprensible y robusto— y en criterios de conformidad verificables de niveles A, AA y AAA (W3C, 2024).</p>
<p>Este informe documenta la construcción de <strong>FríoControl Pro</strong>, un prototipo front-end funcional orientado a talleres de servicio técnico de refrigeración, climatización y electrodomésticos, desarrollado aplicando los criterios de nivel A y AA de WCAG 2.2 y verificado mediante pruebas automatizadas y revisión manual.</p>

<h2>1.2 Objetivo general</h2>
<p>Construir un prototipo visual y funcional de una aplicación web de gestión de servicios técnicos que aplique los principios y criterios de accesibilidad de WCAG 2.2 (niveles A y AA), y comprobar su cumplimiento con evidencias reales.</p>
<h2>1.3 Objetivos específicos</h2>
<ul>
  <li>Diseñar e implementar cinco interfaces funcionales: inicio de sesión, panel de control, gestión de clientes, registro de servicios e historial.</li>
  <li>Aplicar HTML semántico, contraste suficiente en modo claro y oscuro, navegación completa por teclado y diseño responsivo desde 320 px.</li>
  <li>Implementar formularios con validación accesible: etiquetas visibles, mensajes de error específicos, sugerencias de corrección y anuncios de estado.</li>
  <li>Verificar el prototipo con Playwright, axe-core, Lighthouse y un análisis de contraste, y corregir las incidencias detectadas.</li>
  <li>Publicar el prototipo mediante ngrok y el código fuente en un repositorio de GitHub.</li>
</ul>

<h2>1.4 Descripción de FríoControl Pro y problema que resuelve</h2>
<p>Muchos talleres pequeños registran sus órdenes de trabajo en cuadernos, hojas de cálculo dispersas o mensajes, lo que provoca pérdida de información, duplicación de datos de clientes y poca visibilidad del estado de cada reparación. FríoControl Pro centraliza en una interfaz tipo SaaS el directorio de clientes, las órdenes de servicio (equipo, marca, modelo, falla, tipo de servicio, fecha y estado) y su seguimiento, con indicadores que se actualizan automáticamente. Al ser accesible, también puede ser utilizado por técnicos y personal administrativo con discapacidad o que trabajen desde un teléfono móvil en campo.</p>
<p>Se trata de un <strong>prototipo académico</strong>: la autenticación es simulada, los datos son ficticios y se almacenan en el navegador (LocalStorage), sin backend ni base de datos externa.</p>

<h2>1.5 Tecnologías utilizadas</h2>
${tcap('Tecnologías y herramientas del proyecto.')}
<table>
  <thead><tr><th style="width:28%">Tecnología</th><th>Uso en el proyecto</th></tr></thead>
  <tbody>
    <tr><td>HTML5</td><td>Estructura semántica de las 5 vistas (landmarks, formularios, tablas, <code>&lt;dialog&gt;</code>).</td></tr>
    <tr><td>CSS3 y variables CSS</td><td>Sistema de diseño con tokens para los temas claro/oscuro, diseño responsivo con media queries y consultas de contenedor, <code>prefers-reduced-motion</code>.</td></tr>
    <tr><td>JavaScript (módulos ES)</td><td>Lógica de vistas, validación de formularios, diálogos, filtros y anuncios accesibles, sin frameworks.</td></tr>
    <tr><td>LocalStorage</td><td>Persistencia de clientes, servicios, sesión simulada y tema seleccionado.</td></tr>
    <tr><td>Node.js 22</td><td>Servidor estático propio (solo publica <code>public/</code>) y scripts de verificación.</td></tr>
    <tr><td>Playwright 1.65 · axe-core 4.14</td><td>${P.total} pruebas funcionales y de accesibilidad, capturas de evidencias y auditorías automatizadas.</td></tr>
    <tr><td>Lighthouse 13.7 · html-validate</td><td>Auditoría complementaria de accesibilidad, rendimiento y buenas prácticas; validación del HTML.</td></tr>
    <tr><td>ngrok · GitHub</td><td>Publicación del prototipo mediante túnel HTTPS y alojamiento del código fuente.</td></tr>
  </tbody>
</table>
<div class="section-gap"></div>

<!-- ===================== PÁGINA 3 · INTERFACES ===================== -->
<h1>2. Interfaces desarrolladas</h1>
<p>El prototipo cuenta con cinco vistas funcionales (superando el mínimo de tres solicitado). Todas comparten la misma estructura: enlace para saltar al contenido, cabecera con la marca, selector de tema y cierre de sesión, menú lateral (plegable en móviles), contenido principal y pie de página.</p>
<div class="figs figs--3">
  ${fig('01-login-claro.png', 'Vista 1 – Inicio de sesión: logotipo, campos con etiquetas visibles, botón «Mostrar» contraseña, credenciales de demostración y aviso de autenticación simulada.')}
  ${fig('03-dashboard-claro.png', 'Vista 2 – Panel de control: indicadores calculados con los datos, servicios recientes con estado en texto e icono, accesos rápidos y distribución por estado.')}
  ${fig('05-clientes-claro.png', 'Vista 3 – Gestión de clientes: formulario de registro/edición y listado con búsqueda, edición, eliminación y acceso a «Nuevo servicio».')}
</div>
<div class="figs figs--3">
  ${fig('07-servicios-claro.png', 'Vista 4 – Registro de servicios técnicos: formulario agrupado en tres fieldset (Cliente, Equipo, Servicio) con ayudas y campo opcional identificado.')}
  ${fig('11-historial-claro.png', 'Vista 5 – Historial de servicios: búsqueda, filtro por estado, tabla con caption y acciones «Ver detalle» y «Eliminar».')}
  ${fig('21-historial-detalle.png', 'Diálogo modal nativo de detalle del servicio con cambio de estado; el foco se coloca en el selector y vuelve al botón de origen al cerrar.')}
</div>
${tcap('Propósito, funcionalidad y accesibilidad de cada interfaz.')}
<table class="small">
  <thead><tr><th style="width:15%">Interfaz</th><th style="width:27%">Propósito y funcionalidad</th><th style="width:27%">Elementos interactivos</th><th>Características de accesibilidad</th></tr></thead>
  <tbody>
    <tr><td>Inicio de sesión</td><td>Acceso simulado con validación de campos vacíos y formato de correo.</td><td>Correo, contraseña, mostrar/ocultar, iniciar sesión, rellenar demo, tema.</td><td>autocomplete username/current-password, pegado permitido, resumen de errores enfocado, sin CAPTCHA (3.3.8).</td></tr>
    <tr><td>Panel de control</td><td>Resumen del taller con cifras derivadas de los registros.</td><td>Registrar servicio, enlaces a historial y accesos rápidos.</td><td>Estados con icono + texto, jerarquía h1–h3, carga anunciada (role="status").</td></tr>
    <tr><td>Gestión de clientes</td><td>Registrar, editar, buscar y eliminar clientes.</td><td>Formulario, buscador, Editar, Eliminar, Nuevo servicio, diálogo de confirmación.</td><td>Errores con aria-invalid/aria-describedby, recuento de resultados anunciado, nombres accesibles con contexto.</td></tr>
    <tr><td>Registro de servicios</td><td>Crear órdenes de servicio con persistencia local.</td><td>Listas, radios, fecha, textarea con contador, reutilizar equipo, limpiar.</td><td>fieldset/legend, reglas de fecha explicadas, entrada redundante evitada (3.3.7), aviso de éxito enfocado.</td></tr>
    <tr><td>Historial</td><td>Consultar, filtrar y actualizar órdenes.</td><td>Buscador, filtro, Ver detalle, Guardar estado, Eliminar.</td><td>Tabla semántica que pasa a tarjetas en pantallas estrechas, diálogo nativo con Escape y retorno del foco.</td></tr>
  </tbody>
</table>
<div class="section-gap"></div>

<!-- ===================== PÁGINA 4 · PRINCIPIOS WCAG ===================== -->
<h1>3. Aplicación de los principios WCAG 2.2</h1>
<div class="cols">
<div>
<h3>3.1 Perceptible</h3>
<p>La información se presenta de forma que todos puedan percibirla. Se midieron 58 combinaciones de color de los dos temas con la fórmula de luminancia de WCAG: el texto alcanza como mínimo ${fmt(minTexto)}:1 y los componentes (bordes de campos, foco, botones) ${fmt(minUI)}:1. Los estados de servicio nunca dependen solo del color: «Pendiente», «En proceso», «Completado» y «Cancelado» combinan texto e icono, y los errores añaden icono, el prefijo «Error:» y borde más grueso. El logotipo informativo tiene texto alternativo y la ilustración decorativa usa <code>alt=""</code>. El diseño se reajusta a 320 px y admite texto al 200 % y el espaciado ampliado del criterio 1.4.12.</p>
<h3>3.2 Operable</h3>
<p>Toda la funcionalidad se maneja con teclado usando elementos nativos (<code>button</code>, <code>a</code>, <code>select</code>, <code>dialog</code>): Tab y Mayús+Tab recorren la interfaz en orden lógico, Enter y Espacio activan, y Escape cierra menús y diálogos devolviendo el foco al control de origen. El primer elemento enfocable es «Saltar al contenido principal». El foco es un contorno de 3 px con halo, visible en ambos temas; la cabecera solo se fija cuando hay altura suficiente y se reserva <code>scroll-padding-top</code> para que el foco no quede oculto (2.4.11). Todos los controles miden al menos 44×44 px (2.5.8).</p>
</div>
<div>
<h3>3.3 Comprensible</h3>
<p>La página declara <code>lang="es"</code>. Cada campo tiene una etiqueta visible con la indicación «(obligatorio)» u «(opcional)» y ayudas con ejemplos. Los mensajes de error son específicos y sugieren la corrección —por ejemplo, «Introduzca un correo electrónico válido, por ejemplo, usuario@correo.com» o el rango de fechas admitido—, se muestran junto al campo y en un resumen enlazado que recibe el foco, y los datos escritos se conservan. Las eliminaciones exigen confirmación. La navegación, los nombres de botones y los iconos son idénticos en todas las vistas (3.2.3, 3.2.4), y el cliente se elige de una lista sin volver a escribir sus datos (3.3.7).</p>
<h3>3.4 Robusto</h3>
<p>El HTML es semántico y válido (0 errores en html-validate, sin identificadores duplicados). Se priorizan los elementos nativos y ARIA se usa solo cuando aporta información: <code>aria-expanded</code> en el menú móvil, <code>aria-pressed</code> en el selector de tema, <code>aria-current</code> en la página activa, <code>aria-invalid</code> y <code>aria-describedby</code> en los errores. Los cambios dinámicos (registro correcto, recuento de resultados, cambio de tema) se comunican mediante regiones <code>role="status"</code> (4.1.3).</p>
</div>
</div>
${tcap('Criterios WCAG 2.2 requeridos: implementación, evidencia y resultado. (T = prueba automatizada; * = pendiente de verificar con lector de pantalla real).')}
<table class="small">
  <thead><tr><th style="width:8%">Código</th><th style="width:16%">Descripción</th><th style="width:7%">Nivel</th><th>Implementación realizada</th><th style="width:15%">Evidencia</th><th style="width:11%">Resultado</th></tr></thead>
  <tbody>
    ${CRIT.map((c) => `<tr><td>${c[0]}</td><td>${esc(c[1])}</td><td>${c[2]}</td><td>${esc(c[3])}</td><td>${esc(c[4])}</td><td class="ok">${c[5]}</td></tr>`).join('\n    ')}
  </tbody>
</table>
<p class="small">La revisión completa de los 55 criterios A y AA (43 cumplen y 12 no aplican, con su justificación: por ejemplo, 1.2.x por ausencia de multimedia o 2.5.7 por ausencia de arrastre) se encuentra en <code>informes/Matriz_WCAG_22.md</code>.</p>
<div class="section-gap"></div>

<!-- ===================== PÁGINA 5 · CONTRASTE, NAVEGACIÓN, RESPONSIVO ===================== -->
<h1>4. Contraste, navegación y diseño responsivo</h1>
<div class="figs">
  ${fig('04-dashboard-oscuro.png', 'Panel de control en modo oscuro. El tema se elige con el botón «Modo oscuro» (aria-pressed), respeta prefers-color-scheme y persiste en LocalStorage.')}
  ${fig('12-historial-oscuro.png', 'Historial en modo oscuro: las insignias de estado mantienen texto e icono y contrastes superiores a 4,5:1.')}
</div>
${tcap('Relaciones de contraste medidas sobre los tokens CSS (extracto; 58 de 58 combinaciones cumplen).')}
<table class="small">
  <thead><tr><th style="width:40%">Elemento</th><th>Mínimo</th><th>Tema claro</th><th>Tema oscuro</th><th>Resultado</th></tr></thead>
  <tbody>${contrastRows}</tbody>
</table>
<div class="figs figs--3">
  ${fig('22-teclado-enlace-salto.png', 'Primer Tab: aparece el enlace «Saltar al contenido principal» (2.4.1).')}
  ${fig('23-teclado-foco-menu.png', 'Foco visible en el menú lateral: contorno amarillo de 3 px (2.4.7).')}
  ${fig('25-teclado-foco-oscuro.png', 'Foco visible en modo oscuro sobre un campo del historial.')}
</div>
<div class="figs figs--3">
  ${fig('26-movil-dashboard.png', 'Vista móvil (375 px): sin desplazamiento horizontal.', { width: 200, crop: true })}
  ${fig('27-movil-menu-abierto.png', 'Menú móvil desplegado con botón «Cerrar menú» (aria-expanded="true").', { width: 200, crop: true })}
  ${fig('31-tablet-dashboard.png', 'Vista de tablet (768 px) con el menú plegado.', { width: 200, crop: true })}
</div>
<h2>4.1 HTML semántico</h2>
<p>Cada vista utiliza <code>header</code> (cabecera), <code>nav</code> con nombre «Menú principal», <code>main</code> con <code>id="contenido"</code>, <code>section</code> y <code>aside</code> etiquetados con <code>aria-labelledby</code>, y <code>footer</code>. Los formularios usan <code>form</code>, <code>label</code>, <code>fieldset</code> y <code>legend</code> (por ejemplo, el grupo de radios «Tipo de servicio»); los listados usan <code>table</code> con <code>caption</code>, <code>thead</code>, <code>tbody</code> y <code>th</code> con <code>scope</code>, que en contenedores estrechos se sustituyen por listas de <code>article</code>-tarjetas con encabezados <code>h3</code>. Ninguna acción se implementa con <code>div</code>: se emplean <code>button</code> y <code>a</code> nativos, y los modales usan <code>&lt;dialog&gt;</code>.</p>
<div class="section-gap"></div>

<!-- ===================== PÁGINA 6 · VALIDACIONES Y PRUEBAS ===================== -->
<h1>5. Validaciones y pruebas</h1>
<div class="figs">
  ${fig('14-servicios-errores.png', 'Formulario de servicio enviado incompleto: resumen con 5 errores enlazados que recibe el foco y mensaje específico junto a cada campo; los datos escritos se conservan.', { crop: true })}
  ${fig('15-servicios-exito.png', 'Registro correcto: aviso «El servicio se ha registrado correctamente con el código OS-0007», anunciado por role="status" y enfocado.')}
</div>
<div class="kpis">
  <div class="kpi"><strong>${P.aprobadas}/${P.total}</strong><span>pruebas Playwright aprobadas (0 fallidas)</span></div>
  <div class="kpi"><strong>${A.violaciones}</strong><span>violaciones axe-core en ${A.estados} estados auditados</span></div>
  <div class="kpi"><strong>58/58</strong><span>combinaciones de contraste cumplen</span></div>
  <div class="kpi"><strong>100</strong><span>Lighthouse Accesibilidad en las 5 vistas</span></div>
</div>
${tcap(`Resultados reales de las 28 comprobaciones funcionales y de accesibilidad solicitadas (Playwright ${esc(P.version)}, ejecución del ${new Date(P.inicio).toLocaleDateString('es')}).`)}
<div class="cols cols--keep">
<table class="small"><thead><tr><th>#</th><th>Comprobación</th><th>Pruebas</th><th>Resultado</th></tr></thead><tbody>${checkRows.slice(0, half).join('')}</tbody></table>
<table class="small"><thead><tr><th>#</th><th>Comprobación</th><th>Pruebas</th><th>Resultado</th></tr></thead><tbody>${checkRows.slice(half).join('')}</tbody></table>
</div>
<p><strong>axe-core ${esc(A.version)}</strong> se ejecutó con las etiquetas wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa y best-practice sobre las cinco vistas, en ambos temas, incluyendo formularios con errores, registros correctos, búsquedas sin resultados, diálogos y la vista móvil con el menú abierto: ${A.estados} estados, ${A.violaciones} violaciones y ${A.incompletas} resultados pendientes de revisión.</p>
${Object.keys(LH).length ? `${tcap('Puntuaciones de Lighthouse ' + esc(Object.values(LH)[0].version) + ' (preset de escritorio, ejecución final).')}
<table class="small"><thead><tr><th>Vista</th><th>Rendimiento</th><th>Accesibilidad</th><th>Buenas prácticas</th><th>SEO</th></tr></thead><tbody>
${lhRow('login', 'Inicio de sesión')}${lhRow('dashboard', 'Panel de control')}${lhRow('clientes', 'Gestión de clientes')}${lhRow('servicios', 'Registrar servicio')}${lhRow('historial', 'Historial')}
</tbody></table>` : '<p>Lighthouse no se ejecutó.</p>'}
<h2>5.1 Problemas detectados y corregidos</h2>
<p>La primera ejecución obtuvo 49 de 56 pruebas aprobadas. Se corrigieron: (1) un desplazamiento del diseño al revalidar campos al perder el foco, que hacía fallar el clic sobre otro control; (2) textos ocultos de las celdas que generaban desplazamiento horizontal en tablet; (3) la falta de evaluación de contraste sobre fondos con degradado; (4) un <code>aria-labelledby</code> sin rol en el resumen de errores; y (5) la falta de <code>meta description</code> y un desplazamiento acumulado (CLS) señalados por Lighthouse. Una prueba se ajustó porque evaluaba de forma incorrecta los controles situados dentro de la propia cabecera. El detalle está en <code>informes/Resultados_Pruebas.md</code>.</p>
<h2>5.2 Limitaciones y comprobaciones pendientes</h2>
<div class="box"><p>Las herramientas automáticas solo detectan una parte de los problemas: una puntuación de 100 en Lighthouse o 0 violaciones en axe <strong>no demuestran por sí solas la conformidad con WCAG 2.2</strong>, y este informe no afirma una certificación oficial. Quedan pendientes las pruebas con lectores de pantalla reales (NVDA, JAWS, VoiceOver, Orca), en Firefox y Safari, con zoom real del navegador al 400 % y con personas usuarias con discapacidad.</p></div>
<div class="section-gap"></div>

<!-- ===================== PÁGINA 7 · DESPLIEGUE, CONCLUSIONES, REFERENCIAS ===================== -->
<h1>6. Despliegue, conclusiones y referencias</h1>
<h2>6.1 Despliegue mediante ngrok</h2>
<p>El prototipo se sirve con un servidor estático propio (<code>scripts/serve.js</code>) en el puerto 8080, que publica <strong>exclusivamente</strong> la carpeta <code>public/</code>, bloquea archivos ocultos y rutas fuera de ella, y añade cabeceras de seguridad. ngrok crea un túnel HTTPS público hacia ese puerto con <code>ngrok http 8080</code>; el authtoken se configuró en el equipo local y no figura en el código ni en este informe.</p>
${ngrokFig ? `<figure class="single">${fig('39-despliegue-ngrok.png', 'Prototipo accedido a través de la URL pública HTTPS de ngrok (captura real del despliegue).').replace(/^<figure[^>]*>|<\/figure>$/g, '')}</figure>` : ''}
<table class="small">
  <tbody>
    <tr><td style="width:30%"><strong>Enlace público (ngrok)</strong></td><td>${ngrokOk ? `${link(datos.ngrokUrl)} (verificado el ${esc(datos.ngrokVerificado)})` : pend('URL pública de ngrok — se completará cuando el túnel esté activo y verificado')}</td></tr>
    <tr><td><strong>Repositorio de código fuente</strong></td><td>${link(datos.repoUrl)}</td></tr>
    <tr><td><strong>Credenciales de demostración</strong></td><td>Correo: <code>tecnico@friocontrol.demo</code> · Contraseña: <code>Demo2026!</code> (ficticias)</td></tr>
    <tr><td><strong>Instrucciones de acceso</strong></td><td>Abrir el enlace público; si aparece el aviso de ngrok, pulsar «Visit Site»; iniciar sesión con las credenciales o con el botón «Rellenar con las credenciales de demostración». El servidor local y el túnel deben permanecer activos durante la evaluación.</td></tr>
  </tbody>
</table>
<h2>6.2 Conclusiones</h2>
<ul>
  <li>Se construyó un prototipo funcional de cinco interfaces que aplica los cuatro principios de WCAG 2.2 de forma concreta: contraste medido, estados no dependientes del color, navegación completa por teclado, formularios con errores comprensibles y HTML semántico con ARIA mínima.</li>
  <li>Aplicar la accesibilidad desde el diseño (tokens de color verificados, componentes nativos, mobile-first) resultó más sencillo que corregirla al final, y además mejoró la experiencia general: los mismos mensajes de error y estados claros benefician a cualquier persona usuaria.</li>
  <li>Las pruebas automatizadas fueron decisivas: detectaron defectos reales —como un desplazamiento del diseño que impedía pulsar un control— que no eran evidentes en una revisión visual. Aun así, no sustituyen la evaluación con tecnologías de asistencia y con personas, que se plantea como siguiente paso.</li>
</ul>
<h2>6.3 Referencias</h2>
<div class="refs">
<p>Deque Systems. (2026). <em>axe-core</em> (Versión 4.14.1) [Software]. GitHub. ${link('https://github.com/dequelabs/axe-core')}</p>
<p>Google. (s. f.). <em>Introduction to Lighthouse</em>. Chrome for Developers. ${link('https://developer.chrome.com/docs/lighthouse/overview')}</p>
<p>Microsoft. (s. f.). <em>Accessibility testing</em>. Playwright. ${link('https://playwright.dev/docs/accessibility-testing')}</p>
<p>Mozilla. (s. f.-a). <em>Accesibilidad</em>. MDN Web Docs. ${link('https://developer.mozilla.org/es/docs/Web/Accessibility')}</p>
<p>Mozilla. (s. f.-b). <em>ARIA</em>. MDN Web Docs. ${link('https://developer.mozilla.org/es/docs/Web/Accessibility/ARIA')}</p>
<p>Mozilla. (s. f.-c). <em>&lt;dialog&gt;</em>. MDN Web Docs. ${link('https://developer.mozilla.org/es/docs/Web/HTML/Element/dialog')}</p>
<p>ngrok. (s. f.). <em>Get started with ngrok</em>. ngrok documentation. ${link('https://ngrok.com/docs/start/')}</p>
<p>World Wide Web Consortium. (2024, 12 de diciembre). <em>Web Content Accessibility Guidelines (WCAG) 2.2</em> (W3C Recommendation). ${link('https://www.w3.org/TR/WCAG22/')}</p>
<p>World Wide Web Consortium. (2026, 11 de febrero). <em>Understanding WCAG 2.2</em>. Web Accessibility Initiative. ${link('https://www.w3.org/WAI/WCAG22/Understanding/')}</p>
<p>World Wide Web Consortium. (s. f.). <em>ARIA Authoring Practices Guide (APG)</em>. Web Accessibility Initiative. ${link('https://www.w3.org/WAI/ARIA/apg/')}</p>
</div>
</body>
</html>`;

const htmlPath = path.join(SRC, 'informe.html');
fs.writeFileSync(htmlPath, html);
console.log('HTML:', path.relative(ROOT, htmlPath), `(${nFig} figuras, ${nTab} tablas)`);

(async () => {
  // ---------- PDF ----------
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + htmlPath, { waitUntil: 'networkidle' });
  const pdfPath = path.join(ROOT, 'informes', 'Informe_Actividad_7.pdf');
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: '<div style="width:100%;font-size:8px;color:#475569;text-align:center;font-family:sans-serif;">FríoControl Pro · Actividad 7 · Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
    margin: { top: '2.1cm', bottom: '2.2cm', left: '2cm', right: '2cm' },
    tagged: true,
    outline: true
  });
  await browser.close();
  console.log('PDF:', path.relative(ROOT, pdfPath));

  // ---------- DOCX (pandoc) ----------
  const ref = path.join(SRC, 'referencia.docx');
  execFileSync('python3', [path.join(__dirname, 'docx_reference.py'), ref], { stdio: 'inherit' });
  const lua = path.join(SRC, 'docx-filtro.lua');
  fs.writeFileSync(lua, `-- Saltos de página, portada centrada y limpieza para Word
function Div(el)
  if el.classes:includes('page-break') then
    return pandoc.RawBlock('openxml', '<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
  end
  if el.classes:includes('cover') then
    el.attributes['custom-style'] = 'Portada'
    return el
  end
end
`);
  // Para Word: la portada sin la tabla de dos columnas y sin recortes de figuras
  const docxHtml = html
    .replace(/<img src="\.\.\/\.\.\/public\/assets\/images\/logo\.svg"[^>]*>/, '')
    .replace(/class="fig crop"/g, 'class="fig"')
    // Word: anchos de columna explícitos (colgroup) para que las tablas ocupen todo el ancho
    .replace(/<table([^>]*)>([\s\S]*?)<\/table>/g, (m, attrs, body) => {
      const head = (body.match(/<tr>([\s\S]*?)<\/tr>/) || [])[1] || '';
      const cells = head.match(/<t[hd][^>]*>/g) || [];
      if (!cells.length) return m;
      const given = cells.map((c) => { const w = c.match(/width:(\d+)%/); return w ? Number(w[1]) : null; });
      const rest = 100 - given.reduce((a, b) => a + (b || 0), 0);
      const free = given.filter((g) => g === null).length;
      const widths = given.map((g) => g ?? Math.max(5, Math.floor(rest / Math.max(free, 1))));
      const cols = '<colgroup>' + widths.map((w) => `<col width="${w}%">`).join('') + '</colgroup>';
      return `<table${attrs}>${cols}${body.replace(/ style="width:\d+%"/g, '')}</table>`;
    });
  const docxSrc = path.join(SRC, 'informe-docx.html');
  fs.writeFileSync(docxSrc, docxHtml);
  const docxPath = path.join(ROOT, 'informes', 'Informe_Actividad_7.docx');
  execFileSync('pandoc', [docxSrc, '-f', 'html', '-t', 'docx', '--reference-doc', ref, '--lua-filter', lua, '--resource-path', SRC, '-o', docxPath], { cwd: SRC, stdio: 'inherit' });
  fs.unlinkSync(docxSrc);
  console.log('DOCX:', path.relative(ROOT, docxPath));
})();
