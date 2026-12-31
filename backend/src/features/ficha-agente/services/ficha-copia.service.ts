import { Inject, Injectable } from "@nestjs/common";
import type {
    FichaAcervoInternoListarDto,
    FichaCriadaDto,
    FichaInternoCriarDto,
    FichaLeituraDto,
    FichaRecuperadaDto,
    FichaRecuperarDto,
    FichaResumoDto,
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
    type FichaCopiaInternoResumoDto,
    type FichaCopiasInternoListarDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
    BusinessException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { recuperarMotorDaRequisicao } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import {
    ARMAZENAMENTO_PROVEDOR,
    StorageFolderEnum,
    type StorageImageCopy,
    type StorageImageSaved,
    type StorageProvider,
} from "../../../core/storage";
import { FichaRepository } from "../../ficha/repositories/ficha.repository";
import { FichaService } from "../../ficha/services/ficha.service";
import { FichaAgenteService } from "./ficha-agente.service";

/** Um clique repetido chega junto: quem barra o segundo é o índice único do banco. */
const REGISTRO_REPETIDO = "23505";

const NOME_FICHA = "Ficha";

const MENSAGEM_SITE_ERRADO = "Traga a ficha pelo site do Contratados 5.";
const MENSAGEM_SEM_FICHA = "Diga qual ficha trazer.";
const MENSAGEM_JA_E_DA_5 = "Esta ficha já é do Contratados 5.";
const MENSAGEM_NAO_E_AGENTE = "Só a ficha de um agente pode ser trazida.";
const MENSAGEM_CIVIL = "O Civil ainda não existe no Contratados 5.";
const MENSAGEM_NAO_E_COPIA = "Esta ficha não veio da 4.1.4.";
const MENSAGEM_COPIA_REPETIDA = "Esta ficha já tem uma cópia. Apague a cópia para trazer de novo.";

/** O erro do banco, com o código do PostgreSQL. */
interface ErroBanco {
    readonly code?: string;
}

/**
 * Traz uma ficha da 4.1.4 para o Contratados 5 (m14-02). A original só é lida: a cópia é uma ficha
 * nova, com a própria imagem, e pode ser apagada e trazida de novo.
 */
@Injectable()
export class FichaCopiaService {
    constructor(
        private readonly fichaService: FichaService,
        private readonly fichaRepository: FichaRepository,
        private readonly fichaAgenteService: FichaAgenteService,
        @Inject(ARMAZENAMENTO_PROVEDOR)
        private readonly storageProvider: StorageProvider,
    ) {}

    /** As fichas de jogador da 4.1.4 de quem pediu, cada uma com a cópia dela. */
    async listarOriginais(usuarioAtivo: JwtPayload): Promise<readonly FichaAgenteOriginalResumoDto[]> {
        // As fichas antigas e as cópias já feitas.
        const fichaAcervoInternoListarDto: FichaAcervoInternoListarDto = {
            usuarioId: usuarioAtivo.sub,
            motor: TipoMotorEnum.V4,
        };

        const fichaCopiasInternoListarDto: FichaCopiasInternoListarDto = {
            usuarioId: usuarioAtivo.sub,
        };

        const [fichas, copias] = await Promise.all([
            this.fichaRepository.listarPorUsuario(fichaAcervoInternoListarDto),
            this.fichaRepository.listarCopias(fichaCopiasInternoListarDto),
        ]);

        // Cada cópia pela original dela.
        const copiaPorOriginal = new Map<number, FichaCopiaInternoResumoDto>();
        for (const copia of copias) {
            copiaPorOriginal.set(copia.fichaOrigemId, copia);
        }

        // Só agente vem.
        const originais: FichaAgenteOriginalResumoDto[] = [];
        for (const ficha of fichas) {
            if (ficha.tipo !== TipoFichaEnum.JOGADOR) continue;

            const copia = copiaPorOriginal.get(ficha.id);
            const fichaAgenteOriginalResumoDto: FichaAgenteOriginalResumoDto = {
                id: ficha.id,
                nome: ficha.nome,
                cor: ficha.cor ?? null,
                imagemUrl: ficha.imagemUrl,
                campanhaNome: ficha.campanhaNome,
                nivel: ficha.nivel,
                formacao: traduzirFormacao(ficha),
                copia: this.montarCopia(copia),
            };

            originais.push(fichaAgenteOriginalResumoDto);
        }

        return originais;
    }

    /** As cópias dos agentes das campanhas em que quem pediu é o Mestre. */
    async listarCopiasParaMestre(usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        const copias = await this.fichaService.listarCopiasParaMestre(usuarioAtivo);

        return copias;
    }

    /**
     * A ficha de onde uma cópia veio, como está agora e em texto. Basta editar a cópia: o Mestre da
     * campanha 5.0.0 em que ela entrou também monta o agente, sem ter acesso à original (m15-01).
     */
    async lerOriginal(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaLeituraDto> {
        // A cópia, que a pessoa tem de editar.
        const copia = await this.fichaAgenteService.recuperarFicha(dto, usuarioAtivo);
        if (!copia.podeEditar) throw new UnauthorizedAccessException();
        if (!copia.copiaDe) throw new BusinessException(MENSAGEM_NAO_E_COPIA);

        // A original.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: copia.copiaDe.fichaId,
        };

        const ficha = await this.fichaRepository.recuperarPorId(fichaRecuperarDto);
        if (!ficha) throw new ResourceNotFoundException(NOME_FICHA);

        // Em texto, parte por parte.
        const fichaLeituraDto: FichaLeituraDto = {
            id: ficha.id,
            nome: ficha.nome,
            partes: lerFichaAntiga(ficha.dados),
        };

        return fichaLeituraDto;
    }

    /** Cria a cópia, fora de campanha, com o que é igual nos dois sistemas já preenchido. */
    async trazerFicha(dto: FichaAgenteCopiaCriarDto, usuarioAtivo: JwtPayload): Promise<FichaAgenteRecuperadaDto> {
        // Só pelo site da 5.0.0, dizendo qual ficha.
        if (recuperarMotorDaRequisicao() !== TipoMotorEnum.V5) throw new BusinessException(MENSAGEM_SITE_ERRADO);
        if (!Number.isInteger(dto?.fichaId)) throw new BusinessException(MENSAGEM_SEM_FICHA);

        // A original, que tem de ser de quem pede.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const comPermissao = await this.fichaService.recuperarFichaComPermissao(fichaRecuperarDto, usuarioAtivo);
        const original = comPermissao.ficha;
        if (original.usuarioId !== usuarioAtivo.sub) throw new UnauthorizedAccessException();
        if (original.motor === TipoMotorEnum.V5) throw new BusinessException(MENSAGEM_JA_E_DA_5);
        if (original.tipo !== TipoFichaEnum.JOGADOR) throw new BusinessException(MENSAGEM_NAO_E_AGENTE);

        // A ficha nas regras novas.
        const fichaAntiga = {
            nome: original.nome,
            cor: original.cor ?? null,
            dados: original.dados,
        };

        const ficha = trazerFicha(fichaAntiga);
        if (!ficha) throw new BusinessException(MENSAGEM_CIVIL);
        const problema = conferirFicha(ficha);
        if (problema) throw new BusinessException(problema);

        // A imagem é copiada: apagar a cópia não apaga a da original.
        const imagem = await this.copiarImagem(original);

        // A gravação.
        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: null,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.JOGADOR,
            motor: TipoMotorEnum.V5,
            nome: ficha.nome,
            cor: ficha.cor,
            dados: separarDados(ficha) as never,
            imagemUrl: imagem?.caminho ?? null,
            fichaOrigemId: original.id,
        };

        const criada = await this.criarFicha(fichaInternoCriarDto, imagem);

        // A resposta é a cópia aberta.
        const copia = await this.abrirCopia(criada, usuarioAtivo);

        return copia;
    }

    private async abrirCopia(criada: FichaCriadaDto, usuarioAtivo: JwtPayload): Promise<FichaAgenteRecuperadaDto> {
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: criada.id,
        };

        const copia = await this.fichaAgenteService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);

        return copia;
    }

    private async copiarImagem(original: FichaRecuperadaDto): Promise<StorageImageSaved | null> {
        // Sem imagem não há o que copiar.
        if (original.imagemUrl === null) return null;

        // A cópia do arquivo.
        const storageImageCopy: StorageImageCopy = {
            caminho: original.imagemUrl,
            pasta: StorageFolderEnum.AGENTES,
        };

        const imagem = await this.storageProvider.copyImage(storageImageCopy);

        return imagem;
    }

    private async criarFicha(dto: FichaInternoCriarDto, imagem: StorageImageSaved | null): Promise<FichaCriadaDto> {
        try {
            const criada = await this.fichaRepository.criarFicha(dto);
            return criada;
        } catch (erro: unknown) {
            // A cópia não existe: a imagem dela também não.
            if (imagem) await this.storageProvider.deleteImage(imagem);
            const erroBanco = erro as ErroBanco;
            if (erroBanco.code !== REGISTRO_REPETIDO) throw erro;
            throw new ResourceConflictException(MENSAGEM_COPIA_REPETIDA);
        }
    }

    private montarCopia(copia: FichaCopiaInternoResumoDto | undefined): FichaAgenteOriginalResumoDto["copia"] {
        if (!copia) return null;

        const resumo = {
            id: copia.id,
            data: copia.criadaEm.toISOString(),
        };

        return resumo;
    }
}
