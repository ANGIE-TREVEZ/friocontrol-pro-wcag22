# Guion de presentación — FríoControl Pro (≈ 5 minutos)

**Preparación (antes de empezar):**

1. En la terminal 1, ejecute `npm start`.
2. En la terminal 2, ejecute `ngrok http 8080`.
3. Abra el enlace público de ngrok en el navegador (pulse «Visit Site» si aparece el aviso de ngrok).
4. Para empezar con los datos iniciales, use una ventana de incógnito o borre los datos del sitio.
5. Tenga a mano el informe PDF y el repositorio de GitHub.

| Tiempo | Qué decir | Qué hacer en pantalla |
|---|---|---|
| 0:00–0:25 | **Presentación.** «Presentamos FríoControl Pro, un prototipo web para talleres de refrigeración, climatización y electrodomésticos. Permite gestionar clientes, equipos y órdenes de servicio, y lo construimos aplicando las pautas WCAG 2.2.» | Mostrar la pantalla de inicio de sesión a través del enlace de ngrok. |
| 0:25–0:40 | **Objetivo.** «El objetivo fue construir un prototipo visual funcional que cualquier persona pueda usar, incluidas las que navegan con teclado, usan lectores de pantalla, amplían el texto o necesitan buen contraste.» | Señalar la barra de direcciones con la URL pública HTTPS. |
| 0:40–1:15 | **Inicio de sesión.** «Si enviamos el formulario vacío, aparece un resumen de errores que recibe el foco y cada campo indica qué falta. Los errores no dependen solo del color: llevan icono y texto. El correo se valida con un ejemplo de formato correcto. Se puede pegar la contraseña, usar un gestor de contraseñas y mostrarla u ocultarla. La autenticación es simulada.» | Pulsar «Iniciar sesión» vacío. Escribir «usuario» en el correo y volver a enviar. Pulsar «Mostrar» y luego «Ocultar». Pulsar «Rellenar con las credenciales de demostración» y entrar. |
| 1:15–1:40 | **Panel de control.** «El panel calcula los indicadores con los datos guardados: clientes, servicios pendientes, completados y equipos. Abajo están los servicios recientes con su estado en texto e icono, y los accesos rápidos.» | Recorrer las cuatro tarjetas con el ratón. Señalar las insignias «Pendiente» y «Completado». |
| 1:40–2:20 | **Registro de clientes.** «Registro un cliente. Si escribo solo un nombre o un correo incompleto, el sistema explica cómo corregirlo y conserva lo que ya escribí. Al guardar, un mensaje accesible confirma el registro. También puedo buscar, editar y eliminar, y la eliminación siempre pide confirmación.» | Ir a «Gestión de clientes». Escribir «Ana» y «ana@correo» y enviar para mostrar los errores. Completar «Ana Gabriela Torres», «ana.torres@ejemplo.com», «099 555 0101» y «Calle Los Pinos 77». Registrar. Buscar «Ana». Pulsar «Eliminar» y luego «Cancelar». |
| 2:20–3:00 | **Registro de servicios y validación.** «La orden se organiza en tres grupos: cliente, equipo y servicio. Si el cliente ya tiene un equipo, puedo reutilizar sus datos sin volver a escribirlos; eso responde al criterio 3.3.7, Entrada redundante. Hay reglas como “un servicio completado no puede tener fecha futura”.» | Ir a «Registrar servicio». Pulsar «Registrar servicio» vacío y mostrar los 5 errores. Seleccionar «Carlos Andrés Rivas Mora» y pulsar «Usar los datos de ese equipo». Escribir la falla, elegir el tipo y registrar. Mostrar el mensaje de éxito con el código OS-0007. |
| 3:00–3:20 | **Historial.** «En el historial filtro por estado, busco y abro el detalle en un diálogo, donde puedo cambiar el estado.» | Ir a «Historial». Filtrar por «Pendiente». Pulsar «Ver detalle», cambiar a «En proceso» y pulsar «Guardar estado». |
| 3:20–3:40 | **Modo claro y oscuro.** «El tema oscuro y el claro cumplen el contraste mínimo. Medimos 58 combinaciones de color. La preferencia queda guardada.» | Pulsar «Modo oscuro», recargar la página y mostrar que se mantiene. Volver al modo claro. |
| 3:40–4:05 | **Navegación con teclado.** «Sin ratón: la primera tecla Tab muestra el enlace “Saltar al contenido principal”. El foco es muy visible. Escape cierra los diálogos y el foco vuelve al botón que los abrió.» | Recargar y pulsar Tab, luego Enter. Seguir con Tab hasta un botón «Ver detalle», pulsar Enter y después Escape. |
| 4:05–4:20 | **Diseño responsivo.** «A 320 píxeles no hay desplazamiento horizontal: el menú se pliega y la tabla pasa a tarjetas. Los botones miden al menos 44 × 44 píxeles.» | Abrir DevTools en modo dispositivo con 375 px (o reducir la ventana). Abrir y cerrar «Menú». Cerrar DevTools. |
| 4:20–4:40 | **Los cuatro principios WCAG 2.2.** «*Perceptible*: contraste, texto alternativo y estados con texto. *Operable*: teclado, foco visible y objetivos grandes. *Comprensible*: etiquetas, ayudas y errores con sugerencias. *Robusto*: HTML semántico validado, ARIA mínima y mensajes de estado. Lo verificamos con 56 pruebas de Playwright y axe-core en 30 estados, sin violaciones detectadas.» | Mostrar la tabla de la matriz WCAG en el informe PDF o la captura de resultados de pruebas. |
| 4:40–4:50 | **Despliegue con ngrok.** «Lo publicamos con ngrok: un servidor local sirve solo la carpeta pública y ngrok crea el túnel HTTPS. Ambos deben permanecer encendidos para que el enlace funcione.» | Mostrar la terminal con `ngrok http 8080` y la línea «Forwarding». |
| 4:50–5:00 | **Conclusión.** «La accesibilidad mejora la experiencia de todos. Las herramientas automáticas ayudan, pero no sustituyen las pruebas con personas y lectores de pantalla, que quedan como siguiente paso. Gracias.» | Volver al panel de control. |

