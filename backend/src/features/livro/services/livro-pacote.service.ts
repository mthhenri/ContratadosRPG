import { Injectable } from "@nestjs/common";
import type { LivroPacoteDto, LivroPacoteItemDto } from "@contratados-rpg/shared/dtos/livro";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { BusinessException, UnauthorizedAccessException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { LivroPacoteRepository } from "../repositories/livro-pacote.repository";
import { criarPacoteLivros } from "../transporte/pacote-livros";

/** Os dois livros que o pacote leva, e só eles. */
const CODIGOS_DO_PACOTE: readonly string[] = ["sistema", "guia"];

function temOsDoisLivros(livros: readonly LivroPacoteItemDto[]): boolean {
    const codigos = new Set<string>();

    for (const livro of livros) {
        codigos.add(livro.codigo);
    }

    let completo = livros.length === CODIGOS_DO_PACOTE.length;

    for (const codigo of CODIGOS_DO_PACOTE) {
        if (!codigos.has(codigo)) {
            completo = false;
        }
    }

    return completo;
}

@Injectable()
export class LivroPacoteService {
    constructor(private readonly livroPacoteRepository: LivroPacoteRepository) {}

    /** Exporta somente as duas publicações atuais; autorização independe da controller. */
    async exportarPublicados(usuarioAtivo: JwtPayload): Promise<LivroPacoteDto> {
        // Só administrador exporta.
        if (usuarioAtivo?.tipo !== TipoUsuarioEnum.ADMIN) {
            throw new UnauthorizedAccessException("Somente administradores podem exportar os livros publicados.");
        }

        // Os dois livros, cada um com publicação.
        const livros = await this.livroPacoteRepository.listarPublicacoesAtuais();

        if (!temOsDoisLivros(livros)) {
            throw new BusinessException("Sistema e Guia precisam ter uma versão publicada para exportação.");
        }

        // O pacote montado já sai validado.
        try {
            const pacote = criarPacoteLivros(livros);

            return pacote;
        } catch {
            throw new BusinessException(
                "As publicações não formam um pacote válido. Confira conteúdo e referências dos livros.",
            );
        }
    }
}
