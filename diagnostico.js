// Diagnóstico de Dátika: 5 preguntas, un resultado por perfil y el envío del lead.
const EMAIL = 'datika.sv@gmail.com';
const WHATSAPP = '50371461498';
// Dirección de la Web App de Apps Script que guarda cada lead en la hoja (apps-script/leads.gs).
// Vacía = el lead solo viaja por WhatsApp o correo.
const LEADS_URL = '';

const QUESTIONS = [
  { title: '¿Qué producto te deja más?', q: 'Si te preguntara cuál de tus productos te deja más dinero (ganancia, no ventas), ¿qué tan rápido lo responderías?',
    opts: ['Al toque, lo tengo clarísimo', 'Tendría que sentarme un rato con mis números', 'La verdad, no sabría por dónde empezar'] },
  { title: '¿Dónde están tus números?', q: 'Hoy, ¿dónde viven los números de tu negocio?',
    opts: ['En un sistema (punto de venta, facturación o contabilidad digital)', 'Repartidos entre Excel, el banco y el contador', 'En mi cabeza, WhatsApp y papelitos'] },
  { title: '¿Cómo cobrás hoy?', q: 'Cuando un cliente te paga, ¿dónde queda anotado?',
    opts: ['En un cuaderno o en papel', 'En una caja registradora o una hoja de Excel', 'En un sistema o punto de venta'] },
  { title: '¿Cada cuánto decidís a ciegas?', q: '¿Cada cuánto tomás una decisión de dinero (precios, compras, publicidad) sin los números claros enfrente?',
    opts: ['Casi nunca, decido con datos', 'Más seguido de lo que me gustaría', 'Básicamente siempre, a puro instinto'] },
  { title: '¿Qué hiciste el último año?', q: 'En el último año, para entender o mejorar tus números, ¿qué hiciste?',
    opts: ['Contraté contador, agencia o consultor, o pago un software', 'Lo resuelvo yo a mano con Excel', 'Nada todavía, pero ya me está pesando'] },
];

// Perfil A (sistema) si los números viven en papel o se cobra en cuaderno; si no, perfil B (diagnóstico).
function perfil(ans) { return (ans[1] === 2 || ans[2] === 0) ? 'A' : 'B'; }
console.assert(perfil([0, 2, 2, 0, 0]) === 'A' && perfil([0, 0, 0, 0, 0]) === 'A' && perfil([0, 0, 2, 0, 0]) === 'B', 'perfil');

const $ = s => document.querySelector(s);
const steps = [...document.querySelectorAll('[data-step]')];
const answers = Array(QUESTIONS.length).fill(null);
let qi = 0;

function show(name, focus = true) {
  steps.forEach(s => { s.hidden = s.dataset.step !== name; });
  if (!focus) return;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const h = document.querySelector(`[data-step="${name}"] h1, [data-step="${name}"] h2`);
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

function renderQ() {
  const q = QUESTIONS[qi];
  $('#q-progress').textContent = `Pregunta ${qi + 1} de ${QUESTIONS.length}`;
  $('#q-title').textContent = q.title;
  $('#q-text').textContent = q.q;
  const box = $('#q-opts'); box.innerHTML = '';
  q.opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = o; b.setAttribute('aria-pressed', String(answers[qi] === i));
    b.addEventListener('click', () => { answers[qi] = i; track('diag_question', { n: qi + 1, respuesta: i }); next(); });
    box.appendChild(b);
  });
  $('#q-back').textContent = qi === 0 ? 'Volver al inicio' : 'Atrás';
  show('q');
}

function next() {
  if (qi < QUESTIONS.length - 1) { qi++; renderQ(); return; }
  const p = perfil(answers);
  $('#r-a').hidden = p !== 'A'; $('#r-b').hidden = p !== 'B';
  track('diag_result', { perfil: p });
  show('form');
}

function lead() {
  const f = $('#lead');
  const v = n => (f.elements[n].value || '').trim().slice(0, 300);
  return {
    fecha: new Date().toISOString(), perfil: perfil(answers),
    nombre: v('nombre'), negocio: v('negocio'), rubro: v('rubro'), facturacion: v('facturacion'),
    empleados: v('empleados'), publicidad: v('publicidad'), dificultad: v('dificultad'),
    respuestas: answers.map((a, i) => QUESTIONS[i].opts[a] || '').join(' | '),
    origen: new URLSearchParams(location.search).get('utm_source') || document.referrer || 'directo',
  };
}

function message(l) {
  return [`Hola, soy ${l.nombre} de ${l.negocio} (${l.rubro}).`, 'Hice el diagnóstico en somosdatika.com:',
    ...QUESTIONS.map((q, i) => `• ${q.title} ${q.opts[answers[i]] || '-'}`),
    `Facturación: ${l.facturacion} · Empleados: ${l.empleados} · Publicidad digital: ${l.publicidad}`,
    l.dificultad ? `Lo más difícil hoy: ${l.dificultad}` : '', 'Quisiera coordinar la llamada de 30 minutos.'].filter(Boolean).join('\n');
}

let lastUrl = '';
function send(canal) {
  const f = $('#lead');
  if (!f.reportValidity()) { $('#form-err').hidden = false; return; }
  $('#form-err').hidden = true;
  const l = lead(); const msg = message(l);
  if (LEADS_URL) fetch(LEADS_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ ...l, canal }) }).catch(() => {});
  lastUrl = canal === 'whatsapp'
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
    : `mailto:${EMAIL}?subject=${encodeURIComponent('Diagnóstico de ' + l.negocio)}&body=${encodeURIComponent(msg)}`;
  track('diag_send', { canal, perfil: l.perfil });
  window.open(lastUrl, canal === 'whatsapp' ? '_blank' : '_self');
  show('done');
}

// Arranque
const params = new URLSearchParams(location.search);
if (params.get('negocio')) $('#lead').elements.negocio.value = params.get('negocio').slice(0, 120);
if (params.get('numeros') === 'papel') answers[1] = 2;
if (params.get('numeros') === 'sistema') answers[1] = 0;
$('#start').addEventListener('click', () => { qi = 0; track('diag_start'); renderQ(); });
$('#q-back').addEventListener('click', () => { if (qi === 0) show('intro'); else { qi--; renderQ(); } });
$('#form-back').addEventListener('click', () => { qi = QUESTIONS.length - 1; renderQ(); });
$('#send-wa').addEventListener('click', () => send('whatsapp'));
$('#send-mail').addEventListener('click', () => send('correo'));
$('#resend').addEventListener('click', () => { if (lastUrl) window.open(lastUrl, '_blank'); });
document.documentElement.classList.add('diag-ready');
show('intro', false);
