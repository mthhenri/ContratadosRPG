// A moldura do site: gaveteiro no PC, barra de baixo no celular, pastas com abas e páginas simples.
import { Emblema } from './marca-pecas.js';
import { html, S, up, ir, vai, Elo, Ico, Bt, Ponto, tons, aviso, abre, confirma, Tipo, naTela } from './base.js';

const viva = () => S.cenas.find(c => c.est === 'viva');
export const vivo = c => (c === 'turno' ? !!viva() : c === 'linha' && !S.tremFim);
// As gavetas mudam com o lugar: quem mestra vê uma campanha, quem joga vê outra
let VENDO = false; // o Mestre vendo a mesa como um jogador
export function gavetas(camp, ficha) {
  const c = S.camps[camp], j = c?.papel === 'jogador';
  const daCampanha = c && (c.nova ? [['Campanha', 'nova-' + c.id]] : j
    ? [['Campanha', 'linha'], ['Minha ficha', 'ficha-lino'], ['Combate', 'jogo', vivo(camp) ? 'ao vivo' : ''], ['Quadro', 'quadro-linha'], ['Biblioteca', 'biblioteca-linha'], ['Calendário', 'calendario-linha']]
    : VENDO ? [['Campanha', 'comojogador'], ['Minha ficha', 'ficha-' + (S.como || 'vera')], ['Combate', 'jogo', vivo(camp) ? 'ao vivo' : ''], ['Quadro', 'quadro'], ['Biblioteca', 'biblioteca'], ['Calendário', 'calendario']]
    : [['Campanha', 'campanha'], ['Combate', 'cena', vivo(camp) ? 'ao vivo' : ''], ['Cenas', 'cenas'], ['Quadro', 'quadro'], ['Biblioteca', 'biblioteca'], ['Calendário', 'calendario']]);
  // o site é sempre a primeira gaveta e a sua conta é sempre a última
  return [
    { id: 'site', t: 'Contratados', i: 'documentos', its: [['Campanhas', 'campanhas'], ['Fichas', 'fichas'], ['Simulação', 'simulacao'], ['Regras', 'regras'], ['Admin', 'admin']] },
    c && { id: 'camp', t: c.nome, i: 'casa', ponto: vivo(camp), its: daCampanha },
    ficha && { id: 'ficha', t: 'Esta ficha', i: 'ficha', its: acoesFicha(ficha) },
    (c || ficha) && { id: 'ferr', t: 'Ferramentas', i: 'calculadora', its: [['Rolar dados', () => abre('dados')], ['Calculadora', () => abre('calculadora')], ['Caderno', j ? 'caderno-linha' : 'caderno']] },
    { id: 'conta', t: S.conta.nome, i: 'agente', ponto: !S.viuNovidades, its: [['Perfil', 'perfil'], ['Novidades', 'novidades', 'v1.14.0'], ['Tema', () => up({ tema: S.tema === 'claro' ? 'escuro' : 'claro' }), S.tema], ['Encerrar sessão', () => { ir('entrar'); aviso('Sessão encerrada.'); }]] },
  ].filter(Boolean);
}
export function acoesFicha(a) {
  const e = S.ent[a], l = [];
  l.push(['Quem pode ver', () => abre('acesso', { e: a })], [e.oculta ? 'Mostrar ao grupo' : 'Ocultar do grupo', () => { e.oculta = !e.oculta; aviso(e.oculta ? 'Ficha escondida do grupo.' : 'O grupo voltou a ver a ficha.'); }]);
  l.push(['Duplicar ficha', () => { const id = a + Date.now().toString(36); S.ent[id] = { ...structuredClone(e), id, nome: e.nome + ', cópia', camp: '' }; S.fichas.push(id); aviso('Cópia criada em Fichas.'); }]);
  l.push(['Copiar JSON', () => aviso('Ficha copiada em JSON.')], ['Baixar JSON', () => aviso('No site, o arquivo da ficha baixa aqui.')]);
  if (e.camp) l.push(['Remover da campanha', () => confirma(`Tirar ${e.nome} da campanha?`, 'A ficha continua em Fichas, sem campanha.', 'Remover', () => { const c = S.camps[e.camp]; if (c) { c.esq = c.esq.filter(x => x !== a); c.ameacas = c.ameacas.filter(x => x !== a); } e.camp = ''; if (!S.fichas.includes(a)) S.fichas.push(a); aviso('Ficha fora da campanha.'); }), 'x']);
  else l.push(['Pôr numa campanha', () => abre('atribuir', { e: a })]);
  l.push(['Excluir ficha', () => confirma(`Excluir ${e.nome}?`, 'A ficha some para todo mundo e não dá para desfazer.', 'Excluir ficha', () => { S.fichas = S.fichas.filter(x => x !== a); Object.values(S.camps).forEach(c => { c.esq = c.esq.filter(x => x !== a); c.ameacas = c.ameacas.filter(x => x !== a); }); ir('fichas'); aviso('Ficha excluída.'); }), 'x']);
  return l;
}
const agora = () => location.hash.slice(1) || 'entrar';
const aqui = alvo => { const h = agora(); return typeof alvo === 'string' && (h === alvo || (h.startsWith(alvo + '-') && !(alvo === 'ficha' || h === alvo + '-linha'))); };
const Item = ({ i: [t, alvo, x], cls = '' }) => {
  const d = html`<span>${x === 'ao vivo' && html`<${Ponto} />`}${t}</span>${x && x !== 'x' && html`<small class=${x === 'ao vivo' ? 'vit' : ''}>${x}</small>`}`;
  const c = `${cls} ${x === 'x' || t === 'Encerrar sessão' ? 'vit' : ''}`;
  return typeof alvo === 'string' ? html`<${Elo} a=${alvo} class=${c} aria-current=${aqui(alvo) ? 'page' : null}>${d}<//>` : html`<button type="button" class=${c} onClick=${() => { S.mais = false; S.menu = ''; alvo(); up(); }}>${d}</button>`;
};
export const Marca = ({ s = 30 }) => html`<img src=${S.tema === 'claro' ? 'img/logo-agente-escuro.svg' : 'img/logo-agente-claro.svg'} alt="" style=${{ width: s + 'px', height: s + 'px' }} />`;

