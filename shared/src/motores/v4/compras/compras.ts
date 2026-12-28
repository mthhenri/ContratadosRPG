import { FragmentoTipoEnum, ItemCategoriaEnum, ModificacaoEfeitoTipoEnum } from '../../../enums';
import { elevarDado } from '../descanso';
import { obterPatente } from '../patente';
import { CATALOGO_ITENS, ItemCatalogo } from './catalogo.dados';
import {
  CUSTO_EMPILHAMENTO_AMPLIFICADOR,
  CUSTO_MODIFICACAO,
  CUSTO_MODIFICACAO_PADRAO,
  CUSTO_PRIMEIRO_AMPLIFICADOR,
  LIMITES_MODIFICACAO,
  ModificacaoDados,
  MODIFICACOES,
  MULTIPLICADOR_LIMITE_AMPLIFICADOR,
  PENALIDADE_VONTADE_POR_EMPILHAMENTO,
  PESO_MODIFICACAO_PADRAO,
} from './compras.dados';
import {
  BonusArmazenamentoInterpretarDto,
  CarrinhoItemDto,
  ComprasModificacaoContarDto,
  ConflitoModificacaoDto,
  ConflitoModificacaoVerificarDto,
  CustoAmplificadorCalcularDto,
  LimiteModificacoesDto,
  LimiteModificacoesObterDto,
  ModificacaoEfeitoDto,
  ModificacaoItemDto,
  MunicaoContagemDto,
  ResumoComprasCalcularDto,
  ResumoComprasDto,
  StatItemCalcularDto,
  StatItemDto,
  SubInventarioDto,
  TotaisCarrinhoCalcularDto,
  TotaisCarrinhoDto,
} from './compras.dtos';

/** Cria a contagem cheia de uma munição conhecida; Construtor-Munição dura uma cena. */
export function criarContagemMunicao(item: CarrinhoItemDto): MunicaoContagemDto | null {
  if (item.categoria === ItemCategoriaEnum.FRAGMENTO_CONSTRUTOR && item.categoriaEmprestada === ItemCategoriaEnum.MUNICOES) {
    return { atual: 1, maxima: 1, unidade: 'CENA' };
  }
  if (item.categoria !== ItemCategoriaEnum.MUNICOES) {
    return null;
  }
  const duracao = resolverDadosItem(item)?.duracaoMunicao;
  return duracao ? { atual: duracao.maxima, ...duracao } : null;
}

/** Aplica um delta ao saldo atual, sempre limitado ao intervalo persistível. */
export function alterarContagemMunicao(contagem: MunicaoContagemDto, delta: number): MunicaoContagemDto {
  return { ...contagem, atual: Math.min(contagem.maxima, Math.max(0, contagem.atual + delta)) };
}

/**
 * Motor de regras da aba compras (m1-05): funções puras de limite por patente,
 * custo e peso de modificação, conflitos, stat computado de item, custo de
 * amplificador e totais do carrinho. Migradas de
 * `contratados-calculadora/src/script.js` e conferidas contra
 * docs/core/sistema-v4.1.3.md — "Equipamentos", "Prestígio e Patentes" e
 * "Amplificadores". Em conflito, o documento vence (proibição #27). Reusa
 * `obterPatente` (m1-03) para Prestígio → patente e `elevarDado` (m1-04) para a
 * escada de dados de dano.
 */

/**
 * Limite de modificações da patente correspondente ao Prestígio: empilhamentos
 * por modificação e modificações por item. Reusa `obterPatente` (m1-03) para não
 * duplicar as faixas de Prestígio. Espelha `getPatenteMod` do site antigo.
 *
 * Fonte: docs/core/sistema-v4.1.3.md — "Prestígio e Patentes" (tabela "Limite de
 * Modificações").
 */
export function obterLimiteModificacoes(dto: LimiteModificacoesObterDto): LimiteModificacoesDto {
  const patente = obterPatente({ prestigio: dto.prestigio }).patente;
  const limite = LIMITES_MODIFICACAO[patente];
  return {
    patente,
    maxEmpilhamentos: limite.maxEmpilhamentos,
    maxModificacoes: limite.maxModificacoes,
  };
}

/**
 * Extrai o número do texto de bônus de um armazenamento (ex.: `"+6 inv."` → 6,
 * `"+4,5 inv."` → 4.5). Texto ausente ou sem número devolve 0. Espelha
 * `parseStorageBonus` do site antigo (vírgula decimal do pt-BR vira ponto).
 */
export function interpretarBonusArmazenamento(dto: BonusArmazenamentoInterpretarDto): number {
  if (!dto.texto) {
    return 0;
  }
  const numero = dto.texto.match(/([\d,]+)/);
  return numero ? parseFloat(numero[1].replace(',', '.')) : 0;
}

/**
 * Bônus de inventário concedido por **este** item de Armazenamento vestido: bônus base do
 * catálogo (ou do item custom, via `resolverDadosItem`) + "Compartimentos Extras" (+1/stack) +
 * efeitos `INVENTARIO` das mods custom. Reusado por `calcularTotaisCarrinho` (soma no total do
 * inventário principal) e por `listarSubInventarios` (m3-44 — a mesma conta vira a **capacidade**
 * do sub-inventário próprio de Pochete/Bolso de Corpo, em vez de somar no pool principal).
 *
 * "Camadas Extras" **não entra aqui** (doc — tabela de Armazenamento: "+1 de resistência à Físico
 * e Balístico" por stack) — ela soma resistência (`resistencia.ts`), nunca inventário. Antes desta
 * correção o motor somava `empilhamentos × 0,5` de inventário por engano.
 */
export function calcularBonusArmazenamentoItem(item: CarrinhoItemDto): number {
  const itemCatalogo = resolverDadosItem(item);
  let slots = interpretarBonusArmazenamento({ texto: itemCatalogo?.bonus });
  item.modificacoes.forEach((modificacao) => {
    if (modificacao.nome === 'Compartimentos Extras') {
      slots += modificacao.empilhamentos;
    }
    (modificacao.efeitos ?? []).forEach((efeito) => {
      if (efeito.tipo === ModificacaoEfeitoTipoEnum.INVENTARIO) {
        slots += (efeito.valor ?? 0) * modificacao.empilhamentos;
      }
    });
  });
  return slots;
}

/**
 * Texto legível de um efeito de modificação custom (para o chip da mod), no mesmo
 * estilo da coluna de efeito das tabelas do catálogo. Não computa nada — é
 * formatação de dado (as somas ao stat ficam em `calcularStatItem`). `plural`
 * evita repetir a regrinha de "s" em cada caso.
 */
