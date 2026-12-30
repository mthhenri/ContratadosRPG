// Tudo o que a cópia guarda enquanto está aberta. Agentes, campanhas e documentos inventados.
import { PROVAS } from './dados/provas.js';
import { HABS } from './dados/c5.js';

const it = (n, q, peso, mods = {}, mais = {}) => ({ n, q, peso, mods, ...mais });
const daProva = p => PROVAS[p].itens.map(i => it(i.nome, i.quantidade, i.peso, {}, { custo: i.custo, vagas: i.vagas }));
const ag = o => ({ cond: [], les: [], trau: [], frag: [], marc: [], pagas: [], usou: [], turno: 0, combos: [], nota: '', cor: '', acesso: 'esquadrao', oculta: false, hist: [], ...o });

const vera = ag({
  id: 'vera', nome: 'Vera Salgado', foto: 'vera', prova: 'CMB-07', cl: 'combatente', ar: 'artilheiro', nv: 7, pre: 24, dono: 'Marina', camp: 'turno', din: 1735, contrato: 'CE-0417-V',
  at: PROVAS['CMB-07'].at, extra: { ener: -5, resistir: 1, ini: 1, inv: 8 }, vida: 61, ener: 27, res: { 'Físico': 8, 'Balístico': 8, 'Explosão': 2, 'Químico': 4, 'Mental': 2 },
  habs: ['Munição Eficiente', 'Pistoleiro', 'Golpe Crítico', 'Ricochete', 'Treinamento Avançado', 'Combater com Duas Armas', 'Evasão', 'Couro Grosso', 'Interferência Calculada', 'Mira Relâmpago'], marc: ['Pistoleiro'],
  itens: [it('Par de pistolas', 1, 3.4, { Akimbo: 1, 'Potência': 2, Calibre: 2, 'Mira Dot': 2, 'Tática': 1 }, { base: 'Pistola', custo: 5500, onde: 'nas mãos', muni: '9mm, 2 cenas', frag: 'Módulo V, Dano Balístico' }), it('Munição 9mm', 2, 2.1, { 'Instável': 2, Perfurante: 2, 'Tóxica': 2, 'Munição Extra': 2 }, { base: '9mm', custo: 800, onde: 'na mochila' }), it('Colete de Kevlar', 1, 4, { Blindada: 2, Hazmat: 2, Antibombas: 1, 'Revestimento Cognitivo': 1, 'Sintonizador Neural': 1 }, { custo: 4500, onde: 'vestido' }), it('Bandagem', 3, 0.2, {}, { custo: 50, onde: 'na mochila' }), it('Mochila Mediana', 1, 0, { 'Camadas Extras': 2, 'Compartimentos Extras': 1 }, { custo: 1650, onde: 'vestida' })],
  atq: [{ n: 'Par de pistolas', como: 'Akimbo, curto', at: 'PON', bonus: 4, base: [[2, 8], [2, 6], [1, 10]], fixo: 24, tipo: 'Balístico', dist: true, notas: ['Ignora 12 de resistência', 'Envenena, DT 23'] }],
  cond: [{ n: 'Sangramento', q: 2, r: 2 }], frag: [{ n: 'Módulo V, Acoplado', t: 'Dano Balístico: +1D10. Está no par de pistolas e tira 5 da Energia máxima.' }],
  pers: 'Meticulosa', persC: 2, persG: 'Preparação', persT: 'Uma vez por cena, ao se preparar antes da confusão, soma +2 no primeiro teste.', orig: 'Segurança de cassino', area: 'Trapaças, câmeras e gente nervosa', cic: 'Conta as saídas de todo lugar em que entra. Quando isso pesa na cena, recupera 1D6 de Energia.',
  hist: ['Trabalhou onze anos no andar das mesas altas. Saiu na noite em que um cliente ganhou de todos sem olhar para as cartas uma vez sequer, e ninguém mais lembrava do rosto dele.', 'A Fundação bateu na porta três dias depois. Ela já estava com a mala pronta.'],
  nota: 'Iolanda mentiu sobre o turno das 22h.\n\nCrachá 0417: três vigias, um número só.\n\nPerguntar para Ada do cheiro no Galpão 3.', combos: [{ n: 'Olhar em volta', f: '2D20 + 7' }, { n: 'Rajada no escuro', f: '3D20 + 11' }],
});
const ada = ag({
  id: 'ada', nome: 'Ada Moura', foto: 'ada', prova: 'SUP-07', cl: 'suporte', ar: 'comandante', nv: 7, pre: 24, dono: 'Jonas', camp: 'turno', din: 2410, contrato: 'CE-0398-A',
  at: PROVAS['SUP-07'].at, extra: { ener: -5, inv: 7, lim: 3 }, vida: 44, ener: 31, res: { 'Físico': 13, 'Balístico': 7 }, les: [{ n: 'Mortal', at: 'VIG', menos: 2, t: 'Costela quebrada na Doca 2. −2 de Vigor até o tratamento.' }],
  habs: ['Comando', 'Análise Tática', 'Marcar Alvo', 'Extrair Potencial', 'Recuar!', 'Incentivo', 'Guarda', 'Inabalável', 'Interferência Calculada'], itens: [it('Submetralhadora', 1, 1.6, { Calibre: 2, 'Mira Dot': 1 }, { onde: 'nas mãos', custo: 2100, muni: '10mm, 3 cenas' }), it('10mm', 1, 1.3, { 'Pólvora Densa': 1, Atordoante: 2 }, { onde: 'na mochila', custo: 480 }), it('Escudo Médio', 1, 5, { Akimbo: 1, Blindada: 2 }, { onde: 'nas mãos', custo: 3000 }), it('Colete Tático', 1, 2, { Blindada: 2 }, { onde: 'vestido', custo: 2000 }), it('Mochila Pequena', 1, 0, { 'Compartimentos Extras': 2 }, { onde: 'vestida', custo: 900 })],
  atq: [{ n: 'Submetralhadora', como: 'curto', at: 'PON', bonus: 2, base: [[3, 6]], fixo: 3, tipo: 'Balístico', dist: true, notas: ['Atordoa, DT 31, 1 turno'] }], frag: [{ n: 'Módulo V, Na carne', t: 'Sustento de Energia: +3 no limite de gasto. Tira 5 da Energia máxima.' }],
  pers: 'Teimosa', persC: 1, persG: 'Preparação', persT: 'Ao repetir um teste que acabou de falhar, soma +2.', orig: 'Controladora de tráfego aéreo', area: 'Rádio, mapas e decisões rápidas', cic: 'Não dorme com luz piscando.', hist: ['Perdeu um avião do radar por quarenta minutos. Quando voltou, o piloto falou com ela pelo nome da avó.'],
});
const bras = ag({
  id: 'bras', nome: 'Brás Quintela', foto: 'bras', prova: 'BES-07', cl: 'combatente', ar: 'bes', nv: 7, pre: 24, dono: 'Lívia', camp: 'turno', din: 320, contrato: 'CE-0402-B', cor: '#d9a441',
  at: PROVAS['BES-07'].at, extra: { ener: -1, vida: 3 }, vida: 38, ener: 18, res: { 'Físico': 3, 'Balístico': 3, 'Explosão': 4, 'Químico': 4 },
  habs: ['Musculatura de Impacto', 'Dilacerar', 'Regeneração', 'Carapaça Excessiva', 'Salto Bestial', 'Arremesso Brutal', 'Golpe Crítico', 'Esforço Extra', 'Golpe Certeiro'], itens: [it('Motosserra', 1, 4.6, { 'Faz Parte': 2, Pesada: 2, 'Reforçada': 2, Letal: 2 }, { onde: 'nas mãos', custo: 5500, muni: 'Gasolina, 2 cenas' }), it('Gasolina', 2, 1, {}, { onde: 'na mochila', custo: 100 }), it('Colete de Kevlar', 1, 2.8, { Hazmat: 2, Antibombas: 2 }, { onde: 'vestido', custo: 3000 })],
  atq: [{ n: 'Motosserra', como: 'corpo a corpo', at: 'LUT', bonus: 0, base: [[2, 10], [2, 8]], fixo: 22, tipo: 'Físico', notas: ['Sangramento, DT 29'] }], frag: [{ n: 'Módulo VII, Na carne', t: 'Vitalidade: +3 de Vida. Forma natural.' }],
  pers: 'Leal', persC: 2, persG: 'Livre', persT: 'Quando um aliado cai, +1 dado no próximo ataque.', orig: 'Sem origem', area: 'Experimento', cic: 'O corpo lembra de coisas que ele não viveu.', hist: ['Saiu do tanque com o nome já escolhido. Ninguém contou para ele de quem era.'],
});
const teo = ag({
  id: 'teo', nome: 'Téo Ramires', foto: 'teo', prova: 'ESP-07', cl: 'especialista', ar: 'engenheiro', nv: 7, pre: 24, dono: 'Caco', camp: 'turno', din: 95, contrato: 'CE-0411-T',
  at: PROVAS['ESP-07'].at, extra: { inv: 6 }, vida: 0, ener: 36, res: { 'Físico': 1, 'Explosão': 2 }, morrendo: { t: 2, dt: 10 },
  habs: ['Modificação Improvisada', 'Paiol', 'Reforço', 'Explosivo Caseiro', 'Sobrecarregar', 'Física Aplicada', 'Mãos Rápidas', 'Golpe Crítico', 'Sombra'], itens: [it('Fuzil de Assalto', 1, 3.2, { Furtiva: 2, Silenciada: 1, Calibre: 2, 'Mira Laser': 1 }, { onde: 'no chão', custo: 4000, muni: '5.56mm, 1 cena' }), it('Granada de Fragmentação', 3, 1.3, { Potente: 2, Detonante: 2, 'Estilhaços': 2, 'Aerodinâmica': 2 }, { onde: 'na mochila', custo: 2500 }), it('Kit de Reparo', 1, 1, {}, { onde: 'na mochila', custo: 350 }), it('Colete Leve', 1, 0.9, { Camuflada: 1, Antibombas: 1 }, { onde: 'vestido', custo: 1500 }), it('Mochila Mediana', 1, 0, { 'Compartimento Operacional': 2 }, { onde: 'vestida', custo: 1350 })],
  atq: [{ n: 'Fuzil de Assalto', como: 'médio', at: 'PON', mais: 1, bonus: 0, base: [[3, 8]], fixo: 8, tipo: 'Balístico', dist: true, notas: ['Eletrifica, DT 31'] }, { n: 'Granada de Fragmentação', como: 'médio, raio de 3 m', at: 'PON', bonus: 2, base: [[5, 12]], fixo: 36, tipo: 'Explosão', dist: true, notas: ['Metade vira perfuração'] }],
  pers: 'Curioso', persC: 2, persG: 'Preparação', persT: 'Ao mexer em algo que não conhece, +1 dado em Intelecto.', orig: 'Técnico de elevador', area: 'Cabos, polias e poços escuros', cic: 'Nunca aperta o último botão.', hist: ['O elevador parou num andar que o prédio não tinha. Ele consertou e desceu.'],
});
const lino = ag({
  id: 'lino', nome: 'Lino Tavares', foto: 'lino', cl: 'especialista', ar: 'assassino', nv: 3, pre: 13, dono: 'Nina', camp: 'linha', din: 1480, contrato: 'CE-0455-L', cor: '#3bb9b3',
  at: { DES: 5, FOR: 1, LUT: 2, PON: 4, VIG: 3, INT: 2, MED: 1, SEN: 3, SOC: 0, VON: 2 }, vida: 29, ener: 31, res: { 'Físico': 2 },
  habs: ['Instinto Assassino', 'Sombra', 'Gatuno', 'Predador Invisível', 'Golpe Crítico', 'Evasão'], itens: [it('Pistola', 1, 1.6, { 'Mira Dot': 1, Silenciada: 1, Calibre: 1 }, { onde: 'na mão', custo: 2000, muni: '9mm, 3 cenas' }), it('Leve', 1, 1, {}, { ap: 'Faca de vidraceiro', onde: 'no bolso', custo: 500 }), it('9mm', 2, 0.5, {}, { onde: 'na mochila', custo: 100 }), it('Lockpick', 1, 0.1, {}, { onde: 'no bolso', custo: 50 }), it('Bandagem', 2, 0.2, {}, { onde: 'na mochila', custo: 50 }), it('Colete Leve', 1, 0.5, {}, { onde: 'vestido', custo: 500 })],
  pers: 'Quieto', persC: 1, persG: 'Preparação', persT: 'Se ninguém o ouviu nesta cena, +2 no primeiro teste de Destreza.', orig: 'Vidraceiro', area: 'Janelas, altura e casas vazias', cic: 'Evita o próprio reflexo.', hist: ['Trocou a vitrine da estação da Linha 9 quatro vezes no mesmo mês. Sempre quebrada por dentro.'],
  nota: 'A composição das 23h40 tem um vagão a mais.\n\nO homem do vagão 7 não pisca.', combos: [{ n: 'Subir pela janela', f: '3D20 + 3' }],
});
const dora = ag({
  id: 'dora', nome: 'Dora Nunes', foto: '', cl: 'suporte', ar: 'diplomata', nv: 1, pre: 3, dono: 'Nina', camp: '', din: 640, contrato: 'CE-0460-D',
  at: { DES: 1, FOR: 1, LUT: 1, PON: 1, VIG: 1, INT: 3, MED: 1, SEN: 2, SOC: 3, VON: 3 }, vida: 45, ener: 19, res: {}, habs: ['Tom Certo', 'Carta na Mesa', 'Lábia', 'Guarda'],
  itens: [it('Acessório de Combate', 1, 0.5, {}, { ap: 'Soco inglês', onde: 'no bolso', custo: 250 }), it('Rádio Comunicador', 1, 0.5, {}, { onde: 'na mochila', custo: 100 })], pers: 'Paciente', persC: 2, persG: 'Preparação', persT: 'Espera um turno sem agir e soma +2 no próximo teste social.', orig: 'Oficial de justiça', area: 'Portas fechadas e más notícias', cic: 'Sabe quando alguém está em casa.', hist: [],
});

