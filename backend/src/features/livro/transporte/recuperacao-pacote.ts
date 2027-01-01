import { createHash } from "node:crypto";
import type {
  LivroRecuperacaoDto,
  LivroRecuperacaoEstadoDto,
} from "@contratados-rpg/shared/dtos/livro";
import { BookToolException } from "../exceptions/book-tool.exception";
import {
  serializarCanonico,
  validarEstruturaConteudoLivro,
} from "./pacote-livros";

type Registro = Record<string, unknown>;

const CHAVES_DA_RECUPERACAO = "alvo,criacaoData,estados,formato,sha256";
const CODIGOS_DOS_ESTADOS = "guia,sistema";
const BANCO_LOCAL = "contratados_rpg";
const HOSTS_LOCAIS: readonly string[] = ["localhost", "127.0.0.1"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLECAO_PECAS = "pecas";
const COLECAO_VERSOES = "versoes";
const COLECAO_ANCORAS = "ancoras";

type Colecao =
  typeof COLECAO_PECAS | typeof COLECAO_VERSOES | typeof COLECAO_ANCORAS;

const COLECOES: readonly Colecao[] = [
  COLECAO_PECAS,
  COLECAO_VERSOES,
  COLECAO_ANCORAS,
];

/** Os ids já vistos nos estados anteriores: nenhum registro aparece duas vezes. */
interface Vistos {
  readonly pecas: Set<number>;
  readonly versoes: Set<number>;
  readonly ancoras: Set<number>;
  readonly identificadores: Set<string>;
}

export function criarRecuperacao(
  valor: Omit<LivroRecuperacaoDto, "sha256">,
): LivroRecuperacaoDto {
  // O corpo, numa ordem fixa de campos.
  const corpo = {
    formato: valor.formato,
    criacaoData: valor.criacaoData,
    alvo: valor.alvo,
    estados: valor.estados,
  };

  // O resumo do corpo.
  const resumo = createHash("sha256")
    .update(serializarCanonico(corpo))
    .digest("hex");

  // O corpo com o resumo.
  const livroRecuperacaoDto: LivroRecuperacaoDto = {
    formato: valor.formato,
    criacaoData: valor.criacaoData,
    alvo: valor.alvo,
    estados: valor.estados,
    sha256: resumo,
  };

  return livroRecuperacaoDto;
}

function registro(valor: unknown): Registro {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) {
    throw new BookToolException("Recuperação malformada.");
  }

  const resultado = valor as Registro;

  return resultado;
}

function ehInteiroPositivo(valor: unknown): boolean {
  const inteiroPositivo = Number.isSafeInteger(valor) && Number(valor) > 0;

  return inteiroPositivo;
}

function ehData(valor: unknown): boolean {
  const valida =
    typeof valor === "string" && Number.isFinite(Date.parse(valor));

  return valida;
}

function codigoDoEstado(entrada: unknown): unknown {
  const codigo = registro(entrada).codigo;

  return codigo;
}

function conferirAlvo(valor: unknown): void {
  const alvo = registro(valor);

  if (
    !HOSTS_LOCAIS.includes(String(alvo.host)) ||
    !ehInteiroPositivo(alvo.porta) ||
    Number(alvo.porta) > 65535 ||
    alvo.nome !== BANCO_LOCAL ||
    typeof alvo.sistemaIdentificador !== "string" ||
    !/^\d+$/.test(alvo.sistemaIdentificador) ||
    !ehInteiroPositivo(alvo.bancoOid)
  ) {
    throw new BookToolException("Alvo de recuperação inválido.");
  }
}

/** As colunas que toda linha tem. */
function conferirBase(linha: Registro): void {
  if (
    !ehInteiroPositivo(linha.id) ||
    !ehData(linha.created_date) ||
    !ehData(linha.updated_date) ||
    linha.is_deleted !== false ||
    !(linha.deleted_date === null || ehData(linha.deleted_date))
  ) {
    throw new BookToolException("Registro da recuperação inválido.");
  }
}

function conferirPeca(linha: Registro, vistos: Vistos): void {
  if (
    typeof linha.identificador !== "string" ||
    !UUID.test(linha.identificador) ||
    vistos.identificadores.has(linha.identificador) ||
    !ehInteiroPositivo(linha.tipo_regra_peca_id) ||
    !ehInteiroPositivo(linha.revisao) ||
    !Number.isInteger(linha.ordem) ||
    Number(linha.ordem) < 0 ||
    !(linha.ancora === null || typeof linha.ancora === "string")
  ) {
    throw new BookToolException("Peça da recuperação inválida.");
  }

  registro(linha.dados);
  vistos.identificadores.add(linha.identificador);
}

function conferirAncora(linha: Registro): void {
  if (
    !ehInteiroPositivo(linha.regra_peca_id) ||
    typeof linha.ancora !== "string" ||
    !linha.ancora.trim()
  ) {
    throw new BookToolException("Âncora da recuperação inválida.");
  }
}

