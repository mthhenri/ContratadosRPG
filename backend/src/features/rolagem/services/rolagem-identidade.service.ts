import { Injectable } from "@nestjs/common";
import type { FichaRolagemIdentidadeAvaliarDto } from "@contratados-rpg/shared/dtos/ficha";
import type {
    RolagemExcluidaDto,
    RolagemExclusaoIdentidadeRecortarDto,
    RolagemIdentidadeRecortarDto,
    RolagemResumoDto,
} from "@contratados-rpg/shared/dtos/rolagem";
import { FichaService } from "../../ficha/services/ficha.service";

/** Aplica o árbitro de ficha sem alterar o histórico persistido nem textos autorais. */
@Injectable()
export class RolagemIdentidadeService {
    constructor(private readonly fichaService: FichaService) {}

    async recortarRolagens(dto: RolagemIdentidadeRecortarDto): Promise<RolagemResumoDto[]> {
        // As fichas que aparecem, cada uma avaliada uma vez só.
        const fichas = new Set<number>();
        for (const rolagem of dto.rolagens) {
            if (rolagem.fichaId !== null) fichas.add(rolagem.fichaId);
        }

        const avaliacoes: Promise<boolean>[] = [];
        for (const fichaId of fichas) {
            const fichaRolagemIdentidadeAvaliarDto: FichaRolagemIdentidadeAvaliarDto = {
                fichaId: fichaId,
                usuarioId: dto.usuarioId,
            };

            const avaliacao = this.fichaService.avaliarIdentidadeRolagem(fichaRolagemIdentidadeAvaliarDto);
            avaliacoes.push(avaliacao);
        }

        const respostas = await Promise.all(avaliacoes);

        // Quais delas a pessoa não pode identificar.
        const reservadas = new Set<number>();
        let posicao = 0;
        for (const fichaId of fichas) {
            if (respostas[posicao]) reservadas.add(fichaId);
            posicao += 1;
        }

        // Cada rolagem, com ou sem a identidade.
        const rolagens: RolagemResumoDto[] = [];
        for (const rolagem of dto.rolagens) {
            const reservada = rolagem.fichaId !== null && reservadas.has(rolagem.fichaId);
            const recortada = reservada ? this.reservarIdentidade(rolagem) : rolagem;
            rolagens.push(recortada);
        }

        return rolagens;
    }

    async recortarExclusao(dto: RolagemExclusaoIdentidadeRecortarDto): Promise<RolagemExcluidaDto> {
        // Sem ficha não há o que reservar.
        const rolagem = dto.rolagem;
        if (rolagem.fichaId === null) return rolagem;

        const fichaRolagemIdentidadeAvaliarDto: FichaRolagemIdentidadeAvaliarDto = {
            fichaId: rolagem.fichaId,
            usuarioId: dto.usuarioId,
        };

        const reservada = await this.fichaService.avaliarIdentidadeRolagem(fichaRolagemIdentidadeAvaliarDto);
        if (!reservada) return rolagem;

        // O aviso sai sem o vínculo com a ficha.
        const rolagemExcluidaDto: RolagemExcluidaDto = {
            id: rolagem.id,
            fichaId: null,
            campanhaId: rolagem.campanhaId,
            visibilidade: rolagem.visibilidade,
        };

        return rolagemExcluidaDto;
    }

    /** A rolagem sem nada que diga de quem é a ficha. */
    private reservarIdentidade(rolagem: RolagemResumoDto): RolagemResumoDto {
        const rolagemResumoDto: RolagemResumoDto = {
            id: rolagem.id,
            fichaId: null,
            encontroCombatenteId: null,
            campanhaId: rolagem.campanhaId,
            usuarioId: rolagem.usuarioId,
            nomeAutor: rolagem.nomeAutor,
            nomeFicha: null,
            rotulo: rolagem.rotulo,
            formula: rolagem.formula,
            visibilidade: rolagem.visibilidade,
            resultado: rolagem.resultado,
            createdDate: rolagem.createdDate,
            corFicha: null,
            identidadeReservada: true,
        };

        return rolagemResumoDto;
    }
}
