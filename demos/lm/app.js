// LM Devolution & Control - tela nova (fala com o Python pela ponte window.pywebview.api)
"use strict";
let api = null;
let secao = "env";       // env | dev
let aba = "hoje";
let pedidos = null;
let devs = null;
let marcados = new Set();
let estadoAnt = "";
let podeEditar = false;
let modalAberto = "";
let avisosLigados = { venda: true, cortes: true }; // ⚙ Configurações > Avisos    // chave da janela aberta (para não reabrir a cada 400 ms)

const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...filhos) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue; // atributo desligado (ex.: checked/disabled)
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const f of filhos) if (f !== null && f !== undefined) e.append(f instanceof Node ? f : String(f));
  return e;
};
const semAcento = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function aviso(txt) {
  const a = $("aviso");
  a.replaceChildren(document.createTextNode(txt), el("button", { class: "fechar-aviso", title: "Fechar", "aria-label": "Fechar aviso",
    onclick: () => { clearTimeout(aviso.t); a.hidden = true; } }, "✕"));
  a.hidden = false;
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => (a.hidden = true), 6000);
}

// aviso no canto (venda nova, cortes). segundos = 0: fica até clicar
function toast(titulo, texto, cor = "#2ea043", segundos = 25) {
  const t = el("div", { class: "toast", style: `border-color:${cor}`, role: "status" },
    el("strong", { style: `color:${cor}` }, titulo), el("p", {}, texto), el("small", {}, "clique para fechar"));
  t.addEventListener("click", () => t.remove());
  $("toasts").append(t);
  if (segundos) setTimeout(() => t.remove(), segundos * 1000);
}

// ---------------------------------------------------------------- linhas das tabelas
function etiqueta(p) {
  return el("span", { class: "etq", style: `background:${p.cor[0]};color:${p.cor[1]}` }, p.canal_txt || p.canal);
}
function linhaPedido(p, comCheck) {
  const tr = el("tr", { class: (p.alvo ? "alvo " : "") + (p.video ? "gravado" : ""), title: "Botão direito: marcar / desmarcar vídeo gravado" });
  tr.addEventListener("contextmenu", (e) => { // como o botão direito na fila do clássico
    e.preventDefault();
    menuPop(e, [p.video ? ["↩  Desmarcar vídeo gravado", async () => { aviso((await api.ped_acao("desgravado", [p.id])).msg); carregarPedidos(); }]
      : ["🟩  Marcar como vídeo GRAVADO (fica verde)", async () => { aviso((await api.ped_acao("gravado", [p.id])).msg); carregarPedidos(); }]]);
  });
  if (comCheck) {
    const cb = el("input", { type: "checkbox", "aria-label": "Selecionar pedido " + p.id });
    cb.checked = marcados.has(p.id);
    cb.addEventListener("change", () => {
      cb.checked ? marcados.add(p.id) : marcados.delete(p.id);
      $("btn-enviado").disabled = marcados.size === 0;
    });
    tr.append(el("td", { class: "chk" }, cb));
  }
  tr.append(
    el("td", {}, etiqueta(p)),
    el("td", { class: "ped" }, `${p.emoji} ${p.id}`),
    el("td", { class: "peca", title: p.peca }, p.peca),
    el("td", { class: "cli", title: p.cliente }, p.cliente),
    el("td", {}, el("span", { class: "pill " + p.status_cls, title: p.status }, p.status_curto || p.status)),
    celulaVideo(p.video, p.video_quando)
  );
  return tr;
}
function celulaVideo(ok, quando) {
  return el("td", { title: ok ? "Vídeo gravado " + (quando || "") : "Falta gravar o vídeo" },
    ok ? el("span", { class: "vid-ok" }, "✅", el("span", { class: "vid-txt" }, " Gravado"))
       : el("span", { class: "vid-falta" }, "⏳", el("span", { class: "vid-txt" }, " Falta")));
}
function linhaDev(x) {
  const tr = el("tr", { class: (x.alvo ? "alvo " : "") + (x.video ? "gravado " : "") + (x.sugestao ? "sugere" : ""),
    title: "Clique para agrupar com o pedido do BaseLinker" });
  tr.addEventListener("click", () => abrirAgrupar(x));
  if (x.video) {
    tr.title += " · Botão direito: 📸 Fotos para o ML";
    tr.addEventListener("contextmenu", (e) => { e.preventDefault(); menuPop(e, [["📸  Fotos para o ML", () => fotosDaDevolucao(x)]]); });
  }
  tr.append(
    el("td", {}, el("span", { class: "pill " + x.prazo_cls }, x.prazo), x.prazo_sub ? el("small", { class: "sub" }, x.prazo_sub) : null),
    el("td", { class: "ped" }, x.sugestao ? el("span", { class: "sug" }, `🔗 ${x.sugestao} ?`) : x.id,
      x.id !== x.venda ? el("small", { class: "sub" }, "venda " + x.venda) : null),
    el("td", { class: "peca", title: x.peca }, x.peca, el("small", { class: "sub" }, x.cliente)),
    el("td", { class: "cli" }, x.motivo || "", el("small", { class: "sub" }, x.status || "")),
    celulaVideo(x.video)
  );
  return tr;
}
function filtrar(lista, campos) {
  const termos = semAcento($("busca").value).split(/\s+/).filter(Boolean);
  if (!termos.length) return lista;
  return lista.filter((p) => {
    const t = semAcento(campos(p).join(" "));
    return termos.every((x) => t.includes(x));
  });
}
const camposPed = (p) => [p.id, p.peca, p.cliente, p.sku, p.caixa, p.canal, p.status, ...(p.chaves || [])];
const camposDev = (x) => [x.id, x.venda, x.peca, x.cliente, x.sku, x.motivo, x.status, x.sugestao, ...(x.chaves || [])];

function cabecalho(cols) {
  $("h-hoje").replaceChildren(el("tr", {}, ...cols.map(([t, c]) => el("th", c ? { class: c } : {}, t))));
}

// ---------------------------------------------------------------- envios
async function carregarPedidos() {
  try { pedidos = await api.pedidos(); } catch (e) { return; }
  if (secao === "env") desenharPedidos();
  if (telaAtual === "ini") iniDesenhar();
  else if (pedidos && pedidos.kpi) $("cont-env").textContent = pedidos.kpi.faltam;
}
function desenharPedidos() {
  const d = pedidos;
  if (!d) return;
  if (d.carregando && !d.hoje) {
    $("sub-titulo").textContent = d.bl ? "Buscando os pedidos no BaseLinker..." : "BaseLinker desativado (precisa do token).";
    cabecalho([["", "chk"], ["Canal"], ["Pedido"], ["Peça"], ["Cliente"], ["Status"], ["Vídeo"]]);
    $("t-hoje").replaceChildren();
    $("vazio-hoje").hidden = false;
    $("vazio-hoje").textContent = d.bl ? "Buscando os pedidos no BaseLinker..." : "BaseLinker desativado (precisa do token).";
    return;
  }
  const k = d.kpi;
  $("k-hoje").textContent = k.hoje; $("k-grav").textContent = k.grav; $("k-faltam").textContent = k.faltam;
  $("k-nf").textContent = k.nf; $("k-bloq").textContent = k.bloq;
  $("cont-env").textContent = k.faltam;
  const hoje = new Date();
  $("sub-titulo").textContent = hoje.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })
    + (d.atualizado ? ` · atualizado ${d.atualizado}` : "") + (d.carregando ? " · atualizando..." : "")
    + (d.erro ? " · ⚠ " + d.erro : "");
  $("n-hoje").textContent = d.hoje.length;
  $("n-outros").textContent = d.extras.reduce((n, g) => n + g.itens.length, 0);
  cabecalho([["", "chk"], ["Canal"], ["Pedido"], ["Peça"], ["Cliente"], ["Status"], ["Vídeo"]]);
  $("t-hoje").replaceChildren(...filtrar(d.hoje, camposPed).map((p) => linhaPedido(p, true)));
  $("vazio-hoje").hidden = d.hoje.length > 0;
  $("vazio-hoje").textContent = "Nenhum pedido para hoje.";
  $("grupos-outros").replaceChildren(...d.extras.map((g) => {
    const tbody = el("tbody", {}, ...g.itens.map((p) => linhaPedido(p, false)));
    return el("section", { class: "caixa grupo" },
      el("h3", {}, `${g.nome}  (${g.itens.length})`),
      el("table", {}, el("thead", {}, el("tr", {}, ...["Canal", "Pedido", "Peça", "Cliente", "Status", "Vídeo"].map((t) => el("th", {}, t)))), tbody));
  }));
  if (!d.extras.length) $("grupos-outros").append(el("p", { class: "vazio" }, "Nada pendente nem para os próximos dias."));
}

