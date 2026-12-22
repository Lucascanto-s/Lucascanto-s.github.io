// Nava Auto Peças — interface do site (Streamlit Custom Components v2, JS puro).
//
// Desenha TODA a interface a partir de `data` (menu, login, painel, vendas,
// meses anteriores, devoluções, vídeos). Roda de novo a cada rerun do Python: é idempotente.
// Os números do mês (bruto, custo, projeção, comparação...) vêm prontos do Python em
// data.resumos (mesmas regras da aba _CALC da planilha); aqui só desenha.
// Estado só de interface (filtros, busca, item escolhido...) fica num WeakMap
// por parentElement, para não se perder entre reruns.
//
// Segurança: todo texto que vem da planilha entra como textContent (função h);
// só constantes deste arquivo (ícones SVG) usam innerHTML. Links só http(s).

const SVGNS = 'http://www.w3.org/2000/svg';
const FONTES =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Saira:ital,wght@0,600;0,700;1,700;1,800&display=swap';

const TELAS = {
  painel: { nome: 'Painel', icone: 'painel' },
  vendas: { nome: 'Vendas', icone: 'vendas' },
  meses: { nome: 'Meses anteriores', icone: 'meses' },
  devolucoes: { nome: 'Devoluções', icone: 'devolucoes' },
  videos: { nome: 'Vídeos', icone: 'videos' },
};

// Ícones (constantes, iguais ao desenho aprovado).
const ICONES = {
  painel:
    '<rect x="3" y="3" width="7" height="9" rx="1.5"></rect><rect x="14" y="3" width="7" height="5" rx="1.5"></rect><rect x="14" y="12" width="7" height="9" rx="1.5"></rect><rect x="3" y="16" width="7" height="5" rx="1.5"></rect>',
  vendas:
    '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.5L21 8H6.2"></path><circle cx="10" cy="20" r="1.4"></circle><circle cx="17" cy="20" r="1.4"></circle>',
  devolucoes: '<path d="M9 14 4 9l5-5"></path><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path>',
  videos: '<rect x="2.5" y="6" width="13" height="12" rx="2"></rect><path d="m15.5 10.5 6-3.5v10l-6-3.5"></path>',
  atualizar: '<path d="M21 12a9 9 0 1 1-2.64-6.36"></path><path d="M21 3v6h-6"></path>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"></path><path d="M10 17l-5-5 5-5"></path><path d="M5 12h11"></path>',
  alerta: '<path d="M12 3 2 20h20L12 3Z"></path><path d="M12 10v4"></path><path d="M12 17h.01"></path>',
  fechar: '<path d="M6 6l12 12"></path><path d="M18 6 6 18"></path>',
  check: '<path d="m5 12 5 5 9-10"></path>',
  externo:
    '<path d="M14 4h6v6"></path><path d="M20 4 11 13"></path><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"></path>',
  entrar: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"></path><path d="M10 17l5-5-5-5"></path><path d="M15 12H4"></path>',
  meses:
    '<rect x="3" y="4.5" width="18" height="16" rx="2"></rect><path d="M3 9.5h18"></path><path d="M8 2.5v4"></path><path d="M16 2.5v4"></path><path d="M7.5 13.5h3"></path><path d="M13.5 13.5h3"></path><path d="M7.5 17h3"></path>',
  lapis: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"></path><path d="m13.5 6.5 4 4"></path>',
  mais: '<path d="M12 5v14"></path><path d="M5 12h14"></path>',
};
const GOOGLE_G =
  '<path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z"></path><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23Z"></path><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9Z"></path><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4Z"></path>';
const CURVAS =
  '<path d="M-40 430 C 160 300, 420 270, 860 330" fill="none" stroke="#1e90ff" stroke-width="2" opacity=".18"></path><path d="M-40 470 C 200 350, 470 320, 860 380" fill="none" stroke="#1e90ff" stroke-width="1.5" opacity=".12"></path><path d="M-40 510 C 230 400, 520 370, 860 430" fill="none" stroke="#1e90ff" stroke-width="1" opacity=".08"></path><path d="M-40 150 C 180 90, 460 110, 860 60" fill="none" stroke="#1e90ff" stroke-width="1" opacity=".08"></path>';

// Cores das plataformas na rosca (diferentes também na claridade).
const CORES_PLAT = ['#1e90ff', '#a5d8ff', '#fb923c', '#c084fc'];
const COR_OUTROS = '#2a3443';
const COR_BALCAO = '#f472b6';
// envio sempre verde, devolução sempre amarelo; custo e prejuízo em vermelho
const VERDE = '#4ade80';
const AMARELO = '#facc15';
const LILAS = '#c084fc'; // cancelamentos
const VERMELHO = '#f87171';

const FILTROS_DEV = ['Todas', 'Solicitadas', 'Vence logo', 'Sem vídeo', '+ Positivo', '− Negativo'];
// cancelamento não tem vídeo nem prazo: só estes filtros
const FILTROS_CANC = ['Todas', '+ Positivo', '− Negativo'];
// filtros que só aparecem como chip quando estão ligados (vêm de um atalho)
const FILTROS_DEV_ATALHO = ['Sem estado', 'Não salvas', 'Não voltaram', 'Estragadas'];
const FILTROS_VID = ['Todos', 'Envios', 'Devoluções'];
const CAMPOS_DEV = [
  ['motivo', 'Motivo'],
  ['estado', 'Estado da peça'],
  ['reanunciado', 'Reanunciado'],
  ['nf_cancelada', 'NF cancelada'],
];

// ------------------------------------------------------------------ utilidades

const arr = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const txt = (x) => (x === null || x === undefined ? '' : String(x));
function num(x) {
  if (typeof x === 'number') return isFinite(x) ? x : null;
  if (typeof x === 'string' && x.trim() !== '' && isFinite(Number(x))) return Number(x);
  return null;
}
function norm(s) {
  return txt(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Cria elemento. Strings filhas viram nós de texto (nunca HTML). */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const k in props) {
      const v = props[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v; // só números e constantes
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el[k.toLowerCase()] = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  juntar(el, kids);
  return el;
}
function juntar(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false || k === '') continue;
    if (Array.isArray(k)) juntar(el, k);
    else if (k instanceof Node) el.appendChild(k);
    else el.appendChild(document.createTextNode(String(k)));
  }
}
function svgBase(tam) {
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('width', String(tam));
  s.setAttribute('height', String(tam));
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  return s;
}
function icone(nome, tam) {
  const s = svgBase(tam || 20);
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.innerHTML = ICONES[nome] || ''; // constante deste arquivo
  return s;
}
function play(tam, cor) {
  const s = svgBase(tam);
  const c = document.createElementNS(SVGNS, 'circle');
  c.setAttribute('cx', '12');
  c.setAttribute('cy', '12');
  c.setAttribute('r', '11');
  c.setAttribute('fill', cor);
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', 'M10 7.5l6 4.5-6 4.5z');
  p.setAttribute('fill', '#fff');
  s.append(c, p);
  return s;
}
function googleG() {
  const s = svgBase(20);
  s.innerHTML = GOOGLE_G;
  return s;
}
const ponto = (cor) => h('span', { class: 'dot', style: 'background:' + cor, 'aria-hidden': 'true' });

/** Só deixa passar link http(s). */
function urlSegura(u) {
  const s = txt(u).trim();
  return /^https?:\/\//i.test(s) ? s : null;
}
/** Imagem: caminho relativo (app/static/...), http(s) ou data:image. */
function imgSegura(u) {
  const s = txt(u).trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s) || /^data:image\/(png|jpe?g|gif|webp);/i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) || s.startsWith('//')) return null;
  return s;
}
function abrirLink(u) {
  const s = urlSegura(u);
  if (s) window.open(s, '_blank', 'noopener,noreferrer');
}

// números em pt-BR
const NF0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const NF1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const NF1x = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const NF2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function brl(n) {
  n = num(n);
  if (n === null) return '—';
  return (n < 0 ? '-R$ ' : 'R$ ') + NF0.format(Math.abs(Math.round(n)));
}
function brl2(n) {
  n = num(n);
  if (n === null) return '—';
  return (n < 0 ? '-R$ ' : 'R$ ') + NF2.format(Math.abs(n));
}
function pct(x) {
  return x === null || x === undefined || !isFinite(x) ? '—' : NF1.format(x * 100) + '%';
}
const inteiro = (n) => NF0.format(n || 0);
function milLongo(v) {
  if (!v) return '';
  return Math.abs(v) < 1000 ? NF0.format(Math.round(v)) : NF1x.format(v / 1000) + ' mil';
}
function milCurto(v) {
  if (!v) return '';
  const s = NF1x.format(v / 1000);
  return s === '0' ? '<0,1' : s;
}
const plural = (n, um, varios) => inteiro(n) + ' ' + (n === 1 ? um : varios);
/**
 * Partes em reais inteiros que SOMAM o total mostrado (método do maior resto): arredondar cada parte
 * sozinha pode dar R$ 1 a mais ou a menos que o total (ex.: 12.502 + 4.952 + 1.749 + 1.309 ≠ 20.511).
 * total = o número mostrado ao lado (null: a soma das partes). Se as partes não batem com o total
 * (diferença maior que 1 real por parte), arredonda cada uma sozinha.
 */
function partesRedondas(valores, total) {
  const vs = valores.map((v) => num(v) || 0);
  const soma = vs.reduce((s, x) => s + x, 0);
  const alvo = Math.round(num(total) !== null ? num(total) : soma);
  const base = vs.map((v) => Math.floor(v + 1e-9));
  let falta = alvo - base.reduce((s, x) => s + x, 0);
  if (!vs.length || Math.abs(falta) > vs.length) return vs.map((v) => Math.round(v));
  const resto = (i) => vs[i] - base[i];
  const ordem = vs.map((_, i) => i).sort((a, b) => resto(b) - resto(a) || a - b);
  for (let k = 0; falta > 0; k++, falta--) base[ordem[k]] += 1; // +1 nas maiores sobras
  for (let k = ordem.length - 1; falta < 0; k--, falta++) base[ordem[k]] -= 1; // −1 nas menores
  return base;
}
/** Valor digitado (lerValor) arredondado aos centavos, como o Python grava: "0,004" vira 0. */
function valorCentavos(x) {
  const v = lerValor(x);
  return v === null ? null : Math.round(v * 100) / 100;
}
const pct0 = (x) => (x === null || x === undefined || !isFinite(x) ? '—' : NF0.format(Math.round(x * 100)) + '%');

