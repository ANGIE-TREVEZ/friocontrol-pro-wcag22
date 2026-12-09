# FríoControl Pro — Prototipo accesible (WCAG 2.2)

Prototipo front-end de una aplicación web para la **gestión de servicios técnicos de refrigeración, climatización y electrodomésticos**, construido aplicando las pautas **WCAG 2.2 (niveles A y AA)**.

> Trabajo académico — Interacción Humano-Computador · Unidad 2 · **Actividad N.º 7**: «Construcción del front-end – Prototipo (aplicación de tus sueños) acorde a principios WCAG 2.2».
> Todos los datos son ficticios. La autenticación es simulada y no existe servidor de datos.

## Credenciales de demostración

| Campo | Valor |
|---|---|
| Correo | `tecnico@friocontrol.demo` |
| Contraseña | `Demo2026!` |

En la pantalla de inicio de sesión también hay un botón «Rellenar con las credenciales de demostración».

## Funcionalidades

| Vista | Archivo | Funciones |
|---|---|---|
| 1. Inicio de sesión | `public/index.html` | Validación de campos vacíos y formato de correo, mostrar/ocultar contraseña, compatibilidad con gestores de contraseñas y pegado, credenciales visibles, cambio de tema. |
| 2. Panel de control | `public/dashboard.html` | Indicadores calculados con los datos (clientes, pendientes, completados, equipos), servicios recientes, distribución por estado, accesos rápidos. |
| 3. Gestión de clientes | `public/clientes.html` | Registrar, editar, buscar y eliminar (con confirmación) clientes; validación con mensajes específicos; estado sin resultados. |
| 4. Registrar servicio | `public/servicios.html` | Orden de servicio con cliente, tipo de equipo, marca, modelo, falla, tipo de servicio, fecha, estado y observaciones; reutilización del último equipo del cliente; validación y aviso de éxito. |
| 5. Historial | `public/historial.html` | Listado (tabla en pantallas amplias, tarjetas en pantallas estrechas), búsqueda, filtro por estado, detalle en diálogo, cambio de estado y eliminación con confirmación. |

Comunes a todas las vistas: modo claro y oscuro con persistencia, respeto de `prefers-color-scheme` y `prefers-reduced-motion`, menú lateral en escritorio y menú desplegable en móviles, enlace para saltar al contenido, estados de carga, éxito, error y ausencia de resultados.

## Medidas de accesibilidad (resumen)

- **Perceptible:** contraste verificado de 58 combinaciones de color en ambos temas (`informes/Contraste.md`); estados con icono + texto; alternativas textuales y `alt=""` en imágenes decorativas; reajuste a 320 px y texto al 200 % sin pérdida de contenido.
- **Operable:** todo funciona con teclado (Tab, Shift+Tab, Enter, Espacio, Escape); foco visible de 3 px con halo; enlace «Saltar al contenido principal»; cabecera fija sólo cuando hay altura suficiente (el foco no queda oculto); objetivos de 44×44 px.
- **Comprensible:** `lang="es"`; etiquetas visibles con «(obligatorio)»; ayudas con ejemplos; errores específicos junto al campo y en un resumen enlazado que recibe el foco; confirmación antes de eliminar; navegación idéntica en todas las vistas.
- **Robusto:** HTML semántico validado con `html-validate`; elementos nativos (`button`, `dialog`, `fieldset`, `table`); ARIA mínima (`aria-invalid`, `aria-describedby`, `aria-expanded`, `aria-pressed`, `aria-current`); avisos dinámicos en regiones `role="status"`.

La matriz completa está en [`informes/Matriz_WCAG_22.md`](informes/Matriz_WCAG_22.md). **No se afirma una conformidad oficial ni certificada con WCAG 2.2:** las pruebas automáticas no cubren todos los criterios y algunas comprobaciones manuales quedan documentadas como pendientes (por ejemplo, pruebas con lectores de pantalla reales).

## Requisitos

- Node.js 18 o superior (probado con Node 22.16).
- Navegador Chromium para las pruebas (lo instala Playwright).

## Instalación

```bash
git clone https://github.com/ANGIE-TREVEZ/friocontrol-pro-wcag22.git
cd friocontrol-pro-wcag22
npm install
npx playwright install chromium
```

## Ejecución local

```bash
npm start
# → http://127.0.0.1:8080/
```