async function carregarEnviados() {
  const d = await api.enviados();
  $("n-enviados").textContent = d.itens.length;
  $("t-enviados").replaceChildren(...d.itens.map((p) => linhaPedido(p, false)));
  $("vazio-enviados").hidden = d.itens.length > 0;
  $("vazio-enviados").textContent = d.erro ? "⚠ " + d.erro : "Nenhum pedido enviado hoje ainda.";
}

// ---------------------------------------------------------------- devoluções
async function carregarDev() {
  try { devs = await api.devolucoes(); } catch (e) { return; }
  $("cont-dev").textContent = devs.sem_video;
  if (secao === "dev") desenharDev();
  if (telaAtual === "ini") iniDesenhar();
}
function desenharDev() {
  const d = devs;
  if (!d) return;
  $("kd-total").textContent = d.itens.length; $("kd-sem").textContent = d.sem_video;
  $("kd-vence").textContent = d.vencendo; $("kd-agrupar").textContent = d.agrupar;
  $("n-hoje").textContent = d.itens.length;
  $("sub-titulo").textContent = "Devoluções do Mercado Livre (Urgentes e Próximas a serem atendidas)"
    + (d.agrupar ? ` · 🔗 ${d.agrupar} para aprovar: clique na linha` : "");
  cabecalho([["Prazo ML"], ["Pedido"], ["Peça / cliente"], ["Motivo / situação"], ["Vídeo"]]);
  $("t-hoje").replaceChildren(...filtrar(d.itens, camposDev).map(linhaDev));
  $("vazio-hoje").hidden = d.itens.length > 0;
  $("vazio-hoje").textContent = "Nenhuma devolução do Mercado Livre ainda. Aperte 🔄 Ler devoluções do ML ou 📋 Colar.";
}

// ---------------------------------------------------------------- janelas (modal)
function abrirModal(chave, ...filhos) {
  modalAberto = chave;
  $("janela").replaceChildren(...filhos.filter((f) => f !== null && f !== undefined));
  $("modal").hidden = false;
  const f = $("janela").querySelector("input, textarea");
  if (f) setTimeout(() => f.focus(), 50);
}
function fecharModal() {
  modalAberto = "";
  $("modal").hidden = true;
  $("janela").replaceChildren();
  if (aba === "hoje") $("bipe").focus();
}