export function descreverEfeitoModificacao(efeito: ModificacaoEfeitoDto): string {
  const valor = efeito.valor ?? 0;
  const plural = (quantidade: number, singular: string, muitos: string): string =>
    Math.abs(quantidade) === 1 ? singular : muitos;
  const comSinal = (numero: number): string => (numero >= 0 ? `+${numero}` : `${numero}`);
  const tipoEntre = efeito.tipoDano ? ` [${efeito.tipoDano}]` : '';
  switch (efeito.tipo) {
    case ModificacaoEfeitoTipoEnum.DANO_FIXO:
      return `+${valor} de dano`;
    case ModificacaoEfeitoTipoEnum.DANO_DADOS:
      return `+${valor}D${efeito.faces ?? 0} [${efeito.tipoDano || 'Físico'}]`;
    case ModificacaoEfeitoTipoEnum.DANO_DADOS_BASE:
      return `+${valor} ${plural(valor, 'dado', 'dados')} de dano`;
    case ModificacaoEfeitoTipoEnum.ELEVAR_DADO:
      return `+${valor} ${plural(valor, 'tipo', 'tipos')} de dado`;
    case ModificacaoEfeitoTipoEnum.PERFURACAO:
      return `ignora ${valor} de resist.${tipoEntre}`;
    case ModificacaoEfeitoTipoEnum.BONUS_TESTE:
      return efeito.variante === 'FIXO'
        ? `+${valor} nos testes`
        : `+${valor} ${plural(valor, 'dado', 'dados')} nos testes`;
    case ModificacaoEfeitoTipoEnum.EFEITO:
      return efeito.variante === 'FIXO'
        ? `+${valor} no efeito`
        : `+${valor} ${plural(valor, 'dado', 'dados')} de efeito`;
    case ModificacaoEfeitoTipoEnum.RESISTENCIA:
      return `${comSinal(valor)} de resist.${tipoEntre || ' (todas)'}`;
    case ModificacaoEfeitoTipoEnum.DEFESA:
      return `+${valor} em ${efeito.variante || 'Defesa'}`;
    case ModificacaoEfeitoTipoEnum.ALCANCE:
      return `+${valor} ${plural(valor, 'nível', 'níveis')} de alcance`;
    case ModificacaoEfeitoTipoEnum.RAIO:
      return `+${valor}m de raio`;
    case ModificacaoEfeitoTipoEnum.DURACAO:
      return `+${valor} ${plural(valor, 'turno', 'turnos')} de duração`;
    case ModificacaoEfeitoTipoEnum.CONDICAO: {
      const duracao = efeito.duracaoTurnos ? ` por ${efeito.duracaoTurnos}t` : '';
      const dt = efeito.atributoDt ? ` (DT ${efeito.atributoDt})` : '';
      return `aplica ${efeito.condicao || 'condição'}${duracao}${dt}`;
    }
    case ModificacaoEfeitoTipoEnum.INVENTARIO:
      return `+${valor} de inventário`;
    default:
      return '';
  }
}

/**
 * Junta os efeitos de uma modificação custom em uma linha (` · ` entre eles), para a UI — já
 * multiplicados por `escala` (nº de compras, mesma régua de `contarComprasModificacao`), pra
 * mostrar o **total** aplicado no item, não o valor unitário digitado por stack no formulário de
 * mod custom. Mesmo raciocínio de `escalarDescricaoCatalogoPorCompras` para o catálogo — `valor`
 * de cada efeito é sempre "por stack" (é como `calcularStatItem`/`calcularBonusArmazenamentoItem`
 * já o multiplicam por `modificacao.empilhamentos` ao aplicar de verdade).
 */
export function descreverEfeitosModificacao(
  efeitos: readonly ModificacaoEfeitoDto[] | undefined,
  escala = 1,
): string {
  return (efeitos ?? [])
    .map((efeito) => descreverEfeitoModificacao(escala === 1 ? efeito : { ...efeito, valor: (efeito.valor ?? 0) * escala }))
    .filter((texto) => texto.length > 0)
    .join(' · ');
}

const MARCADOR_ESCALAVEL = /\s*(?:\bpor stack\b|\/stack\b|\bpor compra\b)/i;

/** `1,5` → `1,5`; `2` (de `2,0`) → `2` — formatação PT-BR sem casa decimal supérflua. */
function formatarNumeroEscalado(valor: number): string {
  return Number.isInteger(valor) ? `${valor}` : valor.toFixed(1).replace('.', ',');
}

/**
 * Descrições de catálogo com **dois** valores "por stack" na mesma frase (ex.: Sangramento —
 * "+2 DT/+1t por stack") ou peso decimal encadeado com outro bônus (ex.: Pesada — "+0,5
 * peso/stack") são ambíguas para a regra textual genérica abaixo (que só escala quando há um
 * único número). Em vez de devolver o texto sem escalar nesses casos, esta tabela escreve à mão o
 * total das poucas modificações do catálogo (`compras.dados.ts`) que caem nessa situação — cada
 * entrada é validada contra o texto original (`textoOriginal`) e só se aplica se a descrição do
 * catálogo ainda for exatamente aquela; se o catálogo mudar o texto, cai de volta pro algoritmo
 * genérico em vez de mostrar um total obsoleto.
 */
const ESCALAS_MANUAIS: Record<string, { textoOriginal: string; formatar: (compras: number) => string }> = {
  Pesada: {
    textoOriginal: '+1 tipo de dado (máx D10), +0,5 peso/stack',
    formatar: (c) => `+${c} tipo${c === 1 ? '' : 's'} de dado (máx D10), +${formatarNumeroEscalado(0.5 * c)} de peso`,
  },
  Sangramento: {
    textoOriginal: 'Causa Sangramento 2t (DT Força). +2 DT/+1t por stack',
    formatar: (c) => `Causa Sangramento 2t (DT Força). +${2 * c} DT/+${c}t`,
  },
  Venenosa: {
    textoOriginal: 'Causa Envenenado 2t (DT Força). +2 DT/+1t por stack',
    formatar: (c) => `Causa Envenenado 2t (DT Força). +${2 * c} DT/+${c}t`,
  },
  Tática: {
    textoOriginal: 'Saque livre. Extras: +1 dado no 1º turno/stack',
    formatar: (c) => `Saque livre. Extras: +${c} dado${c === 1 ? '' : 's'} no 1º turno`,
  },
  Aerodinâmica: {
    textoOriginal: '+1 nível de alcance. Extras: +2 no teste/stack',
    formatar: (c) => `+1 nível de alcance. Extras: +${2 * c} no teste`,
  },
  Posicionável: {
    textoOriginal: 'Instalável e ativável remotamente a 30m (Sentidos DT Intelecto para perceber). Extras: +2 DT e +5m/stack',
    formatar: (c) =>
      `Instalável e ativável remotamente a 30m (Sentidos DT Intelecto para perceber). Extras: +${2 * c} DT e +${5 * c}m`,
  },
  Estabilizador: {
    textoOriginal: 'Concede Ataque Duplo (+1E). Extras: −1E/stack',
    formatar: (c) => `Concede Ataque Duplo (+1E). Extras: −${c}E`,
  },
  Incendiária: {
    textoOriginal: '+1D6 [Químico] + 50% Em Chamas. Extras: +1 dado +2 DT/stack',
    formatar: (c) => `+1D6 [Químico] + 50% Em Chamas. Extras: +${c} dado${c === 1 ? '' : 's'} +${2 * c} DT`,
  },
  'Ponta Oca': {
    textoOriginal: '+1D6 [Físico] + 50% Sangramento. Extras: +1 dado +2 DT/stack',
    formatar: (c) => `+1D6 [Físico] + 50% Sangramento. Extras: +${c} dado${c === 1 ? '' : 's'} +${2 * c} DT`,
  },
  Blindada: {
    textoOriginal: '+2 na resist. principal, +0,5 peso/stack',
    formatar: (c) => `+${2 * c} na resist. principal, +${formatarNumeroEscalado(0.5 * c)} peso`,
  },
  Camuflada: {
    textoOriginal: '−1 peso (mín. 1), −1 resist. por stack',
    formatar: (c) => `−${c} peso (mín. 1), −${c} resist.`,
  },
  Combativo: {
    textoOriginal:
      '(Apenas escudos) Usa o escudo como arma CaC. Dano: (Peso)D3+FOR [Físico] máx 5 dados. Sem resist. ao atacar. +1 dado/stack extra',
    formatar: (c) =>
      `(Apenas escudos) Usa o escudo como arma CaC. Dano: (Peso)D3+FOR [Físico] máx 5 dados. Sem resist. ao atacar. +${c} dado${c === 1 ? '' : 's'} extra`,
  },
  Espinhos: {
    textoOriginal: '1D6+VIG [Físico] ao atacante. +1 dado/stack',
    formatar: (c) => `1D6+VIG [Físico] ao atacante. +${c} dado${c === 1 ? '' : 's'}`,
  },
  Impacto: {
    textoOriginal: 'Atordoar 1E (DT Força). +2 DT/stack extra',
    formatar: (c) => `Atordoar 1E (DT Força). +${2 * c} DT extra`,
  },
};

