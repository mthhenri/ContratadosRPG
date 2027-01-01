import { Inject, Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto, CampanhaRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type {
    EncontroAbertoRecuperarDto,
    EncontroAbertoRedigirDto,
    EncontroAbertosListarDto,
    EncontroAlvoRecuperarDto,
    EncontroAvancoValidarDto,
    EncontroCampanhaListarDto,
    EncontroCombatenteCondicaoAtribuirDto,
    EncontroCombatenteCondicaoRemoverDto,
    EncontroCombatenteDadosAlterarDto,
    EncontroCombatenteDadosConferirDto,
    EncontroCombatenteDadosInternoAlterarDto,
    EncontroCombatenteEnergiaAjustarDto,
    EncontroCombatenteIdentidadeAlterarDto,
    EncontroCombatenteIdentidadeInternoAlterarDto,
    EncontroCombatenteImagemAlterarDto,
    EncontroCombatenteImagemExcluirDto,
    EncontroCombatenteIniciativaAtribuirDto,
    EncontroCombatenteIniciativaFormulaAlterarDto,
    EncontroCombatenteInternoAdicionarDto,
    EncontroCombatenteInternoAlterarCondicoesDto,
    EncontroCombatenteInternoAlterarFormulaIniciativaDto,
    EncontroCombatenteInternoAlterarIniciativaDto,
    EncontroCombatenteInternoAlterarVidaAvulsoDto,
    EncontroCombatenteLinhaDto,
    EncontroCombatentePosseConferirDto,
    EncontroCombatenteRecuperarDto,
    EncontroCombatenteRemoverDto,
    EncontroCombatenteResumoDto,
    EncontroCombatentesListarDto,
    EncontroCombatenteVidaAjustarDto,
    EncontroEmpateOrdenarDto,
    EncontroEncerrarDto,
    EncontroEspectadorRecuperarDto,
    EncontroEventoDoTurnoRegistrarDto,
    EncontroEventoInternoRegistrarDto,
    EncontroEventosListarDto,
    EncontroFichaSincronizarDto,
    EncontroIniciarDto,
    EncontroIniciativaPedidoDto,
    EncontroIniciativaRolarDto,
    EncontroIniciativasPreencherDto,
    EncontroInternoAlterarStatusDto,
    EncontroInternoAlterarTurnoDto,
    EncontroLinhaDto,
    EncontroListarDto,
    EncontroMaiorOrdemRecuperarDto,
    EncontroMontagemCombatenteAdicionarDto,
    EncontroOrdemRefazerDto,
    EncontroRecuperadoDto,
    EncontroRecuperarDto,
    EncontroResumoDto,
    EncontroTurnoAvancarDto,
    EncontroTurnoVoltarDto,
    OrdemTurnoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import type {
    FichaCriaturaDadosDto,
    FichaCriaturaVitalidadeInternoAlterarDto,
    FichaListarDto,
    FichaNpcVitalidadeInternoAlterarDto,
    FichaRecuperarDto,
    FichaVitalidadeInternoAlterarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import {
    CadenciaEnum,
    CenaStatusEnum,
    EncontroEventoTipoEnum,
    EncontroStatusEnum,
    TipoCampanhaMembroPapelEnum,
    TipoFichaEnum,
} from "@contratados-rpg/shared/enums";
import { IMAGEM_EXTENSAO_POR_MIME } from "@contratados-rpg/shared/validators";
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { obterMotorDoRegistro, validarMotorDaFicha } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import {
    ARMAZENAMENTO_PROVEDOR,
    StorageFolderEnum,
    type StorageImageDelete,
    type StorageImageSave,
    type StorageProvider,
} from "../../../core/storage";
import { validarEstrutura } from "../../../core/generics";
import { recorteCenasDoPapel, validarCenaVisivelAoPapel } from "../../campanha/cena-visibilidade";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { FichaService } from "../../ficha/services/ficha.service";
import { calcularOrdemRodada, ehDaV5 } from "../encontro-ordem";
import { ocultarNaoRevelados } from "../encontro-revelacao";
import { montarCombatenteResumo, montarCombatentesResumo } from "../mappers/encontro-combatente.mapper";
import { EncontroRepository } from "../repositories/encontro.repository";
import { EncontroV5Service } from "./encontro-v5.service";

const NOME_ENCONTRO = "Encontro";
const NOME_COMBATENTE = "Combatente";
const TAMANHO_MAXIMO_IMAGEM_AVULSO = 2 * 1024 * 1024;

/**
 * O estado completo do encontro mais o que o recorte por usuário precisa saber para redigi-lo:
 * as fichas de identidade visível (m7-16) e o status da cena-mãe (trava anti-vazamento, m7-22).
 */
interface MontagemEncontro {
    readonly estado: EncontroRecuperadoDto;
    readonly fichaIdsIdentidadeVisivel: ReadonlySet<number>;
    readonly cenaStatus: CenaStatusEnum;
}

/** Um combatente e o encontro dele. */
interface CombatenteNoEncontro {
    readonly encontro: EncontroLinhaDto;
    readonly combatente: EncontroCombatenteLinhaDto;
}

/** O chamado de iniciativa que vai para a sala da campanha. */
type PedidoDeIniciativa = EncontroIniciativaPedidoDto & { campanhaId: number };

/** Uma mudança no combate que pode mexer na ordem. */
type MudarOrdem = () => Promise<void>;

/** O estado do encontro como um usuário o recebe. */
type RecortarEncontro = (usuarioAtivo: JwtPayload) => Promise<EncontroRecuperadoDto>;

/** A conferência de quem passa a vez, entregue à `EncontroV5Service`. */
type ValidarPassagem = (dto: EncontroAvancoValidarDto, usuarioAtivo: JwtPayload) => Promise<void>;

/** Encontro encerrado é histórico imutável. */
function validarEncontroMutavel(encontro: EncontroLinhaDto): void {
    if (encontro.status === EncontroStatusEnum.ENCERRADO) {
        throw new BusinessException("Encontro encerrado não aceita alterações");
    }
}

function validarSoDaV5(encontro: EncontroLinhaDto): void {
    if (!ehDaV5(encontro)) {
        throw new BusinessException("Isto é só dos combates das regras 5.0.0.");
    }
}

/** Cor CSS hexadecimal completa usada como identidade visual do avulso. */
function validarCorAvulso(cor: string): void {
    if (!/^#[0-9a-f]{6}$/i.test(cor)) {
        throw new BusinessException("Cor do avulso inválida");
    }
}

/**
 * Recusa mexer na ficha de um combatente pelo site de outra versão das regras (m12-07). A
 * `FichaService` confere de novo ao gravar; aqui é antes, porque o resumo já usa as contas dela.
 */
function validarMotorDoCombatente(combatente: EncontroCombatenteLinhaDto): void {
    if (combatente.fichaId !== null) {
        const registro = {
            motor: combatente.fichaMotor,
        };

        validarMotorDaFicha(registro);
    }
}

/**
 * Cadência do combatente com ficha. Só o documento de **criatura** tem `cadencia`
 * (`FichaCriaturaDadosDto`) — agente e NPC são sempre `SINGULAR`, porque Cadência é conceito de
 * criatura (`guia_de_mestre-v4.2.0.md`). Por isso a origem é lida do próprio documento, e não de
 * um `tipoFicha`: `FichaRecuperadaDto` não carrega o tipo, e inventar uma segunda consulta só
 * para descobri-lo seria pior que perguntar ao dado que já está em mãos.
 */
function resolverCadenciaDaFicha(dados: unknown): CadenciaEnum {
    // O que o documento declara vale quando é uma Cadência conhecida.
    const cadenciaDoDocumento = (dados as Partial<FichaCriaturaDadosDto>).cadencia;
    const cadenciasValidas = Object.values(CadenciaEnum) as string[];

    if (cadenciaDoDocumento && cadenciasValidas.includes(cadenciaDoDocumento)) {
        return cadenciaDoDocumento;
    }

    // Sem declaração, age uma vez.
    const singular = CadenciaEnum.SINGULAR;

    return singular;
}

/** Resolve o número efetivo de turnos; Frenética exige valor declarado a partir de 4. */
function resolverTurnosPorRodada(cadencia: CadenciaEnum, origem: unknown): number {
    // Só a Frenética tem número de turnos variável.
    if (cadencia === CadenciaEnum.SINGULAR) {
        return 1;
    }

    if (cadencia === CadenciaEnum.DUPLA) {
        return 2;
    }

    if (cadencia !== CadenciaEnum.FRENETICA) {
        return 3;
    }

    // O valor vem direto do pedido ou do documento da criatura.
    const valor =
        typeof origem === "number" ? origem : (origem as Partial<FichaCriaturaDadosDto> | null)?.turnosPorRodada;

    // Criatura sem o número declarado fica com o mínimo.
    if (typeof origem === "object" && origem !== null && valor === undefined) {
        return 4;
    }

    if (!Number.isInteger(valor) || (valor as number) < 4) {
        throw new BusinessException("Cadência Frenética exige ao menos 4 turnos por rodada");
    }

    const turnos = valor as number;

    return turnos;
}

/** Complemento de origem do log ("de V. Corvalho"), quando o mestre informou de onde veio. */
function sufixoOrigem(origemTexto: string | null): string {
    const origem = origemTexto?.trim();
    const sufixo = origem ? ` de ${origem}` : "";

    return sufixo;
}

/** A linha do log de um ajuste de Vida. */
function descreverAjusteDeVida(nome: string, delta: number, segurouTudo: boolean, origem: string | null): string {
    // A origem entra no fim da frase.
    const sufixo = sufixoOrigem(origem);

    // Na 5.0.0 o dano pode ser todo segurado.
    if (segurouTudo) {
        const textoSegurado = `${nome} segurou o dano${sufixo}`;

        return textoSegurado;
    }

    // O sinal diz se foi dano ou cura.
    const texto =
        delta < 0
            ? `${nome} sofreu ${Math.abs(delta)} de dano${sufixo}`
            : `${nome} recuperou ${delta} de Vida${sufixo}`;

    return texto;
}

/** As condições sem a de um nome. */
function semACondicao(
    condicoes: EncontroCombatenteLinhaDto["condicoes"],
    nome: string,
): EncontroCombatenteLinhaDto["condicoes"][number][] {
    const restantes: EncontroCombatenteLinhaDto["condicoes"][number][] = [];

    for (const condicao of condicoes) {
        if (condicao.nome !== nome) {
            restantes.push(condicao);
        }
    }

    return restantes;
}

function temFichaNoCombate(combatentes: readonly EncontroCombatenteLinhaDto[], fichaId: number): boolean {
    for (const combatente of combatentes) {
        if (combatente.fichaId === fichaId) {
            return true;
        }
    }

    return false;
}

function faltaIniciativa(combatentes: readonly EncontroCombatenteLinhaDto[]): boolean {
    for (const combatente of combatentes) {
        if (combatente.iniciativa === null) {
            return true;
        }
    }

    return false;
}

function idsDasFichas(fichas: readonly { readonly id: number }[]): Set<number> {
    const ids = new Set<number>();

    for (const ficha of fichas) {
        ids.add(ficha.id);
    }

    return ids;
}

/**
 * Regras do módulo `encontro` (m7-03) — a **montagem** do Encontro de Combate: reunir combatentes
 * e coletar as iniciativas. A condução (turnos, vida, condições, log) é a `m7-04`. Criar e
 * encerrar o encontro são da `CenaService` desde a m7-22: o encontro é a estrutura de iniciativa
 * de uma cena, e o ciclo de vida é o da cena-mãe.
 *
 * **Permissões (§14).** Conduzir e montar é privilégio do **mestre** da campanha; **ler** é de
 * qualquer membro. O papel vem de `CampanhaRepository.recuperarMembro` — a mesma fonte usada pelo
 * feed de rolagens —, nunca reimplementado aqui (proibição #28).
 *
 * **Fonte única.** Vida/energia/condições de combatente com ficha são as da ficha: este módulo lê
 * a ficha para montar o resumo e delega qualquer escrita à `FichaService`. Só o avulso tem estado
 * próprio no encontro.
 *
 * **Motor único.** A ordem da rodada (ordenação + intercalação de Cadência) sai do motor da campanha
 * (`obterMotorDoRegistro`); nada de regra de iniciativa reimplementada no backend.
 */
@Injectable()
export class EncontroService {
    constructor(
        private readonly encontroRepository: EncontroRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly fichaService: FichaService,
        private readonly campanhaGateway: CampanhaGateway,
        @Inject(ARMAZENAMENTO_PROVEDOR)
        private readonly storageProvider: StorageProvider,
        private readonly encontroV5Service: EncontroV5Service,
    ) {}

    // A criação do encontro saiu daqui na m7-22: o encontro só nasce dentro de uma cena, pela
    // `CenaService`, na mesma transação da cena (a invariante "uma ativa por campanha" é dela).

    /**
     * Recupera o estado completo do encontro. Exige ser **membro** da campanha e poder ler a
     * cena-mãe (`cena-visibilidade.ts`): planejada só o mestre; encerrada nunca o jogador — o
     * encontro legado não é um caminho alternativo para o histórico que a própria cena recusa.
     */
    async recuperarEncontro(dto: EncontroRecuperarDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // O encontro, que tem de existir, visto por quem é da mesa.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        const membro = await this.validarMembro(campanhaRecuperarDto, usuarioAtivo);

        // Recusa antes de montar: o log e os combatentes de uma cena vedada nem chegam a ser lidos.
        validarCenaVisivelAoPapel(membro.papel, encontroEncontrado.cenaStatus);

        // O estado completo, recortado para quem pediu.
        const montagem = await this.montarEstado(encontroEncontrado);
        const estado = await this.montarEstadoParaUsuario(montagem, usuarioAtivo);

        return estado;
    }

    /**
     * Encontros da campanha. Exige ser **membro**; o recorte é o mesmo da listagem de cenas
     * (`recorteCenasDoPapel`): o mestre vê todos, o jogador só o da cena ativa. Fora o mestre, a
     * contagem de combatentes não inclui o agente oculto de outro dono (o mesmo recorte do estado).
     */
    async listarPorCampanha(dto: EncontroListarDto, usuarioAtivo: JwtPayload): Promise<EncontroResumoDto[]> {
        // Só quem é da mesa lista.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const membro = await this.validarMembro(campanhaRecuperarDto, usuarioAtivo);

        // O papel decide quais cenas entram e o que a contagem omite.
        const recorte = recorteCenasDoPapel(membro.papel);
        const encontroCampanhaListarDto: EncontroCampanhaListarDto = {
            campanhaId: dto.campanhaId,
            incluirCenaPlanejada: recorte.incluirPlanejadas,
            incluirCenaEncerrada: recorte.incluirEncerradas,
            usuarioId: usuarioAtivo.sub,
            omitirAgentesOcultosDeTerceiro: membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE,
        };

        const encontros = await this.encontroRepository.listarPorCampanha(encontroCampanhaListarDto);

        return encontros;
    }

    /**
     * Adiciona um combatente — ficha da campanha ou avulso digitado na hora. Só o mestre, e só
     * enquanto o encontro não estiver encerrado.
     *
     * Ficha: precisa existir e pertencer à **mesma campanha** do encontro; a Cadência vem da própria
     * ficha quando é criatura (`FichaCriaturaDadosDto.cadencia`) e é `SINGULAR` para agente/NPC —
     * Cadência é conceito de criatura. Avulso: exige nome e vida máxima.
     */
    async adicionarCombatente(
        dto: EncontroMontagemCombatenteAdicionarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<EncontroMontagemCombatenteAdicionarDto>(dto);

        // Só o mestre adiciona, e em encontro ainda aberto.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.encontroId,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);
        validarEncontroMutavel(encontroEncontrado);

        // O novo combatente entra no fim da lista.
        const encontroMaiorOrdemRecuperarDto: EncontroMaiorOrdemRecuperarDto = {
            encontroId: dto.encontroId,
        };

        const maiorOrdem = await this.encontroRepository.recuperarMaiorOrdem(encontroMaiorOrdemRecuperarDto);

        if (dto.fichaId !== null) {
            // Da ficha vêm o nome, a Vida e a Cadência.
            const fichaRecuperarDto: FichaRecuperarDto = {
                id: dto.fichaId,
            };

            const fichaEncontrada = await this.fichaService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);

            // Só entra ficha da mesma campanha.
            if (fichaEncontrada.campanhaId !== encontroEncontrado.campanhaId) {
                throw new BusinessException("A ficha não pertence à campanha deste encontro");
            }

            // A gravação do combatente com ficha.
            const cadencia = resolverCadenciaDaFicha(fichaEncontrada.dados);
            const combatenteDaFicha: EncontroCombatenteInternoAdicionarDto = {
                encontroId: dto.encontroId,
                fichaId: dto.fichaId,
                nomeAvulso: null,
                vidaMaximaAvulso: null,
                vidaAtualAvulso: null,
                cadencia: cadencia,
                turnosPorRodada: resolverTurnosPorRodada(cadencia, fichaEncontrada.dados),
                ordem: maiorOrdem + 1,
                corAvulso: null,
            };

            await this.encontroRepository.adicionarCombatente(combatenteDaFicha);
        } else {
            // O avulso precisa do que a ficha daria.
            if (!dto.nomeAvulso || dto.vidaMaximaAvulso === null || dto.vidaMaximaAvulso <= 0 || !dto.corAvulso) {
                throw new BusinessException("Combatente avulso exige nome, vida máxima e cor");
            }

            validarCorAvulso(dto.corAvulso);

            // Na 5.0.0, só a criatura (M17) age mais de uma vez na rodada.
            const daV5 = ehDaV5(encontroEncontrado);
            const cadencia = daV5 ? CadenciaEnum.SINGULAR : (dto.cadencia ?? CadenciaEnum.SINGULAR);

            // A gravação do avulso; os números dele só existem na 5.0.0.
            const encontroCombatenteDadosConferirDto: EncontroCombatenteDadosConferirDto = {
                dados: dto.dadosAvulso,
            };
            const combatenteAvulso: EncontroCombatenteInternoAdicionarDto = {
                encontroId: dto.encontroId,
                fichaId: null,
                nomeAvulso: dto.nomeAvulso,
                vidaMaximaAvulso: dto.vidaMaximaAvulso,
                vidaAtualAvulso: dto.vidaMaximaAvulso,
                cadencia: cadencia,
                turnosPorRodada: resolverTurnosPorRodada(cadencia, dto.turnosPorRodada),
                ordem: maiorOrdem + 1,
                corAvulso: dto.corAvulso,
                dadosAvulso: daV5
                    ? this.encontroV5Service.conferirDados(encontroCombatenteDadosConferirDto)
                    : undefined,
            };

            await this.encontroRepository.adicionarCombatente(combatenteAvulso);
        }

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(encontroEncontrado, usuarioAtivo);

        return estado;
    }

    /** Remove um combatente do encontro (soft delete). Só o mestre, e não em encontro encerrado. */
    async removerCombatente(
        dto: EncontroCombatenteRemoverDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);

        // A imagem do avulso sai junto.
        if (contexto.combatente.imagemUrlAvulso) {
            const storageImageDelete: StorageImageDelete = {
                caminho: contexto.combatente.imagemUrlAvulso,
            };

            await this.storageProvider.deleteImage(storageImageDelete);
        }

        // A remoção pode mexer na ordem; depois, o aviso.
        const encontroCombatenteRemoverDto: EncontroCombatenteRemoverDto = {
            id: dto.id,
        };
        const remover = this.encontroRepository.removerCombatente.bind(
            this.encontroRepository,
            encontroCombatenteRemoverDto,
        ) as MudarOrdem;

        const encontro = await this.mudarOrdem(contexto.encontro, remover, usuarioAtivo);
        const estado = await this.emitirEstado(encontro, usuarioAtivo);

        return estado;
    }

    /** Troca Destreza, Sentidos e Nível de Ameaça de um avulso da 5.0.0 (m15-05). Só o mestre. */
    async alterarDadosAvulso(
        dto: EncontroCombatenteDadosAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);

        // Só um avulso da 5.0.0 tem esses dados.
        validarSoDaV5(contexto.encontro);
        await this.encontroV5Service.recuperarAvulso(encontroCombatenteRecuperarDto);

        // A gravação dos dados conferidos.
        const encontroCombatenteDadosConferirDto: EncontroCombatenteDadosConferirDto = {
            dados: dto.dados,
        };
        const encontroCombatenteDadosInternoAlterarDto: EncontroCombatenteDadosInternoAlterarDto = {
            id: dto.id,
            dados: this.encontroV5Service.conferirDados(encontroCombatenteDadosConferirDto),
        };
        const alterar = this.encontroRepository.alterarDadosAvulso.bind(
            this.encontroRepository,
            encontroCombatenteDadosInternoAlterarDto,
        ) as MudarOrdem;

        // Destreza muda a ordem; depois, o aviso.
        const encontro = await this.mudarOrdem(contexto.encontro, alterar, usuarioAtivo);
        const estado = await this.emitirEstado(encontro, usuarioAtivo);

        return estado;
    }

    /** Quem age antes entre os empatados da 5.0.0, em que a mesa decide (m15-05). Só o mestre. */
    async ordenarEmpate(dto: EncontroEmpateOrdenarDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // Só o mestre, num combate da 5.0.0 ainda aberto.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.encontroId,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);
        validarEncontroMutavel(encontroEncontrado);
        validarSoDaV5(encontroEncontrado);

        // A troca e o aviso.
        const encontro = await this.encontroV5Service.ordenarEmpate(dto, usuarioAtivo);
        const estado = await this.emitirEstado(encontro, usuarioAtivo);

        return estado;
    }

    /** Troca a cor de identidade de um avulso, preservando a imagem atual. */
    async alterarIdentidadeAvulso(
        dto: EncontroCombatenteIdentidadeAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        validarCorAvulso(dto.cor);

        // O avulso, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarAvulsoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);

        // A cor nova, com a imagem que já estava.
        const encontroCombatenteIdentidadeInternoAlterarDto: EncontroCombatenteIdentidadeInternoAlterarDto = {
            id: dto.id,
            corAvulso: dto.cor,
            imagemUrlAvulso: contexto.combatente.imagemUrlAvulso,
        };

        await this.encontroRepository.alterarIdentidadeAvulso(encontroCombatenteIdentidadeInternoAlterarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /** Envia ou substitui a imagem opcional de um avulso. */
    async alterarImagemAvulso(
        dto: EncontroCombatenteImagemAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O avulso, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarAvulsoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);

        // O arquivo é de imagem, de um formato aceito e dentro do teto.
        if (dto.arquivo.tamanho === 0) {
            throw new BusinessException("Envie um arquivo de imagem");
        }

        const extensao = IMAGEM_EXTENSAO_POR_MIME[dto.arquivo.mimetype];

        if (!extensao) {
            throw new BusinessException("Formato de imagem inválido: use JPEG, PNG ou WEBP");
        }

        if (dto.arquivo.tamanho > TAMANHO_MAXIMO_IMAGEM_AVULSO) {
            throw new BusinessException("Imagem maior que o limite permitido (2MB)");
        }

        // Grava a nova, apaga a anterior e aponta o combatente.
        const storageImageSave: StorageImageSave = {
            pasta: StorageFolderEnum.AGENTES,
            conteudo: dto.arquivo.conteudo,
            mimetype: dto.arquivo.mimetype,
            extensao: extensao,
        };

        const imagemSalva = await this.storageProvider.saveImage(storageImageSave);

        if (contexto.combatente.imagemUrlAvulso) {
            const storageImageDelete: StorageImageDelete = {
                caminho: contexto.combatente.imagemUrlAvulso,
            };

            await this.storageProvider.deleteImage(storageImageDelete);
        }

        const encontroCombatenteIdentidadeInternoAlterarDto: EncontroCombatenteIdentidadeInternoAlterarDto = {
            id: dto.id,
            corAvulso: contexto.combatente.corAvulso!,
            imagemUrlAvulso: imagemSalva.caminho,
        };

        await this.encontroRepository.alterarIdentidadeAvulso(encontroCombatenteIdentidadeInternoAlterarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /** Remove a imagem do avulso sem alterar sua cor. */
    async excluirImagemAvulso(
        dto: EncontroCombatenteImagemExcluirDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O avulso, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarAvulsoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);

        // O arquivo sai do armazenamento.
        if (contexto.combatente.imagemUrlAvulso) {
            const storageImageDelete: StorageImageDelete = {
                caminho: contexto.combatente.imagemUrlAvulso,
            };

            await this.storageProvider.deleteImage(storageImageDelete);
        }

        // O combatente fica sem imagem, com a mesma cor.
        const encontroCombatenteIdentidadeInternoAlterarDto: EncontroCombatenteIdentidadeInternoAlterarDto = {
            id: dto.id,
            corAvulso: contexto.combatente.corAvulso!,
            imagemUrlAvulso: null,
        };

        await this.encontroRepository.alterarIdentidadeAvulso(encontroCombatenteIdentidadeInternoAlterarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /**
     * Atribui a iniciativa de um combatente — o resultado da rolagem do **jogador** ou o override
     * manual do **mestre**. O valor chega somado (rolagem + bônus): o cálculo é do motor de
     * rolagem/ficha.
     *
     * O jogador só atribui a iniciativa do **próprio** combatente (a ficha tem de ser dele); o
     * mestre atribui a de qualquer um.
     */
    async atribuirIniciativa(
        dto: EncontroCombatenteIniciativaAtribuirDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<EncontroCombatenteIniciativaAtribuirDto>(dto);

        // O combatente e o encontro dele, ainda aberto.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const combatenteEncontrado = await this.recuperarCombatenteObrigatorio(encontroCombatenteRecuperarDto);
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: combatenteEncontrado.encontroId,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);

        validarEncontroMutavel(encontroEncontrado);

        // O jogador só atribui a própria, e numa cena que ele pode ver.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        const membro = await this.validarMembro(campanhaRecuperarDto, usuarioAtivo);

        if (membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            validarCenaVisivelAoPapel(membro.papel, encontroEncontrado.cenaStatus);
            await this.validarCombatenteDoJogador(combatenteEncontrado, usuarioAtivo);
        }

        // A gravação, que pode mexer na ordem.
        const encontroCombatenteInternoAlterarIniciativaDto: EncontroCombatenteInternoAlterarIniciativaDto = {
            id: dto.id,
            iniciativa: dto.iniciativa,
        };
        const alterar = this.encontroRepository.alterarIniciativa.bind(
            this.encontroRepository,
            encontroCombatenteInternoAlterarIniciativaDto,
        ) as unknown as MudarOrdem;

        const encontro = await this.mudarOrdem(encontroEncontrado, alterar, usuarioAtivo);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(encontro, usuarioAtivo);

        return estado;
    }

    /**
     * Sobrescreve (ou remove) a expressão de dados usada para rolar a Iniciativa de um combatente
     * **neste encontro** (m7-19) — mestre-only, cobre casos que a fórmula padrão do sistema não prevê
     * (efeito temporário de cena, condição homebrew, ajuste pontual) sem precisar de sequela ou
     * Formação permanente na ficha. `formula: null` remove a customização e volta ao cálculo padrão.
     * Validada contra a mesma gramática do motor da campanha que os presets de rolagem da ficha
     * já usam — não duplicada aqui.
     */
    async alterarFormulaIniciativa(
        dto: EncontroCombatenteIniciativaFormulaAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);

        // Texto vazio volta ao cálculo padrão; o resto tem de ser uma expressão válida.
        const formula = dto.formula?.trim() || null;
        const motor = obterMotorDoRegistro(contexto.encontro);

        if (formula !== null && !motor.combate.validarFormula(formula)) {
            throw new BusinessException("Expressão de Iniciativa inválida");
        }

        // A gravação e o aviso.
        const encontroCombatenteInternoAlterarFormulaIniciativaDto:
            EncontroCombatenteInternoAlterarFormulaIniciativaDto = {
                id: dto.id,
                formula: formula,
            };

        await this.encontroRepository.alterarFormulaIniciativa(encontroCombatenteInternoAlterarFormulaIniciativaDto);

        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /**
     * `Rolar tudo` (mockup): preenche a iniciativa de **quem ainda não tem**, sem sobrescrever o que
     * um jogador já rolou. O valor de cada um chega pronto no mapa `iniciativaPorCombatente` —
     * quem rola é o cliente, com o motor de rolagem; aqui só se persiste o que falta.
     */
    async rolarIniciativasFaltantes(
        dto: EncontroIniciativaRolarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<EncontroIniciativaRolarDto>(dto);

        // Só o mestre, em encontro ainda aberto.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.encontroId,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);
        validarEncontroMutavel(encontroEncontrado);

        // Preenche quem falta, o que pode mexer na ordem.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: dto.encontroId,
        };

        const combatentes = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);
        const encontroIniciativasPreencherDto: EncontroIniciativasPreencherDto = {
            combatentes: combatentes,
            iniciativaPorCombatente: dto.iniciativaPorCombatente,
        };
        const preencher = this.preencherIniciativas.bind(this, encontroIniciativasPreencherDto) as MudarOrdem;

        const encontro = await this.mudarOrdem(encontroEncontrado, preencher, usuarioAtivo);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(encontro, usuarioAtivo);

        return estado;
    }

    // ── Condução (m7-04) ───────────────────────────────────────────────────────

    /**
     * Inicia o combate (`MONTAGEM` → `ATIVO`). Exige **todos** os combatentes com iniciativa — sem
     * isso não há ordem. Posiciona na rodada 1, primeiro slot, e abre o log.
     */
    async iniciarEncontro(dto: EncontroIniciarDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // Só o mestre inicia.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);

        // O combate sai da montagem, numa cena já aberta.
        if (encontroEncontrado.status !== EncontroStatusEnum.MONTAGEM) {
            throw new BusinessException("Só um encontro em montagem pode ser iniciado");
        }

        if (encontroEncontrado.cenaStatus === CenaStatusEnum.PLANEJADA) {
            // Pré-montar é o preparo; rodar o combate é coisa da mesa — encontro ATIVO só em cena ATIVA.
            throw new BusinessException("Abra a cena antes de iniciar o combate");
        }

        // Há combatentes, e todos com iniciativa.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontroEncontrado.id,
        };

        const combatentes = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);

        if (combatentes.length === 0) {
            throw new BusinessException("O encontro precisa de ao menos um combatente");
        }

        if (faltaIniciativa(combatentes)) {
            throw new BusinessException("Todos os combatentes precisam de iniciativa para começar");
        }

        // Na 5.0.0 o começo grava a ordem e abre o primeiro turno.
        if (ehDaV5(encontroEncontrado)) {
            const encontroIniciarDto: EncontroIniciarDto = {
                id: encontroEncontrado.id,
            };

            const encontroAberto = await this.encontroV5Service.iniciar(encontroIniciarDto, usuarioAtivo);
            const estadoAberto = await this.emitirEstado(encontroAberto, usuarioAtivo);

            return estadoAberto;
        }

        // Rodada 1, no primeiro slot.
        const encontroInternoAlterarStatusDto: EncontroInternoAlterarStatusDto = {
            id: encontroEncontrado.id,
            status: EncontroStatusEnum.ATIVO,
            rodadaAtual: 1,
            turnoIndice: 0,
        };

        const encontroIniciado = await this.encontroRepository.alterarStatus(encontroInternoAlterarStatusDto);

        // O log abre com a rodada.
        const encontroEventoInternoRegistrarDto: EncontroEventoInternoRegistrarDto = {
            encontroId: encontroIniciado.id,
            combatenteId: null,
            tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
            rodada: 1,
            turno: 1,
            texto: "Rodada 1 iniciada",
        };

        await this.encontroRepository.registrarEvento(encontroEventoInternoRegistrarDto);

        // Quem está impedido perde a vez de saída; depois, o aviso.
        const encontroCorrente = await this.pularTurnosPerdidos(encontroIniciado);
        const estado = await this.emitirEstado(encontroCorrente, usuarioAtivo);

        return estado;
    }

    /**
     * Avança um turno. Ao passar do último slot da rodada, a rodada **incrementa**: as condições
     * expiram (`expirarCondicoes`), cada expiração vira log e a ordem é recalculada a partir do
     * estado corrente — é aí que entradas, saídas e ajustes de iniciativa passam a valer.
     */
    async avancarTurno(dto: EncontroTurnoAvancarDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // O encontro, que tem de existir.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);

        if (ehDaV5(encontroEncontrado)) {
            // Antes de segurar o combate no banco: quem não é da mesa não o alcança.
            const campanhaRecuperarDto: CampanhaRecuperarDto = {
                id: encontroEncontrado.campanhaId,
            };

            await this.validarMembro(campanhaRecuperarDto, usuarioAtivo);

            // A passagem da 5.0.0, em que o tempo corre no turno de cada um.
            const validar = this.validarAvancoDeTurno.bind(this) as ValidarPassagem;
            const encontroPassado = await this.encontroV5Service.avancar(dto, validar, usuarioAtivo);
            const estadoPassado = await this.emitirEstado(encontroPassado, usuarioAtivo);

            return estadoPassado;
        }

        if (encontroEncontrado.status !== EncontroStatusEnum.ATIVO) {
            throw new BusinessException("O combate não está em andamento");
        }

        // Quem pode passar a vez, conferido contra a ordem corrente.
        const ordemRodada = await this.calcularOrdemCorrente(encontroEncontrado);
        const encontroAvancoValidarDto: EncontroAvancoValidarDto = {
            encontro: encontroEncontrado,
            ordemRodada: ordemRodada,
        };

        await this.validarAvancoDeTurno(encontroAvancoValidarDto, usuarioAtivo);

        // Dentro da rodada, só anda um slot.
        const proximoIndice = encontroEncontrado.turnoIndice + 1;

        if (proximoIndice < ordemRodada.length) {
            const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
                id: encontroEncontrado.id,
                rodadaAtual: encontroEncontrado.rodadaAtual,
                turnoIndice: proximoIndice,
            };

            const encontroAvancado = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);
            const encontroCorrente = await this.pularTurnosPerdidos(encontroAvancado);
            const estadoAvancado = await this.emitirEstado(encontroCorrente, usuarioAtivo);

            return estadoAvancado;
        }

        // Depois do último, vira a rodada.
        const encontroVirado = await this.virarRodada(encontroEncontrado);
        const estado = await this.emitirEstado(encontroVirado, usuarioAtivo);

        return estado;
    }

    /**
     * Volta um turno — simétrico ao avanço, mas **não ressuscita** condições já expiradas: a
     * expiração é um fato registrado no log, e desfazê-la silenciosamente faria o estado divergir da
     * trilha que a mesa leu. Nunca retrocede além do primeiro turno da rodada 1.
     */
    async voltarTurno(dto: EncontroTurnoVoltarDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // O combate em andamento, pelo mestre.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontroEncontrado = await this.recuperarEncontroAtivo(encontroRecuperarDto, usuarioAtivo);

        // A 5.0.0 volta a vez por conta própria.
        if (ehDaV5(encontroEncontrado)) {
            const encontroTurnoVoltarDto: EncontroTurnoVoltarDto = {
                id: dto.id,
            };

            const encontroRecuado = await this.encontroV5Service.voltar(encontroTurnoVoltarDto, usuarioAtivo);
            const estadoRecuado = await this.emitirEstado(encontroRecuado, usuarioAtivo);

            return estadoRecuado;
        }

        // O turno anterior na mesma rodada.
        const noMeio = encontroEncontrado.turnoIndice > 0;
        let turnoIndice = encontroEncontrado.turnoIndice - 1;

        // No primeiro turno, volta para o último da rodada anterior.
        if (!noMeio) {
            if (encontroEncontrado.rodadaAtual <= 1) {
                throw new BusinessException("O combate já está no primeiro turno da primeira rodada");
            }

            const ordemRodada = await this.calcularOrdemCorrente(encontroEncontrado);

            turnoIndice = Math.max(ordemRodada.length - 1, 0);
        }

        // A gravação e o aviso.
        const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
            id: encontroEncontrado.id,
            rodadaAtual: noMeio ? encontroEncontrado.rodadaAtual : encontroEncontrado.rodadaAtual - 1,
            turnoIndice: turnoIndice,
        };

        const encontroVoltado = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);
        const estado = await this.emitirEstado(encontroVoltado, usuarioAtivo);

        return estado;
    }

    /**
     * Encerra o combate (`MONTAGEM`/`ATIVO` → `ENCERRADO`). Vira histórico imutável; as fichas ficam
     * com a vida em que pararam — o encontro nunca "desfaz" o que aconteceu na mesa.
     *
     * Desde a m7-22 só a `CenaService` chama isto, ao encerrar a cena-mãe (nunca existe cena
     * `ENCERRADA` com encontro aberto, nem o inverso): ela já validou o mestre e abriu a transação, e
     * transmite o estado com {@link emitirEncontroAlterado} **depois** de confirmar — por isso aqui
     * não há validação de papel nem emissão. Encontro já encerrado é no-op.
     */
    async encerrarEncontroDaCena(dto: EncontroEncerrarDto, usuarioAtivo: JwtPayload): Promise<void> {
        // O encontro, que tem de existir.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);

        // Já encerrado, nada a fazer.
        if (encontroEncontrado.status === EncontroStatusEnum.ENCERRADO) {
            return;
        }

        // Encerra guardando a rodada e o turno em que parou.
        const encontroInternoAlterarStatusDto: EncontroInternoAlterarStatusDto = {
            id: encontroEncontrado.id,
            status: EncontroStatusEnum.ENCERRADO,
            rodadaAtual: encontroEncontrado.rodadaAtual,
            turnoIndice: encontroEncontrado.turnoIndice,
        };

        await this.encontroRepository.alterarStatus(encontroInternoAlterarStatusDto);

        // Na 5.0.0 as fichas saem do turno.
        if (ehDaV5(encontroEncontrado)) {
            await this.encontroV5Service.encerrar(encontroEncontrado, usuarioAtivo);
        }
    }

    /**
     * Transmite o estado corrente do encontro na sala da campanha, um recorte por usuário — o
     * mesmo `encontro:alterado` de toda mutação deste service. Usado pela `CenaService` depois de
     * confirmar uma troca de status da cena-mãe (abrir torna o encontro visível aos jogadores;
     * encerrar o fecha para todos).
     */
    async emitirEncontroAlterado(dto: EncontroRecuperarDto): Promise<void> {
        // Relê o estado e o manda para a sala.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontro = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const montagem = await this.montarEstado(encontro);

        await this.transmitir(montagem);
    }

    /**
     * Aplica dano (delta negativo) ou cura (positivo) à Vida de um combatente.
     *
     * **Fonte única:** quem tem ficha muda **na ficha**, pela `FichaService` — agente por
     * `alterarVitalidade`, criatura por `alterarVitalidadeCriatura` (o documento de criatura guarda
     * `vidaAtual` no topo, não em `estado`). Só o avulso muda no próprio encontro. A vida resultante
     * nunca é recalculada aqui: soma-se o delta ao valor corrente lido da fonte.
     */
    async ajustarVida(dto: EncontroCombatenteVidaAjustarDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<EncontroCombatenteVidaAjustarDto>(dto);

        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);
        const combatente = contexto.combatente;

        // Delta zero só vale na 5.0.0, quando a condição cobra um dano todo segurado.
        const segurouTudo = dto.delta === 0 && ehDaV5(contexto.encontro) && dto.condicaoDoDano !== undefined;

        if (dto.delta === 0 && !segurouTudo) {
            throw new BusinessException("O ajuste de Vida precisa ser diferente de zero");
        }

        // A ficha tem de ser da versão do site, e a Vida nova sai da atual.
        validarMotorDoCombatente(combatente);

        const resumo = montarCombatenteResumo(combatente);
        const vidaResultante = resumo.vidaAtual + dto.delta;

        // A Vida muda onde ela mora: no encontro para o avulso, na ficha para os demais.
        if (ehDaV5(contexto.encontro)) {
            await this.encontroV5Service.ajustarVida(dto, contexto.encontro);
        } else if (combatente.fichaId === null) {
            const encontroCombatenteInternoAlterarVidaAvulsoDto: EncontroCombatenteInternoAlterarVidaAvulsoDto = {
                id: combatente.id,
                vidaAtualAvulso: vidaResultante,
            };

            await this.encontroRepository.alterarVidaAvulso(encontroCombatenteInternoAlterarVidaAvulsoDto);
        } else if (combatente.tipoFicha === TipoFichaEnum.CRIATURA) {
            const fichaCriaturaVitalidadeInternoAlterarDto: FichaCriaturaVitalidadeInternoAlterarDto = {
                id: combatente.fichaId,
                vidaAtual: vidaResultante,
            };

            await this.fichaService.alterarVitalidadeCriatura(
                fichaCriaturaVitalidadeInternoAlterarDto,
                usuarioAtivo,
            );
        } else if (combatente.tipoFicha === TipoFichaEnum.NPC) {
            const fichaNpcVitalidadeInternoAlterarDto: FichaNpcVitalidadeInternoAlterarDto = {
                id: combatente.fichaId,
                vidaAtual: vidaResultante,
            };

            await this.fichaService.alterarVitalidadeNpc(fichaNpcVitalidadeInternoAlterarDto, usuarioAtivo);
        } else {
            const estadoAlterado = {
                vidaAtual: vidaResultante,
            };
            const fichaVitalidadeInternoAlterarDto: FichaVitalidadeInternoAlterarDto = {
                id: combatente.fichaId,
                estado: estadoAlterado,
            };

            await this.fichaService.alterarVitalidade(fichaVitalidadeInternoAlterarDto, usuarioAtivo);
        }

        // O ajuste vai para o log.
        const encontroEventoDoTurnoRegistrarDto: EncontroEventoDoTurnoRegistrarDto = {
            encontro: contexto.encontro,
            combatenteId: combatente.id,
            tipo: dto.delta > 0 ? EncontroEventoTipoEnum.CURA : EncontroEventoTipoEnum.DANO,
            texto: descreverAjusteDeVida(resumo.nome, dto.delta, segurouTudo, dto.origemTexto),
        };

        await this.registrarEventoDoTurno(encontroEventoDoTurnoRegistrarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /**
     * Ajusta a Energia de um combatente. Só agente e NPC têm Energia — criatura e avulso não, e o
     * ajuste é recusado em vez de inventar um campo que a regra não prevê.
     */
    async ajustarEnergia(
        dto: EncontroCombatenteEnergiaAjustarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);
        const combatente = contexto.combatente;

        // Só tem Energia quem tem ficha que a prevê.
        validarMotorDoCombatente(combatente);

        const resumo = montarCombatenteResumo(combatente);

        if (combatente.fichaId === null || resumo.energiaAtual === null) {
            throw new BusinessException("Este combatente não tem Energia");
        }

        if (dto.delta === 0) {
            throw new BusinessException("O ajuste de Energia precisa ser diferente de zero");
        }

        // A Energia muda na ficha, pelo caminho do tipo dela.
        const energiaAtual = resumo.energiaAtual + dto.delta;

        if (combatente.tipoFicha === TipoFichaEnum.NPC) {
            const fichaNpcVitalidadeInternoAlterarDto: FichaNpcVitalidadeInternoAlterarDto = {
                id: combatente.fichaId,
                energiaAtual: energiaAtual,
            };

            await this.fichaService.alterarVitalidadeNpc(fichaNpcVitalidadeInternoAlterarDto, usuarioAtivo);
        } else {
            const estadoAlterado = {
                energiaAtual: energiaAtual,
            };
            const fichaVitalidadeInternoAlterarDto: FichaVitalidadeInternoAlterarDto = {
                id: combatente.fichaId,
                estado: estadoAlterado,
            };

            await this.fichaService.alterarVitalidade(fichaVitalidadeInternoAlterarDto, usuarioAtivo);
        }

        // O ajuste vai para o log.
        const origem = sufixoOrigem(dto.origemTexto);
        const encontroEventoDoTurnoRegistrarDto: EncontroEventoDoTurnoRegistrarDto = {
            encontro: contexto.encontro,
            combatenteId: combatente.id,
            tipo: EncontroEventoTipoEnum.ENERGIA,
            texto:
                dto.delta < 0
                    ? `${resumo.nome} gastou ${Math.abs(dto.delta)} de Energia${origem}`
                    : `${resumo.nome} recuperou ${dto.delta} de Energia${origem}`,
        };

        await this.registrarEventoDoTurno(encontroEventoDoTurnoRegistrarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /**
     * Aplica um marcador de condição ao combatente (`Sangramento · 2 rodadas`). Reaplicar o mesmo
     * nome **substitui** a duração em vez de duplicar a linha — é o que a mesa espera ao renovar um
     * efeito.
     */
    async aplicarCondicao(
        dto: EncontroCombatenteCondicaoAtribuirDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<EncontroCombatenteCondicaoAtribuirDto>(dto);

        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);
        const combatente = contexto.combatente;

        // Na 5.0.0 a condição é uma do livro.
        if (ehDaV5(contexto.encontro)) {
            // A condição é gravada no avulso.
            const nome = await this.encontroV5Service.aplicarCondicao(dto);

            // A aplicação vai para o log.
            const resumoDoAvulso = montarCombatenteResumo(combatente);
            const condicaoDoLivroRegistrarDto: EncontroEventoDoTurnoRegistrarDto = {
                encontro: contexto.encontro,
                combatenteId: combatente.id,
                tipo: EncontroEventoTipoEnum.CONDICAO_APLICADA,
                texto: `${nome} em ${resumoDoAvulso.nome}`,
            };

            await this.registrarEventoDoTurno(condicaoDoLivroRegistrarDto);

            // A mesa recebe o estado novo.
            const estadoComCondicao = await this.emitirEstado(contexto.encontro, usuarioAtivo);

            return estadoComCondicao;
        }

        // Na 4.1.4 o nome é livre, mas obrigatório.
        if (!dto.nome.trim()) {
            throw new BusinessException("A condição precisa de um nome");
        }

        // Repetir o nome substitui a condição.
        const condicoes = semACondicao(combatente.condicoes ?? [], dto.nome);
        const aplicada = {
            nome: dto.nome,
            rodadasRestantes: dto.rodadasRestantes,
            perdeTurno: dto.perdeTurno,
        };

        condicoes.push(aplicada);

        // A gravação.
        const encontroCombatenteInternoAlterarCondicoesDto: EncontroCombatenteInternoAlterarCondicoesDto = {
            id: combatente.id,
            condicoes: condicoes,
        };

        await this.encontroRepository.alterarCondicoes(encontroCombatenteInternoAlterarCondicoesDto);

        // A aplicação vai para o log.
        const resumo = montarCombatenteResumo(combatente);
        const encontroEventoDoTurnoRegistrarDto: EncontroEventoDoTurnoRegistrarDto = {
            encontro: contexto.encontro,
            combatenteId: combatente.id,
            tipo: EncontroEventoTipoEnum.CONDICAO_APLICADA,
            texto: `${dto.nome} aplicado em ${resumo.nome}`,
        };

        await this.registrarEventoDoTurno(encontroEventoDoTurnoRegistrarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /** Remove um marcador de condição antes de ele expirar sozinho. */
    async removerCondicao(
        dto: EncontroCombatenteCondicaoRemoverDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O combatente, pelo mestre.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };

        const contexto = await this.recuperarContextoMutavel(encontroCombatenteRecuperarDto, usuarioAtivo);
        const combatente = contexto.combatente;

        // Na 5.0.0 as condições do agente só mudam na ficha.
        if (ehDaV5(contexto.encontro)) {
            await this.encontroV5Service.recuperarAvulso(encontroCombatenteRecuperarDto);
        }

        // A lista sem a condição.
        const encontroCombatenteInternoAlterarCondicoesDto: EncontroCombatenteInternoAlterarCondicoesDto = {
            id: combatente.id,
            condicoes: semACondicao(combatente.condicoes ?? [], dto.nome),
        };

        await this.encontroRepository.alterarCondicoes(encontroCombatenteInternoAlterarCondicoesDto);

        // A remoção vai para o log.
        const resumo = montarCombatenteResumo(combatente);
        const encontroEventoDoTurnoRegistrarDto: EncontroEventoDoTurnoRegistrarDto = {
            encontro: contexto.encontro,
            combatenteId: combatente.id,
            tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA,
            texto: `${dto.nome} removido de ${resumo.nome}`,
        };

        await this.registrarEventoDoTurno(encontroEventoDoTurnoRegistrarDto);

        // A mesa recebe o estado novo.
        const estado = await this.emitirEstado(contexto.encontro, usuarioAtivo);

        return estado;
    }

    /**
     * Chama os jogadores a rolar a própria iniciativa. É só o **chamado** — a rolagem entra pelo
     * fluxo REST de rolagem, como qualquer outra, e volta como `atribuirIniciativa`.
     */
    async pedirIniciativa(dto: EncontroIniciativaPedidoDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // Só o mestre chama, em encontro ainda aberto.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontroEncontrado = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);
        validarEncontroMutavel(encontroEncontrado);

        if (encontroEncontrado.cenaStatus === CenaStatusEnum.PLANEJADA) {
            // O chamado vai para a sala inteira: numa cena planejada ele denunciaria o combate (m7-22).
            throw new BusinessException("Abra a cena antes de pedir a iniciativa aos jogadores");
        }

        // O chamado para a sala da campanha.
        const pedido: PedidoDeIniciativa = {
            id: encontroEncontrado.id,
            campanhaId: encontroEncontrado.campanhaId,
        };

        this.campanhaGateway.emitirEncontroIniciativaPedido(pedido);

        // O estado volta como estava.
        const montagem = await this.montarEstado(encontroEncontrado);
        const estado = montagem.estado;

        return estado;
    }

    /**
     * Resincroniza os cartões da Iniciativa depois que uma ficha muda **fora** deste service — a
     * ficha flutuante do próprio Encontro (`FichaEdicaoService`, "Receber dano" m7-17) e qualquer
     * outra tela que edite Vida/Energia/Condições continuam escrevendo pela `FichaService` (fonte
     * única, sem duplicar regra aqui), mas esse caminho só emite `ficha:alterada` — evento que a sala
     * `ficha:<id>` recebe, não a `campanha:<id>` que o painel de Iniciativa escuta.
     *
     * Chamado pelo `EncontroOuvinte` depois de todo `ficha:alterada`, pelo aviso `fichaMudou`. No-op
     * quando a ficha não pertence a uma
     * campanha ou não é combatente de nenhum encontro ainda aberto (`MONTAGEM`/`ATIVO`) — a maioria
     * das chamadas cai aqui, então a consulta fica restrita a achar os encontros abertos antes de
     * montar qualquer estado. Desde a m7-22 pode haver mais de um aberto (o da cena ativa e os das
     * cenas planejadas); o de cena planejada só chega ao mestre, pela trava de
     * {@link montarEstadoParaUsuario}.
     */
    async sincronizarFichaAlterada(dto: EncontroFichaSincronizarDto): Promise<void> {
        // Ficha fora de campanha não está em combate.
        if (dto.campanhaId === null) {
            return;
        }

        // Os combates ainda abertos da campanha.
        const encontroAbertosListarDto: EncontroAbertosListarDto = {
            campanhaId: dto.campanhaId,
        };

        const encontrosAbertos = await this.encontroRepository.listarAbertosPorCampanha(encontroAbertosListarDto);

        for (const encontroAberto of encontrosAbertos) {
            // Só é retransmitido aquele em que a ficha luta.
            const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
                encontroId: encontroAberto.id,
            };

            const combatentes = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);

            if (!temFichaNoCombate(combatentes, dto.fichaId)) {
                continue;
            }

            const montagem = await this.montarEstado(encontroAberto);

            await this.transmitir(montagem);
        }
    }

    /**
     * Encontro não-encerrado da campanha redigido para o recorte comum do Painel do espectador
     * (m8-05): `ESPECTADOR` real e `MESTRE` em prévia recebem exatamente o mesmo resultado — nenhuma
     * ficha visível, igual ao ramo `ESPECTADOR` de {@link montarEstadoParaUsuario} acima, mas
     * calculado **sem depender de quem pediu** (o mestre em prévia continua sendo mestre de verdade;
     * usar a identidade real dele te devolveria o encontro sem redação nenhuma). Não valida o
     * requisitante: quem chama (`CampanhaProjecaoService.recuperarPainelEspectador`) já validou
     * mestre-ou-espectador antes de chegar aqui (proibição #28). `null` sem encontro em andamento.
     */
    async recuperarEncontroAtivoParaEspectador(
        dto: EncontroEspectadorRecuperarDto,
    ): Promise<EncontroRecuperadoDto | null> {
        // O espectador não vê ficha nenhuma.
        const encontroAbertoRedigirDto: EncontroAbertoRedigirDto = {
            campanhaId: dto.campanhaId,
            fichaIdsVisiveis: new Set<number>(),
        };

        const estado = await this.recuperarEncontroAbertoRedigido(encontroAbertoRedigirDto);

        return estado;
    }

    /**
     * Encontro não-encerrado da campanha redigido com a identidade do **alvo** (m8-05, prévia de
     * jogador — `CampanhaProjecaoService.recuperarPreviaJogador`) — mesma regra de
     * `montarEstadoParaUsuario`, mas a visibilidade de ficha nunca usa `usuarioAtivo`, e sim
     * `FichaService.listarFichasParaAlvo` (que já valida o alvo `JOGADOR` ativo da campanha — não
     * repetido aqui). Não valida o requisitante: quem chama já validou mestre requisitante + alvo
     * (proibição #28). `null` sem encontro em andamento.
     */
    async recuperarEncontroAtivoParaAlvo(dto: EncontroAlvoRecuperarDto): Promise<EncontroRecuperadoDto | null> {
        // As fichas que o alvo pode abrir definem o recorte.
        const fichasVisiveis = await this.fichaService.listarFichasParaAlvo(dto);
        const encontroAbertoRedigirDto: EncontroAbertoRedigirDto = {
            campanhaId: dto.campanhaId,
            fichaIdsVisiveis: idsDasFichas(fichasVisiveis),
        };

        const estado = await this.recuperarEncontroAbertoRedigido(encontroAbertoRedigirDto);

        return estado;
    }

    // ── Apoio da condução ──────────────────────────────────────────────────────

    /** Recupera o encontro exigindo mestre e situação `ATIVO`. */
    private async recuperarEncontroAtivo(
        dto: EncontroRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        // O encontro, pelo mestre.
        const encontroEncontrado = await this.recuperarEncontroObrigatorio(dto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontroEncontrado.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);

        // O combate tem de estar em andamento.
        if (encontroEncontrado.status !== EncontroStatusEnum.ATIVO) {
            throw new BusinessException("O combate não está em andamento");
        }

        return encontroEncontrado;
    }

    /** Recupera combatente + encontro, exigindo mestre e encontro ainda mutável. */
    private async recuperarContextoMutavel(
        dto: EncontroCombatenteRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CombatenteNoEncontro> {
        // O combatente e o encontro dele.
        const combatente = await this.recuperarCombatenteObrigatorio(dto);
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: combatente.encontroId,
        };

        const encontro = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontro.campanhaId,
        };

        // Só o mestre, em encontro ainda aberto.
        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);
        validarEncontroMutavel(encontro);

        const contexto: CombatenteNoEncontro = {
            encontro: encontro,
            combatente: combatente,
        };

        return contexto;
    }

    /** A ordem de turnos corrente, calculada pelo motor puro a partir de quem tem iniciativa. */
    private async calcularOrdemCorrente(encontro: EncontroLinhaDto): Promise<readonly OrdemTurnoDto[]> {
        // Os combatentes resumidos, na ordem que as regras dão.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const linhas = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);
        const combatentes = montarCombatentesResumo(linhas);
        const ordem = calcularOrdemRodada(encontro, combatentes);

        return ordem;
    }

    /** Mestre conduz livremente; jogador só pode encerrar o turno da ficha que possui. */
    private async validarAvancoDeTurno(dto: EncontroAvancoValidarDto, usuarioAtivo: JwtPayload): Promise<void> {
        // O mestre passa qualquer turno.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.encontro.campanhaId,
        };

        const membro = await this.validarMembro(campanhaRecuperarDto, usuarioAtivo);

        if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            return;
        }

        // O jogador precisa ver a cena, e tem de haver alguém na vez.
        validarCenaVisivelAoPapel(membro.papel, dto.encontro.cenaStatus);

        const turnoAtual = dto.ordemRodada[dto.encontro.turnoIndice];

        if (!turnoAtual) {
            throw new UnauthorizedAccessException();
        }

        // A vez tem de ser de um combatente dele.
        const encontroCombatentePosseConferirDto: EncontroCombatentePosseConferirDto = {
            id: turnoAtual.combatenteId,
            usuarioId: usuarioAtivo.sub,
        };

        const dele = await this.encontroRepository.combatentePertenceAoUsuario(encontroCombatentePosseConferirDto);

        if (!dele) {
            throw new UnauthorizedAccessException();
        }
    }

    /**
     * Vira a rodada: expira as condições de todos os combatentes (cada expiração vira log), abre a
     * rodada seguinte no primeiro slot e registra o início. A ordem é recalculada naturalmente, já
     * que sai sempre do estado corrente.
     */
    private async virarRodada(encontro: EncontroLinhaDto): Promise<EncontroLinhaDto> {
        // A rodada que vai começar.
        const motor = obterMotorDoRegistro(encontro);
        const rodadaSeguinte = encontro.rodadaAtual + 1;
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const combatentes = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);

        for (const combatente of combatentes) {
            // Só grava quem teve condição expirada.
            const resultado = motor.combate.expirarCondicoes(combatente.condicoes ?? []);

            if (resultado.expiradas.length === 0) {
                continue;
            }

            const encontroCombatenteInternoAlterarCondicoesDto: EncontroCombatenteInternoAlterarCondicoesDto = {
                id: combatente.id,
                condicoes: resultado.condicoes,
            };

            await this.encontroRepository.alterarCondicoes(encontroCombatenteInternoAlterarCondicoesDto);

            // Cada expiração vai para o log.
            const nome = montarCombatenteResumo(combatente).nome;

            for (const condicaoExpirada of resultado.expiradas) {
                const condicaoExpiradaRegistrarDto: EncontroEventoInternoRegistrarDto = {
                    encontroId: encontro.id,
                    combatenteId: combatente.id,
                    tipo: EncontroEventoTipoEnum.CONDICAO_EXPIRADA,
                    rodada: rodadaSeguinte,
                    turno: 1,
                    texto: `${condicaoExpirada.nome} expirou em ${nome}`,
                };

                await this.encontroRepository.registrarEvento(condicaoExpiradaRegistrarDto);
            }
        }

        // O início da rodada vai para o log.
        const encontroEventoInternoRegistrarDto: EncontroEventoInternoRegistrarDto = {
            encontroId: encontro.id,
            combatenteId: null,
            tipo: EncontroEventoTipoEnum.RODADA_INICIADA,
            rodada: rodadaSeguinte,
            turno: 1,
            texto: `Rodada ${rodadaSeguinte} iniciada`,
        };

        await this.encontroRepository.registrarEvento(encontroEventoInternoRegistrarDto);

        // A vez volta ao primeiro slot, pulando quem está impedido.
        const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
            id: encontro.id,
            rodadaAtual: rodadaSeguinte,
            turnoIndice: 0,
        };

        const encontroVirado = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);
        const encontroCorrente = await this.pularTurnosPerdidos(encontroVirado);

        return encontroCorrente;
    }

    /**
     * Consome automaticamente os turnos de quem está sob um marcador `perdeTurno` (Inconsciente,
     * Insolação e afins), registrando cada perda no log. O laço é limitado ao tamanho da ordem: se
     * **todos** estiverem impedidos, o turno para onde está em vez de girar para sempre — cabe ao
     * mestre resolver a cena.
     */
    private async pularTurnosPerdidos(encontro: EncontroLinhaDto): Promise<EncontroLinhaDto> {
        // Sem ninguém na ordem, não há o que pular.
        const motor = obterMotorDoRegistro(encontro);
        const ordemRodada = await this.calcularOrdemCorrente(encontro);

        if (ordemRodada.length === 0) {
            return encontro;
        }

        // Os combatentes por id, para achar quem está na vez.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const combatentes = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);
        const combatentePorId = new Map<number, EncontroCombatenteLinhaDto>();

        for (const combatente of combatentes) {
            combatentePorId.set(combatente.id, combatente);
        }

        // Anda enquanto quem está na vez estiver impedido, no máximo uma volta.
        let encontroCorrente = encontro;

        for (let tentativa = 0; tentativa < ordemRodada.length; tentativa += 1) {
            const slot = ordemRodada[encontroCorrente.turnoIndice];
            const combatenteDaVez = slot ? combatentePorId.get(slot.combatenteId) : undefined;

            if (!combatenteDaVez || !motor.combate.combatentePerdeTurno(combatenteDaVez.condicoes ?? [])) {
                return encontroCorrente;
            }

            // A perda vai para o log.
            const resumo = montarCombatenteResumo(combatenteDaVez);
            const encontroEventoInternoRegistrarDto: EncontroEventoInternoRegistrarDto = {
                encontroId: encontroCorrente.id,
                combatenteId: combatenteDaVez.id,
                tipo: EncontroEventoTipoEnum.ESTADO_ALTERADO,
                rodada: encontroCorrente.rodadaAtual,
                turno: encontroCorrente.turnoIndice + 1,
                texto: `${resumo.nome} perdeu o turno`,
            };

            await this.encontroRepository.registrarEvento(encontroEventoInternoRegistrarDto);

            // No fim da rodada a vez fica onde está.
            const proximoIndice = encontroCorrente.turnoIndice + 1;

            if (proximoIndice >= ordemRodada.length) {
                return encontroCorrente;
            }

            // Passa para o próximo slot.
            const encontroInternoAlterarTurnoDto: EncontroInternoAlterarTurnoDto = {
                id: encontroCorrente.id,
                rodadaAtual: encontroCorrente.rodadaAtual,
                turnoIndice: proximoIndice,
            };

            encontroCorrente = await this.encontroRepository.alterarTurno(encontroInternoAlterarTurnoDto);
        }

        return encontroCorrente;
    }

    /** Registra uma entrada de log na posição corrente do encontro. */
    private async registrarEventoDoTurno(dto: EncontroEventoDoTurnoRegistrarDto): Promise<void> {
        const encontroEventoInternoRegistrarDto: EncontroEventoInternoRegistrarDto = {
            encontroId: dto.encontro.id,
            combatenteId: dto.combatenteId,
            tipo: dto.tipo,
            rodada: Math.max(dto.encontro.rodadaAtual, 1),
            turno: dto.encontro.turnoIndice + 1,
            texto: dto.texto,
        };

        await this.encontroRepository.registrarEvento(encontroEventoInternoRegistrarDto);
    }

    /** Preenche a Iniciativa de quem ainda não tem, com o que foi rolado para cada um. */
    private async preencherIniciativas(dto: EncontroIniciativasPreencherDto): Promise<void> {
        for (const combatente of dto.combatentes) {
            const iniciativaSorteada = dto.iniciativaPorCombatente[combatente.id];

            // Quem já rolou não é sobrescrito.
            if (combatente.iniciativa === null && iniciativaSorteada !== undefined) {
                const encontroCombatenteInternoAlterarIniciativaDto: EncontroCombatenteInternoAlterarIniciativaDto = {
                    id: combatente.id,
                    iniciativa: iniciativaSorteada,
                };

                await this.encontroRepository.alterarIniciativa(encontroCombatenteInternoAlterarIniciativaDto);
            }
        }
    }

    // ── Apoio ──────────────────────────────────────────────────────────────────

    /** Recupera o encontro ou estoura 404. */
    private async recuperarEncontroObrigatorio(dto: EncontroRecuperarDto): Promise<EncontroLinhaDto> {
        // O encontro tem de existir.
        const encontroEncontrado = await this.encontroRepository.recuperarPorId(dto);

        if (!encontroEncontrado) {
            throw new ResourceNotFoundException(NOME_ENCONTRO);
        }

        return encontroEncontrado;
    }

    /** Recupera o combatente ou estoura 404. */
    private async recuperarCombatenteObrigatorio(
        dto: EncontroCombatenteRecuperarDto,
    ): Promise<EncontroCombatenteLinhaDto> {
        // O combatente tem de existir.
        const combatenteEncontrado = await this.encontroRepository.recuperarCombatentePorId(dto);

        if (!combatenteEncontrado) {
            throw new ResourceNotFoundException(NOME_COMBATENTE);
        }

        return combatenteEncontrado;
    }

    /** Recupera e autoriza a edição da identidade de um avulso em encontro mutável. */
    private async recuperarAvulsoMutavel(
        dto: EncontroCombatenteRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CombatenteNoEncontro> {
        const combatente = await this.recuperarCombatenteObrigatorio(dto);

        // Só avulso tem identidade própria.
        if (combatente.fichaId !== null || !combatente.corAvulso) {
            throw new BusinessException("A identidade visual só pode ser alterada em combatente avulso");
        }

        // O encontro dele, ainda aberto, pelo mestre.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: combatente.encontroId,
        };

        const encontro = await this.recuperarEncontroObrigatorio(encontroRecuperarDto);
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: encontro.campanhaId,
        };

        await this.validarMestre(campanhaRecuperarDto, usuarioAtivo);
        validarEncontroMutavel(encontro);

        const contexto: CombatenteNoEncontro = {
            encontro: encontro,
            combatente: combatente,
        };

        return contexto;
    }

    /** Exige ser membro da campanha; devolve o papel para quem precisa distinguir mestre. */
    private async validarMembro(
        dto: CampanhaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<{ papel: TipoCampanhaMembroPapelEnum }> {
        // Quem não é da campanha não passa.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        const membroEncontrado = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membroEncontrado) {
            throw new UnauthorizedAccessException();
        }

        return membroEncontrado;
    }

    /** Exige ser o **mestre** da campanha — quem monta e conduz o encontro. */
    private async validarMestre(dto: CampanhaRecuperarDto, usuarioAtivo: JwtPayload): Promise<void> {
        // Membro que não é o mestre não passa.
        const membroEncontrado = await this.validarMembro(dto, usuarioAtivo);

        if (membroEncontrado.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }
    }

    /**
     * Faz uma mudança que pode mexer na ordem. Na 5.0.0 a vez continua com quem estava agindo (m15-05);
     * na 4.1.4, só a mudança, como sempre foi.
     */
    private async mudarOrdem(
        encontro: EncontroLinhaDto,
        mudar: MudarOrdem,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroLinhaDto> {
        // Na 5.0.0 a mudança passa pela reordenação.
        if (ehDaV5(encontro)) {
            const encontroOrdemRefazerDto: EncontroOrdemRefazerDto = {
                id: encontro.id,
            };

            const encontroReordenado = await this.encontroV5Service.reordenarDepois(
                encontroOrdemRefazerDto,
                mudar,
                usuarioAtivo,
            );

            return encontroReordenado;
        }

        // Na 4.1.4 basta a mudança.
        await mudar();

        return encontro;
    }

    /**
     * Um jogador só mexe na iniciativa do combatente cuja ficha ele **pode ver** — a mesma matriz
     * §14 de `FichaService.recuperarFicha`, reusada em vez de reimplementada. Combatente avulso não
     * tem ficha: só o mestre atribui.
     */
    private async validarCombatenteDoJogador(
        combatente: EncontroCombatenteLinhaDto,
        usuarioAtivo: JwtPayload,
    ): Promise<void> {
        // O avulso é só do mestre.
        if (combatente.fichaId === null) {
            throw new UnauthorizedAccessException();
        }

        // A leitura da ficha recusa quem não a vê.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: combatente.fichaId,
        };

        await this.fichaService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);
    }

    /**
     * Monta o estado completo: combatentes resolvidos (ficha lida, nunca duplicada), a ordem da
     * rodada calculada pelo **motor puro** e o log. Combatente sem iniciativa fica fora da ordem —
     * ela só faz sentido quando todos rolaram (o início do combate exige isso, `m7-04`).
     *
     * Junto do estado, devolve `fichaIdsIdentidadeVisivel` (m7-16): os agentes cuja ficha **não**
     * está oculta (`ficha.oculta`, já carregado na mesma linha do combatente — proibição #28 é sobre
     * reimplementar a consulta de **permissão** dos números, não sobre reler uma coluna já em mãos).
     * `montarEstadoParaUsuario` usa esse conjunto pra decidir quem mantém a "carteirinha" mesmo sem
     * `usuario_ficha_acesso`. E devolve o status da cena-mãe (m7-22), que a mesma função usa para a
     * trava anti-vazamento.
     */
    private async montarEstado(encontro: EncontroLinhaDto): Promise<MontagemEncontro> {
        // Os combatentes, o log e a ordem.
        const encontroCombatentesListarDto: EncontroCombatentesListarDto = {
            encontroId: encontro.id,
        };

        const linhasCombatentes = await this.encontroRepository.listarCombatentes(encontroCombatentesListarDto);
        const combatentes: EncontroCombatenteResumoDto[] = montarCombatentesResumo(linhasCombatentes);
        const encontroEventosListarDto: EncontroEventosListarDto = {
            encontroId: encontro.id,
        };

        const eventos = await this.encontroRepository.listarEventos(encontroEventosListarDto);
        const ordemRodada = calcularOrdemRodada(encontro, combatentes);

        // Os agentes não ocultos mantêm a identidade à vista.
        const fichaIdsIdentidadeVisivel = new Set<number>();

        for (const linha of linhasCombatentes) {
            if (linha.fichaId !== null && linha.fichaOculta !== true) {
                fichaIdsIdentidadeVisivel.add(linha.fichaId);
            }
        }

        // O estado e o que o recorte por usuário precisa saber.
        const estado: EncontroRecuperadoDto = {
            id: encontro.id,
            campanhaId: encontro.campanhaId,
            cenaId: encontro.cenaId,
            nome: encontro.nome,
            status: encontro.status,
            rodadaAtual: encontro.rodadaAtual,
            turnoIndice: encontro.turnoIndice,
            combatentes: combatentes,
            ordemRodada: ordemRodada,
            eventos: eventos,
        };
        const montagem: MontagemEncontro = {
            estado: estado,
            fichaIdsIdentidadeVisivel: fichaIdsIdentidadeVisivel,
            cenaStatus: encontro.cenaStatus,
        };

        return montagem;
    }

    /**
     * Aplica o recorte de revelação (m7-06) do ponto de vista de **um** usuário. O mestre recebe o
     * estado intacto; qualquer outro membro recebe o estado filtrado pelas fichas que ele pode abrir
     * na campanha (números) — e pelas fichas de agente não oculto, pra "carteirinha" (m7-16).
     *
     * O conjunto de fichas com números visíveis vem de `FichaService.listarFichas` — a **service
     * dona** da regra §14, que já distingue mestre de jogador e consulta `usuario_ficha_acesso`.
     * Nada de uma segunda consulta de permissão aqui (proibição #28). `ESPECTADOR` é a única exceção:
     * `listarFichas` sempre o rejeita (decisão de produto #4, m8-espectadores-campanha — espectador
     * nunca vê ficha), então o conjunto sai vazio direto, sem chamar a service — não é uma segunda
     * regra, é o mesmo fato já conhecido, só evitando a exceção.
     *
     * **Trava anti-vazamento (m7-22 + `jogador-acesso-somente-cena-atual`).** Encontro de cena que o
     * papel não lê (`validarCenaVisivelAoPapel`: planejada para quem não é mestre, encerrada para o
     * jogador) recusa (403) — na leitura REST e no broadcast: o gateway descarta o socket cujo recorte
     * estoura, então o `encontro:alterado` de uma cena em preparo só chega ao mestre e o da cena que
     * acabou de encerrar não chega ao jogador (ele refaz a leitura pelo `cena:alterada`).
     */
    private async montarEstadoParaUsuario(
        montagem: MontagemEncontro,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O mestre vê tudo.
        const estado = montagem.estado;
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: estado.campanhaId,
        };

        const membro = await this.validarMembro(campanhaRecuperarDto, usuarioAtivo);

        if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            return estado;
        }

        // Os demais só leem a cena que o papel alcança.
        validarCenaVisivelAoPapel(membro.papel, montagem.cenaStatus);

        // O espectador não tem ficha visível; o jogador, as que pode abrir.
        let fichaIdsVisiveis = new Set<number>();

        if (membro.papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR) {
            const fichaListarDto: FichaListarDto = {
                campanhaId: estado.campanhaId,
            };

            const fichasVisiveis = await this.fichaService.listarFichas(fichaListarDto, usuarioAtivo);

            fichaIdsVisiveis = idsDasFichas(fichasVisiveis);
        }

        // O que não é visível é ocultado.
        const recorte = ocultarNaoRevelados(estado, fichaIdsVisiveis, montagem.fichaIdsIdentidadeVisivel);

        return recorte;
    }

    /**
     * Base comum das duas leituras acima: acha o encontro não-encerrado da cena **ativa** da campanha
     * (`recuperarAbertoDaCenaAtiva` — encontro de cena planejada nunca chega a espectador nem a
     * prévia de jogador, m7-22) e aplica a revelação (m7-06) com o conjunto de fichas dado.
     */
    private async recuperarEncontroAbertoRedigido(
        dto: EncontroAbertoRedigirDto,
    ): Promise<EncontroRecuperadoDto | null> {
        // O combate em andamento, se houver.
        const encontroAbertoRecuperarDto: EncontroAbertoRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const encontroAberto = await this.encontroRepository.recuperarAbertoDaCenaAtiva(encontroAbertoRecuperarDto);

        if (!encontroAberto) {
            return null;
        }

        // O mesmo recorte de revelação, com as fichas informadas.
        const montagem = await this.montarEstado(encontroAberto);
        const recorte = ocultarNaoRevelados(
            montagem.estado,
            dto.fichaIdsVisiveis,
            montagem.fichaIdsIdentidadeVisivel,
        );

        return recorte;
    }

    /** Manda o estado à sala da campanha, cada um com o seu recorte. */
    private async transmitir(montagem: MontagemEncontro): Promise<void> {
        const recortar = this.montarEstadoParaUsuario.bind(this, montagem) as RecortarEncontro;

        await this.campanhaGateway.emitirEncontroAlterado(montagem.estado.campanhaId, recortar);
    }

    /**
     * Monta o estado e o transmite na sala da campanha (§9, broadcast-only): a emissão acontece
     * **depois** da persistência, e nenhuma escrita entra pelo gateway.
     *
     * **Por que a emissão é por usuário (m7-06).** O payload do encontro carrega Vida e defesas de
     * criatura, e a sala `campanha:<id>` mistura mestre e jogadores — um `emit` único entregaria a
     * todos o que só o mestre pode ver. O precedente do `ficha:alterada` (omitir o campo privado
     * para a sala inteira) não serve aqui: o que é segredo para o jogador é justamente o que o painel
     * do mestre existe para mostrar. Então o gateway percorre os sockets da sala e esta service monta
     * um recorte por **usuário distinto** — uma consulta de fichas visíveis por pessoa conectada, não
     * por socket.
     *
     * O retorno é o recorte de **quem chamou**: um jogador que atribui a própria iniciativa não pode
     * receber pela resposta REST o que o broadcast lhe esconderia.
     */
    private async emitirEstado(encontro: EncontroLinhaDto, usuarioAtivo: JwtPayload): Promise<EncontroRecuperadoDto> {
        // A sala recebe primeiro, cada um com o seu recorte.
        const montagem = await this.montarEstado(encontro);

        await this.transmitir(montagem);

        // Quem chamou recebe o dele.
        const estado = await this.montarEstadoParaUsuario(montagem, usuarioAtivo);

        return estado;
    }
}