function abrirAgrupar(x) {
  const atual = x.sugestao ? { id: x.sugestao, peca: x.sug_peca, cliente: x.sug_cliente }
    : (x.id !== x.venda ? { id: x.id, peca: x.peca, cliente: x.cliente } : null);
  const ent = el("input", { placeholder: "nº do pedido certo no BaseLinker" });
  const erro = el("p", { class: "msg erro" });
  const salvar = async (oid) => { await api.dev_agrupar(x.venda, oid); fecharModal(); carregarDev(); };
  const alterar = async () => {
    const n = ent.value.trim();
    if (!n) { erro.textContent = "Digite o nº do pedido."; return; }
    const achado = await api.dev_pedido_aberto(n);
    if (!achado && !confirm(`O pedido ${n} não está nas devoluções em aberto do BaseLinker.\nAgrupar mesmo assim?`)) return;
    salvar(achado || n);
  };
  ent.addEventListener("keydown", (e) => { if (e.key === "Enter") alterar(); });
  // ... ou procurar pelo nome do cliente ou SKU
  const busca = el("input", { placeholder: "nome do cliente ou SKU (ex.: renato, 00005907)" });
  const res = el("div", { class: "rolagem-modal", hidden: "" });
  const procurar = async () => {
    const t = busca.value.trim();
    if (!t) { erro.textContent = "Digite o nome do cliente ou o SKU."; return; }
    const lista = await api.dev_procurar(t);
    if (!lista.length) { erro.textContent = `Nada em aberto no BaseLinker com "${t}".`; res.hidden = true; return; }
    erro.textContent = "";
    res.hidden = false;
    res.replaceChildren(el("table", {}, el("thead", {}, el("tr", {}, ...["Cliente", "Produto", "SKU", "Pedido"].map((h) => el("th", {}, h)))),
      el("tbody", {}, ...lista.map((r) => el("tr", { class: "clicavel", title: "Clique para agrupar com este pedido",
        onclick: () => { if (confirm(`Agrupar a venda ${x.venda} com o pedido ${r.order_id}?\n\n${r.produto}\nCliente: ${r.cliente}`)) salvar(r.order_id); } },
        el("td", {}, r.cliente), el("td", { class: "peca" }, r.produto), el("td", {}, r.sku), el("td", { class: "ped" }, r.order_id))))));
  };
  busca.addEventListener("keydown", (e) => { if (e.key === "Enter") procurar(); });
  abrirModal("agrupar",
    el("h2", {}, "Agrupar devolução"),
    el("span", { class: "rotulo" }, "Mercado Livre"),
    el("p", {}, `Venda ${x.venda}`, el("br"), `${x.peca || "—"} · SKU ${x.sku || "—"}`, el("br"), `Cliente: ${x.cliente || "—"}`),
    el("span", { class: "rotulo" + (x.sugestao ? " ouro" : "") }, "Pedido no BaseLinker" + (x.sugestao ? " (sugerido)" : "")),
    el("p", {}, atual ? `Pedido ${atual.id}` : "Nenhum (só os dados do ML)", atual ? el("br") : null,
      atual ? `${atual.peca || ""}` : null, atual ? el("br") : null, atual ? `Cliente: ${atual.cliente || "—"}` : null),
    el("label", { class: "rotulo" }, "Para ALTERAR, digite o nº do pedido certo:"), ent,
    el("label", { class: "rotulo" }, "Ou PROCURE pelo nome do cliente ou SKU:"),
    el("div", { class: "linha" }, busca, el("button", { class: "btn secundario", onclick: procurar }, "🔎 Procurar")),
    res, erro,
    el("div", { class: "botoes" },
      atual ? el("button", { class: "btn verde-btn", onclick: () => salvar(atual.id) }, "✔ OK, agrupar") : null,
      el("button", { class: "btn secundario", onclick: alterar }, "✏ Alterar"),
      el("button", { class: "btn secundario", onclick: () => salvar("") }, "✖ Não agrupar"),
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")));
}

// agrupar um vídeo de ENVIO com o pedido (procura por cliente, SKU, peça ou nº)
async function abrirAgruparEnvio(rel, pend) {
  const chave = pend ? `pend|envio|${rel}` : `agrenv|${rel}`;
  const fechar = () => { if (pend) api.env_pular(); fecharModal(); };
  const busca = el("input", { placeholder: "procure pelo cliente, SKU, peça ou nº do pedido" });
  const info = el("p", { class: "mudo" }, "Buscando os pedidos no BaseLinker...");
  const tb = el("tbody");
  const caixa = el("div", { class: "rolagem-modal alta" }, el("table", {}, el("thead", {}, el("tr", {},
    ...["Vídeo", "Canal", "Vendeu", "Pedido", "Cliente", "SKU", "Peça"].map((h) => el("th", {}, h)))), tb));
  abrirModal(chave, el("h2", { class: "ouro" }, "🎥 Agrupar o vídeo de ENVIO com qual pedido?"), info, busca, caixa,
    el("div", { class: "botoes" }, el("button", { class: "btn secundario", onclick: fechar }, pend ? "Pular" : "Fechar")));
  const d = await api.env_pedidos(rel);
  if (modalAberto !== chave) return;
  info.textContent = `Código lido: ${d.codigo} · vídeo de ${d.dia} · ${d.itens.length} pedido(s). Os que ainda não têm vídeo aparecem primeiro.`
    + (d.erro ? " ⚠ " + d.erro : "");
  const desenhar = () => {
    const termos = semAcento(busca.value).split(/\s+/).filter(Boolean);
    const lista = d.itens.filter((p) => { const t = semAcento([p.id, p.cliente, p.peca, p.sku, p.caixa, ...p.chaves].join(" ")); return termos.every((x) => t.includes(x)); });
    tb.replaceChildren(...lista.slice(0, 300).map((p) => el("tr", { class: "clicavel" + (p.combina ? " alvo" : ""), title: "Clique para agrupar",
      onclick: async () => {
        if (!confirm(`Agrupar o vídeo com o pedido ${p.id}?\n\n${p.peca}\nCliente: ${p.cliente}`)) return;
        const r = await api.env_agrupar(rel, p.id);
        if (r.ok) { fecharModal(); aviso("🔗 " + r.msg); if (aba === "videos") carregarVideos(); carregarPedidos(); }
      } },
      el("td", {}, p.video ? "✅" : "⏳"), el("td", {}, etiqueta(p)), el("td", {}, p.hora), el("td", { class: "ped" }, p.id),
      el("td", { class: "cli" }, p.cliente), el("td", {}, p.sku), el("td", { class: "peca" }, p.peca))));
  };
  busca.addEventListener("input", desenhar);
  desenhar();
}

// ---------------------------------------------------------------- atualização automática (GitHub)
let atuAuto = null;
function atualizarSozinho(versao) {
  // versão nova: instala sozinha. Gravando: espera terminar (olha a cada 20 s). Antes, 15 s de aviso.
  if (atuAuto) return;
  const tentar = () => {
    if (["gravando", "parando"].includes(estadoAnt)) { atuAuto = setTimeout(tentar, 20000); return; }
    aviso(`⬆ Nova versão ${versao}: o app vai atualizar sozinho em 15 segundos (fecha e abre de novo).`);
    atuAuto = setTimeout(async () => {
      if (["gravando", "parando"].includes(estadoAnt)) { atuAuto = setTimeout(tentar, 20000); return; }
      const r = await api.instalar_atualizacao();
      if (!r.ok) { aviso(r.msg); atuAuto = null; }
    }, 15000);
  };
  tentar();
}
async function perguntarAtualizar(versao, notas, auto) {
  const b = $("btn-atualizacao");
  b.textContent = `⬆ Nova versão ${versao}`; b.classList.add("tem-nova");
  if (auto) { atualizarSozinho(versao); return; }
  if (["gravando", "parando"].includes(estadoAnt)) return; // o botão fica verde: atualiza depois
  if (!confirm(`⬆ Nova versão ${versao} disponível.\n\nNovidades:\n${(notas || "(sem descrição)").slice(0, 600)}\n\n`
    + "Atualizar agora? O app fecha, atualiza e abre sozinho (cerca de 1 minuto).\nOs vídeos, o token (config.ini) e os logins NÃO são alterados.")) return;
  const r = await api.instalar_atualizacao();
  if (!r.ok) aviso(r.msg);
}
async function verificarAtualizacao() {
  const b = $("btn-atualizacao");
  b.disabled = true; b.textContent = "verificando...";
  const r = await api.verificar_atualizacao();
  b.disabled = false;
  if (!r.ok) { b.textContent = "🔄 Atualização"; aviso(r.msg); return; }
  if (!r.nova) { b.textContent = `🔄 Atualização (${r.versao})`; aviso(`✅ Você já está na versão mais nova (${r.versao}).`); return; }
  perguntarAtualizar(r.nova, r.notas);
}

function abrirColar() {
  const caixa = el("textarea", { rows: 16, placeholder: "Cole aqui (Ctrl+V) a página Pós-venda > Devoluções do ML" });
  const erro = el("p", { class: "msg erro" });
  const ler = async () => {
    const r = await api.dev_colar(caixa.value);
    if (!r.ok) { erro.textContent = r.msg; return; }
    fecharModal(); aviso(`📋 ${r.n} devolução(ões) lidas e salvas.`); carregarDev();
  };
  abrirModal("colar",
    el("h2", {}, "Colar devoluções do Mercado Livre"),
    el("ol", {},
      el("li", {}, "No ML abra Pós-venda > Devoluções e clique no quadro \"Urgentes\" ou \"Próximas a serem atendidas\" (de cada conta)."),
      el("li", {}, "Aperte Ctrl+A e Ctrl+C na página e cole aqui (Ctrl+V). Pode colar várias páginas juntas."),
      el("li", {}, "Clique LER E SALVAR: as devoluções ficam guardadas com o prazo de cada uma.")),
    caixa, erro,
    el("div", { class: "botoes" },
      el("button", { class: "btn verde-btn", onclick: ler }, "LER E SALVAR"),
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")));
}

// 🔎 CONFERIR ML (envios): colar a página de vendas do painel do ML
function abrirConferir() {
  const caixa = el("textarea", { rows: 16, placeholder: "Cole aqui (Ctrl+V) a página de vendas do painel do Mercado Livre" });
  const erro = el("p", { class: "msg erro" });
  const conferir = async () => {
    const r = await api.env_conferir(caixa.value);
    if (!r.ok) { erro.textContent = r.msg; return; }
    fecharModal(); aviso("🔎 Conferindo com o ML... o resumo aparece quando terminar.");
  };
  abrirModal("conferir",
    el("h2", { class: "ouro" }, "🔎 Conferir com o Mercado Livre"),
    el("ol", {},
      el("li", {}, "No ML abra o painel de vendas (envios) de cada conta: Mercado Livre e ML - NAVA 2."),
      el("li", {}, "Ctrl+A e Ctrl+C na página e cole aqui (Ctrl+V). Pode colar as duas contas juntas."),
      el("li", {}, "O app usa a data de envio que o ML mostra, marca as reclamações (NÃO ENVIAR) e busca no BaseLinker o que faltar.")),
    caixa, erro,
    el("div", { class: "botoes" },
      el("button", { class: "btn verde-btn", onclick: conferir }, "🔎 CONFERIR"),
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")));
}
// resumo do que mudou no envio de hoje (igual ao clássico)
function mostrarConferencia(r) {
  if (modalAberto) return;
  const dif = r.depois - r.antes;
  abrirModal("conf-res",
    el("span", { class: "rotulo ouro" }, "Resultado da conferência com o ML"),
    el("h2", {}, `Envio de hoje: ${r.antes} → ${r.depois}` + (dif ? `  (${dif > 0 ? "+" : ""}${dif})` : "  (sem mudança)")),
    el("p", { class: "mudo" }, `Li ${r.lidas} venda(s) do Mercado Livre.`),
    ...(r.secoes.length ? r.secoes.map((s) => el("div", {},
      el("p", { class: "msg " + s.tipo, style: "font-weight:600;margin-top:10px" }, `${s.titulo} (${s.n})`),
      el("ul", { class: "prods" }, ...s.itens.map((i) => el("li", {}, i))))) : [el("p", { class: "msg ok" }, "✅ Tudo certo: nada mudou no envio de hoje.")]),
    el("div", { class: "botoes" }, el("button", { class: "btn verde-btn", onclick: fecharModal }, "OK")));
}

// Motivo/Estado escolhidos na janela do estoque, por vídeo (rel): não se perdem quando a janela redesenha
const escolhaDev = {};

// janelas que o Python pede depois de gravar uma devolução (estoque / SKU)
function janelaPendente(p) {
  if (!p) { if (modalAberto.startsWith("pend|")) fecharModal(); return; }
  const chave = `pend|${p.tipo}|${p.rel}|${p.produtos ? "p" : ""}|${p.res ? p.res.length : "-"}|${p.msg}|${p.erro}`;
  if (chave === modalAberto) return;
  if (modalAberto && !modalAberto.startsWith("pend|")) return; // outra janela aberta: espera fechar
  if (p.tipo === "envio") {
    if (modalAberto !== `pend|envio|${p.rel}`) abrirAgruparEnvio(p.rel, true);
    return;
  }
  if (p.tipo === "estoque") {
    const lista = p.produtos === null ? el("p", { class: "mudo" }, "Consultando produtos e estoque no BaseLinker...")
      : p.erro ? el("p", { class: "msg erro" }, "❌ Não foi possível consultar o estoque: " + p.erro)
      : !p.produtos.length ? el("p", { class: "msg alerta" }, "Nenhum produto encontrado neste pedido.")
      : el("ul", { class: "prods" }, ...p.produtos.map((it) => el("li", {}, `${it.qtd}x ${it.nome}`, el("br"),
          el("small", {}, `SKU ${it.sku} — ` + (it.erro ? "⚠ " + it.erro : `estoque atual: ${it.atual} → ficará ${it.atual + it.qtd}`)))));
    const pode = p.produtos && p.produtos.some((it) => !it.erro);
    // Motivo e Estado da peça: vão para a planilha VENDAS (colunas I e M); a escolha sobrevive ao redesenho
    const esc = escolhaDev[p.rel] || (escolhaDev[p.rel] = { motivo: p.motivo || "", estado: p.estado || "" });
    const grupo = (rot, campo, opcoes) => {
      const caixa = el("div", { class: "esc-dev" });
      const desenhar = () => caixa.replaceChildren(el("span", { class: "rotulo" }, rot),
        el("div", { class: "chips" }, ...opcoes.map((o) => chip(o, esc[campo] === o, () => { esc[campo] = esc[campo] === o ? "" : o; desenhar(); }))));
      desenhar();
      return caixa;
    };
    const listas = p.listas || { motivo: [], estado: [] };
    const responder = (somar) => api.estoque(somar, esc.motivo, esc.estado);
    const sim = el("button", { class: "btn verde-btn grande" }, "✔ SIM, SOMAR NO ESTOQUE");
    sim.disabled = !pode;
    sim.addEventListener("click", async () => { sim.disabled = true; sim.textContent = "SOMANDO..."; await responder(true); });
    abrirModal(chave,
      el("h2", { class: "ouro" }, "DEVOLVER AO ESTOQUE?"),
      el("p", { class: "mudo" }, `Pedido ${p.oid}` + (p.cliente ? ` · ${p.cliente}` : "")),
      p.ja ? el("p", { class: "msg alerta" }, `⚠ ATENÇÃO: este pedido JÁ foi devolvido ao estoque antes (${p.ja}). Só confirme se voltou outra unidade.`) : null,
      listas.motivo.length ? grupo("Motivo da devolução", "motivo", listas.motivo) : null,
      listas.estado.length ? grupo("Estado da peça", "estado", listas.estado) : null,
      lista, p.msg ? el("p", { class: "msg erro" }, p.msg) : null,
      el("div", { class: "botoes" }, sim, el("button", { class: "btn secundario grande", onclick: () => responder(false) }, "✖ NÃO")));
  } else if (p.tipo === "sku") {
    const ent = el("input", { placeholder: "SKU do produto ou nome do cliente" });
    const buscar = async () => { if (ent.value.trim()) { btn.disabled = true; btn.textContent = "BUSCANDO..."; await api.sku_buscar(ent.value.trim()); } };
    const btn = el("button", { class: "btn verde-btn", onclick: buscar }, "BUSCAR");
    ent.addEventListener("keydown", (e) => { if (e.key === "Enter") buscar(); });
    const res = (p.res || []).map((r) => el("tr", { class: "clicavel", title: "Clique para finalizar esta devolução",
      onclick: async () => { if (confirm(`Finalizar a devolução de ${r.cliente} (pedido ${r.order_id})?`)) await api.sku_finalizar(r.order_id); } },
      el("td", {}, r.cliente), el("td", {}, r.data), el("td", { class: "peca" }, r.produto), el("td", {}, r.sku), el("td", {}, r.situacao),
      el("td", {}, r.venda || `pedido ${r.order_id}`)));
    abrirModal(chave,
      el("h2", { class: "vermelho" }, "Etiqueta não encontrada no BaseLinker"),
      el("p", {}, `O vídeo da devolução foi salvo (código ${p.codigo}). Para finalizar no BaseLinker, procure pelo SKU ou pelo nome do cliente:`),
      el("div", { class: "linha" }, ent, btn),
      p.msg ? el("p", { class: "msg " + (p.msg.startsWith("❌") ? "erro" : "") }, p.msg) : null,
      res.length ? el("div", { class: "rolagem-modal" }, el("table", {}, el("thead", {}, el("tr", {},
        ...["Cliente", "Data", "Produto", "SKU", "Situação", "Venda"].map((t) => el("th", {}, t)))), el("tbody", {}, ...res))) : null,
      el("div", { class: "botoes" }, el("button", { class: "btn secundario", onclick: () => api.sku_fechar() }, "Deixar pendente e fechar")));
  }
}

async function carregarVideos() {
  const todos = !!carregarVideos.pedido; // 🔎 Ver envio e devolução deste pedido
  const d = await api.videos(todos ? carregarVideos.pedido : $("busca-videos").value, todos ? "todos" : secao);
  $("total-videos").textContent = todos
    ? `Pedido ${carregarVideos.pedido}: ${d.total} vídeo(s)` + (["env", "dev"].every((t) => d.itens.some((v) => v.tipo === t)) ? " · ENVIO e DEVOLUÇÃO" : " · " + ["env", "dev"].filter((t) => !d.itens.some((v) => v.tipo === t)).map((t) => "sem vídeo de " + (t === "env" ? "ENVIO" : "DEVOLUÇÃO")).join(", "))
    : `${d.total} vídeo(s)`;
  $("t-videos").replaceChildren(...d.itens.map((v) => el("tr", { ondblclick: () => api.abrir_video(v.rel), title: "2 cliques: abrir o vídeo",
      oncontextmenu: (e) => { e.preventDefault(); menuPop(e, acoesVideo(v)); } },
    el("td", {}, (todos ? (v.tipo === "dev" ? "↩ " : "📦 ") : "") + v.data.split("-").reverse().join("/")), el("td", {}, v.hora), el("td", { class: "ped" }, v.codigo),
    el("td", {}, v.pedido || ""), el("td", { class: "cli" }, v.cliente || ""), el("td", {}, (v.origem === "telegram" ? "📱 " : "") + (v.usuario || "")),
    el("td", {}, v.duracao ? `${Math.round(v.duracao)} s` : ""),
    secao === "dev" ? el("td", {}, v.bl || "—") : null,
    el("td", { class: "acoes" },
      el("span", { class: "rot", title: v.tg === "ok" ? "Já está no grupo do Telegram" : "Ainda não foi para o Telegram" }, v.tg === "ok" ? "☁" : "⏳"),
      v.tipo === "env" ? el("button", { class: "btn " + (v.pedido ? "secundario" : "verde-btn"), title: "Agrupar este vídeo com o pedido (procura por cliente ou SKU)",
        onclick: (e) => { e.stopPropagation(); abrirAgruparEnvio(v.rel, false); } }, v.pedido ? "🔗 Trocar" : "🔗 Agrupar") : null,
      el("button", { class: "btn secundario", title: "Montar imagens com prints do vídeo (o Mercado Livre não aceita vídeo)", onclick: (e) => { e.stopPropagation(); abrirFotosML(v); } }, "📸 Fotos"),
      el("button", { class: "btn secundario", onclick: () => api.abrir_pasta(v.rel) }, "Pasta"),
      el("button", { class: "btn-mais", "aria-label": "Mais ações", onclick: (e) => menuPop(e, acoesVideo(v)) }, "⋯")))));
}

// ---------------------------------------------------------------- câmera / gravação
const doisDig = (n) => String(n).padStart(2, "0");
async function atualizarEstado() {
  let s;
  try { s = await api.estado(); } catch (e) { return; }
  const grav = s.estado === "gravando" || s.estado === "parando";
  const nomeTipo = (s.tipo || secao) === "dev" ? "DEVOLUÇÃO" : "ENVIO";
  $("rec").hidden = !grav;
  $("rec-tempo").textContent = `${doisDig(Math.floor(s.segundos / 60))}:${doisDig(s.segundos % 60)}`;
  $("video-box").classList.toggle("gravando", grav);
  const est = $("estado");
  est.className = "estado " + (grav ? "gravando" : s.estado === "salvo" ? "salvo" : "aguardando");
  est.textContent = s.estado === "gravando" ? `● GRAVANDO ${nomeTipo} ${doisDig(Math.floor(s.segundos / 60))}:${doisDig(s.segundos % 60)} · ${s.codigo}`
    : s.estado === "parando" ? "Salvando o vídeo..."
    : s.estado === "salvo" ? `✅ Salvo · ${s.ultimo ? s.ultimo.codigo : ""}` : "Aguardando leitura do código...";
  // faixa grande "ENVIO SALVO / DEVOLUÇÃO SALVA" (como no clássico) enquanto dura o "salvo" (8 s)
  const fs = $("faixa-salvo"), u = s.ultimo;
  fs.hidden = !(s.estado === "salvo" && u);
  // 🎆 terminou uma gravação: parabéns na tela inteira com fogos (5 s), só 1 vez por vídeo
  // ao abrir o app só guarda o último vídeo (não comemora o que já estava salvo); daí em diante, todo vídeo novo comemora
  if (festa.ultimo === undefined) festa.ultimo = (u && u.codigo) || null;
  if (s.estado === "salvo" && u && u.codigo && festa.ultimo !== u.codigo) {
    festa.ultimo = u.codigo;
    festa((s.tipo || secao) === "dev" ? "DEVOLUÇÃO SALVA" : "ENVIO SALVO", u.pedido ? `pedido ${u.pedido}` : u.codigo);
  }
  if (!fs.hidden) {
    $("faixa-salvo-txt").textContent = secao === "dev" ? "DEVOLUÇÃO SALVA" : "ENVIO SALVO";
    $("faixa-salvo-det").textContent = [u.pedido ? `pedido ${u.pedido}` : "", u.codigo, u.duracao ? `${Math.round(u.duracao)} s` : ""].filter(Boolean).join(" · ");
  }
  $("btn-gravar").hidden = grav;
  $("btn-finalizar").hidden = s.estado !== "gravando";
  $("btn-cancelar").hidden = s.estado !== "gravando";
  $("btn-excluir").hidden = s.estado !== "salvo";
  $("bipe").disabled = grav;
  const m = $("msg");
  m.textContent = s.msg || ""; m.className = "msg " + (s.msg_tipo || "");
  const bl = $("bl-msg");
  bl.hidden = secao !== "dev" || !s.bl_msg;
  bl.textContent = s.bl_msg || "";
  bl.className = "msg bl " + (s.bl_msg.startsWith("❌") ? "erro" : s.bl_msg.startsWith("✅") || s.bl_msg.startsWith("📦") ? "ok" : "");
  $("kd-bl").textContent = !s.bl_msg ? "–" : s.bl_msg.includes("conectado") ? "✓ conectado" : s.bl_msg.startsWith("BaseLinker:") ? "…" : "ok";
  $("kd-bl-sub").textContent = s.bl_msg.includes("conectado") ? s.bl_msg.replace(/^BaseLinker conectado ✓ /, "") : "";
  $("video-erro").hidden = !s.camera_erro;
  $("video-erro").textContent = s.camera_erro;
  $("cam-status").textContent = s.camera_erro ? "sem câmera" : s.camera !== null ? `Câmera ${s.camera} pronta` : "procurando...";
  $("cam-status").className = "ponto" + (s.camera_erro ? "" : " ok");
  // leitura do ML (devoluções e envios usam o mesmo navegador: um de cada vez)
  const lm = $("btn-ler-dev");
  lm.disabled = s.ml_lendo;
  lm.textContent = s.ml_lendo ? "lendo o ML..." : "🔄 Ler devoluções do ML";
  const le = $("btn-ler-env");
  le.disabled = s.ml_lendo || s.conf_rodando;
  le.textContent = s.ml_lendo ? "lendo o ML..." : s.conf_rodando ? "conferindo..." : "🔄 Ler do ML";
  $("btn-conferir").disabled = s.ml_lendo || s.conf_rodando;
  $("ml-msg").hidden = !s.ml_msg;
  $("ml-msg").textContent = s.ml_msg || "";
  if (s.conf_res && s.conf_res.id !== atualizarEstado.confId) {
    if (atualizarEstado.confId !== undefined && !s.conf_res.auto) mostrarConferencia(s.conf_res);
    atualizarEstado.confId = s.conf_res.id;
    carregarPedidos();
  } else if (atualizarEstado.confId === undefined) atualizarEstado.confId = s.conf_res ? s.conf_res.id : null;
  if (atualizarEstado.lendo && !s.ml_lendo) carregarDev();
  atualizarEstado.lendo = s.ml_lendo;
  // câmeras
  const sel = $("sel-camera");
  const ops = (s.cameras || []).map(String).join(",");
  if (sel.dataset.ops !== ops) {
    sel.dataset.ops = ops;
    sel.replaceChildren(...(s.cameras || []).map((i) => el("option", { value: i }, `Câmera ${i}`)));
  }
  if (s.camera !== null && document.activeElement !== sel) sel.value = s.camera;
  // pedido achado
  const a = s.alvo, box = $("achado");
  if (a) {
    box.hidden = false;
    box.classList.toggle("nao", !a.id);
    const dev = !!a.venda;
    $("achado-tit").textContent = a.id ? (dev ? "DEVOLUÇÃO ENCONTRADA" : "PEDIDO ENCONTRADO") : (secao === "dev" ? "NÃO ESTÁ NA LISTA DO ML" : "NÃO ESTÁ NA FILA DE HOJE");
    $("achado-peca").textContent = a.id ? `${a.id} · ${a.peca}` : `Código ${a.codigo}`;
    $("achado-det").textContent = !a.id ? (secao === "dev" ? "A gravação segue normal e o app procura no BaseLinker ao salvar."
        : "Pode ser de outro dia ou de outro status. A gravação segue normal.")
      : dev ? `Cliente: ${a.cliente || "—"}\nPrazo ML: ${a.prazo}${a.prazo_sub ? " · " + a.prazo_sub : ""}` + (a.video ? "\n✅ Vídeo de devolução gravado" + (a.video_quando ? " · " + a.video_quando : "") : "")
      : `Cliente: ${a.cliente}\nSKU ${a.sku}` + (a.video ? "\n✅ Vídeo de envio gravado" + (a.video_quando ? " · " + a.video_quando : "") : "");
  } else box.hidden = true;
  // começou a gravar com outra tela aberta (ex.: Visão geral): mostra a tela de gravar daquele tipo
  if (grav && (telaAtual || aba !== "hoje")) trocarSecao(s.tipo === "dev" ? "dev" : s.tipo === "env" ? "env" : secao, true);
  // gravando: câmera expande (e aparece mesmo se estava minimizada); depois volta como estava
  const vh = $("v-hoje");
  if (grav && !vh.classList.contains("expandida")) {
    vh.classList.add("expandida");
    $("painel-camera").hidden = false; $("camera-mini").hidden = true;
  } else if (!grav && vh.classList.contains("expandida")) {
    vh.classList.remove("expandida");
    minimizar(localStorage.getItem("camera_min") === "1");
  }
  const mini = $("camera-mini");
  mini.classList.toggle("gravando", grav);
  $("mini-estado").textContent = grav ? `● GRAVANDO ${doisDig(Math.floor(s.segundos / 60))}:${doisDig(s.segundos % 60)}` : s.estado === "salvo" ? "✅ Salvo" : "Câmera";
  if (estadoAnt && estadoAnt !== s.estado && (s.estado === "salvo" || s.estado === "aguardando")) {
    carregarPedidos(); carregarDev();
    if (s.estado === "aguardando" && document.activeElement !== $("busca") && !modalAberto) $("bipe").focus();
  }
  estadoAnt = s.estado;
  janelaPendente(s.pend);
  if (s.atu_msg && s.atu_msg !== atualizarEstado.atu) { atualizarEstado.atu = s.atu_msg; aviso(s.atu_msg); }
  for (const ev of s.eventos || []) {
    if (ev.tipo === "atualizacao") perguntarAtualizar(ev.versao, ev.notas, true);
    if (ev.tipo === "telegram") toast("📱 TELEGRAM", ev.texto, "#229ED9", 12);
    if (ev.tipo === "venda" && avisosLigados.venda) toast(`🛒 VENDA NOVA · +${ev.n} envio(s)`, ev.itens.join("\n") + (ev.n > 4 ? `\n... e mais ${ev.n - 4}` : "")
      + `\n\nA ENVIAR hoje: ${ev.total} pedido(s)`);
  }
}

function minimizar(sim) {
  $("painel-camera").hidden = sim;
  $("camera-mini").hidden = !sim;
  $("v-hoje").classList.toggle("com-camera", !sim);
  $("v-hoje").classList.toggle("sem-camera", sim);
  localStorage.setItem("camera_min", sim ? "1" : "0");
}

async function enviarCodigo() {
  const v = $("bipe").value.trim();
  if (!v) { $("bipe").focus(); aviso("Bipe a etiqueta ou digite o código."); return; }
  $("bipe").value = "";
  await api.codigo(v);
  atualizarEstado();
}

// ---------------------------------------------------------------- seções, abas e eventos
function trocarSecao(nome, forcar = false) {
  if (!forcar && ["gravando", "parando"].includes(estadoAnt)) { aviso("Termine a gravação antes de trocar."); return; }
  if (!["env", "dev"].includes(nome)) { abrirTela(nome); return; }
  fecharTelas();
  secao = nome;
  document.body.dataset.secao = nome; // REGRA: envio verde, devolução amarelo
  $("topo-tela").textContent = nome === "dev" ? "Devolução" : "Envio";
  document.querySelectorAll(".item[data-secao]").forEach((b) => b.classList.toggle("ativo", b.dataset.secao === nome));
  embaralhar(document.querySelector(".titulo h1"), nome === "dev" ? "Devoluções" : "Envios");
  $("cam-titulo").textContent = nome === "dev" ? "Gravar devolução" : "Gravar envio";
  $("painel-camera").classList.toggle("dev", nome === "dev");
  $("kpis-env").hidden = nome === "dev";
  $("kpis-dev").hidden = nome !== "dev";
  $("corte").classList.toggle("esconde", nome === "dev");
  document.querySelectorAll(".so-env").forEach((e) => (e.hidden = nome !== "env"));
  document.querySelectorAll(".so-dev").forEach((e) => (e.hidden = nome !== "dev"));
  document.querySelector('.aba[data-aba="hoje"]').firstChild.textContent = nome === "dev" ? "Devoluções do ML " : "Hoje ";
  $("aba-videos").textContent = nome === "dev" ? "Vídeos de devolução" : "Vídeos de envio";
  $("busca").placeholder = nome === "dev" ? "venda, pedido, cliente, SKU ou peça" : "pedido, cliente, SKU ou peça";
  $("busca").value = "";
  trocarAba("hoje");
  nome === "dev" ? (carregarDev(), desenharDev()) : desenharPedidos();
}

function trocarAba(nome) {
  aba = nome;
  document.querySelectorAll(".aba").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === nome));
  for (const v of ["hoje", "outros", "enviados", "videos"]) $("v-" + v).hidden = v !== nome;
  api.tela(nome === "hoje" ? `${secao}_hoje` : `${secao}_${nome}`);
  if (nome === "enviados") carregarEnviados();
  if (nome === "videos") carregarVideos();
  $("camera-mini").hidden = !(nome === "hoje" && localStorage.getItem("camera_min") === "1");
}

function ligarEventos() {
  document.querySelectorAll(".aba").forEach((b) => b.addEventListener("click", () => trocarAba(b.dataset.aba)));
  document.querySelectorAll(".item[data-secao]").forEach((b) => b.addEventListener("click", () => trocarSecao(b.dataset.secao)));
  $("btn-atualizar").addEventListener("click", () => {
    api.atualizar(); aviso("Atualizando os pedidos do BaseLinker..."); setTimeout(carregarPedidos, 1500); carregarDev();
  });
  $("busca").addEventListener("input", () => (secao === "dev" ? desenharDev() : desenharPedidos()));
  $("busca-videos").addEventListener("input", () => { clearTimeout(carregarVideos.t); carregarVideos.t = setTimeout(carregarVideos, 250); });
  $("bipe").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); enviarCodigo(); } });
  $("btn-gravar").addEventListener("click", enviarCodigo);
  $("btn-finalizar").addEventListener("click", () => api.finalizar());
  $("btn-cancelar").addEventListener("click", () => api.cancelar());
  $("btn-excluir").addEventListener("click", async () => {
    if (confirm("Excluir o vídeo que acabou de gravar? (vai para a Lixeira)" + (secao === "dev" ? "\n\nO status no BaseLinker NÃO é desfeito." : ""))) {
      await api.excluir_ultimo(); carregarPedidos(); carregarDev();
    }
  });
  $("btn-min").addEventListener("click", () => minimizar(true));
  $("camera-mini").addEventListener("click", () => minimizar(false));
  $("sel-camera").addEventListener("change", (e) => api.trocar_camera(e.target.value));
  $("btn-enviado").addEventListener("click", async () => {
    const ids = [...marcados];
    if (!ids.length) return;
    if (!confirm(`Marcar ${ids.length} pedido(s) como ENVIADO hoje?\n\n${ids.slice(0, 6).join(", ")}${ids.length > 6 ? " ..." : ""}\n\n(Só no app: o BaseLinker NÃO muda.)`)) return;
    const r = await api.marcar_enviado(ids);
    marcados.clear(); $("btn-enviado").disabled = true;
    aviso(`✔ ${r.n} pedido(s) marcado(s) como ENVIADO.`);
    carregarPedidos();
  });
  $("btn-ler-dev").addEventListener("click", async () => {
    const r = await api.dev_ler_ml();
    if (!r.ok) aviso(r.msg);
  });
  $("btn-colar-dev").addEventListener("click", abrirColar);
  $("btn-plan-dev").addEventListener("click", async (e) => {
    const bt = e.currentTarget, txt = bt.textContent;
    bt.disabled = true; bt.textContent = "📊 sincronizando...";
    try { const r = await api.planilha_sincronizar(); aviso(r.msg); }
    finally { bt.disabled = false; bt.textContent = txt; }
  });
  $("btn-ler-env").addEventListener("click", async () => {
    const r = await api.env_ler_ml();
    if (!r.ok) aviso(r.msg);
  });
  $("btn-conferir").addEventListener("click", abrirConferir);
  $("btn-atualizacao").addEventListener("click", verificarAtualizacao);
  $("modal").addEventListener("click", (e) => { if (e.target === $("modal") && !modalAberto.startsWith("pend|")) fecharModal(); });
  // Espaço / F12 finaliza, Esc cancela (como no app clássico)
  document.addEventListener("keydown", (e) => {
    if (modalAberto) { if (e.key === "Escape" && !modalAberto.startsWith("pend|")) fecharModal(); return; }
    const digitando = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName) && !CAMPOS_COLETOR.includes(document.activeElement.id);
    if ((e.key === "F12" || (e.key === " " && !digitando)) && !$("btn-finalizar").hidden) { e.preventDefault(); api.finalizar(); }
    else if (e.key === "Escape" && !$("btn-cancelar").hidden) { e.preventDefault(); api.cancelar(); }
  });
  ligarLeitorGlobal();
}

