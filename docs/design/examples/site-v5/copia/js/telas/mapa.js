// A lista de telas da cópia. O número é o que ele usa para responder: "a 14 ficou boa".
import { html, S, up, bate, Elo, Ico, Campo, Qd, Vazio } from '../base.js';
import { Casca, Pagina, TopoCel } from '../casca.js';
import { Ficha } from './ficha.js';
import * as I from './inicio.js';
import * as C from './criar.js';
import * as K from './campanha.js';
import * as N from './cena.js';
import { Ameaca } from './ameaca.js';
import * as M from './material.js';
import { Regras, Oficina } from './regras.js';
import { Simulacao } from './simulacao.js';

const c = x => (x === 'linha' ? x : 'turno');
export const TELAS = [
  { id: 'entrar', f: () => html`<${I.Entrar} />` }, { id: 'criar', f: ([p]) => (p === 'agente' ? html`<${C.CriarAgente} />` : p === 'criatura' ? html`<${C.CriarCriatura} />` : p === 'npc' ? html`<${C.CriarNpc} />` : html`<${I.Entrar} criar />`) }, { id: 'nivel', f: ([id]) => html`<${C.SubirNivel} id=${S.ent[id]?.cl ? id : 'vera'} />` }, { id: 'negado', f: () => html`<${I.Negado} />` },
  { id: 'campanhas', f: () => html`<${I.Campanhas} />` }, { id: 'nova', f: ([id]) => (S.camps[id] ? html`<${I.CampanhaNova} id=${id} />` : html`<${I.Campanhas} />`) }, { id: 'fichas', f: () => html`<${I.Fichas} />` },
  { id: 'perfil', f: () => html`<${I.Perfil} />` }, { id: 'novidades', f: () => html`<${I.Novidades} />` }, { id: 'admin', f: () => html`<${I.Admin} />` },
  { id: 'campanha', f: ([aba]) => html`<${K.CampanhaMestre} aba=${aba} />` }, { id: 'linha', f: ([aba]) => html`<${K.CampanhaJogador} aba=${aba} />` }, { id: 'comojogador', f: ([aba]) => html`<${K.CampanhaJogador} aba=${aba} modo="comojogador" />` }, { id: 'assistir', f: ([aba]) => html`<${K.CampanhaJogador} aba=${aba} modo="assistir" />` },
  { id: 'cena', f: () => html`<${N.Cena} />` }, { id: 'cenas', f: ([aba]) => html`<${N.Cenas} aba=${aba} />` }, { id: 'jogo', f: ([m]) => html`<${N.Jogo} modo=${m} />` }, { id: 'ameaca', f: ([id, aba]) => html`<${Ameaca} id=${S.ent[id]?.tipo ? id : 'colecionador'} aba=${aba} />` },
  { id: 'biblioteca', f: ([x]) => html`<${M.Biblioteca} camp=${c(x)} />` }, { id: 'calendario', f: ([x]) => html`<${M.Calendario} camp=${c(x)} />` }, { id: 'quadro', f: ([x]) => html`<${M.Quadro} camp=${c(x)} />` }, { id: 'caderno', f: ([x]) => html`<${M.Caderno} camp=${c(x)} />` },
  { id: 'regras', f: () => html`<${Regras} />` }, { id: 'oficina', f: () => html`<${Oficina} />` }, { id: 'simulacao', f: ([aba]) => html`<${Simulacao} aba=${aba} />` }, { id: 'mapa', f: () => html`<${Mapa} />` },
  { id: 'ficha', f: ([id, aba]) => html`<${Ficha} id=${S.ent[id]?.cl ? id : 'vera'} aba=${aba} />` }];
export const acha = r => TELAS.find(t => t.id === r[0]) || TELAS[0];