/**
 * Escala a descrição estática de uma modificação de **catálogo** (`ModificacaoDados.descricao`,
 * escrita "por stack") pelo número de compras já feitas, devolvendo o **total** em vez do valor
 * unitário — ex.: "+2 nos testes de ataque por stack" com 5 compras vira "+10 nos testes de
 * ataque". Usa `compras` (não o empilhamento bruto): mesma régua de `contarComprasModificacao`
 * (a 1ª compra não dobra o bônus).
 *
 * Modificações com dois valores "por stack" na mesma frase usam `ESCALAS_MANUAIS` (só quando o
 * texto do catálogo bate exatamente com o esperado). Fora essa lista, só escala quando a
 * descrição tem **exatamente um** número (uma notação de dado como `1D6` conta como um só) em
 * todo o texto — o resto volta sem alteração, para nunca exibir um total errado.
 */
export function escalarDescricaoCatalogoPorCompras(nome: string, descricao: string, compras: number): string {
  if (compras <= 1) {
    return descricao;
  }
  const manual = ESCALAS_MANUAIS[nome];
  if (manual && manual.textoOriginal === descricao) {
    return manual.formatar(compras);
  }
  const tokens = descricao.match(/\d+[dD]\d+|\d+/g) ?? [];
  if (tokens.length !== 1 || !MARCADOR_ESCALAVEL.test(descricao)) {
    return descricao;
  }
  const dado = tokens[0].match(/^(\d+)[dD](\d+)$/);
  const comTotal = descricao.replace(new RegExp(`([+\\-−]?)${tokens[0]}`), (_match, sinal: string) => {
    if (dado) {
      const [, quantidade, faces] = dado;
      return `${sinal}${parseInt(quantidade, 10) * compras}D${faces}`;
    }
    return `${sinal}${parseInt(tokens[0], 10) * compras}`;
  });
  return comTotal.replace(MARCADOR_ESCALAVEL, '').trim();
}

/**
 * Dados de catálogo (nome/custo/peso + stats) de um item do carrinho. Item do **catálogo** resolve
 * pela tabela (`CATALOGO_ITENS`, por nome); item **custom** (fora do catálogo — inclusive fragmentos)
 * usa os **stats embutidos no próprio item** (`dano`/`informacao`/`resistencia`/`bonus`/
 * `categoriaEmprestada`), fazendo o item inventado calcular seu stat **de verdade** como um do
 * catálogo. `null` quando não há dados de catálogo nem stats no item.
 */
export function resolverDadosItem(item: CarrinhoItemDto): ItemCatalogo | null {
  const doCatalogo = CATALOGO_ITENS[item.categoria]?.find((catalogo) => catalogo.nome === item.nome);
  if (doCatalogo) {
    return doCatalogo;
  }
  if (item.dano || item.informacao || item.resistencia || item.bonus || item.categoriaEmprestada) {
    return {
      nome: item.nome,
      custo: item.custo,
      peso: item.peso,
      dano: item.dano,
      informacao: item.informacao,
      resistencia: item.resistencia,
      bonus: item.bonus,
      descricao: item.descricao,
      categoriaEmprestada: item.categoriaEmprestada,
    };
  }
  return null;
}

/**
 * Se o item é um **escudo** (dentro da categoria `PROTECOES`, que mistura escudos
 * e coletes/armaduras). Só escudos aceitam as modificações "Apenas para escudos"
 * (Combativo, Arremesso). A distinção vem do catálogo (`ehEscudo`); item custom
 * não é escudo (o formulário de item não declara escudo). Fonte:
 * docs/core/sistema-v4.1.3.md — Proteções.
 */
export function ehEscudo(item: CarrinhoItemDto): boolean {
  const doCatalogo = CATALOGO_ITENS[item.categoria]?.find((catalogo) => catalogo.nome === item.nome);
  return doCatalogo?.ehEscudo === true;
}

/**
 * Categoria de modificações "emprestada" a um item: exóticos com a modificação
 * "Faz Parte" passam a aceitar as modificações da categoria indicada no catálogo
 * (`categoriaEmprestada`); escudos (proteções) com "Combativo" aceitam as de
 * Corpo a Corpo. Item **custom** (exótico ou Fragmento Construtor) que declara a
 * `categoriaEmprestada` no próprio item **se encaixa direto** naquela categoria
 * (ex.: manopla exótica que recebe mods de Corpo a Corpo; fragmento construtor que
 * tomou a forma de uma arma). Sem empréstimo, devolve `null`.
 */
export function obterCategoriaEmprestada(item: CarrinhoItemDto): ItemCategoriaEnum | null {
  // Item custom fora do catálogo que declara em qual categoria se encaixa: vale direto.
  const doCatalogo = CATALOGO_ITENS[item.categoria]?.find((catalogo) => catalogo.nome === item.nome);
  if (!doCatalogo && item.categoriaEmprestada) {
    return item.categoriaEmprestada;
  }
  if (item.categoria === ItemCategoriaEnum.EXOTICOS) {
    const temFazParte = item.modificacoes.some((modificacao) => modificacao.nome === 'Faz Parte');
    if (!temFazParte) {
      return null;
    }
    const itemCatalogo = CATALOGO_ITENS[ItemCategoriaEnum.EXOTICOS].find((catalogo) => catalogo.nome === item.nome);
    return itemCatalogo?.categoriaEmprestada ?? null;
  }
  // "Combativo" é uma mod exclusiva de escudo: só escudo empresta as mods de Corpo a Corpo.
  if (item.categoria === ItemCategoriaEnum.PROTECOES && ehEscudo(item)) {
    if (item.modificacoes.some((modificacao) => modificacao.nome === 'Combativo')) {
      return ItemCategoriaEnum.CORPO_A_CORPO;
    }
  }
  return null;
}