// ---------------------------------------------------------------- leitor USB / coletor em qualquer tela (como no clássico)
// Igual ao app clássico: tudo que o coletor "digita" cai num campo (o de bipe, uma busca, ou o campo invisível
// #cap-leitor, que fica com o cursor quando nenhum campo está selecionado). Olhamos o TEXTO que entra no campo
// (evento "input"), não as teclas: funciona com qualquer modo do coletor (Alt+código, com/sem Enter ou Tab).
// Muitos caracteres entrando rápido = coletor -> tira do campo, vai para a tela de gravar e grava.
// Fica de fora só com uma janela aberta (ex.: bipar SKU nas etiquetas). Cada bipe mostra um aviso (diagnóstico).
const CAMPOS_COLETOR = ["bipe", "ini-bipe", "cap-leitor"];
function ligarLeitorGlobal() {
  const cap = $("cap-leitor");
  const rajadas = new Map(); // campo -> {base, inicio, ultimo, n, timer}
  const ehTexto = (a) => a && (["INPUT", "TEXTAREA"].includes(a.tagName) || a.isContentEditable);
  // sem campo de texto selecionado: o cursor fica no campo invisível (como o "entrada_usb" do clássico)
  setInterval(() => {
    const a = document.activeElement;
    if (!modalAberto && !ehTexto(a) && !(a && a.tagName === "SELECT")) cap.focus({ preventScroll: true });
  }, 300);

  const medir = (r, el) => {
    const codigo = String(el.value || "").slice(r.base).trim();
    const media = r.n > 1 ? (r.ultimo - r.inicio) / (r.n - 1) : 0;
    const coletorCampo = CAMPOS_COLETOR.includes(el.id);
    const minimo = coletorCampo ? 4 : 6;
    // 1 evento com vários caracteres de uma vez (colado pelo coletor) também conta
    const limite = coletorCampo ? 80 : 60; // ms por caractere: uma pessoa digita bem mais devagar
    const ehColetor = codigo.length >= minimo && (r.n === 1 ? codigo.length >= minimo : media <= limite);
    return { codigo, media, ehColetor, coletorCampo };
  };
  const finalizar = async (el, viaEnter) => {
    const r = rajadas.get(el);
    if (!r) return false;
    clearTimeout(r.timer); rajadas.delete(el);
    const { codigo, media, ehColetor, coletorCampo } = medir(r, el);
    const info = `${codigo.length} caractere(s) em ${((r.ultimo - r.inicio) / 1000).toFixed(2)} s` + (r.n > 1 ? ` (média ${Math.round(media)} ms)` : "");
    if (!ehColetor) {
      if (coletorCampo && codigo.length >= 6 && !viaEnter) aviso(`📟 Recebi ${info}: devagar demais para ser o coletor. Aperte Enter para gravar.`);
      if (el === cap) cap.value = "";
      return false;
    }
    if (modalAberto) return false;
    if (["gravando", "parando"].includes(estadoAnt)) { aviso(`📟 Coletor: ${info}, mas já está gravando.`); el.value = String(el.value).slice(0, r.base); return true; }
    el.value = String(el.value).slice(0, r.base); // tira do campo o que o coletor escreveu
    if (el !== cap && !CAMPOS_COLETOR.includes(el.id)) el.dispatchEvent(new Event("input", { bubbles: true }));
    const tipo = el.id === "ini-bipe" ? "env" : (secao === "dev" ? "dev" : "env");
    aviso(`📟 Coletor: ${info} → gravando ${tipo === "dev" ? "devolução" : "envio"}`);
    trocarSecao(tipo);
    $("bipe").value = codigo;
    await enviarCodigo();
    return true;
  };
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!e.isTrusted || modalAberto || !ehTexto(el)) return;
    if (el.dataset.semColetor) return; // busca do Estoque: bipar a etiqueta de SKU só procura (não grava)
    // colado com Ctrl+V / arrastado: é a pessoa, não o coletor (só os campos de bipar aceitam colar para gravar)
    if (/^insertFrom(Paste|Drop)/.test(e.inputType || "") && !CAMPOS_COLETOR.includes(el.id)) { rajadas.delete(el); return; }
    const agora = performance.now();
    let r = rajadas.get(el);
    const entrou = (e.data || "").length || 1;
    if (!r || agora - r.ultimo > 300) {
      if (r) clearTimeout(r.timer);
      r = { base: Math.max(0, String(el.value).length - entrou), inicio: agora, ultimo: agora, n: 0, timer: null };
      rajadas.set(el, r);
    }
    r.n += 1; r.ultimo = agora;
    clearTimeout(r.timer);
    r.timer = setTimeout(() => finalizar(el, false), 250); // coletor sem Enter: parou de digitar = fim do código
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== "Tab") return;
    const el = document.activeElement, r = el && rajadas.get(el);
    if (!r) return;
    if (medir(r, el).ehColetor) { e.preventDefault(); e.stopPropagation(); finalizar(el, true); } // o campo não recebe o Enter
    else { clearTimeout(r.timer); rajadas.delete(el); if (el === cap) cap.value = ""; }
  }, true);
}

