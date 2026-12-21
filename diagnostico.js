// Diagnóstico de Dátika: cinco preguntas que van llenando una hoja, un resultado por perfil y el envío del contacto.
const EMAIL = 'datika.sv@gmail.com';
const WHATSAPP = '50371461498';
// Dirección de la Web App de Apps Script que guarda cada contacto en la hoja de cálculo (apps-script/leads.gs).
// Vacía = el contacto solo viaja por WhatsApp o correo.
const LEADS_URL = '';

// titulo, detalle y opciones se leen al responder; anotado es lo que queda escrito en la hoja.
const PREGUNTAS = [
  { titulo: '¿Qué producto te deja más?', detalle: 'Si te preguntara cuál de tus productos te deja más dinero (ganancia, no ventas), ¿qué tan rápido lo responderías?',
    opciones: ['Al toque, lo tengo clarísimo', 'Tendría que sentarme un rato con mis números', 'La verdad, no sabría por dónde empezar'],
    anotado: ['Lo tengo claro', 'Habría que ver', 'No sabría decir'] },
  { titulo: '¿Dónde están tus números?', detalle: 'Hoy, ¿dónde viven los números de tu negocio?',
    opciones: ['En un sistema (punto de venta, facturación o contabilidad digital)', 'Repartidos entre Excel, el banco y el contador', 'En mi cabeza, WhatsApp y papelitos'],
    anotado: ['En un sistema', 'Repartidos', 'En papelitos'] },
  { titulo: '¿Cómo cobrás hoy?', detalle: 'Cuando un cliente te paga, ¿dónde queda anotado?',
    opciones: ['En un cuaderno o en papel', 'En una caja registradora o una hoja de Excel', 'En un sistema o punto de venta'],
    anotado: ['En cuaderno', 'Caja o Excel', 'Con un sistema'] },
  { titulo: '¿Cada cuánto decidís a ciegas?', detalle: '¿Cada cuánto tomás una decisión de dinero (precios, compras, publicidad) sin los números claros enfrente?',
    opciones: ['Casi nunca, decido con datos', 'Más seguido de lo que me gustaría', 'Básicamente siempre, a puro instinto'],
    anotado: ['Casi nunca', 'Seguido', 'Casi siempre'] },
  { titulo: '¿Qué hiciste el último año?', detalle: 'En el último año, para entender o mejorar tus números, ¿qué hiciste?',
    opciones: ['Contraté contador, agencia o consultor, o pago un software', 'Lo resuelvo yo a mano con Excel', 'Nada todavía, pero ya me está pesando'],
    anotado: ['Pagué ayuda', 'A mano, en Excel', 'Nada todavía'] },
];

// Perfil A (sistema) si los números viven en papel o se cobra en cuaderno; si no, perfil B (diagnóstico de rentabilidad).
const perfil = (r) => (r[1] === 2 || r[2] === 0 ? 'A' : 'B');
console.assert(perfil([0, 2, 2, 0, 0]) === 'A' && perfil([0, 0, 0, 0, 0]) === 'A' && perfil([0, 0, 2, 0, 0]) === 'B', 'perfil');

const $ = (s) => document.querySelector(s);
const pasos = [...document.querySelectorAll('[data-paso]')];
const filas = [...document.querySelectorAll('#hoja tr')];
const respuestas = Array(PREGUNTAS.length).fill(null);
let actual = 0;
let empezo = false;

/* ---------- La hoja ---------- */
function anotar(preguntando) {
  filas.forEach((fila, i) => {
    const celda = fila.lastElementChild;
    const texto = respuestas[i] === null ? '' : PREGUNTAS[i].anotado[respuestas[i]];
    if (preguntando && i === actual) fila.setAttribute('aria-current', 'step'); else fila.removeAttribute('aria-current');
    if (celda.textContent === texto) return;
    celda.replaceChildren();
    if (!texto) return;
    const boton = document.createElement('button'); // tocar una respuesta anotada vuelve a esa pregunta
    boton.type = 'button';
    boton.textContent = texto;
    boton.setAttribute('aria-label', `${texto}. Cambiar`);
    boton.addEventListener('click', () => preguntar(i));
    celda.append(boton);
  });
  const faltan = respuestas.filter((r) => r === null).length;
  const total = faltan ? String(faltan) : perfil(respuestas) === 'A' ? 'un sistema' : 'tus números';
  $('#resumen-que').textContent = faltan > 1 ? 'Te faltan' : faltan ? 'Te falta' : 'Empezás por';
  $('#resumen').textContent = total;
  $('#resumen').style.setProperty('--largo', total.length);
  $('#sigue').hidden = faltan > 0;
  $('#resumen-frase').textContent = faltan ? 'No es una venta. Al final te decimos por dónde empezaríamos.' : 'Tocá una respuesta de la hoja si querés cambiarla.';
}

