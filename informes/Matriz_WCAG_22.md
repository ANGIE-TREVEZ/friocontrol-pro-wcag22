# Matriz de cumplimiento WCAG 2.2 — FríoControl Pro

Referencia: W3C (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. <https://www.w3.org/TR/WCAG22/>

Alcance: las 5 vistas de `public/` en modo claro y oscuro, de 320 a 1440 px de ancho. Se revisan los **55 criterios de nivel A y AA** de WCAG 2.2. El criterio 4.1.1 (Procesamiento) ya no forma parte de WCAG 2.2 porque se considera obsoleto.

**Leyenda de resultados**

- **Cumple (auto):** verificado con una prueba automatizada (Playwright, axe-core 4.14.1, html-validate o `scripts/contrast.js`).
- **Cumple (manual):** verificado mediante inspección y revisión del código o de las capturas.
- **No aplica:** el prototipo no contiene el tipo de contenido al que se refiere el criterio. Se indica el motivo.
- **Pendiente:** requiere una verificación que no se pudo hacer en este entorno.

> Esta matriz documenta evidencias: **no es una certificación oficial de conformidad.** Las herramientas automáticas sólo detectan una parte de los problemas. Por eso varias filas indican además qué comprobación manual se recomienda.

Los identificadores de prueba (p. ej., *T02*) corresponden a `tests/*.spec.js`. Las figuras corresponden a `evidencias/`.

## 1. Perceptible

| Criterio | Nivel | Implementación en FríoControl Pro | Evidencia | Resultado |
|---|---|---|---|---|
| 1.1.1 Contenido no textual | A | Logotipo informativo del inicio de sesión con `alt` descriptivo. El logotipo de la cabecera usa `alt=""` porque el texto «FríoControl Pro» va junto a él. La ilustración es decorativa (`alt=""`). Los iconos SVG llevan `aria-hidden="true"`. Los botones solo con icono tienen texto oculto («Cerrar aviso», «Cerrar detalle»). | axe `image-alt`, `svg-img-alt`, `button-name` sin violaciones en 30 estados (T25) | Cumple (auto) |
| 1.2.1 Solo audio y solo vídeo (grabado) | A | — | El prototipo no contiene audio ni vídeo | No aplica |
| 1.2.2 Subtítulos (grabado) | A | — | Sin contenido multimedia | No aplica |
| 1.2.3 Audiodescripción o alternativa (grabado) | A | — | Sin contenido multimedia | No aplica |
| 1.2.4 Subtítulos (en directo) | AA | — | Sin contenido multimedia en directo | No aplica |
| 1.2.5 Audiodescripción (grabado) | AA | — | Sin vídeo | No aplica |
| 1.3.1 Información y relaciones | A | Puntos de referencia `header`, `nav`, `main`, `aside` y `footer`. Jerarquía h1 → h2 → h3. Tablas con `caption`, `th scope="col"` y `th scope="row"`. Grupos con `fieldset` y `legend`. Etiquetas `label for`. Listas `ul`/`dl`. | html-validate sin errores. axe `landmark-*`, `heading-order`, `label`, `th-has-data-cells` (T25). T05 comprueba que hay un único h1. | Cumple (auto) |
| 1.3.2 Secuencia significativa | A | El orden del DOM coincide con el orden visual. El botón de menú móvil está justo después de la marca, en el DOM y en pantalla. | T19 (orden de tabulación), T21b | Cumple (auto) |
| 1.3.3 Características sensoriales | A | Las instrucciones no dependen de la forma, el color ni la posición (p. ej., «Pulse “Registrar servicio”»). | Revisión de textos | Cumple (manual) |
| 1.3.4 Orientación | AA | No se bloquea la orientación. El diseño es fluido en vertical y en horizontal. | T24 (anchos de 320 a 1440 px), figuras 26 a 32 | Cumple (auto) |
| 1.3.5 Identificar el propósito de la entrada | AA | En el inicio de sesión: `autocomplete="username"` y `autocomplete="current-password"`. Los campos de clientes recogen datos de terceros, no del propio usuario, por lo que no se les asigna `autocomplete` personal. | T04b, axe `autocomplete-valid` | Cumple (auto) |
| 1.4.1 Uso del color | A | Cada estado usa icono y texto (Pendiente, En proceso, Completado, Cancelado). Los errores llevan icono, el prefijo «Error:» y un borde más grueso. Los enlaces van subrayados. La página activa del menú se marca con `aria-current`, una barra lateral y negrita. | T13 (la insignia contiene texto), figuras 11, 14 y 20 | Cumple (auto + manual) |
| 1.4.2 Control del audio | A | — | Sin audio | No aplica |
| 1.4.3 Contraste (mínimo) | AA | Paleta definida en tokens. 58 combinaciones calculadas con la fórmula de WCAG: la menor relación medida para texto es 5,75:1, por encima del mínimo de 4,5:1. | `informes/Contraste.md`, T26 (tokens y axe `color-contrast` en las 4 vistas internas y en ambos temas) | Cumple (auto) |
| 1.4.4 Cambio de tamaño del texto | AA | Unidades `rem`, tamaño raíz al 100 %, sin alturas fijas. | T27 (fuente raíz al 200 %: sin desbordamiento horizontal ni texto recortado), figura 33 | Cumple (auto) |
| 1.4.5 Imágenes de texto | AA | Todo el texto es texto real. La ilustración decorativa incluye una cifra («4,0 °C») como parte del dibujo, sin función informativa. | Revisión | Cumple (manual) |
| 1.4.10 Reajuste del contenido | AA | Diseño *mobile-first*. Las tablas pasan a tarjetas mediante consultas de contenedor. El menú se pliega. La cabecera deja de ser fija con poca altura disponible. | T24 a 320 px en las 5 vistas, T24b, T27, figuras 26 a 30 | Cumple (auto) |
| 1.4.11 Contraste no textual | AA | Bordes de campos con 4,27:1 o más. Foco con 6,15:1 o más. Botones con 6,67:1 o más. Borde del botón «Eliminar» con 6,57:1 o más. | `informes/Contraste.md` (filas 1.4.11) | Cumple (auto) |
| 1.4.12 Espaciado del texto | AA | Sin contenedores de altura fija ni `overflow:hidden` sobre el texto. | T27 aplica interlineado de 1,5, letras a 0,12 em, palabras a 0,16 em y párrafos a 2 em: sin desbordamiento | Cumple (auto) |
| 1.4.13 Contenido con hover o foco | AA | No hay tooltips ni elementos emergentes propios. Las únicas sugerencias son las nativas de `datalist`, controladas por el navegador. | Revisión | No aplica |

## 2. Operable

| Criterio | Nivel | Implementación | Evidencia | Resultado |
|---|---|---|---|---|
| 2.1.1 Teclado | A | Solo se usan controles nativos (`a`, `button`, `input`, `select`, `dialog`). No hay eventos exclusivos del ratón. Escape cierra el menú móvil y los diálogos. | T19, T20, T21b, T22 (Enter, Espacio, Escape), T04 (Enter) | Cumple (auto) |
| 2.1.2 Sin trampas para el foco | A | El foco solo queda contenido en los diálogos modales nativos, que se cierran con Escape o con sus botones. El foco vuelve al control que abrió el diálogo. | T22, T09 | Cumple (auto) |
| 2.1.4 Atajos de teclado con caracteres | A | No se definen atajos de un solo carácter. | Revisión del código | No aplica |
| 2.2.1 Tiempo ajustable | A | No hay límites de tiempo. Los avisos de éxito no desaparecen solos. La sesión simulada no caduca. | Revisión, T06 (el aviso sigue visible) | Cumple (manual) |
| 2.2.2 Poner en pausa, detener, ocultar | A | Solo existe un indicador de carga de unos 250 ms (menos de 5 s), que se desactiva con movimiento reducido. | T28 | Cumple (auto) |
| 2.3.1 Umbral de tres destellos | A | No hay destellos ni animaciones intensas. | Revisión | Cumple (manual) |
| 2.4.1 Evitar bloques | A | Enlace «Saltar al contenido principal» como primer elemento enfocable. Puntos de referencia. | T20, figura 22 | Cumple (auto) |
| 2.4.2 Titulado de páginas | A | Títulos únicos con el formato «Vista — FríoControl Pro». | T05, axe `document-title` | Cumple (auto) |
| 2.4.3 Orden del foco | A | El orden de tabulación sigue la lectura: salto, marca, acciones, menú y contenido. Los diálogos devuelven el foco. | T19, T09, T22 | Cumple (auto) |
| 2.4.4 Propósito de los enlaces (en contexto) | A | Textos explícitos («Ver historial completo», «Regístrelo en Gestión de clientes»). Los botones repetidos incluyen contexto oculto («Editar a Carlos…», «Ver detalle de OS-0003»). | axe `link-name`, T07, T14 | Cumple (auto) |
| 2.4.5 Múltiples vías | AA | Menú principal en todas las vistas, accesos rápidos del panel, enlaces contextuales y el logotipo como enlace al panel. | Revisión, T05, T13b | Cumple (manual) |
| 2.4.6 Encabezados y etiquetas | AA | Encabezados que describen cada sección. Etiquetas que indican el dato y si es obligatorio. | Revisión, axe `empty-heading`, `label` | Cumple (auto + manual) |
| 2.4.7 Foco visible | AA | Contorno de 3 px (azul en el tema claro, amarillo en el oscuro) con un halo de 2 px. | T21 (contorno sólido de 2 px o más en cada control probado), figuras 22 a 25 | Cumple (auto) |
| 2.4.11 Foco no oculto (mínimo) | AA | `scroll-padding-top` igual a la altura de la cabecera fija. La cabecera solo es fija con al menos 34 em de alto. No hay pies fijos. | T21 (el control enfocado queda por debajo de la cabecera), T27 | Cumple (auto) |
| 2.5.1 Gestos del puntero | A | No hay gestos multipunto ni de trayectoria. | Revisión | No aplica |
| 2.5.2 Cancelación del puntero | A | Las acciones se activan con `click` nativo (al soltar). | Revisión | Cumple (manual) |
| 2.5.3 Etiqueta en el nombre | A | El nombre accesible empieza por el texto visible (p. ej., «Editar» → «Editar a Carlos Andrés Rivas Mora»; «Mostrar» → «Mostrar contraseña»). | T04, T07 (búsqueda por nombre accesible), axe `label-content-name-mismatch` | Cumple (auto) |
| 2.5.4 Activación mediante movimiento | A | — | Sin funciones activadas por movimiento | No aplica |
| 2.5.7 Movimientos de arrastre | AA | — | Sin arrastre | No aplica |
| 2.5.8 Tamaño del objetivo (mínimo) | AA | Todos los botones, campos y enlaces de acción miden al menos 44×44 px CSS, por encima del mínimo de 24×24. | T24 mide todos los controles visibles en las 5 vistas y en 6 anchos | Cumple (auto) |

## 3. Comprensible

| Criterio | Nivel | Implementación | Evidencia | Resultado |
|---|---|---|---|---|
| 3.1.1 Idioma de la página | A | `<html lang="es">` en las 5 vistas. | html-validate, axe `html-has-lang`, `html-lang-valid` | Cumple (auto) |
| 3.1.2 Idioma de las partes | AA | Todo el contenido está en español. Las marcas comerciales son nombres propios. | Revisión | Cumple (manual) |
| 3.2.1 Al recibir el foco | A | Recibir el foco no provoca cambios de contexto. | T19, revisión | Cumple (manual) |
| 3.2.2 Al recibir entradas | A | Los filtros y la búsqueda solo actualizan la lista y anuncian el resultado. El cambio de estado exige pulsar «Guardar estado». | T13, T14 | Cumple (auto) |
| 3.2.3 Navegación coherente | AA | Cabecera, menú y pie idénticos y en el mismo orden en las 4 vistas internas. | T05, figuras 03 a 12 | Cumple (auto) |
| 3.2.4 Identificación coherente | AA | Las mismas funciones tienen los mismos nombres e iconos («Registrar servicio», «Eliminar», «Cancelar», «Cerrar sesión»). | Revisión | Cumple (manual) |
| 3.2.6 Ayuda coherente | A | La nota del prototipo en el menú lateral y las ayudas bajo cada campo aparecen siempre en el mismo lugar relativo. | Revisión | Cumple (manual) |
| 3.3.1 Identificación de errores | A | Mensaje junto al campo con icono y «Error:». Atributo `aria-invalid="true"` y `aria-describedby` hacia el mensaje. Resumen enlazado que recibe el foco. | T02, T06b, T11, T14, figuras 13, 14 y 16 | Cumple (auto) |
| 3.3.2 Etiquetas o instrucciones | A | Etiquetas visibles, indicación «(obligatorio)» u «(opcional)», ayudas con ejemplos y un contador de caracteres. | Figuras 05 y 07, axe `label` | Cumple (auto + manual) |
| 3.3.3 Sugerencias ante errores | AA | Los mensajes dicen cómo corregir: «Introduzca un correo electrónico válido, por ejemplo, usuario@correo.com», «Escriba al menos 10 caracteres…», el rango de fechas permitido y el teléfono con ejemplo. | T03, T06b, T11 | Cumple (auto) |
| 3.3.4 Prevención de errores (legales, financieros, datos) | AA | El prototipo no realiza transacciones legales ni financieras. Aun así, toda eliminación pide confirmación y se puede cancelar con Escape. | T09, T14b | No aplica (se aplica igualmente la confirmación) |
| 3.3.7 Entrada redundante | A | El cliente se elige de una lista, sin volver a escribir sus datos. Se ofrece reutilizar el último equipo del cliente. Se puede llegar desde el cliente con el cliente ya seleccionado (`?cliente=`). Los datos se conservan tras un error. | T12b, T03, T06b | Cumple (auto) |
| 3.3.8 Autenticación accesible (mínimo) | AA | Sin pruebas cognitivas ni CAPTCHA. Se permite pegar y usar gestores de contraseñas. Hay un botón para mostrar la contraseña y otro para rellenar las credenciales de demostración. | T04, T04b | Cumple (auto) |

## 4. Robusto

| Criterio | Nivel | Implementación | Evidencia | Resultado |
|---|---|---|---|---|
| 4.1.2 Nombre, función y valor | A | Controles nativos. `aria-expanded` en el menú móvil, `aria-pressed` en el selector de tema, `aria-current` en el menú y `<dialog>` nativo con `aria-labelledby`. Identificadores únicos. | axe sin violaciones (30 estados), html-validate (sin identificadores duplicados), T16, T21b | Cumple (auto); pendiente de comprobar con lector de pantalla real |
| 4.1.3 Mensajes de estado | AA | Avisos dentro de `role="status"`. Recuento de resultados en `role="status"`. Anuncios de tema y cancelación en una región oculta `role="status"`. Indicador de carga con `role="status"`. | T06 (contenedor `role=status`), T16 (anuncio «Modo oscuro activado») | Cumple (auto); pendiente de comprobar con lector de pantalla real |

## Resumen

| Resultado | Criterios |
|---|---|
| Cumple (con evidencia automatizada o manual) | 43 |
| No aplica (con justificación) | 12 |
| Incumplimientos detectados sin corregir | 0 |

**Comprobaciones pendientes recomendadas:** prueba con lectores de pantalla reales (NVDA + Firefox, VoiceOver + Safari, Orca), prueba en Firefox y Safari, revisión por personas usuarias con discapacidad y prueba de zoom real del navegador al 400 % en Safari/Firefox. Estas comprobaciones no se pudieron hacer en el entorno de desarrollo, que usa Chromium sin interfaz gráfica.
