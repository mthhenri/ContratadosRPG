import type { LivroMudancaPublicadaDto, LivroPecaDto, LivroVersaoConteudoDto } from "@contratados-rpg/shared/dtos/livro";
import { LivroMudancaSituacaoEnum as Situacao, TipoRegraPecaEnum as Tipo } from "@contratados-rpg/shared/enums";
import { compararLivros, exportarLivroEmMarkdown } from "@contratados-rpg/shared/livro";
import { copyWith } from "../../../core/utils/copy-with.util";

interface Entrada {
    readonly peca: LivroPecaDto;
    readonly ancestrais: readonly LivroPecaDto[];
    readonly caminho: readonly string[];
}

/** O que um fragmento precisa saber para escolher as peças que mostra. */
interface Recorte {
    readonly oposto: ReadonlyMap<string, Entrada>;
    readonly subarvore: boolean;
    readonly cobertas?: Set<string>;
}

const ROTULOS: Record<Tipo, string> = {
    SECAO: "Seção",
    PARAGRAFO: "Parágrafo",
    EXEMPLO: "Exemplo",
    FORMULA: "Fórmula",
    NOTA: "Nota",
    LISTA: "Lista",
    TABELA: "Tabela",
    HABILIDADE: "Habilidade",
    CLASSE: "Classe",
    ARQUETIPO: "Arquétipo",
    SUBCLASSE: "Subclasse",
    ORIGENS: "Origens",
    ORIGEM: "Origem",
    TERMOS: "Termos",
    TERMO: "Termo",
    EQUIPAMENTOS: "Equipamentos",
    EQUIPAMENTO: "Equipamento",
    MODIFICACOES: "Modificações",
    MODIFICACAO: "Modificação",
    AMPLIFICADORES: "Amplificadores",
    AMPLIFICADOR: "Amplificador",
    MODULOS: "Módulos",
    NIVEIS_AMEACA: "Níveis de ameaça",
    FICHA_CRIATURA: "Ficha de criatura",
    HABILIDADE_CRIATURA: "Habilidade de criatura",
    ROTEIRO: "Roteiro",
    FAIXAS: "Faixas",
    GRADE: "Grade",
    ABERTURA: "Abertura",
    GENERICO: "Conteúdo",
};

/** Guarda cada peça pelo identificador, com o caminho e os pais dela. */
function indexarPecas(
    itens: readonly LivroPecaDto[],
    ancestrais: readonly LivroPecaDto[],
    caminho: readonly string[],
    indice: Map<string, Entrada>,
): void {
    for (const peca of itens) {
        // O rótulo é o título ou o nome; sem eles, o tipo.
        const dados = peca.dados as unknown as Record<string, unknown>;
        const nome = dados["titulo"] ?? dados["nome"];

        const rotulo = typeof nome === "string" && nome.trim() ? nome : ROTULOS[peca.tipo];

        const caminhoPeca = caminho.concat(rotulo);

        // Guarda a peça e desce pelas filhas.
        const entrada: Entrada = {
            peca: peca,
            ancestrais: ancestrais,
            caminho: caminhoPeca,
        };

        indice.set(peca.identificador, entrada);
        indexarPecas(peca.filhos, ancestrais.concat(peca), caminhoPeca, indice);
    }
}

function indexar(pecas: readonly LivroPecaDto[]): Map<string, Entrada> {
    const indice = new Map<string, Entrada>();

    indexarPecas(pecas, [], [], indice);

    return indice;
}

/** Marca apenas peças incluídas no recorte; uma peça existente do outro lado interrompe a subárvore. */
function recortarPeca(item: LivroPecaDto, recorte: Recorte): LivroPecaDto {
    // Marca a peça como coberta.
    recorte.cobertas?.add(item.identificador);

    // Leva só as filhas que não existem do outro lado.
    const filhos: LivroPecaDto[] = [];

    if (recorte.subarvore) {
        for (const filha of item.filhos) {
            if (!recorte.oposto.has(filha.identificador)) {
                const recortada = recortarPeca(filha, recorte);

                filhos.push(recortada);
            }
        }
    }

    // A peça com o recorte das filhas.
    const alteracoes: Partial<LivroPecaDto> = {
        filhos: filhos,
    };

    const peca = copyWith(item, alteracoes);

    return peca;
}

/** A tabela própria de ORIGENS precisa aparecer quando ela mudou, sem filhos iguais. */
function comoTabela(origens: LivroPecaDto): LivroPecaDto {
    const dadosAlterados = {
        emPares: false,
    };

    const dados = copyWith(origens.dados as object, dadosAlterados) as LivroPecaDto["dados"];

    const alteracoes: Partial<LivroPecaDto> = {
        tipo: Tipo.TABELA,
        dados: dados,
    };

    const tabela = copyWith(origens, alteracoes);

    return tabela;
}

