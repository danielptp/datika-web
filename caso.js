// Caso Turbomatic: la pista de ejemplo. Cada carro se entrega con un toque y la cuenta baja.
const botones = [...document.querySelectorAll('.pista button')];
botones.forEach((boton) => boton.addEventListener('click', () => {
  const entregado = boton.getAttribute('aria-pressed') !== 'true';
  boton.setAttribute('aria-pressed', entregado);
  boton.textContent = entregado ? 'Entregado' : 'Entregar';
  const quedan = botones.filter((b) => b.getAttribute('aria-pressed') !== 'true').length;
  document.querySelector('#pista-total').textContent = quedan;
  document.querySelector('#pista-que').textContent = quedan > 1 ? 'Siguen en pista' : quedan ? 'Sigue en pista' : 'Pista libre';
  track('pista_entregar');
}));
