// O livro em peças: o texto dos capítulos mais as habilidades, itens, condições e tabelas, cada um no seu capítulo.
import { html, S, up, bate, Ico, Bt, Campo, Lista, Custo, TipoHab } from '../base.js';
import { SISTEMA, GUIA } from '../dados/livro.js';
import { HABS, ITENS, CONDICOES, PATENTES, MAESTRIAS } from '../dados/c5.js';
import { MODS } from '../dados/mods.js';
import { real, kg } from '../motor.js';

export const TIPOSP = { p: 'Parágrafo', h: 'Título', ex: 'Exemplo', cit: 'Citação', li: 'Item de lista', nota: 'Nota', tab: 'Tabela', '-': 'Separador', hab: 'Habilidade', item: 'Item da loja', mod: 'Modificação', cond: 'Condição', mae: 'Maestria' };
const h = t => ({ k: 'h', x: t }), deHab = l => HABS.filter(x => l.includes(x.de));
const cl = (...l) => l.flatMap(d => [h('Habilidades de ' + d), ...deHab([d]).map(x => ({ k: 'hab', n: x.n, tag: x.tag, c: x.c, x: x.t }))]);
const it = (...l) => l.flatMap(g => [h(g), ...ITENS.filter(i => i.g === g).map(i => ({ k: 'item', n: i.n, custo: i.custo, peso: i.peso, x: i.info }))]);
const JUNTO = {
  'Atributos, Maestrias e dificuldade': () => Object.entries(MAESTRIAS).flatMap(([a, l]) => [h('Maestrias de ' + a), ...l.map(m => ({ k: 'mae', n: m.nome, x: m.texto }))]),
  Combatente: () => cl('Combatente', 'Guerreiro', 'Artilheiro', 'Vanguarda'), Especialista: () => cl('Especialista', 'Engenheiro', 'Assassino', 'Analista'), Suporte: () => cl('Suporte', 'Paramédico', 'Diplomata', 'Comandante'),
  Experimentos: () => cl('Experimento Bestial', 'Experimento Artificial', 'Experimento Híbrido'), 'Habilidades gerais e níveis': () => [h('Habilidades gerais'), ...cl('Geral').slice(1)],
  'Patentes, dinheiro e a ficha': () => [h('Tabela de patentes'), { k: 'tab', x: [['Patente', 'Prestígio', 'Salário', 'Empilhamentos', 'Vagas'], ...PATENTES.map(p => [p.n, p.ate === null ? p.de + ' ou mais' : `${p.de} a ${p.ate}`, real(p.sal), String(p.emp), String(p.vagas)])] }],
  'Equipamentos e modificações': () => [...new Set(MODS.map(m => m.g))].flatMap(g => [h('Modificações de ' + g.toLowerCase()), ...MODS.filter(m => m.g === g).map(m => ({ k: 'mod', n: m.n, m: m.m, x: m.t, b: m.b }))]),
  'O arsenal': () => it('Corpo a corpo', 'Armas de fogo', 'Explosivos', 'Munições'), 'Proteções, escudos e exóticos': () => it('Proteções', 'Escudos', 'Exóticos'), 'O que vai na mochila': () => it('Medicinais', 'Operacionais', 'Mochilas'),
  'Condições': () => [h('Todas as condições'), ...CONDICOES.map(c => ({ k: 'cond', n: c.n, x: c.t }))],
};
// o resumo falado das habilidades sai: a habilidade inteira já está no fim do capítulo
const repete = (t, k, x) => k === 'p' && ['Combatente', 'Especialista', 'Suporte', 'Experimentos'].includes(t) && (x === 'As habilidades da classe.' || HABS.some(b => [b.n, 'E ' + b.n].some(n => x.toLowerCase().startsWith(n.toLowerCase()) && /^[:!,. ]/.test(x.slice(n.length)))));
const monta = (l, p) => l.map((c, i) => ({ id: p + i, t: c.t, p: [...c.b.filter(([k, x]) => !repete(c.t, k, x)).map(([k, x]) => ({ k, x })), ...(p === 's' && JUNTO[c.t] ? JUNTO[c.t]() : [])].map((x, k) => ({ id: `${p}${i}x${k}`, ...x })) }));
export function livros() {
  if (!S.of) { const sis = monta(SISTEMA, 's'), gui = monta(GUIA, 'g'); S.of = { livro: 'sis', cap: 's5', sis, gui, pub: { sis, gui }, desfaz: [], sel: '', painel: '', versoes: [
    { v: '5.0.0-rascunho.4', q: 'há 1 dia', n: 'Salários menores do Experiente em diante. Na Campanha, cada dia pago vale um salário.', mud: [['Patentes, dinheiro e a ficha', 'São mil dólares por missão no Agente, 1500 no Operador, 2500 no Experiente, 3500 no Veterano, 4500 na Força Tarefa.', 'São mil dólares por missão no Agente, 1500 no Operador, 2000 no Experiente, 2800 no Veterano, 3600 na Força Tarefa.'], ['A Base e as missões', 'O primeiro dia pago vale um salário. Cada um dos outros, meio. E cada dia pago vale 1 de Prestígio.', 'Cada dia pago vale um salário e 1 de Prestígio.']] },
    { v: '5.0.0-rascunho.3', q: 'há 6 dias', n: 'Maestrias fechadas, três por atributo. Base da Fundação refeita.', mud: [] }, { v: '5.0.0-rascunho.2', q: 'há 8 dias', n: 'A Morte, Aposentadoria e Amplificadores refeitos.', mud: [] }] }; }
  return S.of;
}
export const limpo = t => String(t ?? '').replace(/\s?\[/g, ' (').replace(/\]/g, ')');
export const texto = p => (p.k === 'tab' ? p.x.flat().join(' ') : p.k === '-' ? '' : [p.n, p.tag, p.k === 'hab' && p.c ? p.c + ' E' : '', p.k === 'item' ? `${real(p.custo)}, peso ${kg(p.peso)}` : '', limpo(p.x), p.b ? 'Não combina com ' + p.b : ''].filter(Boolean).join('. ').replace(/\.\. /g, '. '));