// ---------- ameaças
const colecionador = {
  id: 'colecionador', tipo: 'criatura', nome: 'O Colecionador', foto: 'colecionador', reg: 'PED-0417', camp: 'turno', nv: 7, efe: 4, ten: 'Padrão', vd: 30, porte: 'Médio', comp: 'Caçadora', cadencia: 'Dupla', origem: 'Original',
  at: { DES: 6, FOR: 5, LUT: 6, PON: 1, VIG: 5, INT: 4, MED: 0, SEN: 5, SOC: 4, VON: 2 }, vida: 516, max: 820, def: 26, desl: 'Terrestre 10 m, Sobrenatural 6 m', reg5: '5% da Vida por rodada enquanto ninguém olha para ele',
  res: { 'Físico': 8, 'Balístico': 4, 'Explosão': 0, 'Químico': 6, 'Mental': 0, 'Dano': 2 }, fraq: 'Fogo, 17 a mais em cada golpe', cond: [{ n: 'Envenenado', q: 1, r: 1 }],
  atq: [{ n: 'Garra', como: 'corpo a corpo', nd: 4, b: 10, base: [[4, 8]], fixo: 28, tipo: 'Físico', notas: ['Contra-ataca uma vez por rodada'] }, { n: 'Agarrar o rosto', como: 'corpo a corpo', nd: 4, b: 9, base: [[2, 8]], fixo: 16, tipo: 'Físico', notas: ['Força DT 22 ou Imobilizado'] }],
  habs: [{ n: 'Rosto emprestado', tp: 'Passiva', t: 'Usa o rosto e a voz de quem já tocou. Sentidos contra DT 24 para notar que as piscadas não batem.' }, { n: 'Troca', tp: 'Ativa', t: 'Quem está Agarrado perde o rosto por uma cena: ninguém do grupo reconhece essa pessoa.' }, { n: 'Coleção', tp: 'Gatilho', t: 'Ao cair para menos da metade da Vida, larga um rosto antigo. Um vigia desaparecido aparece vivo, e ataca.' }],
  quem: [['Conceito', 'Uma coisa que coleciona rostos e usa um por turno.'], ['Gancho', 'Os três vigias bateram o ponto depois de mortos, com o mesmo crachá.'], ['Motivação', 'Quer ser lembrado por alguém.'], ['Tema de horror', 'Identidade roubada'], ['Natureza', 'Carne que lembra']], rev: { 'Rosto emprestado': true }, acesso: 'mestre',
};
const npc = (o) => ({ tipo: 'npc', camp: 'turno', cond: [], res: {}, habs: [], rev: {}, acesso: 'mestre', ...o });
const iolanda = npc({
  id: 'iolanda', nome: 'Iolanda Reis', foto: 'iolanda', nv: 1, cat: 'Civil', func: 'Chefe do pátio', coop: 1, vida: 27, max: 27, def: 11, dt: 13, bom: 'Social', at: { DES: 1, FOR: 1, LUT: 1, PON: 1, VIG: 1, INT: 2, MED: 1, SEN: 2, SOC: 3, VON: 2 },
  atq: [{ n: 'Empurrão', como: 'corpo a corpo', nd: 1, b: 1, base: [[2, 6]], fixo: 1, tipo: 'Físico', notas: ['Impacto'] }], quem: [['Quer', 'Que ninguém pergunte pela escala das 22h.'], ['Medo', 'O rádio chamar o nome dela.'], ['Segredo', 'Assinou o ponto dos três vigias.'], ['Jeito', 'Fala olhando para a porta.']], equip: ['Rádio Comunicador', 'Molho de chaves', 'Crachá 0101'],
});
const vigia = npc({
  id: 'vigia', nome: 'Vigia do pátio', foto: 'vigia', nv: 4, cat: 'Operativo', func: 'Vigia trocado', coop: -1, vida: 52, max: 70, ener: 6, enerMax: 6, def: 16, dt: 18, bom: 'Pontaria', at: { DES: 2, FOR: 2, LUT: 2, PON: 2, VIG: 2, INT: 1, MED: 1, SEN: 2, SOC: 1, VON: 2 }, res: { 'Físico': 3, 'Balístico': 3, 'Dano': 0 },
  atq: [{ n: 'Lanterna', como: 'corpo a corpo', nd: 2, b: 5, base: [[3, 6]], fixo: 20, tipo: 'Físico', notas: ['Impacto'] }, { n: 'Chamar pelo rádio', como: 'gasta a ação', notas: ['Chega outro vigia em 2 rodadas'] }], habs: [{ n: 'Socorro', tp: 'Ativa', t: 'Uma vez por cena, com a ação padrão, recupera 35 de Vida.' }],
  quem: [['Quer', 'Bater o ponto na hora certa.'], ['Medo', 'Nenhum. É isso que assusta.'], ['Segredo', 'Não pisca.'], ['Jeito', 'Repete a última palavra que ouviu.']], equip: ['Lanterna Tática', 'Rádio Comunicador', 'Pistola'],
});

