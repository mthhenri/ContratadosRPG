import { Injectable } from "@nestjs/common";
import type {
    DocumentoLeituraConexaoInternoRemoverDto, DocumentoLeituraUsuarioInternoRemoverDto,
} from "@contratados-rpg/shared/dtos/documento";
import type { RolagemFichaRecortesInvalidarDto } from "@contratados-rpg/shared/dtos/rolagem";

/** O que um módulo pode querer saber, e o que vem em cada aviso. */
interface Avisos {
    readonly fichaMudou: { readonly id: number; readonly campanhaId: number | null };
    readonly fichaMudouDeRecorte: RolagemFichaRecortesInvalidarDto;
    readonly acessoMudou: DocumentoLeituraUsuarioInternoRemoverDto;
    readonly conexaoSaiu: DocumentoLeituraConexaoInternoRemoverDto;
}

type Ouvinte<TNome extends keyof Avisos> = (dados: Avisos[TNome]) => unknown;

/**
 * Avisos de um módulo da API para outro. Quem quer saber se inscreve, e quem avisa não conhece
 * ninguém: é o que deixa a ficha avisar o combate sem depender dele.
 */
@Injectable()
export class AvisosInternos {
    private readonly ouvintes = new Map<keyof Avisos, Ouvinte<never>[]>();

    /** Inscreve um módulo. Chamar uma vez só, quando a API sobe. */
    ouvir<TNome extends keyof Avisos>(nome: TNome, ouvinte: Ouvinte<TNome>): void {
        this.ouvintes.set(nome, [...(this.ouvintes.get(nome) ?? []), ouvinte]);
    }

    /** Termina quando todos os inscritos terminam. O erro de um deles chega a quem avisou. */
    async avisar<TNome extends keyof Avisos>(nome: TNome, dados: Avisos[TNome]): Promise<void> {
        const ouvintes = (this.ouvintes.get(nome) ?? []) as Ouvinte<TNome>[];
        await Promise.all(ouvintes.map((ouvinte) => ouvinte(dados)));
    }
}