/**
 * Modificações de uma categoria aplicáveis a **este** item: as da categoria, menos
 * as "Apenas para escudos" (Combativo, Arremesso) quando o item não é escudo — as
 * demais categorias não têm mods de escudo, então esse filtro só recorta `PROTECOES`.
 * Quando `categoria` é a **própria** categoria do item e o catálogo restringe
 * `modificacoesPermitidas` (m3-44 — ex.: Bolso de Corpo só aceita "Bolso Tático"), o resultado
 * também é recortado por nome; mods de categoria **emprestada** (Faz Parte/Combativo) nunca são
 * restringidas por essa lista — ela é sobre o item receptor, não sobre a categoria doada.
 */
export function listarModificacoesCategoria(
  item: CarrinhoItemDto,
  categoria: ItemCategoriaEnum,
): readonly ModificacaoDados[] {
  const modificacoes = MODIFICACOES[categoria] ?? [];
  const semExclusivaEscudo = ehEscudo(item)
    ? modificacoes
    : modificacoes.filter((modificacao) => !modificacao.apenasEscudos);
  if (categoria !== item.categoria) {
    return semExclusivaEscudo;
  }
  const permitidas = resolverDadosItem(item)?.modificacoesPermitidas;
  return permitidas ? semExclusivaEscudo.filter((modificacao) => permitidas.includes(modificacao.nome)) : semExclusivaEscudo;
}

/**
 * Modificações disponíveis para um item: as da própria categoria mais as da
 * categoria emprestada (via "Faz Parte" / "Combativo"), quando houver — já sem as
 * mods "Apenas para escudos" quando o item não é escudo. Espelha `getAllModDefs`
 * do site antigo.
 */
export function listarModificacoesDisponiveis(item: CarrinhoItemDto): readonly ModificacaoDados[] {
  const base = listarModificacoesCategoria(item, item.categoria);
  const categoriaEmprestada = obterCategoriaEmprestada(item);
  if (!categoriaEmprestada) {
    return base;
  }
  return [...base, ...listarModificacoesCategoria(item, categoriaEmprestada)];
}

/**
 * Quantas compras uma modificação representa: a 1ª compra concede
 * `empilhamentosIniciais` por um único custo; cada empilhamento além disso conta
 * como mais uma compra. Espelha `getModPurchases` do site antigo.
 *
 * Fonte: docs/core/sistema-v4.1.3.md — "Empilhamento" (a mod com N níveis
 * iniciais custa uma modificação, mas ocupa N espaços do limite).
 */
export function contarComprasModificacao(dto: ComprasModificacaoContarDto): number {
  const definicao = listarModificacoesDisponiveis(dto.item).find((modificacao) => modificacao.nome === dto.modificacao);
  const empilhamentosIniciais = definicao ? definicao.empilhamentosIniciais : 1;
  return Math.max(1, dto.empilhamentos - empilhamentosIniciais + 1);
}

/**
 * Peso somado por empilhamento de uma modificação num item: o `peso` próprio da
 * modificação quando definido, senão o `PESO_MODIFICACAO_PADRAO` (+0,2). Espelha
 * `getModPeso` do site antigo. Um Fragmento Construtor nunca pesa por modificação (doc — "⬦
 * Construtor": "podem receber modificações como sua arma base... sem acréscimo de peso padrão das
 * modificações", `m3-65`). Uma modificação de origem Fragmento **Potencializador** acoplado também
 * nunca pesa — o fragmento avulso pesava sozinho no inventário; ao acoplar (`origemFragmento`) ele
 * deixa de existir como item próprio e vira só uma modificação no alvo, então cobrar o peso padrão
 * de mod (+0,2) em cima disso duplicaria/inventaria um peso que a doc não prevê ("⬥ Acoplamento").
 * Uma mod sem correspondência no catálogo (custom) usa `pesoCustom` quando declarado — a exceção
 * "salvo indicação contrária em sua descrição" da regra (m3-76); uma mod do catálogo real sempre usa
 * o peso do catálogo, ignorando `pesoCustom` mesmo se vier preenchido.
 */
export function obterPesoModificacao(dto: ModificacaoItemDto): number {
  if (dto.item.categoria === ItemCategoriaEnum.FRAGMENTO_CONSTRUTOR) {
    return 0;
  }
  if (dto.origemFragmento?.tipo === FragmentoTipoEnum.POTENCIALIZADOR) {
    return 0;
  }
  const definicao = listarModificacoesDisponiveis(dto.item).find((modificacao) => modificacao.nome === dto.modificacao);
  if (!definicao && dto.pesoCustom !== undefined) {
    return dto.pesoCustom;
  }
  return definicao && definicao.peso !== undefined ? definicao.peso : PESO_MODIFICACAO_PADRAO;
}

/**
 * Custo por empilhamento de uma modificação num item. Modificações emprestadas
 * (via "Faz Parte" / "Combativo") custam o preço da categoria de origem; as
 * demais, o preço da categoria do item (ou o `CUSTO_MODIFICACAO_PADRAO`).
 * Espelha `getModCusto` do site antigo. Um Fragmento Construtor custa o **dobro** por modificação
 * (doc — "⬦ Construtor": "podem receber modificações como sua arma base, com o dobro do custo",
 * `m3-65`).
 *
 * Fonte: docs/core/sistema-v4.1.3.md — "$ 750 por modificação" (exceções:
 * Explosivos/Munições $ 250, Armazenamento $ 300).
 */
export function obterCustoModificacao(dto: ModificacaoItemDto): number {
  const categoriaEmprestada = obterCategoriaEmprestada(dto.item);
  let custo = CUSTO_MODIFICACAO[dto.item.categoria] ?? CUSTO_MODIFICACAO_PADRAO;
  if (categoriaEmprestada) {
    const emprestada = (MODIFICACOES[categoriaEmprestada] ?? []).some((modificacao) => modificacao.nome === dto.modificacao);
    if (emprestada) {
      custo = CUSTO_MODIFICACAO[categoriaEmprestada] ?? CUSTO_MODIFICACAO_PADRAO;
    }
  }
  return dto.item.categoria === ItemCategoriaEnum.FRAGMENTO_CONSTRUTOR ? custo * 2 : custo;
}

/**
 * Verifica se uma modificação candidata conflita com as já aplicadas a um item,
 * nas duas direções: modificações ativas que a bloqueiam (`bloqueadaPor`) e
 * modificações ativas que ela bloquearia (`bloqueia`). `bloqueada` é `true` se
 * houver conflito em qualquer direção. Espelha a checagem de `bloqueia` de
 * `addMod`/`renderModSection` do site antigo.
 *
 * Fonte: docs/core/sistema-v4.1.3.md — coluna "Bloqueia" das tabelas de modificação.
 */
