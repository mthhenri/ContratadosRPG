// As contas do Contratados 5 que a cópia usa: Vida, Energia, dados de teste, Defesa, ataques.
import { CLASSES, HABS, ITENS, PATENTES } from './dados/c5.js';
import { PROVAS } from './dados/provas.js';

const chao = Math.floor;
export const ATR = [['DES', 'Destreza'], ['FOR', 'Força'], ['LUT', 'Luta'], ['PON', 'Pontaria'], ['VIG', 'Vigor'], ['INT', 'Intelecto'], ['MED', 'Medicina'], ['SEN', 'Sentidos'], ['SOC', 'Social'], ['VON', 'Vontade']];
export const NOME = Object.fromEntries(ATR);
export const TIPOS = {
  'Físico': ['dano-fisico', '#ef4444'], 'Balístico': ['dano-balistico', '#3b82f6'], 'Explosão': ['dano-explosao', '#f97316'],
  'Químico': ['dano-quimico', '#22c55e'], 'Mental': ['dano-mental', '#8c95a2'], 'Dano': ['dano-geral', '#cfd4da'],
};
export const TIPOS_GOLPE = ['Físico', 'Balístico', 'Explosão', 'Químico', 'Mental'];

export const real = n => 'D$ ' + Math.round(n).toLocaleString('pt-BR');
export const kg = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
export const D = (n, f) => Array.from({ length: n }, () => 1 + chao(Math.random() * f));
export const soma = l => l.reduce((a, b) => a + b, 0);

export const classe = a => CLASSES.find(c => c.id === a.cl) || CLASSES[0];
export const arquetipo = a => classe(a).arq.find(x => x.id === a.ar) || classe(a).arq[0];
export const linhaClasse = a => `${arquetipo(a).exp ? arquetipo(a).n : `${classe(a).n}, ${arquetipo(a).n}`}`;
export const patente = p => PATENTES.find(x => p >= x.de && (x.ate === null || p <= x.ate)) || [...PATENTES].reverse().find(x => p >= x.de);
export const hab = n => HABS.find(h => h.n === n);

// Atributo depois da lesão
export const at = (a, k) => a.at[k] - soma((a.les || []).filter(l => l.at === k).map(l => l.menos));
// Quantos D20: 1, mais 1 a cada 2 pontos. Com 0 ou menos, rola a mais e fica com o pior
export const dados = v => (v >= 1 ? 1 + chao(v / 2) : v);
export const textoDados = n => (n >= 1 ? n + 'D20' : `${2 - n}D20, o pior`);
export const comSinal = b => (b ? (b > 0 ? ' +' : ' −') + Math.abs(b) : '');

const SOCO = [[0, '1'], [2, '1D3'], [4, '1D4'], [6, '1D6'], [8, '1D8'], [10, '1D10'], [12, '1D12'], [13, '1D12 + 3']];
export function numeros(a) {
  const c = classe(a), q = arquetipo(a), v = q.vida || c.vida, e = q.energia || c.energia, n = a.nv, x = a.extra || {};
  const g = k => at(a, k);
  const vida = v.base + g('VIG') * 3 + n * (v.prog + chao(g('VIG') / 2) + (a.habs.includes('Tanque') ? 1 : 0)) + (x.vida || 0);
  const ener = e.base + g('DES') * 2 + n * (e.prog + chao(g('DES') / 3)) + (x.ener || 0);
  const def = 10 + n + (x.def || 0), corpo = g('FOR') + g('VIG');
  const peso = soma(a.itens.map(i => i.peso * i.q));
  return {
    vida, ener, def, esq: def + g('DES'), blo: def + g('VIG'), res: def + g('VON') + (x.resistir || 0),
    limite: 2 + n + (x.lim || 0), prof: n, corpo, soco: [...SOCO].reverse().find(l => corpo >= l[0])?.[1] || '0',
    ini: Math.max(0, g('DES')) + (x.ini || 0), rerola: Math.max(0, g('SEN')),
    desl: g('DES') <= 0 ? 8 : g('DES') <= 4 ? 9 : 10,
    perc: g('SEN') <= 0 ? 'curta' : g('SEN') <= 2 ? 'média' : g('SEN') <= 4 ? 'longa' : 'longínqua',
    peso, cabe: Math.max(3, g('FOR') * 5) + (x.inv || 0), dt: k => 10 + n + g(k) * 2,
    traumas: g('VON') + 1,
  };
}

