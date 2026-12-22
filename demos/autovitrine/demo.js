// Demonstração do AutoVitrine Edit: telas reais congeladas + navegação simulada. Nada é publicado.
(() => {
  const aqui = location.pathname.split('/').pop() || 'index.html';
  const IR = { inicio: 'inicio.html', edit: 'e1_colar.html', anuncio: 'anuncio.html', compat: 'compat.html' };
  const EXPLICA = {
    'index.html': ['Login', 'Cada pessoa tem login com papel (operador, administrador). A senha é guardada com hash, nunca em texto. Clique em Entrar.'],
    'inicio.html': ['Início', 'O resumo do dia: produtos no BaseLinker, EANs livres, próximo SKU e a fila de hoje. Clique em "Abrir editor" para ver o fluxo das fotos.'],
    'e1_colar.html': ['1. Buscar', 'Os SKUs vêm das estrelas que o fotógrafo marca no BaseLinker ou de uma lista colada (aqui, dois SKUs de exemplo). Clique em "Iniciar": o programa baixa as fotos e recorta o fundo com IA.'],
    'e2_veiculos.html': ['2. Veículos', 'O título diz o carro e os anos. O programa lê isso sozinho e mostra numa tabela para conferir. Clique em "Buscar carros".'],
    'e2_foto.html': ['2. Veículos', 'Achou a foto do carro no catálogo local (ou na internet, um ano por vez). Uma IA que enxerga imagem confere se é o modelo certo. À direita, a prévia da capa. Clique em "Aprovar".'],
    'e3_editar.html': ['3. Editar', 'As 5 imagens prontas em fundo branco: a capa com o carro em cima e a peça embaixo, e os ângulos da peça. Dá para ajustar brilho, camadas e apagar sujeira. Depois vêm o próximo SKU e, no fim do lote, a etapa 4 (Publicar).'],
    'anuncio.html': ['Anúncio', 'Para cadastrar uma peça nova: a IA (Gemini, com Groq de reserva) sugere título, descrição e ficha; o código confere marca, modelo, anos, NCM na tabela oficial e o preço de usados no Mercado Livre.'],
    'compat.html': ['Compatibilidade', 'Um robô abre cada anúncio no navegador, lê título e descrição e propõe os carros e a posição. Só grava depois da aprovação, e marca para conferir quando falta informação.']
  };
  const css = `.demo-av{position:fixed;right:16px;bottom:16px;z-index:999999;max-width:min(400px,calc(100vw - 32px));background:#f0b429;color:#101318;font:14px/1.45 Inter,system-ui,sans-serif;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.5);border-radius:8px}
  .demo-av b{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
  .demo-av p{margin:0 0 10px}.demo-av .l{display:flex;gap:8px;flex-wrap:wrap}
  .demo-av a,.demo-av button{background:#101318;color:#f0b429;border:0;border-radius:6px;padding:0 12px;height:36px;display:inline-flex;align-items:center;font:600 13px Inter,sans-serif;text-decoration:none;cursor:pointer}
  .demo-av.min p,.demo-av.min .l a{display:none}
  .demo-toast{position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:999999;background:#181c22;color:#c3d0d4;border:1px solid #f0b429;border-radius:8px;padding:10px 16px;font:14px Inter,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:90vw}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const ex = EXPLICA[aqui] || ['Demonstração', ''];
  const box = document.createElement('aside');
  box.className = 'demo-av'; box.setAttribute('aria-label', 'Sobre esta demonstração');
  box.innerHTML = `<b>Demonstração · ${ex[0]}</b><p>${ex[1]}</p><div class="l"><a href="../../#projetos">Voltar ao portfólio</a><button type="button" data-demo="min">Ocultar</button></div>`;
  document.body.appendChild(box);
  let tt;
  const toast = (t) => { let d = document.querySelector('.demo-toast'); if (!d) { d = document.createElement('div'); d.className = 'demo-toast'; d.setAttribute('role', 'status'); document.body.appendChild(d); } d.textContent = t; clearTimeout(tt); tt = setTimeout(() => d.remove(), 3500); };
  if (aqui === 'index.html') {
    const ins = document.querySelectorAll('input');
    if (ins[0]) ins[0].value = 'visitante@exemplo.invalid';
    if (ins[1]) ins[1].value = 'demonstracao';
  }
  const regras = [
    [/Entrar$/, 'inicio.html'], [/Abrir editor$|Começar lote$|^.*Edit$/, 'e1_colar.html'], [/Novo anúncio$|Continuar$|Anúncio$/, 'anuncio.html'],
    [/Conferir veículos$|Compatibilidade$/, 'compat.html'], [/Início$/, 'inicio.html'],
    [/1\. Buscar$/, 'e1_colar.html'], [/2\. Veículos$/, 'e2_veiculos.html'], [/3\. Editar$/, 'e3_editar.html']
  ];
  const porPagina = {
    'e1_colar.html': [[/Iniciar$/, 'e2_veiculos.html'], [/Colar$/, 'e1_colar.html']],
    'e2_veiculos.html': [[/Buscar carros$/, 'e2_foto.html']],
    'e2_foto.html': [[/Aprovar(\s+A)?$/, 'e3_editar.html']],
    'inicio.html': [[/Abrir$/, 'compat.html']]
  };
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest('a, button, [role=tab], [role=radio], label, [data-testid=stTopNavLink]');
    if (!alvo) return;
    if (alvo.closest('.demo-av')) {
      if (alvo.dataset.demo === 'min') { box.classList.toggle('min'); alvo.textContent = box.classList.contains('min') ? 'Explicação' : 'Ocultar'; }
      return;
    }
    e.preventDefault(); e.stopPropagation();
    const txt = (alvo.innerText || alvo.textContent || '').replace(/\s+/g, ' ').trim();
    for (const [re, url] of [...(porPagina[aqui] || []), ...regras]) if (re.test(txt)) { location.href = url; return; }
    if (/Próximo$/.test(txt)) { toast('No app real, "Próximo" passa para o próximo SKU do lote. Quando o lote acaba, vem a etapa 4.'); return; }
    if (/Publicar$/.test(txt)) { toast('4. Publicar: mostra o resumo do lote, salva backup das fotos antigas e envia as novas para o BaseLinker, com opção de desfazer. Na demonstração nada é enviado.'); return; }
    toast('Nesta demonstração só os botões do caminho principal funcionam. Siga a explicação no canto da tela.');
  }, true);
  document.addEventListener('submit', (e) => e.preventDefault(), true);
})();