export function verificarConflitoModificacao(dto: ConflitoModificacaoVerificarDto): ConflitoModificacaoDto {
  const definicoes = listarModificacoesDisponiveis(dto.item);
  const nomesAtivos = dto.item.modificacoes.map((modificacao) => modificacao.nome);

  const bloqueadaPor = nomesAtivos.filter((nomeAtivo) => {
    const definicaoAtiva = definicoes.find((modificacao) => modificacao.nome === nomeAtivo);
    return definicaoAtiva ? definicaoAtiva.bloqueia.includes(dto.modificacao) : false;
  });

  const definicaoCandidata = definicoes.find((modificacao) => modificacao.nome === dto.modificacao);
  const bloqueia = definicaoCandidata
    ? definicaoCandidata.bloqueia.filter((nomeBloqueado) => nomesAtivos.includes(nomeBloqueado))
    : [];

  return {
    bloqueada: bloqueadaPor.length > 0 || bloqueia.length > 0,
    bloqueadaPor,
    bloqueia,
  };
}

/** Um grupo de dados de dano do mesmo tipo (ex.: todos os `[Físico]`), acumulados para exibição num único colchete. */
interface GrupoDano {
  readonly tipo: string;
  readonly dados: string[];
}

/** Um dado de dano extra concedido por modificação (quantidade × faces, de um tipo de dano). */
interface DadoExtra {
  readonly quantidade: number;
  readonly faces: number;
  readonly tipo: string;
}

/** Uma entrada de resistência já interpretada: valor + o(s) tipo(s) de dano que ela cobre. */
export interface EntradaResistencia {
  readonly valor: number;
  readonly tipos: string;
}

/**
 * Interpreta a notação de resistência base de um item (ex.: `"14 [Físico], 3 [Balístico]"`) em
 * entradas `{valor, tipos}` — extraído de `calcularStatItem` (m3-36) pra ser reusado por
 * `shared/regras/agente/resistencia.ts` (agregação da aba Combate) sem duplicar o regex. Texto fora
 * do padrão `N [Tipo]` é descartado por entrada (não lança).
 */
export function interpretarNotacaoResistencia(texto: string): readonly EntradaResistencia[] {
  return texto
    .split(',')
    .map((parte) => {
      const casada = parte.trim().match(/^(\d+)\s*\[([^\]]+)\]$/);
      return casada ? { valor: parseInt(casada[1], 10), tipos: casada[2] } : null;
    })
    .filter((entrada): entrada is EntradaResistencia => entrada !== null);
}

/**
 * Níveis de alcance de arma/explosivo, em ordem crescente (docs/core/sistema-v4.1.3.md —
 * "Tipos de Alcance"). "Corpo a Corpo" (armas CaC) fica fora: as modificações que sobem alcance
 * (`Alcance`, `Aerodinâmica`) só existem para Armas de Fogo e Explosivos.
 */
const NIVEIS_ALCANCE = ['Curto', 'Médio', 'Longo', 'Longínquo'] as const;

/**
 * Sobe o nível de alcance no início de `informacao` (ex.: `"Curto · Mun: 10mm"` → `"Médio · Mun:
 * 10mm"`) em `passos` degraus, sem passar de Longínquo. Devolve o texto inalterado se não começar
 * com um nível reconhecido.
 */
function elevarNivelAlcanceInformacao(informacao: string, passos: number): string {
  if (passos <= 0) return informacao;
  const casado = informacao.match(/^(Curto|Médio|Longo|Longínquo)\b/);
  if (!casado) return informacao;
  const indiceAtual = NIVEIS_ALCANCE.indexOf(casado[1] as (typeof NIVEIS_ALCANCE)[number]);
  const indiceNovo = Math.min(indiceAtual + passos, NIVEIS_ALCANCE.length - 1);
  return NIVEIS_ALCANCE[indiceNovo] + informacao.slice(casado[1].length);
}

/**
 * Stat computado de um item com as modificações aplicadas: dano (armas), resistência (proteções e,
 * quando aplicável, armazenamento — m3-43), bônus de Esquiva/Bloqueio/Defesa (proteções — m3-43,
 * mods "Flexível"/"Resistente" e efeito custom `DEFESA`) ou bônus de inventário (armazenamento).
 * Reusa `elevarDado` (m1-04) para o degrau de dado da modificação Pesada. Devolve `null` quando não
 * há stat computável. Espelha `computeItemStat` do site antigo — as notações de jogo saem sem
 * ícone/rótulo (isso é UI, m1-10).
 *
 * Fonte: docs/core/sistema-v4.1.3.md — tabelas de item e efeitos de modificação.
 */
