import { randomUUID } from "node:crypto";
import {
  LIVRO_FORMATO_ATUAL,
  type LivroListaItemBlocoDto,
  type LivroPecaDadosPorTipo,
  type LivroPecaDto,
  type LivroVersaoConteudoDto,
} from "@contratados-rpg/shared/dtos/livro";
import { TipoRegraPecaEnum as Tipo } from "@contratados-rpg/shared/enums";
import type {
  NormalizadoArquetipos,
  NormalizadoAtributos,
  NormalizadoConteudo,
  NormalizadoDocumento,
  NormalizadoFichaCriatura,
  NormalizadoHabilidade,
  NormalizadoHabilidadeCriatura,
  NormalizadoIdentidade,
  NormalizadoLista,
} from "@contratados-rpg/shared/livro";
import { BookToolException } from "../exceptions/book-tool.exception";
import { copyWith } from "../../../core/utils/copy-with.util";

export interface ConverterRegrasOpcoes {
  /** Gera o `identificador` de cada peça; o padrão é um UUID aleatório (gravado uma única vez). */
  readonly gerarIdentificador?: () => string;
}

/** Peça ainda sem links resolvidos; o `identificador` do destino só existe depois do percurso. */
interface PecaEmConstrucao {
  readonly identificador: string;
  readonly ancora: string | null;
  readonly tipo: Tipo;
  readonly ordem: number;
  readonly dados: unknown;
  readonly filhos: readonly PecaEmConstrucao[];
}

/**
 * Converte o documento do normalizador (`sistema.json`/`guia.json`) na árvore de peças da Oficina
 * (contrato da m11-01). Puro: não toca banco nem disco. Regras do mapeamento (D1–D8):
 * - campos de auditoria da fonte (`cabecalho`/`linhas` de blocos que têm campos estruturados) não
 *   migram; a paridade com o `.md` é provada na ida e volta;
 * - `capa` sai da árvore e vira o envelope; `identidade`/`atributos` de uma ficha de criatura
 *   ficam no `dados` dela, e as habilidades da criatura viram suas filhas;
 * - as grades de referência guardam a apresentação reconhecida como estrutura da peça.
 * Lança `Error` ao encontrar bloco que o contrato não modela, em vez de perder conteúdo.
 */
export function converterRegrasEmPecas(
  documento: NormalizadoDocumento,
  opcoes: ConverterRegrasOpcoes = {},
): LivroVersaoConteudoDto {
  // O gerador de identificador, e o selo que a capa traz.
  const gerar = opcoes.gerarIdentificador ?? randomUUID;
  const capa = documento.filhos.find(ehCapa);
  const selo = capa?.tipo === "capa" ? capa.versao : undefined;

  // A árvore de peças.
  const conversor = new ConversorDeRegras(gerar, selo);
  const pecas = conversor.converterLista(documento.filhos);

  // O envelope do livro, com os links já resolvidos.
  const subtitulo = capa?.tipo === "capa" ? capa.subtitulo : "";

  const livroVersaoConteudoDto: LivroVersaoConteudoDto = {
    formato: LIVRO_FORMATO_ATUAL,
    codigo: documento.id,
    titulo: documento.titulo,
    subtitulo: subtitulo,
    numero: documento.versao,
    pecas: conversor.resolverLinks(pecas),
  };

  return livroVersaoConteudoDto;
}

function ehCapa(filho: NormalizadoConteudo): boolean {
  const capa = filho.tipo === "capa";

  return capa;
}

function igual(primeiro: unknown, segundo: unknown): boolean {
  const iguais = JSON.stringify(primeiro) === JSON.stringify(segundo);

  return iguais;
}

/** O bloco repete o que a ficha já guarda? */
function repeteAFicha(
  bloco:
    | NormalizadoIdentidade
    | NormalizadoAtributos
    | NormalizadoHabilidadeCriatura,
  ficha: NormalizadoFichaCriatura,
): boolean {
  let repetido = false;

  if (bloco.tipo === "identidade") {
    repetido = igual(bloco.campos, ficha.identidade.campos);
  } else if (bloco.tipo === "atributos") {
    repetido = igual(bloco.atributos, ficha.atributos.atributos);
  } else {
    for (const habilidade of ficha.habilidades) {
      if (igual(habilidade, bloco)) {
        repetido = true;
      }
    }
  }

  return repetido;
}

