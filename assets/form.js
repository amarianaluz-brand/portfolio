/* StudioLuz · formulário em etapas. Lê o roteiro em #roteiro (JSON) e envia para o Apps Script. */
(() => {
  const raiz = document.querySelector('[data-form]');
  if (!raiz) return;
  const cfg = JSON.parse(document.getElementById('roteiro').textContent);
  const passos = cfg.passos;
  const palco = raiz.querySelector('.form-palco');
  const barra = raiz.querySelector('.form-barra i');
  const contador = raiz.querySelector('.form-contador');
  const voltar = raiz.querySelector('.form-voltar');
  const avancar = raiz.querySelector('.form-avancar');
  const aviso = raiz.querySelector('.form-aviso');
  const inicio = Date.now();
  const resp = {};
  let atual = 0;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function campoHTML(c, i) {
    const id = `c${i}`;
    const req = c.obrigatoria ? ' required' : '';
    if (c.tipo === 'texto' || c.tipo === 'tel' || c.tipo === 'longo') {
      const ph = c.exemplo ? ` placeholder="${esc(c.exemplo)}"` : '';
      const rot = c.rotulo ? `<label class="form-rotulo" for="${id}">${esc(c.rotulo)}</label>` : '';
      const tag = c.tipo === 'longo'
        ? `<textarea id="${id}" name="${esc(c.chave)}" rows="5"${ph}${req}></textarea>`
        : `<input id="${id}" name="${esc(c.chave)}" type="${c.tipo === 'tel' ? 'tel' : 'text'}"${c.tipo === 'tel' ? ' inputmode="tel" autocomplete="tel"' : ''}${ph}${req}>`;
      return `<div class="form-campo">${rot}${tag}</div>`;
    }
    const multi = c.tipo === 'caixas';
    const ops = c.opcoes.map((o, k) =>
      `<label class="form-opcao" style="--k:${k}"><input type="${multi ? 'checkbox' : 'radio'}" name="${esc(c.chave)}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('');
    const outro = c.outro
      ? `<label class="form-opcao form-opcao-outro" style="--k:${c.opcoes.length}"><input type="${multi ? 'checkbox' : 'radio'}" name="${esc(c.chave)}" value="__outro"><span>Outro</span></label>
         <input class="form-outro-texto" name="${esc(c.chave)}__outro" type="text" placeholder="Escreva aqui" hidden>`
      : '';
    return `<div class="form-opcoes${multi ? ' multi' : ''}">${ops}${outro}</div>`;
  }

  function monta(i) {
    const p = passos[i];
    const el = document.createElement('section');
    el.className = 'form-passo';
    let corpo = `<p class="sobretitulo">${p.final ? 'Último passo' : `Pergunta ${String(i + 1).padStart(2, '0')}`}</p>
      <h2 class="form-pergunta">${esc(p.titulo)}</h2>`;
    if (p.ajuda) corpo += `<p class="form-ajuda">${esc(p.ajuda)}</p>`;
    if (p.imagem) corpo += `<figure class="form-imagem"><img src="${esc(p.imagem)}" alt="${esc(p.imagem_alt || '')}" loading="lazy"></figure>`;
    corpo += p.campos.map(campoHTML).join('');
    if (p.final) {
      corpo += `<label class="form-consentimento"><input type="checkbox" name="consentimento" required>
        <span>Autorizo o StudioLuz a guardar estas respostas e a falar comigo pelo WhatsApp sobre o meu projeto.</span></label>
        <div class="form-mel" aria-hidden="true"><label>Site <input type="text" name="site" tabindex="-1" autocomplete="off"></label></div>`;
    }
    el.innerHTML = corpo;
    el.querySelectorAll('.form-opcoes').forEach(grupo => {
      grupo.addEventListener('change', e => {
        const outroTxt = grupo.querySelector('.form-outro-texto');
        if (outroTxt) {
          const marcado = grupo.querySelector('input[value="__outro"]').checked;
          outroTxt.hidden = !marcado;
          if (marcado && e.target.value === '__outro') outroTxt.focus();
        }
        aviso.textContent = '';
        if (!grupo.classList.contains('multi') && e.target.value !== '__outro' && passos[atual].campos.length === 1)
          setTimeout(() => ir(1), 380);
      });
    });
    el.querySelectorAll('input[type=text],input[type=tel]').forEach(inp =>
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ir(1); } }));
    return el;
  }

  const telas = passos.map((_, i) => monta(i));
  telas.forEach(t => palco.appendChild(t));

  function valor(p) {
    const tela = telas[passos.indexOf(p)];
    const out = {};
    for (const c of p.campos) {
      if (c.tipo === 'opcoes' || c.tipo === 'caixas') {
        const marc = [...tela.querySelectorAll(`input[name="${CSS.escape(c.chave)}"]:checked`)].map(x => x.value);
        const txt = (tela.querySelector(`input[name="${CSS.escape(c.chave + '__outro')}"]`) || {}).value || '';
        const lista = marc.map(v => v === '__outro' ? `Outro: ${txt.trim()}` : v);
        if (c.obrigatoria && !lista.length) return { erro: 'Escolha uma opção para seguir.' };
        if (marc.includes('__outro') && !txt.trim()) return { erro: 'Conte rapidinho o que seria o "Outro".' };
        out[c.chave] = lista.join(' · ');
      } else {
        const v = tela.querySelector(`[name="${CSS.escape(c.chave)}"]`).value.trim();
        if (c.obrigatoria && !v) return { erro: 'Esse campo é importante para eu te responder.' };
        if (c.tipo === 'tel' && v.replace(/\D/g, '').length < 10) return { erro: 'Coloque o WhatsApp com DDD, por favor.' };
        out[c.chave] = v;
      }
    }
    if (p.final && !tela.querySelector('input[name="consentimento"]').checked)
      return { erro: 'Marque a autorização para eu poder te chamar no WhatsApp.' };
    return { out };
  }

  function mostra(i, dir) {
    telas.forEach((t, k) => {
      t.classList.toggle('ativo', k === i);
      t.classList.toggle('antes', k < i);
      t.classList.toggle('depois', k > i);
      t.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      t.inert = k !== i;
    });
    palco.dataset.dir = dir > 0 ? 'frente' : 'tras';
    barra.style.transform = `scaleX(${(i + 1) / passos.length})`;
    contador.textContent = `${i + 1} / ${passos.length}`;
    voltar.disabled = i === 0;
    avancar.textContent = passos[i].final ? 'Enviar' : 'Continuar';
    aviso.textContent = '';
    const alvo = telas[i].querySelector('input:not([type=checkbox]):not([type=radio]):not([hidden]),textarea');
    if (alvo && !matchMedia('(hover: none)').matches) setTimeout(() => alvo.focus({ preventScroll: true }), 450);
  }

  function ir(passo) {
    if (passo > 0) {
      const v = valor(passos[atual]);
      if (v.erro) { aviso.textContent = v.erro; telas[atual].classList.remove('treme'); void telas[atual].offsetWidth; telas[atual].classList.add('treme'); return; }
      Object.assign(resp, v.out);
      if (passos[atual].final) return envia();
    }
    const novo = Math.min(Math.max(atual + passo, 0), passos.length - 1);
    if (novo === atual) return;
    atual = novo;
    mostra(atual, passo);
    raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function envia() {
    const mel = telas[atual].querySelector('input[name="site"]').value;
    avancar.disabled = true; voltar.disabled = true; avancar.textContent = 'Enviando…';
    const respostas = [];
    passos.forEach(p => p.campos.forEach(c => respostas.push([c.rotulo_planilha || c.rotulo || p.titulo, resp[c.chave] || ''])));
    const dados = {
      formulario: cfg.formulario, nome: resp.nome || '', empresa: resp.empresa || resp.marca || '',
      whatsapp: resp.whatsapp || '', respostas, consentimento: 'sim', site: mel,
      tempo: Math.round((Date.now() - inicio) / 1000), pagina: location.href,
    };
    try {
      await fetch(cfg.destino, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ dados: JSON.stringify(dados) }) });
      raiz.classList.add('enviado');
    } catch (e) {
      avancar.disabled = false; voltar.disabled = false; avancar.textContent = 'Enviar';
      aviso.innerHTML = `Não consegui enviar agora. Tente de novo ou fale direto no <a href="${cfg.whatsapp}" target="_blank" rel="noopener">WhatsApp</a>.`;
    }
  }

  voltar.addEventListener('click', () => ir(-1));
  avancar.addEventListener('click', () => ir(1));
  document.querySelectorAll('[data-comecar]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  mostra(0, 1);
})();
