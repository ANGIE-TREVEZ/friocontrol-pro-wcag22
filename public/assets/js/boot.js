/* Script de arranque síncrono (se carga en <head>):
   1. Aplica el tema guardado o el del sistema antes de pintar, para evitar destellos.
   2. Protege las vistas internas: sin sesión simulada redirige al inicio de sesión. */
(function () {
  var root = document.documentElement;
  var theme = null;
  try { theme = localStorage.getItem('fcp.tema'); } catch (e) { /* almacenamiento no disponible */ }
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.setAttribute('data-theme', theme);

  if (root.hasAttribute('data-protected')) {
    var session = null;
    try { session = localStorage.getItem('fcp.sesion'); } catch (e) { /* sin acceso */ }
    if (!session) { window.location.replace('index.html'); }
  }
})();