const f = (quem, foto, n, t, dadosR, mais = {}) => ({ quem, foto, n, t, dados: dadosR, camp: 'turno', hora: 'há pouco', ...mais });
export const MESTRES = { turno: 'Nina', linha: 'Otávio' };

export const S = {
  aba: 0, tema: 'escuro', pontos: false, cor: '#d53030', cel: false, menu: '', jan: null, mais: false, aviso: null, visor: null, oculta: false, gav: { fechado: false, aberta: '' }, contato: 'turno',
  conta: { nome: 'Nina', login: 'nina' },
  ent: { vera, ada, bras, teo, lino, dora, colecionador, iolanda, vigia },
  fichas: ['lino', 'dora', 'colecionador', 'iolanda', 'vigia'],
  camps: {
    turno: { id: 'turno', nome: 'Turno da Noite', papel: 'mestre', quando: 'mexida hoje', missao: 'Três vigias sumiram do pátio de cargas em uma semana, e os três bateram o ponto no dia seguinte. Descobrir quem está usando o rosto deles.', resto: 'O pátio troca de turno às 22h. Depois disso ninguém entra até as 6h, e a última câmera boa é a do Galpão 3.', convite: 'TN4-K92', assistir: 'TN4-V38', situacao: 'missao', esq: ['vera', 'ada', 'bras', 'teo'], ameacas: ['colecionador', 'iolanda', 'vigia'],
      membros: [['Nina', 'Mestre', ''], ['Marina', 'Jogador', 'Vera Salgado'], ['Jonas', 'Jogador', 'Ada Moura'], ['Lívia', 'Jogador', 'Brás Quintela'], ['Caco', 'Jogador', 'Téo Ramires'], ['Rafa', 'Espectador', '']] },
    linha: { id: 'linha', nome: 'Linha 9', papel: 'jogador', quando: 'há 4 dias', missao: 'A composição das 23h40 chega vazia todo dia. As câmeras mostram que ela sai cheia.', resto: 'Embarcar na estação Vila Cândida, contar os passageiros e descer antes do fim da linha. Ninguém sabe onde é o fim da linha.', convite: 'LN9-B07', assistir: 'LN9-V11', situacao: 'missao', esq: ['lino', 'sara', 'icaro'], ameacas: [], membros: [['Otávio', 'Mestre', ''], ['Nina', 'Jogador', 'Lino Tavares'], ['Bia', 'Jogador', 'Sara Lemos'], ['Rui', 'Jogador', 'Ícaro Prado']] },
  },
  inv: {
    turno: [['Bandagem', 'Medicinal, cura 2D6 de Vida', 6, 0.2], ['9mm', 'Munição de pistola, dura 3 cenas', 4, 0.5], ['Rádio Comunicador', 'Operacional', 4, 0.5], ['Crachá 0417', 'Personalizado, abre o pátio', 1, 0]],
    linha: [['Bandagem', 'Medicinal, cura 2D6 de Vida', 3, 0.2], ['Lanterna', 'Operacional', 2, 0.5], ['Bilhete perfurado', 'Personalizado, com a data de amanhã', 1, 0]],
  },
  invReg: ['Marina pegou 2 Bandagens, ontem, 22h14', 'Você pôs o Crachá 0417, ontem, 21h50', 'Lívia devolveu 1 Rádio Comunicador, há 6 dias'],
  cenas: [
    { id: 'galpao', nome: 'Galpão 3', tipo: 'Combate', est: 'viva', docs: ['escala', 'cracha'], nota: 'O Colecionador espera em cima da ponte rolante. Se alguém chamar um nome, ele responde.' },
    { id: 'sala', nome: 'Sala do vigia', tipo: 'Investigação', est: 'planejada', docs: ['ponto'], nota: 'Monitores ligados, café quente, ninguém. A câmera 7 mostra a própria sala, com alguém sentado na cadeira.', dts: [['Achar a fita trocada', 'Sentidos', 18], ['Ler o livro de ponto', 'Intelecto', 15], ['Sentir o cheiro de cola', 'Medicina', 21]] },
    { id: 'tunel', nome: 'Túnel de serviço', tipo: 'Perseguição', est: 'planejada', docs: [], nota: 'Se ele fugir do galpão, foge por aqui. Seis passos até a saída, uma escolha a cada dois.', dts: [['Manter o passo', 'Destreza', 18], ['Pular a grade', 'Força', 21]] },
    { id: 'portaria', nome: 'Portaria', tipo: 'Investigação', est: 'encerrada', docs: [], nota: 'Três crachás iguais no mesmo dia.' },
    { id: 'doca', nome: 'Doca 2', tipo: 'Combate', est: 'encerrada', docs: [], nota: 'Quatro rodadas. Ada saiu com uma lesão Mortal.' },
    { id: 'refeitorio', nome: 'Refeitório', tipo: 'Furtiva', est: 'encerrada', docs: [], nota: 'Passaram sem ser vistos, menos Brás.' },
  ],
  luta: { rodada: 3, vez: 0, gasto: 0, alvo: '', dano: '47', tipo: 'Balístico', cond: 'Sangramento', itens: [{ e: 'vera', ini: [24], b: '4, 6, 3, 5, 2 e 4' }, { e: 'colecionador', ini: [19, 8] }, { e: 'avulso', ini: [17] }, { e: 'ada', ini: [15] }, { e: 'bras', ini: [11] }, { e: 'teo', ini: [9] }] },
  trem: { rodada: 2, vez: 1, gasto: 0, pronta: true, itens: [{ e: 'sara', ini: 14 }, { e: 'lino', ini: 13 }, { e: 'passageiro', ini: 9 }, { e: 'icaro', ini: 6 }] },
  feed: [
    f('Vera Salgado', 'vera', 'Par de pistolas', 47, [3, 2, 4, 1, 3], { ef: true, dano: 47, tipo: 'Balístico', de: 'vera' }), f('Vera Salgado', 'vera', 'Par de pistolas', 26, [15, 4, 9, 2], { de: 'vera' }), f('O Colecionador', 'colecionador', 'Garra', 44, [5, 3, 6, 2], { ef: true, dano: 44, tipo: 'Físico', oculta: true, de: 'colecionador' }), f('O Colecionador', 'colecionador', 'Garra', 29, [19, 11, 8, 3], { oculta: true, de: 'colecionador' }), f('Ada Moura', 'ada', 'Sentidos', 19, [12, 5], { de: 'ada' }),
    f('Brás Quintela', 'bras', 'Motosserra', 58, [10, 10, 8, 8], { ef: true, critico: true, dano: 58, tipo: 'Físico', de: 'bras' }), f('Brás Quintela', 'bras', 'Motosserra', 27, [20, 14, 6], { critico: true, de: 'bras' }), f('Téo Ramires', 'teo', 'Vigor, Morrendo', 11, [4, 2], { de: 'teo' }), f('Vera Salgado', 'vera', 'Iniciativa', 24, [4, 6, 3, 5, 2, 4], { de: 'vera' }),
    f('Lino Tavares', 'lino', 'Destreza', 21, [18, 7, 3], { camp: 'linha', de: 'lino' }), f('Sara Lemos', '', 'Medicina', 14, [11, 6], { camp: 'linha' }), f('Ícaro Prado', '', 'Luta', 9, [6], { camp: 'linha' }),
  ],
};
// Quem só aparece dentro de uma cena
S.ent.avulso = { ...vigia, id: 'avulso', cond: [], vida: 41, avulso: true };
S.ent.sara = ag({ id: 'sara', nome: 'Sara Lemos', foto: '', cl: 'suporte', ar: 'paramédico', nv: 3, pre: 13, dono: 'Bia', camp: 'linha', din: 0, at: { DES: 2, FOR: 1, LUT: 1, PON: 2, VIG: 3, INT: 2, MED: 5, SEN: 3, SOC: 1, VON: 3 }, vida: 58, ener: 14, res: { 'Físico': 2 }, habs: ['Curandeiro', 'Estancar', 'Guarda'], itens: [it('Pistola', 1, 1), it('Kit Médico', 1, 2)] });
S.ent.icaro = ag({ id: 'icaro', nome: 'Ícaro Prado', foto: '', cl: 'combatente', ar: 'vanguarda', nv: 3, pre: 13, dono: 'Rui', camp: 'linha', din: 0, at: { DES: 1, FOR: 4, LUT: 4, PON: 1, VIG: 4, INT: 1, MED: 1, SEN: 2, SOC: 1, VON: 2 }, vida: 33, ener: 14, res: { 'Físico': 5, 'Balístico': 3 }, habs: ['Tanque', 'Muralha', 'Contra-ataque'], itens: [it('Pesada', 1, 5, {}, { ap: 'Marreta de trilho' })] });
S.ent.passageiro = { id: 'passageiro', tipo: 'criatura', nome: 'O homem do vagão 7', foto: 'colecionador', camp: 'linha', nv: 3, vida: 96, max: 260, def: 21, at: { DES: 4, FOR: 4, LUT: 4, PON: 0, VIG: 3, INT: 1, MED: 0, SEN: 4, SOC: 0, VON: 2 }, res: {}, cond: [{ n: 'Exposto', q: 1, r: 1 }], atq: [], habs: [], rev: {} };

