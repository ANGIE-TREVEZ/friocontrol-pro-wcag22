# Auditoría final de requisitos — Actividad N.º 7

Fecha de la comprobación: 8 de diciembre de 2026.
Estados: **Aprobado** (verificado con evidencia), **Pendiente** (depende de una acción externa).

## Requisitos del profesor

| Requisito | Evidencia | Estado |
|---|---|---|
| Al menos tres interfaces | 5 vistas: inicio de sesión, panel, clientes, servicios, historial (informe, sección 2) | Aprobado |
| Etiquetas semánticas HTML | header, nav, main, footer, form, label, fieldset, legend, table, caption, dialog; html-validate sin errores | Aprobado |
| Contraste adecuado | 58/58 combinaciones (`npm run contrast`); axe `color-contrast` sin violaciones | Aprobado |
| Modo claro y oscuro | Pruebas 16, 17, 18, 18b; figuras 7 y 8 | Aprobado |
| Navegación con teclado | Pruebas 19–22; figuras 9 y 10 | Aprobado |
| Textos alternativos | axe `image-alt`, `svg-img-alt`; alt descriptivo/decorativo | Aprobado |
| Enlaces y botones accesibles | axe `link-name`, `button-name`; objetivos ≥ 44×44 px (prueba 24) | Aprobado |
| Títulos jerarquizados | Un h1 por vista, h2/h3 sin saltos; axe `heading-order` | Aprobado |
| Validación de formularios con mensajes claros | Pruebas 02, 03, 06b, 11; figuras 15 y 16 | Aprobado |
| Diseño responsivo | Prueba 24 (320–1440 px), 24b, 27; figuras 11–14 | Aprobado |
| Justificación de los principios WCAG 2.2 | Informe, sección 3 (4 principios + tabla de 20 criterios); `Matriz_WCAG_22.md` | Aprobado |
| Despliegue mediante Ngrok | https://egging-calamari-cheese.ngrok-free.dev/ — 5 vistas HTTP 200 por la URL pública; rutas privadas 404 (`scripts/ngrok-evidence.js`); figura 21 | Aprobado (requiere mantener el equipo encendido) |
| Enlace al código fuente | https://github.com/ANGIE-TREVEZ/friocontrol-pro-wcag22 (público, HTTP 200 sin sesión) | Aprobado |
| Informe PDF con carátula, capturas, detalle y enlace | `Actividad_7_Angie_Travez.pdf`, 10 páginas, plantilla institucional UTM | Aprobado |

## Rúbrica

| Criterio | Puntos | Estado |
|---|---|---|
| Accesibilidad WCAG 2.2: capturas, teclado, contraste, semántica, explicación de principios, Ngrok | 5 | Aprobado |
| Funcionalidad básica: formularios validados, botones, enlaces, campos, elementos interactivos | 5 | Aprobado — 56/56 pruebas Playwright (ejecución del 8/12/2026) |

## Comprobaciones pendientes (fuera del alcance técnico)

- Confirmar con el profesor que la modalidad individual está autorizada.
- Mantener activo el servidor y el túnel (`bash scripts/desplegar.sh` con `NGROK_DOMAIN`) durante la evaluación.
- Prueba con lectores de pantalla reales (NVDA, VoiceOver), recomendada y no realizada: no se declara certificación oficial.
