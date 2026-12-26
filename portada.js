// Dátika: la hoja del mes y el cierre de la portada.
const $ = (s) => document.querySelector(s);

/* ---------- La hoja del mes. Todo se cuenta en centavos para no arrastrar decimales. ---------- */
const hoja = $('#hoja');
const total = $('#total');
const filas = [...hoja.querySelectorAll('tbody tr')].map((tr) => ({ tr, campo: tr.querySelector('input'), queda: tr.querySelector('.queda .cifra') }));

const TOPE = 99999999; // 999,999.99: con más cifras la hoja ya no se lee
// La coma separa miles, salvo que al final le sigan uno o dos números: «480,50» son 480.50
const leer = (campo) => Math.min(Math.round((parseFloat(campo.value.replace(/,(?=\d{1,2}$)/, '.').replace(/[^\d.]/g, '')) || 0) * 100), TOPE);
const dinero = (centavos) => (Math.abs(centavos) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

function pintar(cifra, texto, centavos) {
  cifra.textContent = texto;
  cifra.classList.toggle('resta', centavos < 0); // el signo menos lo pone styles.css
}

function pintarTotal(saldo) {
  pintar(total, '$' + dinero(saldo), saldo);
  total.style.setProperty('--largo', total.textContent.length + (saldo < 0));
  hoja.classList.toggle('falta', saldo < 0);
}

function respuesta(vendiste, saldo) {
  if (!vendiste) return 'Falta anotar cuánto vendiste en el mes.';
  if (saldo < 0) return `Este mes te ${saldo === -100 ? 'faltó' : 'faltaron'} $${dinero(saldo)}.`;
  if (!saldo) return 'Saliste tablas: no te quedó nada.';
  const deCadaDolar = Math.round((saldo / vendiste) * 100);
  if (!deCadaDolar) return 'De cada dólar que vendiste, te quedó menos de un centavo.';
  return `De cada dólar que vendiste, ${deCadaDolar === 1 ? 'te quedó 1 centavo' : `te quedaron ${deCadaDolar} centavos`}.`;
}

function calcular() {
  const vendiste = leer(filas[0].campo);
  let saldo = 0;
  filas.forEach((fila, i) => {
    saldo += i ? -leer(fila.campo) : vendiste;
    fila.saldo = saldo;
    pintar(fila.queda, dinero(saldo), saldo);
  });
  // Todas las cifras de la hoja van al mismo tamaño: el que le queda bien a la más larga.
  const largos = filas.flatMap((f) => [f.campo.value.length, f.queda.textContent.length + (f.saldo < 0)]);
  hoja.style.setProperty('--largo', Math.max(8, ...largos));
  pintarTotal(saldo);
  $('#respuesta').textContent = respuesta(vendiste, saldo);
}

for (const fila of filas) {
  fila.campo.readOnly = false;
  fila.campo.addEventListener('focus', () => fila.campo.select());
  fila.campo.addEventListener('input', () => {
    $('#origen').textContent = 'Tus números:';
    if ($('#invita')) { $('#invita').remove(); track('hoja_mes'); } // la primera vez que ponen un número propio
    calcular();
  });
  fila.campo.addEventListener('change', () => { fila.campo.value = dinero(leer(fila.campo)); });
  // Al cargar, el total va mostrando el saldo de la fila que se está anotando.
  fila.tr.addEventListener('animationstart', () => pintarTotal(fila.saldo));
}
calcular();

/* ---------- El cierre: el enlace se va armando con lo que la persona escribe. ---------- */
const negocio = $('#negocio');
const numeros = $('#numeros');
const enlace = $('#diagnostico');
const destino = enlace.href;
const armarEnlace = () => {
  const nombre = negocio.value.trim();
  enlace.href = `${destino}?${nombre ? `negocio=${encodeURIComponent(nombre)}&` : ''}numeros=${numeros.value}`;
};
negocio.addEventListener('input', armarEnlace);
negocio.addEventListener('keydown', (e) => { if (e.key === 'Enter') enlace.click(); }); // no hay <form>: Enter hace lo del botón
numeros.addEventListener('change', armarEnlace);

/* ---------- El mapa del país. Si nadie ha aceptado salir o el servidor no contesta, la portada queda como si no existiera. ---------- */
const pais = $('#pais');
const cuadro = (x, y) => `M${x} ${y}h.88v.88h-.88z`;
const renglon = (etiqueta, { nombre, pueblo, departamento }) => {
  const quien = document.createElement('b');
  quien.textContent = nombre;
  const donde = document.createElement(etiqueta);
  donde.append(quien, ' ', pueblo === departamento ? pueblo : `${pueblo}, ${departamento}`);
  return donde;
};

async function ponerMapa() {
  const { tierra, iglesias } = await (await fetch(pais.dataset.de, { signal: AbortSignal.timeout(5000) })).json();
  if (!iglesias.length) return;
  $('.cuenta').textContent = iglesias.length;
  if (iglesias.length === 1) $('.cuenta + span').textContent = 'iglesia lleva sus cuentas así.';
  $('.tierra').setAttribute('d', tierra.map((fila, y) => [...fila].map((c, x) => (c === '#' ? cuadro(x, y) : '')).join('')).join(''));
  $('.hay').setAttribute('d', iglesias.map(({ x, y }) => cuadro(x, y)).join(''));
  $('#pais ul').append(...iglesias.map((ig) => renglon('li', ig)));

  const globo = $('.globo');
  const escoger = ({ x, y }) => {
    const ahi = iglesias.filter((ig) => ig.x === x && ig.y === y);
    globo.replaceChildren(...ahi.slice(0, 3).map((ig) => renglon('div', ig)));
    if (ahi.length > 3) globo.append(Object.assign(document.createElement('div'), { textContent: `y ${ahi.length - 3} más en la lista` }));
    const abajo = y < 8; // más al norte, arriba ya no cabe
    globo.classList.toggle('abajo', abajo);
    globo.style.setProperty('--x', x);
    globo.style.setProperty('--y', y);
    $('.elegida').setAttribute('d', `${cuadro(x, y)}M${x + 0.44} ${abajo ? y + 1.03 : y - 0.15}l-.5 ${abajo ? 0.95 : -0.95}h1z`);
  };
  escoger(iglesias[0]);
  // En el teléfono un cuadro mide 5 píxeles: vale tocar cerca.
  $('.marcas').addEventListener('click', (e) => {
    const { left, top, width } = e.currentTarget.getBoundingClientRect();
    const lejos = ({ x, y }) => Math.hypot(x - 0.56 - ((e.clientX - left) / width) * 61, y - 0.56 - ((e.clientY - top) / width) * 61);
    escoger(iglesias.reduce((a, b) => (lejos(b) < lejos(a) ? b : a)));
  });

  // Sale cuando su lugar queda más abajo de lo que se ve, para no empujar lo que alguien está leyendo.
  // Y con la página quieta: si todavía va bajando sola a una sección, se quedaría corta.
  const asomar = () => {
    if (scrollY && pais.nextElementSibling.getBoundingClientRect().top < innerHeight) return;
    removeEventListener('scrollend', asomar);
    pais.hidden = false;
  };
  addEventListener('scrollend', asomar);
  if (!scrollY && !location.hash) asomar();
  // Al recargar o volver atrás, el navegador recuerda el lugar contando el mapa: si estaba puesto, se pone y se vuelve ahí.
  if (history.state) { pais.hidden = false; scrollTo({ top: history.state, behavior: 'instant' }); }
  addEventListener('scrollend', () => history.replaceState(pais.hidden ? null : scrollY, ''));
}
ponerMapa().catch(() => {});