/* ---------- Los pasos ---------- */
function mostrar(nombre, enfocar = true) {
  pasos.forEach((p) => { p.hidden = p.dataset.paso !== nombre; });
  if (!enfocar) return;
  $(`[data-paso="${nombre}"] h2`).focus({ preventScroll: true });
  if ($('#paso').getBoundingClientRect().top < 0) $('#paso').scrollIntoView();
}

function preguntar(i, enfocar = true) {
  actual = i;
  const p = PREGUNTAS[i];
  $('#cuenta').textContent = `Pregunta ${i + 1} de ${PREGUNTAS.length}`;
  $('#pregunta').textContent = p.titulo;
  $('#detalle').textContent = p.detalle;
  $('#opciones').replaceChildren(...p.opciones.map((texto, n) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = texto;
    boton.setAttribute('aria-pressed', respuestas[i] === n);
    boton.addEventListener('click', () => responder(n));
    return boton;
  }));
  $('#atras').hidden = i === 0;
  anotar(true);
  mostrar('pregunta', enfocar);
}

function responder(n) {
  if (!empezo) { empezo = true; track('diag_start'); }
  respuestas[actual] = n;
  track('diag_question', { n: actual + 1, respuesta: n });
  const siguiente = respuestas.indexOf(null); // salta lo que ya venía contestado desde la portada
  if (siguiente >= 0) { preguntar(siguiente); return; }
  const p = perfil(respuestas);
  $('#perfil-a').hidden = p !== 'A';
  $('#perfil-b').hidden = p !== 'B';
  track('diag_result', { perfil: p });
  anotar(false);
  mostrar('datos');
}

/* ---------- El envío ---------- */
const formulario = $('#datos');

function contacto() {
  const v = (n) => (formulario.elements[n].value || '').trim().slice(0, 300);
  return {
    fecha: new Date().toISOString(), perfil: perfil(respuestas),
    nombre: v('nombre'), negocio: v('negocio'), rubro: v('rubro'), facturacion: v('facturacion'),
    empleados: v('empleados'), publicidad: v('publicidad'), dificultad: v('dificultad'),
    respuestas: respuestas.map((r, i) => PREGUNTAS[i].opciones[r] || '').join(' | '),
    origen: new URLSearchParams(location.search).get('utm_source') || document.referrer || 'directo',
  };
}

function mensaje(c) {
  return [`Hola, soy ${c.nombre} de ${c.negocio} (${c.rubro}).`, 'Hice el diagnóstico en somosdatika.com:',
    ...PREGUNTAS.map((p, i) => `• ${p.titulo} ${p.opciones[respuestas[i]] || '-'}`),
    `Ventas al año: ${c.facturacion} · Empleados: ${c.empleados} · Publicidad en redes: ${c.publicidad}`,
    c.dificultad ? `Lo más difícil hoy: ${c.dificultad}` : '', 'Quisiera coordinar la llamada de 30 minutos.'].filter(Boolean).join('\n');
}

let ultimo = '';
function enviar(canal) {
  const completo = formulario.reportValidity();
  $('#falta').hidden = completo;
  if (!completo) return;
  const c = contacto();
  const texto = mensaje(c);
  if (LEADS_URL) fetch(LEADS_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ ...c, canal }) }).catch(() => {});
  ultimo = canal === 'whatsapp'
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`
    : `mailto:${EMAIL}?subject=${encodeURIComponent('Diagnóstico de ' + c.negocio)}&body=${encodeURIComponent(texto)}`;
  track('diag_send', { canal, perfil: c.perfil });
  window.open(ultimo, canal === 'whatsapp' ? '_blank' : '_self');
  mostrar('listo');
}

/* ---------- Arranque: la portada puede mandar el nombre del negocio y dónde están los números ---------- */
const params = new URLSearchParams(location.search);
if (params.get('negocio')) formulario.elements.negocio.value = params.get('negocio').slice(0, 120);
if (params.get('numeros') === 'papel') respuestas[1] = 2;
if (params.get('numeros') === 'sistema') respuestas[1] = 0;

$('#atras').addEventListener('click', () => preguntar(actual - 1));
$('#volver').addEventListener('click', () => preguntar(PREGUNTAS.length - 1));
$('#por-whatsapp').addEventListener('click', () => enviar('whatsapp'));
$('#por-correo').addEventListener('click', () => enviar('correo'));
$('#reenviar').addEventListener('click', () => window.open(ultimo, '_blank'));
formulario.addEventListener('submit', (e) => { e.preventDefault(); enviar('whatsapp'); });
preguntar(0, false);
