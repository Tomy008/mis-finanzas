/* En Safari de iPhone los datos quedarían aparte de la app instalada, así que primero se muestra cómo instalarla. */
{
  const enSafari = navigator.standalone === false && !sessionStorage.getItem('sin-instalar');
  if (enSafari) {
    document.documentElement.dataset.instalar = '';
    addEventListener('DOMContentLoaded', () => {
      const d = document.createElement('div'); d.className = 'instalar';
      d.innerHTML = `<img src="icono-512.png" width="112" height="112" alt=""><h1>Instala Mis Finanzas</h1><p>Así abre a pantalla completa, funciona sin internet y guarda tus datos en el teléfono.</p>
<ol class="pasos"><li><span>Toca Compartir. En Safari puede estar dentro de los tres puntos, junto a la dirección.</span></li><li><span>Elige <b>Agregar a inicio</b>.</span></li><li><span>Deja encendido <b>Abrir como app web</b> y toca Agregar.</span></li><li><span>Cierra Safari y ábrela desde su ícono.</span></li></ol><button type="button" class="enlace">Probarla aquí sin instalar</button><p class="suave">Lo que registres aquí no pasa a la app instalada.</p>`;
      document.body.append(d);
      d.querySelector('button').onclick = () => { sessionStorage.setItem('sin-instalar', '1'); d.remove(); delete document.documentElement.dataset.instalar; };
    });
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => {
    const habia = !!navigator.serviceWorker.controller; let ya = false;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { document.addEventListener('visibilitychange', () => document.hidden || r.update().catch(() => { })); }).catch(() => { });
    /* una versión nueva entra sola cuando la app queda en segundo plano, para no interrumpir un registro */
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!habia || ya) return; ya = true; const f = () => document.hidden && location.reload(); document.addEventListener('visibilitychange', f); });
  });
}