/** Numera os irmãos a partir de 0, na ordem em que estão. */
function numerar(pecas: readonly PecaEmConstrucao[]): PecaEmConstrucao[] {
  const numeradas: PecaEmConstrucao[] = [];

  for (const [ordem, peca] of pecas.entries()) {
    const alteracoes: Partial<PecaEmConstrucao> = {
      ordem: ordem,
    };

    const numerada = copyWith(peca, alteracoes);

    numeradas.push(numerada);
  }

  return numeradas;
}

interface Contexto {
  readonly ficha?: NormalizadoFichaCriatura;
}

/** Marca o lugar de uma habilidade dentro do arquétipo ou da subclasse. */
interface MarcaDeHabilidade {
  readonly inicial?: true;
  readonly melhorada?: true;
}

const MARCA_INICIAL: MarcaDeHabilidade = {
  inicial: true,
};

const MARCA_MELHORADA: MarcaDeHabilidade = {
  melhorada: true,
};

const SEM_MARCA: MarcaDeHabilidade = {};

class ConversorDeRegras {
  private readonly identificadorPorAncora = new Map<string, string>();

  /** `selo` é o selo de versão da capa; vai para a `ABERTURA`, que a capa acompanha no livro. */
  constructor(
    private readonly gerar: () => string,
    private selo: string | undefined,
  ) {}

  /** Converte irmãos, numerando `ordem` a partir de 0 na ordem em que ficam. */
  converterLista(
    conteudo: readonly NormalizadoConteudo[],
    contexto: Contexto = {},
  ): PecaEmConstrucao[] {
    const pecas: PecaEmConstrucao[] = [];

    for (const item of conteudo) {
      for (const peca of this.converter(item, contexto)) {
        pecas.push(peca);
      }
    }

    const numeradas = numerar(pecas);

    return numeradas;
  }

  private criar(
    tipo: Tipo,
    dados: unknown,
    filhos: readonly PecaEmConstrucao[] = [],
    ancora: string | null = null,
  ): PecaEmConstrucao {
    // Quem tem âncora pode ser destino de link.
    const identificador = this.gerar();

    if (ancora !== null) {
      this.identificadorPorAncora.set(ancora, identificador);
    }

    // A peça, com as filhas numeradas.
    const peca: PecaEmConstrucao = {
      identificador: identificador,
      ancora: ancora,
      tipo: tipo,
      ordem: 0,
      dados: dados,
      filhos: numerar(filhos),
    };

    return peca;
  }

  private habilidade(
    habilidade: NormalizadoHabilidade,
    marca: MarcaDeHabilidade = SEM_MARCA,
  ): PecaEmConstrucao {
    // Os campos da habilidade e a marca do lugar dela.
    const { nome, custo, reacao, glifo, trechos } = habilidade;

    const dados = {
      nome: nome,
      custo: custo,
      reacao: reacao,
      glifo: glifo,
      trechos: trechos,
    };

    Object.assign(dados, marca);

    const peca = this.criar(Tipo.HABILIDADE, dados);

    return peca;
  }

  private habilidades(
    habilidades: readonly NormalizadoHabilidade[],
    marca: MarcaDeHabilidade = SEM_MARCA,
  ): PecaEmConstrucao[] {
    const pecas: PecaEmConstrucao[] = [];

    for (const habilidade of habilidades) {
      const peca = this.habilidade(habilidade, marca);

      pecas.push(peca);
    }

    return pecas;
  }

  /** Uma peça de um só bloco, em lista, que é o que a conversão devolve. */
  private sozinha(
    tipo: Tipo,
    dados: unknown,
    filhos: readonly PecaEmConstrucao[] = [],
    ancora: string | null = null,
  ): PecaEmConstrucao[] {
    const peca = this.criar(tipo, dados, filhos, ancora);
    const pecas = [peca];

    return pecas;
  }

