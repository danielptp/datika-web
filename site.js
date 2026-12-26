// Dátika: lo que comparten todas las páginas.

/* ---------- Medición: Google Analytics, solo con permiso ---------- */
const GA_ID = 'G-11QB5ZGGHC';
function cargarGA() {
  if (window.gtag) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID);
}
window.track = (nombre, datos) => { if (window.gtag) gtag('event', nombre, datos || {}); };

let permiso = null;
try { permiso = localStorage.getItem('datika-consent'); } catch { /* navegador que no deja guardar: se pregunta cada vez */ }
const franja = document.querySelector('.permiso');
franja.hidden = permiso !== null;
if (permiso === 'si') cargarGA();
franja.querySelectorAll('[data-permiso]').forEach((boton) => boton.addEventListener('click', () => {
  try { localStorage.setItem('datika-consent', boton.dataset.permiso); } catch { /* igual que arriba */ }
  if (boton.dataset.permiso === 'si') cargarGA();
  franja.hidden = true;
}));
document.addEventListener('click', (e) => {
  const marcado = e.target.closest('[data-track]');
  if (marcado) track(marcado.dataset.track);
});

/* ---------- Menú del celular: al elegir una sección de la misma página se cierra solo ---------- */
const menu = document.querySelector('#menu');
menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.togglePopover?.(false); });

/* ---------- Entradas. La pieza se esconde cuando está por asomar, todavía fuera de la pantalla, y entra al verse.
   Si en 2,5 s no entró, se muestra igual. Mientras nadie baje, nada se oculta. ---------- */
const asoma = new IntersectionObserver((vistas) => {
  vistas.filter((v) => v.isIntersecting).forEach(({ target: pieza }, i) => {
    asoma.unobserve(pieza);
    pieza.style.setProperty('--i', Math.min(i, 5));
    pieza.classList.replace('espera', 'entra');
  });
});
const seAcerca = new IntersectionObserver((vistas) => {
  for (const { target: pieza, isIntersecting, boundingClientRect } of vistas) {
    if (!isIntersecting) continue;
    seAcerca.unobserve(pieza);
    if (boundingClientRect.top < innerHeight) continue; // ya se está viendo: se queda quieta
    pieza.classList.add('espera');
    asoma.observe(pieza);
    setTimeout(() => { asoma.unobserve(pieza); pieza.classList.remove('espera'); }, 2500);
  }
}, { rootMargin: '0px 0px 60% 0px' });
addEventListener('scroll', () => {
  document.querySelectorAll(`.cabeza > *, .asiento > *, .nota > *, .comprobante, .para-iglesias, .turno tr, .pasos h3, .pasos p, .semana dt, .semana dd,
    .preguntas .tercios > div, .cierre > *, .pie > *, .falto, .quedo, .renglon figure, .pista tr, .en-blanco > div, .por-medir tr, .promesas dt, .promesas dd, .firma > *`)
    .forEach((pieza) => seAcerca.observe(pieza));
}, { once: true });
