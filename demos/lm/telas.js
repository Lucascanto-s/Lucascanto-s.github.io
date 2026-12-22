// LM Devolution & Control - telas novas: PEDIDOS · CAIXAS · USUÁRIOS · CONFIGURAÇÕES
// (usa as funções do app.js: $, el, api, aviso, abrirModal, fecharModal, etiqueta, celulaVideo, embaralhar...)
"use strict";
let telaAtual = "";
const NOME_TELA = { ini: "Visão geral", ped: "Pedidos", cx: "Estoque", usr: "Usuários", cfg: "Configurações" };

function abrirTela(nome) {
  telaAtual = nome;
  document.body.dataset.secao = nome;
  $("topo-tela").textContent = NOME_TELA[nome];
  document.querySelectorAll(".item[data-secao]").forEach((b) => b.classList.toggle("ativo", b.dataset.secao === nome));
  $("tela-gravar").hidden = true;
  for (const t of ["ini", "ped", "cx", "usr", "cfg"]) $("tela-" + t).hidden = t !== nome;
  $("camera-mini").hidden = true;
  fecharMenuPop();
  api.tela(nome); // o leitor da câmera só liga na tela de gravar
  ({ ini: iniAbrir, ped: pedAbrir, cx: cxAbrir, usr: usrAbrir, cfg: cfgAbrir })[nome]();
}
function fecharTelas() {
  telaAtual = "";
  for (const t of ["ini", "ped", "cx", "usr", "cfg"]) $("tela-" + t).hidden = true;
  $("tela-gravar").hidden = false;
  fecharMenuPop();
  ped.marcados.clear(); desenharLote();
}

// ---------------------------------------------------------------- utilidades
const confirma = (t) => window.confirm(t);
function info(id, texto, tipo) { const e = $(id); if (e) { e.textContent = texto || ""; e.className = "linha-info " + (tipo || ""); } }
function chip(nome, ligado, acao, extra = "") { return el("button", { class: `chip ${extra} ${ligado ? "on" : ""}`, onclick: acao }, nome); }
function seg(opcoes, atual, acao) { return el("div", { class: "seg" }, ...opcoes.map(([v, t]) => el("button", { class: v === atual ? "on" : "", onclick: () => acao(v) }, t))); }
function sec(num, titulo, dir) { return el("div", { class: "sec" }, el("span", { class: "num" }, num), el("h2", {}, titulo), dir ? el("span", { class: "dir" }, dir) : null); }
function forma(cls, num, leg, sub) { return el("div", { class: "kpi forma " + cls }, el("strong", {}, String(num)), el("span", {}, leg), sub ? el("small", {}, sub) : null); }
function posCaixa(txt) { // "CX 12" -> 6ª cima azul (grupos de 6 da estante)
  const m = /(\d+)/.exec(String(txt || ""));
  if (!m || +m[1] === 0) return null;
  const k = ((+m[1] - 1) % 6) + 1;
  return { nivel: ["1ª", "2ª", "3ª", "4ª", "5ª", "6ª cima"][k - 1], cor: k <= 2 ? "#e5534b" : k === 3 ? "#d29922" : "#4c8ed9" };
}
function celulaCaixa(cx, lista) {
  // todas as caixas do pedido, cada uma com a sua posição na estante (não só a primeira)
  const caixas = lista && lista.length ? lista : String(cx || "").split(/\s*[;/,]\s*/).filter(Boolean);
  if (!caixas.length) return el("td", { class: "cx" }, "—");
  return el("td", { class: "cx" }, ...caixas.map((c) => {
    const p = posCaixa(c);
    return el("div", { class: "cx-uma" }, c, p ? el("small", { class: "pos", style: `color:${p.cor}` }, " " + p.nivel) : null);
  }));
}
let menuPopEl = null;
function fecharMenuPop() { if (menuPopEl) { menuPopEl.remove(); menuPopEl = null; } }
function menuPop(ev, itens) {
  ev.stopPropagation(); fecharMenuPop();
  menuPopEl = el("div", { class: "menu-pop" }, ...itens.filter(Boolean).map(([t, f]) => el("button", { onclick: () => { fecharMenuPop(); f(); } }, t)));
  document.body.append(menuPopEl);
  const r = ev.currentTarget.getBoundingClientRect();
  menuPopEl.style.top = Math.min(window.innerHeight - menuPopEl.offsetHeight - 10, r.bottom + 4) + "px";
  menuPopEl.style.left = Math.max(10, r.right - menuPopEl.offsetWidth) + "px";
}
document.addEventListener("click", () => fecharMenuPop());

// ================================================================ PEDIDOS
const ped = { modo: "enviar", desloc: 0, canal: "Todos", busca: "", marcados: new Set(), aberto: "", dados: null };
const CANAIS = ["Todos", "MERCADO LIVRE", "ML - NAVA 2", "SHOPEE", "SITE", "RETIRA"];

function pedAbrir() {
  const t = $("tela-ped");
  if (!t.dataset.montada) {
    t.dataset.montada = "1";
    t.append(
      el("div", { class: "cab-tela" },
        el("div", {},
          el("h1", { id: "ped-h1" }, "Pedidos"),
          el("div", { class: "dia-nav" },
            el("button", { class: "redondo", title: "Dia anterior", onclick: () => pedDia(1) }, "◀"),
            el("span", { class: "dia", id: "ped-dia" }, "…"),
            el("button", { class: "redondo", title: "Próximo dia", onclick: () => pedDia(-1) }, "▶"),
            el("button", { class: "btn secundario", onclick: () => pedDia(null) }, "HOJE"),
            el("span", { id: "ped-modos" }))),
        el("div", { class: "acoes" },
          el("button", { class: "btn", id: "ped-ler", onclick: async () => { const r = await api.env_ler_ml(); if (!r.ok) aviso(r.msg); } }, "🔄 Ler do ML"),
          el("button", { class: "btn secundario", onclick: () => abrirConferir() }, "🔎 Conferir ML"),
          el("button", { class: "btn branco-btn", onclick: abrirLista }, "🏷 Lista / etiqueta"),
          el("button", { class: "btn secundario", onclick: async () => { const r = await api.ped_exportar(ped.modo, ped.desloc); aviso(r.msg); } }, "⬇ Exportar (Excel)"),
          el("button", { class: "btn secundario", onclick: () => pedCarregar(true) }, "⟳ Atualizar"))),
      el("p", { class: "linha-info", id: "ped-ml" }),
      el("section", { class: "kpis pag", id: "ped-kpis" }),
      el("div", { class: "chips", id: "ped-chips" }),
      el("div", { class: "barra-lista" }, el("label", { for: "ped-busca" }, "Buscar"),
        el("input", { id: "ped-busca", placeholder: "pedido, venda, cliente, SKU, peça ou caixa", oninput: (e) => { ped.busca = e.target.value; pedDesenhar(); } })),
      el("div", { id: "ped-grupos" }));
  }
  embaralhar($("ped-h1"), "Pedidos");
  pedCarregar(false);
}
function pedDia(passo) { ped.desloc = passo === null ? 0 : Math.max(0, ped.desloc + passo); ped.marcados.clear(); pedCarregar(false); }
async function pedCarregar(forcar) {
  info("ped-ml", forcar ? "Atualizando do BaseLinker..." : "Carregando...", "alerta");
  const d = await api.ped_lista(ped.modo, ped.desloc, !!forcar);
  ped.dados = d;
  pedDesenhar();
}
setInterval(() => {
  if (telaAtual !== "ped") return;
  const m = $("ml-msg").textContent;
  if (m) info("ped-ml", m, m.startsWith("❌") ? "erro" : m.startsWith("🔎") || m.startsWith("↩") ? "ok" : "alerta");
  $("ped-ler").disabled = $("btn-ler-env").disabled;
  $("ped-ler").textContent = $("btn-ler-env").textContent;
}, 800);
setInterval(() => { if (telaAtual === "ped" && ped.desloc === 0 && !modalAberto && !ped.marcados.size) pedCarregar(false); }, 60000);

function pedDesenhar() {
  const d = ped.dados;
  if (!d) return;
  $("ped-dia").textContent = (d.desloc === 0 ? "Hoje · " : "") + d.dia;
  $("ped-modos").replaceChildren(seg([["enviar", "A enviar agora"], ["enviados", "Enviados no dia"], ["periodo", "Vendas do dia"]], ped.modo,
    (v) => { ped.modo = v; ped.marcados.clear(); pedCarregar(false); }));
  if (d.carregando && !d.grupos.length) { info("ped-ml", "Buscando os pedidos no BaseLinker...", "alerta"); return; }
  if (d.erro) info("ped-ml", "⚠ " + d.erro, "erro");
  else if (!$("ml-msg").textContent) info("ped-ml", d.atualizado ? `atualizado ${d.atualizado}` : "");
  const k = d.kpi || {};
  $("ped-kpis").replaceChildren(
    forma("circulo", k.total ?? 0, ped.modo === "enviar" ? "envio do dia" : ped.modo === "enviados" ? "enviados" : "vendas", ""),
    forma("meia", k.video ?? 0, "com vídeo", ""),
    forma("quadrado", k.atrasados ?? 0, "atrasados", "dias anteriores"),
    forma("anel-k", k.proximos ?? 0, "próximos dias", ""),
    forma("quarto", k.bloq ?? 0, "não enviar", "reclamação"));
  $("ped-chips").replaceChildren(...CANAIS.map((c) => chip(c === "Todos" ? "Todos" : c, ped.canal === c, () => { ped.canal = c; pedDesenhar(); })));
  const termos = semAcento(ped.busca).split(/\s+/).filter(Boolean);
  const passa = (p) => (ped.canal === "Todos" || (p.canal_txt || p.canal) === ped.canal || (ped.canal === "SITE" && String(p.canal).startsWith("SITE") && p.canal_txt !== "RETIRA"))
    && (!termos.length || termos.every((t) => semAcento([p.id, p.venda, p.peca, p.cliente, p.sku, ...(p.skus || []), p.caixa, p.canal_txt, p.status, ...(p.chaves || [])].join(" ")).includes(t)));
  let n = 0;
  $("ped-grupos").replaceChildren(...d.grupos.map((g) => {
    const itens = g.itens.filter(passa);
    if (!itens.length) return null;
    n++;
    return el("section", {},
      sec(`/0${n + 1}`, g.nome, `${itens.length} pedido(s)`),
      el("table", { class: "tabela-ped" },
        el("thead", {}, el("tr", {}, ...["", "Canal", "Pedido", "Peça / cliente", "SKU", "Caixa", "Prazo", "Status", "Vídeo", ""].map((h) => el("th", {}, h)))),
        el("tbody", {}, ...itens.flatMap((p) => pedLinha(p)))));
  }));
  if (!n) $("ped-grupos").append(el("p", { class: "vazio" }, d.grupos.length ? "Nada com esse filtro." : "Nenhum pedido."));
  desenharLote();
}
function pedLinha(p) {
  const cb = el("input", { type: "checkbox", "aria-label": "Marcar pedido " + p.id });
  cb.checked = ped.marcados.has(p.id);
  cb.addEventListener("click", (e) => { e.stopPropagation(); cb.checked ? ped.marcados.add(p.id) : ped.marcados.delete(p.id); tr.classList.toggle("marcado", cb.checked); desenharLote(); });
  const tr = el("tr", { class: "clic " + (p.video ? "gravado " : "") + (p.manual ? "riscado " : "") + (ped.marcados.has(p.id) ? "marcado" : ""),
    title: "Clique: linha do tempo do pedido", onclick: () => { ped.aberto = ped.aberto === p.id ? "" : p.id; pedDesenhar(); } },
    el("td", { class: "chk" }, cb),
    el("td", {}, etiqueta(p)),
    el("td", { class: "ped" }, `${p.emoji} ${p.id}`, p.venda && p.venda !== p.id ? el("small", { class: "sub" }, "venda " + p.venda) : null),
    el("td", { class: "peca", title: p.peca }, p.peca, el("small", { class: "sub" }, p.cliente)),
    el("td", { class: "sku" }, ...((p.skus && p.skus.length ? p.skus : [p.sku]).filter(Boolean).map((k) => el("div", {}, k)))),
    celulaCaixa(p.caixa, p.caixas),
    el("td", { class: "ped" }, p.prazo || "—"),
    el("td", {}, el("span", { class: "pill " + p.status_cls, title: p.status }, p.manual ? "Enviado (app)" : p.tirado ? "Tirado" : (p.status_curto || p.status))),
    celulaVideo(p.video, p.video_quando),
    el("td", {}, el("button", { class: "btn-mais", "aria-label": "Mais ações", onclick: (e) => menuPop(e, acoesPedido([p])) }, "⋯")));
  const linhas = [tr];
  if (ped.aberto === p.id) {
    const passos = [["Vendido", p.hora, true], ["Vídeo gravado", p.video ? (p.video_quando || (p.vmarc ? "marcado à mão" : "sim")) : "—", !!p.video],
      ["Status", p.status_curto || p.status, true], ["Enviado", p.manual ? "à mão (app)" : ped.modo === "enviados" ? "sim" : "—", p.manual || ped.modo === "enviados"]];
    linhas.push(el("tr", {}, el("td", { colspan: 10, style: "background:transparent" },
      el("div", { class: "tempo" }, ...passos.map(([nome, hora, feito]) => el("div", { class: feito ? "feito" : "" },
        el("div", { class: "li" }), el("div", { class: "po" }), el("b", {}, nome), el("small", {}, hora)))))));
  }
  return linhas;
}
function acoesPedido(sel) {
  const ids = sel.map((p) => p.id);
  const um = sel.length === 1 ? "" : ` ${sel.length} pedido(s)`;
  const nums = ids.slice(0, 5).join(", ") + (ids.length > 5 ? " ..." : "");
  const faz = async (acao, pergunta) => {
    if (pergunta && !confirma(pergunta)) return;
    const r = await api.ped_acao(acao, ids);
    aviso(r.msg); ped.marcados.clear(); pedCarregar(false); carregarPedidos();
  };
  const lista = [];
  if (ped.modo === "enviar") {
    lista.push(sel.some((p) => p.hoje_manual) ? ["↩  Tirar do envio de HOJE (volta para onde estava)", () => faz("tirar_hoje")]
      : [`📦  Passar${um} para o envio de HOJE`, () => faz("hoje")]);
  }
  lista.push(sel.some((p) => p.vmarc) ? ["↩  Desmarcar vídeo gravado", () => faz("desgravado")]
    : [`🟩  Marcar${um} como vídeo GRAVADO (fica verde)`, () => faz("gravado")]);
  if (window.INICIO && window.INICIO.pode_editar) {
    lista.push(sel.some((p) => p.tirado) ? ["↩  Voltar para a lista", () => faz("voltar")]
      : [`🗑  Tirar${um} da lista (erro de sincronização)`, () => faz("tirar", `Tirar da lista ${sel.length} pedido(s)?\n\n${nums}\n\nUse quando o pedido aparece por erro de sincronização. Vão para o grupo TIRADOS DA LISTA (Voltar para a lista desfaz).\n(Só no app: o BaseLinker NÃO muda.)`)]);
  }
  if (sel.some((p) => p.manual)) lista.push(["↩  Desfazer envio manual", () => faz("desfazer", `Desfazer o envio manual de ${sel.length} pedido(s)?\nEles voltam para A ENVIAR.`)]);
  else if (ped.modo !== "enviados") lista.push([`✔  Marcar${um} como ENVIADO hoje`, () => faz("enviado", `Marcar como ENVIADO hoje?\n\n${nums}\n\nSai de A ENVIAR e aparece em ENVIADOS NO DIA.\n(Só no app: o status no BaseLinker NÃO muda.)`)]);
  return lista;
}
let loteEl = null;
function desenharLote() {
  if (loteEl) { loteEl.remove(); loteEl = null; }
  if (telaAtual !== "ped" || !ped.marcados.size || !ped.dados) return;
  const todos = ped.dados.grupos.flatMap((g) => g.itens).filter((p) => ped.marcados.has(p.id));
  loteEl = el("div", { class: "lote" }, el("b", {}, `${ped.marcados.size} marcado(s)`),
    el("button", { onclick: (e) => menuPop(e, acoesPedido(todos)) }, "Ações ▾"),
    el("button", { onclick: () => { ped.dados.grupos.forEach((g) => g.itens.forEach((p) => ped.marcados.add(p.id))); pedDesenhar(); } }, "Marcar todos"),
    el("button", { class: "x", onclick: () => { ped.marcados.clear(); pedDesenhar(); } }, "✕"));
  document.body.append(loteEl);
}

