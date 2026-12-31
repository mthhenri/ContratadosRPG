import { Inject, Injectable } from "@nestjs/common";
import type {
    FichaLeituraDto, FichaRecuperarDto, FichaResumoDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { TipoFichaEnum, TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { lerFichaAntiga } from "@contratados-rpg/shared/motores/ler-ficha-antiga";
import { trazerFicha, traduzirFormacao } from "@contratados-rpg/shared/motores/trazer-ficha";
import {
    conferirFicha,
    separarDados,
    type FichaAgenteCopiaCriarDto,
    type FichaAgenteOriginalResumoDto,
    type FichaAgenteRecuperadaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
    ARMAZENAMENTO_PROVEDOR, StorageFolderEnum, type StorageProvider,
} from "../../../core/storage";
import {
    BusinessException, ResourceConflictException, ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { recuperarMotorDaRequisicao } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaRepository } from "../../ficha/repositories/ficha.repository";
import { FichaService } from "../../ficha/services/ficha.service";
import { FichaAgenteService } from "./ficha-agente.service";

/** Um clique repetido chega junto: quem barra o segundo é o índice único do banco. */
const REGISTRO_REPETIDO = "23505";

/**
 * Traz uma ficha da 4.1.4 para o Contratados 5 (m14-02). A original só é lida: a cópia é uma ficha
 * nova, com a própria imagem, e pode ser apagada e trazida de novo.
 */
@Injectable()
export class FichaCopiaService {
    constructor(
        private readonly fichaService: FichaService,
        private readonly fichaRepositorio: FichaRepository,
        private readonly fichaAgenteService: FichaAgenteService,
        @Inject(ARMAZENAMENTO_PROVEDOR)
        private readonly armazenamento: StorageProvider,
    ) {}

    /** As fichas de jogador da 4.1.4 de quem pediu, cada uma com a cópia dela. */
    async listarOriginais(
        usuarioAtivo: JwtPayload,
    ): Promise<readonly FichaAgenteOriginalResumoDto[]> {
        const usuarioId = usuarioAtivo.sub;
        const [fichas, copias] = await Promise.all([
            this.fichaRepositorio.listarPorUsuario({ usuarioId, motor: TipoMotorEnum.V4 }),
            this.fichaRepositorio.listarCopias({ usuarioId }),
        ]);
        const copiaPorOriginal = new Map(copias.map((copia) => [copia.fichaOrigemId, copia]));
        return fichas.filter(({ tipo }) => tipo === TipoFichaEnum.JOGADOR).map((ficha) => {
            const copia = copiaPorOriginal.get(ficha.id);
            return {
                id: ficha.id,
                nome: ficha.nome,
                cor: ficha.cor ?? null,
                imagemUrl: ficha.imagemUrl,
                campanhaNome: ficha.campanhaNome,
                nivel: ficha.nivel,
                formacao: traduzirFormacao(ficha),
                copia: copia ? { id: copia.id, data: copia.criadaEm.toISOString() } : null,
            };
        });
    }

    /** As cópias dos agentes das campanhas em que quem pediu é o Mestre. */
    listarCopiasParaMestre(usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        return this.fichaService.listarCopiasParaMestre(usuarioAtivo);
    }

    /**
     * A ficha de onde uma cópia veio, como está agora e em texto. Basta editar a cópia: o Mestre da
     * campanha 5.0.0 em que ela entrou também monta o agente, sem ter acesso à original (m15-01).
     */
    async lerOriginal(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaLeituraDto> {
        const { copiaDe, podeEditar } = await this.fichaAgenteService
            .recuperarFicha(dto, usuarioAtivo);
        if (!podeEditar) throw new UnauthorizedAccessException();
        if (!copiaDe) throw new BusinessException("Esta ficha não veio da 4.1.4.");
        const ficha = await this.fichaRepositorio.recuperarPorId({ id: copiaDe.fichaId });
        if (!ficha) throw new ResourceNotFoundException("Ficha");
        return { id: ficha.id, nome: ficha.nome, partes: lerFichaAntiga(ficha.dados) };
    }

    /** Cria a cópia, fora de campanha, com o que é igual nos dois sistemas já preenchido. */
    async trazerFicha(
        dto: FichaAgenteCopiaCriarDto, usuarioAtivo: JwtPayload,
    ): Promise<FichaAgenteRecuperadaDto> {
        if (recuperarMotorDaRequisicao() !== TipoMotorEnum.V5) {
            throw new BusinessException("Traga a ficha pelo site do Contratados 5.");
        }
        if (!Number.isInteger(dto?.fichaId)) throw new BusinessException("Diga qual ficha trazer.");
        const { ficha: original } = await this.fichaService.recuperarFichaComPermissao(
            { id: dto.fichaId }, usuarioAtivo,
        );
        if (original.usuarioId !== usuarioAtivo.sub) throw new UnauthorizedAccessException();
        if (original.motor === TipoMotorEnum.V5) {
            throw new BusinessException("Esta ficha já é do Contratados 5.");
        }
        if (original.tipo !== TipoFichaEnum.JOGADOR) {
            throw new BusinessException("Só a ficha de um agente pode ser trazida.");
        }
        const ficha = trazerFicha({
            nome: original.nome,
            cor: original.cor ?? null,
            dados: original.dados,
        });
        if (!ficha) {
            throw new BusinessException("O Civil ainda não existe no Contratados 5.");
        }
        const problema = conferirFicha(ficha);
        if (problema) throw new BusinessException(problema);

        const imagem = original.imagemUrl === null ? null : await this.armazenamento.copyImage({
            caminho: original.imagemUrl, pasta: StorageFolderEnum.AGENTES,
        });
        const { id } = await this.fichaRepositorio.criarFicha({
            campanhaId: null,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.JOGADOR,
            motor: TipoMotorEnum.V5,
            nome: ficha.nome,
            cor: ficha.cor,
            dados: separarDados(ficha) as never,
            imagemUrl: imagem?.caminho ?? null,
            fichaOrigemId: original.id,
        }).catch(async (erro: unknown) => {
            if (imagem) await this.armazenamento.deleteImage(imagem);
            if ((erro as { code?: string }).code !== REGISTRO_REPETIDO) throw erro;
            throw new ResourceConflictException(
                "Esta ficha já tem uma cópia. Apague a cópia para trazer de novo.",
            );
        });
        return this.fichaAgenteService.recuperarFicha({ id }, usuarioAtivo);
    }
}
