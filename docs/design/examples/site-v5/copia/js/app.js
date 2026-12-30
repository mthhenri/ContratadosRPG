// Liga tudo: o endereço escolhe a tela, a tela lê o estado, o estado redesenha.
import { html, S, up, ligar, rota } from './base.js';
import { Visor, Aviso } from './casca.js';
import { Janela } from './telas/janelas.js';
import { TELAS, acha } from './telas/mapa.js';

const celular = matchMedia('(max-width: 819px)');
// a faixa listrada só aparece onde há perigo: combate, criatura, campanha em missão, agente caído
const perigo = ([t, id]) => /^(cena|jogo|ameaca)$/.test(t) || (/^(campanha|comojogador)$/.test(t) && S.camps.turno.situacao !== 'base') || (t === 'ficha' && S.ent[id]?.vida <= 0);
// Contenção no site todo; Custódia onde a tela é sobre uma pessoa, que são as fichas (agente, criatura e NPC), o perfil e o combate
const dentro = ([t]) => /^(ficha|ameaca|perfil|cena|jogo)$/.test(t);
function App() {
  const r = rota(), t = acha(r); S.pontos = dentro(r);
  return html`<div class="app" data-tema=${S.tema} data-junto=${S.pontos ? (perigo(r) ? 'perigo' : 'sim') : null} data-tela=${t.id || r[0]}>${t.f(r.slice(1))}<${Janela} /><${Visor} /><${Aviso} /></div>`;
}
let antes = '';
addEventListener('hashchange', () => { const r = rota(), k = r.slice(0, 2).join('-'); S.menu = ''; S.busca = ''; if (k !== antes) scrollTo(0, 0); antes = k; up(); });
celular.addEventListener('change', e => up({ cel: e.matches }));
let largura; addEventListener('resize', () => { clearTimeout(largura); largura = setTimeout(() => up(), 120); });
addEventListener('pointerdown', e => { if (S.menu && !e.target.closest?.('[data-menu]')) up({ menu: '' }); });
addEventListener('keydown', e => { if (e.key === 'Escape') up({ menu: '', jan: null, mais: false, visor: null }); });

function comeca(guardado) {
  if (guardado?.conta) Object.assign(S, guardado);
  S.cel = celular.matches; antes = rota().slice(0, 2).join('-');
  ligar(document.getElementById('app'), App);
}
const quente = window.claude?.hot;
quente?.snapshot?.(() => { const { jan, menu, visor, aviso, ...resto } = S; try { return structuredClone(resto); } catch { return {}; } });
if (quente?.ready) quente.ready(comeca); else comeca(quente?.data ?? {});
window.TELAS = TELAS;
Object.assign(window, { S, up });