function conferirVersao(linha: Registro, codigo: unknown): void {
  if (
    !ehInteiroPositivo(linha.tipo_livro_versao_situacao_id) ||
    !ehInteiroPositivo(linha.usuario_id) ||
    !ehInteiroPositivo(linha.formato) ||
    typeof linha.numero !== "string" ||
    !ehData(linha.publicacao_data) ||
    !(linha.nota === null || typeof linha.nota === "string")
  ) {
    throw new BookToolException("Versão da recuperação inválida.");
  }

  const conteudo = validarEstruturaConteudoLivro(linha.conteudo);

  if (
    conteudo.codigo !== codigo ||
    conteudo.numero !== linha.numero ||
    conteudo.formato !== linha.formato
  ) {
    throw new BookToolException(
      "Metadados da fotografia de recuperação divergentes.",
    );
  }
}

/** Nada aponta para fora do estado, e a árvore não tem ciclo. */
function conferirReferencias(estado: LivroRecuperacaoEstadoDto): void {
  const paiPorId = new Map<number, number | null>();

  for (const peca of estado.pecas) {
    // Toda peça pelo id, com o pai.
    paiPorId.set(peca.id, peca.peca_pai_id);
  }

  // Pai e peça de âncora têm de estar no próprio estado.
  for (const peca of estado.pecas) {
    if (peca.peca_pai_id !== null && !paiPorId.has(peca.peca_pai_id)) {
      throw new BookToolException("Referência externa à recuperação.");
    }
  }

  for (const ancora of estado.ancoras) {
    if (!paiPorId.has(ancora.regra_peca_id)) {
      throw new BookToolException("Referência externa à recuperação.");
    }
  }

  // Subindo pelos pais, nenhuma peça se repete.
  for (const peca of estado.pecas) {
    const percorridas = new Set<number>();
    let atual: number | null = peca.id;

    while (atual !== null) {
      if (percorridas.has(atual)) {
        throw new BookToolException("Ciclo na árvore de recuperação.");
      }

      percorridas.add(atual);
      atual = paiPorId.get(atual) ?? null;
    }
  }
}

function conferirEstado(entrada: unknown, vistos: Vistos): void {
  const estado = registro(entrada);

  // As três coleções são listas.
  for (const colecao of COLECOES) {
    if (!Array.isArray(estado[colecao])) {
      throw new BookToolException("Coleção da recuperação inválida.");
    }
  }

  // Livro ausente não traz registro.
  if (estado.livro === null) {
    for (const colecao of COLECOES) {
      if ((estado[colecao] as unknown[]).length) {
        throw new BookToolException("Livro ausente tem registros.");
      }
    }

    return;
  }

  // O livro é o do estado e está ativo.
  const livro = registro(estado.livro);

  if (
    livro.codigo !== estado.codigo ||
    livro.is_deleted !== false ||
    typeof livro.titulo !== "string" ||
    !Number.isInteger(livro.ordem)
  ) {
    throw new BookToolException("Livro de recuperação inválido.");
  }

  conferirBase(livro);

  // Cada linha é do livro, não se repete e tem a forma da coleção.
  for (const colecao of COLECOES) {
    for (const valorLinha of estado[colecao] as unknown[]) {
      const linha = registro(valorLinha);

      conferirBase(linha);

      if (
        linha.livro_id !== livro.id ||
        vistos[colecao].has(Number(linha.id))
      ) {
        throw new BookToolException(
          "Escopo ou identidade de recuperação inválido.",
        );
      }

      vistos[colecao].add(Number(linha.id));

      if (colecao === COLECAO_PECAS) {
        conferirPeca(linha, vistos);
      } else if (colecao === COLECAO_ANCORAS) {
        conferirAncora(linha);
      } else {
        conferirVersao(linha, estado.codigo);
      }
    }
  }

  // E nada aponta para fora.
  conferirReferencias(estado as unknown as LivroRecuperacaoEstadoDto);
}

/** Valida limites relacionais além do hash, antes de qualquer escrita. */
export function validarRecuperacao(valor: unknown): LivroRecuperacaoDto {
  // O corpo é o pacote sem o resumo.
  const pacote = registro(valor);
  const sha256 = pacote.sha256;

  const corpo: Registro = {};

  Object.assign(corpo, pacote);
  delete corpo.sha256;

  // A forma e a integridade.
  if (
    Object.keys(pacote).sort().join(",") !== CHAVES_DA_RECUPERACAO ||
    pacote.formato !== 1 ||
    !ehData(pacote.criacaoData) ||
    typeof sha256 !== "string" ||
    criarRecuperacao(corpo as unknown as Omit<LivroRecuperacaoDto, "sha256">)
      .sha256 !== sha256
  ) {
    throw new BookToolException(
      "Recuperação incompatível ou integridade inválida.",
    );
  }

  // O alvo é o banco local.
  conferirAlvo(pacote.alvo);

  // Os dois livros, e só eles.
  if (
    !Array.isArray(pacote.estados) ||
    pacote.estados.length !== 2 ||
    pacote.estados.map(codigoDoEstado).sort().join(",") !== CODIGOS_DOS_ESTADOS
  ) {
    throw new BookToolException("Conjunto da recuperação inválido.");
  }

  // Cada estado conferido, sem registro repetido entre eles.
  const vistos: Vistos = {
    pecas: new Set<number>(),
    versoes: new Set<number>(),
    ancoras: new Set<number>(),
    identificadores: new Set<string>(),
  };

  for (const entrada of pacote.estados) {
    conferirEstado(entrada, vistos);
  }

  const recuperacao = valor as LivroRecuperacaoDto;

  return recuperacao;
}
