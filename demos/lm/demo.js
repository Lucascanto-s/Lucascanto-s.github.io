// Demonstração do LM Devolution & Control: a tela real do app, com um "backend" falso no navegador.
// Tudo aqui é FICTÍCIO (pedidos, clientes, números). Nada é enviado para lugar nenhum.
(() => {
  const dois = (n) => String(n).padStart(2, '0');
  const hm = (d) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
  const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  const copia = (x) => JSON.parse(JSON.stringify(x));

  const pecas = ['Motor de partida VW Polo 1.0 TSI', 'Carcaça da válvula termostática Onix', 'Maçaneta externa Subaru Impreza',
    'Moldura do retrovisor Onix', 'Chicote do motor de partida Fit', 'Válvula termostática Etios', 'Motor de partida Honda Fit 1.4',
    'Sensor de rotação Uno'];
  const pedidos = pecas.map((p, i) => ({
    id: String(2000010000481 + i * 7), peca: p, cliente: `Cliente Exemplo ${i + 1}`, sku: '000' + (10850 + i), ts: i,
    canal: i < 5 ? 'ML' : 'Shopee', canal_txt: i < 5 ? 'ML' : 'Shopee', cor: i < 5 ? ['#ffe600', '#111'] : ['#ee4d2d', '#fff'], emoji: '',
    status: i < 3 ? 'Pronto para enviar' : 'Etiqueta impressa', status_curto: i < 3 ? 'pronto' : 'etiqueta', status_cls: i < 3 ? 'ok' : 'info',
    video: i >= 5, video_quando: i >= 5 ? `09:${dois(20 + i * 4)}` : '', alvo: ''
  }));
  const devs = [
    { prazo: 'hoje', prazo_cls: 'vermelho', prazo_sub: 'até 23:59', id: '2000010000352', venda: '2000010000352', peca: 'Retrovisor direito Corolla', cliente: 'Cliente Exemplo 9', motivo: 'Chegou com defeito', status: 'A caminho', video: false },
    { prazo: 'amanhã', prazo_cls: 'laranja', prazo_sub: '', id: '2000010000367', venda: '2000010000367', peca: 'Bomba de combustível Ford Ka 1.0', cliente: 'Cliente Exemplo 10', motivo: 'Não serviu no carro', status: 'Entregue', video: false },
    { prazo: '3 dias', prazo_cls: 'ok', prazo_sub: '', id: '2000010000374', venda: '2000010000374', peca: 'Catalisador Chevrolet Cruze 1.4', cliente: 'Cliente Exemplo 11', motivo: 'Desistiu da compra', status: 'Recebida', video: true },
    { prazo: '5 dias', prazo_cls: 'ok', prazo_sub: '', id: '2000010000381', venda: '2000010000381', peca: 'Lanterna traseira Hyundai HB20', cliente: 'Cliente Exemplo 12', motivo: 'Peça diferente do anúncio', status: 'Recebida', video: true }
  ];
  const ultimos = [
    { hora: '09:40', tipo: 'env', pedido: '2000010000516', cliente: 'Cliente Exemplo 6', usuario: 'Visitante', duracao: 36 },
    { hora: '09:32', tipo: 'env', pedido: '2000010000523', cliente: 'Cliente Exemplo 7', usuario: 'Visitante', duracao: 41 },
    { hora: '09:24', tipo: 'env', pedido: '2000010000530', cliente: 'Cliente Exemplo 8', usuario: 'Visitante', duracao: 33 }
  ];

  let tela = 'env';
  let g = { estado: 'aguardando', inicio: 0, tipo: 'env', codigo: '', alvo: null, ultimo: null, salvoAte: 0 };
  let ultimoGravado = null;

  const kpi = () => {
    const grav = pedidos.filter((p) => p.video).length;
    return { hoje: pedidos.length, grav, faltam: pedidos.length - grav, nf: 0, bloq: 0 };
  };
  const acharAlvo = (cod, tipo) => {
    const c = String(cod).replace(/\D/g, '');
    if (tipo === 'dev') {
      const d = devs.find((x) => x.id === c);
      return d ? { id: d.id, venda: d.venda, peca: d.peca, cliente: d.cliente, prazo: d.prazo, prazo_sub: d.prazo_sub, video: d.video } : { codigo: cod };
    }
    const p = pedidos.find((x) => x.id === c);
    return p ? { id: p.id, peca: p.peca, cliente: p.cliente, sku: p.sku, video: p.video, video_quando: p.video_quando } : { codigo: cod };
  };

  const estado = () => {
    const agora = Date.now();
    if (g.estado === 'salvo' && agora > g.salvoAte) { g.estado = 'aguardando'; g.alvo = null; }
    const seg = g.estado === 'gravando' ? Math.floor((agora - g.inicio) / 1000) : 0;
    return {
      estado: g.estado, segundos: seg, tipo: g.tipo, codigo: g.codigo, ultimo: g.ultimo, alvo: g.alvo,
      msg: g.estado === 'aguardando' ? 'Demonstração: aperte "Gravar um pedido de exemplo" na faixa amarela.' : '', msg_tipo: '',
      bl_msg: 'BaseLinker conectado ✓ (simulado)', camera_erro: '', camera: 0, cameras: [0],
      ml_lendo: false, conf_rodando: false, ml_msg: '', conf_res: null, pend: null, atu_msg: '', eventos: []
    };
  };

  const R = {
    inicio: () => ({ usuario: 'Visitante', papel: 'demonstração', master: false, porta: 0, av_venda: false, av_cortes: false }),
    pode_editar: () => true,
    versao: () => ({ versao: '128' }),
    estado,
    tela: (n) => { tela = String(n || ''); return true; },
    codigo: (v) => {
      if (g.estado === 'gravando') return { ok: false };
      g.tipo = tela.startsWith('dev') ? 'dev' : 'env';
      g = { ...g, estado: 'gravando', inicio: Date.now(), codigo: String(v), alvo: acharAlvo(v, g.tipo) };
      return { ok: true };
    },
    finalizar: () => {
      if (g.estado !== 'gravando') return { ok: false };
      const dur = Math.max(3, Math.floor((Date.now() - g.inicio) / 1000));
      const a = g.alvo || {};
      const lista = g.tipo === 'dev' ? devs : pedidos;
      const item = lista.find((x) => x.id === a.id);
      if (item) { item.video = true; item.video_quando = hm(new Date()); }
      ultimoGravado = { item, tipo: g.tipo };
      ultimos.unshift({ hora: hm(new Date()), tipo: g.tipo, pedido: a.id || '', codigo: g.codigo, cliente: a.cliente || '', usuario: 'Visitante', duracao: dur });
      g = { ...g, estado: 'salvo', ultimo: { codigo: g.codigo, pedido: a.id || '', duracao: dur }, salvoAte: Date.now() + 8000 };
      return { ok: true };
    },
    cancelar: () => { g = { ...g, estado: 'aguardando', alvo: null }; return { ok: true }; },
    excluir_ultimo: () => {
      if (ultimoGravado && ultimoGravado.item) ultimoGravado.item.video = false;
      ultimos.shift(); g = { ...g, estado: 'aguardando', alvo: null }; return { ok: true };
    },
    pedidos: () => ({ kpi: kpi(), hoje: pedidos, extras: [], atualizado: hm(new Date()), carregando: false, bl: true }),
    devolucoes: () => ({ itens: devs, sem_video: devs.filter((d) => !d.video).length, vencendo: 1, agrupar: 0 }),
    visao_geral: () => {
      const hoje = new Date();
      const envHoje = ultimos.filter((u) => u.tipo === 'env').length;
      return {
        hoje: iso(hoje), env_hoje: envHoje, dev_hoje: ultimos.filter((u) => u.tipo === 'dev').length,
        media_env: 38, media_env_7: 41, media_dev: 52, media_dev_7: 49, primeiro_env: hm(new Date(Date.now() - 5 * 60000)), bl_pend: 0,
        caixas: { unidades: 1240, vazias: 18, zeradas: 3, n: 160, multi: 12, quando: '08:00' },
        semana: [...Array(7)].map((_, i) => {
          const d = new Date(); d.setDate(d.getDate() - 6 + i);
          return { dia: iso(d), env: i === 6 ? envHoje : [22, 30, 18, 26, 34, 12][i], dev: i === 6 ? 0 : [3, 2, 4, 1, 2, 1][i] };
        }),
        ultimos: ultimos.slice(0, 6)
      };
    }
  };

  window.pywebview = {
    api: new Proxy({}, {
      get: (_, k) => async (...a) => (k in R ? copia(R[k](...a)) : { ok: true, itens: [], lista: [], linhas: [] })
    })
  };

  // faixa da demonstração + câmera de mentira (uma foto de peça)
  addEventListener('load', () => {
    const faixa = document.createElement('div');
    faixa.id = 'faixa-demo';
    faixa.innerHTML = '<b>Demonstração</b> com dados fictícios. A câmera é uma foto e nada é salvo de verdade.'
      + '<button type="button" id="demo-gravar">Gravar um pedido de exemplo</button>'
      + '<button type="button" id="demo-salvar">Finalizar e salvar</button>'
      + '<a href="../../#projetos">Voltar ao portfólio</a>';
    document.body.append(faixa);
    const st = document.createElement('style');
    st.textContent = '#faixa-demo{position:fixed;right:16px;bottom:34px;max-width:min(520px,calc(100vw - 24px));z-index:9000;display:flex;flex-wrap:wrap;gap:10px;align-items:center;'
      + 'background:#ffc20e;color:#0b0b0b;font:600 14px "Inter Tight",system-ui,sans-serif;padding:10px 14px;box-shadow:0 12px 30px rgba(0,0,0,.45)}'
      + '#faixa-demo button,#faixa-demo a{font:inherit;min-height:40px;padding:0 14px;border:0;background:#0b0b0b;color:#ffc20e;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}'
      + '#faixa-demo button:focus-visible,#faixa-demo a:focus-visible{outline:3px solid #0b0b0b;outline-offset:2px}';
    document.head.append(st);
    document.getElementById('demo-gravar').addEventListener('click', () => {
      const dev = document.body.dataset.secao === 'dev';
      const lista = dev ? devs : pedidos;
      const alvo = lista.find((x) => !x.video) || lista[0];
      if (typeof trocarSecao === 'function' && (typeof telaAtual !== 'undefined' && telaAtual)) trocarSecao(dev ? 'dev' : 'env');
      const bipe = document.getElementById('bipe');
      bipe.value = alvo.id;
      document.getElementById('btn-gravar').click();
    });
    document.getElementById('demo-salvar').addEventListener('click', () => window.pywebview.api.finalizar());
    setTimeout(() => window.dispatchEvent(new Event('pywebviewready')), 30);
    setTimeout(() => { const v = document.getElementById('video'); if (v) v.src = 'camera.jpg'; }, 400);
  });
})();
