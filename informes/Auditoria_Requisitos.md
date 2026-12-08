# Auditoría final: requisitos de la actividad frente a lo implementado

Estados posibles: **Aprobado**, **Pendiente** (depende de una acción externa) o **No aplicable**.

## Rúbrica: accesibilidad WCAG 2.2 (5 puntos)

| Requisito | Implementación | Evidencia | Estado |
|---|---|---|---|
| Capturas reales | 36 capturas generadas con Playwright sobre el prototipo en ejecución (sin simulaciones) | `evidencias/*.png`, `tests/evidence.spec.js` | Aprobado |
| Explicación específica de los principios | Cada principio se relaciona con funciones concretas del proyecto. Matriz de 55 criterios A/AA | Informe, sección 3; `Matriz_WCAG_22.md` | Aprobado |
| Navegación accesible | Teclado completo, enlace de salto, foco visible, diálogos nativos, menú móvil operable | T19–T22, figuras 22–25 | Aprobado |
| Contraste adecuado | 58/58 combinaciones cumplen en los temas claro y oscuro; axe `color-contrast` sin violaciones | `Contraste.md`, figura 34, T26 | Aprobado |
| Etiquetas semánticas | header, nav, main, section, article, aside, footer, form, label, fieldset, legend, button, table, caption, thead, tbody, th, h1–h3. HTML válido | html-validate (0 errores), axe | Aprobado |
| Despliegue funcional mediante ngrok | ngrok 3.39 instalado, servidor que expone solo `public/`, script de despliegue y de verificación | `scripts/desplegar.sh`, `scripts/ngrok-evidence.js` | **Pendiente:** falta el authtoken de la persona usuaria |

## Rúbrica: funcionalidad básica (5 puntos)

| Requisito | Implementación | Evidencia | Estado |
|---|---|---|---|
| Formularios validados | Inicio de sesión, clientes, servicios y cambio de estado: validación HTML5 + JS, aria-invalid, aria-describedby, resumen enfocado | T02, T03, T06b, T11, T14; figuras 13, 14, 16 | Aprobado |
| Botones funcionales | Todos los botones ejecutan su acción (registrar, editar, eliminar, filtrar, tema, menú, mostrar contraseña, cerrar sesión) | 56 pruebas aprobadas | Aprobado |
| Enlaces funcionales | Menú, accesos rápidos, enlaces contextuales y enlace de salto | T05, T13b, T20 | Aprobado |
| Campos de entrada funcionales | Texto, correo, teléfono, búsqueda, fecha, listas, radios, áreas de texto con contador | T06–T15 | Aprobado |
| Elementos interactivos correctos | Diálogos nativos, botón de divulgación con aria-expanded, conmutador con aria-pressed | T21b, T22, T16; axe | Aprobado |

## Requisitos del enunciado

| # | Requisito | Implementación / evidencia | Estado |
|---|---|---|---|
| 2 | Carpeta independiente `friocontrol-pro-wcag22` | Proyecto nuevo; no se modificó ningún otro repositorio | Aprobado |
| 3 | HTML5, CSS3, JS, variables CSS, LocalStorage, Playwright, axe-core, Node, ngrok; sin dependencias innecesarias | 3 dependencias de desarrollo y 0 de ejecución | Aprobado |
| 4 | Diseño SaaS: azul, blanco y neutros; iconos; menú lateral; navegación móvil; estados de carga, éxito, error y vacío; temas claro y oscuro persistentes; movimiento reducido | Figuras 01–33; T16–T18, T28 | Aprobado |
| 5.1 | Inicio de sesión con todos los elementos pedidos | T01–T04b, figuras 01, 13 | Aprobado |
| 5.2 | Panel de control con estadísticas dinámicas | T15, figuras 03, 04 | Aprobado |
| 5.3 | Gestión de clientes (registrar, editar, buscar, eliminar con confirmación, sin resultados, validación) | T06–T09, figuras 05, 16–19 | Aprobado |
| 5.4 | Registro de servicios con los 9 campos, validaciones, mensajes y persistencia | T10–T12, figuras 07, 14, 15 | Aprobado |
| 5.5 | Historial (búsqueda, filtros, detalle, estado, eliminación, estados con texto e icono, móvil sin desplazamiento) | T13–T14b, T24, figuras 11, 20, 21, 28 | Aprobado |
| 6–7 | Cuatro principios y los 29 criterios listados, más el resto de criterios A/AA | `Matriz_WCAG_22.md` (43 cumplen, 12 no aplican y se justifican) | Aprobado |
| 8 | HTML semántico y títulos descriptivos | html-validate, T05 | Aprobado |
| 9 | Validación de formularios (todos los puntos) | T02, T03, T06b, T11 | Aprobado |
| 10 | Responsivo en 320, 375, 390, 768, 1024 y 1440 px | T24 (×6), T24b, T27 | Aprobado |
| 11 | 28 comprobaciones con Playwright + axe; Lighthouse; corrección de incidencias; registro de resultados reales | `Resultados_Pruebas.md`, `ejecuciones/` | Aprobado |
| 12 | Capturas solicitadas | Figuras 01–38 | Aprobado |
| 12 | Captura del despliegue con ngrok | `scripts/ngrok-evidence.js` la genera | **Pendiente** (authtoken) |
| 13 | Despliegue ngrok: servidor solo de `public/`, puerto 8080, instalación verificada, URL real verificada, enlace en el informe | Servidor y binario listos; URL pendiente | **Pendiente** (authtoken) |
| 14 | Repositorio: README, .gitignore, instrucciones, credenciales, limitaciones; publicado | https://github.com/MOLINA123/friocontrol-pro-wcag22 (público) | Aprobado |
| 15 | Informe PDF (carátula, 7 secciones, figuras numeradas, tablas, enlaces, numeración, APA 7) y Word editable | `Informe_Actividad_7.pdf` (11 págs.), `.docx` | Aprobado; datos académicos y URL de ngrok **pendientes** |
| 16 | Guion de unos 5 minutos con acciones y preguntas | `GUION_PRESENTACION.md` | Aprobado |
| 17 | Organización de archivos | Según la estructura propuesta (más `scripts/` e `informes/ejecuciones/`) | Aprobado |
| 19.12 | ZIP sin dependencias ni credenciales | `entregables/friocontrol-pro-wcag22.zip` (generado con `git archive`) | Aprobado |
| 19.15 | Instrucciones para mantener el proyecto disponible | README («Despliegue con ngrok»), `scripts/desplegar.sh` | Aprobado |

## Datos académicos pendientes de proporcionar

Nombre y logotipo de la universidad, facultad o carrera, integrantes y docente. Se completan en `informes/datos-informe.json` y se regenera el informe con `npm run report`.