// ---------- material da campanha
S.docs = [
  { id: 'escala', nome: 'Escala do pátio', tipo: 'texto', pasta: 'Pistas', aberto: true, quando: 'revelado hoje', corpo: 'PÁTIO DE CARGAS, SEMANA 19\n\nSegunda, 22h às 6h: Sálvio\nTerça, 22h às 6h: Damião\nQuarta, 22h às 6h: Ruben\nQuinta, 22h às 6h: Sálvio\n\nObservação à caneta: Sálvio faltou desde domingo. Quem bateu o ponto?' },
  { id: 'cracha', nome: 'Foto do crachá 0417', tipo: 'imagem', pasta: 'Pistas', aberto: true, quando: 'revelado há 6 dias', img: 'vigia', corpo: 'O número é o mesmo nos três crachás. A foto, não.' },
  { id: 'ponto', nome: 'Livro de ponto', tipo: 'texto', pasta: 'Pistas', aberto: false, quando: 'só o Mestre', corpo: 'As três assinaturas saíram da mesma mão. A tinta da última ainda está úmida.' },
  { id: 'planta', nome: 'Planta do Galpão 3', tipo: 'imagem', pasta: 'Lugares', aberto: true, quando: 'revelado há 13 dias', planta: true, corpo: 'Ponte rolante, dois portões e um alçapão que não está na planta oficial.' },
  { id: 'fita', nome: 'Transcrição da câmera 7', tipo: 'texto', pasta: 'Lugares', aberto: false, quando: 'só o Mestre', corpo: '02h14. Um homem entra na sala do vigia.\n02h15. O mesmo homem entra na sala do vigia.\n02h16. Os dois se sentam.' },
  { id: 'iolanda', nome: 'Depoimento de Iolanda', tipo: 'texto', pasta: 'Pessoas', aberto: true, quando: 'revelado há 6 dias', corpo: 'Eu não vi nada. Eu assino o que me mandam assinar. O turno das 22h é o turno das 22h.' },
  { id: 'rosto', nome: 'Rosto na ponte rolante', tipo: 'imagem', pasta: 'Pessoas', aberto: false, quando: 'só o Mestre', img: 'colecionador', corpo: 'Tirada pela câmera do Galpão 3. Ele está olhando para a lente.' },
];
S.docs.push(
  { camp: 'linha', id: 'horario', nome: 'Horário da Linha 9', tipo: 'texto', pasta: 'Achados', aberto: true, quando: 'achado há 4 dias', corpo: '22h50, Vila Cândida\n23h15, Vila Cândida\n23h40, Vila Cândida\n\nA última linha foi escrita à mão, por cima de outra coisa.' },
  { camp: 'linha', id: 'vagao', nome: 'O sétimo vagão', tipo: 'imagem', pasta: 'Achados', aberto: true, vagao: true, quando: 'achado há 4 dias', corpo: 'A composição tem seis vagões no papel. Na plataforma, sete. O sétimo não tem número, e tem alguém sentado bem no meio.' },
  { camp: 'linha', id: 'bilhete', nome: 'Bilhete perfurado', tipo: 'texto', pasta: 'Achados', aberto: true, quando: 'achado há 11 dias', corpo: 'Ida simples. Data de amanhã. No verso, a lápis: não sente.' },
);
S.pastas = ['Pistas', 'Lugares', 'Pessoas'];
S.cal = { hoje: 14, mes: 'Maio de 1998', vista: '', ev: [
  { d: 5, n: 'Sálvio some', cor: '#8b929b', t: 'Último ponto verdadeiro: 22h03.' }, { d: 7, n: 'Damião some', cor: '#8b929b' }, { d: 9, n: 'Ruben some', cor: '#8b929b' }, { d: 11, n: 'O esquadrão chega ao pátio', cor: '#4c8dd0', dur: 2, t: 'Briefing com Iolanda, primeira noite na portaria.', docs: ['iolanda'] },
  { d: 13, n: 'Confusão na Doca 2', cor: '#d53030', t: 'Ada sai ferida.' }, { d: 14, n: 'Noite do Galpão 3', cor: '#d53030', t: 'A sessão de hoje.', docs: ['planta', 'escala'] }, { d: 17, n: 'Caminhão sem placa', cor: '#d9a441', oculto: true, dur: 2, t: 'Leva o que sobrar da coleção. Os jogadores não veem.' }, { d: 22, n: 'Auditoria da Fundação', cor: '#4a9d6b', t: 'Se ninguém resolver até aqui, a Classe D resolve.' }] };