function Gaveteiro({ camp, ficha, fechado }) {
  const g = gavetas(camp, ficha), at = S.gav.aberta && g.some(x => x.id === S.gav.aberta) ? S.gav.aberta : S.gav.aberta === '-' ? '' : (g.find(x => x.id === 'camp') || g.find(x => x.id === 'ficha') || g[0]).id;
  const abreG = id => up({ gav: { ...S.gav, aberta: at === id ? '-' : id } });
  // recolhido, a gaveta abre ao lado e a barra continua recolhida
  const v = fechado && g.find(x => S.menu === 'gav-' + x.id);
  const cabe = naTela(el => { const h = el.offsetHeight; el.style.top = Math.max(10, Math.min(S.gav.y || 0, innerHeight - h - 10)) + 'px'; });
  if (fechado) return html`<aside class="gav fechado" aria-label="Menu do site" data-menu><${Elo} a="campanhas" class="logo" aria-label="Contratados, início"><${Emblema} /><//>
    ${g.map(x => html`<button type="button" class="gaveta" aria-label=${'Abrir ' + x.t} title=${x.t} aria-expanded=${v === x} onClick=${e => { S.gav.y = e.currentTarget.getBoundingClientRect().top; up({ menu: v === x ? '' : 'gav-' + x.id }); }}><${Ico} n=${x.i} s=${21} /><i class="puxador"></i>${x.ponto && html`<${Ponto} />`}</button>`)}
    <span style="flex: 1"></span><button type="button" class="gaveta mapa" aria-label="Todas as telas da cópia" title="Todas as telas da cópia" onClick=${vai('mapa')}><${Ico} n="mapa" s=${20} /></button><button type="button" class="gaveta nua" aria-label="Abrir o menu" title="Abrir o menu" onClick=${() => up({ menu: '', gav: { ...S.gav, fechado: false, manual: true } })}><${Ico} n="chevron" s=${18} cls="dir" /></button></aside>
    ${v && html`<section class="gaveta voa" key=${v.id} data-menu ref=${cabe} aria-label=${v.t}><h2>${v.t}</h2><nav>${v.its.map(i => html`<${Item} i=${i} />`)}</nav></section>`}`;
  return html`<aside class="gav" aria-label="Menu do site"><${Elo} a="campanhas" class="logo grande"><${Emblema} /><span class="titulo">CONTRATADOS</span><//>
    ${g.map(x => html`<section class="gaveta"><button type="button" aria-expanded=${at === x.id} onClick=${() => abreG(x.id)}><${Ico} n=${x.i} s=${17} /><b>${x.t}</b>${x.ponto && html`<${Ponto} />`}<i class="puxador"></i></button>${at === x.id && html`<nav aria-label=${x.t}>${x.its.map(i => html`<${Item} i=${i} />`)}</nav>`}</section>`)}
    <${Elo} a="mapa" class="mapa" aria-current=${agora() === 'mapa' ? 'page' : null}><${Ico} n="mapa" s=${17} /><span>Todas as telas<small>só existe nesta cópia</small></span><//>
    <div class="pe"><button type="button" class="lk" onClick=${() => abre('ajuda')}>Ajuda</button><button type="button" class="lk m" onClick=${() => up({ gav: { ...S.gav, fechado: true, manual: true } })}>Recolher</button></div></aside>`;
}