// ---------------------------------------------------------------- cortes (relógio + avisos)
// próximo corte com contagem regressiva no topo (laranja nos últimos 15 min, vermelho nos últimos 5)
const CORTES_TOPO = [[14, 30, "vendas do Mercado Livre"], [15, 30, "postagem do Mercado Livre"], [17, 55, "Shopee"], [19, 0, "site e outros"]];
function corte() {
  const agora = new Date(), el2 = $("corte");
  el2.hidden = false;
  el2.className = "corte";
  if (agora.getDay() === 0 || agora.getDay() === 6) { el2.textContent = "sem corte hoje"; return; }
  for (const [h, m, nome] of CORTES_TOPO) {
    const c = new Date(agora); c.setHours(h, m, 0, 0);
    const s = Math.floor((c - agora) / 1000);
    if (s > 0) {
      const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      el2.textContent = `corte ${nome} ${doisDig(h)}:${doisDig(m)} em ${hh ? hh + "h" : ""}${doisDig(mm)}:${doisDig(ss)}`;
      if (s <= 300) el2.classList.add("urgente"); else if (s <= 900) el2.classList.add("perto");
      return;
    }
  }
  el2.textContent = "cortes de hoje encerrados";
}
function relogio() {
  const a = new Date();
  $("relogio").textContent = `${doisDig(a.getHours())}:${doisDig(a.getMinutes())}:${doisDig(a.getSeconds())}`;
  corte();
}
// título que embaralha as letras ao trocar de tela
function embaralhar(alvo, texto) {
  clearInterval(embaralhar.t);
  const L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let i = 0;
  embaralhar.t = setInterval(() => {
    i++;
    const pronto = Math.floor(i / 2);
    alvo.textContent = [...texto].map((c, k) => (k < pronto ? c : L[Math.floor(Math.random() * L.length)])).join("");
    if (pronto >= texto.length) clearInterval(embaralhar.t);
  }, 35);
}
// anel da meta do dia + faixa de avisos (só lê o que já foi carregado; não chama o Python)
function extras() {
  let ok = 0, total = 0;
  if (secao === "dev" && devs) { total = devs.itens.length; ok = total - devs.sem_video; }
  else if (pedidos && pedidos.kpi) { total = pedidos.kpi.hoje; ok = pedidos.kpi.grav; }
  // TARJA da Visão geral: o que importa agora, de envio, devolução, caixas e equipe
  const avisos = [];
  const agora = new Date();
  if (agora.getDay() !== 0 && agora.getDay() !== 6) {
    const prox = CORTES_TOPO.map(([h, m, nome]) => { const c = new Date(agora); c.setHours(h, m, 0, 0); return [c - agora, h, m, nome]; }).find((x) => x[0] > 0);
    if (prox) {
      const min = Math.floor(prox[0] / 60000);
      avisos.push(`próximo corte: ${prox[3]} às ${doisDig(prox[1])}:${doisDig(prox[2])} (em ${min >= 60 ? Math.floor(min / 60) + "h" + doisDig(min % 60) : min + " min"})`);
    } else avisos.push("cortes de hoje encerrados");
  }
  if (pedidos && pedidos.kpi) {
    const k = pedidos.kpi;
    const ml = (pedidos.hoje || []).filter((p) => !p.video && String(p.canal).startsWith("ML")).length;
    avisos.push(k.faltam ? `${k.faltam} envio(s) faltam gravar` + (ml ? ` (${ml} do Mercado Livre)` : "") : "todos os envios de hoje já têm vídeo ✔");
    if (k.bloq) avisos.push(`${k.bloq} NÃO ENVIAR: reclamação aberta`);
    if (k.nf) avisos.push(`${k.nf} com erro de NF: informar no ML`);
    const pend = (pedidos.extras || []).reduce((n, g) => n + g.itens.length, 0);
    if (pend) avisos.push(`${pend} pendente(s) e próximos dias`);
  }
  if (devs) {
    if (devs.vencendo) avisos.push(`${devs.vencendo} devolução(ões) vencem até amanhã`);
    if (devs.sem_video) avisos.push(`${devs.sem_video} devolução(ões) sem vídeo`);
    if (devs.agrupar) avisos.push(`${devs.agrupar} devolução(ões) para agrupar com o BaseLinker`);
  }
  if (vg) {
    const v = vg;
    avisos.push(`hoje: ${v.env_hoje} vídeo(s) de envio · ${v.dev_hoje} de devolução` + (v.media_env ? ` · média ${fmtSeg(v.media_env)} por envio` : ""));
    const rt = ritmo();
    if (rt) avisos.push(`ritmo: ${Math.round(rt.porHora)} envios por hora, ${rt.curto}` + (rt.antes ? "" : " ⚠ depois do corte das 15:30"));
    if (v.tg_pend) avisos.push(`${v.tg_pend} vídeo(s) de hoje ainda não foram ao Telegram`);
    if (v.bl_pend) avisos.push(`${v.bl_pend} devolução(ões) pendente(s) no BaseLinker`);
    if (v.caixas && v.caixas.zeradas) avisos.push(`${v.caixas.zeradas} peça(s) zeradas ainda com caixa`);
    if (v.caixas && v.caixas.vazias) avisos.push(`${v.caixas.vazias} caixa(s) vazia(s) para guardar peças`);
  }
  avisos.push("leitura automática do ML às 12:20 e 16:20");
  // rodapé: situação do BaseLinker (como a barra de status do clássico)
  if (pedidos) {
    const r = $("rod-bl");
    r.textContent = !pedidos.bl && pedidos.carregando ? "● BaseLinker: desativado (precisa do token)"
      : pedidos.erro ? "● BaseLinker: ⚠ " + String(pedidos.erro).slice(0, 80)
      : pedidos.carregando && !pedidos.hoje ? "● BaseLinker: conectando..."
      : "● BaseLinker: conectado" + (pedidos.atualizado ? ` · pedidos às ${pedidos.atualizado}` : "");
    r.className = "rod-bl " + (pedidos.erro || (!pedidos.bl && pedidos.carregando) ? "erro" : pedidos.hoje ? "ok" : "");
  }
  const C = 2 * Math.PI * 50;
  $("anel").style.strokeDasharray = `${(total ? ok / total : 0) * C} ${C}`;
  $("anel-num").textContent = total ? `${ok}/${total}` : "–";
  $("anel-leg").textContent = secao === "dev" ? "com vídeo" : "gravados";
  if (avisos.length) {
    const txt = avisos.join(" ✱ ");
    if ($("faixa").dataset.txt !== txt) {
      $("faixa").dataset.txt = txt;
      const vez = () => avisos.flatMap((a) => [a, el("em", {}, "✱")]);
      $("faixa").replaceChildren(...vez(), ...vez()); // 2x: a faixa corre sem buraco
    }
  }
}
// mesmos avisos do modo clássico (dias úteis):
// 14:30 vendas ML · 15:00 faltam 30 min · 15:30 postagem ML · 17:55 Shopee · 17:55 hora de ir embora · 19:00 site/outros
const ehML = (p) => p.canal.startsWith("ML");
const ehSHP = (p) => p.canal.startsWith("SHP");
function cortesDoDia(sexta) {
  return [
    [14, 30, "vendas_ml", "🛒 CORTE DE VENDAS DO ML · 14:30", "Encerrou o corte de vendas do Mercado Livre:\nvenda do ML a partir de agora sai no próximo dia útil.", "#d29922", "do ML", ehML],
    [15, 0, "30min", "⏱ CORTE DO ML ÀS 15:30 · faltam 30 min", "", "#d29922", "do ML", ehML],
    [15, 30, "corte", "⏱ CORTE DO ML · 15:30", "Encerrou o horário de postagem do Mercado Livre.", "#e5534b", "do ML", ehML],
    [17, 55, "vendas_shp", "🛒 CORTE DA SHOPEE · 17:55", "Encerrou o corte de vendas da Shopee:\nvenda da Shopee a partir de agora sai no próximo dia útil.", "#f0883e", "da Shopee", ehSHP],
    [17, 55, "embora", sexta ? "🎉 SEXTOU! VAI EMBORA E NÃO VOLTA AMANHÃ! 🏃💨" : "🏠 HORA DE IR EMBORA · 17:55",
      sexta ? "Amanhã é sábado: nada de aparecer aqui! 😎🍻\nBom fim de semana!" : "Bom descanso! Antes de sair, confira:", "#a371f7", "", () => true],
    [19, 0, "vendas_outros", "🛒 CORTE DO SITE E OUTROS · 19:00", "Encerrou o corte de vendas do site e dos outros canais:\nvenda a partir de agora sai no próximo dia útil.", "#e5534b", "do site / outros", (p) => !ehML(p) && !ehSHP(p)],
  ];
}
function avisosCorte(agora) {
  if (agora.getDay() === 0 || agora.getDay() === 6 || !avisosLigados.cortes) return;
  const dia = `${agora.getFullYear()}-${agora.getMonth() + 1}-${agora.getDate()}`;
  for (const [h, mi, nome, tit, txt, cor, quem, conta] of cortesDoDia(agora.getDay() === 5)) {
    const q = new Date(agora); q.setHours(h, mi, 0, 0);
    const chave = `corte_${dia}_${nome}`;
    if (agora < q || agora - q > 10 * 60000 || localStorage.getItem(chave)) continue;
    localStorage.setItem(chave, "1");
    const sem = ((pedidos && pedidos.hoje) || []).filter((p) => !p.video && conta(p));
    const de = quem ? quem + " " : "";
    const falta = sem.length ? `${sem.length} envio(s) ${de}de hoje ainda SEM vídeo.` : `Todos os envios ${de}de hoje já têm vídeo. ✅`;
    toast(tit, (txt ? txt + "\n\n" : "") + falta, cor, 0);
  }
}

