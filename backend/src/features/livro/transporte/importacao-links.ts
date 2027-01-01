import type { LivroPecaDto, LivroVersaoConteudoDto } from "@contratados-rpg/shared/dtos/livro";
import { validarArvoreLivro } from "@contratados-rpg/shared/livro";
import { BookToolException } from "../exceptions/book-tool.exception";
import { copyWith } from "../../../core/utils/copy-with.util";

const TIPO_LINK_INTERNO = "link-interno";

interface Destinos {
    readonly porAncora: Map<string, string>;
    readonly ancorasAntigas: Readonly<Record<string, string>> | undefined;
}

/** Guarda o identificador de cada peça que tem âncora. */
function registrarDestinos(pecas: readonly LivroPecaDto[], porAncora: Map<string, string>): void {
    for (const peca of pecas) {
        if (peca.ancora) {
            porAncora.set(peca.ancora, peca.identificador);
        }

        registrarDestinos(peca.filhos, porAncora);
    }
}

function adaptarValor(valor: unknown, destinos: Destinos): unknown {
    if (Array.isArray(valor)) {
        // Cada item da lista é adaptado.
        const itens: unknown[] = [];

        for (const item of valor) {
            const adaptado = adaptarValor(item, destinos);

            itens.push(adaptado);
        }

        return itens;
    }

    // Valor simples passa como está.
    if (!valor || typeof valor !== "object") {
        return valor;
    }

    const registro = valor as Record<string, unknown>;

    // No link, a âncora vale a atual e o identificador é o do destino.
    if (registro.tipo === TIPO_LINK_INTERNO) {
        const original = typeof registro.ancora === "string" ? registro.ancora : "";
        const ancora = destinos.ancorasAntigas?.[original] ?? original;
        const identificador = destinos.porAncora.get(ancora);

        if (!identificador) {
            throw new BookToolException(`Link interno sem destino: ${original}.`);
        }

        if (registro.identificador && registro.identificador !== identificador) {
            throw new BookToolException("Identidade de link divergente da âncora.");
        }

        const alteracoes: Record<string, unknown> = {
            identificador: identificador,
            ancora: ancora,
        };

        const link = copyWith(registro, alteracoes);

        return link;
    }

    // Nos demais objetos, desce por cada campo.
    const entradas: [string, unknown][] = [];

    for (const [chave, item] of Object.entries(registro)) {
        const adaptado = adaptarValor(item, destinos);

        entradas.push([chave, adaptado]);
    }

    const resultado: Record<string, unknown> = Object.fromEntries(entradas);

    return resultado;
}

/** Converte destinos congelados em identidades estáveis editáveis na Oficina. */
export function adaptarFotografiaTrabalho(conteudo: LivroVersaoConteudoDto): LivroVersaoConteudoDto {
    // As âncoras de todas as peças.
    const destinos: Destinos = {
        porAncora: new Map<string, string>(),
        ancorasAntigas: conteudo.ancorasAntigas,
    };

    registrarDestinos(conteudo.pecas, destinos.porAncora);

    // Os links passam a apontar por identificador.
    const trabalho = adaptarValor(conteudo, destinos) as LivroVersaoConteudoDto;

    // O resultado tem de ser uma cópia de trabalho sem pendência.
    const arvore: Parameters<typeof validarArvoreLivro>[0] = {
        pecas: trabalho.pecas,
        modo: "trabalho",
    };

    const pendencias = validarArvoreLivro(arvore);

    if (pendencias.length) {
        const mensagens: string[] = [];

        for (const pendencia of pendencias) {
            mensagens.push(pendencia.mensagem);
        }

        throw new BookToolException(`Trabalho inválido: ${mensagens.join("; ")}`);
    }

    return trabalho;
}
