# Resultados de pruebas — FríoControl Pro

Todos los datos de este documento provienen de ejecuciones reales y se pueden reproducir con `npm run test:all`. Los archivos en bruto están en `informes/ejecuciones/`.

## Entorno

| Elemento | Versión / valor |
|---|---|
| Sistema operativo | Ubuntu (Linux 7.0), escritorio |
| Node.js | 22.16.0 |
| Playwright (`@playwright/test`) | 1.65.2, navegador Chromium |
| axe-core (`@axe-core/playwright`) | 4.14.1 |
| html-validate | 11.27 (`html-validate:recommended`) |
| Lighthouse | 13.7.0 (preset escritorio) sobre Google Chrome 147 |
| Servidor | `scripts/serve.js` en `http://127.0.0.1:8080` |

## Resumen de la ejecución final (8 de diciembre de 2026, 01:02 h, hora local)

| Herramienta | Resultado |
|---|---|
| Pruebas Playwright | **56 ejecutadas · 56 aprobadas · 0 fallidas** (17,4 s) |
| axe-core | **30 estados auditados · 0 violaciones · 0 resultados incompletos** · 1346 comprobaciones superadas en total |
| Contraste (`scripts/contrast.js`) | **58 de 58 combinaciones cumplen** (texto ≥ 4,5:1, componentes ≥ 3:1) |
| Validación HTML | **5 de 5 páginas sin errores** |
| Lighthouse (5 vistas) | Rendimiento 100 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100 en las cinco vistas |
| Capturas de evidencias | 7 pruebas de captura aprobadas; 36 capturas PNG en total (incluye 5 de resultados generadas con scripts/capture-extra.js) |

## Historial de ejecuciones y problemas corregidos

| Ejecución | Fecha (UTC) | Aprobadas | Fallidas |
|---|---|---|---|
| 1 · inicial | 2026-12-08 05:36 | 49 | 7 |
| 2 · tras correcciones | 2026-12-08 05:39 | 56 | 0 |
| Final · tras ajustes de diseño y Lighthouse | 2026-12-08 06:02 | 56 | 0 |

**Fallos de la ejecución 1 y cómo se corrigieron:**

| # | Prueba fallida | Causa real | Corrección |
|---|---|---|---|
| 1 a 4 | T25 clientes y servicios (temas claro y oscuro) | **Defecto de la aplicación:** el formulario revalidaba los campos al perder el foco. Al pulsar un botón de opción, el mensaje de error del campo anterior desaparecía y el diseño se desplazaba antes de soltar el clic, que acababa en otro sitio. Esto también habría afectado a personas usuarias con ratón. | La revalidación pasa a hacerse con `input` (sólo en campos ya marcados con error) y con `change` (listas, opciones y fechas). Así se evita el desplazamiento en el momento del clic. |
| 5 | T21 foco visible | **Error de la prueba:** consideraba «tapado por la cabecera» a un botón que está dentro de la propia cabecera. | La comprobación de 2.4.11 excluye los controles de la cabecera y se añadieron más controles a la prueba. |
| 6 y 7 | T24 a 768 y 1024 px (historial) | **Defecto de la aplicación:** los textos ocultos (`.sr-only`) de las celdas, con posición absoluta, escapaban del contenedor de la tabla y generaban desplazamiento horizontal en la página. Además, la tabla de 6 columnas no cabía en tablet. | Contenedor de la tabla con `position: relative`. La tabla solo se muestra si el contenedor mide 50 rem o más (consultas de contenedor); por debajo se muestran tarjetas. |

**Otras incidencias detectadas y corregidas durante la verificación:**

| Herramienta | Incidencia | Corrección |
|---|---|---|
| axe-core (incompletas) | `color-contrast` no se podía evaluar sobre fondos con degradado (columna del menú y panel de bienvenida). | Se sustituyeron los degradados por colores sólidos. Resultado: 0 incompletas. |
| axe-core (incompletas) | `aria-prohibited-attr`: el resumen de errores usaba `aria-labelledby` sin rol. | Se añadió `role="group"` al resumen. |
| html-validate | Rol redundante `role="list"` en un `<ul>`. | Se eliminó. |
| Revisión visual | El botón «Menú» aparecía en escritorio porque una regla de mayor especificidad lo mostraba; la cabecera móvil ocupaba tres filas; las ayudas desalineaban los campos en columnas. | Se corrigieron la especificidad, el orden DOM/visual del botón de menú y `align-content` en los campos. |
| Lighthouse (ejecución 1) | SEO 91 en las vistas internas por falta de `meta description`. Rendimiento 94 y 97 por desplazamiento acumulado (CLS 0,107) al cambiar el estado de carga por la lista. | Se añadieron descripciones y se reservó espacio durante la carga. Resultado: 100 en todas las categorías y CLS ≤ 0,033. |

## Cobertura de las 28 comprobaciones solicitadas