window.addEventListener("pywebviewready", async () => {
  api = window.pywebview.api;
  const ini = await api.inicio();
  avisosLigados = { venda: ini.av_venda !== false, cortes: ini.av_cortes !== false };
  window.INICIO = ini;
  if (ini.master) { $("menu-usr").hidden = false; $("grupo-master").hidden = false; }
  podeEditar = await api.pode_editar();
  const v = await api.versao();
  $("btn-atualizacao").textContent = `🔄 Atualização (${v.versao})`;
  $("nome-usuario").textContent = ini.usuario;
  festa.nome = ini.usuario || "";
  $("papel-usuario").hidden = true;  // só um nome no topo; o cargo fica na dica
  $("nome-usuario").closest(".usuario").title = `${ini.usuario} · ${ini.papel}`;
  $("avatar").textContent = (ini.usuario || "?").trim().charAt(0).toUpperCase();
  $("video").src = `http://127.0.0.1:${ini.porta}/camera.mjpg`;
  ligarEventos();
  minimizar(localStorage.getItem("camera_min") === "1");
  trocarSecao("env");
  abrirTela("ini"); // o app abre na VISÃO GERAL
  relogio(); setInterval(relogio, 1000);
  setInterval(() => avisosCorte(new Date()), 30000); avisosCorte(new Date());
  extras(); setInterval(extras, 1000);
  carregarPedidos(); setInterval(carregarPedidos, 5000);
  carregarDev(); setInterval(carregarDev, 15000);
  atualizarEstado(); setInterval(atualizarEstado, 400);
  $("ini-bipe").focus();
});