  /** Uma peça por item de uma grade de referência, com o item inteiro como `dados`. */
  private itens(tipo: Tipo, itens: readonly object[]): PecaEmConstrucao[] {
    // Um texto também se percorre, letra por letra, e viraria uma peça por letra.
    if (!Array.isArray(itens)) {
      throw new BookToolException(`Os itens de ${tipo} não são uma lista.`);
    }

    const pecas: PecaEmConstrucao[] = [];

    for (const item of itens as readonly object[]) {
      const peca = this.criar(tipo, copyWith(item));

      pecas.push(peca);
    }

    return pecas;
  }

  private arquetipos(
    bloco: NormalizadoArquetipos,
    classeNome: string,
    iniciais: ReadonlyMap<string, NormalizadoHabilidade>,
  ): PecaEmConstrucao[] {
    const pecas: PecaEmConstrucao[] = [];

    for (const arquetipo of bloco.arquetipos) {
      const inicial = iniciais.get(arquetipo.nome);

      if (!inicial) {
        throw new BookToolException(
          `Arquétipo "${arquetipo.nome}" de ${classeNome} sem habilidade inicial.`,
        );
      }

      const dados = {
        nome: arquetipo.nome,
        citacao: arquetipo.citacao,
        atributosBonus: arquetipo.atributosBonus,
      };

      const filhos = [this.habilidade(inicial, MARCA_INICIAL)].concat(
        this.habilidades(arquetipo.habilidades),
        this.habilidades(
          arquetipo.habilidadesGeraisMelhoradas,
          MARCA_MELHORADA,
        ),
      );

      const peca = this.criar(Tipo.ARQUETIPO, dados, filhos);

      pecas.push(peca);
    }

    return pecas;
  }

  private itemDeLista(item: NormalizadoConteudo): LivroListaItemBlocoDto {
    if (item.tipo === "paragrafo") {
      const paragrafo: LivroListaItemBlocoDto = {
        tipo: "paragrafo",
        trechos: item.trechos,
      };

      return paragrafo;
    }

    if (item.tipo === "lista") {
      const sublista = this.lista(item);

      return sublista;
    }

    throw new BookToolException(
      `Bloco "${item.tipo}" dentro de item de lista não é modelado pelo contrato.`,
    );
  }

  private lista(
    lista: NormalizadoLista,
  ): Extract<LivroListaItemBlocoDto, { tipo: "lista" }> {
    const itens: LivroListaItemBlocoDto[][] = [];

    for (const item of lista.itens) {
      const blocos: LivroListaItemBlocoDto[] = [];

      for (const bloco of item) {
        const convertido = this.itemDeLista(bloco);

        blocos.push(convertido);
      }

      itens.push(blocos);
    }

    const convertida: Extract<LivroListaItemBlocoDto, { tipo: "lista" }> = {
      tipo: "lista",
      ordenada: lista.ordenada,
      inicio: lista.inicio,
      itens: itens,
    };

    return convertida;
  }

  private classe(
    item: Extract<NormalizadoConteudo, { tipo: "classe" }>,
  ): PecaEmConstrucao[] {
    // A habilidade inicial de cada arquétipo.
    const iniciais = new Map<string, NormalizadoHabilidade>();

    for (const resumo of item.arquetipos) {
      iniciais.set(resumo.nome, resumo.habilidadeInicial);
    }

    // As habilidades da classe e, depois, os arquétipos.
    let filhos = this.habilidades(item.habilidades);

    for (const bloco of item.filhos ?? []) {
      filhos = filhos.concat(this.arquetipos(bloco, item.nome, iniciais));
    }

    // A peça da classe.
    const dados = {
      nome: item.nome,
      citacao: item.citacao,
      saude: item.saude,
      progressao: item.progressao,
      cabecalho: item.cabecalho,
      linhas: item.linhas,
    };

    const pecas = this.sozinha(Tipo.CLASSE, dados, filhos, item.ancora ?? null);

    return pecas;
  }