| # | Comprobación | Prueba(s) | Resultado final |
|---|---|---|---|
| 1 | Inicio de sesión con credenciales válidas | `auth.spec.js` › 01 | Aprobada |
| 2 | Inicio de sesión con campos vacíos | 02 | Aprobada |
| 3 | Validación de correo incorrecto | 03, 03b | Aprobada |
| 4 | Mostrar y ocultar la contraseña | 04, 04b | Aprobada |
| 5 | Navegación entre todas las vistas | `navegacion.spec.js` › 05 | Aprobada |
| 6 | Registro de clientes | `clientes.spec.js` › 06, 06b | Aprobada |
| 7 | Edición de clientes | 07 | Aprobada |
| 8 | Búsqueda de clientes | 08 | Aprobada |
| 9 | Eliminación con confirmación | 09 (Cancelar, Escape, Confirmar), `historial.spec.js` › 14b | Aprobada |
| 10 | Registro de servicios técnicos | `servicios.spec.js` › 10 | Aprobada |
| 11 | Validación de servicios incompletos | 11 | Aprobada |
| 12 | Persistencia tras recargar | 12, 12b | Aprobada |
| 13 | Filtros de servicios | `historial.spec.js` › 13, 13b | Aprobada |
| 14 | Cambio de estado de servicios | 14 | Aprobada |
| 15 | Actualización del panel de control | `servicios.spec.js` › 15 | Aprobada |
| 16 | Activación del modo oscuro | `tema.spec.js` › 16 | Aprobada |
| 17 | Activación del modo claro | 17 | Aprobada |
| 18 | Persistencia del tema | 18, 18b | Aprobada |
| 19 | Navegación con teclado | `navegacion.spec.js` › 19, 21b | Aprobada |
| 20 | Enlace para saltar al contenido | 20 | Aprobada |
| 21 | Visibilidad del foco | 21 | Aprobada |
| 22 | Diálogos con teclado | `historial.spec.js` › 22 | Aprobada |
| 23 | Cierre de sesión | `auth.spec.js` › 23 | Aprobada |
| 24 | Diseño responsivo (320, 375, 390, 768, 1024 y 1440 px) | `responsive.spec.js` › 24 (×6), 24b | Aprobada |
| 25 | Auditoría automatizada de accesibilidad | `a11y.spec.js` › 25 (×12 pruebas, 30 estados) | Aprobada |
| 26 | Contraste en ambos temas | 26 (tokens), 26 (axe `color-contrast` claro y oscuro) | Aprobada |
| 27 | Ampliación y reajuste del contenido | `responsive.spec.js` › 27 | Aprobada |
| 28 | Movimiento reducido | 28, 28b | Aprobada |

### Estados auditados con axe-core (30)

Para cada tema (claro y oscuro):

- inicio de sesión (inicial y con errores);
- panel de control;
- clientes (listado, formulario con errores, registro correcto, búsqueda sin resultados y diálogo de confirmación);
- servicios (formulario, formulario con errores y registro correcto);
- historial (listado, búsqueda sin resultados y diálogo de detalle);
- vista móvil de 375 px con el menú abierto.

Detalle por estado: `evidencias/axe-resumen.html` (captura 35).

### Lighthouse (ejecución final)

| Vista | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Inicio de sesión | 100 | 100 | 100 | 100 |
| Panel de control | 100 | 100 | 100 | 100 |
| Gestión de clientes | 100 | 100 | 100 | 100 |
| Registrar servicio | 100 | 100 | 100 | 100 |
| Historial | 100 | 100 | 100 | 100 |

Informes HTML completos en `informes/lighthouse/`. Lighthouse 13 añade la categoría experimental «Agentic Browsing», que no forma parte de este análisis. **Una puntuación de 100 en accesibilidad no demuestra por sí sola la conformidad con WCAG 2.2:** Lighthouse solo ejecuta un subconjunto de reglas automáticas de axe-core.

## Criterios comprobados manualmente

1.3.3, 1.4.5, 2.2.1, 2.3.1, 2.4.5, 2.5.2, 3.1.2, 3.2.1, 3.2.4 y 3.2.6. La justificación de cada uno está en `Matriz_WCAG_22.md`. También se revisaron visualmente las 36 capturas en ambos temas, en móvil, en tablet y al 200 %.

## Comprobaciones pendientes

- Pruebas con lectores de pantalla reales (NVDA, JAWS, VoiceOver, Orca). Los nombres, funciones y anuncios se verificaron con el árbol de accesibilidad de Chromium y con axe, pero no con síntesis de voz.
- Pruebas en Firefox y Safari (solo se ejecutó Chromium).
- Zoom real del navegador al 400 %: se emuló con un viewport de 320 px y con la fuente raíz al 200 %.
- Pruebas con personas usuarias con discapacidad.

## Limitaciones de las herramientas

- axe-core y Lighthouse detectan solo una parte de los problemas de accesibilidad. No valoran, por ejemplo, si un texto alternativo o un mensaje de error es comprensible.
- La auditoría con axe analiza el DOM en el momento de cada prueba: los estados no recorridos no se auditan.
- El cálculo de contraste usa los colores de los tokens. Las superficies semitransparentes (por ejemplo, el resaltado del menú) se verificaron además con axe sobre la página renderizada.
- Playwright emula el viewport y las preferencias del sistema; no sustituye a un dispositivo físico ni a un zoom real.