// Barra de baixo do celular: cinco lugares, o resto no Mais
function BarraCel({ camp, ficha }) {
  const j = camp === 'linha', c = S.camps[camp];
  const its = !camp || c?.nova ? [['Campanhas', 'casa', 'campanhas'], ['Fichas', 'ficha', 'fichas'], ['Regras', 'documentos', 'regras'], ['Simulação', 'simulacao', 'simulacao']]
    : j ? [['Ficha', 'ficha', 'ficha-lino'], ['Campanha', 'casa', 'linha'], ['Combate', 'combate', 'jogo', vivo(camp)], ['Regras', 'documentos', 'regras']]
      : VENDO ? [['Ficha', 'ficha', 'ficha-' + (S.como || 'vera')], ['Campanha', 'casa', 'comojogador'], ['Combate', 'combate', 'jogo', vivo(camp)], ['Regras', 'documentos', 'regras']]
      : [['Início', 'casa', 'campanhas'], ['Campanha', 'visao-geral', 'campanha'], ['Combate', 'combate', 'cena', vivo(camp)], ['Regras', 'documentos', 'regras']];
  return html`<nav class="bcel" aria-label="Atalhos">${its.map(([t, i, a, v]) => html`<${Elo} a=${a} aria-current=${aqui(a) || (ficha && a === 'fichas') ? 'page' : null}><span><${Ico} n=${i} s=${21} />${v && html`<${Ponto} />`}</span>${t}<//>`)}<button type="button" aria-expanded=${S.mais} onClick=${() => up({ mais: !S.mais })}><span><${Ico} n="menu-acoes" s=${21} /></span>Mais</button></nav>`;
}
const Mais = ({ camp, ficha }) => html`<div class="veu" onClick=${() => up({ mais: false })}></div><div class="mais" role="dialog" aria-label="Mais">${gavetas(camp, ficha).map(g => html`<section class="qd"><header><h2>${g.t}</h2></header><div class="grade2">${g.its.map(i => html`<${Item} i=${i} />`)}${g.id === 'site' && html`<${Item} i=${['Ajuda', () => abre('ajuda')]} />`}</div></section>`)}<${Elo} a="mapa" class="mapa"><${Ico} n="mapa" s=${17} /><span>Todas as telas<small>só existe nesta cópia</small></span><//></div>`;

// camp: campanha em que a tela está; ficha: ficha aberta; cor: cor da ficha, que vale só dentro dela
export function Casca({ camp = '', ficha = '', cor, faixa, topo, children, cheia, vendo = false }) {
  VENDO = vendo;
  const estreita = !S.gav.manual && innerWidth < 1240;
  return html`<div class="casca" style=${tons(S.cor)}>
    ${!S.cel && html`<${Gaveteiro} camp=${camp} ficha=${ficha} fechado=${S.gav.fechado || cheia === 'menu' || estreita} />`}
    <div class="miolo">${faixa}${S.cel && topo}<div class="corpo" style=${cor ? tons(cor) : null}>${children}</div></div>
    ${S.cel && S.mais && html`<${Mais} camp=${camp} ficha=${ficha} />`}${S.cel && html`<${BarraCel} camp=${camp} ficha=${ficha} />`}
  </div>`;
}