  private subclasse(
    item: Extract<NormalizadoConteudo, { tipo: "subclasse" }>,
  ): PecaEmConstrucao[] {
    const dados = {
      nome: item.nome,
      classe: item.classe,
      citacao: item.citacao,
      custos: item.custos,
      saude: item.saude,
      progressao: item.progressao,
      atributosBonus: item.atributosBonus,
    };

    const filhos = [
      this.habilidade(item.habilidadeInicial, MARCA_INICIAL),
    ].concat(this.habilidades(item.habilidades));

    const pecas = this.sozinha(
      Tipo.SUBCLASSE,
      dados,
      filhos,
      item.ancora ?? null,
    );

    return pecas;
  }

  private grade(
    item: Extract<NormalizadoConteudo, { tipo: "grade" }>,
  ): PecaEmConstrucao[] {
    const dados: Record<string, unknown> = {};

    if (item.referencia) {
      dados.apresentacao = item.referencia.tipo;
      dados.colunas = item.colunas;

      if (item.referencia.titulo) {
        dados.titulo = item.referencia.titulo;
      }

      dados.itens = item.referencia.itens;
    } else {
      dados.apresentacao = "generica";
      dados.colunas = item.colunas;
      dados.cabecalho = item.cabecalho;
      dados.linhas = item.linhas;
    }

    const pecas = this.sozinha(Tipo.GRADE, dados);

    return pecas;
  }

  private abertura(
    item: Extract<NormalizadoConteudo, { tipo: "abertura" }>,
  ): PecaEmConstrucao[] {
    // O selo é usado uma vez só.
    const selo = this.selo;

    this.selo = undefined;

    const dados: Record<string, unknown> = {
      titulo: item.titulo,
      trechos: item.trechos,
    };

    if (selo) {
      dados.selo = selo;
    }

    const pecas = this.sozinha(Tipo.ABERTURA, dados);

    return pecas;
  }

  private roteiro(
    item: Extract<NormalizadoConteudo, { tipo: "roteiro" }>,
    contexto: Contexto,
  ): PecaEmConstrucao[] {
    const introducao = this.converterLista(item.introducao ?? [], contexto);
    const corpo = this.converterLista(item.filhos, contexto);
    const conclusao = this.converterLista(item.conclusao ?? [], contexto);

    const dados = {
      etapas: item.etapas,
      introducaoQuantidade: introducao.length,
      conclusaoQuantidade: conclusao.length,
    };

    const pecas = this.sozinha(
      Tipo.ROTEIRO,
      dados,
      introducao.concat(corpo, conclusao),
    );

    return pecas;
  }

  private fichaDeCriatura(item: NormalizadoFichaCriatura): PecaEmConstrucao[] {
    const dados = {
      nome: item.nome,
      identidade: item.identidade.campos,
      atributos: item.atributos.atributos,
      vidaMaxima: item.vidaMaxima,
      defesaBase: item.defesaBase,
      resistencias: item.resistencias,
      fraquezas: item.fraquezas,
      regeneracao: item.regeneracao,
      porte: item.porte,
      deslocamento: item.deslocamento,
      cadencia: item.cadencia,
      ataques: item.ataques,
    };

    // Os blocos soltos dentro da ficha.
    const contexto: Contexto = {
      ficha: item,
    };

    const filhos = this.converterLista(item.filhos, contexto);

    // Depois deles, as habilidades da criatura.
    for (const habilidade of item.habilidades) {
      const dadosDaHabilidade = {
        nome: habilidade.nome,
        categoria: habilidade.categoria,
        trechos: habilidade.trechos,
        rotulo: habilidade.rotulo,
      };

      const peca = this.criar(Tipo.HABILIDADE_CRIATURA, dadosDaHabilidade);

      filhos.push(peca);
    }

    // A ficha com as filhas.
    const pecas = this.sozinha(Tipo.FICHA_CRIATURA, dados, filhos);

    return pecas;
  }

  /** Os blocos de texto, que viram uma peça só com os trechos. */
  private texto(tipo: Tipo, trechos: unknown): PecaEmConstrucao[] {
    const dados = {
      trechos: trechos,
    };

    const pecas = this.sozinha(tipo, dados);

    return pecas;
  }

