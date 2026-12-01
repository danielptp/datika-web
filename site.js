// Dátika: lo poco que se mueve y lo que se mide.
document.documentElement.classList.remove('no-js');

// Medición: Google Analytics solo con permiso (misma clave que la web anterior).
const GA_ID = 'G-11QB5ZGGHC';
function loadGA() {
  if (window.gtag) return;
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date()); gtag('config', GA_ID);
}
window.track = (name, params) => { if (window.gtag) gtag('event', name, params || {}); };

const consent = localStorage.getItem('datika-consent');
if (consent === 'si') loadGA();
const bar = document.querySelector('.consent');
if (bar && !consent) bar.hidden = false;
document.querySelectorAll('[data-consent]').forEach(b => b.addEventListener('click', () => {
  localStorage.setItem('datika-consent', b.dataset.consent);
  if (b.dataset.consent === 'si') loadGA();
  bar.hidden = true;
}));
document.addEventListener('click', e => {
  const t = e.target.closest('[data-track]');
  if (t) track(t.dataset.track);
});

// Entradas: cada parte de la sección sube un poco, una vez.
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
}), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// El cierre de caja: esperado menos contado.
const caja = document.getElementById('caja');
if (caja) {
  const ESPERADO = 186.5;
  const input = document.getElementById('contado');
  const out = document.getElementById('dif');
  const word = document.getElementById('caja-word');
  const money = n => (n < 0 ? '−' : n > 0 ? '+' : '') + '$' + Math.abs(n).toFixed(2);
  const update = () => {
    const contado = parseFloat(input.value);
    if (Number.isNaN(contado)) return;
    const dif = Math.round((contado - ESPERADO) * 100) / 100;
    out.textContent = money(dif);
    const cuadra = dif === 0;
    caja.dataset.state = cuadra ? 'cuadra' : 'falta';
    word.textContent = cuadra ? 'cuadra' : 'descuadra';
  };
  input.addEventListener('input', update);
  caja.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
    input.value = (Math.max(0, (parseFloat(input.value) || 0) + Number(b.dataset.step))).toFixed(2);
    update();
    track('caja_control');
  }));
  console.assert(money(-6.5) === '−$6.50' && money(0) === '$0.00', 'formato de dinero');
}

// Índice de pantallas: el nombre activo cambia la imagen del marco.
const list = document.querySelector('.work__list');
if (list) {
  const imgs = document.querySelectorAll('.work__frame img');
  const links = list.querySelectorAll('a[data-i]');
  const show = a => {
    links.forEach(l => l.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'true');
    imgs.forEach((im, i) => im.classList.toggle('on', i === Number(a.dataset.i)));
  };
  links.forEach(a => { a.addEventListener('mouseenter', () => show(a)); a.addEventListener('focus', () => show(a)); });
}