export function calcularStatItem(dto: StatItemCalcularDto): StatItemDto | null {
  const item = dto.item;
  const itemCatalogo = resolverDadosItem(item);
  if (!itemCatalogo) {
    return null;
  }

  const empilhamentos: Record<string, number> = {};
  item.modificacoes.forEach((modificacao) => {
    empilhamentos[modificacao.nome] = modificacao.empilhamentos;
  });
  const empilhamentosDe = (nome: string): number => empilhamentos[nome] ?? 0;
  /**
   * Nº de compras de uma modificação do catálogo (1ª compra + extras) — mesma contagem de
   * `contarComprasModificacao` (custo/peso), usada aqui para escalar o **efeito**: uma mod que já
   * nasce com vários níveis (■■, ex. Flexível/Resistente/Potente) não dobra o bônus por isso — a 1ª
   * compra vale 1 aplicação do efeito, e só os níveis pagos **depois** dela reaplicam. 0 quando a
   * mod não está presente no item.
   */
  const comprasDe = (nome: string): number =>
    empilhamentosDe(nome) > 0 ? contarComprasModificacao({ item, modificacao: nome, empilhamentos: empilhamentosDe(nome) }) : 0;

  // ── DANO ──────────────────────────────────────────────────────────────────
  if (itemCatalogo.dano) {
    const base = itemCatalogo.dano;
    const partes = base.match(/^(\d+)D(\d+)(.*?)\s*\[([^\]]+)\]$/);
    if (!partes) {
      // Notação fora do padrão `NdM ... [Tipo]` (ex.: "1D3~1D6+Corpo", "— (fumaça)"): devolve o dano base.
      return { dano: base, informacao: itemCatalogo.informacao };
    }
    let quantidade = parseInt(partes[1], 10);
    let faces = parseInt(partes[2], 10);
    const modificadorAtributo = partes[3].trim();
    const tipo = partes[4];
    const extras: DadoExtra[] = [];
    let fixo = 0;

    if (item.categoria === ItemCategoriaEnum.CORPO_A_CORPO) {
      const facesBase = faces;
      // Pesada: os 3 empilhamentos iniciais valem 1 degrau; cada extra sobe mais 1 (limite D10).
      if (empilhamentosDe('Pesada') > 0) {
        faces = elevarDado({ faces, passos: 1 + Math.max(0, empilhamentosDe('Pesada') - 3), limite: 10 });
      }
      // Reforçada soma dados do tipo BASE da arma (não do dado já elevado pela Pesada).
      if (empilhamentosDe('Reforçada') > 0) {
        if (faces === facesBase) {
          quantidade += empilhamentosDe('Reforçada');
        } else {
          extras.push({ quantidade: empilhamentosDe('Reforçada'), faces: facesBase, tipo });
        }
      }
      if (empilhamentosDe('Letal') > 0) fixo += empilhamentosDe('Letal') * 2;
      if (empilhamentosDe('Explosiva') > 0) extras.push({ quantidade: empilhamentosDe('Explosiva'), faces: 4, tipo: 'Explosão' });
      if (empilhamentosDe('Fervente') > 0) extras.push({ quantidade: empilhamentosDe('Fervente'), faces: 4, tipo: 'Químico' });
      if (empilhamentosDe('Plasma') > 0) extras.push({ quantidade: empilhamentosDe('Plasma'), faces: 6, tipo: 'Químico' });
    } else if (item.categoria === ItemCategoriaEnum.ARMAS_DE_FOGO) {
      if (empilhamentosDe('Potência') > 0) fixo += empilhamentosDe('Potência') * 2;
      if (empilhamentosDe('Explosiva') > 0) extras.push({ quantidade: empilhamentosDe('Explosiva'), faces: 6, tipo: 'Explosão' });
      if (empilhamentosDe('Plasma') > 0) extras.push({ quantidade: empilhamentosDe('Plasma'), faces: 8, tipo: 'Químico' });
    } else if (item.categoria === ItemCategoriaEnum.EXOTICOS) {
      if (empilhamentosDe('Vibrante') > 0) extras.push({ quantidade: empilhamentosDe('Vibrante'), faces: 8, tipo: 'Físico' });
      if (empilhamentosDe('Flamejante') > 0) extras.push({ quantidade: empilhamentosDe('Flamejante'), faces: 8, tipo: 'Químico' });
      if (empilhamentosDe('Antimatéria') > 0) extras.push({ quantidade: empilhamentosDe('Antimatéria'), faces, tipo: 'Explosão' });
    } else if (item.categoria === ItemCategoriaEnum.EXPLOSIVOS) {
      if (empilhamentosDe('Potente') > 0) quantidade += comprasDe('Potente') * 2;
    }

    // Efeitos mecânicos das modificações CUSTOM que mexem no dano (independe da categoria),
    // escalando com os empilhamentos: faz uma mod inventada "funcionar de verdade" no dano.
    // Perfuração/condição/alcance/etc. são descritivos (chip da mod), como no catálogo.
    item.modificacoes.forEach((modificacao) => {
      (modificacao.efeitos ?? []).forEach((efeito) => {
        const escala = (efeito.valor ?? 0) * modificacao.empilhamentos;
        switch (efeito.tipo) {
          case ModificacaoEfeitoTipoEnum.DANO_FIXO:
            fixo += escala;
            break;
          case ModificacaoEfeitoTipoEnum.DANO_DADOS:
            if (escala > 0 && (efeito.faces ?? 0) > 0) {
              extras.push({ quantidade: escala, faces: efeito.faces as number, tipo: efeito.tipoDano || tipo });
            }
            break;
          case ModificacaoEfeitoTipoEnum.DANO_DADOS_BASE:
            if (escala > 0) quantidade += escala;
            break;
          case ModificacaoEfeitoTipoEnum.ELEVAR_DADO:
            if (escala > 0) faces = elevarDado({ faces, passos: escala, limite: 12 });
            break;
          default:
            break;
        }
      });
    });

    // Agrupa os dados por tipo de dano: o grupo do tipo base carrega o modificador de atributo e o fixo.
    const grupos: GrupoDano[] = [];
    const obterGrupo = (tipoDano: string): GrupoDano => {
      let grupo = grupos.find((atual) => atual.tipo === tipoDano);
      if (!grupo) {
        grupo = { tipo: tipoDano, dados: [] };
        grupos.push(grupo);
      }
      return grupo;
    };
    obterGrupo(tipo).dados.push(`${quantidade}D${faces}`);
    extras.forEach((extra) => obterGrupo(extra.tipo).dados.push(`${extra.quantidade}D${extra.faces}`));

    const fixoTexto = fixo > 0 ? `+${fixo}` : '';
    const notacao = grupos
      .map((grupo) => `${grupo.dados.join('+')}${grupo.tipo === tipo ? modificadorAtributo + fixoTexto : ''} [${grupo.tipo}]`)
      .join(' + ');

    let informacao = itemCatalogo.informacao ?? '';
    if (item.categoria === ItemCategoriaEnum.ARMAS_DE_FOGO && empilhamentosDe('Plasma') > 0) {
      informacao = informacao.replace(/Mun:[^·\n]+/, 'Mun: Células de Plasma');
    }
    // Alcance (Armas de Fogo) e Aerodinâmica (Explosivos): a 1ª compra sobe +1 nível de alcance;
    // empilhamentos extras de Aerodinâmica só somam ao teste (descritivo, ver comentário acima).
    if (item.categoria === ItemCategoriaEnum.ARMAS_DE_FOGO && empilhamentosDe('Alcance') > 0) {
      informacao = elevarNivelAlcanceInformacao(informacao, 1);
    }
    if (item.categoria === ItemCategoriaEnum.EXPLOSIVOS && empilhamentosDe('Aerodinâmica') > 0) {
      informacao = elevarNivelAlcanceInformacao(informacao, 1);
    }
    return { dano: notacao, informacao: informacao || undefined };
  }

  // ── RESISTÊNCIA (Proteções e Armazenamento — m3-43: um item de armazenamento pode ter
  // resistência embutida, ex. Mochila Kevlar, ou por mod "Camadas Extras", independente de ter
  // resistência de catálogo; Fragmento Construtor forma Proteção — m3-69: mesmo padrão do bloco de
  // DANO logo acima, que já roda pra qualquer categoria com `itemCatalogo.dano` — sem isto, a
  // Resistência da Base escolhida no catálogo nunca se fundia com o bônus fixo do módulo, ficando
  // stat computado `null` mesmo com os dois valores certos nos dados) ─────────────────────────────
  let statResistencia: string | undefined;
  if (
    item.categoria === ItemCategoriaEnum.PROTECOES ||
    item.categoria === ItemCategoriaEnum.ARMAZENAMENTO ||
    item.categoria === ItemCategoriaEnum.FRAGMENTO_CONSTRUTOR
  ) {
    const entradas = itemCatalogo.resistencia
      ? interpretarNotacaoResistencia(itemCatalogo.resistencia).map((entrada) => ({ ...entrada }))
      : [];

    const obterOuAdicionar = (tipo: string): { valor: number; tipos: string } => {
      let entrada = entradas.find((atual) => atual.tipos === tipo || atual.tipos.includes(tipo));
      if (!entrada) {
        entrada = { valor: 0, tipos: tipo };
        entradas.push(entrada);
      }
      return entrada;
    };

    if (item.categoria === ItemCategoriaEnum.PROTECOES && entradas.length > 0) {
      if (empilhamentosDe('Blindada') > 0) entradas.forEach((entrada) => (entrada.valor += empilhamentosDe('Blindada') * 2));
      if (empilhamentosDe('Reforçada') > 0) entradas.forEach((entrada) => (entrada.valor += empilhamentosDe('Reforçada')));
      if (empilhamentosDe('Camuflada') > 0) entradas.forEach((entrada) => (entrada.valor = Math.max(0, entrada.valor - empilhamentosDe('Camuflada'))));
      if (empilhamentosDe('Hazmat') > 0) obterOuAdicionar('Químico').valor += empilhamentosDe('Hazmat') * 2;
      if (empilhamentosDe('Antibombas') > 0) obterOuAdicionar('Explosão').valor += empilhamentosDe('Antibombas') * 2;
    }
    if (item.categoria === ItemCategoriaEnum.ARMAZENAMENTO && empilhamentosDe('Camadas Extras') > 0) {
      obterOuAdicionar('Físico').valor += empilhamentosDe('Camadas Extras');
      obterOuAdicionar('Balístico').valor += empilhamentosDe('Camadas Extras');
    }

    // Efeitos RESISTENCIA das modificações CUSTOM: `tipoDano` vazio soma a todos os tipos; senão soma
    // (ou cria) o tipo informado. Escala com os empilhamentos e pode ser negativo (Camuflada-like).
    item.modificacoes.forEach((modificacao) => {
      (modificacao.efeitos ?? []).forEach((efeito) => {
        if (efeito.tipo !== ModificacaoEfeitoTipoEnum.RESISTENCIA) {
          return;
        }
        const total = (efeito.valor ?? 0) * modificacao.empilhamentos;
        if (total === 0) {
          return;
        }
        if (efeito.tipoDano) {
          const alvo = obterOuAdicionar(efeito.tipoDano);
          alvo.valor = Math.max(0, alvo.valor + total);
        } else {
          entradas.forEach((entrada) => (entrada.valor = Math.max(0, entrada.valor + total)));
        }
      });
    });

    const notacao = entradas
      .filter((entrada) => entrada.valor > 0)
      .map((entrada) => `${entrada.valor} [${entrada.tipos}]`)
      .join(', ');
    statResistencia = notacao || undefined;
  }

  // ── DEFESA (Proteções — m3-43: mods "Flexível"/"Resistente" por nome + efeito DEFESA custom;
  // + penalidade base de Esquiva do catálogo, ex. Armadura Pesada/Escudo-Barreira Móvel) ──
  let statBonusEsquiva: number | undefined;
  let statBonusBloqueio: number | undefined;
  let statBonusDefesa: number | undefined;
  if (item.categoria === ItemCategoriaEnum.PROTECOES) {
    let esquiva = comprasDe('Flexível') - (itemCatalogo.penalidadeEsquiva ?? 0);
    let bloqueio = comprasDe('Resistente');
    let defesa = 0;

    item.modificacoes.forEach((modificacao) => {
      (modificacao.efeitos ?? []).forEach((efeito) => {
        if (efeito.tipo !== ModificacaoEfeitoTipoEnum.DEFESA) {
          return;
        }
        const total = (efeito.valor ?? 0) * modificacao.empilhamentos;
        if (efeito.variante === 'Bloqueio') {
          bloqueio += total;
        } else if (efeito.variante === 'Defesa') {
          defesa += total;
        } else {
          esquiva += total;
        }
      });
    });

    statBonusEsquiva = esquiva || undefined;
    statBonusBloqueio = bloqueio || undefined;
    statBonusDefesa = defesa || undefined;
  }

  // ── ARMAZENAMENTO (bônus de inventário) ───────────────────────────────────────
  const statBonusArmazenamento = itemCatalogo.bonus ? calcularBonusArmazenamentoItem(item) : undefined;

  if (
    statResistencia === undefined &&
    statBonusArmazenamento === undefined &&
    statBonusEsquiva === undefined &&
    statBonusBloqueio === undefined &&
    statBonusDefesa === undefined
  ) {
    return null;
  }
  return {
    resistencia: statResistencia,
    bonusArmazenamento: statBonusArmazenamento,
    bonusEsquiva: statBonusEsquiva,
    bonusBloqueio: statBonusBloqueio,
    bonusDefesa: statBonusDefesa,
  };
}