S.quadro = { z: 0.86, x: 24, y: 20, ferramenta: '', liga: null, cat: '', itens: [
  { id: 1, tp: 'nota', x: 60, y: 80, w: 220, t: 'Três vigias, um crachá', c: 'Sálvio, Damião e Ruben. Todos com o 0417.', cat: 'Pista' }, { id: 2, tp: 'doc', x: 460, y: 60, w: 190, doc: 'cracha', cat: 'Pista' }, { id: 3, tp: 'nota', x: 800, y: 90, w: 230, t: 'Iolanda assinou o ponto', c: 'Ela diz que mandaram. Quem mandou?', cat: 'Pessoa' },
  { id: 4, tp: 'doc', x: 450, y: 390, w: 210, doc: 'planta', cat: 'Lugar' }, { id: 5, tp: 'pagina', x: 70, y: 410, w: 230, t: 'Os três vigias', c: 'Página do caderno, mexida hoje às 14h10.', cat: 'Pista' }, { id: 6, tp: 'nota', x: 810, y: 410, w: 230, t: 'O cheiro de cola', c: 'Ada sentiu no Galpão 3 e na Doca 2.', cat: 'Dúvida' },
], fios: [{ a: 1, b: 2, r: 'mesmo número' }, { a: 3, b: 2, r: 'assinou?', duvida: true }, { a: 5, b: 4 }, { a: 6, b: 4, r: 'aqui também' }], zonas: [{ x: 40, y: 20, w: 1020, h: 300, t: 'O que sabemos' }, { x: 40, y: 350, w: 1020, h: 270, t: 'Galpão 3' }], tempo: [['5', 'Sálvio some'], ['7', 'Damião some'], ['9', 'Ruben some'], ['13', 'Doca 2'], ['14', 'Galpão 3']] };
S.caderno = { aberta: 1, filtro: 'Minhas', busca: '', pags: [
  { id: 1, t: 'Os três vigias', de: 'Minhas', quando: 'hoje, 14h10', c: '# O que o grupo já sabe\nOs três somem numa terça, numa quinta e num sábado.\n\n# O que ainda não sabe\n- Iolanda assinou os três pontos.\n- A cola do Galpão 3 é pele.\n- O quarto rosto é o de alguém da mesa.' }, { id: 2, t: 'Frases do Colecionador', de: 'Minhas', quando: 'ontem', c: '- "Você me conhece."\n- "Esse aqui já foi meu."\n- "Eu lembro de você melhor do que você."' },
  { id: 3, t: 'Combinados do grupo', de: 'Esquadrão', quando: 'há 6 dias', c: '# Antes de entrar\nNinguém responde quando chamarem pelo nome.\n\n# Se separar\nVolta para a portaria e espera 10 minutos.' }, { id: 4, t: 'Caderno da Vera', de: 'Jogadores', autor: 'Marina', quando: 'hoje, 20h02', c: 'Iolanda mentiu sobre o turno das 22h.\n\nPerguntar para Ada do cheiro.' },
] };
S.cadernoLinha = { aberta: 11, filtro: 'Minhas', busca: '', pags: [
  { id: 11, t: 'O vagão a mais', de: 'Minhas', quando: 'há 4 dias', c: '# O que eu vi\nA composição das 23h40 tem sete vagões. No papel são seis.\n\n# Para conferir\n- O homem do meio não pisca.\n- O vidro do sétimo está quebrado por dentro.' }, { id: 12, t: 'Vitrines', de: 'Minhas', quando: 'há 11 dias', c: 'Quatro trocas no mesmo mês. Sempre a mesma vitrine.' },
  { id: 13, t: 'Combinados da plataforma', de: 'Esquadrão', quando: 'há 4 dias', c: 'Ninguém senta.\n\nSe o trem parar entre estações, conta os vagões de novo.' },
] };
S.usuarios = [['Nina', 'nina', 'Administrador', 2, 'agora'], ['Marina', 'marina', 'Usuário', 1, 'agora'], ['Jonas', 'jonas', 'Usuário', 1, 'agora'], ['Lívia', 'livia', 'Usuário', 1, 'agora'], ['Caco', 'caco', 'Usuário', 1, 'há 20 minutos'], ['Otávio', 'otavio', 'Usuário', 1, 'há 4 dias'], ['Rafa', 'rafa', 'Usuário', 0, 'há 2 meses']].map(([n, login, tipo, camps, visto], id) => ({ id, n, login, tipo, camps, visto }));
export const TODAS_HABS = HABS;
