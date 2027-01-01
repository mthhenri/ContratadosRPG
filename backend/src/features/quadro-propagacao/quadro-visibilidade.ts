import type {
    QuadroAudienciaInternoDto,
    QuadroFioDto,
    QuadroFioInternoRecuperadoDto,
    QuadroLugarDto,
    QuadroLugarInternoRecuperadoDto,
    QuadroNotaDto,
    QuadroNotaInternoRecuperadaDto,
    QuadroPaginaDto,
    QuadroPaginaInternoRecuperadaDto,
} from "@contratados-rpg/shared/dtos/quadro";
import { TipoCampanhaMembroPapelEnum, TipoQuadroEnum } from "@contratados-rpg/shared/enums";

/**
 * Quem vê o quê no quadro, e quem recebe cada evento. Funções puras, usadas pela leitura REST
 * (`QuadroService`) e pela emissão (`QuadroPropagacaoService`) — as duas precisam da mesma regra.
 */

export interface LeitorQuadro {
    readonly usuarioId: number;
    readonly papel: TipoCampanhaMembroPapelEnum;
}

const AUDIENCIA_MESTRE: QuadroAudienciaInternoDto = {
    alvo: "MESTRE",
};

const AUDIENCIA_JOGADORES: QuadroAudienciaInternoDto = {
    alvo: "JOGADORES",
};

function ehMestre(leitor: LeitorQuadro): boolean {
    const mestre = leitor.papel === TipoCampanhaMembroPapelEnum.MESTRE;

    return mestre;
}

/** Autor de um item "Só eu vejo": o autor, se ainda joga, e o mestre; o espectador, nunca. */
function podeVerPrivado(leitor: LeitorQuadro, usuarioAutorId: number): boolean {
    const autorJogando =
        leitor.papel === TipoCampanhaMembroPapelEnum.JOGADOR && leitor.usuarioId === usuarioAutorId;
    const pode = ehMestre(leitor) || autorJogando;

    return pode;
}

export function podeVerLugar(leitor: LeitorQuadro, lugar: QuadroLugarInternoRecuperadoDto): boolean {
    if (lugar.quadro === TipoQuadroEnum.MESTRE) {
        const mestre = ehMestre(leitor);

        return mestre;
    }

    // Documento ocultado some do quadro dos jogadores para todos, sem perder o lugar.
    if (lugar.documento && !lugar.documento.revelado) {
        return false;
    }

    const pode = lugar.privadoAutorId === null || podeVerPrivado(leitor, lugar.privadoAutorId);

    return pode;
}

export function podeVerNota(leitor: LeitorQuadro, nota: QuadroNotaInternoRecuperadaDto): boolean {
    if (nota.quadroOrigem === TipoQuadroEnum.MESTRE) {
        const mestre = ehMestre(leitor);

        return mestre;
    }

    const pode = !nota.privado || podeVerPrivado(leitor, nota.usuarioAutorId);

    return pode;
}

/** Página solta: só quem a veria presa. A do mestre nunca chega aos outros. */
export function podeVerPagina(leitor: LeitorQuadro, pagina: QuadroPaginaInternoRecuperadaDto): boolean {
    if (pagina.quadroOrigem === TipoQuadroEnum.MESTRE) {
        const mestre = ehMestre(leitor);

        return mestre;
    }

    const pode =
        !pagina.privado || (pagina.usuarioAutorId !== null && podeVerPrivado(leitor, pagina.usuarioAutorId));

    return pode;
}

/** A audiência de quem vê o quadro inteiro. */
export function audienciaDoQuadro(quadro: TipoQuadroEnum): QuadroAudienciaInternoDto {
    const audiencia: QuadroAudienciaInternoDto =
        quadro === TipoQuadroEnum.MESTRE ? AUDIENCIA_MESTRE : AUDIENCIA_JOGADORES;

    return audiencia;
}

/** O mestre e as conexões do autor. */
function audienciaPrivada(usuarioAutorId: number): QuadroAudienciaInternoDto {
    const audiencia: QuadroAudienciaInternoDto = {
        alvo: "PRIVADO",
        usuarioAutorId: usuarioAutorId,
    };

    return audiencia;
}

export function audienciaDaPagina(pagina: QuadroPaginaInternoRecuperadaDto): QuadroAudienciaInternoDto {
    if (pagina.quadroOrigem === TipoQuadroEnum.MESTRE) {
        return AUDIENCIA_MESTRE;
    }

    const audiencia =
        pagina.privado && pagina.usuarioAutorId !== null
            ? audienciaPrivada(pagina.usuarioAutorId)
            : AUDIENCIA_JOGADORES;

    return audiencia;
}

