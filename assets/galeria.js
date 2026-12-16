/* StudioLuz · galeria em painel. As fotos ficam em profundidades diferentes: o mouse inclina o painel e move
   cada foto conforme a profundidade, a rolagem dá uma paralaxe leve e, sem mouse, elas flutuam devagar. */
(() => {
  const paineis = [...document.querySelectorAll('[data-galeria]')];
  if (!paineis.length) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('gp-visto'); obs.unobserve(e.target); }
  }), { threshold: 0.18 });
  paineis.forEach(p => obs.observe(p));
  if (calmo) { paineis.forEach(p => p.classList.add('gp-visto', 'gp-calmo')); return; }

  const estados = paineis.map(p => {
    const palco = p.querySelector('.gp-palco');
    const fotos = [...p.querySelectorAll('.gp-foto')].map(f => ({ el: f, d: +f.dataset.prof || 0.5 }));
    const st = { p, palco, fotos, ax: 0, ay: 0, x: 0, y: 0 };
    palco.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = palco.getBoundingClientRect();
      st.ax = (e.clientX - r.left) / r.width - 0.5;
      st.ay = (e.clientY - r.top) / r.height - 0.5;
    });
    palco.addEventListener('pointerleave', () => { st.ax = 0; st.ay = 0; });
    return st;
  });

  function quadro() {
    const h = innerHeight;
    for (const st of estados) {
      const r = st.palco.getBoundingClientRect();
      if (r.bottom < -200 || r.top > h + 200) continue;
      st.x += (st.ax - st.x) * 0.06;
      st.y += (st.ay - st.y) * 0.06;
      const rolagem = (r.top + r.height / 2 - h / 2) / h;          // -1 em cima, +1 embaixo
      st.palco.style.transform = `rotateX(${(-st.y * 5).toFixed(2)}deg) rotateY(${(st.x * 7).toFixed(2)}deg)`;
      for (const f of st.fotos) {
        const tx = -st.x * 60 * f.d, ty = -st.y * 44 * f.d + rolagem * -70 * f.d;
        f.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${(f.d * 40).toFixed(0)}px)`;
      }
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
})();