// grifa as palavras procuradas sem ligar para acento
const liso = t => [...t].map(c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()[0] || c).join('');
export function Grifo({ t, q }) {
  const ps = liso(q || '').trim().split(/\s+/).filter(p => p.length > 1); if (!ps.length) return t;
  const c = [...t], l = liso(t), m = Array(c.length).fill(false); ps.forEach(p => { for (let i = l.indexOf(p); i >= 0; i = l.indexOf(p, i + 1)) m.fill(true, i, i + p.length); });
  const r = []; let i = 0; while (i < c.length) { let j = i; while (j < c.length && m[j] === m[i]) j++; const x = c.slice(i, j).join(''); r.push(m[i] ? html`<mark>${x}</mark>` : x); i = j; } return r;
}
export function Peca({ p, q }) {
  const g = t => html`<${Grifo} t=${limpo(t)} q=${q} />`;
  if (p.k === '-') return html`<hr />`;
  if (p.k === 'h') return html`<h3>${g(p.x)}</h3>`;
  if (p.k === 'tab') return html`<div class="rola-x"><table class="tab"><thead><tr>${p.x[0].map(c => html`<th>${g(c)}</th>`)}</tr></thead><tbody>${p.x.slice(1).map(l => html`<tr>${l.map(c => html`<td>${g(c)}</td>`)}</tr>`)}</tbody></table></div>`;
  if (p.k === 'ex') return html`<div class="ex"><b>Exemplo</b><p>${g(p.x)}</p></div>`;
  if (p.k === 'nota') return html`<div class="ex"><b>Nota</b><p>${g(p.x)}</p></div>`;
  if (p.k === 'cit') return html`<blockquote>${g(p.x)}</blockquote>`;
  if (p.k === 'li') return html`<p class="li">${g(p.x)}</p>`;
  if (['hab', 'item', 'mod', 'cond', 'mae'].includes(p.k)) return html`<div class="regra"><header><b>${g(p.n || 'Sem nome')}</b><span>${p.k === 'hab' ? html`<${TipoHab} h=${{ tag: p.tag, t: limpo(p.x) }} /><${Custo} c=${p.c} />` : p.k === 'item' ? `${real(p.custo)}, peso ${kg(p.peso)}` : p.k === 'mod' ? `até ${p.m}` : ''}</span></header><p>${g(p.x)}</p>${p.b && html`<p class="nota">Não combina com ${g(p.b)}.</p>`}</div>`;
  return html`<p>${g(p.x)}</p>`;
}
// procura num livro: [{c, p}]
export const acha = (l, q) => (q.trim().length < 2 ? [] : l.flatMap(c => [...(bate(c.t, q) ? [{ c, p: null }] : []), ...c.p.filter(p => p.k !== '-' && bate(texto(p), q)).map(p => ({ c, p }))]));
export function trecho(t, q) { const l = liso(t), p = liso(q).trim().split(/\s+/)[0], i = Math.max(0, l.indexOf(p) - 60), x = [...t].slice(i, i + 170).join(''); return (i ? '…' : '') + x + (i + 170 < t.length ? '…' : ''); }
export const caps = l => l.map((c, i) => [c.id, c.t, i + 1]);