// Número da ficha com a conta escrita, quando a ficha é uma das de prova
export function deOnde(a, nome, valor) {
  const c = PROVAS[a.prova]?.contas[nome];
  if (c) return c[0].replace(/\//g, '÷');
  const g = k => at(a, k), k = classe(a), q = arquetipo(a), v = q.vida || k.vida, e = q.energia || k.energia;
  const t = {
    'Vida máxima': `${v.base} + ${g('VIG')} × 3 + ${a.nv} × (${v.prog} + ${chao(g('VIG') / 2)})`,
    'Energia máxima': `${e.base} + ${g('DES')} × 2 + ${a.nv} × (${e.prog} + ${chao(g('DES') / 3)})`,
    'Defesa': `10 + ${a.nv} do Nível`, 'Esquivar': `Defesa + ${g('DES')} de Destreza`, 'Bloquear': `Defesa + ${g('VIG')} de Vigor`,
    'Resistir': `Defesa + ${g('VON')} de Vontade`, 'Limite de gasto': `2 + ${a.nv} do Nível`,
  };
  return t[nome] || String(valor);
}

// ---------- ataques
// O que cada habilidade marcada muda na conta do ataque
const EFEITO = {
  'Pistoleiro': (c, a) => c.dist && (c.fixo += at(a, 'DES') * 2),
  'Força Bruta': (c, a) => !c.dist && (c.fixo += at(a, 'FOR') * 2),
  'Golpe Crítico': c => (c.crit -= 1),
  'Treinamento Avançado': c => (c.crit -= 1),
  'Ricochete': c => c.dist && ((c.nd -= 1), (c.notas = ['O alvo não pode Esquivar', ...c.notas])),
  'Fintar': c => !c.dist && (c.notas = ['O alvo não pode Esquivar nem Bloquear', ...c.notas]),
  'Abrir Cabeças': c => c.base.length && (c.base = [[c.base[0][0] + 1, c.base[0][1]], ...c.base.slice(1)]),
  'Física Aplicada': (c, a) => { const d = dados(at(a, 'INT')); if (d > c.nd) c.nd = d; },
};
export const CURTO = {
  'Pistoleiro': a => `+${at(a, 'DES') * 2} de dano`, 'Força Bruta': a => `+${at(a, 'FOR') * 2} de dano`, 'Golpe Crítico': () => 'crítico com 19', 'Ricochete': () => 'sem Esquivar',
  'Treinamento Avançado': () => 'na mira', 'Combater com Duas Armas': () => 'depois do crítico', 'Evasão': a => `tira ${at(a, 'DES') + chao(a.nv / 2)} do dano`,
  'Couro Grosso': a => `tira ${at(a, 'VIG') + chao(a.nv / 2)} do dano`, 'Interferência Calculada': a => `+${chao(at(a, 'INT') / 2)} Defesa`, 'Mira Relâmpago': () => 'movimento',
  'Guarda': () => '+2 na reação', 'Física Aplicada': () => 'usa Intelecto', 'Comando': () => 'dois aliados atacam', 'Marcar Alvo': () => '+1 dado ao grupo', 'Salto Bestial': () => 'movimento',
  'Golpe Certeiro': () => 'rerola dano baixo', 'Regeneração': a => `cura ${at(a, 'VIG')}D4 + ${a.nv}`, 'Transfusão': () => 'passa Vida', 'Inabalável': () => 'ignora condição', 'Incentivo': () => 'passa Energia',
  'Recuar!': () => '+1D4 de Defesa', 'Extrair Potencial': () => 'um aliado', 'Análise Tática': () => '+1 dado ao grupo', 'Sobrecarregar': () => 'dobra a modificação', 'Reforço': () => '+1 dado no item', 'Sombra': () => 'volta ao furtivo',
};
// o efeito em poucas palavras; sem frase pronta, o começo da regra (a tela corta o que sobra)
export const curto = (a, n) => (CURTO[n] ? CURTO[n](a) : (hab(n)?.t || '').replace(/^Usa a sua ação (padrão|de movimento)\. /, '').split('. ')[0].replace(/\.$/, ''));
// Quando cada habilidade se usa. Sem tag, a descrição diz se gasta ação; se não diz, é livre no seu turno
export const tipoHab = h => h.tag || (/[Uu]sa a sua ação padrão/.test(h.t) ? 'Ação padrão' : /(Usa a sua|usando uma|para) ação de movimento/.test(h.t) ? 'Movimento' : 'Livre');
export const TIPOS_HAB = {
  'Livre': 'Você usa no seu turno, sem gastar ação. Só paga a Energia.',
  'Ação padrão': 'Gasta a sua ação padrão do turno, a mesma que você usaria para atacar.',
  'Movimento': 'Gasta a sua ação de movimento do turno.',
  'Preparação': 'Você usa antes do teste ou do ataque, sem saber o que vai cair nos dados.',
  'Intensificação': 'Você usa no meio do teste: já viu o resultado, mas ainda não rolou o efeito, que é o dano ou a cura.',
  'Refinamento': 'Você usa no fim, depois de rolar o efeito, quando já sabe quanto deu de dano ou de cura.',
  'Reação': 'Você usa fora do seu turno, em resposta ao que acontece com você ou com o grupo.',
  'Passiva': 'Vale sempre, sem você fazer nada e sem gastar Energia. Se a descrição disser, também pode ser usada como ação.',
};
// A habilidade da Personalidade: uma por agente, e o custo dela não conta no limite do turno
export const persona = a => (a.persT ? { n: a.pers || 'Personalidade', t: a.persT, c: a.persC || 0, tag: a.persG || 'Livre', de: 'Personalidade', pers: true } : null);
export const REDUZ = { 'Evasão': a => at(a, 'DES') + chao(a.nv / 2), 'Couro Grosso': a => at(a, 'VIG') + chao(a.nv / 2) };
// Preparação serve a qualquer teste; só entra no ataque a que fala dele
const noAtaque = h => h?.tag === 'Preparação' && /ataque|Luta|Pontaria|crítico|dano/.test(h.t);
export const doAtaque = n => noAtaque(hab(n)) || ['Intensificação', 'Refinamento'].includes(hab(n)?.tag);
export const deTeste = n => hab(n)?.tag === 'Preparação' && !noAtaque(hab(n));
// a que muda a conta e por isso se marca antes: a Preparação entra no teste, a Intensificação entra no dano
export const deMarcar = n => noAtaque(hab(n)) || hab(n)?.tag === 'Intensificação';
export const daReacao = n => hab(n)?.tag === 'Reação';
export const passiva = n => hab(n)?.tag === 'Passiva';

const SEM_BASE = /^(\d+)D(\d+)(?: \+ (DES|FOR))?/;
export function ataques(a) {
  const l = (a.atq || []).map(x => ({ ...x }));
  if (!a.atq) for (const i of a.itens) {
    const b = ITENS.find(x => x.n === (i.base || i.n)), m = b && ['Corpo a corpo', 'Armas de fogo', 'Exóticos'].includes(b.g) && b.info.match(SEM_BASE);
    if (!m) continue;
    const dist = b.g !== 'Corpo a corpo', tipo = TIPOS_GOLPE.find(t => b.info.includes(t)) || 'Físico', p = i.mods || {};
    l.push({ n: i.ap || i.n, como: dist ? (b.info.match(/curto|médio|longo/) || [''])[0] : 'corpo a corpo', at: dist ? 'PON' : 'LUT', bonus: (p['Mira Dot'] || 0) * 2, mais: p['Mira Laser'] ? 1 : 0, base: [[+m[1] + (p.Calibre || p.Reforçada || 0), +m[2]]], fixo: m[3] ? at(a, m[3]) : 0, tipo, notas: [], dist });
  }
  const s = numeros(a).soco.match(/^(\d+)D(\d+)(?: \+ (\d+))?$/);
  l.push({ n: 'Soco', como: 'corpo a corpo', at: 'LUT', bonus: 0, base: s ? [[+s[1], +s[2]]] : [], fixo: s ? +(s[3] || 0) : +numeros(a).soco || 0, tipo: 'Físico', notas: ['Impacto'], simples: true });
  return l;
}
// A conta pronta de um ataque com as habilidades marcadas. A que já foi paga vale, mas não custa de novo
export function contaAtaque(a, atq, marcadas = []) {
  const c = { nd: dados(at(a, atq.at)) + (atq.mais || 0), b: a.nv + (atq.bonus || 0), base: atq.base.map(x => [...x]), fixo: atq.fixo, crit: 20 - (atq.crit || 0), notas: [...(atq.notas || [])], dist: atq.dist };
  let custoT = 0, custoD = 0;
  if (!atq.simples) for (const n of marcadas.filter(deMarcar)) { EFEITO[n]?.(c, a); const h = hab(n), x = a.pagas?.includes(n) ? 0 : h.c; if (h.tag === 'Preparação') custoT += x; else custoD += x; }
  const dano = [...c.base.map(([q, f]) => `${q}D${f}`), ...(c.fixo ? [c.fixo] : [])].join(' + ');
  return { ...c, custoT, custoD, teste: textoDados(c.nd) + comSinal(c.b), dano: dano || '0' };
}
