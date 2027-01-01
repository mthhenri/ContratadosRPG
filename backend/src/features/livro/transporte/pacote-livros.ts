import { createHash } from "node:crypto";
import {
  LIVRO_FORMATO_ATUAL,
  LIVRO_PACOTE_FORMATO_ATUAL,
} from "@contratados-rpg/shared/dtos/livro";
import type {
  LivroPacoteDto,
  LivroPacoteItemDto,
  LivroVersaoConteudoDto,
} from "@contratados-rpg/shared/dtos/livro";
import {
  LivroPendenciaGravidadeEnum,
  TipoRegraPecaEnum as Tipo,
} from "@contratados-rpg/shared/enums";
import { validarArvoreLivro } from "@contratados-rpg/shared/livro";
import { BookToolException } from "../exceptions/book-tool.exception";

type Registro = Record<string, unknown>;
type Conferir = (valor: unknown) => void;
type Campos = Record<string, Conferir>;

const CODIGOS: readonly string[] = ["sistema", "guia"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ANCORA = /^[^\s#\p{Cc}]+$/u;
const DATA_EM_UTC = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/;
const HASH = /^[0-9a-f]{64}$/;
const CHAVES_PROIBIDAS: readonly string[] = [
  "__proto__",
  "constructor",
  "prototype",
];
const TAMANHO_MAXIMO = 32 * 1024 * 1024;
const SEM_CAMPOS: Campos = {};
const PACOTE_INVALIDO =
  "Pacote de livros inválido: estrutura, integridade ou referências incompatíveis.";

function falhar(): never {
  throw new BookToolException(PACOTE_INVALIDO);
}

function exigir(condicao: unknown): void {
  if (!condicao) {
    falhar();
  }
}

function objeto(valor: unknown): Registro {
  exigir(
    valor !== null &&
      typeof valor === "object" &&
      !Array.isArray(valor) &&
      (Object.getPrototypeOf(valor) === Object.prototype ||
        Object.getPrototypeOf(valor) === null),
  );

  const registro = valor as Registro;

  return registro;
}

function conferirTexto(valor: unknown): void {
  exigir(typeof valor === "string" && valor.length <= 2_000_000);
}

/** Compatível com MARCA do exportador e seguro na composição de `sistema-v${numero}.md`. */
function conferirNumeroEditorial(valor: unknown): void {
  exigir(
    typeof valor === "string" &&
      valor.length > 0 &&
      valor.length <= 40 &&
      !/[^\w.-]/u.test(valor),
  );
}

function conferirNumero(valor: unknown): void {
  exigir(typeof valor === "number" && Number.isFinite(valor));
}

function conferirInteiro(valor: unknown): void {
  exigir(Number.isSafeInteger(valor) && (valor as number) >= 0);
}

function conferirBooleano(valor: unknown): void {
  exigir(typeof valor === "boolean");
}

/** O custo de uma habilidade é um número ou o "X" variável. */
function conferirCusto(valor: unknown): void {
  if (valor !== "X") {
    conferirNumero(valor);
  }
}

function conferirTextoOuNulo(valor: unknown): void {
  if (valor !== null) {
    conferirTexto(valor);
  }
}

function conferirData(valor: unknown): void {
  conferirTexto(valor);

  // Data em UTC, que existe no calendário.
  const texto = valor as string;

  exigir(DATA_EM_UTC.test(texto));
  exigir(Number.isFinite(Date.parse(texto)));
  exigir(new Date(texto).toISOString().slice(0, 19) === texto.slice(0, 19));
}

function conferirEscolha(valores: readonly unknown[], valor: unknown): void {
  exigir(valores.includes(valor));
}

function escolha(valores: readonly unknown[]): Conferir {
  const conferir = conferirEscolha.bind(null, valores) as Conferir;

  return conferir;
}

function conferirLista(conferirItem: Conferir, valor: unknown): void {
  exigir(Array.isArray(valor) && valor.length <= 100_000);

  for (const item of valor as unknown[]) {
    conferirItem(item);
  }
}

function lista(conferirItem: Conferir): Conferir {
  const conferir = conferirLista.bind(null, conferirItem) as Conferir;

  return conferir;
}

/** Só as chaves declaradas, todas as obrigatórias presentes, cada uma com o seu validador. */
function conferirEsquema(
  campos: Campos,
  opcionais: Campos,
  valor: unknown,
): void {
  // Nenhuma chave além das declaradas.
  const registro = objeto(valor);

  for (const chave of Object.keys(registro)) {
    exigir(Object.hasOwn(campos, chave) || Object.hasOwn(opcionais, chave));
  }

  // As obrigatórias.
  for (const [chave, conferir] of Object.entries(campos)) {
    exigir(Object.hasOwn(registro, chave));
    conferir(registro[chave]);
  }

  // E as opcionais presentes.
  for (const [chave, conferir] of Object.entries(opcionais)) {
    if (Object.hasOwn(registro, chave)) {
      conferir(registro[chave]);
    }
  }
}

function esquema(campos: Campos, opcionais: Campos = SEM_CAMPOS): Conferir {
  const conferir = conferirEsquema.bind(null, campos, opcionais) as Conferir;

  return conferir;
}

/** O que a serialização canônica leva de um nível ao outro. */
interface Serializacao {
  readonly ancestrais: Set<object>;
  quantidade: number;
  tamanho: number;
}

function contabilizar(serializacao: Serializacao, trecho: string): string {
  serializacao.tamanho += Buffer.byteLength(trecho, "utf8");

  exigir(serializacao.tamanho <= TAMANHO_MAXIMO);

  return trecho;
}

function serializarArranjo(
  serializacao: Serializacao,
  itens: readonly unknown[],
  profundidade: number,
): string {
  // Os colchetes e as vírgulas entram na conta do tamanho.
  exigir(itens.length <= 100_000);

  const virgulas = ",".repeat(Math.max(0, itens.length - 1));

  contabilizar(serializacao, `[${virgulas}]`);

  // Cada item serializado.
  const partes: string[] = [];

  for (let indice = 0; indice < itens.length; indice += 1) {
    const parte = serializarValor(
      serializacao,
      itens[indice],
      profundidade + 1,
    );

    partes.push(parte);
  }

  const resultado = `[${partes.join(",")}]`;

  return resultado;
}

function serializarRegistro(
  serializacao: Serializacao,
  valor: unknown,
  profundidade: number,
): string {
  // Os limites do objeto.
  const registro = objeto(valor);

  exigir(
    Object.keys(registro).length <= 100_000 &&
      Object.getOwnPropertySymbols(registro).length === 0,
  );

  // As chaves e as vírgulas entram na conta do tamanho.
  const virgulas = ",".repeat(Math.max(0, Object.keys(registro).length - 1));

  contabilizar(serializacao, `{${virgulas}}`);

  // Cada campo, em ordem de chave.
  const partes: string[] = [];

  for (const chave of Object.keys(registro).sort()) {
    exigir(!CHAVES_PROIBIDAS.includes(chave));
    conferirTexto(chave);
    contabilizar(serializacao, JSON.stringify(chave) + ":");

    const descritor = Object.getOwnPropertyDescriptor(registro, chave);

    exigir(descritor && "value" in descritor);

    const conteudo = serializarValor(
      serializacao,
      registro[chave],
      profundidade + 1,
    );

    partes.push(`${JSON.stringify(chave)}:${conteudo}`);
  }

  const resultado = `{${partes.join(",")}}`;

  return resultado;
}

function serializarValor(
  serializacao: Serializacao,
  atual: unknown,
  profundidade: number,
): string {
  // Os limites de profundidade e de quantidade.
  exigir(profundidade <= 128 && ++serializacao.quantidade <= 1_000_000);

  // Texto e número têm limite próprio.
  if (typeof atual === "string") {
    conferirTexto(atual);
  }

  if (typeof atual === "number") {
    conferirNumero(atual);
  }

  // Valor simples vira JSON direto.
  if (
    atual === null ||
    typeof atual === "string" ||
    typeof atual === "number" ||
    typeof atual === "boolean"
  ) {
    const simples = contabilizar(serializacao, JSON.stringify(atual));

    return simples;
  }

  // Objeto não pode conter a si mesmo.
  exigir(typeof atual === "object" && !serializacao.ancestrais.has(atual));

  const referencia = atual as object;

  // Marca o caminho enquanto desce.
  serializacao.ancestrais.add(referencia);

  const resultado = Array.isArray(atual)
    ? serializarArranjo(serializacao, atual, profundidade)
    : serializarRegistro(serializacao, atual, profundidade);

  serializacao.ancestrais.delete(referencia);

  return resultado;
}

/** JSON canônico: chaves ordenadas recursivamente; arrays preservados e apenas JSON finito. */
export function serializarCanonico(valor: unknown): string {
  const serializacao: Serializacao = {
    ancestrais: new Set<object>(),
    quantidade: 0,
    tamanho: 0,
  };

  // A serialização e o limite de tamanho do todo.
  const resultado = serializarValor(serializacao, valor, 0);

  exigir(Buffer.byteLength(resultado, "utf8") <= TAMANHO_MAXIMO);

  return resultado;
}

const trechos = lista(conferirTrecho);

const TRECHOS_COM_FILHOS: readonly string[] = ["negrito", "italico", "tachado"];

function conferirTrecho(valor: unknown): void {
  // O tipo do trecho escolhe os campos aceitos.
  const tipo = objeto(valor)["tipo"];
  const conferirTipo = escolha([tipo]);

  // Texto simples.
  if (tipo === "texto") {
    const camposDoTextoSimples: Campos = {
      tipo: conferirTipo,
      texto: conferirTexto,
    };

    conferirEsquema(camposDoTextoSimples, SEM_CAMPOS, valor);
    return;
  }

  // Marcas, que envolvem outros trechos.
  if (TRECHOS_COM_FILHOS.includes(tipo as string)) {
    const camposDaMarca: Campos = {
      tipo: conferirTipo,
      filhos: trechos,
    };

    conferirEsquema(camposDaMarca, SEM_CAMPOS, valor);
    return;
  }

  // Tarja.
  if (tipo === "tarja") {
    const camposDaTarja: Campos = {
      tipo: conferirTipo,
      comprimento: conferirInteiro,
    };

    conferirEsquema(camposDaTarja, SEM_CAMPOS, valor);
    return;
  }

  // Link para uma peça do livro.
  if (tipo === "link-interno") {
    const camposDoLinkInterno: Campos = {
      tipo: conferirTipo,
      texto: conferirTexto,
      ancora: conferirTexto,
    };

    const opcionaisDoLinkInterno: Campos = {
      identificador: conferirTexto,
    };

    conferirEsquema(camposDoLinkInterno, opcionaisDoLinkInterno, valor);
    return;
  }

  // Nível de ameaça no meio do texto.
  if (tipo === "nivel-ameaca") {
    const camposDoNivelNoTexto: Campos = {
      tipo: conferirTipo,
      nivel: conferirInteiro,
      texto: conferirTexto,
    };

    const opcionaisDoNivelNoTexto: Campos = {
      compacto: conferirBooleano,
    };

    conferirEsquema(camposDoNivelNoTexto, opcionaisDoNivelNoTexto, valor);
    return;
  }

  // Link para fora.
  if (tipo === "link-externo") {
    const camposDoLinkExterno: Campos = {
      tipo: conferirTipo,
      destino: conferirTexto,
      filhos: trechos,
    };

    conferirEsquema(camposDoLinkExterno, SEM_CAMPOS, valor);
    return;
  }

  // Tipo desconhecido recusa o pacote.
  falhar();
}

const tabela = {
  cabecalho: lista(trechos),
  linhas: lista(lista(trechos)),
};

const camposDaSaude: Campos = {
  vida: trechos,
  energia: trechos,
};

const saude = esquema(camposDaSaude);

/** Um bloco dentro de um item de lista: parágrafo ou outra lista. */
function conferirBloco(valor: unknown): void {
  const tipo = objeto(valor)["tipo"];

  if (tipo === "paragrafo") {
    const camposDoParagrafo: Campos = {
      tipo: escolha([tipo]),
      trechos: trechos,
    };

    conferirEsquema(camposDoParagrafo, SEM_CAMPOS, valor);
    return;
  }

  const camposDaSublista: Campos = {
    tipo: escolha(["lista"]),
    ordenada: conferirBooleano,
    inicio: conferirInteiro,
    itens: lista(lista(conferirBloco)),
  };

  conferirEsquema(camposDaSublista, SEM_CAMPOS, valor);
}

const camposDaSecao: Campos = {
  titulo: conferirTexto,
  nivel: escolha([1, 2, 3, 4]),
  glifo: escolha([null, "⬢", "⬡", "⬥", "⬦"]),
};

const opcionaisDaSecao: Campos = {
  origemTabela: conferirBooleano,
};

const conferirDaSecao = esquema(camposDaSecao, opcionaisDaSecao);

const camposDoTexto: Campos = {
  trechos: trechos,
};

const conferirDoTexto = esquema(camposDoTexto);

const camposDaLista: Campos = {
  ordenada: conferirBooleano,
  inicio: conferirInteiro,
  itens: lista(lista(conferirBloco)),
};

const conferirDaLista = esquema(camposDaLista);

const opcionaisDaTabela: Campos = {
  emPares: conferirBooleano,
};

const conferirDaTabela = esquema(tabela, opcionaisDaTabela);

const conferirDasOrigens = esquema(tabela);

const camposDaHabilidade: Campos = {
  nome: conferirTexto,
  custo: conferirCusto,
  reacao: conferirBooleano,
  glifo: escolha([null, "⬦", "◈", "◻"]),
  trechos: trechos,
};

const opcionaisDaHabilidade: Campos = {
  inicial: conferirBooleano,
  melhorada: conferirBooleano,
};

const conferirDaHabilidade = esquema(camposDaHabilidade, opcionaisDaHabilidade);

const camposDaClasse: Campos = {
  nome: conferirTexto,
  citacao: trechos,
  saude: saude,
  progressao: saude,
  cabecalho: tabela.cabecalho,
  linhas: tabela.linhas,
};

const conferirDaClasse = esquema(camposDaClasse);

const camposDoArquetipo: Campos = {
  nome: conferirTexto,
  citacao: trechos,
  atributosBonus: trechos,
};

const conferirDoArquetipo = esquema(camposDoArquetipo);

const camposDaSubclasse: Campos = {
  nome: conferirTexto,
  classe: conferirTexto,
  citacao: trechos,
  custos: lista(trechos),
  saude: saude,
  progressao: saude,
  atributosBonus: trechos,
};

const conferirDaSubclasse = esquema(camposDaSubclasse);

const camposDaOrigem: Campos = {
  nome: conferirTexto,
  citacao: trechos,
  formacao: trechos,
  especialidade: trechos,
  saberCampo: trechos,
};

const conferirDaOrigem = esquema(camposDaOrigem);

const camposDosTermos: Campos = {
  variante: escolha(["atributos", "maestrias", "penalidades", "verbetes"]),
};

const conferirDosTermos = esquema(camposDosTermos);

const camposDoTermo: Campos = {
  nome: conferirTexto,
  descricao: trechos,
};

const opcionaisDoTermo: Campos = {
  numero: conferirNumero,
  rotulo: conferirTexto,
};

const conferirDoTermo = esquema(camposDoTermo, opcionaisDoTermo);

const camposDaCategoria: Campos = {
  categoria: conferirTexto,
};

const conferirDaCategoria = esquema(camposDaCategoria);

const camposDoDano: Campos = {
  rotulo: escolha(["DANO", "UMA MÃO", "DUAS MÃOS"]),
  trechos: trechos,
};

const conferirDoDano = esquema(camposDoDano);

const camposDoEquipamento: Campos = {
  nome: conferirTexto,
  custo: trechos,
  descricao: trechos,
  peso: trechos,
  danos: lista(conferirDoDano),
};

const opcionaisDoEquipamento: Campos = {
  porte: trechos,
  especificacoes: trechos,
  duracao: trechos,
};

const conferirDoEquipamento = esquema(
  camposDoEquipamento,
  opcionaisDoEquipamento,
);

const camposDasModificacoes: Campos = {
  categoria: conferirTexto,
};

const opcionaisDasModificacoes: Campos = {
  nota: trechos,
};

const conferirDasModificacoes = esquema(
  camposDasModificacoes,
  opcionaisDasModificacoes,
);

const camposDaModificacao: Campos = {
  nome: conferirTexto,
  empilhamento: conferirTexto,
  efeito: trechos,
  bloqueia: trechos,
};

const conferirDaModificacao = esquema(camposDaModificacao);

const conferirDosAmplificadores = esquema(SEM_CAMPOS);

const camposDoAmplificador: Campos = {
  nome: conferirTexto,
  empilhamento: conferirTexto,
  efeito: trechos,
};

const conferirDoAmplificador = esquema(camposDoAmplificador);

const camposDoModulo: Campos = {
  nivel: conferirTexto,
  energiaMaxima: conferirInteiro,
};

const conferirDoModulo = esquema(camposDoModulo);

const camposDosModulos: Campos = {
  modulos: lista(conferirDoModulo),
};

const conferirDosModulos = esquema(camposDosModulos);

const camposDoNivelDeAmeaca: Campos = {
  nivel: conferirInteiro,
  referenciaImagem: conferirTexto,
  descricao: trechos,
};

const conferirDoNivelDeAmeaca = esquema(camposDoNivelDeAmeaca);

const camposDosNiveisDeAmeaca: Campos = {
  niveis: lista(conferirDoNivelDeAmeaca),
};

const conferirDosNiveisDeAmeaca = esquema(camposDosNiveisDeAmeaca);

const camposDaIdentidade: Campos = {
  rotulo: conferirTexto,
  valor: trechos,
};

const opcionaisDaIdentidade: Campos = {
  nivel: conferirNumero,
};

const conferirDaIdentidade = esquema(camposDaIdentidade, opcionaisDaIdentidade);

const camposDoAtributo: Campos = {
  nome: conferirTexto,
  valor: conferirNumero,
  modificador: conferirTexto,
  bonus: conferirTexto,
};

const conferirDoAtributo = esquema(camposDoAtributo);

const camposDoAtaque: Campos = {
  nome: conferirTexto,
  acao: conferirTexto,
  teste: conferirTexto,
  dano: conferirTexto,
  efeito: trechos,
};

const conferirDoAtaque = esquema(camposDoAtaque);

const camposDaFichaDeCriatura: Campos = {
  nome: conferirTexto,
  identidade: lista(conferirDaIdentidade),
  atributos: lista(conferirDoAtributo),
  vidaMaxima: conferirTexto,
  defesaBase: conferirTexto,
  resistencias: trechos,
  fraquezas: trechos,
  regeneracao: trechos,
  porte: trechos,
  deslocamento: trechos,
  cadencia: conferirTexto,
  ataques: lista(conferirDoAtaque),
};

const conferirDaFichaDeCriatura = esquema(camposDaFichaDeCriatura);

const camposDaHabilidadeDeCriatura: Campos = {
  nome: conferirTexto,
  categoria: escolha(["PASSIVA", "ATIVA", "DE GATILHO"]),
  trechos: trechos,
  rotulo: conferirTexto,
};

const conferirDaHabilidadeDeCriatura = esquema(camposDaHabilidadeDeCriatura);

const camposDaEtapa: Campos = {
  ordem: conferirInteiro,
  titulo: trechos,
  descricao: trechos,
};

const conferirDaEtapa = esquema(camposDaEtapa);

const camposDoRoteiro: Campos = {
  etapas: lista(conferirDaEtapa),
  introducaoQuantidade: conferirInteiro,
  conclusaoQuantidade: conferirInteiro,
};

const conferirDoRoteiro = esquema(camposDoRoteiro);

const camposDaFaixa: Campos = {
  rotulo: conferirTexto,
  valor: conferirTexto,
};

const conferirDaFaixa = esquema(camposDaFaixa);

const camposDasFaixas: Campos = {
  itens: lista(conferirDaFaixa),
};

const conferirDasFaixas = esquema(camposDasFaixas);

const camposDaGradeGenerica: Campos = {
  apresentacao: escolha(["generica"]),
  colunas: conferirInteiro,
  cabecalho: tabela.cabecalho,
  linhas: tabela.linhas,
};

const conferirDaGradeGenerica = esquema(camposDaGradeGenerica);

const camposDoItemDeReferencia: Campos = {
  rotulo: conferirTexto,
  conteudo: trechos,
};

const opcionaisDoItemDeReferencia: Campos = {
  nota: conferirTexto,
  variante: escolha(["vida", "energia"]),
};

const conferirDoItemDeReferencia = esquema(
  camposDoItemDeReferencia,
  opcionaisDoItemDeReferencia,
);

const camposDaGradeDeReferencia: Campos = {
  apresentacao: escolha(["saude", "cartoes"]),
  colunas: conferirInteiro,
  itens: lista(conferirDoItemDeReferencia),
};

const opcionaisDaGradeDeReferencia: Campos = {
  titulo: conferirTexto,
};

const conferirDaGradeDeReferencia = esquema(
  camposDaGradeDeReferencia,
  opcionaisDaGradeDeReferencia,
);

function conferirGrade(valor: unknown): void {
  const conferir =
    objeto(valor)["apresentacao"] === "generica"
      ? conferirDaGradeGenerica
      : conferirDaGradeDeReferencia;

  conferir(valor);
}

const camposDaAbertura: Campos = {
  titulo: conferirTexto,
  trechos: trechos,
};

const opcionaisDaAbertura: Campos = {
  selo: conferirTexto,
};

const conferirDaAbertura = esquema(camposDaAbertura, opcionaisDaAbertura);

const camposDoGenerico: Campos = {
  motivo: conferirTexto,
  trechos: trechos,
};

const conferirDoGenerico = esquema(camposDoGenerico);

const dadosPorTipo: Record<Tipo, Conferir> = {
  [Tipo.SECAO]: conferirDaSecao,
  [Tipo.PARAGRAFO]: conferirDoTexto,
  [Tipo.EXEMPLO]: conferirDoTexto,
  [Tipo.FORMULA]: conferirDoTexto,
  [Tipo.NOTA]: conferirDoTexto,
  [Tipo.LISTA]: conferirDaLista,
  [Tipo.TABELA]: conferirDaTabela,
  [Tipo.HABILIDADE]: conferirDaHabilidade,
  [Tipo.CLASSE]: conferirDaClasse,
  [Tipo.ARQUETIPO]: conferirDoArquetipo,
  [Tipo.SUBCLASSE]: conferirDaSubclasse,
  [Tipo.ORIGENS]: conferirDasOrigens,
  [Tipo.ORIGEM]: conferirDaOrigem,
  [Tipo.TERMOS]: conferirDosTermos,
  [Tipo.TERMO]: conferirDoTermo,
  [Tipo.EQUIPAMENTOS]: conferirDaCategoria,
  [Tipo.EQUIPAMENTO]: conferirDoEquipamento,
  [Tipo.MODIFICACOES]: conferirDasModificacoes,
  [Tipo.MODIFICACAO]: conferirDaModificacao,
  [Tipo.AMPLIFICADORES]: conferirDosAmplificadores,
  [Tipo.AMPLIFICADOR]: conferirDoAmplificador,
  [Tipo.MODULOS]: conferirDosModulos,
  [Tipo.NIVEIS_AMEACA]: conferirDosNiveisDeAmeaca,
  [Tipo.FICHA_CRIATURA]: conferirDaFichaDeCriatura,
  [Tipo.HABILIDADE_CRIATURA]: conferirDaHabilidadeDeCriatura,
  [Tipo.ROTEIRO]: conferirDoRoteiro,
  [Tipo.FAIXAS]: conferirDasFaixas,
  [Tipo.GRADE]: conferirGrade,
  [Tipo.ABERTURA]: conferirDaAbertura,
  [Tipo.GENERICO]: conferirDoGenerico,
};

/** O que a conferência de uma fotografia junta enquanto percorre a árvore. */
interface Fotografia {
  readonly identificadores: Set<string>;
  readonly ancoras: Set<string>;
  readonly ancoraPorIdentificador: Map<string, string | null>;
}

function conferirAncoraDaPeca(ancora: unknown): void {
  exigir(
    ancora === null || (typeof ancora === "string" && ANCORA.test(ancora)),
  );
}

function conferirPeca(fotografia: Fotografia, atual: unknown): void {
  const conferirDaPeca = conferirPeca.bind(null, fotografia) as Conferir;

  // Os campos que toda peça tem.
  const camposDaPeca: Campos = {
    identificador: conferirTexto,
    ancora: conferirAncoraDaPeca,
    tipo: escolha(Object.values(Tipo)),
    ordem: conferirInteiro,
    dados: objeto,
    filhos: lista(conferirDaPeca),
  };

  conferirEsquema(camposDaPeca, SEM_CAMPOS, atual);

  // Identificador válido e sem repetição.
  const registro = objeto(atual);
  const identificador = registro["identificador"] as string;
  const ancora = registro["ancora"] as string | null;

  exigir(
    UUID.test(identificador) &&
      !fotografia.identificadores.has(identificador.toLowerCase()),
  );

  // Âncora sem repetição.
  fotografia.identificadores.add(identificador.toLowerCase());
  fotografia.ancoraPorIdentificador.set(identificador, ancora);

  if (ancora !== null) {
    exigir(!fotografia.ancoras.has(ancora));
    fotografia.ancoras.add(ancora);
  }

  // E os dados conforme o tipo.
  dadosPorTipo[registro["tipo"] as Tipo](registro["dados"]);
}

/** Todo link interno leva a uma âncora que existe, e o identificador dele é o da peça. */
function conferirLinks(fotografia: Fotografia, atual: unknown): void {
  // Lista: confere item a item.
  if (Array.isArray(atual)) {
    for (const item of atual) {
      conferirLinks(fotografia, item);
    }

    return;
  }

  // Valor simples não tem link.
  if (atual === null || typeof atual !== "object") {
    return;
  }

  // O link interno tem destino.
  const registro = objeto(atual);

  if (registro["tipo"] === "link-interno") {
    exigir(fotografia.ancoras.has(registro["ancora"] as string));

    if (registro["identificador"] !== undefined) {
      const ancora = fotografia.ancoraPorIdentificador.get(
        registro["identificador"] as string,
      );

      exigir(ancora === registro["ancora"]);
    }
  }

  // Desce pelos demais campos.
  for (const valor of Object.values(registro)) {
    conferirLinks(fotografia, valor);
  }
}

function conferirConteudo(
  valor: unknown,
  identificadores: Set<string>,
  exigirCompleto: boolean,
): void {
  // A forma do conteúdo.
  const fotografia: Fotografia = {
    identificadores: identificadores,
    ancoras: new Set<string>(),
    ancoraPorIdentificador: new Map<string, string | null>(),
  };

  const conferirDaPeca = conferirPeca.bind(null, fotografia) as Conferir;

  const camposDoConteudo: Campos = {
    formato: escolha([LIVRO_FORMATO_ATUAL]),
    codigo: conferirTexto,
    titulo: conferirTexto,
    subtitulo: conferirTexto,
    numero: conferirNumeroEditorial,
    pecas: lista(conferirDaPeca),
  };

  const opcionaisDoConteudo: Campos = {
    ancorasAntigas: objeto,
  };

  conferirEsquema(camposDoConteudo, opcionaisDoConteudo, valor);

  // Somente após checar integralmente a forma é seguro chamar o motor compartilhado.
  const conteudo = valor as LivroVersaoConteudoDto;
  const ancoras = fotografia.ancoras;

  // Âncora antiga aponta para uma atual e não é atual.
  for (const [antiga, destino] of Object.entries(
    conteudo.ancorasAntigas ?? {},
  )) {
    exigir(
      ANCORA.test(antiga) &&
        typeof destino === "string" &&
        ancoras.has(destino) &&
        !ancoras.has(antiga),
    );
  }

  // Os links, só quando se exige o conteúdo completo.
  if (exigirCompleto) {
    conferirLinks(fotografia, conteudo.pecas);
  }

  // E a árvore no motor compartilhado.
  const arvore: Parameters<typeof validarArvoreLivro>[0] = {
    pecas: conteudo.pecas,
    modo: "fotografia",
  };

  for (const pendencia of validarArvoreLivro(arvore)) {
    exigir(
      !exigirCompleto &&
        pendencia.gravidade !== LivroPendenciaGravidadeEnum.ESTRUTURAL,
    );
  }
}

/** Valida uma fotografia isolada, inclusive dados ricos e referências, para recuperação. */
export function validarConteudoLivro(valor: unknown): LivroVersaoConteudoDto {
  serializarCanonico(valor);
  conferirConteudo(valor, new Set<string>(), true);

  const conteudo = valor as LivroVersaoConteudoDto;

  return conteudo;
}

/** Rascunhos preservam pendências de conteúdo legítimas; a forma continua validada integralmente. */
export function validarEstruturaConteudoLivro(
  valor: unknown,
): LivroVersaoConteudoDto {
  serializarCanonico(valor);
  conferirConteudo(valor, new Set<string>(), false);

  const conteudo = valor as LivroVersaoConteudoDto;

  return conteudo;
}

function conferirConteudoDoPacote(
  identificadores: Set<string>,
  conteudo: unknown,
): void {
  conferirConteudo(conteudo, identificadores, true);
}

function codigoDoLivro(livro: LivroPacoteItemDto): string {
  const codigo = livro.codigo;

  return codigo;
}

function calcularHash(corpo: unknown): string {
  const hash = createHash("sha256")
    .update(serializarCanonico(corpo), "utf8")
    .digest("hex");

  return hash;
}

/** Recusa pacote malformado ou adulterado antes de qualquer acesso mutável ao banco. */
export function validarPacoteLivros(valor: unknown): LivroPacoteDto {
  // Só JSON dentro dos limites.
  serializarCanonico(valor);

  const identificadores = new Set<string>();
  const conferirDoConteudo = conferirConteudoDoPacote.bind(
    null,
    identificadores,
  ) as Conferir;

  // A forma do pacote.
  const camposDoItem: Campos = {
    codigo: escolha(CODIGOS),
    titulo: conferirTexto,
    ordem: conferirInteiro,
    numero: conferirNumeroEditorial,
    formato: escolha([LIVRO_FORMATO_ATUAL]),
    publicacaoData: conferirData,
    nota: conferirTextoOuNulo,
    conteudo: conferirDoConteudo,
  };

  const conferirItem = esquema(camposDoItem);

  const camposDoPacote: Campos = {
    formato: escolha([LIVRO_PACOTE_FORMATO_ATUAL]),
    exportacaoData: conferirData,
    livros: lista(conferirItem),
    sha256: conferirTexto,
  };

  conferirEsquema(camposDoPacote, SEM_CAMPOS, valor);

  const pacote = valor as LivroPacoteDto;

  // Os dois livros, um de cada.
  exigir(
    pacote.livros.length === 2 &&
      new Set(pacote.livros.map(codigoDoLivro)).size === 2,
  );

  // O que está fora do conteúdo bate com o de dentro.
  for (const livro of pacote.livros) {
    exigir(
      livro.codigo === livro.conteudo.codigo &&
        livro.titulo === livro.conteudo.titulo &&
        livro.numero === livro.conteudo.numero &&
        livro.formato === livro.conteudo.formato &&
        livro.titulo.trim().length > 0 &&
        livro.numero.trim().length > 0,
    );
  }

  // E o hash bate com o corpo.
  const corpo: Registro = {};

  Object.assign(corpo, pacote);
  delete corpo.sha256;

  exigir(HASH.test(pacote.sha256) && calcularHash(corpo) === pacote.sha256);

  return pacote;
}

/** Cria e valida o pacote completo; o hash cobre conteúdo e metadados originais. */
export function criarPacoteLivros(
  livros: readonly LivroPacoteItemDto[],
  exportacaoData = new Date().toISOString(),
): LivroPacoteDto {
  // O corpo que o hash cobre.
  const corpo = {
    formato: LIVRO_PACOTE_FORMATO_ATUAL,
    exportacaoData: exportacaoData,
    livros: livros,
  };

  // O pacote, validado antes de sair.
  const livroPacoteDto: LivroPacoteDto = {
    formato: LIVRO_PACOTE_FORMATO_ATUAL,
    exportacaoData: exportacaoData,
    livros: livros,
    sha256: calcularHash(corpo),
  };

  const pacote = validarPacoteLivros(livroPacoteDto);

  return pacote;
}