El servidor (`scripts/serve.js`, sin dependencias) sirve **únicamente** la carpeta `public/`, bloquea archivos ocultos y rutas fuera de `public/`, y añade cabeceras de seguridad (CSP, `nosniff`, `X-Frame-Options`).

## Pruebas

```bash
npm test             # 56 pruebas funcionales y de accesibilidad (Playwright + axe-core)
npm run lint:html    # validación del HTML (html-validate)
npm run contrast     # cálculo de contraste de los tokens → informes/Contraste.md
npm run test:all     # las tres anteriores
npm run evidence     # vuelve a generar las capturas de evidencias/
npm run test:report  # abre el informe HTML de Playwright
python3 scripts/build_informe_utm.py  # informe final con la plantilla institucional (requiere LibreOffice
                                      # y la plantilla Actividad_6.docx, que no se versiona)
bash scripts/empaquetar.sh  # crea el ZIP de entrega en entregables/
```

Los resultados detallados están en [`informes/Resultados_Pruebas.md`](informes/Resultados_Pruebas.md).

## Despliegue con ngrok

1. Instale ngrok (Ubuntu). Opción sin `sudo`:
   ```bash
   mkdir -p ~/.local/bin
   curl -sSL https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.tgz | tar -xz -C ~/.local/bin
   ```
   O bien, con el repositorio APT oficial descrito en <https://ngrok.com/docs/start/>.
2. Configure su authtoken **una sola vez y sólo en su equipo** (se guarda en `~/.config/ngrok/ngrok.yml`, fuera del proyecto):
   ```bash
   ngrok config add-authtoken SU_TOKEN
   ```
3. En una terminal, inicie el servidor: `npm start`
4. En otra terminal, abra el túnel: `ngrok http 8080`
5. Comparta la URL `https://….ngrok-free.app` (o similar) que muestra ngrok.

Para que la URL no cambie al reiniciar, reclame el dominio estático gratuito en el panel de ngrok (*Domains*) y úselo: `ngrok http 8080 --url=https://SU-DOMINIO.ngrok-free.app`.

Alternativa automatizada (deja ambos procesos en segundo plano, aunque se cierre la terminal):

```bash
bash scripts/desplegar.sh            # inicia servidor + túnel y muestra la URL pública
NGROK_DOMAIN=SU-DOMINIO.ngrok-free.app bash scripts/desplegar.sh   # igual, con dominio fijo
node scripts/ngrok-evidence.js       # verifica la URL y genera las capturas de evidencia
bash scripts/desplegar.sh detener    # detiene ambos procesos
```

**Importante:** el servidor local y el túnel deben permanecer abiertos durante toda la evaluación. Si se cierran, el enlace deja de funcionar; con el plan gratuito, la URL puede cambiar al reiniciar ngrok. El plan gratuito muestra una página de aviso de ngrok la primera vez que se visita el enlace: basta con pulsar «Visit Site».

## Estructura

```text
public/            Prototipo (lo único que se publica)
  *.html           5 vistas
  assets/css       tokens (temas), base, estructura, componentes
  assets/js        datos (LocalStorage), utilidades de interfaz y lógica por vista
  assets/icons     sprite SVG de iconos
  assets/images    logotipo e ilustración
tests/             Pruebas Playwright + axe-core y captura de evidencias
scripts/           servidor estático, contraste, generación del informe
evidencias/        capturas reales del prototipo
informes/          informe PDF/DOCX, matriz WCAG, resultados, contraste
GUION_PRESENTACION.md
```

## Limitaciones del prototipo

- Autenticación simulada en el navegador (no segura para producción); un único usuario de demostración.
- Los datos viven en `localStorage` del navegador: no se comparten entre dispositivos y se pierden al borrar los datos del sitio.
- Sin backend, sin base de datos y sin control de concurrencia.
- Pruebas automatizadas sólo en Chromium; no se ha probado con lectores de pantalla reales (NVDA, JAWS, VoiceOver, Orca), que se recomienda como verificación manual.
- Con el plan gratuito de ngrok, la URL aleatoria cambia al reiniciar el túnel (salvo que se use el dominio estático gratuito) y se muestra una página intermedia de aviso.

## Licencia

MIT. Iconos de trazo basados en el estilo de Feather Icons (MIT).