// ---------- pasta: abas em cima, folha com a cor em volta
const Canto = ({ dir }) => html`<svg class=${dir ? 'dir' : ''} width="30" height="54" viewBox="0 0 30 54" aria-hidden="true"><path d="M0 54V48C8 48 10 44 11.500 38L14.500 14C16.500 5 21 0 30 0V54Z" fill="currentColor"/></svg>`;
export function Pasta({ abas, at, topo, topoCel, preso, children, larg = 162, rot = 'Partes da tela' }) {
  if (S.cel) return html`${topoCel}<nav class="abas" aria-label=${rot}>${abas.map(([id, t, i, a]) => html`<${Elo} a=${a} aria-current=${id === at ? 'page' : null} ref=${id === at ? naTela(el => { el.parentElement.scrollLeft = Math.max(0, el.offsetLeft - 60); }) : null}>${i && html`<${Ico} n=${i} s=${17} />`}${t}<//>`)}</nav>${preso}<main class="folha">${children}</main>`;
  return html`<div class="pasta"><nav class="orelhas" aria-label=${rot}>${abas.map(([id, t, i, a], k) => html`<${Elo} a=${a} class=${k % 2 ? 'b' : ''} style=${{ flexBasis: Math.max(larg, t.length * 9 + 54) + 'px', flexShrink: (12 / t.length) ** 2 }} aria-current=${id === at ? 'page' : null}><${Canto} /><i></i><${Canto} dir /><span>${i && html`<${Ico} n=${i} s=${17} />`}${t}</span><//>`)}</nav><div class="atras"></div><main class="folha">${topo}<div class="rolavel" key=${at}>${children}</div></main></div>`;
}
// ---------- página simples, sem pasta
export const Pagina = ({ t, sub, acoes, children, cls = '' }) => html`<main class=${'pagina ' + cls}><div class="cab"><div><h1>${t}</h1>${sub && html`<p>${sub}</p>`}</div>${acoes && html`<div class="acoes">${acoes}</div>`}</div>${children}</main>`;
export const TopoCel = ({ volta, voltaT, dir }) => html`<header class="tcel">${volta ? html`<${Elo} a=${volta} class="volta"><${Ico} n="voltar" s=${19} />${voltaT}<//>` : html`<${Elo} a="campanhas" class="logo cel"><${Emblema} /><span class="titulo">CONTRATADOS</span><//>`}${dir || html`<button type="button" class="lk m" onClick=${() => abre('ajuda')}>Ajuda</button>`}</header>`;

// ---------- resultado que aparece por cima quando alguém rola
export function Visor() {
  const r = S.visor; if (!r) return null;
  const alto = r.fica;
  return html`<div class=${'visor ' + (r.critico ? 'cr' : '')} role="status" style=${tons(S.ent[r.de]?.cor || S.cor)}><b class="tot">${r.t}</b><div><p><b>${r.n}${r.ef ? ', dano' : ''}</b> ${r.quem}${r.oculta ? ', só você viu' : ''}</p><p class="dados">${r.dados.slice(0, 8).map((d, k) => html`<span class=${alto == null || alto === k ? 'on' : ''}>${d}</span>`)}<em>${r.formula}</em></p>${(r.critico || r.tipo) && html`<p class="dano">${r.critico ? html`<strong>Crítico</strong>` : ''}${r.ef && r.critico ? ', tudo no máximo' : ''} ${r.tipo ? html`<${Tipo} t=${r.tipo} />` : ''}</p>`}</div><button type="button" class="bt n i" aria-label="Fechar o resultado" onClick=${() => up({ visor: null })}><${Ico} n="fechar" s=${17} /></button>${r.depois && html`<div class="depois">${r.depois(r)}</div>`}</div>`;
}
export const Aviso = () => S.aviso && html`<div class="aviso" role="status"><span>${S.aviso.t}</span>${S.aviso.desfaz && html`<button type="button" class="lk" onClick=${() => { S.aviso.desfaz(); up({ aviso: null }); }}>Desfazer</button>`}</div>`;