// ---------------------------------------------------------------- 🎆 parabéns + fogos (5 s, não bloqueia o coletor)
function festa(titulo, detalhe) {
  document.getElementById("festa")?.remove();
  const nome = (festa.nome || "").trim().split(/\s+/)[0] || "";
  const generico = /^(usu[aá]rio|master|admin|administrador)$/i.test(nome);
  const cv = el("canvas");
  const caixa = el("div", { id: "festa", role: "status", "aria-live": "polite" }, cv,
    el("div", { class: "festa-txt" },
      el("strong", {}, `PARABÉNS${nome && !generico ? ", " + nome.toUpperCase() : ""}!`),
      el("span", {}, `🎉 ${titulo}${detalhe ? " · " + detalhe : ""} 🎉`)));
  document.body.append(caixa);
  const ctx = cv.getContext("2d");
  const tam = () => { cv.width = innerWidth; cv.height = innerHeight; };
  tam();
  // motor da festa: fogos (2 a 3 por vez) + chuva de confete + emojis subindo
  const cores = ["#ff5252", "#ffd740", "#69f0ae", "#40c4ff", "#e040fb", "#ffffff", "#ff9100", "#ff4081", "#b2ff59"];
  const emojis = ["🎉", "🎊", "🥳", "⭐", "✨", "🏆", "🎆", "💥"];
  const W = () => cv.width, H = () => cv.height;
  const fogos = [], conf = [], emo = [];
  const sorte = (a) => a[Math.floor(Math.random() * a.length)];
  const estoura = () => {
    const x = W() * (0.08 + Math.random() * 0.84), y = H() * (0.08 + Math.random() * 0.5);
    const c1 = sorte(cores), c2 = sorte(cores), n = 120 + Math.random() * 80;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 7;
      fogos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 55 + Math.random() * 55, cor: i % 2 ? c1 : c2, r: 1.6 + Math.random() * 2.6 }); }
  };
  const confete = (n) => { for (let i = 0; i < n; i++) conf.push({ x: Math.random() * W(), y: -20 - Math.random() * H() * 0.6,
    vx: -1.5 + Math.random() * 3, vy: 2 + Math.random() * 3.5, a: Math.random() * 6.3, va: -0.2 + Math.random() * 0.4,
    w: 7 + Math.random() * 9, h: 4 + Math.random() * 6, cor: sorte(cores) }); };
  const emoji = () => emo.push({ x: Math.random() * W(), y: H() + 40, vy: -(3 + Math.random() * 4), vx: -1 + Math.random() * 2,
    t: sorte(emojis), s: 34 + Math.random() * 46, a: -0.4 + Math.random() * 0.8 });
  confete(260);
  const fim = performance.now() + 5000;
  let prox = 0, proxE = 0;
  const quadro = (t) => {
    if (!caixa.isConnected) return;
    if (t > fim) { caixa.classList.add("saindo"); setTimeout(() => caixa.remove(), 400); return; }
    if (t > prox && t < fim - 700) { for (let k = 0; k < 2 + Math.floor(Math.random() * 2); k++) estoura(); prox = t + 160 + Math.random() * 200; }
    if (t > proxE && t < fim - 900) { emoji(); emoji(); proxE = t + 120; }
    if (conf.length < 220 && t < fim - 1200) confete(12);
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(0, 0, W(), H());
    ctx.globalCompositeOperation = "lighter";
    for (let i = fogos.length - 1; i >= 0; i--) { const p = fogos[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.vx *= 0.982; p.vy *= 0.982; p.vida--;
      if (p.vida <= 0) { fogos.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.vida / 35) * (Math.random() < 0.15 ? 0.4 : 1); ctx.fillStyle = p.cor;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    for (let i = conf.length - 1; i >= 0; i--) { const c = conf[i];
      c.x += c.vx + Math.sin(c.y / 30); c.y += c.vy; c.a += c.va;
      if (c.y > H() + 20) { conf.splice(i, 1); continue; }
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.fillStyle = c.cor; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.a * 2))); ctx.restore(); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = emo.length - 1; i >= 0; i--) { const e = emo[i];
      e.x += e.vx; e.y += e.vy; e.vy += 0.03; e.a += 0.02;
      if (e.y < -80) { emo.splice(i, 1); continue; }
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a); ctx.font = `${e.s}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`; ctx.fillText(e.t, 0, 0); ctx.restore(); }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
  addEventListener("resize", tam, { once: true });
}