/**
 * Custo total de um amplificador conforme seus empilhamentos: o 1º custa
 * `CUSTO_PRIMEIRO_AMPLIFICADOR` ($ 3000) e cada empilhamento além dele custa
 * `CUSTO_EMPILHAMENTO_AMPLIFICADOR` ($ 1000).
 *
 * Fonte: docs/core/sistema-v4.1.3.md — "Amplificadores".
 */
export function calcularCustoAmplificador(dto: CustoAmplificadorCalcularDto): number {
  return CUSTO_PRIMEIRO_AMPLIFICADOR + Math.max(0, dto.empilhamentos - 1) * CUSTO_EMPILHAMENTO_AMPLIFICADOR;
}

/**
 * Unidades do item-alvo de "Espaço Reservado" isentas de peso: a 1ª compra (2 empilhamentos, o
 * mínimo pra adquirir a mod) isenta 1 unidade ("sua segunda repetição não contabiliza peso");
 * cada empilhamento além disso isenta mais 1 (doc — tabela "Modificações" de Armazenamento:
 * "Empilhamentos adicionais aumentam o limite de itens desconsiderados em +1").
 */
export function calcularItensIsentosEspacoReservado(empilhamentos: number): number {
  return Math.max(0, empilhamentos - 1);
}

/**
 * Totais brutos do carrinho: gasto (itens + modificações + amplificadores), peso
 * ocupado, empilhamentos de amplificador somados e bônus de inventário dos
 * armazenamentos vestidos. Um armazenamento vestido (`guardada = false`) amplia o
 * inventário e não pesa; guardado (`guardada = true`) pesa e não amplia. Um item
 * com `containerId` (m3-44 — dentro de um Pochete/Bolso de Corpo) **não pesa aqui e não soma
 * `bonusInventario`** (se for ele mesmo um armazenamento): conta só contra a capacidade própria
 * do container (`listarSubInventarios`), nunca contra o pool principal — a UI não deixa colocar
 * um armazenamento dentro de outro (`!item.ehArmazenamento` no seletor "Mover para"), mas o motor
 * não confia só nisso. Um container com `inventarioProprio` (Pochete/Bolso de Corpo) também **não
 * soma** seu próprio bônus em `bonusInventario` — vestido, o bônus vira a capacidade do
 * sub-inventário, não amplia o principal. "Espaço Reservado" isenta de peso algumas unidades do
 * item que mira (`ModificacaoAplicadaDto.itemAlvo`, resolvido por `nome` — ver o comentário do
 * campo): a isenção só alcança o pool principal (`pesoUsado` aqui), não o peso de um sub-
 * inventário (`listarSubInventarios`), que seria um segundo cálculo espelhado sem consumidor real
 * hoje. Espelha `getCmpTotals` do site antigo.
 */
