// Desenha a linha do tempo, os estudos de caso e as tecnologias a partir de dados.js.
{
  const D = window.PORTFOLIO;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Mock-ups das telas (dados de exemplo), desenhados em HTML/CSS.
  const visuais = {
    'mock-lm': `
      <div class="win"><div class="win-bar"><i></i><i></i><i></i><span>LM Devolution · Expedição</span></div>
        <div class="lm">
          <div class="cam"><div class="cam-cena"><div class="caixa"></div><div class="mira"></div></div>
            <span class="rec">REC 00:09</span><span class="cod">Lendo código de barras…</span></div>
          <ul class="fila">
            <li><b class="ok"></b>Envio conferido<small>vídeo 16 MB · enviado</small></li>
            <li><b class="ok"></b>Etiqueta impressa<small>impressora de rede</small></li>
            <li><b class="dev"></b>Devolução aberta<small>aguardando conferência</small></li>
          </ul>
        </div></div>`,
    'mock-site': `
      <div class="win"><div class="win-bar"><i></i><i></i><i></i><span>Gestão · Painel</span></div>
        <div class="site">
          <aside><span class="on">Painel</span><span>Vendas</span><span>Devoluções</span><span>Vídeos</span><span>Balcão</span></aside>
          <div class="site-main">
            <div class="kpis"><div><small>Vendas do mês</small><b>R$ 84.300</b></div><div><small>Meta</small><b>65%</b></div><div><small>Devoluções</small><b>12</b></div></div>
            <div class="barras">${[38, 52, 46, 70, 64, 80, 58, 90, 72, 66, 84, 60].map(h => `<i style="height:${h}%"></i>`).join('')}</div>
            <div class="meta"><span style="width:65%"></span></div>
          </div>
        </div></div>`,
    'mock-lmr': `
      <div class="win"><div class="win-bar"><i></i><i></i><i></i><span>AutoVitrine Edit · SKU 00010853</span></div>
        <div class="lmr">
          ${['Capa + carros', 'Ângulo 2', 'Ângulo 3', 'Ângulo 4'].map((t, i) => `
            <div class="foto ${i === 0 ? 'capa' : ''}">
              ${i === 0 ? '<div class="carros"><span></span><span></span><span></span></div>' : ''}
              <div class="peca" style="--r:${i * 18 - 10}deg"></div><small>${t}</small>
            </div>`).join('')}
        </div></div>`,
    'mock-up': `
      <div class="fone"><div class="fone-tela">
        <div class="up-top"><small>Treino A · Peito e tríceps</small><b>Supino reto</b></div>
        ${[['1', '60 kg', '10', true], ['2', '62,5 kg', '8', true], ['3', '62,5 kg', '8', false]].map(s => `
          <div class="serie ${s[3] ? 'feita' : ''}"><span>${s[0]}</span><span>${s[1]}</span><span>${s[2]} reps</span><i></i></div>`).join('')}
        <div class="desc"><small>Descanso</small><b>01:30</b></div>
        <div class="up-pr">Sugestão: +2,5 kg no próximo treino</div>
      </div></div>`,
    'img-lm': `<figure class="shot"><img src="assets/lm_env.webp" alt="Tela de envio do LM Devolution com a fila de pedidos e a câmera" width="1440" height="900"></figure>`,
    'img-auto': `<div class="fotos-reais">${[1, 2, 3, 4].map(i => `<img src="assets/auto${i}.webp" alt="Foto ${i} gerada pelo AutoVitrine Edit" width="600" height="600">`).join('')}</div>`,
    'img-site': `<figure class="shot"><img src="assets/site.webp" alt="Tela de vendas do site de gestão com dados de exemplo" width="1440" height="900"></figure>`,
    'img-up': `<figure class="shot"><img src="assets/up.webp" alt="Painel da equipe do Under Pressure na demonstração" width="1440" height="900"></figure>`,
    'img-tcc': `<figure class="shot"><img src="assets/eduia.webp" alt="Painel EduIA Analytics com 97% dos alunos usando IA para estudar" width="1300" height="860"></figure>`
  };

  // Cartões "Da operação ao código"
  document.getElementById('linha').innerHTML = D.linha.map((p, i) => `
    <li><span class="passo">${i + 1} de ${D.linha.length}</span>
      <span class="quando">${esc(p.quando)}</span>
      <p class="prob">${esc(p.problema)}</p>
      <p class="sol">${esc(p.solucao)}</p></li>`).join('');

  // Grade de projetos (cartões) + ficha que abre por cima
  const legenda = { 'img-tcc': 'Print do painel publicado.', 'img-site': 'Tela real do site, com dados de exemplo.', 'img-up': 'Tela real da demonstração, com alunos inventados.', 'img-lm': 'Tela real do app, com dados de exemplo.', 'img-auto': 'Fotos reais geradas pelo app para um anúncio.' };
  const cor = { lm: 'c-amarelo', site: 'c-claro', lmr: 'c-escuro', up: 'c-grafite', tcc: 'c-zona', ods: 'c-verde' };
  const capa = { lm: 'assets/lm_ini.webp', lmr: 'assets/auto1.webp', site: 'assets/site.webp', up: 'assets/up.webp', tcc: 'assets/eduia.webp', ods: 'assets/ods.webp' };
  const casos = document.getElementById('casos');
  casos.innerHTML = D.casos.map((c, i) => `
    <button class="card ${cor[c.id] || 'c-claro'} k-${esc(c.id)} ${capa[c.id] ? 'tem-img' : ''}" data-i="${i}">
      ${capa[c.id] ? `<span class="capa"><img src="${capa[c.id]}" alt="" loading="eager"></span>` : ''}
      <span class="tipo">${esc(c.tipo)}</span>
      <span class="nome">${esc(c.nome)}</span>
      <span class="resumo">${esc(c.resumo || '')}</span>
      <span class="num"><b>${esc(c.numeros[0][0])}</b> ${esc(c.numeros[0][1])}${(c.links || []).some(l => l[0].startsWith('Testar')) ? ' <i class="selo">Demonstração ao vivo</i>' : ''}</span>
      <span class="abrir">Ver detalhes <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></span>
    </button>`).join('');

  // Galeria de fotos da ficha (passa de lado)
  const galeria = c => `
    <div class="galeria">
      <div class="fotos" tabindex="0" aria-label="Fotos de ${esc(c.nome)}">${c.fotos.map((f, k) => `
        <figure class="foto-g"><button class="amplia" data-k="${k}" aria-label="Ampliar foto ${k + 1}"><img src="assets/${esc(f[0])}.webp" alt="${esc(f[1])}" ${k ? 'loading="lazy"' : ''}><span class="lupa" aria-hidden="true">Ampliar</span></button><figcaption>${k + 1} de ${c.fotos.length} · ${esc(f[1])}</figcaption></figure>`).join('')}
      </div>
      ${c.fotos.length > 1 ? `<div class="g-ctrl">
        <button class="g-seta" data-d="-1" aria-label="Foto anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>
        <button class="g-seta" data-d="1" aria-label="Próxima foto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button>
      </div>` : ''}
    </div>`;
  const ficha = document.getElementById('ficha');
  const corpo = document.getElementById('ficha-corpo');
  const abre = c => {
    corpo.innerHTML = `
      <article class="caso">
        <div class="caso-txt">
          <p class="tipo">${esc(c.tipo)}</p>
          <h3 id="ficha-nome">${esc(c.nome)}</h3>
          <h4>Problema</h4><p>${esc(c.problema)}</p>
          <h4>O que construí</h4><ul>${c.solucao.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
          ${c.extra ? `<details class="abre"><summary>${esc(c.extra.titulo)}</summary><ol class="passo-a-passo">${c.extra.itens.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>` : ''}
        </div>
        <div class="caso-vis">${c.fotos ? galeria(c) : `<div>${visuais[c.visual] || ''}</div><p class="leg">${legenda[c.visual] || ''}</p>`}
            ${c.links ? `<div class="acoes">${c.links.map((l, k) => `<a class="btn ${l[0].startsWith('Testar') ? 'pri' : ''}" href="${esc(l[1])}">${esc(l[0])}</a>`).join('')}</div>` : ''}
            ${c.dorme ? `<div class="dorme"><b>O painel pode estar dormindo</b><ol><li>Clique em "Testar o painel ao vivo".</li><li>Se aparecer "This app has gone to sleep", clique em <i>Yes, get this app back up!</i></li><li>Espere de 30 segundos a 1 minuto: ele acorda sozinho.</li></ol><p style="margin:6px 0 0">O Streamlit Cloud gratuito desliga o app depois de um tempo sem visitas.</p></div>` : ''}
            <div class="nums">${c.numeros.map(n => `<div><b>${esc(n[0])}</b><span>${esc(n[1])}</span></div>`).join('')}</div>
            <div class="chips">${c.stack.map(s => `<span>${esc(s)}</span>`).join('')}</div>
            <p class="cod">${esc(c.codigo)}</p>
        </div>
      </article>`;
    fotosAtuais = c.fotos || [];
    ficha.showModal();
    ficha.scrollTop = 0;
  };
  // Foto ampliada (tela cheia)
  let fotosAtuais = [], fz = 0;
  const zoom = document.getElementById('zoom');
  const mostraZoom = () => {
    const f = fotosAtuais[fz];
    document.getElementById('zoom-img').src = `assets/${f[0]}.webp`;
    document.getElementById('zoom-img').alt = f[1];
    document.getElementById('zoom-leg').textContent = `${fz + 1} de ${fotosAtuais.length} · ${f[1]}`;
  };
  const passaZoom = d => { fz = (fz + d + fotosAtuais.length) % fotosAtuais.length; mostraZoom(); };
  ficha.addEventListener('click', e => {
    const b = e.target.closest('.amplia');
    if (b) { fz = +b.dataset.k; mostraZoom(); zoom.showModal(); }
  });
  zoom.addEventListener('click', e => {
    if (e.target.closest('#zoom-fechar') || e.target === zoom) zoom.close();
    const s = e.target.closest('[data-z]');
    if (s) passaZoom(+s.dataset.z);
  });
  zoom.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); passaZoom(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); passaZoom(-1); }
  });
  casos.addEventListener('click', e => {
    const b = e.target.closest('.card');
    if (b) abre(D.casos[+b.dataset.i]);
  });
  document.getElementById('fechar').addEventListener('click', () => ficha.close());
  const passaFoto = (trilhoF, d) => trilhoF.scrollBy({ left: d * trilhoF.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  ficha.addEventListener('click', e => {
    const b = e.target.closest('.g-seta');
    if (b) passaFoto(b.closest('.galeria').querySelector('.fotos'), +b.dataset.d);
  });
  ficha.addEventListener('keydown', e => {
    const f = e.target.closest && e.target.closest('.fotos');
    if (!f) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); passaFoto(f, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); passaFoto(f, -1); }
  });
  ficha.addEventListener('click', e => { if (e.target === ficha) ficha.close(); });

  document.getElementById('grupos').innerHTML = D.grupos.map(g => `
    <div class="grupo"><h3>${esc(g[0])}</h3><div class="chips">${g[1].map(s => `<span>${esc(s)}</span>`).join('')}</div></div>`).join('');

  // Site de lado: uma tela por seção
  const trilho = document.getElementById('trilho');
  const paineis = [...trilho.querySelectorAll('.painel')];
  const pontos = document.getElementById('pontos');
  const links = [...document.querySelectorAll('.menu a')];
  pontos.innerHTML = paineis.map((p, i) => `<button class="ponto" data-i="${i}" aria-label="${esc(p.getAttribute('aria-label'))}"></button>`).join('');
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atual = () => Math.round(trilho.scrollLeft / trilho.clientWidth);
  const vai = i => {
    i = Math.max(0, Math.min(paineis.length - 1, i));
    trilho.scrollTo({ left: i * trilho.clientWidth, behavior: reduz() ? 'auto' : 'smooth' });
  };
  const marca = () => {
    const i = atual();
    pontos.querySelectorAll('.ponto').forEach((b, k) => b.toggleAttribute('aria-current', k === i));
    links.forEach(l => l.toggleAttribute('aria-current', l.getAttribute('href') === '#' + paineis[i].id));
    document.getElementById('ant').disabled = i === 0;
    document.getElementById('prox').disabled = i === paineis.length - 1;
  };
  trilho.addEventListener('scroll', () => requestAnimationFrame(marca), { passive: true });
  addEventListener('resize', marca);
  marca();
  document.getElementById('ant').addEventListener('click', () => vai(atual() - 1));
  document.getElementById('prox').addEventListener('click', () => vai(atual() + 1));
  pontos.addEventListener('click', e => { const b = e.target.closest('.ponto'); if (b) vai(+b.dataset.i); });
  document.querySelectorAll('a[href^="#"]').forEach(l => l.addEventListener('click', e => {
    const k = paineis.findIndex(p => '#' + p.id === l.getAttribute('href'));
    if (k >= 0) { e.preventDefault(); vai(k); }
  }));
  addEventListener('keydown', e => {
    if (ficha.open) return;
    if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); vai(atual() + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); vai(atual() - 1); }
  });
  // Rodinha do mouse anda para o lado (se a tela não tiver o que rolar dentro)
  let trava = 0;
  trilho.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const p = paineis[atual()];
    const podeDescer = p.scrollTop + p.clientHeight < p.scrollHeight - 2;
    const podeSubir = p.scrollTop > 2;
    if ((e.deltaY > 0 && podeDescer) || (e.deltaY < 0 && podeSubir)) return;
    e.preventDefault();
    const agora = Date.now();
    if (agora - trava < 700 || Math.abs(e.deltaY) < 4) return;
    trava = agora;
    vai(atual() + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  addEventListener('claude:export', e => e.detail.setRows('#casos', D.casos.map(c => ({
    Projeto: c.nome, Tipo: c.tipo, Problema: c.problema, Solução: c.solucao.join(' '), Tecnologias: c.stack.join(', ')
  }))));
}
