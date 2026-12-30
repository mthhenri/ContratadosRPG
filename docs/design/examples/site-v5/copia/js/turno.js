// A Energia do turno. Marcar só escolhe; quem gasta é o botão, tudo de uma vez, ou a rolagem do ataque com o que é dela.
// marc = marcadas, pagas = as marcadas que já saíram da Energia, usou = as que já valeram neste turno, turno = quanto do limite já foi
import { up, aviso, juntar } from './base.js';
import { at, numeros, hab, persona, deMarcar, REDUZ, D, soma } from './motor.js';

export const habDe = (a, n) => hab(n) || (n && persona(a)?.n === n ? persona(a) : null);
const custo = (a, ns, limite) => soma(ns.map(n => habDe(a, n)).filter(h => h && !(limite && h.pers)).map(h => h.c || 0));
const porPagar = a => a.marc.filter(n => !a.pagas.includes(n));
export function turno(a) {
  const l = porPagar(a), marcado = custo(a, l, true), limite = numeros(a).limite;
  return { gasto: a.turno, marcado, total: custo(a, l), n: l.length, limite, usando: a.turno + marcado, passa: a.turno + marcado > limite };
}
export function marca(a, n) {
  if (a.marc.includes(n)) { a.marc = a.marc.filter(x => x !== n); a.pagas = a.pagas.filter(x => x !== n); } else a.marc = [...a.marc, n];
  up();
}
export function cabe(a, x) {
  const l = numeros(a).limite, t = a.turno + x;
  if (t > l && x) aviso(`Passa do limite: ${t} de Energia neste turno, e o seu é ${l}.`);
  return t <= l || !x;
}
// tira da Energia o que ainda não foi pago
export function paga(a, ns) {
  const l = ns.filter(n => !a.pagas.includes(n)), x = custo(a, l);
  a.ener -= x; a.turno += custo(a, l, true); a.pagas = [...a.pagas, ...l];
  return x;
}
// já valeu: sai das marcadas
export function solta(a, ns) { a.marc = a.marc.filter(n => !ns.includes(n)); a.pagas = a.pagas.filter(n => !ns.includes(n)); a.usou = [...new Set([...a.usou, ...ns])]; }
export const falta = a => (a.ener < 0 ? ` Energia em ${a.ener}: a cada ${2 + a.nv} abaixo de zero vem uma penalidade.` : '');
const foto = a => { const f = { ener: a.ener, vida: a.vida, turno: a.turno, marc: a.marc, pagas: a.pagas, usou: a.usou }; return () => Object.assign(a, f); };
// o botão: gasta de uma vez tudo o que está marcado. A do ataque e a que segura dano continuam marcadas até valer na rolagem
export function gastar(a) {
  const l = porPagar(a), volta = foto(a); if (!l.length || !cabe(a, custo(a, l, true))) return;
  const x = paga(a, l); let t = `${x ? `Menos ${x} de Energia: ` : ''}${juntar(l)}.`;
  if (l.includes('Regeneração')) { const d = D(at(a, 'VIG'), 4), v = soma(d) + a.nv; a.vida = Math.min(numeros(a).vida, a.vida + v); t += ` Curou ${v}, Vida em ${a.vida}.`; }
  solta(a, l.filter(n => !deMarcar(n) && !REDUZ[n]));
  aviso(t + falta(a), volta);
}
export function novoTurno(a, quieto) {
  const volta = foto(a); solta(a, a.pagas); a.usou = []; a.turno = 0; a.golpe = null;
  if (!quieto) aviso(`Turno novo: ${numeros(a).limite} de Energia para usar.`, volta);
}