// datas "yyyy-mm-dd"
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const p2 = (n) => String(n).padStart(2, '0');
function pdata(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(txt(s));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function dataDe(s) {
  const p = pdata(s);
  return p ? new Date(p[0], p[1] - 1, p[2]) : null;
}
const iso = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const dia10 = (s) => txt(s).slice(0, 10);
const mesDe = (s) => txt(s).slice(0, 7);
function ddmm(s) {
  const p = pdata(s);
  return p ? p2(p[2]) + '/' + p2(p[1]) : '';
}
function ddmmaa(s) {
  const p = pdata(s);
  return p ? p2(p[2]) + '/' + p2(p[1]) + '/' + p[0] : '';
}
function difDias(a, b) {
  const x = dataDe(a);
  const y = dataDe(b);
  return x && y ? Math.round((y - x) / 86400000) : null;
}
function nomeMes(ym) {
  const m = /^(\d{4})-(\d{2})/.exec(txt(ym));
  return m ? MESES[Number(m[2]) - 1] || '' : '';
}
function mesAnterior(ym) {
  const [y, m] = ym.split('-').map(Number);
  return m === 1 ? y - 1 + '-12' : y + '-' + p2(m - 1);
}
function diasDoMes(ym) {
  const [y, m] = ym.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  const r = [];
  for (let i = 1; i <= n; i++) r.push(y + '-' + p2(m) + '-' + p2(i));
  return r;
}
function nomeDia(s) {
  const d = dataDe(s);
  if (!d) return s;
  const w = SEMANA[d.getDay()];
  return w.charAt(0).toUpperCase() + w.slice(1) + ', ' + ddmm(s);
}
function config(d) {
  const c = obj(d.config);
  const pd = num(c.proj_desde);
  return {
    fds: !!c.fds_conta,
    feriados: new Set(arr(c.feriados).map(dia10)),
    meta: num(c.meta),
    // projeção e comparação só a partir deste dia útil (igual ao PAINEL da planilha, _CALC!B32)
    projDesde: pd !== null && pd >= 1 ? Math.round(pd) : 4,
  };
}
function diaUtil(s, cfg) {
  const d = dataDe(s);
  if (!d) return false;
  const w = d.getDay();
  if ((w === 0 || w === 6) && !cfg.fds) return false;
  return !cfg.feriados.has(s);
}

const cancelada = (v) => norm(v.status).trim().startsWith('cancel');
function soma(lista, campo) {
  let s = 0;
  for (const v of lista) s += num(v[campo]) || 0;
  return s;
}
function plataformas(lista) {
  const m = new Map();
  for (const v of lista) {
    const p = txt(v.plat);
    if (p) m.set(p, (m.get(p) || 0) + (num(v.bruto) || 0));
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
function contar(lista, chave) {
  const m = new Map();
  for (const v of lista) {
    const k = chave(v);
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR', { numeric: true }));
}
function simNao(x) {
  const n = norm(x);
  if (!n.trim()) return '';
  if (/\bnao\b/.test(n) || n.includes('❌')) return 'nao';
  if (/\bsim\b/.test(n) || n.includes('✅')) return 'sim';
  return '';
}
function classeStatus(s) {
  const n = norm(s);
  if (n.startsWith('cancel')) return 'ruim';
  if (/(enviad|entreg|conclu|finaliz|pago|faturad|emitid)/.test(n)) return 'ok';
  if (/(pendent|aguard|atras|devolv)/.test(n)) return 'falta';
  return 'neutro';
}

// ------------------------------------------------------------------ estado local

const ESTADOS = new WeakMap();
let ULTIMO_AVISO = null;

function novoEstado() {
  return {
    data: {},
    set: () => {},
    trig: () => {},
    pe: null,
    raiz: null,
    wrap: null,
    indo: null, // tela/mês pedido ao Python, esperando os dados
    atualizando: false,
    entrando: false,
    timerEspera: null,
    timerToast: null,
    timerBusca: null,
    ultimoAviso: null,
    ro: null,
    painel: { plat: 'Todas', dia: null },
    vendas: { plat: 'Todas', busca: '', limite: 200, nova: null },
    // formulários que gravam na planilha: meta do mês, venda nova, devolução nova
    meta: null,
    forms: { venda: null, dev: null },
    dev: { parte: 'dev', mes: null, filtro: 'Todas', busca: '', sel: null, ed: {}, salvando: null, enviado: null, timerSalvar: null, msg: null, limite: 100, semEstadoMes: null },
    videos: { filtro: 'Todos', busca: '', limite: 48 },
  };
}

function injetarFontes() {
  try {
    if (document.getElementById('nava-fontes')) return;
    const pre = document.createElement('link');
    pre.rel = 'preconnect';
    pre.href = 'https://fonts.gstatic.com';
    pre.crossOrigin = 'anonymous';
    document.head.appendChild(pre);
    const l = document.createElement('link');
    l.id = 'nava-fontes';
    l.rel = 'stylesheet';
    l.href = FONTES;
    document.head.appendChild(l);
  } catch (e) {
    /* sem fontes: usa a do sistema */
  }
}

// ------------------------------------------------------------------ entrada

export default function (component) {
  const { data, parentElement, setStateValue, setTriggerValue } = component;
  injetarFontes();
  const raiz = parentElement.querySelector('.nv');
  if (!raiz) return undefined;

  let st = ESTADOS.get(parentElement);
  if (!st) {
    st = novoEstado();
    ESTADOS.set(parentElement, st);
  }
  const antes = st.data;
  st.data = obj(data);
  st.set = setStateValue;
  st.trig = setTriggerValue;
  st.pe = parentElement;
  st.raiz = raiz;

  // Chegaram dados novos do Python: acabou a espera.
  st.indo = null;
  st.atualizando = false;
  st.entrando = false;
  clearTimeout(st.timerEspera);

  if (antes.mes !== st.data.mes) {
    st.painel.dia = null;
    st.vendas.limite = 200;
  }
  podarEdicoes(st.dev, arr(st.data.devolucoes));
  tratarAviso(st);
  desenhar(st);
  autoAtualizar(st);

  if (antes.tela && antes.tela !== st.data.tela) {
    const r = raiz.getBoundingClientRect();
    if (r.top < 0) raiz.scrollIntoView({ block: 'start' });
  }
  return () => limpar(st);
}

function limpar(st) {
  clearTimeout(st.timerEspera);
  clearTimeout(st.timerAuto);
  clearTimeout(st.timerToast);
  clearTimeout(st.timerBusca);
  clearTimeout(st.dev.timerSalvar);
  for (const f of [st.meta, st.forms.venda, st.forms.dev]) if (f) clearTimeout(f.timer);
  ligarAvisoSaida(false);
  if (st.ro) {
    st.ro.disconnect();
    st.ro = null;
  }
}

// Lê a planilha de novo sozinho a cada 2 minutos (aba aberta, sem ninguém digitando nem com coisa sem salvar).
const AUTO_MS = 120000;
function autoAtualizar(st) {
  clearTimeout(st.timerAuto);
  st.timerAuto = setTimeout(() => {
    const foco = (document.activeElement && document.activeElement.tagName) || '';
    const ocupado = document.hidden || st.indo || st.atualizando || st.entrando || naoSalvas(st) ||
      st.dev.salvando || /^(INPUT|TEXTAREA|SELECT)$/.test(foco);
    if (!ocupado && st.data.tela) st.trig('atualizar', 'auto');
    else autoAtualizar(st);
  }, AUTO_MS);
}

function esperar(st) {
  clearTimeout(st.timerEspera);
  st.timerEspera = setTimeout(() => {
    st.indo = null;
    st.atualizando = false;
    st.entrando = false;
    desenhar(st);
  }, 15000);
}

function irPara(st, id) {
  if (id === st.data.tela && !st.indo) return;
  st.indo = id;
  esperar(st);
  st.set('tela', id);
  desenhar(st);
}
function trocarMes(st, ym) {
  if (!ym || ym === st.data.mes) return;
  st.indo = st.data.tela;
  esperar(st);
  st.set('mes', ym);
  desenhar(st);
}
function atualizar(st) {
  st.atualizando = true;
  esperar(st);
  st.trig('atualizar', true);
  desenhar(st);
}
function entrar(st) {
  st.entrando = true;
  esperar(st);
  st.trig('entrar', true);
  desenhar(st);
}

// ------------------------------------------------------------------ aviso (toast)

function tratarAviso(st) {
  const dv = st.dev;
  const av = st.data.aviso;
  if (!av || typeof av !== 'object' || av.id === null || av.id === undefined) return;
  const id = String(av.id);
  if (id === st.ultimoAviso || id === ULTIMO_AVISO) return;
  st.ultimoAviso = id;
  ULTIMO_AVISO = id;
  const tipo = av.tipo === 'erro' ? 'erro' : 'ok';
  const texto = txt(av.texto);
  mostrarToast(st, tipo, texto);
  if (av.acao) {
    respostaFormulario(st, av, tipo, texto);
    return;
  }
  // De qual devolução é a resposta? O Python diz em "salvar" (null = aviso de outra coisa, ex.: Atualizar).
  const alvo = Object.prototype.hasOwnProperty.call(av, 'salvar') ? (av.salvar === null || av.salvar === undefined ? '' : txt(av.salvar)) : txt(dv.salvando);
  if (!alvo) return;
  const env = dv.enviado && dv.enviado.id === alvo ? dv.enviado.campos : null;
  if (tipo === 'ok' && env && dv.ed[alvo]) {
    // tira só o que foi enviado; o que a pessoa mudou enquanto salvava continua "alterado, falta salvar"
    const e = dv.ed[alvo];
    for (const c of Object.keys(env)) if (e[c] === env[c]) delete e[c];
    if (!Object.keys(e).length) delete dv.ed[alvo];
  }
  if (env) dv.enviado = null;
  if (dv.salvando === alvo) {
    dv.salvando = null;
    clearTimeout(dv.timerSalvar);
  }
  dv.msg = { id: alvo, tipo, texto };
}

// Aviso do navegador ao fechar/recarregar a aba com devoluções alteradas sem salvar.
function avisoSaida(e) {
  e.preventDefault();
  e.returnValue = '';
  return '';
}
let AVISO_SAIDA = false;
function ligarAvisoSaida(ligar) {
  if (ligar === AVISO_SAIDA) return;
  AVISO_SAIDA = ligar;
  if (ligar) window.addEventListener('beforeunload', avisoSaida);
  else window.removeEventListener('beforeunload', avisoSaida);
}
const naoSalvas = (st) => Object.keys(st.dev.ed).length;
function sair(st) {
  const n = naoSalvas(st);
  if (n && !window.confirm('Você tem ' + plural(n, 'devolução alterada', 'devoluções alteradas') + ' sem salvar. Sair mesmo assim?')) return;
  ligarAvisoSaida(false);
  st.trig('sair', true);
}

function mostrarToast(st, tipo, texto) {
  const host = st.pe.querySelector('.nv-toasts');
  if (!host || !texto) return;
  let el = null;
  const fechar = () => {
    if (el) el.remove();
  };
  el = h(
    'div',
    { class: 'toast ' + tipo, role: tipo === 'erro' ? 'alert' : 'status' },
    icone(tipo === 'erro' ? 'alerta' : 'check', 20),
    h('span', { text: texto }),
    h('button', { type: 'button', 'aria-label': 'Fechar aviso', onclick: fechar }, icone('fechar', 18))
  );
  host.replaceChildren(el);
  clearTimeout(st.timerToast);
  st.timerToast = setTimeout(fechar, 4000);
}

// ------------------------------------------------------------------ desenho

function focado(st) {
  return st.pe && st.pe.activeElement !== undefined ? st.pe.activeElement : document.activeElement;
}
function lembrarFoco(st) {
  const a = focado(st);
  if (!a || !st.raiz.contains(a)) return null;
  const k = a.getAttribute('data-k') || (a.id ? '#' + a.id : null);
  if (!k) return null;
  let s = null;
  let e = null;
  try {
    s = a.selectionStart;
    e = a.selectionEnd;
  } catch (err) {
    /* select/botão não tem seleção */
  }
  return { k, s, e };
}
function restaurarFoco(st, f) {
  if (!f) return;
  let el = null;
  if (f.k.charAt(0) === '#') el = st.raiz.querySelector('[id="' + f.k.slice(1).replace(/"/g, '') + '"]');
  else {
    for (const x of st.raiz.querySelectorAll('[data-k]')) {
      if (x.getAttribute('data-k') === f.k) {
        el = x;
        break;
      }
    }
  }
  if (!el || el.disabled) return;
  // continua focado (o campo de busca não foi recriado): não mexe, para não estragar o acento sendo digitado
  if (el === focado(st)) return;
  el.focus({ preventScroll: true });
  if (f.s !== null && f.s !== undefined && typeof el.setSelectionRange === 'function') {
    try {
      el.setSelectionRange(f.s, f.e);
    } catch (err) {
      /* nada */
    }
  }
}

// Caixas com rolagem própria: guardam a posição entre um desenho e outro (senão voltam ao topo a cada clique).
const ROLAGENS = ['.side-in', '.detalhe', '.dia-lista', '.rolagem', '.dev-tab'];
function guardarRolagem(st) {
  const r = [];
  for (const sel of ROLAGENS) {
    st.raiz.querySelectorAll(sel).forEach((el, i) => {
      if (el.scrollTop || el.scrollLeft) r.push({ sel, i, top: el.scrollTop, left: el.scrollLeft, id: el.getAttribute('data-id') });
    });
  }
  return { tela: st.telaDesenhada, r };
}
function voltarRolagem(st, g) {
  if (!g || g.tela !== txt(st.data.tela)) return; // outra tela: começa do topo
  for (const x of g.r) {
    const el = st.raiz.querySelectorAll(x.sel)[x.i];
    if (!el || el.getAttribute('data-id') !== x.id) continue; // outra devolução / outro dia: começa do topo
    el.scrollTop = x.top;
    el.scrollLeft = x.left;
  }
}

function desenhar(st) {
  const foco = lembrarFoco(st);
  const rol = guardarRolagem(st);
  const tela = txt(st.data.tela) || 'login';
  if (tela === 'login' || tela === 'sem_acesso') {
    st.wrap = null;
    // saiu (ou ainda não entrou): nada de edição pendente de outra pessoa
    st.dev.ed = {};
    st.dev.enviado = null;
    st.dev.salvando = null;
    st.dev.msg = null;
    fecharFormularios(st);
    st.raiz.replaceChildren(telaEntrada(st, tela));
  } else {
    st.raiz.replaceChildren(casca(st, tela));
  }
  voltarRolagem(st, rol);
  restaurarFoco(st, foco);
  st.telaDesenhada = tela;
  depois(st);
}

/** Redesenha só o miolo (troca de filtro, busca...). O menu fica.
 *  manter = id do campo de busca que está sendo digitado: o bloco dele não é recriado. */
function redesenharTela(st, manter) {
  if (!st.wrap || !st.wrap.isConnected) {
    desenhar(st);
    return;
  }
  const foco = lembrarFoco(st);
  const rol = guardarRolagem(st);
  preencher(st, manter);
  voltarRolagem(st, rol);
  restaurarFoco(st, foco);
  depois(st);
}

function depois(st) {
  ligarAvisoSaida(naoSalvas(st) > 0);
  if (st.ro) st.ro.disconnect();
  const ch = st.raiz.querySelector('.ch');
  if (!ch) return;
  ajustarGrafico(ch);
  if (typeof ResizeObserver !== 'undefined') {
    if (!st.ro) {
      st.ro = new ResizeObserver((itens) => {
        for (const it of itens) ajustarGrafico(it.target);
      });
    }
    st.ro.observe(ch);
  }
}

/** Com muitos dias ou tela estreita, encurta os rótulos das barras. */
function ajustarGrafico(ch) {
  const n = ch.querySelectorAll('.ch-col').length || 1;
  const w = ch.clientWidth - 44;
  if (w <= 0) return;
  const por = w / n;
  const modo = por < 26 ? 'mini' : por < 48 ? 'compacto' : '';
  for (const el of [ch, ch.nextElementSibling]) {
    if (!el) continue;
    el.classList.toggle('compacto', modo === 'compacto');
    el.classList.toggle('mini', modo === 'mini');
  }
  const nota = ch.parentElement ? ch.parentElement.querySelector('.ch-nota') : null;
  if (nota) nota.hidden = modo === '';
}

// ------------------------------------------------------------------ casca (menu + miolo)

function casca(st, tela) {
  const d = st.data;
  const telas = arr(d.telas).filter((t) => TELAS[t]);
  const ativo = st.indo || tela;
  const logos = obj(d.logos);
  const nava = imgSegura(logos.nava);
  const lm = imgSegura(logos.lm);
  const sync = obj(d.sync);
  const base = txt(sync.base);
  const app = txt(sync.lm);
  const u = obj(d.usuario);

  const logo = h(
    'button',
    {
      type: 'button',
      class: 'logo',
      'data-k': 'logo',
      'aria-label': 'Nava Auto Peças, ir para o início',
      onclick: () => telas[0] && irPara(st, telas[0]),
    },
    nava
      ? h('img', { src: nava, alt: '', width: 478, height: 258 })
      : h('span', { class: 'h1', text: 'Nava' })
  );

  const nav = h(
    'nav',
    { class: 'nav', 'aria-label': 'Seções' },
    telas.map((id) =>
      h(
        'button',
        {
          type: 'button',
          class: 'navb' + (id === ativo ? ' on' : ''),
          'aria-current': id === ativo ? 'page' : null,
          'data-k': 'nav:' + id,
          onclick: () => irPara(st, id),
        },
        icone(TELAS[id].icone, 20),
        TELAS[id].nome
      )
    )
  );

  const tudo = !!(base && app);
  const syncBox = h(
    'div',
    { class: 'sync', role: 'group', 'aria-label': 'Sincronização' },
    h('div', { style: 'display:flex;align-items:center;gap:8px' }, ponto(tudo ? '#22c55e' : '#facc15'), h('b', { text: tudo ? 'Tudo sincronizado' : 'Sincronização' })),
    h('div', { class: 'lin' }, h('span', { text: 'Base' }), h('span', { text: base || '—' })),
    h('div', { class: 'lin' }, h('span', { text: 'App LM' }), h('span', { text: app || '—' })),
    h(
      'button',
      {
        type: 'button',
        class: 'btn2 btn-p',
        'data-k': 'atualizar',
        title: 'Ler a planilha de novo',
        disabled: st.atualizando,
        onclick: () => atualizar(st),
      },
      icone('atualizar', 16),
      st.atualizando ? 'Atualizando…' : 'Atualizar'
    )
  );

  const email = txt(u.email);
  const quem = h(
    'div',
    { class: 'quem' },
    h('div', { style: 'min-width:0' }, h('div', { class: 'nome', text: txt(u.nome) || 'Usuário' }), email ? h('div', { class: 'mail', title: email, text: email }) : null),
    h('button', { type: 'button', class: 'btn2 btn-p', 'data-k': 'sair', onclick: () => sair(st) }, icone('sair', 16), 'Sair')
  );

  const from = h('div', { class: 'from' }, 'from', lm ? h('img', { src: lm, alt: '', width: 18, height: 18 }) : null, h('b', { text: 'LM Devolution' }));

  const esperando = !!(st.indo || st.atualizando);
  const wrap = h('div', { class: 'wrap' });
  const main = h(
    'main',
    { class: 'main' + (esperando ? ' carregando' : ''), 'aria-busy': esperando ? 'true' : null },
    esperando ? h('div', { class: 'carregando-aviso', role: 'status', text: st.atualizando ? 'Atualizando…' : 'Carregando…' }) : null,
    wrap
  );
  st.wrap = wrap;
  preencher(st);
  return h('div', { class: 'app' }, h('aside', { class: 'side' }, h('div', { class: 'side-in' }, logo, nav, syncBox, quem, from)), main);
}

function preencher(st, manter) {
  const d = st.data;
  const tela = txt(d.tela);
  const topo = [];
  if (d.erro_dados) {
    topo.push(h('div', { class: 'erro-dados', role: 'alert' }, icone('alerta', 20), h('span', { text: txt(d.erro_dados) })));
  }
  // venda/devolução lançada pelo site que não está mais na planilha (ex.: o robô da Base gravou por cima)
  for (const a of arr(d.alertas)) {
    if (txt(a)) topo.push(h('div', { class: 'erro-dados', role: 'alert' }, icone('alerta', 20), h('span', { text: txt(a) })));
  }
  let corpo;
  try {
    if (tela === 'painel') corpo = telaPainel(st);
    else if (tela === 'vendas') corpo = telaVendas(st);
    else if (tela === 'meses') corpo = telaMeses(st);
    else if (tela === 'devolucoes') corpo = telaDevolucoes(st);
    else if (tela === 'videos') corpo = telaVideos(st);
    else corpo = [h('div', { class: 'card vazio', text: 'Tela não encontrada. Escolha uma no menu.' })];
  } catch (e) {
    console.error('[nava] erro ao desenhar a tela', tela, e);
    corpo = [
      h('div', { class: 'erro-dados', role: 'alert' }, icone('alerta', 20), h('span', { text: 'Não deu para mostrar esta tela. Clique em Atualizar.' })),
    ];
  }
  // juntar() pula os null (ex.: botaoMais sem nada para mostrar); append/replaceChildren escreveriam "null"
  const frag = document.createDocumentFragment();
  juntar(frag, [topo, corpo]);
  const novos = [...frag.childNodes];
  // Busca sendo digitada: o bloco com o campo fica no lugar (o campo nunca sai da página, então o foco,
  // a tecla de acento e o teclado do celular continuam); só o resto é trocado.
  let velho = manter ? st.wrap.querySelector('[id="' + manter + '"]') : null;
  while (velho && velho.parentNode !== st.wrap) velho = velho.parentNode;
  const k = velho ? novos.findIndex((n) => n.nodeType === 1 && !!n.querySelector('[id="' + manter + '"]')) : -1;
  if (k < 0 || novos[k].tagName !== velho.tagName || novos[k].className !== velho.className) {
    st.wrap.replaceChildren(frag);
    return;
  }
  for (const c of [...st.wrap.childNodes]) if (c !== velho) c.remove();
  for (let i = 0; i < k; i++) st.wrap.insertBefore(novos[i], velho);
  for (let i = k + 1; i < novos.length; i++) st.wrap.appendChild(novos[i]);
}

// ------------------------------------------------------------------ peças comuns

function topo(titulo, sub, direita) {
  return h('div', { class: 'top' }, h('div', {}, h('h1', { class: 'h1', text: titulo }), sub ? h('p', { class: 'sub', text: sub }) : null), direita || null);
}
/** Motivo do ML (texto longo) -> categoria curta da lista. Sem encaixe: o próprio texto. */
function motivoCurto(m) {
  const n = norm(m);
  if (!n.trim()) return '';
  const R = [
    [/cancelado antes/, 'Cancelado antes do envio'],
    [/arrepend|nao quer mais|desist/, 'Arrependimento'],
    [/transporte|avaria/, 'Avaria no transporte'],
    [/faltando|falta (peca|parte|item)|incomplet/, 'Faltando peça'],
    [/nao serv|compativel|diferente|nao e igual|outro tipo|nao esta de acordo|lado|posicao|escolhido|errad|invertid/, 'Peça errada / não serve'],
    [/nao funciona|defeito|inconveniente|quebrad|arranhad|dano|danific|trava/, 'Defeito / problema'],
    [/nao entregue/, 'Pacote não entregue'],
    [/media[cç]|reclama/, 'Mediação / reclamação'],
  ];
  for (const [rx, nome] of R) if (rx.test(n)) return nome;
  return txt(m).trim();
}
/** dd/mm/aaaa (do texto) + N dias úteis -> Date */
function maisDiasUteis(texto, n) {
  const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(txt(texto));
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  let k = 0;
  while (k < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) k++;
  }
  return d;
}
function stat(k, v, d, cor) {
  return h(
    'div',
    { class: 'stat' },
    h('span', { class: 'k', text: k }),
    h('span', { class: 'v', style: cor ? 'color:' + cor : null, text: v, title: v }),
    d instanceof Node ? h('span', { class: 'd' }, d) : h('span', { class: 'd', text: d || ' ' })
  );
}
function chips(lista, atual, aoEscolher, prefixo, rotulo) {
  return h(
    'div',
    { class: 'chips', role: 'group', 'aria-label': rotulo },
    lista.map((c) => {
      const nome = typeof c === 'string' ? c : c.nome;
      const n = typeof c === 'string' ? null : c.n;
      const on = nome === atual;
      return h(
        'button',
        {
          type: 'button',
          class: 'chip' + (on ? ' on' : ''),
          'aria-pressed': on ? 'true' : 'false',
          'data-k': prefixo + nome,
          onclick: () => aoEscolher(nome),
        },
        nome,
        n !== null && n !== undefined ? h('span', { class: 'n', text: inteiro(n) }) : null
      );
    })
  );
}
function seletorMes(st) {
  const d = st.data;
  const atual = txt(d.mes);
  let meses = arr(d.meses).filter((m) => m && m.id);
  if (atual && !meses.some((m) => txt(m.id) === atual)) meses = [{ id: atual, nome: atual }, ...meses];
  const sel = h(
    'select',
    { id: 'mes', class: 'in', onchange: (e) => trocarMes(st, e.target.value) },
    meses.map((m) => h('option', { value: txt(m.id), text: txt(m.nome) || txt(m.id) }))
  );
  sel.value = atual;
  return h('div', { class: 'campo-mes' }, h('label', { for: 'mes', text: 'Mês' }), sel);
}
function campoBusca(st, id, valor, dica, aoMudar) {
  const inp = h('input', { id, class: 'in', type: 'search', placeholder: dica, autocomplete: 'off', spellcheck: 'false' });
  inp.value = valor;
  // o redesenho da busca mantém este campo na página (redesenharTela com "manter")
  const agendar = () => {
    clearTimeout(st.timerBusca);
    st.timerBusca = setTimeout(() => redesenharTela(st, id), 160);
  };
  inp.oninput = (e) => {
    aoMudar(e.target.value);
    if (e.isComposing) return; // acento (tecla morta) ou teclado do celular montando a palavra: espera terminar
    agendar();
  };
  inp.oncompositionend = (e) => {
    aoMudar(e.target.value);
    agendar();
  };
  return h('div', { class: 'busca' }, h('label', { for: id, text: 'Buscar' }), inp);
}
function botaoMais(resto, passo, aoClicar, k) {
  if (resto <= 0) return null;
  return h(
    'div',
    { class: 'mais' },
    h('button', { type: 'button', class: 'btn2', 'data-k': k, onclick: aoClicar }, 'Mostrar mais ' + inteiro(Math.min(resto, passo)) + ' (faltam ' + inteiro(resto) + ')')
  );
}
function tabela(cabecalhos, linhas, legenda, classe) {
  return h(
    'table',
    { class: 't' + (classe ? ' ' + classe : '') },
    legenda ? h('caption', { class: 'sr', text: legenda }) : null,
    h('thead', {}, h('tr', {}, cabecalhos.map((c) => h('th', { scope: 'col', class: [c.r ? 'r' : '', c.cls || ''].join(' ').trim() || null, style: c.w ? 'width:' + c.w : null, text: c.t })))),
    h('tbody', {}, linhas)
  );
}

// ------------------------------------------------------------------ PAINEL

function telaPainel(st) {
  const d = st.data;
  const ps = st.painel;
  const cfg = config(d);
  const telas = arr(d.telas);
  const hoje = /^\d{4}-\d{2}-\d{2}/.test(txt(d.hoje)) ? dia10(d.hoje) : iso(new Date());
  const mes = /^\d{4}-\d{2}$/.test(txt(d.mes)) ? txt(d.mes) : mesDe(hoje);
  const resumos = obj(d.resumos);

  // todas as vendas do mês, canceladas também (igual à _CALC e ao DASHBOARD dos chefes)
  const todasMes = arr(d.vendas).filter((v) => mesDe(v.data) === mes);
  const plats = plataformas(todasMes);
  if (ps.plat !== 'Todas' && !plats.includes(ps.plat)) ps.plat = 'Todas';
  const doFiltro = (v) => ps.plat === 'Todas' || txt(v.plat) === ps.plat;
  const vendas = todasMes.filter(doFiltro);
  // números prontos do Python (mesmas regras da _CALC): da plataforma escolhida e de todas
  const R = obj(resumos[ps.plat] || resumos.Todas);
  const RT = obj(resumos.Todas);
  const bruto = num(R.bruto) || 0;
  const nV = num(R.n) || 0;

  // até que dia do mês olhar
  const mesHoje = mesDe(hoje);
  const todosDias = diasDoMes(mes);
  let ateDia = 0;
  if (mes === mesHoje) ateDia = pdata(hoje)[2];
  else if (mes < mesHoje) ateDia = todosDias.length;
  const completo = R.completo === undefined ? mes < mesHoje : !!R.completo;
  const uteis = todosDias.filter((s) => diaUtil(s, cfg));
  const passados = uteis.filter((s) => pdata(s)[2] <= ateDia);
  const uteisMes = num(R.uteis_mes) !== null ? num(R.uteis_mes) : uteis.length;
  const uteisPass = num(R.uteis_passados) !== null ? num(R.uteis_passados) : Math.max(1, passados.length);

  // somas por dia (gráfico)
  const porDia = new Map();
  for (const v of vendas) {
    const s = dia10(v.data);
    if (!porDia.has(s)) porDia.set(s, { total: 0, n: 0, itens: [] });
    const g = porDia.get(s);
    g.total += num(v.bruto) || 0;
    g.n += 1;
    g.itens.push(v);
  }
  const diasSet = new Set(passados);
  for (const s of porDia.keys()) diasSet.add(s);
  const dias = [...diasSet].sort().map((s) => Object.assign({ s }, porDia.get(s) || { total: 0, n: 0, itens: [] }));
  const media = uteisPass ? bruto / uteisPass : 0;
  let melhor = null;
  for (const x of dias) if (x.total > 0 && (!melhor || x.total > melhor.total)) melhor = x;

  // comparação com o mês anterior até o mesmo dia (_CALC: só a partir do Nº dia útil)
  const comp = obj(R.comp);
  const nm = nomeMes(mes);
  const nmAnt = nomeMes(mesAnterior(mes));
  const projDesde = num(R.proj_desde) || cfg.projDesde;
  const cedo = !!R.cedo;
  const aPartir = 'a partir do ' + projDesde + 'º dia útil';
  const dif = num(comp.pct);
  let compTxt;
  let compCls = 'comp';
  if (cedo) {
    compTxt = 'Comparação com ' + nmAnt + ' ' + aPartir;
    compCls += ' muted';
  } else if (dif !== null) {
    const ate = completo ? ' (mês inteiro)' : pdata(comp.ate) ? ' até ' + ddmm(comp.ate) : '';
    if (Math.abs(dif) < 0.0005) compTxt = 'Igual a ' + nmAnt + ate;
    else {
      compTxt = (dif < 0 ? '▼ ' : '▲ ') + pct(Math.abs(dif)) + (dif < 0 ? ' abaixo de ' : ' acima de ') + nmAnt + ate;
      compCls += dif < 0 ? ' baixo' : ' cima';
    }
  } else {
    compTxt = 'Sem vendas em ' + nmAnt + ' para comparar';
    compCls += ' muted';
  }

  let projRot = 'Projeção do mês';
  let projVal = null;
  if (completo) {
    projRot = 'Média por dia útil';
    projVal = uteisMes ? bruto / uteisMes : null;
  } else if (!cedo) projVal = num(R.proj);
  const frac = uteisMes ? Math.min(1, uteisPass / uteisMes) : 0;
  const diasTxt = completo
    ? plural(uteisMes, 'dia útil no mês', 'dias úteis no mês')
    : uteisPass + ' de ' + uteisMes + (uteisMes === 1 ? ' dia útil' : ' dias úteis') + ' já ' + (uteisPass === 1 ? 'passou' : 'passaram');
  const canc = obj(R.canceladas);

  const heroEsq = h(
    'div',
    { class: 'hero-esq' },
    h('div', { class: 'muted', style: 'font-size:14px', text: (completo ? 'Vendido em ' + nm + ' (mês inteiro)' : 'Vendido em ' + nm + ', até o dia ' + ateDia) + (ps.plat !== 'Todas' ? ' · ' + ps.plat : '') }),
    h('div', { class: 'grande', text: brl(bruto) }),
    notaCancMes(st, R, mes, nm),
    h('div', { class: compCls, text: compTxt }),
    h(
      'div',
      { class: 'proj' },
      projRot,
      cedo ? h('span', { class: 'muted', style: 'margin-left:6px;font-size:13px', text: aPartir }) : h('span', { class: 'num', text: projVal === null ? '—' : brl(projVal) })
    ),
    h('div', { class: 'prog', role: 'progressbar', 'aria-label': 'Dias úteis que já passaram', 'aria-valuemin': '0', 'aria-valuemax': String(uteisMes), 'aria-valuenow': String(uteisPass) }, h('i', { style: 'width:' + (frac * 100).toFixed(1) + '%' })),
    h('div', { class: 'muted', style: 'font-size:13px', text: diasTxt })
  );
  if (ps.plat === 'Todas') juntar(heroEsq, blocoMeta(st, RT, mes, completo, cedo));
  juntar(heroEsq, blocoCusto(R));
  {
    // soma do mês + disputa: cancelamentos (esquerda, lilás) x devoluções (direita, amarelo)
    const rdv = obj(R.dev);
    const vD = num(rdv.valor_dev) || 0;
    const vC = num(rdv.valor_canc) !== null ? num(rdv.valor_canc) : Math.max(0, (num(rdv.valor) || 0) - vD);
    juntar(heroEsq, [disputaDevCanc(vC, vD, num(rdv.cancelamentos) || 0, num(rdv.devolucoes) || 0, nm)]);
  }

  const heroDir = h(
    'div',
    { class: 'hero-dir' },
    h(
      'div',
      { class: 'cab' },
      h('div', {}, h('h2', { class: 'h2', text: 'Faturamento por dia útil' }), h('div', { class: 'ch-nota', hidden: true, text: 'valores das barras em mil R$' })),
      h('span', { class: 'muted', style: 'font-size:13px', text: melhor ? 'melhor dia: ' + ddmm(melhor.s) + ', ' + brl(melhor.total) : '' })
    ),
    grafico(st, dias, media, melhor),
    blocoDevHero(R, mes, completo)
  );

  const hero = h('section', { class: 'card hero', 'aria-label': 'Resumo do mês' }, heroEsq, heroDir, vendasDoDia(st, dias));

  // faixa de números (regras da _CALC: canceladas entram)
  const dm = obj(d.dev_mes);
  const rd = obj(R.dev);
  const nDev = num(rd.devolucoes) !== null ? num(rd.devolucoes) : num(dm.devolucoes) || 0;
  const nCanc = num(rd.cancelamentos) !== null ? num(rd.cancelamentos) : num(dm.cancelamentos) || 0;
  const liq = num(R.liquido) || 0;
  const comFrete = num(R.com_frete) || 0;
  const strip = h(
    'div',
    { class: 'strip' },
    stat('Líquido', nV ? brl(liq) : '—', nV && bruto ? 'margem de ' + pct(liq / bruto) : 'sem vendas ainda'),
    stat('Vendas', inteiro(nV), num(obj(R.canc_mes).n) ? plural(num(obj(R.canc_mes).n), 'cancelamento', 'cancelamentos') + ' em ' + nm : num(canc.n) ? 'inclui ' + plural(num(canc.n), 'cancelada', 'canceladas') : uteisPass ? NF1.format(nV / uteisPass) + ' por dia útil' : ''),
    stat('Ticket médio', num(R.ticket) !== null ? brl(R.ticket) : '—', num(R.maior) ? 'maior venda ' + brl(R.maior) : ''),
    stat('Comissão e frete', nV ? brl(comFrete) : '—', bruto ? pct(comFrete / bruto) + ' do bruto' : '', VERMELHO),
    stat('Devoluções', inteiro(nDev), (nV ? pct(nDev / nV) + ' das vendas · ' : '') + plural(nCanc, 'cancelamento', 'cancelamentos'), AMARELO)
  );

  const cvs = cardsEnvDev(R);
  const duas = h('div', { class: 'duas' }, rosca(RT, ps.plat), maisVendidos(vendas));

  // precisa de atenção
  const itens = [];
  const semEstado = num(dm.sem_estado) || 0;
  if (semEstado > 0) {
    const t = plural(semEstado, 'devolução sem estado da peça', 'devoluções sem estado da peça');
    if (telas.includes('devolucoes')) {
      itens.push(
        h(
          'button',
          {
            type: 'button',
            class: 'linkbtn',
            'data-k': 'at:dev',
            onclick: () => {
              // mesma regra do número: devoluções do mês escolhido sem estado da peça
              st.dev.filtro = 'Sem estado';
              st.dev.parte = 'dev';
              st.dev.semEstadoMes = mes;
              st.dev.mes = mes;
              st.dev.busca = '';
              st.dev.sel = null;
              st.dev.limite = 100;
              irPara(st, 'devolucoes');
            },
          },
          ponto(AMARELO),
          h('span', { text: t })
        )
      );
    } else itens.push(h('span', { class: 'it' }, ponto(AMARELO), t));
  } else itens.push(h('span', { class: 'it muted' }, ponto('#22c55e'), 'Todas as devoluções com estado da peça'));
  if (nCanc > 0) {
    itens.push(h('span', { class: 'it' }, ponto('#fb923c'), plural(nCanc, 'cancelamento', 'cancelamentos') + (nV ? ' (' + pct(nCanc / nV) + ' das vendas)' : '')));
  }
  const metaT = num(RT.meta);
  if (metaT) itens.push(h('span', { class: 'it' }, ponto('#1e90ff'), pct(num(RT.meta_pct)) + ' da meta de ' + brl(metaT)));
  else itens.push(h('span', { class: 'it muted' }, ponto('#4b5563'), 'Meta do mês não definida'));
  const semLiq = num(R.sem_liquido) || 0;
  if (semLiq > 0) itens.push(h('span', { class: 'it' }, ponto('#fb923c'), plural(semLiq, 'venda sem valor líquido', 'vendas sem valor líquido')));
  else if (nV) itens.push(h('span', { class: 'it muted' }, ponto('#22c55e'), 'Todas as vendas com valor líquido'));
  // valor digitado como texto na VENDAS: a planilha (e o site) não somam; corrigir lá
  const emTexto = num(R.em_texto) || 0;
  if (emTexto > 0) itens.push(h('span', { class: 'it', title: 'Bruto, líquido ou custo escrito como texto na aba VENDAS: o PAINEL e o site não somam. Corrija na planilha.' }, ponto('#fb923c'), plural(emTexto, 'venda com valor em texto (fora da conta)', 'vendas com valor em texto (fora da conta)')));
  const atencao = h('section', { class: 'card atencao', 'aria-label': 'Precisa de atenção' }, h('h2', { class: 'h2', style: 'flex:0 0 auto', text: 'Precisa de atenção' }), itens);

  const chipsEl = chips(
    ['Todas', ...plats],
    ps.plat,
    (p) => {
      ps.plat = p;
      ps.dia = null;
      redesenharTela(st);
    },
    'plat:',
    'Plataforma'
  );

  return [topo('Painel de vendas', 'Dados da Base, do Mercado Livre e do app LM', seletorMes(st)), chipsEl, hero, strip, cvs, duas, atencao];
}

/** Cancelamentos do mês pela data do cancelamento (a venda pode ser de um mês anterior: vendida em 20/11 e
 *  cancelada em 10/12 conta em dezembro). Lilás = venda deste mês (já está no bruto); laranja = venda de
 *  mês anterior. Clicar abre Devoluções > Cancelamentos do mês. */
function notaCancMes(st, R, mes, nm) {
  const cm = obj(R.canc_mes);
  const canc = obj(R.canceladas);
  if (!num(cm.n)) return num(canc.n) ? h('div', { class: 'nota-canc', text: 'inclui ' + plural(num(canc.n), 'cancelada', 'canceladas') + ' (' + brl(canc.valor) + ')' }) : null;
  const de = obj(cm.deste_mes);
  const an = obj(cm.anteriores);
  const pode = arr(st.data.telas).includes('devolucoes');
  return h(
    pode ? 'button' : 'div',
    {
      type: pode ? 'button' : null,
      class: 'nota-canc canc-mes',
      'data-k': 'canc-mes',
      title: pode ? 'Ver os cancelamentos de ' + nm : null,
      onclick: pode
        ? () => {
            st.dev.parte = 'canc';
            st.dev.mes = mes;
            st.dev.filtro = 'Todas';
            st.dev.busca = '';
            st.dev.sel = null;
            irPara(st, 'devolucoes');
          }
        : null,
    },
    h('b', { style: 'color:' + LILAS, text: plural(num(cm.n), 'cancelamento', 'cancelamentos') + ' em ' + nm + ' (' + brl(cm.valor) + ')' }),
    h('br'),
    num(de.n) ? h('span', { style: 'color:' + LILAS, text: inteiro(num(de.n)) + ' de vendas de ' + nm + ' (' + brl(de.valor) + ')' }) : null,
    num(de.n) && num(an.n) ? ' · ' : null,
    num(an.n) ? h('span', { style: 'color:#fb923c', text: inteiro(num(an.n)) + ' de vendas de meses anteriores (' + brl(an.valor) + ')' }) : null
  );
}

/** Meta do mês (só com "Todas"): valor, lápis para quem pode mudar, barra verde e % da meta. */
function blocoMeta(st, RT, mes, completo, cedo) {
  const d = st.data;
  const meta = num(obj(d.config).meta);
  const pode = !!obj(d.pode).meta && !!obj(d.config).meta_editavel;
  const f = st.meta && st.meta.mes === mes ? st.meta : null;
  const lapis =
    pode && !f
      ? h(
          'button',
          { type: 'button', class: 'lapis', 'data-k': 'meta-editar', title: 'Mudar a meta do mês', 'aria-label': 'Mudar a meta de ' + nomeMes(mes), onclick: () => abrirMeta(st, mes, meta) },
          icone('lapis', 16)
        )
      : null;
  const partes = [h('div', { class: 'proj linha-meta', style: 'margin-top:10px' }, 'Meta do mês', h('span', { class: 'num', text: meta ? brl(meta) : '—' }), lapis)];
  if (f) partes.push(formMeta(st, f));
  if (meta) {
    const bruto = num(RT.bruto) || 0;
    const mp = num(RT.meta_pct) !== null ? num(RT.meta_pct) : bruto / meta;
    const fm = Math.max(0, Math.min(1, mp));
    let t = pct(mp) + ' da meta';
    // regras do PAINEL (N11 e a barra C11): antes do Nº dia útil, só "projeção a partir do Nº dia útil"
    // (barra cinza); depois, "no ritmo" = vendeu da meta pelo menos a parte dos dias úteis que já passou
    // (barra verde; abaixo = laranja). Mês fechado: a mesma conta (todos os dias passaram) = meta batida ou não.
    let ritmo = cedo ? 'cedo' : '';
    if (cedo) t += ' · projeção a partir do ' + (num(RT.proj_desde) || 4) + 'º dia útil';
    else {
      if (!completo && num(RT.proj) !== null) t += ' · a projeção dá ' + pct(num(RT.proj) / meta);
      const um = num(RT.uteis_mes);
      const up = num(RT.uteis_passados);
      if (um && up !== null) {
        const noRitmo = mp >= up / um;
        if (completo) t += noRitmo ? ' · meta batida' : ' · abaixo da meta';
        else t += noRitmo ? ' · no ritmo' : ' · abaixo do ritmo';
        ritmo = noRitmo ? '' : 'baixo';
      }
    }
    partes.push(
      h('div', { class: 'prog meta' + (ritmo ? ' ' + ritmo : ''), role: 'progressbar', 'aria-label': 'Quanto da meta já foi vendido', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(fm * 100)) }, h('i', { style: 'width:' + (fm * 100).toFixed(1) + '%' })),
      h('div', { class: 'muted', style: 'font-size:13px', text: t })
    );
  } else if (!f) {
    partes.push(h('div', { class: 'muted', style: 'font-size:13px', text: pode ? 'Meta não definida: clique no lápis para pôr.' : 'Meta do mês não definida' }));
  }
  return partes;
}

/**
 * Custo do mês, em vermelho: comissões + frete pago por nós + outros custos + prejuízo das devoluções
 * (sem o frete da venda devolvida que já está nas vendas). As partes mostradas somam o total mostrado.
 */
function blocoCusto(R) {
  const c = obj(R.custo);
  const total = num(c.total);
  if (total === null) return [];
  const bruto = num(R.bruto) || 0;
  const fr = bruto > 0 ? Math.max(0, Math.min(1, total / bruto)) : 0;
  const nomes = [
    ['comissões', c.comissao],
    ['frete pago por nós', c.frete],
    ['outros custos', c.outros],
    ['prejuízo das devoluções', c.prejuizo],
  ];
  const redondos = partesRedondas(nomes.map(([, v]) => v), total);
  const partes = nomes.map(([k], i) => [k, redondos[i]]).filter(([k, v]) => k !== 'outros custos' || v !== 0);
  const lista = h('div', { class: 'custo-partes' });
  partes.forEach(([k, v], i) => {
    if (i) lista.append(' · ');
    // o frete da venda devolvida que já está nas vendas já sai do prejuízo (sem aviso na tela, para não confundir)
    lista.append(h('span', {}, k + ' ', h('b', { text: brl(v) })));
  });
  return [
    h('div', { class: 'proj linha-custo', style: 'margin-top:10px' }, 'Custo do mês', h('span', { class: 'num vermelho', text: brl(total) })),
    h('div', { class: 'prog custo', role: 'progressbar', 'aria-label': 'Custo do mês em relação ao faturamento', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(fr * 100)) }, h('i', { style: 'width:' + (fr * 100).toFixed(1) + '%' })),
    h('div', { class: 'muted', style: 'font-size:13px', text: (bruto > 0 ? pct(total / bruto) : '—') + ' do faturamento' }),
    lista,
  ];
}

/**
 * Abaixo do gráfico: devoluções (amarelo: a peça voltou do cliente) e cancelamentos (lilás: a venda foi desfeita)
 * separados, cada um com barras comparando com o mês anterior no mesmo período. Valor cheio das peças.
 * Não é custo: a peça volta para o estoque.
 */
/** Conta no mês em que aconteceu; a linha mostra de quando é a venda: deste mês (cor da parte) ou de
 *  mês anterior (laranja; ex.: vendida em 20/11, cancelada ou devolvida em 10/12). */
function divisaoVenda(sp, nm, cor) {
  const x = obj(sp);
  const de = obj(x.deste_mes);
  const an = obj(x.anteriores);
  if (!num(x.n)) return null;
  return h(
    'div',
    { class: 'devh-venda' },
    h('span', { style: 'color:' + cor, text: inteiro(num(de.n) || 0) + ' de vendas de ' + nm + ' (' + brl(de.valor) + ')' }),
    ' · ',
    h('span', { style: 'color:#fb923c', text: inteiro(num(an.n) || 0) + ' de vendas de meses anteriores (' + brl(an.valor) + ')' })
  );
}

function disputaDevCanc(vCanc, vDev, nCanc, nDev, nm) {
  const tot = vCanc + vDev;
  if (tot <= 0) return null;
  const pc = (vCanc / tot) * 100;
  const quem =
    Math.abs(vCanc - vDev) < 0.5
      ? h('span', { class: 'muted', text: 'Empate' })
      : vCanc > vDev
        ? h('span', { style: 'color:' + LILAS, text: 'Cancelamentos na frente por ' + brl(vCanc - vDev) })
        : h('span', { style: 'color:' + AMARELO, text: 'Devoluções na frente por ' + brl(vDev - vCanc) });
  return h(
    'div',
    { class: 'devh-soma' },
    h('div', { class: 'devh-soma-cab' }, h('span', { text: 'Devoluções + cancelamentos: ' }), h('b', { text: brl(tot) }), h('span', { class: 'muted', text: ' · ' + inteiro(nCanc + nDev) })),
    h(
      'div',
      { class: 'disputa', role: 'img', 'aria-label': 'Cancelamentos ' + brl(vCanc) + ' contra devoluções ' + brl(vDev) },
      h('i', { class: 'dc', style: 'width:' + pc.toFixed(1) + '%' }),
      h('i', { class: 'dd', style: 'width:' + (100 - pc).toFixed(1) + '%' })
    ),
    h(
      'div',
      { class: 'disputa-rot' },
      h('span', { style: 'color:' + LILAS, text: 'Cancelamentos ' + brl(vCanc) + ' · ' + Math.round(pc) + '%' }),
      h('span', { style: 'color:' + AMARELO, text: 'Devoluções ' + brl(vDev) + ' · ' + Math.round(100 - pc) + '%' })
    ),
    h('div', { class: 'disputa-quem' }, quem)
  );
}

function blocoDevHero(R, mes, completo) {
  const dv = obj(R.dev);
  const ant = obj(dv.ant);
  const nm = nomeMes(mes);
  const nmAnt = nomeMes(mesAnterior(mes));
  const ate = completo ? ' (mês inteiro)' : pdata(ant.ate) ? ' até ' + ddmm(ant.ate) : '';
  const parte = (tit, sub, cls, v, qtd, vAnt, qAnt, sp) => {
    const max = Math.max(v, vAnt, 1);
    const barra = (rot, val, q, ex) =>
      h(
        'div',
        { class: 'devh-lin' },
        h('span', { class: 'devh-rot', text: rot }),
        h('div', { class: 'devh-barra ' + cls + ex }, h('i', { style: 'width:' + ((val / max) * 100).toFixed(1) + '%' })),
        h('span', { class: 'devh-val' }, h('b', { text: brl(val) }), h('span', { class: 'muted', text: ' · ' + inteiro(q) }))
      );
    let compTxt = 'Sem ' + tit.toLowerCase() + ' em ' + nmAnt + ' para comparar';
    let compCls = 'devh-comp muted';
    if (vAnt > 0) {
      const dif = v / vAnt - 1;
      if (Math.abs(dif) < 0.0005) compTxt = 'Igual a ' + nmAnt + ate;
      else {
        // a mais é ruim (vermelho); a menos é bom (verde). Acima de 100%: mostra a diferença em reais
        const quanto = dif > 1 ? brl(v - vAnt) : pct(Math.abs(dif));
        compTxt = (dif < 0 ? '▼ ' : '▲ ') + quanto + (dif < 0 ? ' a menos que ' : ' a mais que ') + nmAnt + ate;
        compCls = 'devh-comp ' + (dif < 0 ? 'bom' : 'ruim');
      }
    }
    return h(
      'div',
      { class: 'devh-parte' },
      h('div', { class: 'devh-cab' }, h('span', { class: 'devh-tit ' + cls, text: tit }), ' ' + sub + ' ', h('b', { class: 'devh-num ' + cls, text: brl(v) })),
      barra(nm, v, qtd, ''),
      barra(nmAnt, vAnt, qAnt, ' ant'),
      h('div', { class: compCls, text: compTxt }),
      divisaoVenda(sp, nm, cls === 'canc' ? LILAS : AMARELO)
    );
  };
  const vDev = num(dv.valor_dev) || 0;
  const vCanc = num(dv.valor_canc) !== null ? num(dv.valor_canc) : Math.max(0, (num(dv.valor) || 0) - vDev);
  return h(
    'div',
    { class: 'devh', 'aria-label': 'Devoluções e cancelamentos do mês' },
    parte('Devoluções', 'a peça voltou do cliente:', 'dev', vDev, num(dv.devolucoes) || 0, num(ant.valor_dev) || 0, num(ant.devolucoes) || 0, R.dev_mes_venda),
    parte('Cancelamentos', 'a venda foi desfeita:', 'canc', vCanc, num(dv.cancelamentos) || 0, num(ant.valor_canc) || 0, num(ant.cancelamentos) || 0, R.canc_mes),
    h('div', { class: 'muted devh-nota', text: 'Valor cheio das peças. Não entra no custo: a peça volta para o estoque.' })
  );
}

/** Cartões de envios (verde) e devoluções (amarelo) do mês. */
function cardsEnvDev(R) {
  const e = obj(R.envios);
  const dv = obj(R.dev);
  const n = num(e.n) || 0;
  const cv = num(e.com_video);
  const env = h(
    'section',
    { class: 'card cv env', 'aria-label': 'Envios do mês' },
    h('div', { class: 'cv-tit' }, h('span', { class: 'pill env', text: 'Envios' })),
    h('div', { class: 'cv-num' }, h('span', { class: 'num', text: inteiro(n) }), n === 1 ? ' envio no mês' : ' envios no mês'),
    h('div', { class: 'cv-lin' }, 'frete pago ', h('b', { class: 'vermelho', text: brl(num(e.frete) || 0) }), ' · comissões ', h('b', { class: 'vermelho', text: brl(num(e.comissao) || 0) })),
    cv !== null ? h('div', { class: 'cv-lin verde', text: '🎥 ' + inteiro(cv) + ' de ' + inteiro(n) + ' com vídeo' }) : null
  );
  const nd = num(dv.devolucoes) || 0;
  const nc = num(dv.cancelamentos) || 0;
  // partes do prejuízo (fretes + peças estragadas) somando o prejuízo mostrado
  const [prFretes, prPecas] = partesRedondas([dv.fretes, dv.estragadas], num(dv.prejuizo) || 0);
  const dev = h(
    'section',
    { class: 'card cv dev', 'aria-label': 'Devoluções do mês' },
    h('div', { class: 'cv-tit' }, h('span', { class: 'pill dev', text: 'Devoluções' })),
    h('div', { class: 'cv-num' }, h('span', { class: 'num', text: inteiro(num(dv.total) || 0) }), ' no mês (' + plural(nd, 'devolução', 'devoluções') + ' + ' + plural(nc, 'cancelamento', 'cancelamentos') + ')'),
    h(
      'div',
      { class: 'cv-lin' },
      'valor das peças ',
      h('b', { text: brl2(num(dv.valor) || 0) }),
      // separado: devoluções (amarelo) e cancelamentos (lilás)
      h('span', { class: 'muted', text: ' (devoluções ' + brl(num(dv.valor_dev) || 0) + ' · cancelamentos ' + brl(num(dv.valor_canc) || 0) + ')' })
    ),
    h(
      'div',
      { class: 'cv-lin' },
      'prejuízo ',
      h('b', { class: 'vermelho', text: brl(num(dv.prejuizo) || 0) }),
      h('span', { class: 'muted', text: ' (fretes ' + brl(prFretes) + ' · peças estragadas ' + brl(prPecas) + ')' })
    ),
    // legenda pequena: o que cada número quer dizer (abre ao clicar)
    h(
      'details',
      { class: 'leg-dev' },
      h('summary', { text: 'ⓘ o que significa' }),
      h(
        'ul',
        null,
        h('li', null, h('b', { text: 'Devolução: ' }), 'o cliente recebeu e mandou a peça de volta.'),
        h('li', null, h('b', { text: 'Cancelamento: ' }), 'a venda foi cancelada antes de chegar ao cliente.'),
        h('li', null, h('b', { text: 'Valor das peças: ' }), 'quanto valiam as peças que voltaram.'),
        h('li', null, h('b', { text: 'Fretes: ' }), 'frete da ida (Tarifa Mercado Envios) + frete da volta (tarifa da devolução). No custo do mês só entra a volta quando a ida já está no custo da venda.'),
        h('li', null, h('b', { text: 'Peças estragadas: ' }), 'peça que voltou ruim, danificada ou faltando parte (perdemos o valor dela).'),
        h('li', null, h('b', { text: 'Prejuízo: ' }), 'fretes + peças estragadas. Entra no custo do mês.')
      )
    )
  );
  return h('div', { class: 'duas cvs' }, env, dev);
}

function escala(max) {
  if (!(max > 0)) return { passo: 1000, topo: 3000 };
  const alvo = max / 3;
  const mag = Math.pow(10, Math.floor(Math.log10(alvo)));
  const passo = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].map((f) => f * mag).find((p) => p >= alvo) || 10 * mag;
  return { passo, topo: passo * 3 };
}

function grafico(st, dias, media, melhor) {
  const ps = st.painel;
  const max = dias.reduce((m, x) => Math.max(m, x.total), 0);
  const esc = escala(Math.max(max, media));
  const ch = h('div', { class: 'ch', role: 'group', 'aria-label': 'Faturamento por dia útil. Clique num dia para ver as vendas dele.' });
  for (let i = 1; i <= 3; i++) {
    const v = esc.passo * i;
    const t = (100 - (v / esc.topo) * 100).toFixed(2);
    ch.append(h('div', { class: 'ch-grid', style: 'top:' + t + '%' }), h('span', { class: 'ch-yl', 'aria-hidden': 'true', style: 'top:calc(' + t + '% - 9px)', text: milLongo(v) }));
  }
  if (media > 0) {
    const t = (100 - (media / esc.topo) * 100).toFixed(2);
    ch.append(h('div', { class: 'ch-avg', style: 'top:' + t + '%' }), h('span', { class: 'ch-avgl', style: 'top:calc(' + t + '% - 22px)', text: 'média ' + brl(media) + '/dia' }));
  }
  const tip = h('div', { class: 'ch-tip', role: 'tooltip', hidden: true });
  const mostrar = (col, x, hp) => {
    tip.replaceChildren(h('b', { text: nomeDia(x.s) }), brl(x.total) + ' · ' + plural(x.n, 'venda', 'vendas'));
    tip.hidden = false;
    const w = ch.clientWidth;
    const cx = col.offsetLeft + col.offsetWidth / 2;
    tip.style.left = Math.max(80, Math.min(w - 80, cx)) + 'px';
    tip.style.bottom = 'calc(' + Math.min(hp, 82).toFixed(2) + '% + 26px)';
  };
  const esconder = () => {
    tip.hidden = true;
  };
  for (const x of dias) {
    const hp = esc.topo ? Math.max(0, (x.total / esc.topo) * 100) : 0;
    const sel = ps.dia === x.s;
    const cls = 'ch-col' + (melhor && melhor.s === x.s ? ' best' : '') + (sel ? ' sel' : '') + (ps.dia && !sel ? ' dim' : '');
    const col = h(
      'button',
      {
        type: 'button',
        class: cls,
        'aria-pressed': sel ? 'true' : 'false',
        'aria-label': nomeDia(x.s) + ': ' + brl(x.total) + ', ' + plural(x.n, 'venda', 'vendas'),
        'data-k': 'dia:' + x.s,
      },
      h('span', { class: 'ch-bar', style: 'height:' + hp.toFixed(2) + '%' }),
      x.total > 0
        ? h('span', { class: 'ch-v', 'aria-hidden': 'true', style: 'bottom:calc(' + hp.toFixed(2) + '% + 4px)' }, h('span', { class: 'lf', text: milLongo(x.total) }), h('span', { class: 'lc', text: milCurto(x.total) }))
        : null
    );
    col.onmouseenter = () => mostrar(col, x, hp);
    col.onfocus = () => mostrar(col, x, hp);
    col.onmouseleave = esconder;
    col.onblur = esconder;
    col.onclick = () => {
      ps.dia = sel ? null : x.s;
      redesenharTela(st);
    };
    ch.append(col);
  }
  ch.append(tip);
  if (!dias.length) ch.append(h('div', { class: 'ch-vazio', text: 'Nenhum dia útil passou ainda neste mês.' }));
  const eixo = h('div', { class: 'ch-x', 'aria-hidden': 'true' }, dias.map((x) => h('span', { class: ps.dia === x.s ? 'sel' : null, text: p2(pdata(x.s)[2]) })));
  return [ch, eixo];
}

function vendasDoDia(st, dias) {
  const ps = st.painel;
  const ultimo = [...dias].reverse().find((x) => x.n > 0) || null;
  let escolhido = ps.dia ? dias.find((x) => x.s === ps.dia) || null : null;
  if (ps.dia && !escolhido) ps.dia = null;
  const alvo = escolhido || ultimo;
  const caixa = h('div', { class: 'dia' });
  if (!alvo) {
    caixa.append(h('h2', { class: 'h2', text: 'Vendas do dia' }), h('div', { class: 'muted', style: 'font-size:14px', text: 'Nenhuma venda neste mês ainda.' }));
    return caixa;
  }
  const dia = nomeDia(alvo.s).replace(/^./, (c) => c.toLowerCase());
  const titulo = (escolhido ? 'Vendas de ' : 'Vendas do último dia: ') + dia;
  caixa.append(
    h(
      'div',
      { class: 'cab' },
      h('div', {}, h('h2', { class: 'h2', text: titulo }), h('div', { class: 'muted', style: 'font-size:13px', text: plural(alvo.n, 'venda', 'vendas') + ' · ' + brl(alvo.total) + (escolhido ? '' : ' · clique numa barra para ver outro dia') })),
      escolhido
        ? h(
            'button',
            {
              type: 'button',
              class: 'btn2 btn-p',
              'data-k': 'limpar-dia',
              onclick: () => {
                ps.dia = null;
                redesenharTela(st);
              },
            },
            'Limpar dia'
          )
        : null
    )
  );
  const itens = [...alvo.itens].sort((a, b) => (num(b.bruto) || 0) - (num(a.bruto) || 0));
  const linhas = itens.map((v) =>
    h(
      'tr',
      {},
      h('td', { class: 'muted so-largo', style: 'white-space:nowrap', text: txt(v.plat) }),
      h(
        'td',
        {},
        h('div', { text: txt(v.produto) || '—' }),
        h('div', { class: 'peq', text: ['SKU ' + (txt(v.sku) || '—'), txt(v.pedido) ? 'pedido ' + txt(v.pedido) : '', cancelada(v) ? 'cancelada' : ''].filter(Boolean).join(' · ') })
      ),
      h('td', { class: 'num r', text: brl(v.bruto) }),
      h('td', { class: 'num r muted', text: brl(v.liquido) })
    )
  );
  caixa.append(
    h(
      'div',
      { class: 'dia-lista rolagem', 'data-id': alvo.s },
      tabela(
        [
          { t: 'Plataforma', w: '16%', cls: 'so-largo' },
          { t: 'Peça', w: '56%' },
          { t: 'Bruto', w: '14%', r: true },
          { t: 'Líquido', w: '14%', r: true },
        ],
        linhas,
        'Vendas do dia ' + ddmm(alvo.s)
      )
    )
  );
  return caixa;
}

function rosca(RT, platEscolhida) {
  const lista = arr(RT.plats)
    .map((p) => ({ nome: txt(obj(p).nome) || 'Sem plataforma', t: num(obj(p).bruto) || 0, custo: num(obj(p).custo) || 0 }))
    .sort((a, b) => b.t - a.t);
  // Balcão aparece sempre (mesmo com R$ 0) e nunca vai para "Outros"
  const ehBalcao = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() === 'balcao';
  if (!lista.some((p) => ehBalcao(p.nome))) lista.push({ nome: 'Balcão', t: 0, custo: 0 });
  const total = lista.reduce((s, x) => s + x.t, 0);
  const balcao = lista.find((p) => ehBalcao(p.nome));
  const outras = lista.filter((p) => p !== balcao);
  let fatias = outras;
  if (outras.length > 4) {
    const resto = outras.slice(3);
    fatias = outras.slice(0, 3).concat([{ nome: 'Outros', t: resto.reduce((s, x) => s + x.t, 0), custo: resto.reduce((s, x) => s + x.custo, 0), outros: true }]);
  }
  fatias = fatias.map((f, i) => Object.assign({}, f, { cor: f.outros ? COR_OUTROS : CORES_PLAT[i] || COR_OUTROS }));
  // Balcão entra na posição do seu valor (antes de "Outros"), sempre com a mesma cor
  const bFatia = Object.assign({}, balcao, { cor: COR_BALCAO });
  const pos = fatias.findIndex((f) => f.outros || f.t < bFatia.t);
  fatias.splice(pos < 0 ? fatias.length : pos, 0, bFatia);
  // valores mostrados em reais inteiros que somam o faturamento e o "Comissão e frete" do mês
  const tRed = partesRedondas(fatias.map((f) => f.t), num(RT.bruto) !== null ? num(RT.bruto) : total);
  const cRed = partesRedondas(fatias.map((f) => f.custo), num(RT.com_frete));
  fatias.forEach((f, i) => Object.assign(f, { tTela: tRed[i], custoTela: cRed[i] }));

  const card = h('section', { class: 'card rosca-card', 'aria-label': 'Onde vendemos' }, h('h2', { class: 'h2', text: 'Onde vendemos' }));
  let fundo = 'conic-gradient(' + COR_OUTROS + ' 0 100%)';
  if (total > 0) {
    let acc = 0;
    const partes = fatias.map((f) => {
      const a = acc;
      acc += (f.t / total) * 100;
      return f.cor + ' ' + a.toFixed(2) + '% ' + acc.toFixed(2) + '%';
    });
    fundo = 'conic-gradient(' + partes.join(',') + ')';
  }
  const primeira = fatias[0];
  const resumo = total > 0 ? fatias.map((f) => f.nome + ' ' + pct(f.t / total)).join(', ') : 'Sem vendas no mês';
  const anel = h(
    'div',
    { class: 'rosca', role: 'img', 'aria-label': resumo, style: 'background:' + fundo },
    h(
      'div',
      { class: 'rosca-meio' },
      h('span', { class: 'num', text: total > 0 && primeira ? NF0.format(Math.round((primeira.t / total) * 100)) + '%' : '—' }),
      h('span', { class: 'muted', text: total > 0 && primeira ? primeira.nome : 'sem vendas' })
    )
  );
  const legenda = h(
    'div',
    { class: 'legenda' },
    fatias.map((f) =>
      h(
        'div',
        { class: 'it' + (f.outros ? ' muted' : ''), style: platEscolhida !== 'Todas' && platEscolhida === f.nome ? 'font-weight:700' : null },
        ponto(f.cor),
        h(
          'div',
          { class: 'nm' },
          h('span', { text: f.nome, title: f.nome }),
          // custo da plataforma (comissão + frete, coluna O da VENDAS), em vermelho
          h('span', { class: 'custo-plat', text: 'custo ' + brl(f.custoTela) + (f.t > 0 ? ' (' + pct0(f.custo / f.t) + ')' : '') })
        ),
        h('span', { class: 'num', text: brl(f.tTela) })
      )
    )
  );
  card.append(h('div', { class: 'rosca-lin' }, anel, legenda));
  return card;
}

function maisVendidos(vendas) {
  const grupos = new Map();
  for (const v of vendas) {
    const k = txt(v.sku) || txt(v.produto);
    if (!grupos.has(k)) grupos.set(k, { sku: txt(v.sku), produto: txt(v.produto), bruto: 0, liq: 0, temLiq: false, qtd: 0 });
    const g = grupos.get(k);
    g.bruto += num(v.bruto) || 0;
    const l = num(v.liquido);
    if (l !== null) {
      g.liq += l;
      g.temLiq = true;
    }
    g.qtd += num(v.qtd) || 1;
  }
  const top = [...grupos.values()].sort((a, b) => b.bruto - a.bruto).slice(0, 5);
  const card = h('section', { class: 'card top5 rolagem', 'aria-label': 'Mais vendidos do mês' }, h('h2', { class: 'h2', style: 'margin-bottom:8px', text: 'Mais vendidos do mês' }));
  if (!top.length) {
    card.append(h('div', { class: 'vazio', text: 'Nenhuma venda neste mês ainda.' }));
    return card;
  }
  const linhas = top.map((g) =>
    h(
      'tr',
      {},
      h('td', { text: (g.qtd > 1 ? inteiro(g.qtd) + '× ' : '') + (g.produto || '—') }),
      h('td', { class: 'muted so-largo', text: g.sku || '—' }),
      h('td', { class: 'num r', text: brl(g.bruto) }),
      h('td', { class: 'num r', style: 'color:#93a1b0', text: g.temLiq ? brl(g.liq) : '—' })
    )
  );
  card.append(
    tabela(
      [
        { t: 'Peça', w: '62%' },
        { t: 'SKU', w: '14%', cls: 'so-largo' },
        { t: 'Bruto', w: '12%', r: true },
        { t: 'Líquido', w: '12%', r: true },
      ],
      linhas,
      'Cinco peças que mais venderam no mês'
    )
  );
  return card;
}

// ------------------------------------------------------------------ VENDAS

function telaVendas(st) {
  const d = st.data;
  const vs = st.vendas;
  const todas = arr(d.vendas);
  const plats = plataformas(todas);
  if (vs.plat !== 'Todas' && !plats.includes(vs.plat)) vs.plat = 'Todas';
  const q = norm(vs.busca).trim();
  const lista = todas
    .filter((v) => vs.plat === 'Todas' || txt(v.plat) === vs.plat)
    .filter((v) => !q || norm([v.produto, v.sku, v.pedido, v.mkt, v.cliente].map(txt).join(' ')).includes(q))
    .sort((a, b) => dia10(b.data).localeCompare(dia10(a.data)) || txt(b.pedido).localeCompare(txt(a.pedido), 'pt-BR', { numeric: true }));

  // canceladas entram na conta (como a _CALC e o DASHBOARD dos chefes); a nota mostra quantas
  const canc = lista.filter(cancelada);
  const bruto = soma(lista, 'bruto');
  const comLiq = lista.filter((v) => num(v.liquido) !== null);
  const liq = soma(comLiq, 'liquido');
  const custo = soma(lista, 'custo');
  const maior = lista.reduce((m, v) => Math.max(m, num(v.bruto) || 0), 0);

  const strip = h(
    'div',
    { class: 'strip' },
    stat('Vendas', inteiro(lista.length), canc.length ? 'inclui ' + plural(canc.length, 'cancelada', 'canceladas') + ' (' + brl(soma(canc, 'bruto')) + ')' : 'nenhuma cancelada'),
    stat('Bruto', brl(bruto), q || vs.plat !== 'Todas' ? 'do que está na lista' : 'do mês'),
    stat('Líquido', comLiq.length ? brl(liq) : '—', bruto && comLiq.length ? 'margem de ' + pct(liq / bruto) : ''),
    stat('Ticket médio', lista.length ? brl(bruto / lista.length) : '—', maior ? 'maior venda ' + brl(maior) : ''),
    stat('Comissão e frete', lista.length ? brl(custo) : '—', bruto ? pct(custo / bruto) + ' do bruto' : '', VERMELHO)
  );

  const filtros = h(
    'div',
    { class: 'filtros' },
    campoBusca(st, 'busca-vendas', vs.busca, 'Produto, SKU, pedido ou cliente', (v) => {
      vs.busca = v;
      vs.limite = 200;
    }),
    chips(
      ['Todas', ...plats],
      vs.plat,
      (p) => {
        vs.plat = p;
        vs.limite = 200;
        redesenharTela(st);
      },
      'vplat:',
      'Plataforma'
    )
  );

  // venda que acabou de ser lançada pelo site: fica destacada
  const nova = vs.nova;
  const ehNova = (v) => !!nova && dia10(v.data) === nova.data && txt(v.produto) === nova.produto && Math.abs((num(v.bruto) || 0) - (nova.bruto || 0)) < 0.005;
  const mostrar = lista.slice(0, vs.limite);
  const linhas = mostrar.map((v) =>
    h(
      'tr',
      { class: ehNova(v) ? 'nova' : null },
      h('td', { class: 'num', style: 'white-space:nowrap', text: ddmm(v.data) }),
      h('td', { style: 'white-space:nowrap', text: txt(v.plat) }),
      h('td', {}, h('div', { class: 'num', text: txt(v.pedido) || '—' }), v.mkt ? h('div', { class: 'peq quebra', text: txt(v.mkt) }) : null),
      h(
        'td',
        { class: 'prod' },
        h('div', { text: (num(v.qtd) > 1 ? inteiro(num(v.qtd)) + '× ' : '') + (txt(v.produto) || '—') }),
        v.cliente ? h('div', { class: 'peq', text: txt(v.cliente) }) : null
      ),
      h('td', { class: 'muted', text: txt(v.sku) }),
      celValor(v, 'bruto', 'num r'),
      celValor(v, 'liquido', 'num r muted'),
      h('td', { class: 'peq', text: txt(v.pagto) }),
      h('td', { style: 'white-space:nowrap' }, v.status ? h('span', { class: 'pill ' + classeStatus(v.status), text: txt(v.status) }) : null)
    )
  );

  const card = h('section', { class: 'card rolagem tab-vendas', style: 'padding:6px 8px', 'aria-label': 'Lista de vendas' });
  if (!lista.length) {
    card.append(h('div', { class: 'vazio', text: q ? 'Nenhuma venda com "' + vs.busca.trim() + '".' : 'Nenhuma venda neste mês.' }));
  } else {
    juntar(card, [
      tabela(
        [
          { t: 'Data' },
          { t: 'Plataforma' },
          { t: 'Pedido' },
          { t: 'Produto' },
          { t: 'SKU' },
          { t: 'Bruto', r: true },
          { t: 'Líquido', r: true },
          { t: 'Pagamento' },
          { t: 'Status' },
        ],
        linhas,
        'Vendas do mês, mais novas primeiro'
      ),
      botaoMais(
        lista.length - mostrar.length,
        200,
        () => {
          vs.limite += 200;
          redesenharTela(st);
        },
        'mais-vendas'
      ),
    ]);
  }

  const sub = 'Vendas do mês, direto da planilha VENDAS · ' + plural(lista.length, 'linha', 'linhas');
  const form = st.forms.venda ? formulario(st, 'venda') : null;
  const nTexto = lista.filter((v) => Object.keys(obj(v.em_texto)).length).length;
  const avisoTexto = nTexto
    ? h('div', { class: 'aviso-info', role: 'status' }, icone('alerta', 20), h('span', { text: plural(nTexto, 'venda tem', 'vendas têm') + ' valor escrito como texto na planilha (marcado com ⚠). Como no PAINEL, esse valor não entra nas contas: corrija na aba VENDAS.' }))
    : null;
  return [topo('Vendas', sub, h('div', { class: 'top-acoes' }, botaoBalcao(st), botaoAdicionar(st, 'venda', 'Adicionar venda'), seletorMes(st))), form, avisoTexto, filtros, strip, card];
}

/** Célula de bruto/líquido: valor digitado como TEXTO na planilha aparece como está, marcado (fora da conta). */
function celValor(v, campo, classe) {
  const et = txt(obj(v.em_texto)[campo]);
  if (et) {
    return h('td', { class: classe + ' em-texto', style: 'white-space:nowrap', title: 'Escrito como texto na planilha: não entra nas contas (como no PAINEL). Corrija na aba VENDAS.' }, et + ' ⚠');
  }
  return h('td', { class: classe, style: 'white-space:nowrap', text: brl2(v[campo]) });
}

// ------------------------------------------------------------------ MESES ANTERIORES

function telaMeses(st) {
  const d = st.data;
  const meses = arr(d.meses_ant).filter((m) => m && /^\d{4}-\d{2}$/.test(txt(m.mes)));
  const partes = [topo('Meses anteriores', 'Um mês por linha, do mais novo para o mais antigo, como a aba MESES ANTERIORES da planilha calcula.')];
  if (d.meses_aviso) partes.push(h('div', { class: 'aviso-info', role: 'status' }, icone('alerta', 20), h('span', { text: txt(d.meses_aviso) })));
  if (!meses.length) {
    partes.push(h('div', { class: 'card vazio', text: 'Nenhum mês na aba MESES ANTERIORES ainda.' }));
    return partes;
  }
  const td = (texto, cls) => h('td', { class: 'num r' + (cls ? ' ' + cls : ''), text: texto });
  const din = (x) => (num(x) === null ? '—' : brl(x));
  const qtd = (x) => (num(x) === null ? '—' : inteiro(num(x)));
  const linhas = meses.map((m) => {
    const andamento = norm(m.situacao).includes('andamento');
    const va = num(m.vs_ant);
    return h(
      'tr',
      { class: andamento ? 'andamento' : null },
      h('th', { scope: 'row', class: 'mes-nome', text: txt(m.nome) || txt(m.mes) }),
      h('td', {}, txt(m.situacao) ? h('span', { class: 'pill ' + (andamento ? 'andamento' : 'neutro'), text: txt(m.situacao) }) : '—'),
      td(num(m.meta) ? brl(m.meta) : '—', 'muted'),
      td(din(m.bruto)),
      td(pct(num(m.meta_pct))),
      td(din(m.liquido)),
      td(pct(num(m.margem))),
      td(qtd(m.vendas)),
      td(din(m.ticket)),
      td(din(m.com_frete), 'vermelho'),
      td(qtd(m.devolucoes)),
      td(qtd(m.cancelamentos)),
      td(pct(num(m.taxa_dev))),
      td(din(m.prejuizo), 'vermelho'),
      td(va === null ? '—' : (va < 0 ? '▼ ' : va > 0 ? '▲ ' : '') + pct(Math.abs(va)), va === null ? 'muted' : va < 0 ? 'baixo' : va > 0 ? 'cima' : '')
    );
  });
  partes.push(
    h(
      'section',
      { class: 'card rolagem tab-meses', style: 'padding:6px 8px', 'aria-label': 'Meses anteriores' },
      tabela(
        [
          { t: 'Mês' },
          { t: 'Situação' },
          { t: 'Meta', r: true },
          { t: 'Faturamento bruto', r: true },
          { t: '% da meta', r: true },
          { t: 'Faturamento líquido', r: true },
          { t: 'Margem', r: true },
          { t: 'Nº de vendas', r: true },
          { t: 'Ticket médio', r: true },
          { t: 'Comissão + frete', r: true },
          // \u00AD = hífen que só aparece se a palavra precisar quebrar (a tabela cabe na tela)
          { t: 'Devolu\u00ADções', r: true },
          { t: 'Cancela\u00ADmentos', r: true },
          { t: 'Taxa de devolução', r: true },
          { t: 'Prejuízo (dev. + canc.)', r: true },
          { t: 'Bruto vs mês anterior', r: true },
        ],
        linhas,
        'Um mês por linha, o mais novo primeiro'
      )
    ),
    h('p', { class: 'peq', text: 'Números da planilha (aba MESES ANTERIORES). O mês em andamento muda até o fim do mês.' })
  );
  return partes;
}

// ------------------------------------------------------------------ DEVOLUÇÕES

function podarEdicoes(dv, linhas) {
  const porId = new Map(linhas.map((r) => [txt(r.id), r]));
  for (const id of Object.keys(dv.ed)) {
    const r = porId.get(id);
    if (!r) continue;
    const e = dv.ed[id];
    for (const c of Object.keys(e)) if (txt(r[c]) === e[c]) delete e[c];
    if (!Object.keys(e).length) delete dv.ed[id];
  }
}

// Status Base "Vídeo Finalizado da devolução": o app LM já gravou e finalizou (mesmo sem link na coluna R).
const videoNaBase = (r) => norm(r.status).includes('video finalizado');
const temVideo = (r) => txt(r.video) === 'gravado' || !!txt(r.video_id) || !!urlSegura(r.video_url) || videoNaBase(r);
const ehCancelamento = (r) => norm(r.tipo).startsWith('cancel');
// cliente pediu a devolução no ML, a peça ainda não voltou: aparece na lista, mas fora dos totais
const ehSolicitada = (r) => norm(r.tipo).startsWith('solicitad');
// finalizada: marcada pelo app LM (coluna X) ou a Base já fechou ("... Finalizad...")
const finalizadaNaBase = (r) => !!r.finalizado || norm(r.status).includes('finalizad');
// nada mais a responder no ML: finalizada ou cancelada na Base
const resolvida = (r) => finalizadaNaBase(r) || norm(r.status).trim().startsWith('cancel');

// o ML diz que a peça está voltando: o prazo antigo (responder ao pedido) já passou e o próximo só começa
// quando a peça chegar
const pecaACaminho = (r) => /a caminho/.test(norm(r.ml_situacao));
function prazoInfo(r, hoje) {
  if (resolvida(r)) return { t: 'resolvida', c: '#93a1b0' };
  if (pecaACaminho(r)) return { t: 'peça a caminho', c: '#93a1b0' };
  const p = dia10(r.prazo);
  if (!pdata(p)) return { t: '—', c: '#93a1b0' };
  const n = difDias(hoje, p);
  if (n < -1) return { t: 'venceu há ' + n * -1 + ' dias', c: '#f87171' };
  if (n === -1) return { t: 'venceu ontem', c: '#f87171' };
  if (n === 0) return { t: 'hoje', c: '#f87171' };
  if (n === 1) return { t: 'amanhã', c: '#f87171' };
  return { t: 'em ' + n + ' dias', c: '#eef2f6' };
}

/** Célula "Custo ML": o que o Mercado Livre cobrou (vermelho) ou pagou (verde) nessa venda; — = ainda não lido. */
function celCustoMl(r) {
  const t = num(r.ml_total);
  const tip = txt(r.ml_situacao) ? 'No ML: ' + txt(r.ml_situacao) : null;
  if (t === null && r.ml_aguardando)
    return h('td', { class: 'so-largo', style: 'color:#fb923c;white-space:nowrap', text: 'aguardando', title: 'Devolução solicitada: o ML ainda não devolveu o dinheiro ao cliente' + (tip ? ' · ' + tip : '') });
  if (t === null) return h('td', { class: 'so-largo', style: 'color:#93a1b0', text: '—', title: 'Ainda não lido no Mercado Livre' });
  if (Math.abs(t) < 0.005) return h('td', { class: 'so-largo', style: 'color:#93a1b0;white-space:nowrap', text: 'R$ 0', title: tip });
  return h('td', {
    class: 'so-largo',
    style: 'font-weight:700;white-space:nowrap;color:' + (t < 0 ? '#f87171' : '#4ade80'),
    text: (t < 0 ? '−' : '+') + brl2(Math.abs(t)),
    title: (t < 0 ? 'O ML cobrou de nós' : 'O ML nos pagou') + (tip ? ' · ' + tip : ''),
  });
}

function telaDevolucoes(st) {
  const d = st.data;
  const dv = st.dev;
  const hoje = /^\d{4}-\d{2}-\d{2}/.test(txt(d.hoje)) ? dia10(d.hoje) : iso(new Date());
  const todas = arr(d.devolucoes).filter((r) => r && r.id !== undefined && r.id !== null);
  // Devoluções e Cancelamentos ficam em partes separadas (cada uma com seus números, filtros e lista)
  if (dv.parte !== 'canc') dv.parte = 'dev';
  const daParte = (parte) => todas.filter((r) => ehCancelamento(r) === (parte === 'canc'));
  {
    // busca vinda de fora (ex.: "Ver devolução" nos Vídeos): se só existe na outra parte, vai para ela
    const q0 = norm(dv.busca).trim();
    const acha = (r) => norm([r.venda, r.pedido, r.cliente, r.produto, r.sku, r.caixa, r.nf].map(txt).join(' ')).includes(q0);
    const outra = dv.parte === 'canc' ? 'dev' : 'canc';
    if (q0 && !daParte(dv.parte).some(acha) && daParte(outra).some(acha)) dv.parte = outra;
  }
  const ehCanc = dv.parte === 'canc';
  // filtro por mês: sempre abre no mês atual; "todos" = todos os meses. Com busca, procura em todos os meses.
  const mesAtual = mesDe(hoje);
  const mesesDisp = [...new Set(todas.map((r) => mesDe(r.data)).filter((m) => /^\d{4}-\d{2}$/.test(m)).concat([mesAtual]))].sort().reverse();
  if (dv.mes !== 'todos' && !mesesDisp.includes(dv.mes)) dv.mes = mesAtual;
  const noMes = (r) => dv.mes === 'todos' || mesDe(r.data) === dv.mes;
  const buscando = norm(dv.busca).trim() !== '';
  const linhas = daParte(dv.parte).filter((r) => buscando || noMes(r));
  const nomeSel = dv.mes === 'todos' ? 'todos os meses' : nomeMes(dv.mes) + (dv.mes.slice(0, 4) !== mesAtual.slice(0, 4) ? ' de ' + dv.mes.slice(0, 4) : '');
  const selMes = h(
    'select',
    {
      id: 'mes-dev',
      class: 'in',
      onchange: (e) => {
        dv.mes = e.target.value;
        dv.sel = null;
        dv.limite = 100;
        redesenharTela(st);
      },
    },
    mesesDisp
      .map((m) => h('option', { value: m, text: nomeMes(m).replace(/^./, (c) => c.toUpperCase()) + ' ' + m.slice(0, 4) + (m === mesAtual ? ' (este mês)' : '') }))
      .concat([h('option', { value: 'todos', text: 'Todos os meses' })])
  );
  selMes.value = dv.mes;
  const campoMesDev = h('div', { class: 'campo-mes' }, h('label', { for: 'mes-dev', text: 'Mês' }), selMes);

  // vence hoje ou amanhã (as já vencidas, canceladas ou fechadas na Base não contam)
  const venceLogo = (r) => {
    if (ehCancelamento(r) || resolvida(r) || pecaACaminho(r) || !pdata(r.prazo)) return false;
    const n = difDias(hoje, dia10(r.prazo));
    return n !== null && n >= 0 && n <= 1;
  };
  const semVideo = (r) => !ehCancelamento(r) && !temVideo(r) && !finalizadaNaBase(r);
  // "Sem estado" (atalho do Painel): mesma regra do número do Painel (devolução do mês sem estado da peça)
  const validos = new Set(
    arr(obj(d.listas).estado)
      .map((e) => txt(e).trim().toLowerCase())
      .filter((e) => e && !e.startsWith('cancel'))
  );
  const mesSemEstado = /^\d{4}-\d{2}$/.test(txt(dv.semEstadoMes)) ? txt(dv.semEstadoMes) : mesDe(hoje);
  const semEstado = (r) => {
    if (ehCancelamento(r) || mesDe(r.data) !== mesSemEstado) return false;
    const e = txt(r.estado).trim().toLowerCase();
    return !e || (validos.size > 0 && !validos.has(e));
  };
  // a peça NÃO voltou: o ML diz "Devolução não entregue" e ninguém gravou vídeo
  const naoVoltou = (r) => !ehCancelamento(r) && !temVideo(r) && /nao entregue/.test(norm(r.ml_situacao));
  const estragadaR = (r) => !ehCancelamento(r) && /ruim|danific|faltando/.test(norm(r.estado));
  const REGRAS = {
    Todas: () => true,
    'Vence logo': venceLogo,
    'Sem vídeo': semVideo,
    // pelo "Total a receber" do ML (aba _CUSTO_ML): + = o ML nos pagou; − = o ML cobrou de nós
    '+ Positivo': (r) => num(r.ml_total) !== null && num(r.ml_total) > 0,
    '− Negativo': (r) => num(r.ml_total) !== null && num(r.ml_total) < 0,
    'Sem estado': semEstado,
    'Não salvas': (r) => !!dv.ed[txt(r.id)],
    'Não voltaram': naoVoltou,
    Solicitadas: ehSolicitada,
    Estragadas: estragadaR,
  };
  const filtrosParte = ehCanc ? FILTROS_CANC : FILTROS_DEV;
  if (!REGRAS[dv.filtro] || (!filtrosParte.includes(dv.filtro) && !FILTROS_DEV_ATALHO.includes(dv.filtro)) || (ehCanc && ['Sem estado', 'Não voltaram', 'Estragadas'].includes(dv.filtro))) dv.filtro = 'Todas';

  // faixa de números
  const nSemVid = linhas.filter(semVideo).length;
  const chegaram = linhas.filter((r) => !ehCancelamento(r) && temVideo(r));
  const voltou = chegaram.filter((r) => simNao(r.estoque) === 'sim').length;
  // sem vídeo, separado pelo que o ML diz da devolução
  const svs = linhas.filter(semVideo);
  const svNaoVoltou = svs.filter((r) => /nao entregue/.test(norm(r.ml_situacao))).length;
  const svCaminho = svs.filter((r) => /a caminho|prepara|data atualizada/.test(norm(r.ml_situacao))).length;
  // "chegou" só quando o ML diz que a devolução terminou (o resto: o ML não diz onde a peça está)
const svChegou = svs.filter((r) => /finalizada|devolvido|entregamos/.test(norm(r.ml_situacao)) && !/nao entregue/.test(norm(r.ml_situacao))).length;
const svSemInfo = svs.length - svNaoVoltou - svCaminho - svChegou;
  const subSemVid = svs.length
    ? [svCaminho ? inteiro(svCaminho) + ' a caminho' : '', svNaoVoltou ? inteiro(svNaoVoltou) + ' não voltaram' : '',
       svChegou ? inteiro(svChegou) + ' chegaram sem gravar' : '', svSemInfo ? inteiro(svSemInfo) + ' sem informação do ML' : ''].filter(Boolean).join(' · ')
    : 'todas gravadas';
  const naoVoltouEst = chegaram.filter((r) => simNao(r.estoque) === 'não' || simNao(r.estoque) === 'nao').length;
  const semMarcar = chegaram.length - voltou - naoVoltouEst;
  const subEstoque = 'das gravadas' + (naoVoltouEst ? ' · ' + inteiro(naoVoltouEst) + ' não voltaram' : '') +
    (semMarcar > 0 ? ' · ' + inteiro(semMarcar) + ' sem marcar' : '');
  // custo de verdade do mês = só DINHEIRO, pelo Mercado Livre (Detalhe da venda > "Total a receber", aba _CUSTO_ML):
  // o que o ML cobrou de nós − o que o ML nos pagou. Peça estragada é mercadoria (e o valor é o preço de venda,
  // não o custo da peça): aparece separada, só para informação, e NÃO soma no custo.
  const doMes = daParte(dv.parte).filter(noMes);
  const mlT = (r) => num(r.ml_total);
  const estragada = (r) => /ruim|danific|faltando/.test(norm(r.estado));
  const cobrou = doMes.reduce((s, r) => s + (mlT(r) !== null && mlT(r) < 0 ? -mlT(r) : 0), 0);
  const pagou = doMes.reduce((s, r) => s + (mlT(r) !== null && mlT(r) > 0 ? mlT(r) : 0), 0);
  const estragadas = doMes.filter((r) => !ehCancelamento(r) && estragada(r) && !(mlT(r) > 0));
  const vEstragadas = estragadas.reduce((s, r) => s + (num(r.valor) || 0), 0);
  const custoMes = cobrou - pagou;
  const naoLidas = doMes.filter((r) => mlT(r) === null && !r.ml_aguardando).length;
  const aguardando = doMes.filter((r) => r.ml_aguardando).length;
  // ML cobrou em vermelho, ML pagou em verde
  const custoSub = h(
    'span',
    {},
    h('span', { style: 'color:#f87171', text: 'ML cobrou ' + brl(cobrou) }),
    pagou ? ' · ' : null,
    pagou ? h('span', { style: 'color:#4ade80', text: 'ML pagou ' + brl(pagou) }) : null,
    naoLidas ? ' · ' + inteiro(naoLidas) + ' sem leitura do ML' : null,
    aguardando ? ' · ' + inteiro(aguardando) + ' aguardando o ML' : null
  );
  const confirmadas = doMes.filter((r) => !ehSolicitada(r));
  const solicitadas = doMes.filter(ehSolicitada);
  const vPecasMes = confirmadas.reduce((s, r) => s + (num(r.valor) || 0), 0);
  const vSolic = solicitadas.reduce((s, r) => s + (num(r.valor) || 0), 0);
  // caixas clicáveis: cada uma liga o filtro da lista
  const clicavel = (filtro, el) => {
    el.classList.add('clicavel');
    if (dv.filtro === filtro && filtro !== 'Todas') el.classList.add('ativo');
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('data-k', 'stat:' + filtro);
    el.title = filtro === 'Todas' ? 'Mostrar todas' : 'Mostrar só: ' + filtro;
    const ir = () => {
      dv.filtro = dv.filtro === filtro ? 'Todas' : filtro;
      dv.limite = 100;
      redesenharTela(st);
    };
    el.addEventListener('click', ir);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
    return el;
  };
  // não voltaram (ML: devolução não entregue) = dinheiro para cobrar do ML
  const nvLista = doMes.filter(naoVoltou);
  const vNaoVoltou = nvLista.reduce((s, r) => s + (num(r.valor) || 0), 0);
  // estragadas: prazo de 3 dias úteis (a partir da gravação) para reclamar no ML
  const prazosRecl = estragadas.map((r) => maisDiasUteis(r.gravado_em, 3)).filter((d) => d && d >= new Date(hoje + 'T00:00:00'));
  prazosRecl.sort((a, b) => a - b);
  const subEstr = h(
    'span',
    {},
    estragadas.length ? brl(vEstragadas) + ' em preço de venda' : 'em ' + nomeSel,
    prazosRecl.length
      ? h('span', { style: 'color:#f87171;display:block', text: inteiro(prazosRecl.length) + ' para reclamar no ML até ' + String(prazosRecl[0].getDate()).padStart(2, '0') + '/' + String(prazosRecl[0].getMonth() + 1).padStart(2, '0') })
      : null
  );
  const strip = ehCanc
    ? h(
        'div',
        { class: 'strip' },
        clicavel('Todas', stat('Valor das peças', brl(vPecasMes), plural(doMes.length, 'cancelamento', 'cancelamentos') + ' em ' + nomeSel, LILAS)),
        clicavel('− Negativo', stat('Custo em ' + nomeSel, brl(custoMes), custoSub, custoMes > 0 ? '#f87171' : null)),
        stat('Sem vídeo nem prazo', '—', 'cancelamento não volta peça usada: não precisa gravar')
      )
    : h(
        'div',
        { class: 'strip' },
        clicavel(
        solicitadas.length ? 'Solicitadas' : 'Todas',
        stat(
          'Valor das peças',
          brl(vPecasMes),
          h(
            'span',
            {},
            plural(confirmadas.length, 'devolução', 'devoluções') + ' em ' + nomeSel,
            solicitadas.length
              ? h('span', { style: 'color:#fb923c;display:block', text: '+ ' + plural(solicitadas.length, 'solicitada', 'solicitadas') + ' (' + brl(vSolic) + ') · ainda não voltaram' })
              : null
          ),
          AMARELO
        )
      ),
        clicavel('Sem vídeo', stat('Sem vídeo', inteiro(nSemVid), subSemVid, nSemVid ? '#facc15' : null)),
        clicavel('Não voltaram', stat('Não voltaram', brl(vNaoVoltou), nvLista.length ? inteiro(nvLista.length) + ' com devolução não entregue · cobrar do ML' : 'todas chegaram', nvLista.length ? '#f87171' : null)),
        clicavel('− Negativo', stat('Custo em ' + nomeSel, brl(custoMes), custoSub, custoMes > 0 ? '#f87171' : null)),
        clicavel('Estragadas', stat('Voltaram estragadas', inteiro(estragadas.length), subEstr))
      );

  const nomesFiltros = filtrosParte.concat(FILTROS_DEV_ATALHO.filter((f) => f === dv.filtro));
  const chipsEl = chips(
    nomesFiltros.map((nome) => ({ nome, n: linhas.filter(REGRAS[nome]).length })),
    dv.filtro,
    (f) => {
      dv.filtro = f;
      dv.limite = 100;
      redesenharTela(st);
    },
    'dfil:',
    'Filtro das devoluções'
  );

  const nDevT = daParte('dev').filter(noMes).filter((r) => !ehSolicitada(r)).length;
  const nCancT = daParte('canc').filter(noMes).length;
  const trocarParte = (pt) => {
    if (dv.parte === pt) return;
    dv.parte = pt;
    dv.filtro = 'Todas';
    dv.sel = null;
    dv.limite = 100;
    redesenharTela(st);
  };
  const abaParte = (pt, nome, n, dica) =>
    h(
      'button',
      { type: 'button', role: 'tab', class: 'parte-aba ' + pt + (dv.parte === pt ? ' on' : ''), 'aria-selected': dv.parte === pt ? 'true' : 'false', 'data-k': 'parte:' + pt, onclick: () => trocarParte(pt) },
      h('span', { class: 'pa-nome' }, nome, h('span', { class: 'n', text: inteiro(n) })),
      h('span', { class: 'pa-dica', text: dica })
    );
  const partesEl = h(
    'div',
    { class: 'partes-dev', role: 'tablist', 'aria-label': 'Devoluções ou cancelamentos' },
    abaParte('dev', 'Devoluções', nDevT, 'o cliente recebeu e mandou a peça de volta'),
    abaParte('canc', 'Cancelamentos', nCancT, 'a venda foi desfeita antes ou na entrega')
  );

  const q = norm(dv.busca).trim();
  const lista = linhas
    .filter(REGRAS[dv.filtro])
    .filter((r) => !q || norm([r.venda, r.pedido, r.cliente, r.produto, r.sku, r.caixa, r.nf].map(txt).join(' ')).includes(q));

  // total do filtro + / − (soma do "Total a receber" do ML das vendas da lista)
  let somaMl = null;
  if (dv.filtro === '+ Positivo' || dv.filtro === '− Negativo') {
    const tot = lista.reduce((s, r) => s + (num(r.ml_total) || 0), 0);
    const pos = dv.filtro === '+ Positivo';
    somaMl = h(
      'div',
      { class: 'soma-ml ' + (pos ? 'pos' : 'neg'), role: 'status' },
      h('b', { text: (pos ? '+' : '−') + brl(Math.abs(tot)) }),
      h('span', { text: ' em ' + plural(lista.length, 'venda', 'vendas') + (pos ? ' — o Mercado Livre pagou para nós' : ' — o Mercado Livre cobrou de nós') + ' (todos os meses da lista)' })
    );
  }

  if (!lista.some((r) => txt(r.id) === dv.sel)) dv.sel = lista.length ? txt(lista[0].id) : null;
  const escolhida = lista.find((r) => txt(r.id) === dv.sel) || null;

  const selecionar = (id) => {
    if (dv.sel === id) return;
    dv.sel = id;
    if (!(dv.msg && dv.msg.id === id)) dv.msg = null;
    redesenharTela(st);
    // o detalhe caiu para baixo da lista (tela mais estreita que lista + detalhe): rola até ele
    const det = st.raiz.querySelector('.detalhe');
    const tab = st.raiz.querySelector('.dev-tab');
    if (det && tab && (det.offsetTop > tab.offsetTop + 10 || det.getBoundingClientRect().top > window.innerHeight)) {
      det.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };

  const mostrar = lista.slice(0, dv.limite);
  const trs = mostrar.map((r) => {
    const id = txt(r.id);
    const ped = txt(r.pedido) || txt(r.venda) || '—';
    const pz = prazoInfo(r, hoje);
    const canc = ehCancelamento(r);
    const vid = temVideo(r) ? { t: 'gravado', c: '#4ade80' } : canc || finalizadaNaBase(r) ? { t: '—', c: '#93a1b0' } : { t: 'falta', c: '#f87171' };
    // situação = status na Base (sem "falta preencher")
    const fazPill = () => h('span', { class: 'pill ' + (finalizadaNaBase(r) ? 'ok' : 'neutro'), text: txt(r.status) || (canc ? 'cancelamento' : 'devolução') });
    const pill = fazPill();
    const tr = h(
      'tr',
      { class: [id === dv.sel ? 'sel' : '', dv.ed[id] ? 'alterada' : ''].join(' ').trim() || null, onclick: () => selecionar(id) },
      h(
        'td',
        {},
        h('button', { type: 'button', class: 'pedb', 'data-k': 'dev:' + id, 'aria-current': id === dv.sel ? 'true' : null, 'aria-label': 'Abrir devolução do pedido ' + ped }, ped),
        h('div', { class: 'peq', style: 'white-space:nowrap', text: txt(r.plat) }),
        r.data ? h('div', { class: 'peq', style: 'white-space:nowrap', text: ddmm(r.data) }) : null
      ),
      h(
        'td',
        {},
        h('div', { class: 'peca', text: txt(r.produto) || '—' }),
        h('div', { class: 'peq', text: ['SKU ' + (txt(r.sku) || '—'), txt(r.caixa)].filter(Boolean).join(' · ') }),
        // valor da peça + cliente
        h(
          'div',
          { class: 'linha-info' },
          num(r.valor) ? h('b', { text: brl(num(r.valor)) }) : null,
          txt(r.cliente).trim() ? h('span', { text: (num(r.valor) ? ' · ' : '') + txt(r.cliente).trim() }) : null
        ),
        // o que o ML diz agora (ex.: Devolução a caminho)
        txt(r.ml_situacao).trim() ? h('div', { class: 'ml-sit', title: txt(r.ml_situacao), text: 'ML: ' + txt(r.ml_situacao).trim() }) : null,
        // motivo da devolução / do cancelamento (o que o ML ou a equipe informou)
        txt(r.motivo).trim() ? h('div', { class: 'motivo-lin', title: txt(r.motivo).trim(), text: motivoCurto(r.motivo) }) : h('div', { class: 'motivo-lin vazio', text: 'sem motivo' }),
        // no celular as colunas Vídeo e Situação somem e o resumo vem aqui embaixo
        h(
          'div',
          { class: 'so-celular' },
          fazPill(),
          h('span', { class: 'peq', style: 'color:' + vid.c, text: 'vídeo: ' + vid.t }),
          dv.ed[id] ? h('span', { class: 'peq', style: 'color:#facc15', text: 'não salvo' }) : null
        )
      ),
      ehCanc ? h('td', { style: 'white-space:nowrap', text: ddmm(r.data) }) : h('td', { style: 'font-weight:700;white-space:nowrap;color:' + pz.c, text: pz.t }),
      ehCanc ? null : h('td', { class: 'so-largo', style: 'font-weight:600;white-space:nowrap;color:' + vid.c, text: vid.t }),
      celCustoMl(r),
      h(
        'td',
        { class: 'so-largo', style: 'white-space:nowrap' },
        pill,
        dv.ed[id] ? h('div', { class: 'peq', style: 'color:#facc15;margin-top:4px', text: 'não salvo' }) : null
      )
    );
    return tr;
  });

  const tab = h('div', { class: 'card dev-tab' });
  if (!lista.length) {
    const oQue = ehCanc ? 'Nenhum cancelamento' : 'Nenhuma devolução';
    tab.append(h('div', { class: 'vazio', text: q ? oQue + ' com "' + dv.busca.trim() + '".' : oQue + ' neste filtro.' }));
  } else {
    juntar(tab, [
      tabela(
        ehCanc
          ? [{ t: 'Pedido' }, { t: 'Peça' }, { t: 'Data' }, { t: 'Custo ML', cls: 'so-largo' }, { t: 'Situação', cls: 'so-largo' }]
          : [{ t: 'Pedido' }, { t: 'Peça' }, { t: 'Prazo ML' }, { t: 'Vídeo', cls: 'so-largo' }, { t: 'Custo ML', cls: 'so-largo' }, { t: 'Situação', cls: 'so-largo' }],
        trs,
        (ehCanc ? 'Cancelamentos' : 'Devoluções') + ', mais novos primeiro. Escolha um para ver os detalhes.'
      ),
      botaoMais(
        lista.length - mostrar.length,
        100,
        () => {
          dv.limite += 100;
          redesenharTela(st);
        },
        'mais-dev'
      )
    ]);
  }

  const busca = campoBusca(st, 'busca-dev', dv.busca, 'Pedido, venda, cliente ou peça', (v) => {
    dv.busca = v;
    dv.limite = 100;
  });

  // alteradas sem salvar em OUTRAS devoluções (o Salvar só grava a que está aberta)
  const pendentes = Object.keys(dv.ed);
  let avisoPend = null;
  if (pendentes.some((x) => x !== dv.sel) && dv.filtro !== 'Não salvas') {
    avisoPend = h(
      'div',
      { class: 'aviso-info', role: 'status', style: 'align-items:center' },
      icone('alerta', 20),
      h('span', { style: 'flex:1', text: 'Você tem ' + plural(pendentes.length, 'devolução alterada', 'devoluções alteradas') + ' sem salvar. Abra cada uma e clique em Salvar na planilha.' }),
      h(
        'button',
        {
          type: 'button',
          class: 'btn2 btn-p',
          'data-k': 'ver-nao-salvas',
          onclick: () => {
            dv.filtro = 'Não salvas';
            dv.busca = '';
            dv.limite = 100;
            redesenharTela(st);
          },
        },
        'Ver alteradas'
      )
    );
  }

  return [
    topo(
      'Devoluções',
      'Tudo de cada devolução num lugar só: Mercado Livre, Base e o vídeo do app LM. Você só preenche o que é seu.',
      h('div', { class: 'top-acoes' }, campoMesDev, busca, botaoAdicionar(st, 'dev', 'Adicionar devolução'))
    ),
    st.forms.dev ? formulario(st, 'dev') : null,
    partesEl,
    strip,
    avisoPend,
    chipsEl,
    somaMl,
    h('div', { class: 'dev-lin' }, tab, escolhida ? detalheDev(st, escolhida, obj(d.listas)) : h('aside', { class: 'card detalhe vazio', text: 'Escolha uma devolução na lista.' })),
  ];
}

function detalheDev(st, r, listas) {
  const dv = st.dev;
  const id = txt(r.id);
  const ed = dv.ed[id] || {};
  const val = (c) => (Object.prototype.hasOwnProperty.call(ed, c) ? ed[c] : txt(r[c]));
  const canc = ehCancelamento(r);
  const caixa = txt(r.caixa);
  const valor = num(r.valor) !== null ? brl2(r.valor) : '';
  const comVideo = temVideo(r);
  const fechada = finalizadaNaBase(r);
  const est = simNao(r.estoque);

  const cab = h(
    'div',
    {},
    h('div', { class: 'muted', style: 'font-size:13px', text: ['Pedido ' + (txt(r.pedido) || '—'), txt(r.plat), txt(r.cliente) ? 'cliente ' + txt(r.cliente) : ''].filter(Boolean).join(' · ') }),
    h('div', { class: 'titulo', text: txt(r.produto) || 'Peça sem nome' }),
    h('div', { class: 'muted', style: 'font-size:13px;margin-top:4px', text: [valor, 'SKU ' + (txt(r.sku) || '—'), caixa].filter(Boolean).join(' · ') })
  );

  const info = [];
  if (txt(r.venda)) info.push(h('span', {}, 'Venda ', h('b', { text: txt(r.venda) })));
  if (txt(r.nf)) info.push(h('span', {}, 'NF ', h('b', { text: txt(r.nf) })));
  if (txt(r.status)) info.push(h('span', {}, 'Base ', h('b', { text: txt(r.status) })));
  if (num(r.tarifa_envio) !== null) info.push(h('span', {}, 'Tarifa envio ', h('b', { text: brl2(r.tarifa_envio) })));
  if (num(r.tarifa_dev) !== null) info.push(h('span', {}, 'Tarifa devolução ', h('b', { text: brl2(r.tarifa_dev) })));
  if (num(r.prejuizo) !== null) info.push(h('span', {}, 'Prejuízo ', h('b', { text: brl2(r.prejuizo) })));
  const pz = prazoInfo(r, dia10(st.data.hoje) || iso(new Date()));
  if (pdata(r.prazo)) info.push(h('span', {}, 'Prazo ML ', h('b', { style: 'color:' + pz.c, text: ddmm(r.prazo) + ' (' + pz.t + ')' })));

  const passos = [
    { nome: 'Venda', info: [txt(r.venda) ? 'venda ' + txt(r.venda) : '', valor].filter(Boolean).join(' · ') || '—', feito: true },
    {
      nome: canc ? 'Cancelamento aberto' : 'Devolução aberta no ML',
      info: [ddmmaa(r.data), val('motivo') || txt(r.motivo_resumo) || 'sem motivo'].filter(Boolean).join(' · '),
      feito: true,
    },
    {
      nome: 'Peça chegou e vídeo gravado',
      info: comVideo
        ? [txt(r.gravado_em), txt(r.gravado_por) ? 'por ' + txt(r.gravado_por) : ''].filter(Boolean).join(' · ') || (videoNaBase(r) ? 'vídeo finalizado na Base' : 'vídeo gravado')
        : canc
          ? 'cancelamento: pode não ter peça para voltar'
          : fechada
            ? 'sem vídeo no app LM'
            : 'aguardando a peça chegar',
      feito: comVideo,
      atual: !comVideo && !fechada,
    },
    {
      nome: 'Finalizado na Base',
      info: r.finalizado ? 'pelo app LM' : fechada ? 'na Base (' + txt(r.status) + ')' : 'depois do vídeo',
      feito: fechada,
      atual: comVideo && !fechada,
    },
    {
      nome: 'Voltou para o estoque',
      info: est === 'sim' ? 'sim' + (caixa ? ' · ' + caixa : '') : est === 'nao' ? 'não voltou' : 'o app pergunta ao finalizar',
      feito: est === 'sim',
      atual: fechada && !est,
    },
  ];
  const linhaTempo = h(
    'ol',
    { class: 'passos', style: 'list-style:none;margin:0;padding:0', 'aria-label': 'Linha do tempo' },
    passos.map((p) =>
      h(
        'li',
        { class: 'passo' + (p.feito ? ' feito' : p.atual ? ' atual' : '') },
        h('div', { class: 'eixo', 'aria-hidden': 'true' }, h('span', { class: 'bola' }), h('span', { class: 'fio' })),
        h(
          'div',
          { class: 'txt' },
          h('b', {}, p.nome, h('span', { class: 'sr', text: p.feito ? ' (feito)' : p.atual ? ' (próximo passo)' : ' (ainda não)' })),
          h('span', { text: p.info })
        )
      )
    )
  );

  // vídeo + fotos
  const vidId = txt(r.video_id);
  const vidUrl = urlSegura(r.video_url);
  let vb;
  if (vidId) {
    vb = h('button', { type: 'button', class: 'vid-btn', 'data-k': 'dev-vid', onclick: () => st.trig('assistir', { id: vidId }) }, play(40, '#1e90ff'), 'Assistir vídeo');
  } else if (vidUrl) {
    vb = h('button', { type: 'button', class: 'vid-btn', 'data-k': 'dev-vid', onclick: () => abrirLink(vidUrl) }, play(40, '#1e90ff'), h('span', { style: 'display:inline-flex;align-items:center;gap:6px' }, 'Abrir vídeo', icone('externo', 14)), h('span', { class: 'sr', text: '(abre em nova aba)' }));
  } else {
    vb = h('button', { type: 'button', class: 'vid-btn', disabled: true }, play(40, '#2a3443'), comVideo ? 'Vídeo gravado, sem link' : 'Sem vídeo ainda');
  }
  const nFotos = parseInt((/\d+/.exec(txt(r.fotos)) || ['0'])[0], 10) || 0;
  const fotos = h(
    'div',
    { class: 'fotos', role: 'img', 'aria-label': nFotos ? nFotos + ' fotos para o ML' : 'Sem fotos para o ML' },
    [1, 2, 3].map((i) => h('div', { class: 'foto' + (i <= nFotos ? ' tem' : ''), 'aria-hidden': 'true', text: 'Foto ' + i }))
  );
  const legendaFotos = h('div', { class: 'muted', style: 'font-size:13px;margin-top:-8px', text: 'Fotos para o ML: ' + (txt(r.fotos) || 'ainda não montadas') + ' · o app LM monta a partir do vídeo' });

  // campos da equipe
  const campos = h(
    'div',
    { class: 'campos' },
    CAMPOS_DEV.map(([c, rot]) => {
      const orig = txt(r[c]);
      const ops = arr(listas[c]).map(txt).filter(Boolean);
      const sid = 'f-' + c;
      const sel = h(
        'select',
        { id: sid, class: 'in', 'data-k': sid, onchange: (e) => mudarCampo(st, id, c, e.target.value, orig) },
        h('option', { value: '', text: 'Preencher' }),
        ops.map((o) => h('option', { value: o, text: o })),
        orig && !ops.includes(orig) ? h('option', { value: orig, text: orig + ' (atual)' }) : null
      );
      sel.value = val(c);
      const mudou = Object.prototype.hasOwnProperty.call(ed, c);
      return h('div', { class: 'campo' + (mudou ? ' mudou' : '') }, h('label', { for: sid, text: rot + (mudou ? ' · alterado' : '') }), sel);
    })
  );

  const alterado = Object.keys(ed).length > 0;
  const salvando = dv.salvando === id;
  let msg = null;
  if (salvando) msg = h('span', { class: 'msg pend', role: 'status', text: dv.msg && dv.msg.id === id ? dv.msg.texto : 'Salvando na planilha…' });
  else if (dv.msg && dv.msg.id === id) msg = h('span', { class: 'msg ' + dv.msg.tipo, role: 'status', text: dv.msg.texto });
  else if (alterado) msg = h('span', { class: 'msg pend', role: 'status', text: 'alterado, falta salvar' });

  const salvar = h(
    'div',
    { class: 'salvar' },
    h('button', { type: 'button', class: 'btn', 'data-k': 'salvar', disabled: salvando, onclick: () => salvarDev(st, r) }, salvando ? 'Salvando…' : 'Salvar na planilha'),
    alterado && !salvando
      ? h(
          'button',
          {
            type: 'button',
            class: 'btn2',
            'data-k': 'desfazer',
            onclick: () => {
              delete dv.ed[id];
              dv.msg = null;
              redesenharTela(st);
            },
          },
          'Desfazer'
        )
      : null,
    msg
  );

  return h(
    'aside',
    { class: 'card detalhe', 'aria-label': 'Detalhes da devolução', 'data-id': id },
    cab,
    info.length ? h('div', { class: 'info-lin' }, info) : null,
    linhaTempo,
    h('div', { class: 'midia' }, vb, fotos),
    legendaFotos,
    campos,
    salvar
  );
}

function mudarCampo(st, id, campo, valor, orig) {
  const dv = st.dev;
  const e = Object.assign({}, dv.ed[id] || {});
  if (valor === orig) delete e[campo];
  else e[campo] = valor;
  if (Object.keys(e).length) dv.ed[id] = e;
  else delete dv.ed[id];
  dv.msg = null;
  redesenharTela(st);
}

function salvarDev(st, r) {
  const dv = st.dev;
  const id = txt(r.id);
  const campos = dv.ed[id];
  if (!campos || !Object.keys(campos).length) {
    dv.msg = { id, tipo: 'pend', texto: 'Nada alterado nesta devolução' };
    redesenharTela(st);
    return;
  }
  const enviar = Object.assign({}, campos);
  // o que a pessoa via: se alguém mudou na planilha enquanto ela editava, o Python não grava e avisa
  const antes = {};
  for (const c of Object.keys(enviar)) antes[c] = txt(r[c]);
  const conferir = { data: txt(r.data), cliente: txt(r.cliente), produto: txt(r.produto) };
  dv.salvando = id;
  dv.enviado = { id, campos: enviar };
  dv.msg = null;
  clearTimeout(dv.timerSalvar);
  // planilha lenta: avisa que ainda está esperando (sem liberar outro envio); só desiste bem depois
  dv.timerSalvar = setTimeout(() => {
    if (dv.salvando !== id) return;
    dv.msg = { id, tipo: 'pend', texto: 'Ainda esperando a planilha…' };
    redesenharTela(st);
    dv.timerSalvar = setTimeout(() => {
      if (dv.salvando !== id) return;
      dv.salvando = null;
      dv.msg = { id, tipo: 'erro', texto: 'A planilha não respondeu. Clique em Atualizar para conferir se salvou.' };
      redesenharTela(st);
    }, 60000);
  }, 20000);
  st.trig('salvar', { id, campos: enviar, antes, conferir });
  redesenharTela(st);
}

// ------------------------------------------------------------------ FORMULÁRIOS (meta, venda nova, devolução nova)
//
// Cada envio leva um código (token) criado quando o formulário abre: clique duplo ou envio repetido
// com o mesmo código não lança duas vezes (o Python guarda o resultado do código). O código só muda
// quando o formulário fecha depois de dar certo.

const FORM_VENDA = {
  titulo: 'Adicionar venda',
  botao: 'Lançar venda',
  gatilho: 'nova_venda',
  nota: 'Vai para a aba VENDAS da planilha como venda manual (sem pedido da Base). Líquido = valor bruto − custo. Fica anotado quem lançou.',
  campos: [
    { c: 'data', rot: 'Data', tipo: 'data', obrig: true },
    { c: 'plataforma', rot: 'Plataforma', tipo: 'lista', lista: 'plataforma', obrig: true },
    { c: 'produto', rot: 'Produto', tipo: 'texto', obrig: true, largo: true, max: 200 },
    { c: 'sku', rot: 'SKU', tipo: 'texto', max: 60, dica: 'opcional' },
    { c: 'qtd', rot: 'Quantidade', tipo: 'qtd' },
    { c: 'bruto', rot: 'Valor bruto (R$)', tipo: 'valor', obrig: true },
    { c: 'custo', rot: 'Custo (R$)', tipo: 'valor', dica: 'opcional' },
    { c: 'pagamento', rot: 'Forma de pagamento', tipo: 'lista', lista: 'pagamento' },
    { c: 'cliente', rot: 'Cliente', tipo: 'texto', max: 120 },
    { c: 'obs', rot: 'Observação', tipo: 'texto', max: 300, largo: true },
  ],
};
const FORM_DEV = {
  titulo: 'Adicionar devolução',
  botao: 'Lançar devolução',
  gatilho: 'nova_dev',
  nota: 'Vai para a aba DEVOLUÇÕES da planilha, sem nº do pedido da Base. Cancelamento vai com Status Base “Cancelado” (é assim que a planilha conta). Depois de lançada ela abre aqui e dá para completar como as outras.',
  campos: [
    { c: 'tipo', rot: 'Tipo', tipo: 'lista', opcoes: ['Devolução', 'Cancelamento'], obrig: true },
    { c: 'data', rot: 'Data', tipo: 'data', obrig: true },
    { c: 'plataforma', rot: 'Plataforma', tipo: 'lista', lista: 'plataforma', obrig: true },
    { c: 'cliente', rot: 'Cliente', tipo: 'texto', max: 120 },
    { c: 'venda', rot: 'Nº da venda', tipo: 'texto', max: 60 },
    { c: 'produto', rot: 'Produto', tipo: 'texto', obrig: true, largo: true, max: 200 },
    { c: 'sku', rot: 'SKU', tipo: 'texto', max: 60 },
    { c: 'qtd', rot: 'Quantidade', tipo: 'qtd' },
    { c: 'motivo', rot: 'Motivo', tipo: 'lista', lista: 'motivo' },
    { c: 'estado', rot: 'Estado da peça', tipo: 'lista', lista: 'estado' },
    { c: 'nf_cancelada', rot: 'NF cancelada', tipo: 'lista', lista: 'nf_cancelada' },
    { c: 'reanunciado', rot: 'Reanunciado', tipo: 'lista', lista: 'reanunciado' },
    { c: 'valor', rot: 'Valor da peça (R$)', tipo: 'valor' },
    { c: 'tarifa_envio', rot: 'Tarifa de envio (R$)', tipo: 'valor' },
    { c: 'tarifa_dev', rot: 'Tarifa de devolução (R$)', tipo: 'valor' },
  ],
};
const FORMS = { venda: FORM_VENDA, dev: FORM_DEV };

function novoToken() {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    const b = new Uint8Array(16);
    window.crypto.getRandomValues(b);
    return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  }
}

/** Número digitado em pt-BR ("1.234,56", "150", "R$ 99,90") ou null. Mesma regra do Python. */
function lerValor(x) {
  if (typeof x === 'number') return isFinite(x) ? x : null;
  let s = txt(x).replace(/\s|R\$/gi, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

function fecharFormularios(st) {
  for (const f of [st.meta, st.forms.venda, st.forms.dev]) if (f) clearTimeout(f.timer);
  st.meta = null;
  st.forms.venda = null;
  st.forms.dev = null;
}

/** Espera a resposta do Python (como o Salvar da devolução): avisa aos 20 s, desiste aos 80 s. */
function esperarResposta(st, f) {
  clearTimeout(f.timer);
  f.timer = setTimeout(() => {
    if (!f.enviando) return;
    f.msg = { tipo: 'pend', texto: 'Ainda esperando a planilha…' };
    redesenharTela(st);
    f.timer = setTimeout(() => {
      if (!f.enviando) return;
      f.enviando = false;
      f.msg = { tipo: 'erro', texto: 'A planilha não respondeu. Clique em Atualizar e confira antes de tentar de novo.' };
      redesenharTela(st);
    }, 60000);
  }, 20000);
}

/** Resposta do Python a um formulário (aviso com "acao"). */
function respostaFormulario(st, av, tipo, texto) {
  const novo = obj(av.novo);
  if (av.acao === 'meta') {
    const f = st.meta;
    if (!f) return;
    clearTimeout(f.timer);
    f.enviando = false;
    if (tipo === 'ok') st.meta = null;
    else f.msg = { tipo, texto };
    return;
  }
  const qual = av.acao === 'nova_venda' ? 'venda' : av.acao === 'nova_dev' ? 'dev' : null;
  if (!qual) return;
  const f = st.forms[qual];
  if (!f || (av.token && f.token !== txt(av.token))) return; // resposta de um formulário que já fechou
  clearTimeout(f.timer);
  f.enviando = false;
  if (tipo !== 'ok') {
    f.msg = { tipo, texto };
    return;
  }
  st.forms[qual] = null;
  if (qual === 'venda') {
    const c = f.enviado || f.campos;
    st.vendas.nova = { data: txt(c.data), produto: txt(c.produto).trim(), bruto: lerValor(c.bruto) };
    st.vendas.busca = '';
    st.vendas.plat = 'Todas';
    const m = txt(novo.mes);
    // venda de outro mês: mostra o mês dela
    if (/^\d{4}-\d{2}$/.test(m) && m !== txt(st.data.mes)) setTimeout(() => trocarMes(st, m), 0);
  } else {
    const dv = st.dev;
    dv.filtro = 'Todas';
    dv.busca = '';
    dv.limite = 100;
    const id = txt(novo.id);
    if (id) {
      dv.sel = id; // a devolução nova já abre, pronta para completar
      dv.msg = { id, tipo: 'ok', texto };
    }
  }
}

function abrirMeta(st, mes, atual) {
  const v = num(atual);
  st.meta = { mes, valor: v ? (Number.isInteger(v) ? String(v) : NF2.format(v)) : '', enviando: false, msg: null, timer: null };
  redesenharTela(st);
  const inp = st.raiz.querySelector('#meta-valor');
  if (inp) inp.focus();
}
function fecharMeta(st) {
  if (st.meta) clearTimeout(st.meta.timer);
  st.meta = null;
  redesenharTela(st);
}
function enviarMeta(st) {
  const f = st.meta;
  if (!f || f.enviando) return;
  const s = txt(f.valor).trim();
  if (s) {
    const v = valorCentavos(s); // arredonda antes de conferir: "0,001" vira 0 e não passa
    if (v === null || v <= 0) {
      f.msg = { tipo: 'erro', texto: v === null ? 'Escreva a meta em reais, só o número (ex.: 130000).' : 'A meta precisa ser maior que zero.' };
      redesenharTela(st);
      return;
    }
  } else if (!window.confirm('Apagar a meta de ' + nomeMes(f.mes) + '?')) return;
  f.enviando = true;
  f.msg = null;
  esperarResposta(st, f);
  st.trig('meta', { mes: f.mes, valor: s });
  redesenharTela(st);
}
function formMeta(st, f) {
  const inp = h('input', { id: 'meta-valor', class: 'in', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'ex.: 130000', 'data-k': 'meta-valor', disabled: f.enviando });
  inp.value = f.valor;
  inp.oninput = (e) => {
    f.valor = e.target.value;
  };
  inp.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      enviarMeta(st);
    } else if (e.key === 'Escape' && !f.enviando) fecharMeta(st);
  };
  return h(
    'div',
    { class: 'meta-form', role: 'group', 'aria-label': 'Mudar a meta do mês' },
    h('label', { for: 'meta-valor', text: 'Nova meta de ' + nomeMes(f.mes) + ' (R$)' }),
    h(
      'div',
      { class: 'meta-lin' },
      inp,
      h('button', { type: 'button', class: 'btn btn-p', 'data-k': 'meta-salvar', disabled: f.enviando, onclick: () => enviarMeta(st) }, f.enviando ? 'Salvando…' : 'Salvar'),
      h('button', { type: 'button', class: 'btn2 btn-p', 'data-k': 'meta-cancelar', disabled: f.enviando, onclick: () => fecharMeta(st) }, 'Cancelar')
    ),
    f.msg
      ? h('div', { class: 'msg ' + f.msg.tipo, role: 'status', text: f.msg.texto })
      : h('div', { class: 'peq', text: f.enviando ? 'Salvando na planilha…' : 'Grava só a meta deste mês, na aba CONFIG da planilha. Vazio apaga.' })
  );
}

/** Venda de balcão: abre a janela do site (cria o pedido na Base já Entregue e faz o recibo 10x15). */
function botaoBalcao(st) {
  if (!obj(st.data.pode).adicionar) return null;
  return h(
    'button',
    { type: 'button', class: 'btn btn-add', 'data-k': 'balcao', onclick: () => st.trig('balcao', { t: Date.now() }) },
    icone('mais', 18),
    'Balcão'
  );
}

function botaoAdicionar(st, qual, rot) {
  if (!obj(st.data.pode).adicionar) return null;
  const aberto = !!st.forms[qual];
  return h(
    'button',
    {
      type: 'button',
      class: aberto ? 'btn2 btn-add' : 'btn btn-add',
      'data-k': 'add-' + qual,
      'aria-expanded': aberto ? 'true' : 'false',
      onclick: () => (aberto ? fecharForm(st, qual) : abrirForm(st, qual)),
    },
    aberto ? icone('fechar', 18) : icone('mais', 18),
    aberto ? 'Fechar formulário' : rot
  );
}

function abrirForm(st, qual) {
  const d = st.data;
  const hoje = /^\d{4}-\d{2}-\d{2}/.test(txt(d.hoje)) ? dia10(d.hoje) : iso(new Date());
  const plats = arr(obj(d.listas).plataforma).map(txt);
  const padrao = qual === 'venda' ? 'Balcão' : 'Mercado Livre';
  const campos = { data: hoje, qtd: '1', plataforma: plats.includes(padrao) ? padrao : '' };
  if (qual === 'dev') campos.tipo = 'Devolução';
  st.forms[qual] = { token: novoToken(), campos, enviando: false, msg: null, timer: null, enviado: null };
  redesenharTela(st);
  const prim = st.raiz.querySelector('#n' + qual + '-produto');
  if (prim) prim.focus({ preventScroll: true });
}
function fecharForm(st, qual) {
  const f = st.forms[qual];
  if (f && f.enviando) return;
  if (f) clearTimeout(f.timer);
  st.forms[qual] = null;
  redesenharTela(st);
}

function erroForm(st, f, texto) {
  f.msg = { tipo: 'erro', texto };
  redesenharTela(st);
}

function enviarForm(st, qual) {
  const f = st.forms[qual];
  const def = FORMS[qual];
  if (!f || !def || f.enviando) return;
  const hoje = /^\d{4}-\d{2}-\d{2}/.test(txt(st.data.hoje)) ? dia10(st.data.hoje) : iso(new Date());
  const nome = (x) => x.rot.replace(/ \(R\$\)$/, '');
  // confere aqui para avisar logo (o Python confere tudo de novo antes de gravar)
  for (const x of def.campos) {
    const v = txt(f.campos[x.c]).trim();
    if (x.obrig && !v) return erroForm(st, f, 'Preencha ' + nome(x) + '.');
    if (x.tipo === 'valor' && v && lerValor(v) === null) return erroForm(st, f, nome(x) + ': escreva só o número (ex.: 150,00).');
    if (x.tipo === 'qtd' && v && !(/^\d+$/.test(v) && Number(v) >= 1)) return erroForm(st, f, 'Quantidade: escreva um número inteiro (1 ou mais).');
    if (x.tipo === 'data' && v && (!pdata(v) || v > hoje)) return erroForm(st, f, v > hoje ? 'A data não pode ser depois de hoje.' : 'Data inválida.');
  }
  if (qual === 'venda') {
    // arredonda aos centavos antes de conferir (como o Python): "0,004" vira 0 e não passa
    const b = valorCentavos(f.campos.bruto);
    const c = valorCentavos(f.campos.custo);
    if (!(b > 0)) return erroForm(st, f, 'O valor bruto precisa ser maior que zero.');
    if (c !== null && c > b) return erroForm(st, f, 'O custo não pode ser maior que o valor bruto.');
  }
  if (qual === 'dev') {
    // cancelamento: Motivo/Estado "Cancel..." só com Tipo Cancelamento (a planilha conta pelo Tipo)
    const deCanc = [f.campos.motivo, f.campos.estado].map(txt).find((v) => norm(v).trim().startsWith('cancel'));
    if (deCanc && !norm(f.campos.tipo).startsWith('cancel')) return erroForm(st, f, '“' + deCanc + '” é de cancelamento: escolha o Tipo “Cancelamento”.');
  }
  const campos = {};
  for (const x of def.campos) campos[x.c] = txt(f.campos[x.c]).trim();
  f.enviando = true;
  f.msg = null;
  f.enviado = campos;
  esperarResposta(st, f);
  st.trig(def.gatilho, { token: f.token, campos });
  redesenharTela(st);
}

function formulario(st, qual) {
  const f = st.forms[qual];
  const def = FORMS[qual];
  const listas = obj(st.data.listas);
  const hoje = /^\d{4}-\d{2}-\d{2}/.test(txt(st.data.hoje)) ? dia10(st.data.hoje) : iso(new Date());
  const campos = def.campos.map((x) => {
    const id = 'n' + qual + '-' + x.c;
    const v = txt(f.campos[x.c]);
    let el;
    if (x.tipo === 'lista') {
      const ops = arr(x.opcoes || listas[x.lista]).map(txt).filter(Boolean);
      el = h('select', { id, class: 'in', 'data-k': id, disabled: f.enviando }, h('option', { value: '', text: x.obrig ? 'Escolha' : '—' }), ops.map((o) => h('option', { value: o, text: o })));
      el.value = ops.includes(v) ? v : '';
      el.onchange = (e) => {
        f.campos[x.c] = e.target.value;
        // Motivo/Estado de cancelamento ("Cancelado antes do envio", "Cancelado"): o Tipo vira Cancelamento
        if (qual === 'dev' && (x.c === 'motivo' || x.c === 'estado') && norm(e.target.value).trim().startsWith('cancel')) {
          f.campos.tipo = 'Cancelamento';
          const sel = st.raiz && st.raiz.querySelector('#ndev-tipo');
          if (sel) sel.value = 'Cancelamento';
        }
      };
    } else {
      const props = { id, class: 'in', 'data-k': id, autocomplete: 'off', disabled: f.enviando };
      if (x.tipo === 'data') Object.assign(props, { type: 'date', max: hoje });
      else if (x.tipo === 'qtd') Object.assign(props, { type: 'number', min: '1', step: '1', inputmode: 'numeric' });
      else if (x.tipo === 'valor') Object.assign(props, { type: 'text', inputmode: 'decimal', placeholder: x.dica ? '0,00 (' + x.dica + ')' : '0,00' });
      else Object.assign(props, { type: 'text', maxlength: String(x.max || 200), spellcheck: 'false', placeholder: x.dica || null });
      el = h('input', props);
      el.value = v;
      el.oninput = (e) => {
        f.campos[x.c] = e.target.value;
      };
      el.onkeydown = (e) => {
        if (e.key === 'Enter' && x.tipo !== 'data') {
          e.preventDefault();
          enviarForm(st, qual);
        }
      };
    }
    if (x.obrig) el.setAttribute('aria-required', 'true');
    return h('div', { class: 'campo' + (x.largo ? ' largo' : '') }, h('label', { for: id, text: x.rot + (x.obrig ? ' *' : '') }), el);
  });
  let msg = null;
  if (f.msg) msg = h('span', { class: 'msg ' + f.msg.tipo, role: f.msg.tipo === 'erro' ? 'alert' : 'status', text: f.msg.texto });
  else if (f.enviando) msg = h('span', { class: 'msg pend', role: 'status', text: 'Lançando na planilha…' });
  return h(
    'section',
    { class: 'card form-novo f-' + qual, 'aria-label': def.titulo },
    h('div', { class: 'cab' }, h('h2', { class: 'h2', text: def.titulo }), h('span', { class: 'peq', text: '* obrigatório' })),
    h('p', { class: 'peq', style: 'margin:-6px 0 0', text: def.nota }),
    h('div', { class: 'form-grade' }, campos),
    h(
      'div',
      { class: 'salvar' },
      h('button', { type: 'button', class: 'btn', 'data-k': 'enviar-' + qual, disabled: f.enviando, onclick: () => enviarForm(st, qual) }, f.enviando ? 'Lançando…' : def.botao),
      h('button', { type: 'button', class: 'btn2', 'data-k': 'cancelar-' + qual, disabled: f.enviando, onclick: () => fecharForm(st, qual) }, 'Cancelar'),
      msg
    )
  );
}

// ------------------------------------------------------------------ VÍDEOS

function telaVideos(st) {
  const d = st.data;
  const vs = st.videos;
  const telas = arr(d.telas);
  const hoje = /^\d{4}-\d{2}-\d{2}/.test(txt(d.hoje)) ? dia10(d.hoje) : iso(new Date());
  const todos = arr(d.videos).filter((v) => v && v.id !== undefined && v.id !== null);
  const ehEnv = (v) => txt(v.tipo) === 'env';

  const deHoje = todos.filter((v) => dia10(v.data) === hoje);
  const envHoje = deHoje.filter(ehEnv);
  const devHoje = deHoje.filter((v) => !ehEnv(v));
  const porPc = (lista) =>
    contar(lista, (v) => txt(v.pc) || 'sem PC')
      .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR', { numeric: true }))
      .map(([pc, n]) => pc + ': ' + inteiro(n))
      .join(' · ');
  const doMes = todos.filter((v) => mesDe(v.data) === mesDe(hoje));
  const envMes = doMes.filter(ehEnv).length;
  const quem = contar(deHoje, (v) => txt(v.usuario) || 'sem nome')[0] || null;

  const strip = h(
    'div',
    { class: 'strip' },
    stat('Envios hoje', inteiro(envHoje.length), envHoje.length ? porPc(envHoje) : 'nenhum ainda', '#4ade80'),
    stat('Devoluções hoje', inteiro(devHoje.length), devHoje.length ? porPc(devHoje) : 'nenhuma ainda', '#facc15'),
    stat('No mês', inteiro(doMes.length), plural(envMes, 'envio', 'envios') + ' · ' + plural(doMes.length - envMes, 'devolução', 'devoluções')),
    stat('Quem mais gravou hoje', quem ? quem[0] : '—', quem ? plural(quem[1], 'vídeo', 'vídeos') : 'ninguém gravou hoje ainda')
  );

  const REGRAS = { Todos: () => true, Envios: ehEnv, Devoluções: (v) => !ehEnv(v) };
  if (!REGRAS[vs.filtro]) vs.filtro = 'Todos';
  const chipsEl = chips(
    FILTROS_VID.map((nome) => ({ nome, n: todos.filter(REGRAS[nome]).length })),
    vs.filtro,
    (f) => {
      vs.filtro = f;
      vs.limite = 48;
      redesenharTela(st);
    },
    'vfil:',
    'Tipo de vídeo'
  );

  const q = norm(vs.busca).trim();
  const lista = todos.filter(REGRAS[vs.filtro]).filter((v) => !q || norm([v.pedido, v.codigo, v.titulo, v.cliente, v.usuario].map(txt).join(' ')).includes(q));
  const mostrar = lista.slice(0, vs.limite);

  const partes = [
    topo(
      'Vídeos',
      'Todo vídeo gravado no app LM, dos dois PCs, chega aqui sozinho.',
      campoBusca(st, 'busca-videos', vs.busca, 'Pedido, venda do ML, cliente ou peça', (v) => {
        vs.busca = v;
        vs.limite = 48;
      })
    ),
  ];
  if (d.videos_aviso) partes.push(h('div', { class: 'aviso-info', role: 'status' }, icone('alerta', 20), h('span', { text: txt(d.videos_aviso) })));
  partes.push(strip, chipsEl);

  if (!lista.length) {
    partes.push(h('div', { class: 'card vazio', text: q ? 'Nenhum vídeo com "' + vs.busca.trim() + '".' : todos.length ? 'Nenhum vídeo neste filtro.' : 'Nenhum vídeo nos últimos 60 dias.' }));
  } else {
    partes.push(
      h('div', { class: 'grade', role: 'list' }, mostrar.map((v) => cartaoVideo(st, v, telas))),
      botaoMais(
        lista.length - mostrar.length,
        48,
        () => {
          vs.limite += 48;
          redesenharTela(st);
        },
        'mais-videos'
      )
    );
  }
  return partes;
}

function cartaoVideo(st, v, telas) {
  const env = txt(v.tipo) === 'env';
  const id = txt(v.id);
  const link = urlSegura(v.link);
  const fotos = !v.tocavel && !!v.fotos; // vídeo grande demais: o app LM mandou fotos das partes
  const toca = !!v.tocavel || fotos;
  const acao = toca ? () => st.trig('assistir', { id }) : link ? () => abrirLink(link) : null;
  const ped = txt(v.pedido) || txt(v.codigo) || 'sem pedido';
  const rotAcao = fotos ? 'Ver as fotos do vídeo do pedido ' : toca ? 'Assistir o vídeo do pedido ' : link ? 'Abrir no Telegram o vídeo do pedido ' : 'Vídeo indisponível do pedido ';

  const capa = h(
    'button',
    { type: 'button', class: 'capa ' + (env ? 'env' : 'dev'), disabled: !acao, 'aria-label': rotAcao + ped, onclick: acao },
    play(48, 'rgba(0,0,0,.55)'),
    h('span', { class: 'pill ' + (env ? 'env' : 'dev'), text: env ? 'Envio' : 'Devolução' }),
    txt(v.dur) ? h('span', { class: 'dur', text: txt(v.dur) }) : null,
    num(v.mb) !== null ? h('span', { class: 'tam', text: NF1x.format(num(v.mb)) + ' MB' }) : null
  );

  const acoes = [];
  if (toca) acoes.push(h('button', { type: 'button', class: 'btn', 'data-k': 'va:' + id, onclick: acao }, fotos ? 'Ver fotos' : 'Assistir'));
  else if (link) acoes.push(h('button', { type: 'button', class: 'btn', 'data-k': 'va:' + id, onclick: acao }, 'Abrir no Telegram', icone('externo', 16)));
  else acoes.push(h('button', { type: 'button', class: 'btn', disabled: true, title: 'Este vídeo ainda não tem cópia no Telegram' }, 'Sem vídeo'));
  if (!env && telas.includes('devolucoes') && (txt(v.pedido) || txt(v.codigo))) {
    acoes.push(
      h(
        'button',
        {
          type: 'button',
          class: 'btn2',
          'data-k': 'vd:' + id,
          onclick: () => {
            st.dev.busca = txt(v.pedido) || txt(v.codigo);
            st.dev.filtro = 'Todas';
            st.dev.sel = null;
            irPara(st, 'devolucoes');
          },
        },
        'Ver devolução'
      )
    );
  } else if (toca && link) {
    acoes.push(h('button', { type: 'button', class: 'btn2', 'data-k': 'vt:' + id, onclick: () => abrirLink(link) }, 'Telegram', h('span', { class: 'sr', text: '(abre em nova aba)' })));
  }

  const quando = [ddmm(v.data) + (txt(v.hora) ? ' ' + txt(v.hora) : ''), txt(v.usuario), txt(v.pc)].filter(Boolean).join(' · ');
  const extra = [txt(v.cliente) ? 'Cliente ' + txt(v.cliente) : '', txt(v.codigo) && txt(v.pedido) ? 'Código ' + txt(v.codigo) : ''].filter(Boolean).join(' · ');

  return h(
    'article',
    { class: 'card vcard', role: 'listitem' },
    capa,
    h(
      'div',
      { class: 'vcorpo' },
      h('div', { class: 'num', text: txt(v.pedido) ? 'Pedido ' + txt(v.pedido) : txt(v.codigo) || 'Sem pedido' }),
      h('div', { class: 'tit', title: txt(v.titulo), text: txt(v.titulo) || 'Sem título' }),
      h('div', { class: 'muted', style: 'font-size:13px', text: quando }),
      extra ? h('div', { class: env ? 'extra-env' : 'extra-dev', title: extra, text: extra }) : null,
      h('div', { class: 'acoes' }, acoes)
    )
  );
}

// ------------------------------------------------------------------ ENTRAR / SEM ACESSO

function telaEntrada(st, tela) {
  const d = st.data;
  const logos = obj(d.logos);
  const login = obj(d.login);
  const nava = imgSegura(logos.nava);
  const lm = imgSegura(logos.lm);
  const caixa = h('div', { class: 'entrar-caixa' });

  if (tela === 'sem_acesso') {
    const email = txt(obj(d.usuario).email);
    caixa.append(
      h('div', {}, h('h1', { text: 'Sem acesso' }), h('p', { text: 'Seu e-mail' + (email ? ' (' + email + ')' : '') + ' não está liberado. Peça ao responsável.' })),
      h('button', { type: 'button', class: 'g sair', 'data-k': 'sair', onclick: () => sair(st) }, icone('sair', 20), 'Sair'),
      h('div', { class: 'nota', text: 'Depois de liberado, entre de novo com o mesmo e-mail.' })
    );
  } else {
    const modo = ['google', 'local', 'desligado'].includes(login.modo) ? login.modo : 'desligado';
    caixa.append(
      h(
        'div',
        {},
        h('h1', { text: 'Entrar' }),
        h('p', { text: modo === 'local' ? 'Este computador pode entrar sem conta Google.' : 'Use a conta Google que foi liberada para você.' })
      )
    );
    if (login.erro) caixa.append(h('div', { class: 'erro-login', role: 'alert', text: txt(login.erro) }));
    if (modo === 'google') {
      caixa.append(h('button', { type: 'button', class: 'g', 'data-k': 'entrar', disabled: st.entrando, onclick: () => entrar(st) }, googleG(), st.entrando ? 'Abrindo o Google…' : 'Entrar com Google'));
    } else if (modo === 'local') {
      caixa.append(h('button', { type: 'button', class: 'g local', 'data-k': 'entrar', disabled: st.entrando, onclick: () => entrar(st) }, icone('entrar', 20), st.entrando ? 'Entrando…' : 'Entrar neste PC (modo local)'));
    } else {
      caixa.append(
        h('div', { class: 'desligado', role: 'status' }, h('b', { text: 'Login com Google ainda não configurado' }), h('span', { text: 'Peça ao responsável para terminar a configuração do site.' }))
      );
    }
    const ok = (t) => {
      const s = icone('check', 18);
      s.setAttribute('stroke', '#39ff9e');
      s.setAttribute('stroke-width', '2.2');
      return h('div', {}, s, h('span', { text: t }));
    };
    caixa.append(
      h('div', { class: 'checks' }, ok('Só entra quem está na lista de e-mails liberados.'), ok('Cada mudança fica salva com o nome de quem fez.')),
      h('div', { class: 'nota', text: 'Sem acesso? Peça ao responsável para liberar o seu e-mail.' })
    );
  }

  const assinatura = h(
    'div',
    { class: 'assinatura' },
    h('small', { text: 'from' }),
    h('div', {}, lm ? h('img', { src: lm, alt: '', width: 30, height: 30 }) : null, h('b', { text: 'LM Devolution' }))
  );

  const curvas = document.createElementNS(SVGNS, 'svg');
  curvas.setAttribute('viewBox', '0 0 800 600');
  curvas.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  curvas.setAttribute('aria-hidden', 'true');
  curvas.innerHTML = CURVAS; // constante

  const marca = h(
    'div',
    { class: 'marca' },
    nava ? h('img', { src: nava, alt: 'Nava Auto Peças', width: 478, height: 258 }) : h('div', { class: 'h1', style: 'font-size:64px', text: 'Nava Auto Peças' }),
    h('div', { class: 'risco', 'aria-hidden': 'true' }),
    h('p', { text: 'Vendas, devoluções e vídeos da loja em um lugar só.' })
  );

  return h(
    'div',
    { class: 'entrar' },
    h('main', { class: 'entrar-esq' }, caixa, assinatura),
    h('section', { class: 'entrar-dir', 'aria-label': 'Nava Auto Peças' }, curvas, marca)
  );
}