export function calcularTotaisCarrinho(dto: TotaisCarrinhoCalcularDto): TotaisCarrinhoDto {
  let gasto = 0;
  let pesoUsado = 0;
  let bonusInventario = 0;

  // "Espaço Reservado": soma, por `nome` de item-alvo, quantas unidades ficam isentas de peso —
  // resolvida antes do loop principal porque o item-alvo pode vir antes OU depois do item que
  // carrega a mod no array (a ordem no carrinho não é significativa).
  const itensIsentosPorAlvo = new Map<string, number>();
  dto.itens.forEach((item) => {
    item.modificacoes.forEach((modificacao) => {
      if (modificacao.nome !== 'Espaço Reservado' || !modificacao.itemAlvo) {
        return;
      }
      const atual = itensIsentosPorAlvo.get(modificacao.itemAlvo) ?? 0;
      itensIsentosPorAlvo.set(
        modificacao.itemAlvo,
        atual + calcularItensIsentosEspacoReservado(modificacao.empilhamentos),
      );
    });
  });

  dto.itens.forEach((item) => {
    const quantidade = item.quantidade;
    gasto += item.custo * quantidade;
    const ehArmazenamento = item.categoria === ItemCategoriaEnum.ARMAZENAMENTO;
    const ocupaPeso = (!ehArmazenamento || item.guardada) && !item.containerId;
    const itemCatalogo = resolverDadosItem(item);
    const temInventarioProprio = ehArmazenamento && !!itemCatalogo?.inventarioProprio;
    // Nunca isenta a própria unidade indispensável (piso 1) nem além do que "Espaço Reservado" concede.
    const isentas = Math.min(itensIsentosPorAlvo.get(item.nome) ?? 0, Math.max(0, quantidade - 1));
    const quantidadeComPeso = quantidade - isentas;

    if (ocupaPeso) {
      pesoUsado += item.peso * quantidadeComPeso;
    }
    if (ehArmazenamento && !item.guardada && !temInventarioProprio && !item.containerId) {
      // Custom (fora do catálogo) usa o bônus embutido no próprio item — o armazenamento inventado
      // amplia o inventário de verdade, como um do catálogo. Dentro de um container (m3-44), um
      // armazenamento não amplia o principal — mesmo raciocínio de `ocupaPeso` acima.
      bonusInventario += calcularBonusArmazenamentoItem(item) * quantidade;
    }

    item.modificacoes.forEach((modificacao) => {
      gasto +=
        contarComprasModificacao({ item, modificacao: modificacao.nome, empilhamentos: modificacao.empilhamentos }) *
        obterCustoModificacao({ item, modificacao: modificacao.nome }) *
        quantidade;
      if (ocupaPeso) {
        pesoUsado +=
          modificacao.empilhamentos *
          obterPesoModificacao({
            item,
            modificacao: modificacao.nome,
            origemFragmento: modificacao.origemFragmento,
            pesoCustom: modificacao.pesoCustom,
          }) *
          quantidadeComPeso;
      }
    });
  });

  let empilhamentosAmplificador = 0;
  dto.amplificadores.forEach((amplificador) => {
    gasto += calcularCustoAmplificador({ empilhamentos: amplificador.empilhamentos });
    empilhamentosAmplificador += amplificador.empilhamentos;
  });

  return { gasto, pesoUsado, empilhamentosAmplificador, bonusInventario };
}

/**
 * Sub-inventários próprios (m3-44 — doc: "Possui inventário separado", Pochete/Bolso de Corpo;
 * Mochila Médica: "Apenas Itens Medicinais"): um container vestido, cujo catálogo marca
 * `inventarioProprio`, com `id` atribuído, abre sua própria lista — os itens com `containerId`
 * igual a esse `id` pesam só contra a capacidade do container (o bônus dele, via
 * `calcularBonusArmazenamentoItem`), nunca contra o pool principal. Quando o container tem
 * `reducaoPeso` (Mochila Médica: 0,5), cada item contido pesa `peso − reducaoPeso` nessa soma,
 * nunca abaixo de `pesoMinimo` (Mochila Médica: 0,1 — doc: "mínimo 0,1"; piso 0 por padrão).
 * Containers sem `id` (de antes desta task) e itens `guardada = true` (não vestidos) não
 * abrem sub-inventário. Espelha `renderCmpSummary`/`getCmpTotals` na mesma filosofia "aviso, não
 * trava" — `categoriasPermitidas`/capacidade excedida são só sinalização da UI.
 */
export function listarSubInventarios(itens: readonly CarrinhoItemDto[]): readonly SubInventarioDto[] {
  const subInventarios: SubInventarioDto[] = [];

  itens.forEach((container) => {
    if (container.categoria !== ItemCategoriaEnum.ARMAZENAMENTO || container.guardada || !container.id) {
      return;
    }
    const itemCatalogo = resolverDadosItem(container);
    if (!itemCatalogo?.inventarioProprio) {
      return;
    }
    const itensContidos = itens.filter((item) => item.containerId === container.id);
    const reducaoPeso = itemCatalogo.inventarioProprio.reducaoPeso ?? 0;
    const pesoMinimo = itemCatalogo.inventarioProprio.pesoMinimo ?? 0;
    const pesoUsado = itensContidos.reduce((total, item) => {
      const pesoMods = item.modificacoes.reduce(
        (soma, modificacao) =>
          soma +
          modificacao.empilhamentos *
            obterPesoModificacao({
              item,
              modificacao: modificacao.nome,
              origemFragmento: modificacao.origemFragmento,
              pesoCustom: modificacao.pesoCustom,
            }),
        0,
      );
      const pesoEfetivo = Math.max(pesoMinimo, item.peso - reducaoPeso) + pesoMods;
      return total + pesoEfetivo * item.quantidade;
    }, 0);

    subInventarios.push({
      containerId: container.id,
      nomeContainer: container.apelido?.trim() || container.nome,
      capacidade: calcularBonusArmazenamentoItem(container),
      pesoUsado,
      categoriasPermitidas: itemCatalogo.inventarioProprio.categoriasPermitidas,
      itens: itensContidos,
    });
  });

  return subInventarios;
}

/**
 * Recorte da aba compras a partir do carrinho e dos recursos do agente: patente
 * e seus limites de modificação, gasto e dinheiro restante, peso versus
 * inventário efetivo (base + armazenamentos vestidos), empilhamentos de
 * amplificador versus limite (Vontade × 3) e penalidade de Vontade acumulada
 * (−2 por empilhamento além do 1º de cada amplificador). Espelha
 * `renderCmpSummary` do site antigo.
 *
 * Fonte: docs/core/sistema-v4.1.3.md — "Amplificadores" (limite Vontade × 3;
 * penalidade de −2 em Vontade por empilhamento além do primeiro).
 */
export function calcularResumoCompras(dto: ResumoComprasCalcularDto): ResumoComprasDto {
  const totais = calcularTotaisCarrinho({ itens: dto.itens, amplificadores: dto.amplificadores });
  const limiteModificacoes = obterLimiteModificacoes({ prestigio: dto.prestigio });
  const penalidadeVontade = dto.amplificadores.reduce(
    (acumulado, amplificador) => acumulado + Math.max(0, amplificador.empilhamentos - 1) * PENALIDADE_VONTADE_POR_EMPILHAMENTO,
    0,
  );

  return {
    patente: limiteModificacoes.patente,
    limiteModificacoes,
    gasto: totais.gasto,
    dinheiroRestante: dto.dinheiro - totais.gasto,
    pesoUsado: totais.pesoUsado,
    inventarioEfetivo: dto.inventario + totais.bonusInventario,
    bonusInventario: totais.bonusInventario,
    empilhamentosAmplificador: totais.empilhamentosAmplificador,
    limiteAmplificadores: dto.vontade * MULTIPLICADOR_LIMITE_AMPLIFICADOR,
    penalidadeVontade,
  };
}
