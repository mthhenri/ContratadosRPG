// Base da cópia: estado, navegação, avisos, rolagem e as peças que se repetem nas telas.
import { reticula } from './reticula.js';
import { html, render, useEffect, useRef } from './lib/preact.js';
import { ICONES } from './icones.js';
import { S } from './estado.js';
import { D, soma, dados, at, comSinal, textoDados, TIPOS, tipoHab } from './motor.js';
export { html, useEffect, useRef, S };

// ---------- redesenhar
let desenha = () => {};
export const ligar = (raiz, App) => { desenha = () => render(html`<${App} />`, raiz); desenha(); };
export const up = m => { if (m) Object.assign(S, m); desenha(); };
export const feito = f => () => { f(); up(); };

// ---------- navegação pelo endereço (#tela-parte)
export const rota = () => (location.hash.slice(1) || 'entrar').split('-');
export function ir(id) { S.menu = ''; S.jan = null; S.mais = false; if (location.hash.slice(1) === id) up(); else location.hash = id; }
export const vai = id => e => { e?.preventDefault?.(); ir(id); };
export const Elo = ({ a, children, ...p }) => html`<a href=${'#' + a} onClick=${vai(a)} ...${p}>${children}</a>`;

// ---------- aviso curto e janela
let relogio;
export function aviso(t, desfaz) { S.aviso = { t, desfaz }; clearTimeout(relogio); relogio = setTimeout(() => up({ aviso: null }), desfaz ? 7000 : 3600); up(); }
export const abre = (tipo, p = {}) => up({ jan: { ...p, tipo }, menu: '', mais: false });
export const fecha = () => up({ jan: null });
export const confirma = (t, texto, botao, f) => abre('confirma', { t, texto, botao, f });
export const naCopia = o => () => aviso(o + ': aqui na cópia o botão só avisa. No site ele faz de verdade.');

// ---------- busca: ignora acento e maiúscula, e aceita as palavras em qualquer ordem
const liso = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const bate = (texto, busca) => { const b = liso(busca).trim(); if (!b) return true; const t = liso(texto); return b.split(/\s+/).every(p => t.includes(p)); };

