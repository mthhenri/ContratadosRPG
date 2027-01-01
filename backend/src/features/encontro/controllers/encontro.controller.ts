import { Controller, Delete, Get, Param, ParseIntPipe, Post, Put, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type {
    EncontroCombatenteAdicionarDto,
    EncontroCombatenteCondicaoAtribuirDto,
    EncontroCombatenteCondicaoRemoverDto,
    EncontroCombatenteDadosAlterarDto,
    EncontroCombatenteEnergiaAjustarDto,
    EncontroCombatenteIdentidadeAlterarDto,
    EncontroCombatenteImagemAlterarDto,
    EncontroCombatenteImagemExcluirDto,
    EncontroCombatenteIniciativaAtribuirDto,
    EncontroCombatenteIniciativaFormulaAlterarDto,
    EncontroCombatenteRemoverDto,
    EncontroCombatenteVidaAjustarDto,
    EncontroEmpateOrdenarDto,
    EncontroIniciarDto,
    EncontroIniciativaPedidoDto,
    EncontroIniciativaRolarDto,
    EncontroListarDto,
    EncontroMontagemCombatenteAdicionarDto,
    EncontroRecuperadoDto,
    EncontroRecuperarDto,
    EncontroResumoDto,
    EncontroTurnoAvancarDto,
    EncontroTurnoVoltarDto,
} from "@contratados-rpg/shared/dtos/encontro";
import { montarArquivoImagem } from "../../../core/storage";
import { ActiveUser, BodyOrEmpty } from "../../../core/decorators";
import { DocumentarController } from "../../../core/openapi";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { EncontroService } from "../services/encontro.service";

/**
 * Endpoints do Encontro de Combate (m7-03) — rotas **protegidas**, sem prefixo comum:
 * `campanha/:id/encontro` para listar e `encontro/:id/...` para o encontro em si. Criar
 * (`POST campanha/:id/encontro`) e encerrar (`POST encontro/:id/encerrar`) mantêm a URL, mas vivem
 * no `CenaController` desde a m7-22 — o ciclo de vida do encontro é o da cena-mãe.
 * Controller burra: só monta o DTO com o `id` do `@Param` (microinteligência sancionada — §7.1) e
 * repassa à service. Permissões vivem na service.
 */
@Controller()
@DocumentarController("Encontros")
export class EncontroController {
    constructor(private readonly encontroService: EncontroService) {}

    @Get("campanha/:id/encontro")
    async listarPorCampanha(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroResumoDto[]> {
        const encontroListarDto: EncontroListarDto = {
            campanhaId: id,
        };

        const resposta = await this.encontroService.listarPorCampanha(encontroListarDto, usuarioAtivo);

        return resposta;
    }

    @Get("encontro/:id")
    async recuperar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: id,
        };

        const resposta = await this.encontroService.recuperarEncontro(encontroRecuperarDto, usuarioAtivo);

        return resposta;
    }

    @Post("encontro/:id/combatente")
    async adicionarCombatente(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteAdicionarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroMontagemCombatenteAdicionarDto: EncontroMontagemCombatenteAdicionarDto = {
            encontroId: id,
            fichaId: dto.fichaId,
            nomeAvulso: dto.nomeAvulso,
            vidaMaximaAvulso: dto.vidaMaximaAvulso,
            cadencia: dto.cadencia,
            turnosPorRodada: dto.turnosPorRodada,
            corAvulso: dto.corAvulso,
            dadosAvulso: dto.dadosAvulso,
        };

        const resposta = await this.encontroService.adicionarCombatente(
            encontroMontagemCombatenteAdicionarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Delete("encontro/combatente/:id")
    async removerCombatente(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteRemoverDto: EncontroCombatenteRemoverDto = {
            id: id,
        };

        const resposta = await this.encontroService.removerCombatente(encontroCombatenteRemoverDto, usuarioAtivo);

        return resposta;
    }

    @Put("encontro/combatente/:id/identidade")
    async alterarIdentidadeAvulso(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteIdentidadeAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteIdentidadeAlterarDto: EncontroCombatenteIdentidadeAlterarDto = {
            id: id,
            cor: dto.cor,
        };

        const resposta = await this.encontroService.alterarIdentidadeAvulso(
            encontroCombatenteIdentidadeAlterarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Put("encontro/combatente/:id/dados")
    async alterarDadosAvulso(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteDadosAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteDadosAlterarDto: EncontroCombatenteDadosAlterarDto = {
            id: id,
            dados: dto.dados,
        };

        const resposta = await this.encontroService.alterarDadosAvulso(encontroCombatenteDadosAlterarDto, usuarioAtivo);

        return resposta;
    }

    @Put("encontro/:id/empate")
    async ordenarEmpate(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroEmpateOrdenarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroEmpateOrdenarDto: EncontroEmpateOrdenarDto = {
            encontroId: id,
            combatenteIds: dto.combatenteIds,
        };

        const resposta = await this.encontroService.ordenarEmpate(encontroEmpateOrdenarDto, usuarioAtivo);

        return resposta;
    }

    @Post("encontro/combatente/:id/imagem")
    @UseInterceptors(FileInterceptor("arquivo"))
    async alterarImagemAvulso(
        @Param("id", ParseIntPipe) id: number,
        @UploadedFile() arquivo: Express.Multer.File | undefined,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteImagemAlterarDto: EncontroCombatenteImagemAlterarDto = {
            id: id,
            arquivo: montarArquivoImagem(arquivo),
        };

        const resposta = await this.encontroService.alterarImagemAvulso(
            encontroCombatenteImagemAlterarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Delete("encontro/combatente/:id/imagem")
    async excluirImagemAvulso(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteImagemExcluirDto: EncontroCombatenteImagemExcluirDto = {
            id: id,
        };

        const resposta = await this.encontroService.excluirImagemAvulso(
            encontroCombatenteImagemExcluirDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Put("encontro/combatente/:id/iniciativa")
    async atribuirIniciativa(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteIniciativaAtribuirDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteIniciativaAtribuirDto: EncontroCombatenteIniciativaAtribuirDto = {
            id: id,
            iniciativa: dto.iniciativa,
        };

        const resposta = await this.encontroService.atribuirIniciativa(
            encontroCombatenteIniciativaAtribuirDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Put("encontro/combatente/:id/iniciativa/formula")
    async alterarFormulaIniciativa(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteIniciativaFormulaAlterarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteIniciativaFormulaAlterarDto: EncontroCombatenteIniciativaFormulaAlterarDto = {
            id: id,
            formula: dto.formula,
        };

        const resposta = await this.encontroService.alterarFormulaIniciativa(
            encontroCombatenteIniciativaFormulaAlterarDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Post("encontro/:id/iniciar")
    async iniciar(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroIniciarDto: EncontroIniciarDto = {
            id: id,
        };

        const resposta = await this.encontroService.iniciarEncontro(encontroIniciarDto, usuarioAtivo);

        return resposta;
    }

    @Post("encontro/:id/turno/avancar")
    async avancarTurno(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroTurnoAvancarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroTurnoAvancarDto: EncontroTurnoAvancarDto = {
            id: id,
            turnoDe: dto.turnoDe,
        };

        const resposta = await this.encontroService.avancarTurno(encontroTurnoAvancarDto, usuarioAtivo);

        return resposta;
    }

    @Post("encontro/:id/turno/voltar")
    async voltarTurno(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroTurnoVoltarDto: EncontroTurnoVoltarDto = {
            id: id,
        };

        const resposta = await this.encontroService.voltarTurno(encontroTurnoVoltarDto, usuarioAtivo);

        return resposta;
    }

    @Post("encontro/:id/iniciativa/pedido")
    async pedirIniciativa(
        @Param("id", ParseIntPipe) id: number,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroIniciativaPedidoDto: EncontroIniciativaPedidoDto = {
            id: id,
        };

        const resposta = await this.encontroService.pedirIniciativa(encontroIniciativaPedidoDto, usuarioAtivo);

        return resposta;
    }

    @Put("encontro/combatente/:id/vida")
    async ajustarVida(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteVidaAjustarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteVidaAjustarDto: EncontroCombatenteVidaAjustarDto = {
            id: id,
            delta: dto.delta,
            origemTexto: dto.origemTexto,
            condicaoDoDano: dto.condicaoDoDano,
        };

        const resposta = await this.encontroService.ajustarVida(encontroCombatenteVidaAjustarDto, usuarioAtivo);

        return resposta;
    }

    @Put("encontro/combatente/:id/energia")
    async ajustarEnergia(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteEnergiaAjustarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteEnergiaAjustarDto: EncontroCombatenteEnergiaAjustarDto = {
            id: id,
            delta: dto.delta,
            origemTexto: dto.origemTexto,
        };

        const resposta = await this.encontroService.ajustarEnergia(encontroCombatenteEnergiaAjustarDto, usuarioAtivo);

        return resposta;
    }

    @Post("encontro/combatente/:id/condicao")
    async aplicarCondicao(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteCondicaoAtribuirDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteCondicaoAtribuirDto: EncontroCombatenteCondicaoAtribuirDto = {
            id: id,
            nome: dto.nome,
            rodadasRestantes: dto.rodadasRestantes,
            perdeTurno: dto.perdeTurno,
            condicao: dto.condicao,
            acumulos: dto.acumulos,
            faces: dto.faces,
        };

        const resposta = await this.encontroService.aplicarCondicao(
            encontroCombatenteCondicaoAtribuirDto,
            usuarioAtivo,
        );

        return resposta;
    }

    @Delete("encontro/combatente/:id/condicao")
    async removerCondicao(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroCombatenteCondicaoRemoverDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroCombatenteCondicaoRemoverDto: EncontroCombatenteCondicaoRemoverDto = {
            id: id,
            nome: dto.nome,
        };

        const resposta = await this.encontroService.removerCondicao(encontroCombatenteCondicaoRemoverDto, usuarioAtivo);

        return resposta;
    }

    @Put("encontro/:id/iniciativa")
    async rolarIniciativasFaltantes(
        @Param("id", ParseIntPipe) id: number,
        @BodyOrEmpty() dto: EncontroIniciativaRolarDto,
        @ActiveUser() usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        const encontroIniciativaRolarDto: EncontroIniciativaRolarDto = {
            encontroId: id,
            iniciativaPorCombatente: dto.iniciativaPorCombatente,
        };

        const resposta = await this.encontroService.rolarIniciativasFaltantes(encontroIniciativaRolarDto, usuarioAtivo);

        return resposta;
    }
}