  private converter(
    item: NormalizadoConteudo,
    contexto: Contexto,
  ): PecaEmConstrucao[] {
    const nenhuma: PecaEmConstrucao[] = [];

    let pecas = nenhuma;

    switch (item.tipo) {
      case "capa":
        break;
      case "secao": {
        const dados: Record<string, unknown> = {
          titulo: item.titulo,
          nivel: item.nivel,
          glifo: item.glifo,
        };

        if (item.origemTabela) {
          dados.origemTabela = true;
        }

        pecas = this.sozinha(
          Tipo.SECAO,
          dados,
          this.converterLista(item.filhos, contexto),
          item.ancora,
        );
        break;
      }
      case "paragrafo":
        pecas = this.texto(Tipo.PARAGRAFO, item.trechos);
        break;
      case "exemplo":
        pecas = this.texto(Tipo.EXEMPLO, item.trechos);
        break;
      case "formula":
        pecas = this.texto(Tipo.FORMULA, item.trechos);
        break;
      case "nota":
        pecas = this.texto(Tipo.NOTA, item.trechos);
        break;
      case "lista": {
        const { ordenada, inicio, itens } = this.lista(item);

        const dados = {
          ordenada: ordenada,
          inicio: inicio,
          itens: itens,
        };

        pecas = this.sozinha(Tipo.LISTA, dados);
        break;
      }
      case "tabela": {
        const dados: Record<string, unknown> = {
          cabecalho: item.cabecalho,
          linhas: item.linhas,
        };

        if (item.pares) {
          dados.emPares = true;
        }

        pecas = this.sozinha(Tipo.TABELA, dados);
        break;
      }
      case "habilidade":
        pecas = [this.habilidade(item)];
        break;
      case "classe":
        pecas = this.classe(item);
        break;
      case "arquetipos":
        throw new BookToolException(
          `Arquétipos de ${item.classe} fora de uma classe.`,
        );
      case "subclasse":
        pecas = this.subclasse(item);
        break;
      case "origens": {
        const dados = {
          cabecalho: item.cabecalho,
          linhas: item.linhas,
        };

        pecas = this.sozinha(
          Tipo.ORIGENS,
          dados,
          this.itens(Tipo.ORIGEM, item.origens),
        );
        break;
      }
      case "termos": {
        const dados = {
          variante: item.variante,
        };

        pecas = this.sozinha(
          Tipo.TERMOS,
          dados,
          this.itens(Tipo.TERMO, item.itens),
        );
        break;
      }
      case "equipamentos": {
        const dados = {
          categoria: item.categoria,
        };

        pecas = this.sozinha(
          Tipo.EQUIPAMENTOS,
          dados,
          this.itens(Tipo.EQUIPAMENTO, item.itens),
        );
        break;
      }
      case "modificacoes": {
        const dados: Record<string, unknown> = {
          categoria: item.categoria,
        };

        if (item.nota) {
          dados.nota = item.nota;
        }

        pecas = this.sozinha(
          Tipo.MODIFICACOES,
          dados,
          this.itens(Tipo.MODIFICACAO, item.itens),
        );
        break;
      }
      case "amplificadores": {
        const dados = {};

        pecas = this.sozinha(
          Tipo.AMPLIFICADORES,
          dados,
          this.itens(Tipo.AMPLIFICADOR, item.itens),
        );
        break;
      }
      case "modulos": {
        const dados = {
          modulos: item.modulos,
        };

        pecas = this.sozinha(Tipo.MODULOS, dados);
        break;
      }
      case "niveis-ameaca": {
        const dados = {
          niveis: item.niveis,
        };

        pecas = this.sozinha(Tipo.NIVEIS_AMEACA, dados);
        break;
      }
      case "faixas": {
        const dados = {
          itens: item.itens,
        };

        pecas = this.sozinha(Tipo.FAIXAS, dados);
        break;
      }
      case "grade":
        pecas = this.grade(item);
        break;
      case "abertura":
        pecas = this.abertura(item);
        break;
      case "roteiro":
        pecas = this.roteiro(item, contexto);
        break;
      case "ficha-criatura":
        pecas = this.fichaDeCriatura(item);
        break;
      case "identidade":
      case "atributos":
      case "habilidade-criatura":
        if (!contexto.ficha) {
          throw new BookToolException(
            `Bloco "${item.tipo}" fora de uma ficha de criatura.`,
          );
        }

        if (!repeteAFicha(item, contexto.ficha)) {
          throw new BookToolException(
            `Bloco "${item.tipo}" dentro da ficha "${contexto.ficha.nome}" difere do que a ficha guarda.`,
          );
        }

        break;
      case "generico": {
        if (
          item.filhos?.length ||
          (!item.trechos.length && item.origemMarkdown.trim())
        ) {
          throw new BookToolException(
            `Bloco genérico (${item.motivo}) não pode ser importado sem perder conteúdo; ` +
              "ajuste o .md para o normalizador reconhecê-lo.",
          );
        }

        const dados = {
          motivo: item.motivo,
          trechos: item.trechos,
        };

        pecas = this.sozinha(Tipo.GENERICO, dados);
        break;
      }
      default: {
        const desconhecido = item as { readonly tipo: string };

        throw new BookToolException(
          `Bloco "${desconhecido.tipo}" não é conhecido pelo conversor.`,
        );
      }
    }

    return pecas;
  }