export function projetarPagina(pagina: QuadroPaginaInternoRecuperadaDto): QuadroPaginaDto {
    const projetada: QuadroPaginaDto = {
        id: pagina.id,
        tipo: pagina.tipo,
        titulo: pagina.titulo,
        conteudoMarkdown: pagina.conteudoMarkdown,
        usuarioAutorId: pagina.usuarioAutorId,
        autorNome: pagina.autorNome,
        privado: pagina.privado,
        createdDate: pagina.createdDate,
        updatedDate: pagina.updatedDate,
    };

    return projetada;
}

export function audienciaDoLugar(lugar: QuadroLugarInternoRecuperadoDto): QuadroAudienciaInternoDto {
    if (lugar.quadro === TipoQuadroEnum.MESTRE) {
        return AUDIENCIA_MESTRE;
    }

    const audiencia =
        lugar.privadoAutorId === null ? AUDIENCIA_JOGADORES : audienciaPrivada(lugar.privadoAutorId);

    return audiencia;
}

/** Um fio é tão restrito quanto a ponta mais restrita. */
export function audienciaDoFio(fio: QuadroFioInternoRecuperadoDto): QuadroAudienciaInternoDto {
    const autores = new Set<number>();

    for (const autor of [fio.origemPrivadoAutorId, fio.destinoPrivadoAutorId]) {
        if (autor !== null) {
            autores.add(autor);
        }
    }

    // Pontas privadas de autores diferentes: nenhum dos dois pode ver a do outro, só o mestre.
    if (fio.quadro === TipoQuadroEnum.MESTRE || autores.size > 1) {
        return AUDIENCIA_MESTRE;
    }

    const [autor] = autores;
    const audiencia = autor === undefined ? AUDIENCIA_JOGADORES : audienciaPrivada(autor);

    return audiencia;
}

export function audienciaDaNota(
    nota: QuadroNotaInternoRecuperadaDto,
    quadro: TipoQuadroEnum,
): QuadroAudienciaInternoDto {
    if (quadro === TipoQuadroEnum.MESTRE) {
        return AUDIENCIA_MESTRE;
    }

    const audiencia = nota.privado ? audienciaPrivada(nota.usuarioAutorId) : AUDIENCIA_JOGADORES;

    return audiencia;
}

export function projetarLugar(lugar: QuadroLugarInternoRecuperadoDto): QuadroLugarDto {
    const projetado: QuadroLugarDto = {
        id: lugar.id,
        tipoItem: lugar.tipoItem,
        posicaoX: lugar.posicaoX,
        posicaoY: lugar.posicaoY,
        largura: lugar.largura,
        rotacao: lugar.rotacao,
        categoriaId: lugar.categoriaId,
        dosJogadores: lugar.dosJogadores,
        createdDate: lugar.createdDate,
        presoPorNome: lugar.presoPorNome,
        presoPeloMestre: lugar.presoPeloMestre,
        quando: lugar.quando,
        linhaZonaId: lugar.linhaZonaId,
        nota: lugar.nota,
        documento: lugar.documento,
        pagina: lugar.pagina,
    };

    return projetado;
}

export function projetarFio(fio: QuadroFioInternoRecuperadoDto): QuadroFioDto {
    // Trecho e ponto saem só da origem.
    const projetado: QuadroFioDto = {
        id: fio.id,
        lugarOrigemId: fio.lugarOrigemId,
        lugarDestinoId: fio.lugarDestinoId,
        rotulo: fio.rotulo,
        duvida: fio.duvida,
        ancoraOrigem: fio.ancoraOrigem,
        ancoraDestino: null,
    };

    return projetado;
}

export function projetarNota(nota: QuadroNotaInternoRecuperadaDto): QuadroNotaDto {
    const projetada: QuadroNotaDto = {
        id: nota.id,
        quadroOrigem: nota.quadroOrigem,
        titulo: nota.titulo,
        conteudoMarkdown: nota.conteudoMarkdown,
        usuarioAutorId: nota.usuarioAutorId,
        autorNome: nota.autorNome,
        privado: nota.privado,
        createdDate: nota.createdDate,
        updatedDate: nota.updatedDate,
    };

    return projetada;
}