// ---------- rolagem
let visor;
export const juntar = l => (l.length < 2 ? String(l[0] ?? '') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
// p: quem, foto, n (o que), nd (D20) ou livres [[q, faces]], b (soma), crit, oculta. Dano é outra rolagem: efeito, base, fixo, tipo, critico
export function rolar(p) {
  const r = { quem: p.quem, foto: p.foto, n: p.n, oculta: p.oculta ?? S.oculta, camp: p.camp, de: p.de, hora: 'agora', tipo: p.tipo, b: p.b || 0 };
  if (p.efeito) {
    r.dados = (p.base || []).flatMap(([q, f]) => (p.critico ? Array(q).fill(f) : D(q, f))); r.t = r.dano = soma(r.dados) + (p.fixo || 0); r.critico = !!p.critico; r.ef = true;
    r.formula = [...(p.base || []).map(([q, f]) => `${q}D${f}`), ...(p.fixo ? [p.fixo] : [])].join(' + ');
  } else if (p.livres) {
    r.dados = p.livres.flatMap(([q, f]) => D(q, f)); r.t = soma(r.dados) + r.b; r.formula = p.formula;
  } else if (p.iniciativa) {
    r.dados = D(p.iniciativa, 6); r.t = soma(r.dados); r.formula = p.iniciativa + 'D6';
  } else {
    const n = p.nd >= 1 ? p.nd : 2 - p.nd; r.dados = D(n, 20);
    const m = p.nd >= 1 ? Math.max(...r.dados) : Math.min(...r.dados);
    r.fica = r.dados.indexOf(m); r.t = m + r.b; r.formula = textoDados(p.nd) + comSinal(r.b); r.critico = !!p.crit && m >= p.crit;
  }
  S.feed.unshift(r); if (S.feed.length > 40) S.feed.pop();
  S.visor = { ...r, depois: p.depois }; clearTimeout(visor); visor = setTimeout(() => up({ visor: null }), p.depois ? 40000 : 9000);
  up(); return r;
}
export const testar = (a, k, nome) => rolar({ quem: a.nome, foto: a.foto, de: a.id, camp: a.camp, n: nome, nd: dados(at(a, k)), b: a.nv });
// "2D6 + 3" ou "4D20": 4D20 fica com o maior
export function formula(txt) {
  const l = txt.toUpperCase().replace(/\s|−/g, m => (m === '−' ? '-' : '')).match(/[+-]?[^+-]+/g) || [], livres = []; let b = 0;
  for (const p of l) { const d = p.match(/^\+?(\d*)D(\d+)$/); if (d) livres.push([Math.min(30, +(d[1] || 1)), Math.min(100, +d[2] || 1)]); else if (/^[+-]?\d+$/.test(p)) b += +p; else return null; }
  if (!livres.length && !b) return null;
  if (livres.length === 1 && livres[0][1] === 20) return { nd: livres[0][0], b };
  return { livres, b, formula: txt };
}

// ---------- cor: branca ou preta por cima, e mais clara ou escura para aparecer no fundo do tema
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const luz = c => { const [r, g, b] = rgb(c).map(x => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function tons(cor) {
  const claro = S.tema === 'claro', fundo = claro ? '#ffffff' : '#171b21', alvo = claro ? 0 : 255;
  let c = cor; for (let p = 0; p <= 20 && contraste(c, fundo) < 3; p++) c = '#' + rgb(cor).map(x => Math.round(x + ((alvo - x) * p) / 20).toString(16).padStart(2, '0')).join('');
  return `--cs: ${c}; --cst: ${contraste(c, '#ffffff') >= 3.6 || contraste(c, '#ffffff') >= contraste(c, '#000000') ? '#fff' : '#101317'}`;
}
export const CORES = ['#d53030', '#4c8dd0', '#4a9d6b', '#d9a441', '#9a6dd7', '#d95a9d', '#c9a227', '#3bb9b3', '#8b929b', '#ffffff', '#000000'];

// ---------- peças
// roda depois que a peça já está na tela (a medida antes disso dá zero)
export const naTela = f => x => { const el = x?.base || x; if (el) queueMicrotask(() => el.isConnected && f(el)); };
export const Ico = ({ n, s = 20, cheio, cor, cls = '' }) => html`<svg class=${'ico ' + cls} aria-hidden="true" width=${s} height=${s} viewBox="0 0 24 24" fill=${cheio ? 'currentColor' : 'none'} stroke="currentColor" stroke-width=${cheio ? 1.5 : 1.7} stroke-linecap="round" stroke-linejoin="round" style=${cor ? { color: cor } : null} dangerouslySetInnerHTML=${{ __html: ICONES[n] || '' }}></svg>`;
export const iniciais = n => n.split(' ').filter(p => p.length > 2 || /^[A-Z]/.test(p)).map(p => p[0]).slice(0, 2).join('').toUpperCase() || n;
const proprio = k => /^(data|blob):/.test(k), daCasa = (n, k) => `url("${new URL(`img/${n}-${k}.webp`, document.baseURI).href}")`;
// a foto em pontos: as do exemplo já vêm prontas, a que a pessoa escolhe é feita na hora
export const pontosDe = k => (proprio(k) ? reticula(k, () => up()) : { ret: daCasa('ret', k), fx: daCasa('fx', k) });
export const Foto = ({ k, nome = '', w, h, r = 10, cls = '' }) => {
  const st = { width: w ? w + 'px' : null, height: h ? h + 'px' : null, borderRadius: r + 'px' }, alta = h && w && h / w >= 1.15;
  if (S.pontos && k) { const m = pontosDe(k); if (m.ret) return html`<span class=${`foto ret ${cls}`} role="img" aria-label=${nome} style=${{ ...st, '--ret': m.ret }}><img class=${alta ? 'alta' : 'baixa'} src=${proprio(k) ? k : `img/${k}.jpg`} alt="" /></span>`; }
  return k ? html`<img class=${`foto ${k} ${alta ? 'alta' : 'baixa'} ${cls}`} src=${k.startsWith('data:') || k.startsWith('blob:') ? k : `img/${k}.jpg`} alt=${nome} style=${st} />`
    : html`<span class=${'foto letras ' + cls} role="img" aria-label=${nome + ', sem foto'} style=${{ ...st, fontSize: Math.max(15, Math.round((w || 100) * 0.3)) + 'px' }}>${iniciais(nome)}</span>`;
};
export const Ponto = () => html`<span class="ponto" aria-hidden="true"></span>`;
export const Bt = ({ cls = '', i, rot, children, ...p }) => html`<button type="button" class=${'bt ' + cls} aria-label=${rot} title=${rot} ...${p}>${i && html`<${Ico} n=${i} s=${18} />`}${children}</button>`;
export const Lk = ({ cls = '', children, ...p }) => html`<button type="button" class=${'lk ' + cls} ...${p}>${children}</button>`;
export const Trilho = ({ v, m, cor, alt = 5 }) => html`<div class="trilho" style=${{ height: alt + 'px' }}><div style=${{ width: Math.max(0, Math.min(100, (v / m) * 100)) + '%', background: cor }}></div></div>`;
export const Rec = ({ l, v, m, s = 20, curto }) => {
  const vida = l === 'Vida';
  return html`<div class="rec"><div class="rl"><span class="m"><${Ico} n=${vida ? 'vida' : 'energia'} s=${15} cheio cor=${vida ? 'var(--vida)' : 'var(--ener)'} />${!curto && l}</span><span class="m"><b style=${{ fontSize: s + 'px' }}>${v}</b> de ${m}</span></div><${Trilho} v=${v} m=${m} cor=${vida ? 'var(--vida)' : 'var(--ener)'} /></div>`;
};
export const Qd = ({ t, r, cls = '', pad, children, ...p }) => html`<section class=${'qd ' + cls} ...${p}>${t && html`<header><h2>${t}</h2><span class="r">${r}</span></header>`}<div class="dentro" style=${pad ? { padding: pad } : null}>${children}</div></section>`;
export const Seg = ({ rot, ops, v, muda, cls = '' }) => html`<div class=${'seg ' + cls} role="group" aria-label=${rot}>${ops.map(o => { const [id, t] = Array.isArray(o) ? o : [o, o]; return html`<button type="button" aria-pressed=${v === id} onClick=${() => muda(id)}>${t}</button>`; })}</div>`;
export const Campo = ({ rot, muda, area, visivel, cls = '', ...p }) => {
  const c = html`<${area ? 'textarea' : 'input'} class=${'campo ' + cls} aria-label=${visivel ? null : rot} onInput=${e => muda?.(e.target.value)} autocomplete="off" ...${p} />`;
  return visivel ? html`<label class="rotulado"><span>${rot}</span>${c}</label>` : c;
};
export const Lista = ({ rot, v, ops, muda, visivel, cls = '', ...p }) => {
  const c = html`<select class=${'campo ' + cls} aria-label=${visivel ? null : rot} onChange=${e => muda(e.target.value)} ...${p}>${ops.map(o => { const [id, t] = Array.isArray(o) ? o : [o, o]; return html`<option value=${id} selected=${String(id) === String(v)}>${t}</option>`; })}</select>`;
  return visivel ? html`<label class="rotulado"><span>${rot}</span>${c}</label>` : c;
};
export const Marca = ({ on, muda, children, cls = '' }) => html`<button type="button" class=${'marca ' + cls} role="checkbox" aria-checked=${!!on} onClick=${muda}><span class="cx">${on && html`<${Ico} n="certo" s=${17} />`}</span>${children}</button>`;
export const Menu = ({ id, rot, its, cls = '', children }) => {
  const on = S.menu === id;
  const cabe = naTela(el => { el.classList.remove('cima', 'esq'); const r = el.getBoundingClientRect(); if (r.bottom > innerHeight - 70 && r.top > r.height + 60) el.classList.add('cima'); if (r.left < 8) el.classList.add('esq'); });
  return html`<span class=${'pm ' + cls} data-menu>${html`<button type="button" class=${children ? 'bt n' : 'bt n i'} aria-label=${rot} title=${children ? null : rot} aria-expanded=${on} onClick=${() => up({ menu: on ? '' : id })}>${children || html`<${Ico} n="menu-acoes" s=${18} />`}</button>`}${on && html`<div class="menu" role="menu" ref=${cabe}>${its.filter(Boolean).map(([t, f, tipo]) => html`<button type="button" role="menuitem" class=${tipo || ''} onClick=${() => { S.menu = ''; f(); up(); }}>${t}</button>`)}</div>`}</span>`;
};
// custo de Energia: o quadradinho azul com o raio
export const Custo = ({ c, cls = '' }) => (c ? html`<span class=${'custo ' + cls} title=${`Gasta ${c} de Energia`} aria-label=${`gasta ${c} de Energia`}><b>${c}</b><${Ico} n="energia" s=${13} cheio /></span>` : null);
// quando a habilidade se usa; o toque explica
export const TipoHab = ({ h, a, t = tipoHab(h) }) => html`<button type="button" class="tipoh" title=${'O que é ' + t} onClick=${() => abre('tipohab', { t, a })}>${t}</button>`;
// a barra com menos e mais nas pontas: um toque anda 1, segurar vai andando
let segura, andou = false;
const solta = () => clearTimeout(segura);
const PM = ({ rot, i, off, f }) => html`<button type="button" class="pmm" aria-label=${rot} title=${rot + '. Segure para ir mais rápido.'} disabled=${off} onContextMenu=${e => e.preventDefault()}
  onPointerDown=${e => { const b = e.currentTarget, vai = () => { andou = true; b.click(); segura = setTimeout(vai, 90); }; andou = false; solta(); segura = setTimeout(vai, 420); }} onPointerUp=${solta} onPointerLeave=${solta} onPointerCancel=${solta}
  onClick=${e => { if (e.isTrusted && andou && e.detail) { andou = false; return; } f(); }}><${Ico} n=${i} s=${15} /></button>`;
export const BarraMM = ({ v, m, vida, muda, ro, min = 0, alt = 8 }) => { const r = vida ? 'Vida' : 'Energia'; return html`<div class="bmm">${!ro && html`<${PM} rot=${'Menos 1 de ' + r} i="menos" off=${v <= min} f=${() => muda(v - 1)} />`}<${Trilho} v=${v} m=${m} cor=${vida ? 'var(--vida)' : 'var(--ener)'} alt=${alt} />${!ro && html`<${PM} rot=${'Mais 1 de ' + r} i="mais" off=${v >= m} f=${() => muda(v + 1)} />`}</div>`; };
// um ataque são duas rolagens. A da vez fica na cor; depois do teste, é o dano
export const Golpe = ({ e, n, teste, dano, ct, cd, testa, dana, ro }) => {
  const g = e.golpe?.n === n ? e.golpe : null;
  return html`<div class="golpe"><button type="button" class=${'rt ' + (g ? '' : 'vez')} disabled=${ro} onClick=${testa} aria-label=${`Rolar o teste de ${n}, ${teste}`}><small>${g ? html`Teste, deu <strong>${g.t}</strong>` : 'Teste'}</small><b>${teste}</b><${Custo} c=${ct} /></button><button type="button" class=${'rt ' + (g ? 'vez' : '')} disabled=${ro} onClick=${dana} aria-label=${`Rolar o dano de ${n}, ${dano}`}><small>${g?.critico ? 'Dano, foi crítico' : 'Dano'}</small><b>${dano}</b><${Custo} c=${cd} /></button></div>`;
};
export const Par = ({ a, b, perigo }) => html`<div class="par"><b>${a}</b><span class=${perigo ? 'vit' : ''}>${b}</span></div>`;
export const Tipo = ({ t }) => (TIPOS[t] ? html`<span class="tipo"><${Ico} n=${TIPOS[t][0]} s=${14} cor=${TIPOS[t][1]} />${t}</span>` : t);
export const Vazio = ({ t, children }) => html`<div class="vazio"><p>${t}</p>${children}</div>`;
export const Resistencias = ({ r }) => html`<div class="resis-c"><div class="resis">${Object.entries(TIPOS).map(([t, [i, c]]) => html`<div title=${t === 'Dano' ? 'Resistência a dano: vale contra tudo, menos Mental' : 'Resistência a ' + t}><span><${Ico} n=${i} s=${16} /><b>${r[t] ?? 0}</b></span><small>${t}</small><i style=${{ background: c }}></i></div>`)}</div></div>`;
export const Defesas = ({ l }) => html`<div class="defs">${l.map(([n, v, i, f]) => html`<button type="button" onClick=${f} disabled=${!f}><span><${Ico} n=${i} s=${17} /><b>${v}</b></span><small>${n}</small></button>`)}</div>`;
export const Rolo = ({ r, k, grande }) => html`<div class=${'linha rolo ' + (grande ? 'gr' : '')}><b class="tot">${r.t}</b><div class="par" style="flex: 1"><b><span>${r.quem.split(' ')[0] === 'O' ? r.quem : r.quem.split(' ')[0]}</span> <em>${r.n}</em></b><span>${r.ef ? html`<strong>${r.critico ? 'dano crítico' : 'dano'}</strong> ${r.tipo && html`<${Tipo} t=${r.tipo} />`}, ` : ''}nos dados ${juntar(r.dados)}${!r.ef && r.critico ? html`, <strong>crítico</strong>` : ''}</span></div>${r.oculta && html`<span title="Só o Mestre viu"><${Ico} n="olho-fechado" s=${17} cls="m" /></span>`}</div>`;
