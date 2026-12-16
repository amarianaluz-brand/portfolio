/* StudioLuz · iceberg da gestão de marca. A câmera desce pelo iceberg conforme a rolagem
   e acende uma camada por vez; no fim, afasta e mostra o iceberg inteiro aceso. */
(() => {
  const sec = document.querySelector('[data-iceberg]');
  if (!sec) return;
  const svg = sec.querySelector('.ib-svg');
  const faces = [...sec.querySelectorAll('.ib-face')];
  const pinos = [...sec.querySelectorAll('.ib-pino')];
  const cards = [...sec.querySelectorAll('.ib-card')];
  const pontos = [...sec.querySelectorAll('.ib-ponto')];
  const n = cards.length;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // câmera: janela de 490 x 560 que desce do topo (y 200) até o fundo (y 700); no fim abre para 490 x 1060
  const X = 300, W = 490, TOPO = 200, H1 = 560, HT = 1060;
  const mistura = (a, b, t) => a + (b - a) * t;
  const suave = t => t * t * (3 - 2 * t);

  if (calmo) {
    sec.classList.add('ib-estatico');
    svg.setAttribute('viewBox', `${X} ${TOPO} ${W} ${HT}`);
    faces.forEach(f => f.classList.add('aceso'));
    cards.forEach(c => c.classList.add('ativo'));
    return;
  }

  let estagio = -1, alvoP = 0, p = 0;
  function aplica(e) {
    if (e === estagio) return;
    estagio = e;
    faces.forEach(f => {
      const g = +f.dataset.g;
      f.classList.toggle('aceso', g <= e);
      f.classList.toggle('foco', g === e && e < n - 1);
    });
    pinos.forEach(pi => pi.classList.toggle('ativo', +pi.dataset.g === e));
    cards.forEach(c => {
      const g = +c.dataset.g;
      c.classList.toggle('ativo', g === e);
      c.classList.toggle('antes', g < e);
    });
    pontos.forEach(b => b.classList.toggle('ativo', +b.dataset.g === e));
    sec.classList.toggle('ib-fim', e === n - 1);
  }

  function mede() {
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    alvoP = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    sec.classList.toggle('ib-rolou', alvoP > 0.02);
  }

  function quadro() {
    p += (alvoP - p) * 0.14;
    if (Math.abs(alvoP - p) < 0.0005) p = alvoP;
    const fimPan = (n - 1) / n;                     // a última faixa é a do afastamento
    const pan = suave(Math.min(1, p / fimPan));
    const abre = suave(Math.min(1, Math.max(0, (p - fimPan) / (1 / n) * 1.6)));
    const h = mistura(H1, HT, abre);
    const y = mistura(mistura(TOPO, TOPO + HT - H1, pan), TOPO, abre);
    svg.setAttribute('viewBox', `${X} ${y.toFixed(1)} ${W} ${h.toFixed(1)}`);
    aplica(Math.min(n - 1, Math.floor(alvoP * n)));
    requestAnimationFrame(quadro);
  }

  // tocar numa camada (no desenho ou nos pontinhos) leva até ela
  function irPara(g) {
    const total = sec.offsetHeight - innerHeight;
    const destino = sec.getBoundingClientRect().top + scrollY + total * ((g + 0.5) / n);
    window.slLenis ? window.slLenis.scrollTo(destino, { duration: 1.2 }) : scrollTo({ top: destino, behavior: 'smooth' });
  }
  faces.forEach(f => f.addEventListener('click', () => irPara(+f.dataset.g)));
  pontos.forEach(b => b.addEventListener('click', () => irPara(+b.dataset.g)));

  addEventListener('scroll', mede, { passive: true });
  addEventListener('resize', mede);
  mede(); p = alvoP;
  requestAnimationFrame(quadro);
})();