  /** Acrescenta `identificador` a cada link interno, a partir da âncora que o normalizador resolveu. */
  resolverLinks(pecas: readonly PecaEmConstrucao[]): LivroPecaDto[] {
    // Monta as peças, juntando os links sem destino.
    const erros: string[] = [];

    const resolvidas = this.montarPecas(pecas, erros);

    // Selo que sobrou ou link sem destino é erro.
    if (this.selo) {
      throw new BookToolException(
        `Selo "${this.selo}" da capa sem abertura para recebê-lo.`,
      );
    }

    if (erros.length) {
      throw new BookToolException(
        `Links internos sem peça de destino: ${erros.join("; ")}`,
      );
    }

    return resolvidas;
  }

  private montarPecas(
    pecas: readonly PecaEmConstrucao[],
    erros: string[],
  ): LivroPecaDto[] {
    const montadas: LivroPecaDto[] = [];

    for (const peca of pecas) {
      const dados = this.resolverValor(
        peca.dados,
        erros,
      ) as LivroPecaDadosPorTipo[Tipo];
      const filhos = this.montarPecas(peca.filhos, erros);

      const livroPecaDto: LivroPecaDto = {
        identificador: peca.identificador,
        ancora: peca.ancora,
        tipo: peca.tipo,
        ordem: peca.ordem,
        dados: dados,
        filhos: filhos,
      };

      montadas.push(livroPecaDto);
    }

    return montadas;
  }

  private resolverValor(valor: unknown, erros: string[]): unknown {
    if (Array.isArray(valor)) {
      const itens: unknown[] = [];

      for (const item of valor) {
        const resolvido = this.resolverValor(item, erros);

        itens.push(resolvido);
      }

      return itens;
    }

    if (typeof valor !== "object" || valor === null) {
      return valor;
    }

    const registro = valor as Record<string, unknown>;

    if (registro["tipo"] === "link-interno") {
      const ancora = registro["ancora"] as string;
      const identificador = this.identificadorPorAncora.get(ancora);

      if (!identificador) {
        erros.push(`"${String(registro["texto"])}" → #${ancora}`);

        return registro;
      }

      const alteracoes: Record<string, unknown> = {
        identificador: identificador,
      };

      const link = copyWith(registro, alteracoes);

      return link;
    }

    const entradas: [string, unknown][] = [];

    for (const [chave, conteudo] of Object.entries(registro)) {
      if (conteudo !== undefined) {
        const resolvido = this.resolverValor(conteudo, erros);

        entradas.push([chave, resolvido]);
      }
    }

    const resultado: Record<string, unknown> = Object.fromEntries(entradas);

    return resultado;
  }
}