## Posibles preguntas del docente y respuestas

**1. ¿Cómo comprobaron el contraste?**
Con un script (`scripts/contrast.js`) que lee los colores reales de `tokens.css` y aplica la fórmula de luminancia relativa de WCAG. Las 58 combinaciones cumplen 4,5:1 para texto y 3:1 para componentes. Además, axe-core verifica el contraste del texto renderizado en ambos temas.

**2. ¿Una puntuación de 100 en Lighthouse significa que cumplen WCAG 2.2?**
No. Lighthouse y axe solo detectan una parte de los problemas. Por eso complementamos con pruebas funcionales de teclado, foco, zoom y diálogos, y documentamos como pendiente la prueba con lectores de pantalla reales.

**3. ¿Por qué usan `<dialog>` y no un `div` modal?**
Porque el elemento nativo ya gestiona el foco, el cierre con Escape, el atributo `inert` del resto de la página y su función para tecnologías de asistencia. Seguimos el principio de usar HTML nativo antes que ARIA.

**4. ¿Qué es el criterio 2.4.11, Foco no oculto?**
Exige que el elemento enfocado no quede completamente tapado por contenido fijo. Usamos `scroll-padding-top` con la altura de la cabecera, y la cabecera deja de ser fija cuando hay poca altura, por ejemplo con zoom alto.

**5. ¿Cómo se anuncian los mensajes a un lector de pantalla?**
Mediante regiones `role="status"` (criterio 4.1.3). Los errores se asocian a cada campo con `aria-describedby` y `aria-invalid`, y el resumen recibe el foco.

**6. ¿Qué es la Entrada redundante (3.3.7)?**
No obligar a escribir dos veces la misma información en un proceso. El cliente se elige de una lista, se puede reutilizar el último equipo y, tras un error, se conservan los datos.

**7. ¿Y la Autenticación accesible (3.3.8)?**
No pedimos pruebas cognitivas como CAPTCHAs ni memorizar códigos. Se permite pegar la contraseña y usar gestores de contraseñas mediante `autocomplete`, y se puede mostrar la contraseña.

**8. ¿Dónde se guardan los datos? ¿Es seguro?**
En `localStorage` del navegador, con datos ficticios. Es un prototipo académico: la autenticación es simulada y no se debe usar en producción.

**9. ¿El túnel de ngrok expone todo el proyecto?**
No. El servidor `scripts/serve.js` sirve solo la carpeta `public/`, bloquea los archivos ocultos y las rutas que intentan salir de esa carpeta, y el token de ngrok está fuera del proyecto, en la configuración del usuario.

**10. ¿Qué mejorarían?**
Pruebas con lectores de pantalla y con personas usuarias, compatibilidad comprobada en Firefox y Safari, un backend real con autenticación segura y exportación de órdenes en PDF accesible.