// ---------------------------------------------------------------- lista / etiqueta / WhatsApp
async function abrirLista() {
  let soFalta = false, i = 0, d = null;
  const img = el("img", { alt: "Prévia da etiqueta" });
  const tit = el("p", { class: "passo" });
  const txt = el("textarea", { readonly: "" });
  const msg = el("p", { class: "msg" });
  const sel = el("select", { "aria-label": "Impressora", onchange: () => montar() });
  const ant = el("button", { class: "redondo", onclick: () => { i = Math.max(0, i - 1); mostrar(); } }, "◀");
  const prox = el("button", { class: "redondo", onclick: () => { i = Math.min(d.etiquetas.length - 1, i + 1); mostrar(); } }, "▶");
  const modos = el("span");
  const mostrar = () => {
    if (!d.etiquetas.length) { img.removeAttribute("src"); tit.textContent = "Nada na lista."; return; }
    img.src = d.etiquetas[i]; tit.textContent = `Etiqueta ${d.papel} · ${i + 1} de ${d.etiquetas.length}`;
    ant.disabled = i === 0; prox.disabled = i >= d.etiquetas.length - 1;
  };
  const montar = async () => {
    modos.replaceChildren(seg([[false, "📦 Todos de hoje"], [true, "⏳ Faltam gravar"]], soFalta, (v) => { soFalta = v; montar(); }));
    msg.textContent = "Montando...";
    d = await api.lista_envios(soFalta, sel.value || null);
    i = 0;
    txt.value = d.texto || (soFalta ? "Nenhuma peça faltando gravar hoje. ✅" : "Nenhum envio hoje.");
    sel.replaceChildren(...d.impressoras.map((p) => el("option", { value: p }, p)));
    sel.value = d.impressora;
    msg.textContent = "";
    avisoFila(d, msg);
    mostrar();
  };
  const res = (r) => { msg.textContent = r.msg; msg.className = "msg " + (r.ok ? "ok" : "erro"); };
  const whats = async () => {
    let numero = "";
    if (!d.numero) {
      numero = window.prompt("Para qual número de WhatsApp mandar a lista?\n(DDD + número, ex.: 11 98765-4321)\n\nFica salvo em ⚙ Configurações.\nVazio = escolher o contato no WhatsApp.") || "";
    }
    res(await api.lista_whatsapp(soFalta, numero));
    if (numero) d.numero = numero;
  };
  abrirModal("lista",
    el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap" }, el("h2", { class: "ouro" }, "🏷 Lista dos envios"), modos),
    el("div", { class: "lista-img" },
      el("div", {}, tit, img, el("div", { style: "display:flex;gap:8px;justify-content:center;margin-top:8px" }, ant, prox)), txt),
    el("div", { class: "botoes" },
      el("button", { class: "btn branco-btn", onclick: async () => res(await api.lista_imprimir(soFalta, sel.value)) }, "🖨 Imprimir etiqueta"), sel,
      el("button", { class: "btn secundario", onclick: whats }, "📲 WhatsApp"),
      el("button", { class: "btn secundario", onclick: async () => res(await api.lista_copiar(soFalta)) }, "📋 Copiar"),
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")),
    msg);
  $("janela").classList.add("larga");
  await montar();
}
const _fecharModalOrig = fecharModal;
fecharModal = function () { $("janela").classList.remove("larga"); $("janela").style.borderColor = ""; _fecharModalOrig(); };

// ================================================================ CAIXAS
const cx = { parte: "caixas", fsku: "Com estoque", marcSku: new Set(), modo: "mapa", filtro: "Todas", verm: false, cima: false, ate: 0, busca: "", sel: "", todas: false, fzero: "Todas", fest: "Todas", flivre: "Todas", marcZ: new Set(), est: null };
function cxAbrir() {
  const t = $("tela-cx");
  if (!t.dataset.montada) {
    t.dataset.montada = "1";
    t.append(
      el("div", { class: "cab-tela" },
        el("div", { style: "flex:999 1 520px;min-width:0" },
          el("h1", { id: "cx-h1" }, "Estoque"),
          el("div", { class: "barra-lista" }, el("label", { for: "cx-busca" }, "Procurar"),
            el("input", { id: "cx-busca", "data-sem-coletor": "1", placeholder: "caixa (849 · 900-960 · 4ª) ou peça · várias: separe com vírgula", oninput: (e) => { cx.busca = e.target.value; clearTimeout(cxAbrir.t); cxAbrir.t = setTimeout(cxDesenhar, 200); } }))),
        el("div", { class: "acoes" },
          el("button", { class: "btn branco-btn", id: "cx-etq" }, "🏷 Etiquetas"),
          el("button", { class: "btn secundario", id: "cx-atualizar", onclick: cxAtualizar }, "⟳ Atualizar do BaseLinker"),
          el("button", { class: "btn secundario", onclick: async () => { const r = await api.cx_exportar(cx.modo, cx.filtro, cx.verm, cx.cima, cx.ate, cx.busca, cx.todas, cx.fzero, cx.fest); aviso(r.msg); } }, "⬇ Excel"))),
      el("p", { class: "linha-info", id: "cx-msg" }),
      el("div", { id: "cx-parte", style: "margin:4px 0 6px" }),
      el("div", { class: "abas", id: "cx-modos" }),
      el("div", { id: "cx-corpo" }));
  }
  embaralhar($("cx-h1"), "Estoque");
  cxDesenhar();
}
async function cxAtualizar() {
  const r = await api.cx_atualizar();
  if (!r.ok) aviso(r.msg);
  cxVigiar();
}
async function cxVigiar() {
  const e = await api.cx_estado();
  cx.est = e;
  info("cx-msg", e.msg || (e.quando ? `caixas lidas do BaseLinker em ${e.quando}` : "Clique em ⟳ ATUALIZAR DO BASELINKER para ler as caixas."),
    e.msg.startsWith("❌") ? "erro" : e.msg.startsWith("✅") ? "ok" : e.rodando ? "alerta" : "");
  $("cx-atualizar").disabled = e.rodando;
  $("cx-atualizar").textContent = e.rodando ? "atualizando..." : "⟳ Atualizar do BaseLinker";
  if (e.rodando) setTimeout(cxVigiar, 1200); else if (cxVigiar.rodava) cxDesenhar();
  cxVigiar.rodava = e.rodando;
}
async function cxDesenhar() {
  await cxVigiar();
  const e = cx.est;
  // os números ficam nas próprias abas (os 5 cartões grandes tomavam meia tela antes da 1ª caixa)
  const fmt = (n) => (n ?? 0).toLocaleString("pt-BR");
  $("cx-parte").replaceChildren(seg([["caixas", `📦 Caixas · ${fmt(e.n)}`], ["skus", `🏷 SKUs · ${fmt(e.unidades)} un.`]], cx.parte, (v) => {
    cx.parte = v;
    $("cx-busca").placeholder = v === "skus" ? "SKU, nome/título, PN OEM ou caixa · várias: separe com vírgula" : "caixa (849 · 900-960 · 4ª) ou peça · várias: separe com vírgula";
    cxDesenhar();
  }));
  $("cx-modos").hidden = cx.parte === "skus";
  // impressão separada: em Caixas imprime a etiqueta DA CAIXA; em SKUs, as etiquetas DE SKU
  const bEtq = $("cx-etq");
  if (cx.parte === "skus") { bEtq.textContent = "🏷 Etiquetas de SKU"; bEtq.onclick = () => abrirEtiquetas([], "", "Por SKU"); }
  else { bEtq.textContent = "🏷 Etiqueta de caixa"; bEtq.onclick = () => abrirEtiquetaCaixa(cx.sel ? [cx.sel] : []); }
  if (cx.modo === "estoque") cx.modo = "mapa";
  if (cx.parte === "skus") { await skuDesenhar($("cx-corpo")); return; }
  $("cx-modos").replaceChildren(...[["mapa", "Mapa das caixas", fmt(e.n)],
    ["multi", "Em mais de uma caixa", fmt(e.multi)], ["zeradas", "Zeradas com localização", fmt(e.zeradas)], ["livres", "Livres e máximo", ""]].map(([v, t, n]) =>
    el("button", { class: "aba " + (cx.modo === v ? "ativa" : ""), onclick: () => { cx.modo = v; cxDesenhar(); } }, t, n ? el("b", { class: "cont-aba" }, n) : null)));
  const corpo = $("cx-corpo");
  if (cx.modo === "mapa") {
    const lista = await api.cx_mapa(cx.filtro, cx.verm, cx.cima, cx.ate, cx.busca);
    if (!cx.sel && lista.length) cx.sel = lista[0].chave;
    const ate = el("span", { class: "rot" }, cx.ate ? `${cx.ate} un.` : "todas");
    corpo.replaceChildren(
      el("div", { class: "chips", style: "margin:14px 0 8px" },
        ...["Todas", "Vazias", "Poucas", "Ocupadas"].map((f) => chip(f, cx.filtro === f, () => { cx.filtro = f; cxDesenhar(); })),
        chip("🟥 Só vermelhas", cx.verm, () => { cx.verm = !cx.verm; cx.cima = false; cxDesenhar(); }, "verm"),
        chip("⬆ Só as de cima (6ª)", cx.cima, () => { cx.cima = !cx.cima; cx.verm = false; cxDesenhar(); }, "azul"),
        el("span", { class: "rot", style: "margin-left:10px" }, "Mostrar caixas com até"),
        el("button", { class: "redondo", onclick: () => { cx.ate = Math.max(0, cx.ate - 1); cxDesenhar(); } }, "−"), ate,
        el("button", { class: "redondo", onclick: () => { cx.ate += 1; cxDesenhar(); } }, "+"),
        el("span", { class: "rot", style: "margin-left:auto" }, `${lista.length} caixa(s)`)),
      el("div", { class: "legenda", style: "margin-bottom:12px" },
        el("span", {}, el("b", { style: "color:#e5534b" }, "■ "), "1ª e 2ª vermelhas · pesadas"), el("span", {}, el("b", { style: "color:#d29922" }, "■ "), "3ª amarela"),
        el("span", {}, el("b", { style: "color:#4c8ed9" }, "■ "), "4ª · 5ª · 6ª cima azuis"), el("span", {}, "grupos de 6 da estante")),
      el("div", { class: "mapa-area" },
        el("div", { class: "mapa-grade" }, ...lista.map((c) => el("button", { class: "cxb " + (c.chave === cx.sel ? "sel" : ""), onclick: () => { cx.sel = c.chave; cxDesenhar(); } },
          el("span", { class: "faixa-pos", style: `background:${c.cor}` }),
          el("span", { class: "topo-cx" }, el("span", {}, c.nome), el("span", { style: `color:${c.cor}` }, c.nivel)),
          el("span", { class: "un" }, String(c.total), el("small", {}, " un.")),
          el("span", { class: "rot", style: "font-size:10px" }, `${c.skus} SKU(s)`),
          el("span", { class: "barra-ocup", style: `width:${c.total ? Math.min(100, c.total * 8 + 6) : 100}%;background:${c.classe === "Vazias" ? "#ff6a2b" : c.classe === "Poucas" ? "#e8c46a" : "#5fcf7f"}` })))),
        el("aside", { class: "painel-cx", id: "cx-painel" }, el("p", { class: "mudo" }, lista.length ? "..." : "Nenhuma caixa (atualize do BaseLinker ou mude o filtro)."))));
    if (cx.sel) {
      const c = await api.cx_caixa(cx.sel);
      if (c) $("cx-painel").replaceChildren(
        el("span", { class: "rot" }, "Caixa escolhida"), el("div", { class: "grande" }, c.nome, el("span", { style: "color:var(--tema)" }, ".")),
        el("div", { class: "rot", style: `color:${c.cor};margin-top:6px` }, c.nivel),
        el("div", { class: "lista-simples", style: "margin-top:12px" }, ...(c.itens.length ? c.itens : [{ sku: "—", nome: "Caixa vazia", qtd: 0, outras: [] }]).map((it) =>
          el("div", { style: "grid-template-columns:minmax(0,1fr) auto" },
            el("span", {}, el("span", { class: "t" }, it.nome), el("span", { class: "s", style: "display:block" }, `SKU ${it.sku}` + (it.outras.length ? ` · também em ${it.outras.join(", ")}` : ""))),
            el("span", { class: "s", style: `color:${it.qtd === 0 ? "#ff6a2b" : "#efece6"}` }, `${it.qtd} un.`)))),
        el("button", { class: "btn branco-btn", style: "margin-top:14px;width:100%", onclick: () => abrirEtiquetaCaixa([c.nome]) }, "🏷 Etiqueta da caixa (colar na caixa)"),
        !c.itens.length && cx.est.pode_editar ? el("button", { class: "btn secundario", style: "margin-top:8px;width:100%;color:#ff8a7f;border-color:#ff8a7f", onclick: () => cxExcluir([c.nome]) }, "🗑 Excluir caixa do BaseLinker") : "",
        el("button", { class: "btn secundario", style: "margin-top:8px;width:100%", onclick: () => abrirEtiquetas([c.nome]) }, "🏷 Etiquetas de SKU das peças"));
    }
  } else if (cx.modo === "estoque") {
    // 📦 ESTOQUE POR PEÇA: quanto tem de cada SKU e onde está
    const d = await api.cx_estoque(cx.fest, cx.busca);
    const pill = { "Com estoque": "verde", "Zeradas": "vermelho" };
    corpo.replaceChildren(
      el("div", { class: "chips", style: "margin:14px 0 8px" },
        ...["Todas", "Com estoque", "Zeradas"].map((f) => chip(`${f} ${d.conta[f] ?? 0}`, cx.fest === f, () => { cx.fest = f; cxDesenhar(); })),
        el("span", { class: "rot", style: "margin-left:auto" }, `${d.total} peça(s) · ${d.unidades} unidade(s) nas caixas`)),
      el("p", { class: "linha-info" }, "Estoque de cada peça nas caixas (do BaseLinker, na última atualização). Procure pelo SKU, pela peça ou pela caixa no campo acima."),
      el("div", { class: "rolagem-estoque" }, el("table", { class: "tabela-estoque" },
        el("thead", {}, el("tr", {}, ...["SKU", "Peça", "Unidades", "Onde está", "Situação", ""].map((h, k) => el("th", k === 2 ? { class: "num" } : {}, h)))),
        el("tbody", {}, ...d.itens.slice(0, 600).map((p) => el("tr", {},
          el("td", { class: "ped" }, p.sku),
          el("td", { class: "peca" }, p.nome),
          el("td", { class: "num qtd" + (p.qtd <= 0 ? " zero" : "") }, String(p.qtd)),
          el("td", {}, ...p.caixas.map((c) => el("span", { class: "tag-cx", style: `color:${c.cor};border-color:${c.cor}` }, `${c.nome} · ${c.nivel}`))),
          el("td", {}, el("span", { class: "pill " + pill[p.situacao] }, p.situacao === "Zeradas" ? "Zerada" : p.situacao), p.vendida ? el("small", { class: "sub" }, "vendeu nas últimas 48 h") : null),
          el("td", {}, el("button", { class: "btn branco-btn btn-peq", title: "Imprimir a etiqueta 60 × 40 deste SKU", onclick: () => abrirEtiquetas([], p.sku) }, "🏷 Etiqueta"))))))),
      d.total > d.itens.length ? el("p", { class: "linha-info" }, `Mostrando ${d.itens.length} de ${d.total} (as de mais unidades primeiro). Procure pelo SKU, peça ou caixa para achar qualquer uma; o ⬇ Excel leva todas.`) : null,
      d.itens.length ? null : el("p", { class: "vazio" }, cx.est.quando ? "Nenhuma peça com esse filtro." : "Clique em ⟳ ATUALIZAR DO BASELINKER para ler as caixas."));
  } else if (cx.modo === "multi") {
    const lista = await api.cx_multi(cx.todas, cx.busca);
    corpo.replaceChildren(
      el("label", { class: "rot", style: "display:flex;gap:8px;align-items:center;margin:14px 0;cursor:pointer" },
        el("input", { type: "checkbox", checked: cx.todas ? "" : null, onchange: (e) => { cx.todas = e.target.checked; cxDesenhar(); } }),
        "Mostrar todas (o padrão mostra só as que têm MENOS unidades do que caixas)"),
      el("div", { class: "lista-simples" }, ...lista.map((p, k) => el("div", {},
        el("span", { class: "s" }, String(k + 1).padStart(2, "0") + "."),
        el("span", {}, el("span", { class: "t" }, p.nome), el("span", { class: "s", style: "display:block" }, `SKU ${p.sku} · ${p.qtd} un. no total`)),
        el("span", {}, ...p.caixas.map((c) => el("span", { class: "tag-cx", style: `color:${c.cor};border-color:${c.cor}` }, `${c.nome} · ${c.nivel}`)))))),
      lista.length ? null : el("p", { class: "vazio" }, "Nenhuma peça em mais de uma caixa com esse filtro."));
  } else if (cx.modo === "livres") {
    await cxLivres(corpo);
  } else {
    const z = await api.cx_zeradas(cx.fzero, cx.busca);
    const pode = cx.est.pode_editar;
    const btn = el("button", { class: "btn", style: "background:#e5534b", disabled: !pode || !cx.marcZ.size ? "" : null, onclick: () => cxLimpar(z.itens) },
      `🗑 Excluir localização das marcadas (${cx.marcZ.size})`);
    corpo.replaceChildren(
      el("div", { class: "chips", style: "margin:14px 0 8px" },
        ...["Todas", "Só 1 localização", "Mais de 1 localização"].map((f) => chip(f, cx.fzero === f, () => { cx.fzero = f; cxDesenhar(); })),
        el("button", { class: "btn secundario", style: "margin-left:auto", onclick: () => { z.itens.forEach((p) => cx.marcZ.add(p.chave)); cxDesenhar(); } }, "☑ Marcar todas"),
        el("button", { class: "btn secundario", onclick: () => { cx.marcZ.clear(); cxDesenhar(); } }, "☐ Desmarcar"), pode ? btn : null),
      el("p", { class: "linha-info" }, `Estoque 0 mas ainda com caixa no BaseLinker. Limpar tira só a localização CX.` + (z.vendidas ? ` ${z.vendidas} peça(s) que venderam nas últimas 48 h não aparecem (podem ainda estar na caixa).` : "")),
      el("div", { class: "lista-simples" }, ...z.itens.map((p) => {
        const cb = el("input", { type: "checkbox", checked: cx.marcZ.has(p.chave) ? "" : null, disabled: pode ? null : "",
          onchange: (e) => { e.target.checked ? cx.marcZ.add(p.chave) : cx.marcZ.delete(p.chave); btn.textContent = `🗑 Excluir localização das marcadas (${cx.marcZ.size})`; btn.disabled = !cx.marcZ.size; } });
        return el("label", {}, cb,
          el("span", {}, el("span", { class: "t" }, p.nome), el("span", { class: "s", style: "display:block" }, `SKU ${p.sku} · local: ${p.local || p.caixas.join(" / ")}`)),
          el("span", {}, ...p.caixas.map((c) => { const q = posCaixa(c) || { cor: "#a39f97", nivel: "" }; return el("span", { class: "tag-cx", style: `color:${q.cor};border-color:${q.cor}` }, `${c} ${q.nivel}`); })));
      })),
      z.itens.length ? null : el("p", { class: "vazio" }, "Nenhuma peça zerada com localização. ✅"));
  }
}
// 📋 LIVRES E MÁXIMO: caixas livres até o máximo (vazias, sem peça / com peça zerada), as acima do máximo
// (com troca de caixa no BaseLinker) e as escritas errado ("CX 588."). Botão para imprimir as livres.
async function cxLivres(corpo) {
  corpo.replaceChildren(el("p", { class: "linha-info", style: "margin:18px 0" }, "⏳ Carregando as caixas livres... (lendo a lista de localizações do BaseLinker, pode levar uns 15 segundos)"));
  let d;
  try { d = await api.cx_livres(); }
  catch (e) { corpo.replaceChildren(el("p", { class: "linha-info alerta" }, "❌ Não consegui montar as caixas livres: " + (e && e.message || e))); return; }
  if (cx.modo !== "livres") return;  // trocou de aba enquanto carregava
  const pode = d.pode_editar && d.bl;
  const fila = d.livres.filter((x) => x.tipo !== "nao_criada").map((x) => x.nome).concat(d.livres.filter((x) => x.tipo === "nao_criada").map((x) => x.nome));
  const maxInput = el("input", { type: "number", min: "1", value: String(d.maximo), style: "width:110px", "aria-label": "Máximo de caixas" });
  const mover = async (de, para, n) => {
    para = String(para || "").trim();
    if (!/^cx\s*\d+$/i.test(para)) { aviso("Destino inválido: use o formato CX 914."); return; }
    if (!confirma(`Mudar ${n} peça(s) de ${de} para ${para.toUpperCase()} no BaseLinker?\n\nSó a localização muda (a caixa ${de} é trocada por ${para.toUpperCase()}). As outras localizações da peça ficam.`)) return;
    const r = await api.cx_mover(de, para);
    if (r.msg) aviso(r.msg);
    if (!r.ok) return;
    cxVigiar();
  };
  const cartao = (c, destino, rotuloBtn) => {
    const ent = el("input", { value: destino || "", placeholder: "CX 914", style: "width:120px", "aria-label": `Nova caixa para ${c.nome}` });
    const posDest = el("span", { class: "pos-cx" });
    const verPos = () => { const p = posCaixa(ent.value); posDest.textContent = p ? `→ ${p.nivel}` : ""; posDest.style.color = p ? p.cor : ""; };
    ent.addEventListener("input", verPos); verPos();
    return el("div", { class: "cartao-cx" },
      el("div", { class: "cartao-topo" },
        el("strong", {}, c.nome),
        c.nivel ? el("span", { class: "pos-cx", style: `color:${c.cor};border-color:${c.cor}`, title: "Posição na estante (grupos de 6)" }, c.nivel) : null,
        el("span", { class: "rot" }, c.pecas.length ? `${c.pecas.length} peça(s) · ${c.pecas.reduce((a, p) => a + Math.max(0, p.qtd), 0)} un.` : "sem peça: só está criada no BaseLinker (pode apagar lá)"),
        pode && c.pecas.length ? el("span", { class: "mover" }, el("span", { class: "rot" }, "mudar para"), ent, posDest,
          el("button", { class: "btn btn-peq", onclick: () => mover(c.nome, ent.value, c.pecas.length) }, rotuloBtn)) : null),
      c.pecas.length ? el("div", { class: "lista-simples" }, ...c.pecas.map((p) => el("div", { style: "grid-template-columns:auto minmax(0,1fr) auto" },
        el("span", { class: "s" }, p.sku), el("span", { class: "t" }, p.nome),
        el("span", { class: "s", style: `color:${p.qtd > 0 ? "#efece6" : "#ff6a2b"}` }, `${p.qtd} un.`)))) : null);
  };
  const vz = d.livres.filter((x) => x.tipo !== "nao_criada"), nc = d.livres.filter((x) => x.tipo === "nao_criada");
  const comPeca = d.acima.filter((c) => c.pecas.length);
  // 3 colunas lado a lado, cada uma separada POR ANDAR (cor = andar da estante); clique na caixa = marcar
  const marc = { vz: new Set(), nc: new Set(), ac: new Set() };
  const acimaLista = d.acima.map((c) => ({ nome: c.nome, nivel: c.nivel, cor: c.cor, tipo: "acima", extra: c.pecas.length ? `${c.pecas.length}pç` : "vazia" }));
  const escolhidas = (g, lista) => marc[g].size ? lista.map((x) => x.nome).filter((n) => marc[g].has(n)) : lista.map((x) => x.nome);
  const rotulo = (g, lista, txt) => `${txt} ${marc[g].size ? `(${marc[g].size} marcadas)` : `(todas · ${lista.length})`}`;
  const coluna = (g, titulo, desc, lista, botoes) => {
    const btns = botoes.map(([txt, cls, acao]) => { const b = el("button", { class: "btn btn-peq " + cls, onclick: () => acao(escolhidas(g, lista)) }); b.dataset.txt = txt; return b; });
    const rot = () => btns.forEach((b) => { b.textContent = rotulo(g, lista, b.dataset.txt); });
    const andares = {};
    lista.forEach((x) => (andares[x.nivel || "?"] = andares[x.nivel || "?"] || []).push(x));
    const corpoCol = el("div", { class: "andares" }, ...(lista.length ? Object.keys(andares).sort((a, b) => parseInt(a) - parseInt(b)).map((a) =>
      el("div", { class: "andar" }, el("em", { style: `color:${andares[a][0].cor}` }, a),
        el("div", { class: "chips-cx" }, ...andares[a].map((x) => {
          const c = el("button", { class: "chip-cx", style: `color:${x.cor};border-color:${x.cor};background:transparent`, title: x.tipo === "zerada" ? "Zerada: tem peça com estoque 0 cadastrada" : "" },
            x.nome, x.tipo === "zerada" ? el("sup", {}, "z") : x.extra ? el("sup", {}, x.extra) : null);
          c.addEventListener("click", () => {
            marc[g].has(x.nome) ? marc[g].delete(x.nome) : marc[g].add(x.nome);
            const on = marc[g].has(x.nome);
            c.classList.toggle("marcada", on); c.style.background = on ? x.cor + "38" : "transparent";
            rot();
          });
          return c;
        }))))
      : [el("p", { class: "s mudo", style: "padding:10px" }, "Nenhuma. ✅")]));
    rot();
    return el("div", { class: "col-livres" },
      el("div", { class: "col-cab" }, el("h4", {}, titulo, el("span", {}, String(lista.length))), el("small", {}, desc)),
      corpoCol, lista.length ? el("div", { class: "col-pe" }, ...btns) : null);
  };
  const criar = async (nomes) => {
    const ex = nomes.slice(0, 12).join(", ") + (nomes.length > 12 ? ` ...e mais ${nomes.length - 12}` : "");
    if (!confirma(`Criar ${nomes.length} caixa(s) na lista de localizações do BaseLinker?\n\n${ex}\n\nSó cria a localização (vazia). Nenhuma peça é alterada.`)) return;
    const r = await api.cx_criar(nomes);
    if (r.msg) aviso(r.msg);
    if (!r.ok) return;
    cxVigiar();
  };
  const colunas = el("div", { class: "cols-livres" },
    coluna("vz", "Vazias / zeradas", `criadas no BaseLinker, sem estoque · z = peça com estoque 0`, vz,
      [["🏷 Etiqueta da caixa", "", abrirEtiquetaCaixa], ["🖨 Lista", "secundario", () => abrirLivresImprimir(["vazias"])]]
        .concat(pode ? [["🗑 Excluir", "secundario excluir", (n) => cxExcluir(marc.vz.size ? n : [])]] : [])),
    coluna("nc", "Não criadas", d.lista_bl ? "números até o máximo que faltam no BaseLinker" : "⚠ sem a lista de localizações do BaseLinker", nc,
      (pode ? [["➕ Criar no BaseLinker", "laranja", criar]] : []).concat([["🏷 Etiqueta da caixa", "secundario", abrirEtiquetaCaixa], ["🖨 Lista", "secundario", () => abrirLivresImprimir(["nao_criadas"])]])),
    coluna("ac", `Acima de ${d.maximo}`, "número maior que o máximo · mude as com peça (abaixo)", acimaLista,
      [["🏷 Etiqueta da caixa", "secundario", abrirEtiquetaCaixa], ["🖨 Lista", "secundario", () => abrirLivresImprimir(["acima"])]]
        .concat(pode ? [["🗑 Excluir", "secundario excluir", (n) => cxExcluir(marc.ac.size ? n : [])]] : [])));
  corpo.replaceChildren(
    el("div", { class: "chips", style: "margin:14px 0 8px;align-items:center" },
      el("span", { class: "rot" }, "Máximo de caixas"), maxInput,
      d.pode_editar ? el("button", { class: "btn secundario btn-peq", onclick: async () => { const r = await api.cx_max_salvar(maxInput.value); aviso(r.msg); if (r.ok) cxDesenhar(); } }, "Salvar") : null,
      el("button", { class: "btn branco-btn", style: "margin-left:auto", onclick: () => abrirLivresImprimir() }, "🖨 Imprimir lista"),
      el("button", { class: "btn secundario", onclick: async () => { const r = await api.cx_exportar("livres"); aviso(r.msg); } }, "⬇ Excel")),
    el("p", { class: "linha-info" }, `Caixas de 1 a ${d.maximo}: ${d.ocupadas} com peça · ${d.livres.length} livres` +
      (d.quando ? ` · peças lidas do BaseLinker em ${d.quando}` : "") + (d.lista_bl ? "" : " · ⚠ sem a lista de localizações do BaseLinker: não dá para separar as não criadas")),
    el("p", { class: "linha-info" }, "Clique nas caixas para marcar: os botões de baixo valem só para as marcadas (sem marcar = todas do grupo). Cor = andar da estante."),
    colunas,
    comPeca.length ? el("h3", { class: "titulo-sec" }, `Mudar as acima de ${d.maximo} (${comPeca.length} com peça)`) : null,
    el("p", { class: "linha-info" }, d.acima.length ? `Caixas com número maior que ${d.maximo}: ${comPeca.length} com peça (escolha a caixa livre e clique em Mudar; a sugestão já vem preenchida) · ${d.acima.length - comPeca.length} só criadas, sem peça.` : `Nenhuma caixa acima de ${d.maximo}. ✅`),
    ...comPeca.map((c) => cartao(c, fila.shift(), "Mudar")),
    d.erradas.length || d.repetidas.length ? el("h3", { class: "titulo-sec" }, `Fora da regra CX (${d.erradas.length})`) : null,
    d.erradas.length ? el("p", { class: "linha-info" }, "A regra é \"CX\" maiúsculo + 1 espaço + número (ex.: CX 07, CX 811). Com peça: clique em Corrigir e o app acerta as peças e a lista de localizações no BaseLinker. Sem peça: clique em Acertar.") : null,
    ...d.erradas.map((c) => c.pecas.length ? cartao(c, c.certo, "Corrigir")
      : el("div", { class: "cartao-cx" }, el("div", { class: "cartao-topo" }, el("strong", {}, `"${c.nome}"`),
          el("span", { class: "rot" }, `sem peça · só na lista de localizações do BaseLinker`),
          pode ? el("span", { class: "mover" }, el("button", { class: "btn btn-peq", onclick: async () => {
            if (!confirma(`Acertar "${c.nome}" na lista de localizações do BaseLinker?

Se ${c.certo} ainda não existe, "${c.nome}" é renomeada para ${c.certo}.
Se ${c.certo} já existe, "${c.nome}" é apagada (é a mesma caixa).

Nenhuma peça muda.`)) return;
            const r = await api.cx_local_acertar(c.nome);
            if (r.msg) aviso(r.msg);
            if (r.ok) cxVigiar();
          } }, `Acertar para ${c.certo}`)) : null))),
    // repetidas: o espaço sobrando aparece como ␣ (na tela "CX 811" e "CX 811 " pareciam iguais)
    ...d.repetidas.map((x) => el("div", { class: "cartao-cx" }, el("div", { class: "cartao-topo" },
      el("strong", {}, `Repetida: CX ${x.n}`),
      el("span", { class: "rot" }, "na lista do BaseLinker: " + x.nomes.map((n) => `"${n.replace(/ /g, "␣")}"`).join(" e ") + " (␣ = espaço)"),
      pode ? el("span", { class: "mover" }, ...x.nomes.filter((n) => n !== `CX ${String(x.n).padStart(2, "0")}`).map((n) =>
        el("button", { class: "btn btn-peq", onclick: async () => {
          if (!confirma(`Acertar "${n.replace(/ /g, "␣")}" na lista do BaseLinker?

Como CX ${String(x.n).padStart(2, "0")} já existe, essa repetida é APAGADA da lista (é a mesma caixa). Nenhuma peça muda.`)) return;
          const r = await api.cx_local_acertar(n);
          if (r.msg) aviso(r.msg);
          if (r.ok) cxVigiar();
        } }, `Apagar "${n.replace(/ /g, "␣")}"`))) : null))),
    pode ? null : el("p", { class: "linha-info alerta" }, d.bl ? "Só master ou administrador muda caixas." : "BaseLinker desativado: dá para ver, mas não para mudar."));
}
async function cxExcluir(nomes) {
  if (!nomes.length) { aviso("Marque as caixas que quer excluir (clique nelas)."); return; }
  const ex = nomes.slice(0, 12).join(", ") + (nomes.length > 12 ? ` ...e mais ${nomes.length - 12}` : "");
  if (!confirma(`EXCLUIR ${nomes.length} caixa(s) da lista de localizações do BaseLinker?\n\n${ex}\n\nSó caixa sem nenhuma peça pode ser excluída. Isso não dá para desfazer pelo app (dá para criar de novo).`)) return;
  const r = await api.cx_excluir(nomes);
  if (r.msg) aviso(r.msg);
  if (r.ok) cxVigiar();
}

// ---------------------------------------------------------------- ESTOQUE → SKUs
async function skuDesenhar(corpo) {
  const d = await api.sku_lista(cx.fsku, cx.busca);
  if (cx.parte !== "skus") return;
  const marc = cx.marcSku;
  const btnImp = el("button", { class: "btn branco-btn", onclick: () => {
    if (!marc.size) { aviso("Marque os SKUs (☐) que quer imprimir."); return; }
    abrirEtiquetas([], [...marc].join("\n"));
  } });
  const rot = () => { btnImp.textContent = `🏷 Imprimir etiquetas (${marc.size} marcado${marc.size === 1 ? "" : "s"})`; };
  rot();
  const caixaTag = (c) => el("span", { class: "tag-cx", style: `color:${c.cor};border-color:${c.cor}` }, `${c.nome} · ${c.nivel}`);
  const linhas = d.itens.map((p) => {
    const cb = el("input", { type: "checkbox", checked: marc.has(p.sku), "aria-label": `Marcar ${p.sku}`,
      onchange: () => { cb.checked ? marc.add(p.sku) : marc.delete(p.sku); rot(); } });
    return el("tr", {},
      el("td", {}, cb),
      el("td", { class: "ped" }, p.sku),
      el("td", { class: "peca" }, el("a", { href: "#", class: "link-ficha", onclick: (ev) => { ev.preventDefault(); abrirFichaSku(p.chave); } }, p.nome),
        el("small", { class: "sub" }, (p.pn ? `PN ${p.pn}` : "") + (p.incompleto.length ? `${p.pn ? " · " : ""}⚠ ${p.incompleto.join(", ")}` : "")),
        p.vendida ? el("small", { class: "sub" }, "vendeu nas últimas 48 h") : null),
      el("td", { class: "num qtd" + (p.qtd <= 0 ? " zero" : "") }, String(p.qtd)),
      el("td", {}, ...p.caixas.map(caixaTag), ...p.outros.map((o) => el("span", { class: "tag-cx", style: "color:#a39f97;border-color:#a39f97" }, o)),
        !p.caixas.length && !p.outros.length ? el("span", { class: "pill vermelho" }, "sem localização") : null),
      el("td", {}, el("button", { class: "btn branco-btn btn-peq", title: "Imprimir a etiqueta 60 × 40 deste SKU", onclick: () => abrirEtiquetas([], p.sku) }, "🏷")));
  });
  const filtros = ["Com estoque", "Zeradas", "Sem localização", "Em mais de uma caixa", "Cadastro incompleto", "Todos"];
  corpo.replaceChildren(
    el("div", { class: "chips", style: "margin:14px 0 8px;align-items:center" },
      ...filtros.map((f) => chip(`${f} ${(d.conta[f] ?? 0).toLocaleString("pt-BR")}`, cx.fsku === f, () => { cx.fsku = f; cxDesenhar(); })),
      el("span", { style: "margin-left:auto;display:flex;gap:8px" },
        el("button", { class: "btn secundario btn-peq", onclick: () => { d.itens.forEach((p) => marc.add(p.sku)); cxDesenhar(); } }, "☑ Marcar os da lista"),
        marc.size ? el("button", { class: "btn secundario btn-peq", onclick: () => { marc.clear(); cxDesenhar(); } }, "Desmarcar") : null,
        btnImp,
        el("button", { class: "btn secundario", onclick: async () => { const r = await api.cx_exportar("skus", "Todas", false, false, 0, cx.busca, false, "Todas", cx.fsku); aviso(r.msg); } }, "⬇ Excel"))),
    el("p", { class: "linha-info" }, cx.fsku === "Cadastro incompleto" && !d.tem_pn
      ? "⚠ Para achar os SKUs sem PN OEM, clique uma vez em ⟳ Atualizar do BaseLinker (a leitura nova guarda o PN)."
      : `${d.total.toLocaleString("pt-BR")} SKU(s) · procure por SKU, nome/título, PN OEM ou caixa no campo acima · clique no nome para ver a ficha.`),
    el("div", { class: "rolagem-estoque" }, el("table", { class: "tabela-estoque" },
      el("thead", {}, el("tr", {}, ...["", "SKU", "Peça", "Un.", "Onde está", ""].map((h, k) => el("th", k === 3 ? { class: "num" } : {}, h)))),
      el("tbody", {}, ...linhas))),
    d.total > d.itens.length ? el("p", { class: "linha-info" }, `Mostrando ${d.itens.length} de ${d.total} (os de mais unidades primeiro). Procure para achar qualquer um; o ⬇ Excel leva todos.`) : null,
    d.itens.length ? null : el("p", { class: "vazio" }, d.quando ? "Nenhum SKU com esse filtro." : "Clique em ⟳ Atualizar do BaseLinker para ler o estoque."));
}
async function abrirFichaSku(chave) {
  const f = await api.sku_ficha(chave);
  if (!f) { aviso("SKU não encontrado (atualize do BaseLinker)."); return; }
  const linha = (rot, ...val) => el("div", { class: "ficha-linha" }, el("span", { class: "rot" }, rot), el("span", {}, ...val));
  abrirModal("ficha-sku",
    el("p", { class: "rot" }, `SKU ${f.sku}` + (f.variante ? " · variante" : "")),
    el("h2", { class: "ouro", style: "margin-top:4px" }, f.nome),
    el("div", { class: "ficha" },
      linha("PN OEM", f.pn || "— (sem PN)"),
      linha("Estoque", `${f.qtd} un.`),
      linha("Caixas", ...(f.caixas.length ? f.caixas.map((c) => el("span", { class: "tag-cx", style: `color:${c.cor};border-color:${c.cor}` }, `${c.nome} · ${c.posicao}`)) : ["—"])),
      f.outros.length ? linha("Outras localizações", f.outros.join(" · ")) : null,
      linha("Vendas", f.vendida ? "vendeu nas últimas 48 h" : "nenhuma venda nas últimas 48 h"),
      linha("Cadastro", f.incompleto.length ? "⚠ " + f.incompleto.join(", ") : "ok")),
    el("div", { class: "botoes" },
      el("button", { class: "btn branco-btn", onclick: () => { fecharModal(); abrirEtiquetas([], f.sku); } }, "🏷 Imprimir etiqueta"),
      f.caixas.length ? el("button", { class: "btn secundario", onclick: () => {
        fecharModal(); cx.parte = "caixas"; cx.modo = "mapa"; cx.busca = f.caixas[0].nome; $("cx-busca").value = cx.busca; cx.sel = ""; cxDesenhar();
      } }, "📦 Ver a caixa no mapa") : null,
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")));
}
async function avisoFila(d, msg) { // impressora com trabalhos parados = desligada / não conectada
  if (d && d.parados) { msg.textContent = `⚠ ${d.impressora} tem ${d.parados} impressão(ões) PARADA(S) na fila: ela parece desligada ou não conectada. Escolha outra impressora na lista.`; msg.className = "msg erro"; }
}
async function abrirEtiquetaCaixa(nomes) {
  let d = null;
  nomes = [...(nomes || [])];
  const campo = el("input", { "data-sem-coletor": "1", style: "flex:1;min-width:240px", value: nomes.join(", "),
    placeholder: "caixas: 850, 851 ou faixa 900-905",
    oninput: () => { nomes = [campo.value]; clearTimeout(campo.t); campo.t = setTimeout(carregar, 350); } });
  const msg = el("p", { class: "msg" });
  const tit = el("p", { class: "passo" });
  const imgs = el("div", { style: "display:flex;gap:12px;flex-wrap:wrap;justify-content:center;align-items:flex-start" });
  const sel = el("select", { "aria-label": "Impressora", onchange: () => carregar() });
  const carregar = async () => {
    msg.textContent = "Montando...";
    d = await api.cx_etiqueta_caixa(nomes, sel.value || null);
    if (!sel.options.length) sel.replaceChildren(...d.impressoras.map((p) => el("option", { value: p }, p)));
    sel.value = d.impressora;
    if (!d.n) { tit.textContent = "Digite a(s) caixa(s) acima."; imgs.replaceChildren(); msg.textContent = ""; return; }
    tit.textContent = `Etiqueta ${d.papel} (o tamanho vem da impressora) · ${d.n} caixa(s): ${d.nomes.slice(0, 8).join(", ")}${d.n > 8 ? "..." : ""}`;
    imgs.replaceChildren(...d.etiquetas.map((src) => el("img", { src, alt: "Prévia da etiqueta da caixa", style: "max-width:260px;max-height:340px;background:#fff;border-radius:6px" })),
      d.n > 3 ? el("p", { class: "s mudo" }, `+ ${d.n - 3} iguais`) : "");
    msg.textContent = "";
    avisoFila(d, msg);
  };
  abrirModal("etq-caixa",
    el("h2", { class: "ouro" }, "🏷 Etiqueta da caixa"),
    el("p", { class: "linha-info" }, "Nome da caixa em faixa preta + código de barras (o coletor lê a caixa). Para colar na caixa."),
    el("div", { class: "barra-lista" }, el("label", {}, "Caixas"), campo),
    tit, imgs,
    el("div", { class: "botoes" },
      el("button", { class: "btn branco-btn", onclick: async () => { const r = await api.cx_etiqueta_caixa_imprimir(nomes, sel.value); msg.textContent = r.msg; msg.className = "msg " + (r.ok ? "ok" : "erro"); } }, "🖨 Imprimir"), sel,
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")),
    msg);
  await carregar();
}
async function abrirLivresImprimir(grupos) {
  let i = 0, d = null;
  const marc = new Set(grupos && grupos.length ? grupos : ["vazias", "nao_criadas", "acima"]);
  const img = el("img", { alt: "Prévia da etiqueta" });
  const tit = el("p", { class: "passo" });
  const msg = el("p", { class: "msg" });
  const sel = el("select", { "aria-label": "Impressora", onchange: () => carregar() });
  const ant = el("button", { class: "redondo", onclick: () => { i = Math.max(0, i - 1); mostrar(); } }, "◀");
  const prox = el("button", { class: "redondo", onclick: () => { i = Math.min(d.etiquetas.length - 1, i + 1); mostrar(); } }, "▶");
  const rotulos = { vazias: "Vazias / zeradas", nao_criadas: "Não criadas no BaseLinker", acima: "Acima do máximo" };
  const caixasMarc = {};
  const escolha = el("div", { class: "chips", style: "margin:4px 0 10px;flex-wrap:wrap" },
    ...Object.keys(rotulos).map((g) => {
      const cb = el("input", { type: "checkbox", checked: marc.has(g), onchange: () => { cb.checked ? marc.add(g) : marc.delete(g); carregar(); } });
      caixasMarc[g] = el("span", { class: "rot" }, "");
      return el("label", { class: "chip", style: "display:inline-flex;gap:6px;align-items:center;cursor:pointer" }, cb, rotulos[g], caixasMarc[g]);
    }));
  const mostrar = () => {
    if (!d.etiquetas.length) { img.removeAttribute("src"); tit.textContent = marc.size ? "Nenhuma caixa nos grupos marcados." : "Marque pelo menos um grupo."; return; }
    i = Math.min(i, d.etiquetas.length - 1);
    img.src = d.etiquetas[i]; tit.textContent = `Etiqueta ${d.papel} · ${i + 1} de ${d.etiquetas.length} · ${d.n} caixa(s)`;
    ant.disabled = i === 0; prox.disabled = i >= d.etiquetas.length - 1;
  };
  const carregar = async () => {
    msg.textContent = "Montando...";
    d = await api.cx_livres_previa([...marc], sel.value || null);
    if (!sel.options.length) { sel.replaceChildren(...d.impressoras.map((p) => el("option", { value: p }, p))); sel.value = d.impressora; }
    for (const g in caixasMarc) caixasMarc[g].textContent = `(${d.conta[g]})`;
    rotulos.acima && (escolha.children[2].childNodes[1].textContent = `Acima de ${d.maximo}`);
    msg.textContent = "";
    avisoFila(d, msg);
    mostrar();
  };
  const res = (r) => { msg.textContent = r.msg; msg.className = "msg " + (r.ok ? "ok" : "erro"); };
  abrirModal("livres",
    el("h2", { class: "ouro" }, "🖨 Imprimir caixas"),
    el("p", { class: "linha-info" }, "Marque o que vai na etiqueta (cada grupo sai com o nome escrito):"),
    escolha,
    el("div", { class: "lista-img" }, el("div", {}, tit, img, el("div", { style: "display:flex;gap:8px;justify-content:center;margin-top:8px" }, ant, prox))),
    el("div", { class: "botoes" },
      el("button", { class: "btn branco-btn", onclick: async () => {
        if (!marc.size) { aviso("Marque pelo menos um grupo."); return; }
        res(await api.cx_livres_imprimir(sel.value, [...marc]));
      } }, "🖨 Imprimir"), sel,
      el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")),
    msg);
  await carregar();
  sel.replaceChildren(...d.impressoras.map((p) => el("option", { value: p }, p)));
  sel.value = d.impressora;
}
async function cxLimpar(itens) {
  const marc = itens.filter((p) => cx.marcZ.has(p.chave));
  if (!marc.length) return;
  const ex = marc.slice(0, 8).map((p) => `•  ${p.sku}  —  ${p.caixas.join("  ·  ")}`).join("\n") + (marc.length > 8 ? `\n...e mais ${marc.length - 8}` : "");
  if (!confirma(`Tirar a localização (CX...) de ${marc.length} peça(s) ZERADA(S) no BaseLinker?\n\n${ex}\n\nSó a localização CX é apagada. Se a peça voltou a ter estoque, ela não é alterada.`)) return;
  const r = await api.cx_limpar(marc.map((p) => p.chave));
  if (!r.ok) { aviso(r.msg); return; }
  cx.marcZ.clear();
  cxVigiar();
}

// ---------------------------------------------------------------- etiquetas de SKU 60 x 40
async function abrirEtiquetas(caixasIniciais, skuAvulso = "", modoInicial = "Por caixa") {
  const st = { modo: modoInicial, busca: "", marc: new Set(caixasIniciais), skus: new Set(), itens: [], fora: new Set(), imps: null };
  const lista1 = el("div", { class: "lista-etq" });
  const lista3 = el("div", { class: "lista-etq", style: "max-height:380px" });
  const conta1 = el("p", { class: "passo" }), conta3 = el("p", { class: "passo" });
  const infoEtq = el("p", { class: "msg" });
  const previa = el("img", { class: "etq-previa", alt: "Prévia da etiqueta" });
  const avulsos = el("textarea", { rows: 3, "data-sem-coletor": "1", placeholder: "SKUs avulsos: um por linha ou vírgula",
    oninput: () => { clearTimeout(avulsos.t); avulsos.t = setTimeout(() => buscar(), 500); } });
  const sel = el("select", { "aria-label": "Impressora" });
  const porUnid = el("input", { type: "checkbox" });
  const selModelo = el("select", { "aria-label": "Modelo da etiqueta", onchange: async () => { await api.etq_modelo(selModelo.value); desenhar3(); } });
  const semLocal = el("div");
  const modos = el("span");
  const desenhar1 = async () => {
    modos.replaceChildren(seg([["Por caixa", "Por caixa"], ["Por SKU", "Por SKU"]], st.modo, (v) => { st.modo = v; desenhar1(); }));
    const l = await api.etq_caixas(st.modo, st.busca);
    lista1.replaceChildren(...(l.length ? l : [{ vazio: true }]).map((c) => c.vazio
      ? el("p", { class: "s", style: "padding:8px" }, st.modo === "Por SKU" ? "Digite o SKU ou o nome da peça acima." : "Nenhuma caixa (atualize do BaseLinker).")
      : c.aviso
      ? el("p", { class: "s", style: "padding:8px;color:#e0a526" }, c.caixa)
      : c.bl
      ? el("button", { onclick: () => {  // SKU sem localização / fora de CX: vai para os avulsos e busca no BaseLinker
          const atuais = avulsos.value.split(/[,;\s]+/).map((x) => x.trim().toUpperCase());
          if (!atuais.includes(c.sku.toUpperCase())) avulsos.value = (avulsos.value.trim() ? avulsos.value.trim() + "\n" : "") + c.sku;
          buscar();
        } }, el("span", {}, `🔎 "${c.sku}" sem caixa / outra localização: procurar no BaseLinker`), el("span", { class: "s" }, ""))
      : el("button", { class: (st.modo === "Por SKU" ? st.skus.has(c.id) : st.marc.has(c.id)) ? "on" : "",
          onclick: () => { const s = st.modo === "Por SKU" ? st.skus : st.marc; s.has(c.id) ? s.delete(c.id) : s.add(c.id); desenhar1(); buscar(); } },
          el("span", {}, `${(st.modo === "Por SKU" ? st.skus.has(c.id) : st.marc.has(c.id)) ? "☑" : "☐"} ` + (st.modo === "Por SKU" ? `${c.sku} · ${c.caixa} · ${c.nome}` : c.caixa)),
          el("span", { style: `color:${c.cor || "#a39f97"}` }, st.modo === "Por SKU" ? c.nivel : `${c.nivel} · ${c.skus} SKU(s)`))));
    conta1.textContent = `${st.marc.size} caixa(s) · ${st.skus.size} SKU(s) avulso(s) marcados`;
  };
  const marcarPorCor = async (tipo) => {
    st.modo = "Por caixa";
    const l = await api.etq_caixas("Por caixa", "");
    st.marc = new Set(l.filter((c) => tipo === "cima" ? String(c.nivel).startsWith("6") : c.cor === "#e5534b").map((c) => c.id));
    desenhar1(); buscar();
  };
  const desenhar3 = () => {
    lista3.replaceChildren(...st.itens.map((x) => el("button", { class: (st.fora.has(x.id) ? "fora" : "on") + (x.pn ? "" : " sem-pn"),
      onclick: () => { st.fora.has(x.id) ? st.fora.delete(x.id) : st.fora.add(x.id); desenhar3(); } },
      el("span", {}, `${st.fora.has(x.id) ? "☐" : "☑"} ${x.sku} · ${x.nome.slice(0, 46)}`), el("span", { class: "s" }, `${x.caixa} · ${x.pn || "sem PN"}`))));
    const esc = st.itens.filter((x) => !st.fora.has(x.id));
    conta3.textContent = `3) SKUs (clique para tirar ou pôr) · ${esc.length} de ${st.itens.length}`;
    if (esc.length) api.etq_previa(esc[0].id).then((src) => { previa.src = src; }); else previa.removeAttribute("src");
  };
  // monta sozinho a cada marcação, com a lista guardada (sem esperar o BaseLinker); "Conferir" vai no BaseLinker
  const buscar = async (doBl = false) => {
    const vez = (buscar.vez = (buscar.vez || 0) + 1);
    if (!st.marc.size && !st.skus.size && !avulsos.value.trim()) {
      st.itens = []; st.fora.clear(); desenhar3(); semLocal.replaceChildren();
      infoEtq.textContent = "Marque caixas ou SKUs: a lista aparece na hora."; infoEtq.className = "msg"; return;
    }
    infoEtq.textContent = doBl ? "⏳ Conferindo no BaseLinker..." : "⏳ Montando..."; infoEtq.className = "msg alerta";
    const r = await api.etq_buscar([...st.marc], [...st.skus], avulsos.value, doBl);
    if (vez !== buscar.vez) return;  // já marcou outra coisa: vale a busca mais nova
    if (!r.ok) { infoEtq.textContent = r.msg; infoEtq.className = "msg erro"; return; }
    st.itens = r.itens; st.fora.clear();
    infoEtq.textContent = (r.faltam.length ? "⚠ SKU(s) NÃO encontrado(s): " + r.faltam.join(", ") : `✅ Dados da ${r.fonte}. Sem PN OEM em laranja.`)
      + (r.zerados.length ? `\n⏭ ${r.zerados.length} peça(s) com estoque 0 ficaram de fora: ${r.zerados.slice(0, 12).join(", ")}${r.zerados.length > 12 ? "..." : ""}` : "");
    infoEtq.className = "msg " + (r.faltam.length ? "alerta" : "ok");
    desenhar3();
    const sem = st.itens.filter((x) => !(x.locais || []).length && x.pid);
    semLocal.replaceChildren();
    if (sem.length) {
      const vazias = await api.etq_vazias();
      semLocal.append(el("p", { class: "msg alerta", style: "font-weight:600" }, `⚠ ${sem.length} SKU(s) SEM LOCALIZAÇÃO: escolha uma caixa (as mais vazias primeiro) e COLOQUE (grava no BaseLinker), ou NÃO COLOQUE.`),
        ...(sem.length > 30 ? [el("p", { class: "s" }, `(mostrando 30 de ${sem.length} - todas podem ser impressas mesmo sem local)`)] : []),
        ...sem.slice(0, 30).map((x) => {
          const s = el("select", {}, ...vazias.map((v) => el("option", { value: v.caixa }, `${v.caixa} · ${v.nivel} · ${v.qtd} un.`)));
          const r2 = el("span", { class: "s" });
          return el("div", { class: "linha", style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px" },
            el("span", { style: "min-width:280px" }, `${x.sku} · ${x.nome.slice(0, 40)}`), s,
            el("button", { class: "btn verde-btn", onclick: async () => {
              if (!confirma(`Gravar a localização ${s.value} no BaseLinker para o SKU ${x.sku}?`)) return;
              r2.textContent = "gravando...";
              const rr = await api.etq_colocar(x.id, s.value);
              r2.textContent = (rr.ok ? "✅ " : "❌ ") + rr.msg;
              if (rr.ok) { x.locais = [s.value]; x.caixa = s.value; desenhar3(); }
            } }, "✔ Colocar"),
            el("button", { class: "btn secundario", onclick: () => { r2.textContent = "fica sem local"; } }, "✖ Não colocar"), r2);
        }));
    }
  };
  const res = (r) => { infoEtq.textContent = r.msg; infoEtq.className = "msg " + (r.ok ? "ok" : "erro"); };
  const ids = () => st.itens.filter((x) => !st.fora.has(x.id)).map((x) => x.id);
  abrirModal("etiquetas",
    el("h2", { class: "ouro" }, "🏷 Etiquetas de SKU"),
    el("div", { class: "etq-grade" },
      el("div", {},
        el("p", { class: "passo" }, "1) Caixas"), modos,
        el("input", { placeholder: "procurar caixa ou SKU", style: "width:100%;margin-top:8px", oninput: (e) => { st.busca = e.target.value; clearTimeout(desenhar1.t); desenhar1.t = setTimeout(desenhar1, 200); } }),
        el("div", { class: "chips", style: "margin:8px 0" },
          el("button", { class: "chip azul", onclick: () => marcarPorCor("cima") }, "⬆ Marcar as de cima"),
          el("button", { class: "chip verm", onclick: () => marcarPorCor("verm") }, "🟥 Marcar as vermelhas"),
          el("button", { class: "chip", onclick: () => { st.marc.clear(); st.skus.clear(); desenhar1(); } }, "Limpar")),
        lista1, conta1, el("p", { class: "passo" }, "E/ou SKUs avulsos"), avulsos,
        el("button", { class: "btn secundario", style: "width:100%;margin-top:8px", title: "Normalmente não precisa: usa a lista do último Atualizar do BaseLinker", onclick: () => buscar(true) }, "🔄 Conferir no BaseLinker (opcional)")),
      el("div", {}, conta3, lista3, infoEtq, semLocal),
      el("div", {},
        el("p", { class: "passo" }, "4) Prévia"), previa,
        el("p", { class: "passo" }, "Modelo"), selModelo,
        el("p", { class: "passo" }, "Impressora"), sel,
        el("label", { class: "rot", style: "display:flex;gap:8px;align-items:center;margin-top:8px;cursor:pointer" }, porUnid, "1 etiqueta por unidade (estoque 3 = 3 etiquetas)"),
        el("div", { class: "botoes" },
          el("button", { class: "btn branco-btn", onclick: async () => res(await api.etq_imprimir(ids(), sel.value, porUnid.checked)) }, "🖨 Imprimir"),
          el("button", { class: "btn secundario", onclick: async () => res(await api.etq_pdf(ids())) }, "💾 Salvar PDF")),
        el("p", { class: "s mudo", style: "font:400 11px var(--mono);margin-top:8px" }, "⚠ Imprima em TAMANHO REAL (100%), nunca em \"ajustar à página\"."))),
    el("div", { class: "botoes" }, el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")));
  $("janela").classList.add("larga");
  st.imps = await api.etq_impressoras();
  sel.replaceChildren(...st.imps.impressoras.map((p) => el("option", { value: p }, p)));
  sel.value = st.imps.impressora;
  selModelo.replaceChildren(...st.imps.modelos.map(([v, t]) => el("option", { value: v }, t)));
  selModelo.value = st.imps.modelo;
  desenhar1();
  if (skuAvulso) avulsos.value = skuAvulso; // 🏷 da lista de estoque: já vem com o SKU
  buscar();
}

// ================================================================ USUÁRIOS (só master)
const usr = { sel: null };
async function usrAbrir() {
  const t = $("tela-usr");
  const d = await api.usr_lista();
  if (!d.ok) { t.replaceChildren(el("p", { class: "vazio" }, d.msg)); return; }
  const msg = el("p", { class: "linha-info", id: "usr-msg" });
  const campos = { nome: el("input", { placeholder: "Nome" }), email: el("input", { placeholder: "E-mail" }),
    senha: el("input", { type: "password", placeholder: "Senha (mínimo 6)" }), senha2: el("input", { type: "password", placeholder: "Repetir a senha" }) };
  let nivel = "operador";
  const niv = el("span");
  const desenharNivel = () => niv.replaceChildren(seg([["operador", "Usuário"], ["admin", "Administrador"]], nivel, (v) => { nivel = v; desenharNivel(); }));
  desenharNivel();
  const r = (x) => { info("usr-msg", x.msg, x.ok ? "ok" : "erro"); if (x.ok) usrAbrir(); };
  const u = d.usuarios.find((x) => x.id === usr.sel);
  const tokenIn = el("input", { type: "password", placeholder: "cole o token novo do BaseLinker" });
  t.replaceChildren(
    el("div", { class: "cab-tela" }, el("h1", {}, "Usuários"), el("span", { class: "rot" }, "logins guardados criptografados neste computador")),
    msg,
    sec("/01", "Logins cadastrados", "clique para escolher"),
    el("table", {}, el("thead", {}, el("tr", {}, ...["Nome", "E-mail", "Nível", "Situação", "Último acesso"].map((h) => el("th", {}, h)))),
      el("tbody", {}, ...d.usuarios.map((x) => el("tr", { class: "clic " + (x.id === usr.sel ? "usr-sel" : ""), onclick: () => { usr.sel = x.id; usrAbrir(); } },
        el("td", { class: "peca" }, x.nome), el("td", { class: "ped" }, x.email), el("td", {}, x.nivel),
        el("td", {}, el("span", { class: "pill " + (x.ativo ? "verde" : "vermelho") }, x.ativo ? "Ativo" : "Desativado")), el("td", { class: "ped" }, x.acesso))))),
    u && u.papel !== "master" ? el("div", { class: "chips", style: "margin-top:10px" },
      el("span", { class: "rot" }, `${u.nome}:`),
      el("button", { class: "chip", onclick: async () => r(await api.usr_ativo(u.id)) }, u.ativo ? "Desativar" : "Ativar"),
      el("button", { class: "chip", onclick: async () => { const novo = u.papel === "operador" ? "admin" : "operador"; if (confirma(`Mudar ${u.nome} para ${novo === "admin" ? "Administrador" : "Usuário"}?`)) r(await api.usr_papel(u.id, novo)); } }, "Trocar nível"),
      el("button", { class: "chip", onclick: async () => { const s1 = window.prompt(`Nova senha de ${u.nome} (mínimo 6):`); if (!s1) return; const s2 = window.prompt("Repita a nova senha:"); r(await api.usr_senha(u.id, s1, s2 || "")); } }, "Nova senha"),
      el("button", { class: "chip verm", onclick: async () => { if (confirma(`Excluir o login de ${u.nome} (${u.email})?\n\nOs vídeos gravados por ele continuam salvos.`)) { usr.sel = null; r(await api.usr_excluir(u.id)); } } }, "Excluir")) : null,
    el("div", { class: "cfg-grade", style: "margin-top:20px" },
      el("div", { class: "cfg-sec" }, el("h3", {}, "✚ Criar login"),
        el("div", { class: "form-col" }, campos.nome, campos.email, campos.senha, campos.senha2, niv,
          el("button", { class: "btn", onclick: async () => r(await api.usr_criar(campos.nome.value, campos.email.value, campos.senha.value, campos.senha2.value, nivel)) }, "✚ Criar login"))),
      el("div", { class: "cfg-sec" }, el("h3", {}, "🔑 Token do BaseLinker"),
        el("p", { class: "s" }, "Fica criptografado no config.ini deste PC. Teste antes de salvar."),
        el("div", { class: "linha" }, tokenIn, el("button", { class: "btn", onclick: async () => { const x = await api.token_salvar(tokenIn.value); tokenIn.value = ""; info("usr-msg", x.msg, x.ok ? "ok" : "erro"); } }, "🔑 Testar e salvar token")))),
    sec("/02", "Histórico de acessos e alterações", "criptografado"),
    el("div", { class: "hist" }, ...d.historico.slice().reverse().map((h) => el("div", {}, h))));
}

// ================================================================ CONFIGURAÇÕES
async function cfgAbrir() {
  const t = $("tela-cfg");
  const d = await api.cfg_dados();
  const msg = el("p", { class: "linha-info", id: "cfg-msg" });
  const r = (x) => { info("cfg-msg", x.msg, x.ok ? "ok" : "erro"); if (x.ok) cfgAbrir(); };
  const salva = async (chave, valor) => { const x = await api.cfg_salvar(chave, valor); info("cfg-msg", x.msg, x.ok ? "ok" : "erro"); };
  const sw = (texto, chave, valor, desab) => el("label", { class: "sw" }, el("input", { type: "checkbox", checked: valor ? "" : null, disabled: desab ? "" : null, onchange: (e) => salva(chave, e.target.checked) }), texto);
  const wpp = el("input", { value: d.whatsapp, placeholder: "11 98765-4321" });
  const pasta = el("input", { value: d.pasta });
  const pastaInfo = el("p", { class: "s" }, `atual: ${d.pasta} (${d.pasta_n} vídeo(s))`);
  const achadas = el("div");
  const tgTok = el("input", { type: "password", placeholder: "token do @BotFather" });
  const gTxt = el("textarea", { rows: 4, placeholder: "cole aqui o conteúdo do .json da chave (Ctrl+A, Ctrl+C no Bloco de Notas)" });
  const s1 = el("input", { type: "password", placeholder: "senha atual" }), s2 = el("input", { type: "password", placeholder: "nova senha (mínimo 6)" }), s3 = el("input", { type: "password", placeholder: "repetir a nova senha" });
  const ed = d.pode_editar;
  t.replaceChildren(
    el("div", { class: "cab-tela" }, el("h1", {}, "Configurações"), el("span", { class: "rot" }, "tokens e chaves ficam CRIPTOGRAFADOS neste PC")),
    msg,
    el("div", { class: "cfg-grade" },
      el("section", { class: "cfg-sec" }, el("h3", {}, "📲 WhatsApp da lista"),
        el("p", { class: "s" }, "Número que recebe a lista de envios (com DDD). Vazio = escolher o contato na hora."),
        el("div", { class: "linha" }, wpp, el("button", { class: "btn", onclick: () => salva("whatsapp", wpp.value) }, "Salvar"))),
      el("section", { class: "cfg-sec" }, el("h3", {}, "📱 Telegram"),
        el("p", { class: "s", style: `color:${d.tg_erro ? "#f2c94c" : d.tg_robo ? "#5fcf7f" : ""}` },
          d.tg_robo ? `${d.tg_ligado ? "✅ Ligado" : "⏸ Desligado"} · robô ${d.tg_robo}` + (d.tg_faltam ? ` · faltam ${d.tg_faltam[0]} envio(s) · ${d.tg_faltam[1]} devolução(ões)` : "") + (d.tg_erro ? `\n⚠ ${d.tg_erro}` : "") : "Nenhum robô configurado."),
        sw("Ligado neste PC (deixe ligado em um PC só)", "tg_ligado", d.tg_ligado, !ed),
        sw("Mandar sozinho TODOS os vídeos de ENVIO que faltam (grupo Envios)", "tg_env", d.tg_env, !ed),
        sw("Mandar sozinho TODAS as DEVOLUÇÕES que faltam (grupo Devoluções)", "tg_dev", d.tg_dev, !ed),
        ed ? el("div", { class: "linha" }, tgTok, el("button", { class: "btn secundario", onclick: async () => { const x = await api.cfg_telegram_token(tgTok.value); tgTok.value = ""; r(x); } }, "🤖 Trocar o token")) : null),
      el("section", { class: "cfg-sec" }, el("h3", {}, "🛒 Mercado Livre"),
        el("p", { class: "s" }, "Ler o ML pelo navegador:"),
        seg((d.ml_navs.length ? d.ml_navs : ["chrome"]).map((n) => [n, { brave: "Brave", chrome: "Chrome", edge: "Edge" }[n] || n]), d.ml_nav || d.ml_navs[0], (v) => { salva("ml_nav", v); d.ml_nav = v; cfgAbrir(); }),
        sw("Sincronizar sozinho: 8:20 e de hora em hora (envios) · 12:20 e 16:20 (devoluções)", "ml_auto", d.ml_auto)),
      el("section", { class: "cfg-sec" }, el("h3", {}, "🔔 Avisos no canto da tela"),
        sw("🛒 Venda nova", "av_venda", d.av_venda), sw("⏰ Cortes (14:30, 15:00, 15:30, 17:55 Shopee e hora de ir embora, 19:00)", "av_cortes", d.av_cortes),
        el("div", { class: "chips", style: "margin-top:10px" },
          el("button", { class: "chip", onclick: () => toast("🛒 VENDA NOVA · +1 envio(s)", "Teste: assim aparece o aviso de venda nova.") }, "testar: venda nova"),
          el("button", { class: "chip", onclick: () => toast("⏱ CORTE DO ML · 15:30", "Teste: assim aparece o aviso de corte.", "#e5534b") }, "testar: corte"),
          el("button", { class: "chip", onclick: () => toast("🎉 SEXTOU! VAI EMBORA E NÃO VOLTA AMANHÃ! 🏃💨", "Teste do aviso das 17:55 de sexta. 😎🍻", "#a371f7") }, "testar: sexta 17:55"))),
      el("section", { class: "cfg-sec" }, el("h3", {}, "📁 Pasta dos vídeos / rede"), pastaInfo,
        el("div", { class: "linha" }, pasta,
          el("button", { class: "btn secundario", onclick: async () => { const p = await api.cfg_pasta_escolher(); if (p) { pasta.value = p; const c = await api.cfg_pasta_contar(p); pastaInfo.textContent = `${c.n} vídeo(s) nesta pasta.`; } } }, "📂 Escolher...")),
        el("div", { class: "linha" },
          el("button", { class: "btn", disabled: ed ? null : "", onclick: async () => { if (confirma(`Usar a pasta\n${pasta.value}\n\nA tela nova reabre já na pasta nova.`)) r(await api.cfg_pasta_usar(pasta.value)); } }, "✔ Usar esta pasta"),
          el("button", { class: "btn secundario", onclick: async () => {
            achadas.replaceChildren(el("p", { class: "s" }, "Procurando... (até 1 minuto)"));
            const l = await api.cfg_pasta_achar();
            achadas.replaceChildren(...(l.length ? l.map((a) => el("button", { class: "chip", style: "margin:4px 4px 0 0", onclick: async () => { pasta.value = a.pasta; pastaInfo.textContent = `${a.n} vídeo(s) nesta pasta.`; } }, `${a.n} vídeo(s) · último ${a.ultimo} · ${a.pasta}`)) : [el("p", { class: "s" }, "Nenhuma outra pasta com vídeos encontrada neste PC.")]));
          } }, "🔍 Achar vídeos neste PC")), achadas,
        el("p", { class: "s", style: "margin-top:8px" }, "2 PCs na mesma rede: compartilhe a pasta \"gravacoes\" do PC que tem os vídeos (Leitura/Gravação para Todos) e, no outro PC, use \\\\NOME-DO-PC\\gravacoes.")),
      ed ? el("section", { class: "cfg-sec" }, el("h3", {}, "🔑 Google (conta de serviço)"),
        el("p", { class: "s", style: `color:${d.google ? "#5fcf7f" : ""}` }, d.google ? `✅ Chave guardada: ${d.google}` : "Nenhuma chave guardada."), gTxt,
        el("div", { class: "linha" },
          el("button", { class: "btn", onclick: async () => { const x = await api.cfg_google_colar(gTxt.value); gTxt.value = ""; r(x); } }, "📋 Adicionar chave (colar)"),
          el("button", { class: "btn secundario", onclick: async () => r(await api.cfg_google_arquivo()) }, "📂 Escolher o .json"),
          el("button", { class: "btn contorno-vermelho", onclick: async () => { if (confirma("Tirar a chave do Google deste PC?")) r(await api.cfg_google_tirar()); } }, "tirar a chave"))) : null,
      ed ? el("section", { class: "cfg-sec" }, el("h3", {}, "📦 Devolução e estoque"),
        sw("Depois de finalizar a devolução, perguntar \"Devolver ao estoque?\"", "estoque", d.estoque)) : null,
      el("section", { class: "cfg-sec" }, el("h3", {}, "⬆ Atualização do app"), el("div", { class: "versao-grande" }, d.versao),
        el("p", { class: "s" }, "A atualização troca só o programa: vídeos, token, logins e configurações ficam."),
        el("button", { class: "btn", onclick: () => verificarAtualizacao() }, "🔄 Verificar atualização agora")),
      el("section", { class: "cfg-sec" }, el("h3", {}, "🔑 Minha senha"),
        el("div", { class: "form-col" }, s1, s2, s3,
          el("button", { class: "btn secundario", onclick: async () => { const x = await api.cfg_minha_senha(s1.value, s2.value, s3.value); s1.value = s2.value = s3.value = ""; info("cfg-msg", x.msg, x.ok ? "ok" : "erro"); } }, "Trocar minha senha")))));
}

// ================================================================ 📸 Fotos para o ML (o ML não aceita vídeo na devolução)
async function abrirFotosML(v) {
  if (!v || !v.rel) return;
  const dev = v.tipo === "dev";
  const cor = dev ? "var(--amarelo)" : "var(--verde)";
  const POR = 9, MAX = 27;
  let n = 3, d = null, gerando = false, modo = "auto", cands = null;
  const marc = new Set();
  const escolha = el("div", { class: "fotos-escolha" });
  const msg = el("p", { class: "msg", role: "status" });
  const imgs = el("div", { class: "fotos-previas" });
  const grade = el("div", { class: "fotos-cands", hidden: true });
  const corBtn = "btn " + (dev ? "amarelo-btn" : "verde-btn"), corEstilo = dev ? "" : "background:var(--verde)";
  const btnGerar = el("button", { class: corBtn, style: corEstilo, onclick: () => gerar() }, "📸 Gerar fotos");
  const btnEscolher = el("button", { class: "btn secundario", title: "Ver ~40 prints do vídeo todo e marcar quais vão nas imagens", onclick: () => escolher() }, "🖐 Escolher prints");
  const btnMontar = el("button", { class: corBtn, style: corEstilo, hidden: true, onclick: () => gerar(true) }, "📸 Montar com os marcados");
  const btnLimpar = el("button", { class: "btn secundario", hidden: true, onclick: () => { marc.clear(); pintarGrade(); } }, "Desmarcar todos");
  const btnPasta = el("button", { class: "btn secundario", disabled: true, onclick: () => d && d.ok && api.abrir_fotos(d.pasta, d.arquivos[0]) }, "📂 Abrir pasta");
  const nImgs = () => Math.min(3, Math.max(Math.ceil(marc.size / POR), Math.min(n, marc.size)));
  const pintar = () => {
    const dica = modo === "escolher"
      ? el("span", { class: "s fotos-conta" + (marc.size ? "" : " mudo") }, `${marc.size} marcados / máx ${MAX}` + (marc.size ? ` · vão em ${nImgs()} imagem(ns)` : ""))
      : el("span", { class: "s mudo" }, `até ${n * POR} prints (9 por imagem): o mais nítido de cada cena do vídeo`);
    escolha.replaceChildren(el("span", { class: "s" }, "Quantas imagens?"),
      seg([[1, "1 imagem"], [2, "2 imagens"], [3, "3 imagens"]], n, (x) => { n = x; pintar(); }), dica);
    btnMontar.disabled = gerando || !marc.size;
  };
  const pintarGrade = () => {
    if (!cands) return;
    grade.replaceChildren(...cands.map((c) => {
      const on = marc.has(c.id);
      return el("button", { class: "fotos-cand" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", title: on ? "Clique para tirar" : "Clique para marcar",
        onclick: () => {
          if (marc.has(c.id)) marc.delete(c.id);
          else if (marc.size >= MAX) { msg.className = "msg erro"; msg.textContent = `⚠ No máximo ${MAX} prints (3 imagens de 9). Tire um antes de marcar outro.`; return; }
          else marc.add(c.id);
          msg.className = "msg"; msg.textContent = "";
          pintarGrade();
        } },
        el("img", { src: c.previa, alt: `Print em ${c.mmss}` }),
        el("span", { class: "fotos-t" }, c.mmss),
        el("span", { class: "fotos-ok" }, on ? "✓" : ""));
    }));
    pintar();
  };
  const verModo = (m) => {
    modo = m;
    const esc = m === "escolher";
    grade.hidden = !esc; imgs.hidden = esc; btnMontar.hidden = !esc; btnLimpar.hidden = !esc;
    btnEscolher.textContent = esc ? "↩ Voltar às imagens" : "🖐 Escolher prints";
    pintar();
  };
  const escolher = async () => {
    if (gerando) return;
    if (modo === "escolher") { verModo("auto"); return; }
    verModo("escolher");
    if (cands) { pintarGrade(); msg.className = "msg"; msg.textContent = "Clique nos prints para marcar ou tirar. Depois: 📸 Montar com os marcados."; return; }
    gerando = true; btnEscolher.disabled = true; btnGerar.disabled = true;
    msg.className = "msg"; msg.textContent = "⏳ Lendo o vídeo todo… (vídeo longo pode levar alguns segundos)";
    let r;
    try { r = await api.fotos_candidatos(v.rel, n); } catch (e) { r = { ok: false, erro: String(e) }; }
    gerando = false; btnEscolher.disabled = false; btnGerar.disabled = false;
    if (modalAberto !== "fotos-ml") return;
    if (!r || !r.ok) { msg.className = "msg erro"; msg.textContent = "⚠ " + ((r && r.erro) || "Não deu para ler o vídeo."); verModo("auto"); return; }
    cands = r.itens;
    marc.clear(); cands.forEach((c) => c.auto && marc.add(c.id));
    pintarGrade();
    msg.className = "msg";
    msg.textContent = `${cands.length} prints do vídeo todo (${r.duracao}). Já vêm marcados os que o app escolheria: clique para marcar ou tirar.`;
  };
  const gerar = async (manual = false) => {
    if (gerando) return;
    if (manual && !marc.size) return;
    gerando = true; btnGerar.disabled = true; btnPasta.disabled = true; btnEscolher.disabled = true; btnMontar.disabled = true;
    msg.className = "msg"; msg.textContent = manual ? "⏳ Montando com os prints marcados…" : "⏳ Gerando… lendo o vídeo e escolhendo o print mais nítido de cada cena";
    const ids = manual ? [...marc].sort((a, b) => a - b) : null;
    verModo("auto");
    imgs.replaceChildren();
    try { d = await api.fotos_video(v.rel, n, ids); } catch (e) { d = { ok: false, erro: String(e) }; }
    gerando = false; btnGerar.disabled = false; btnEscolher.disabled = false;
    pintar();
    if (modalAberto !== "fotos-ml") return;
    if (!d || !d.ok) { msg.className = "msg erro"; msg.textContent = "⚠ " + ((d && d.erro) || "Não deu para montar as fotos."); return; }
    btnPasta.disabled = false; btnGerar.textContent = "🔄 Gerar de novo (automático)";
    imgs.replaceChildren(...d.previas.map((src, i) => el("figure", { class: "fotos-fig" },
      el("img", { src, alt: `Prévia da imagem ${i + 1} de ${d.previas.length}`, title: "Clique para abrir na pasta", onclick: () => api.abrir_fotos(d.pasta, d.arquivos[i]) }),
      el("figcaption", {}, `${d.nomes[i]} · ${Math.max(1, Math.round(d.tamanhos[i] / 1024))} KB`))));
    msg.className = "msg ok";
    msg.textContent = `✅ ${d.arquivos.length} imagem(ns) pronta(s) na pasta "Fotos ML"` + (manual ? ` com os ${ids.length} prints marcados` : "") + ". Anexe no Mercado Livre." +
      (!manual && d.arquivos.length < n ? " (vídeo curto ou parado: deu menos imagens)" : "");
  };
  pintar();
  abrirModal("fotos-ml",
    el("button", { class: "fechar-x", title: "Fechar", "aria-label": "Fechar", onclick: fecharModal }, "✕"),
    el("h2", { style: `color:${cor}` }, "📸 Fotos para o ML"),
    el("p", { class: "linha-info" }, `${dev ? "DEVOLUÇÃO" : "ENVIO"} · ${v.data ? v.data.split("-").reverse().join("/") : ""} ${v.hora || ""}` +
      (v.pedido ? ` · Pedido ${v.pedido}` : "") + (v.codigo ? ` · ${v.codigo}` : "") + (v.usuario ? ` · ${v.usuario}` : "")),
    el("p", { class: "s mudo" }, "O Mercado Livre não aceita vídeo: o app olha o vídeo todo, pega o print mais nítido de cada cena (sem os borrados ou escuros) e monta em imagens. Faltou o defeito ou a etiqueta? Use 🖐 Escolher prints."),
    escolha,
    el("div", { class: "botoes" }, btnGerar, btnEscolher, btnMontar, btnLimpar, btnPasta),
    msg, imgs, grade);
  $("janela").classList.add("larga");
  $("janela").style.borderColor = cor;
  await gerar();
}
async function fotosDaDevolucao(x) { // fila de Devoluções do ML: acha o vídeo gravado deste pedido
  const v = await api.video_dev_de([x.id, x.venda, ...(x.chaves || [])]);
  if (!v) { aviso("Não achei o vídeo de devolução deste pedido."); return; }
  abrirFotosML(v);
}

// ================================================================ ações de cada vídeo (as da CONSULTA do clássico)
function acoesVideo(v) {
  const pode = window.INICIO && window.INICIO.pode_editar;
  const recarregar = () => { carregarVideos(); carregarPedidos(); carregarDev(); };
  const res = (r) => { if (r && r.msg) aviso(r.msg); recarregar(); };
  const lista = [
    ["▶  Abrir vídeo", () => api.abrir_video(v.rel)],
    ["📸  Fotos para o ML", () => abrirFotosML(v)],
    ["📁  Abrir pasta", () => api.abrir_pasta(v.rel)],
    ["📋  Copiar caminho", async () => res(await api.vid_copiar(v.rel))],
    [v.tg === "ok" ? "📤  Mandar de novo ao Telegram" : "📤  Enviar ao Telegram", async () => {
      if (v.tg === "ok" && !confirma("Esse vídeo JÁ está no grupo do Telegram.\nMandar de novo?")) return;
      aviso("📤 Mandando para o Telegram..."); res(await api.vid_telegram(v.rel)); }],
  ];
  if (v.pedido) lista.push(["🔎  Ver envio e devolução deste pedido", () => { carregarVideos.pedido = v.pedido; carregarVideos(); }]);
  if (pode) {
    if (v.tipo === "env") lista.push([v.pedido ? "🔗  Trocar o pedido agrupado" : "🔗  Agrupar com o pedido", () => abrirAgruparEnvio(v.rel, false)]);
    if (v.tipo === "dev") {
      lista.push(["✏  Editar / reenviar ao BaseLinker", () => abrirEditarDev(v)]);
      lista.push(["🏷  Finalizar por SKU / cliente", () => abrirEditarDev(v, true)]);
    }
    lista.push([v.tipo === "env" ? "⇄  Mudar para DEVOLUÇÃO" : "⇄  Mudar para ENVIO", async () => {
      const novo = v.tipo === "env" ? "DEVOLUÇÃO" : "ENVIO";
      if (!confirma(`Mover este vídeo para ${novo}?\n\nO texto gravado dentro do vídeo continua mostrando o tipo antigo.` + (v.tipo === "dev" && v.bl.startsWith("✅") ? "\n\nAtenção: o status já alterado no BaseLinker NÃO será desfeito." : ""))) return;
      res(await api.vid_mover(v.rel, v.tipo === "env" && confirma(`Atualizar agora o status no BaseLinker para o código ${v.codigo}?`)));
    }]);
    lista.push(["🗑  Excluir vídeo (vai para a Lixeira)", async () => {
      if (confirma("Excluir o vídeo?\n\nEle vai para a Lixeira do Windows e ainda pode ser restaurado." + (v.tipo === "dev" ? "\n\nO status no BaseLinker NÃO é desfeito." : ""))) res(await api.vid_excluir(v.rel));
    }]);
  }
  return lista;
}
// ✏ EDITAR DEVOLUÇÃO: reenviar pelo código, ou procurar a devolução em aberto (cliente, SKU, produto, venda)
function abrirEditarDev(v, procurarPrimeiro) {
  const cod = el("input", { value: v.codigo || "", placeholder: "código da etiqueta / nº da venda / nº do pedido" });
  const busca = el("input", { placeholder: "ex.: Marcelo  ou  00000870  ou  civic seta" });
  const res = el("div", { class: "rolagem-modal" });
  const msg = el("p", { class: "msg" });
  const mostra = (r) => { msg.textContent = r.msg; msg.className = "msg " + (r.ok ? "ok" : "erro"); if (r.ok) { carregarVideos(); carregarDev(); } };
  const procurar = async () => {
    if (!busca.value.trim()) return;
    msg.textContent = "Procurando..."; msg.className = "msg";
    const l = await api.vid_pesquisar(busca.value.trim());
    msg.textContent = l.length ? `${l.length} devolução(ões) em aberto. Clique na certa para FINALIZAR.` : "Nenhuma devolução em aberto encontrada com esse texto.";
    res.replaceChildren(el("table", {}, el("tbody", {}, ...l.map((r) => el("tr", { class: "clicavel", onclick: async () => {
      if (confirma(`Finalizar a devolução do pedido ${r.order_id}?\n\n${r.produto}\nCliente: ${r.cliente}`)) mostra(await api.vid_finalizar_pedido(v.rel, r.order_id));
    } }, el("td", {}, r.data), el("td", { class: "cli" }, r.cliente), el("td", { class: "peca" }, r.produto), el("td", {}, r.sku), el("td", { class: "ped" }, r.venda || "pedido " + r.order_id))))));
  };
  busca.addEventListener("keydown", (e) => { if (e.key === "Enter") procurar(); });
  abrirModal("editar-dev",
    el("h2", { class: "ouro" }, procurarPrimeiro ? "🏷 Finalizar por SKU / cliente" : "✏ Editar devolução"),
    el("p", { class: "mudo" }, `${v.data.split("-").reverse().join("/")} ${v.hora} · ${v.codigo || "sem código"}` + (v.bl ? ` · BaseLinker: ${v.bl}` : "")),
    el("label", { class: "rotulo" }, "Código da etiqueta / nº da venda / nº do pedido:"),
    el("div", { class: "linha" }, cod, el("button", { class: "btn verde-btn", onclick: async () => { msg.textContent = "Atualizando no BaseLinker..."; mostra(await api.vid_reenviar(v.rel, cod.value)); } }, "Enviar para o BaseLinker")),
    el("label", { class: "rotulo" }, "Ou procure a devolução em aberto (cliente, SKU, EAN, produto, nº da venda):"),
    el("div", { class: "linha" }, busca, el("button", { class: "btn secundario", onclick: procurar }, "🔍 Procurar")),
    res, msg,
    el("div", { class: "botoes" }, el("button", { class: "btn secundario", onclick: fecharModal }, "Fechar")));
  if (procurarPrimeiro) setTimeout(() => busca.focus(), 80);
}
// 📥 IMPORTAR VÍDEO
function abrirImportar() {
  let tipo = secao === "dev" ? "dev" : "env";
  const cod = el("input", { placeholder: "ex.: 2000015777540689" });
  const data = el("input", { value: new Date().toLocaleDateString("pt-BR") });
  const msg = el("p", { class: "msg" });
  const t = el("span");
  const desenhar = () => t.replaceChildren(seg([["env", "Envio"], ["dev", "Devolução"]], tipo, (x) => { tipo = x; desenhar(); }));
  desenhar();
  abrirModal("importar",
    el("h2", { class: "ouro" }, "📥 Importar vídeo"),
    el("p", { class: "mudo" }, "Vídeo de fora (ex.: do iPhone, salvo do Telegram do PC: botão direito no vídeo > Salvar vídeo como...). Qualquer tamanho."),
    t,
    el("label", { class: "rotulo" }, "Nº do pedido, da venda ou rastreio:"), cod,
    el("label", { class: "rotulo" }, "Data do vídeo:"), data,
    msg,
    el("div", { class: "botoes" },
      el("button", { class: "btn verde-btn", onclick: async () => {
        const r = await api.vid_importar(tipo, cod.value, data.value);
        if (!r.msg) return;
        msg.textContent = r.msg; msg.className = "msg " + (r.ok ? "ok" : "erro");
        if (r.ok) { carregarVideos(); setTimeout(fecharModal, 1500); }
      } }, "📂 Escolher o vídeo e importar"),
      el("button", { class: "btn secundario", onclick: fecharModal }, "Cancelar")));
}
window.addEventListener("pywebviewready", () => {
  $("btn-importar").addEventListener("click", abrirImportar);
  $("busca-videos").addEventListener("input", () => { carregarVideos.pedido = ""; });
  $("btn-sair").addEventListener("click", async () => {
    if (!confirma("Sair do login? (abre a tela de login de novo)")) return;
    const r = await api.sair();
    if (r && !r.ok) aviso(r.msg);
  });
  document.querySelectorAll('.aba[data-aba="videos"]').forEach((b) => b.addEventListener("click", () => { carregarVideos.pedido = ""; }));
});

// ================================================================ VISÃO GERAL (tela em que o app abre)
let vg = null; // último visao_geral() do Python (a tarja também usa)
// horários do dia (os mesmos avisos do clássico)
const HORARIOS = [[14, 30, "Corte de vendas do ML", "venda depois sai amanhã"], [15, 0, "Faltam 30 min", "para a postagem do ML"],
  [15, 30, "Postagem do ML", "fim do horário de postagem"], [17, 55, "Corte da Shopee", "e hora de ir embora"], [19, 0, "Site e outros", "corte de vendas"]];
const fmtSeg = (s) => !s ? "–" : s < 60 ? `${s} s` : `${Math.floor(s / 60)}min${doisDig(s % 60)}`;
function kpiNum(cor, num, leg, sub) { return el("div", { class: "kpi k-" + cor }, el("strong", {}, String(num)), el("span", {}, leg), sub ? el("small", {}, sub) : null); }

async function iniAbrir() {
  iniRelogio();
  iniDesenhar();
  try { vg = await api.visao_geral(); } catch (e) { return; }
  iniDesenhar();
  if (document.activeElement.tagName !== "INPUT" || document.activeElement.id === "cap-leitor") $("ini-bipe").focus();
}
function iniRelogio() {
  const a = new Date();
  $("ini-relogio").textContent = `${doisDig(a.getHours())}:${doisDig(a.getMinutes())}`;
  $("ini-data").textContent = a.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
  const util = a.getDay() !== 0 && a.getDay() !== 6;
  let proximo = true;
  $("ini-cortes").replaceChildren(...HORARIOS.map(([h, m, nome, sub]) => {
    const c = new Date(a); c.setHours(h, m, 0, 0);
    const s = Math.floor((c - a) / 1000);
    let cls = "corte-item", estado = "";
    if (!util) { cls += " passou"; estado = "sem corte hoje"; }
    else if (s <= 0) { cls += " passou"; estado = "✓ passou"; }
    else if (proximo) {
      proximo = false;
      cls += " proximo" + (s <= 300 ? " urgente" : s <= 900 ? " perto" : "");
      const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      estado = `em ${hh ? hh + "h" : ""}${doisDig(mm)}:${doisDig(ss)}`;
    } else estado = "depois";
    return el("div", { class: cls }, el("b", {}, `${doisDig(h)}:${doisDig(m)}`), el("span", {}, nome), el("small", {}, sub), el("em", {}, estado));
  }));
}
// RITMO DO DIA: envios gravados por hora desde o 1º vídeo de hoje -> que horas termina (comparado ao corte das 15:30)
function ritmo() {
  const k = pedidos && pedidos.kpi;
  if (!vg || !k || !k.faltam || !vg.primeiro_env || vg.env_hoje < 3) return null;
  const agora = new Date(), ini = new Date(agora);
  const [h, m] = vg.primeiro_env.split(":").map(Number);
  ini.setHours(h, m, 0, 0);
  const min = (agora - ini) / 60000;
  if (min < 20) return null;
  const porHora = (vg.env_hoje / min) * 60;
  const fim = new Date(agora.getTime() + (k.faltam / porHora) * 3600000);
  const corte = new Date(agora); corte.setHours(15, 30, 0, 0);
  const antes = fim <= corte || agora > corte;
  const hora = fim.toDateString() === agora.toDateString() ? `${doisDig(fim.getHours())}:${doisDig(fim.getMinutes())}` : "amanhã";
  return { porHora, fim, antes, curto: `termina por volta de ${hora}`,
    texto: `No ritmo de hoje (${Math.round(porHora)} por hora), ${k.faltam} restante(s) terminam por volta de ${hora}`
      + (agora > corte ? "" : antes ? " ✔ antes do corte das 15:30" : " ⚠ DEPOIS do corte das 15:30") };
}
function iniDesenhar() {
  const k = pedidos && pedidos.kpi;
  const ml = ((pedidos && pedidos.hoje) || []).filter((p) => !p.video && String(p.canal).startsWith("ML")).length;
  $("ini-env").replaceChildren(kpiNum("branco", k ? k.hoje : "–", "para hoje", "pedidos do dia"),
    kpiNum("verde", k ? k.grav : "–", "gravados", "com vídeo"), kpiNum("laranja", k ? k.faltam : "–", "faltam", ml ? `${ml} do ML` : "até o corte"));
  $("ini-env-barra").style.width = k && k.hoje ? `${Math.round((k.grav / k.hoje) * 100)}%` : "0%";
  const rt = ritmo();
  $("ini-env-info").textContent = (rt ? rt.texto + "\n" : "")
    + (vg ? `Tempo médio do vídeo: ${fmtSeg(vg.media_env)} hoje · ${fmtSeg(vg.media_env_7)} na semana · ${vg.env_hoje} vídeo(s) de envio hoje` : "")
    + (k ? `\n${k.bloq} não enviar (reclamação) · ${k.nf} com erro de NF` : "");
  $("ini-env-info").className = "linha-info" + (rt && !rt.antes ? " alerta" : "");
  // FALTA GRAVAR: os próximos sem vídeo (Mercado Livre primeiro: o corte dele é antes)
  const falta = ((pedidos && pedidos.hoje) || []).filter((p) => !p.video)
    .sort((a, b) => (String(b.canal).startsWith("ML") - String(a.canal).startsWith("ML")) || (a.ts - b.ts));
  $("ini-falta-n").textContent = pedidos && pedidos.hoje ? `${falta.length} pedido(s)` : "";
  $("ini-falta").replaceChildren(...(falta.length ? falta.slice(0, 8).map((p) => el("div", { class: "clicavel", title: "Ir para o Envio com este pedido",
      onclick: () => { trocarSecao("env"); $("busca").value = p.id; desenharPedidos(); } },
    el("span", {}, etiqueta(p)),
    el("span", {}, el("span", { class: "t" }, p.peca), el("span", { class: "s", style: "display:block" }, `${p.id} · ${p.cliente}`)),
    el("span", {}, el("span", { class: "pill " + p.status_cls }, p.status_curto || p.status))))
    : [el("p", { class: "vazio" }, !pedidos || !pedidos.hoje ? "Buscando os pedidos..." : "Todos os envios de hoje já têm vídeo ✔")]),
    ...(falta.length > 8 ? [el("p", { class: "s", style: "padding:8px 4px" }, `... e mais ${falta.length - 8} na tela de Envio`)] : []));
  const d = devs;
  $("ini-dev").replaceChildren(kpiNum("amarelo", vg ? vg.dev_hoje : "–", "gravadas hoje", "vídeos de devolução"),
    kpiNum("laranja", d ? d.sem_video : "–", "sem vídeo", "abertas no ML"), kpiNum("vermelho", d ? d.vencendo : "–", "vencem", "até amanhã"));
  $("ini-dev-info").textContent = (vg ? `Tempo médio do vídeo: ${fmtSeg(vg.media_dev)} hoje · ${fmtSeg(vg.media_dev_7)} na semana` : "")
    + (d ? `\n${d.itens.length} devolução(ões) do ML · ${d.agrupar} para agrupar` : "") + (vg && vg.bl_pend ? ` · ${vg.bl_pend} pendente(s) no BaseLinker` : "");
  const c = vg && vg.caixas;
  $("ini-cx").replaceChildren(kpiNum("branco", c ? c.unidades : "–", "unidades", "nas caixas"),
    kpiNum("laranja", c ? c.vazias : "–", "caixas vazias", "podem receber"), kpiNum("vermelho", c ? c.zeradas : "–", "zeradas", "com localização"));
  $("ini-cx-info").textContent = c ? `${c.n} caixas · ${c.multi} peça(s) em mais de uma caixa · lidas do BaseLinker em ${c.quando || "—"}` : "Caixas ainda não lidas (Caixas › Atualizar do BaseLinker).";
  if (!vg) return;
  const max = Math.max(1, ...vg.semana.map((s) => s.env + s.dev));
  $("ini-semana").replaceChildren(...vg.semana.map((s) => {
    const dia = new Date(s.dia + "T12:00:00");
    return el("div", { class: "dia-sem" + (s.dia === vg.hoje ? " hoje" : ""), title: `${s.env} envio(s) · ${s.dev} devolução(ões)` },
      el("span", { class: "num" }, String(s.env + s.dev)),
      el("div", { class: "barras" }, el("span", { class: "b-dev", style: `height:${(s.dev / max) * 100}%` }), el("span", { class: "b-env", style: `height:${(s.env / max) * 100}%` })),
      el("small", {}, dia.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")));
  }));
  $("ini-ultimos").replaceChildren(...(vg.ultimos.length ? vg.ultimos.map((v) => el("div", {},
    el("span", { class: "s" }, v.hora),
    el("span", {}, el("span", { class: "t" }, (v.tipo === "dev" ? "↩ " : "📦 ") + (v.pedido ? `pedido ${v.pedido}` : v.codigo)),
      el("span", { class: "s", style: "display:block" }, [v.cliente, v.usuario].filter(Boolean).join(" · "))),
    el("span", { class: "s " + (v.tipo === "dev" ? "amarelo" : "verde") }, fmtSeg(v.duracao))))
    : [el("p", { class: "vazio" }, "Os vídeos de hoje aparecem aqui.")]));
}
// bipar na visão geral: vai para a tela de gravar e manda o código
async function iniGravar(tipo) {
  const v = $("ini-bipe").value.trim();
  $("ini-bipe").value = "";
  trocarSecao(tipo);
  if (v) { $("bipe").value = v; await enviarCodigo(); }
}
window.addEventListener("pywebviewready", () => {
  $("ini-bipe").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); iniGravar("env"); } });
  $("ini-gravar-env").addEventListener("click", () => iniGravar("env"));
  $("ini-gravar-dev").addEventListener("click", () => iniGravar("dev"));
  setInterval(() => { if (telaAtual === "ini") iniRelogio(); }, 1000);
  setInterval(async () => {
    if (telaAtual !== "ini") return;
    try { vg = await api.visao_geral(); } catch (e) { return; }
    iniDesenhar();
  }, 10000);
});
