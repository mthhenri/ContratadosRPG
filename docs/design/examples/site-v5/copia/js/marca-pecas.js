// Peças da marca: o emblema (agente, criatura ou NPC), o selo atrás do topo e o título que se ajusta à coluna.
import { html, pontosDe } from './base.js';
import { numeros } from './motor.js';
export const vidaTotal = e => e.max || numeros(e).vida;
export const Emblema = ({ q = 'agente' }) => html`<i class=${'emblema em-' + q} aria-hidden="true"></i>`;
export const Selo = ({ e }) => html`<span class="selo" aria-hidden="true" style=${e?.foto && pontosDe(e.foto).fx ? { '--fx': pontosDe(e.foto).fx } : null}><${Emblema} q=${!e || e.cl ? 'agente' : e.tipo === 'npc' ? 'npc' : 'criatura'} /></span>`;
// o título encolhe até a palavra mais comprida caber na coluna
export const Tit = ({ n, cls = '' }) => html`<div class=${'htt ' + cls} style=${{ '--n': Math.max(...n.split(' ').map(x => x.length)) }}><h1>${n}</h1></div>`;