// Do jeito que alguém passa pelo site: entra, escolhe, joga, conduz, consulta
export const MAPA = [
  ['Entrada e conta', [['Entrar', 'entrar'], ['Criar conta', 'criar-conta'], ['Campanhas', 'campanhas'], ['Fichas', 'fichas'], ['Perfil e cor do site', 'perfil'], ['Novidades', 'novidades'], ['Acesso negado', 'negado'], ['Admin', 'admin']]],
  ['Ficha do agente', [['Ficha', 'ficha-vera'], ['Habilidades', 'ficha-vera-habilidades'], ['Mochila', 'ficha-vera-mochila'], ['Quem é', 'ficha-vera-quem'], ['Lesões e Sanidade', 'ficha-vera-lesoes'], ['Rolagens', 'ficha-vera-rolagens'], ['Anotações', 'ficha-vera-anotacoes'], ['Ficha com cor própria', 'ficha-bras'], ['Agente Morrendo', 'ficha-teo'], ['Criar agente', 'criar-agente'], ['Subir de nível', 'nivel-vera']]],
  ['Campanha, para quem joga', [['Campanha', 'linha'], ['Combate', 'jogo'], ['Esperando a ordem', 'jogo-espera'], ['Cena sem ordem de turno', 'jogo-cena'], ['Quadro do grupo', 'quadro-linha'], ['Biblioteca', 'biblioteca-linha'], ['Calendário', 'calendario-linha'], ['Caderno', 'caderno-linha'], ['Assistindo, sem jogar', 'assistir']]],
  ['Campanha, para o Mestre', [['Campanha', 'campanha'], ['Esquadrão', 'campanha-esquadrao'], ['Criaturas e NPCs', 'campanha-ameacas'], ['Rolagens', 'campanha-rolagens'], ['Inventário do esquadrão', 'campanha-inventario'], ['Membros e convites', 'campanha-membros'], ['Ver como jogador', 'comojogador']]],
  ['Cenas, para o Mestre', [['Combate', 'cena'], ['Roteiro das cenas', 'cenas'], ['Cena planejada', 'cenas-sala'], ['Nova cena', 'cenas-nova'], ['Encerradas', 'cenas-encerradas']]],
  ['Criaturas e NPCs', [['Criatura em cena', 'ameaca-colecionador'], ['Quem é a criatura', 'ameaca-colecionador-quem'], ['NPC', 'ameaca-iolanda'], ['Criar criatura', 'criar-criatura'], ['Criar NPC', 'criar-npc']]],
  ['Material do Mestre', [['Quadro', 'quadro'], ['Biblioteca', 'biblioteca'], ['Calendário', 'calendario'], ['Caderno', 'caderno']]],
  ['Regras e contas', [['Ler as regras', 'regras'], ['Oficina das Regras', 'oficina'], ['Simular agente', 'simulacao-agente'], ['DT', 'simulacao-dt'], ['Novo agente', 'simulacao-novo'], ['Patentes', 'simulacao-patentes'], ['Descanso', 'simulacao-descanso'], ['Compras', 'simulacao-compras'], ['Vendas', 'simulacao-vendas']]],
];
let n = 0; const NUM = MAPA.map(([t, l]) => [t, l.map(([a, r]) => [++n, a, r])]);
export const TOTAL = n;
function Mapa() {
  const b = S.busca || '', l = NUM.map(([t, x]) => [t, x.filter(y => bate(`${y[0]} ${y[1]} ${t}`, b))]).filter(x => x[1].length);
  return html`<${Casca} topo=${html`<${TopoCel} />`}><${Pagina} t="Todas as telas" sub=${`São ${TOTAL}. Os números servem para você dizer qual mudar. Esta página e o botão tracejado só existem na cópia.`}><${Campo} rot="Procurar tela" type="search" placeholder="Procurar por nome ou número" value=${b} muda=${v => up({ busca: v })} /><div class="g mapa-g">${l.map(([t, x]) => html`<${Qd} t=${t} pad="5px 8px 8px">${x.map(([k, a, r]) => html`<${Elo} a=${r} class="mp"><em>${k}</em>${a}<//>`)}<//>`)}</div>${!l.length && html`<${Vazio} t="Nenhuma tela com esse nome." />`}<//><//>`;
}