/** Fragmento isolado: o exportador de livros ignora tabelas de layout em containers. */
function fragmento(livro: LivroVersaoConteudoDto, peca: LivroPecaDto, recorte: Recorte): string {
    // O recorte da peça, sozinho num livro sem título.
    const recortada = recortarPeca(peca, recorte);

    const exportavel = recortada.tipo === Tipo.ORIGENS && !recorte.subarvore ? comoTabela(recortada) : recortada;

    const alteracoes: Partial<LivroVersaoConteudoDto> = {
        titulo: "",
        subtitulo: "",
        pecas: [exportavel],
    };

    const isolado = copyWith(livro, alteracoes);

    // O Markdown dele.
    let markdown = exportarLivroEmMarkdown(isolado)
        .replace(/^# \n\n?/, "")
        .trim();

    // A habilidade diz a categoria.
    if (peca.tipo === Tipo.HABILIDADE) {
        const dados = peca.dados as { inicial: boolean; melhorada: boolean };

        const categorias = [dados.inicial ? "Inicial" : "", dados.melhorada ? "Melhorada" : ""].filter(Boolean);

        markdown += `\n\n**Categoria da habilidade:** ${categorias.join(" e ") || "Comum"}`;
    }

    // Alguns containers só carregam uma propriedade de apresentação em comentário no exportador.
    if (!markdown.replace(/<!--[\s\S]*?-->/g, "").trim()) {
        const dados = recortada.dados as unknown as Record<string, unknown>;
        const detalhe = dados["categoria"] ?? dados["variante"];

        const complemento = typeof detalhe === "string" ? `: ${detalhe}` : "";

        const resumo = `**${ROTULOS[recortada.tipo]}**${complemento}`;

        return resumo;
    }

    return markdown;
}

/** A âncora da peça mais próxima que ainda existe na publicação atual: ela própria ou um pai. */
function ancoraMaisProxima(candidatos: readonly LivroPecaDto[], depois: ReadonlyMap<string, Entrada>): string | null {
    for (let indice = candidatos.length - 1; indice >= 0; indice -= 1) {
        const ancora = depois.get(candidatos[indice].identificador)?.peca.ancora;

        if (ancora) {
            return ancora;
        }
    }

    return null;
}

/** Projeção pública do comparador canônico, sem fotografias integrais. */
export function montarMudancasPublicadas(
    anterior: LivroVersaoConteudoDto,
    atual: LivroVersaoConteudoDto,
): LivroMudancaPublicadaDto[] {
    // Os dois lados indexados e comparados.
    const antes = indexar(anterior.pecas);
    const depois = indexar(atual.pecas);
    const comparacao = compararLivros(anterior.pecas, atual.pecas);

    // Uma entrada por peça, sem repetir o que já veio dentro de outra.
    const agrupadas = new Map<string, LivroMudancaPublicadaDto>();
    const novasCobertas = new Set<string>();
    const removidasCobertas = new Set<string>();

    for (const mudanca of comparacao.mudancas) {
        const original = antes.get(mudanca.identificador);
        const corrente = depois.get(mudanca.identificador);
        const entrada = corrente ?? original!;
        const nova = mudanca.situacao === Situacao.NOVA;
        const removida = mudanca.situacao === Situacao.REMOVIDA;

        if (
            (nova && novasCobertas.has(mudanca.identificador)) ||
            (removida && removidasCobertas.has(mudanca.identificador))
        ) {
            continue;
        }

        const anteriorAgrupada = agrupadas.get(mudanca.identificador);

        if (anteriorAgrupada) {
            // O comparador emite ALTERADA e depois MOVIDA; a localização fica na mesma entrada.
            const localizacao: Partial<LivroMudancaPublicadaDto> = {
                caminhoAnterior: original?.caminho ?? null,
                posicao: mudanca.posicao ?? null,
            };

            agrupadas.set(mudanca.identificador, copyWith(anteriorAgrupada, localizacao));
            continue;
        }

        const candidatos = corrente ? corrente.ancestrais.concat(corrente.peca) : (original?.ancestrais ?? []);

        const ancoraAtual = ancoraMaisProxima(candidatos, depois);

        const movimento = mudanca.situacao === Situacao.MOVIDA;

        let antesMarkdown: string | null = null;

        if (original && !movimento) {
            const recorteAnterior: Recorte = {
                oposto: depois,
                subarvore: removida,
                cobertas: removida ? removidasCobertas : undefined,
            };

            antesMarkdown = fragmento(anterior, original.peca, recorteAnterior);
        }

        let depoisMarkdown: string | null = null;

        if (corrente && !movimento) {
            const recorteAtual: Recorte = {
                oposto: antes,
                subarvore: nova,
                cobertas: nova ? novasCobertas : undefined,
            };

            depoisMarkdown = fragmento(atual, corrente.peca, recorteAtual);
        }

        const livroMudancaPublicadaDto: LivroMudancaPublicadaDto = {
            identificador: mudanca.identificador,
            situacao: mudanca.situacao,
            caminho: entrada.caminho,
            caminhoAnterior: movimento ? (original?.caminho ?? null) : null,
            antesMarkdown: antesMarkdown,
            depoisMarkdown: depoisMarkdown,
            ancoraAtual: ancoraAtual,
            campos: mudanca.campos ?? [],
            posicao: mudanca.posicao ?? null,
        };

        agrupadas.set(mudanca.identificador, livroMudancaPublicadaDto);
    }

    // Na ordem em que apareceram.
    const mudancas = Array.from(agrupadas.values());

    return mudancas;
}
