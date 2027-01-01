import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { obterMotor } from "@contratados-rpg/shared/motores/motor";
import { ResourceConflictException, ResourceNotFoundException } from "../../../core/exceptions";
import { recuperarMotorDaRequisicao } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CampanhaRepository } from "../repositories/campanha.repository";

interface RequisicaoDeRota {
    readonly route?: { readonly path?: string };
    readonly params: Readonly<Record<string, string | undefined>>;
    readonly user?: JwtPayload;
}

const NOME_CAMPANHA = "Campanha";

/** Toda rota de uma campanha começa assim, em qualquer módulo (`campanha/:campanhaId/quadro`). */
const ROTA_DE_CAMPANHA = /^\/campanha\/:(id|campanhaId)(\/|$)/;

/**
 * A campanha de uma versão das regras só abre no site dela (m15-02). Fica num guard porque as rotas de
 * uma campanha moram em nove módulos, e em qualquer uma delas o outro site leria dados que não entende.
 *
 * No site da 4.1.4, que não ganha tela nova, a campanha 5.0.0 não existe. No da 5.0.0, o membro recebe
 * um conflito (409), que a tela troca pelo caminho até o outro site; quem não é membro segue adiante e
 * ouve da service o mesmo "sem acesso" de qualquer campanha alheia.
 */
@Injectable()
export class CampanhaVersaoGuard implements CanActivate {
    constructor(private readonly campanhaRepository: CampanhaRepository) {}

    async canActivate(contexto: ExecutionContext): Promise<boolean> {
        // A campanha da rota e quem pede.
        const requisicao = contexto.switchToHttp().getRequest<RequisicaoDeRota>();
        const parametro = ROTA_DE_CAMPANHA.exec(requisicao.route?.path ?? "")?.[1];
        const id = Number(parametro && requisicao.params[parametro]);

        // Sem login ou com id que não é número, quem responde é a própria rota.
        if (!parametro || !requisicao.user || !Number.isSafeInteger(id)) {
            return true;
        }

        // A versão das regras da campanha contra a do site.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: id,
            usuarioId: requisicao.user.sub,
        };

        const versao = await this.campanhaRepository.recuperarVersao(campanhaMembroInternoRecuperarDto);
        const motorDoSite = recuperarMotorDaRequisicao();

        // Campanha inexistente fica com a rota, e a das regras do site passa.
        if (!versao || versao.motor === motorDoSite) {
            return true;
        }

        // No site da 4.1.4 a campanha 5.0.0 não existe.
        if (motorDoSite === TipoMotorEnum.V4) {
            throw new ResourceNotFoundException(NOME_CAMPANHA);
        }

        // Quem não é membro ouve a recusa da própria service.
        if (!versao.ehMembro) {
            return true;
        }

        // O membro fica sabendo que a campanha é do outro site.
        throw new ResourceConflictException(
            `Esta campanha é das regras ${obterMotor(versao.motor).versaoRegras}. Abra o site dessa versão para vê-la.`,
        );
    }
}
