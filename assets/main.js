/* StudioLuz · portfólio: rolagem suave, revelações, paralaxe, trilho das portas e troca de página. */
(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toque = matchMedia('(hover: none)').matches;
  const corpo = document.body;
  const cortina = document.querySelector('.cortina');

  /* ---------- rolagem suave */
  let lenis = null;
  if (!calmo && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    window.slLenis = lenis;
  }

  /* ---------- divide títulos em palavras com máscara */
  let ordem = 0;
  function embrulha(alvo, texto, emItalico) {
    texto.split(/(\s+)/).forEach(parte => {
      if (!parte) return;
      if (/^\s+$/.test(parte)) { alvo.appendChild(document.createTextNode(' ')); return; }
      const l = document.createElement('span'); l.className = 'l';
      const s = document.createElement('span'); s.style.setProperty('--d', (ordem++ * 0.06) + 's');
      if (emItalico) { const em = document.createElement('em'); em.textContent = parte; s.appendChild(em); }
      else s.textContent = parte;
      l.appendChild(s); alvo.appendChild(l);
    });
  }
  document.querySelectorAll('.dividir').forEach(el => {
    ordem = 0;
    const nos = [...el.childNodes]; el.textContent = '';
    nos.forEach(n => {
      if (n.nodeName === 'BR') el.appendChild(document.createElement('br'));
      else if (n.nodeType === 3) embrulha(el, n.textContent, false);
      else embrulha(el, n.textContent, n.tagName === 'EM');
    });
  });
  const blocosPalavras = [...document.querySelectorAll('.palavras')].map(el => {
    const t = el.textContent.trim(); el.textContent = '';
    const ps = t.split(/\s+/).map(w => { const s = document.createElement('span'); s.className = 'p'; s.textContent = w; el.appendChild(s); el.appendChild(document.createTextNode(' ')); return s; });
    return { el, ps };
  });

  /* ---------- revelações */
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); obs.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  function ligaRevelacoes() {
    document.querySelectorAll('.revela, .dividir, .revela-img').forEach(el => obs.observe(el));
  }

  /* ---------- contadores */
  const obsConta = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    obsConta.unobserve(e.target);
    const fim = +e.target.dataset.conta, t0 = performance.now(), dur = calmo ? 1 : 1800;
    const passo = t => {
      const k = Math.min(1, (t - t0) / dur), f = 1 - Math.pow(1 - k, 4);
      e.target.textContent = Math.round(fim * f);
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }), { threshold: 0.5 });
  document.querySelectorAll('[data-conta]').forEach(el => obsConta.observe(el));

  /* ---------- entrada da página */
  const primeira = corpo.classList.contains('pg-inicio') && !sessionStorage.getItem('sl-visto');
  sessionStorage.setItem('sl-visto', '1');
  const abre = () => {
    corpo.classList.add('pronto');
    setTimeout(ligaRevelacoes, calmo ? 0 : 450);
  };
  let aberto = false;
  const abreUmaVez = () => { if (!aberto) { aberto = true; abre(); } };
  const espera = calmo ? 0 : (primeira ? 1400 : 200);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(abreUmaVez, espera));
  setTimeout(abreUmaVez, 2200);
  window.addEventListener('pageshow', e => {
    if (e.persisted) { corpo.classList.remove('saindo'); cortina.style.cssText = ''; corpo.classList.add('pronto'); }
  });

  /* ---------- troca de página com cortina */
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) {
      e.preventDefault();
      const alvo = document.querySelector(url.hash);
      if (alvo) lenis ? lenis.scrollTo(alvo, { offset: -60, duration: 1.6 }) : alvo.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (calmo) return;
    e.preventDefault();
    cortina.style.transition = 'none';
    cortina.style.transform = 'translateY(101%)';
    cortina.offsetHeight;
    cortina.style.transition = 'transform .75s cubic-bezier(.65,0,.35,1)';
    cortina.style.transform = 'translateY(0)';
    setTimeout(() => { location.href = a.href; }, 760);
  });

  /* ---------- menu do celular */
  const botaoMenu = document.querySelector('.topo-menu');
  botaoMenu && botaoMenu.addEventListener('click', () => {
    const aberto = corpo.classList.toggle('menu-aberto');
    botaoMenu.setAttribute('aria-expanded', aberto);
    lenis && (aberto ? lenis.stop() : lenis.start());
  });
  const aqui = location.pathname.split('/').pop();
  document.querySelectorAll('.topo-nav a').forEach(a => { if (a.getAttribute('href').endsWith(aqui) && aqui) a.classList.add('atual'); });

  /* ---------- cursor e botões magnéticos */
  const cursor = document.querySelector('.cursor');
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  let nx = 0, ny = 0;
  if (!toque) {
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; nx = mx / innerWidth - 0.5; ny = my / innerHeight - 0.5; });
    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => { cursor.querySelector('span').textContent = el.dataset.cursor; cursor.classList.add('grande'); });
      el.addEventListener('mouseleave', () => cursor.classList.remove('grande'));
    });
    document.querySelectorAll('.magnetico').forEach(b => {
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- arrastar faixas de imagem */
  document.querySelectorAll('[data-arrastar]').forEach(f => {
    let x0 = 0, s0 = 0, ativo = false, moveu = false;
    f.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; ativo = true; moveu = false; x0 = e.clientX; s0 = f.scrollLeft; f.classList.add('arrastando'); });
    addEventListener('pointermove', e => { if (!ativo) return; const d = e.clientX - x0; if (Math.abs(d) > 4) moveu = true; f.scrollLeft = s0 - d; });
    addEventListener('pointerup', () => { ativo = false; f.classList.remove('arrastando'); });
    f.addEventListener('click', e => { if (moveu) { e.preventDefault(); e.stopPropagation(); } }, true);
  });

  /* ---------- trilho horizontal das portas */
  const horiz = document.querySelector('[data-horizontal]');
  const trilho = horiz && horiz.querySelector('.portas-trilho');
  const barra = horiz && horiz.querySelector('.portas-progresso span');
  let extra = 0;
  function medeHoriz() {
    if (!horiz) return;
    if (innerWidth <= 900 || calmo) { horiz.style.height = ''; extra = 0; trilho.style.transform = ''; return; }
    extra = Math.max(0, trilho.scrollWidth - innerWidth);
    horiz.style.height = (innerHeight + extra) + 'px';
  }
  medeHoriz(); addEventListener('resize', medeHoriz); addEventListener('load', medeHoriz);

  /* ---------- topo some ao descer e volta ao subir */
  const topo = document.querySelector('.topo');
  let ultimoY = 0;

  const paralaxes = [...document.querySelectorAll('.paralaxe')];
  const flutuantes = [...document.querySelectorAll('[data-mouse]')];

  /* ---------- laço único de animação */
  function quadro(t) {
    lenis && lenis.raf(t);
    const y = scrollY, h = innerHeight;

    topo.classList.toggle('rolou', y > 40);
    if (!corpo.classList.contains('menu-aberto')) topo.classList.toggle('escondido', y > ultimoY && y > 300);
    ultimoY = y;

    if (!calmo) {
      for (const p of paralaxes) {
        const r = p.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > h + 100) continue;
        const centro = (r.top + r.height / 2 - h / 2) / h;
        p.style.transform = `translate3d(0, ${centro * -100 * (+p.dataset.vel || 0.1)}%, 0)`;
      }
      flutuantes.forEach((f, i) => {
        const k = +f.dataset.mouse;
        f.style.transform = `translate3d(${nx * 40 * k}px, ${ny * 30 * k - y * 0.12 * k}px, 0)`;
      });
      if (horiz && extra) {
        const r = horiz.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0, -r.top / extra));
        trilho.style.transform = `translate3d(${-prog * extra}px,0,0)`;
        barra.style.transform = `scaleX(${prog})`;
      }
    }

    for (const b of blocosPalavras) {
      const r = b.el.getBoundingClientRect();
      if (r.top > h || r.bottom < 0) continue;
      const prog = calmo ? 1 : Math.min(1, Math.max(0, (h * 0.85 - r.top) / (r.height + h * 0.35)));
      const n = Math.round(prog * b.ps.length);
      b.ps.forEach((s, i) => s.classList.toggle('on', i < n));
    }

    if (!toque) {
      cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
})();
