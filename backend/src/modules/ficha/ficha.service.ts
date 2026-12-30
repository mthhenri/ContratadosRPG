import { PRESET_INICIATIVA_PADRAO } from './ficha-presets-padrao';
import { randomUUID } from 'node:crypto';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { IMAGEM_EXTENSAO_POR_MIME } from '@contratados-rpg/shared/validators';
import type {
  CampanhaInventarioItemDto,
  CampanhaMembroInternoRecuperadoDto,
} from '@contratados-rpg/shared/dtos/campanha';
import type {
  FichaAcervoListarDto,
  FichaAcessoConcederDto,
  FichaAcessoConcedidoDto,
  FichaAcessoResumoDto,
  FichaAcessoRevogadoDto,
  FichaAcessoRevogarDto,
  FichaAcessosListarDto,
  FichaAlteradaDto,
  FichaCampanhaAtribuidaDto,
  FichaCampanhaInternoAtribuirDto,
  FichaCriadaDto,
  FichaCriarDto,
  FichaCriaturaAlteradaDto,
  FichaCriaturaCriadaDto,
  FichaCriaturaCriarDto,
  FichaImportadaDto,
  FichaImportarDto,
  FichaCriaturaDadosDto,
  FichaCriaturaInternoAlterarDto,
  FichaCriaturaVitalidadeInternoAlterarDto,
  FichaCriaturaRecuperadaDto,
  FichaCriaturaRecuperarDto,
  FichaDerivadosDto,
  FichaDuplicarDto,
  FichaExcluirDto,
  FichaHabilidadeDto,
  FichaIdentidadeDto,
  FichaImagemAlteradaDto,
  FichaImagemFocoDto,
  FichaImagemAlterarDto,
  FichaImagemExcluirDto,
  FichaInternoAlterarDto,
  FichaInventarioItemMandarParaBaseDto,
  FichaInventarioItemPegarDto,
  FichaJogadorDadosDto,
  FichaListarDto,
  FichaMediasEsquadraoDto,
  FichaNpcAlteradaDto,
  FichaNpcCriadaDto,
  FichaNpcCriarDto,
  FichaNpcDadosDto,
  FichaNpcInternoAlterarDto,
  FichaNpcRecuperadaDto,
  FichaNpcRecuperarDto,
  FichaNpcVitalidadeInternoAlterarDto,
  FichaOrigemDto,
  FichaPreviaJogadorRecuperarDto,
  FichaRecuperadaDto,
  FichaRecuperarDto,
  FichaResumoDto,
  FichaResumoInternoDto,
  FichaRolagemIdentidadeAvaliarDto,
  FichaVitalidadeAlterarDto,
  FichaVitalidadeInternoAlterarDto,
} from '@contratados-rpg/shared/dtos/ficha';
import {
  ClasseEnum,
  ItemCategoriaEnum,
  TipoCampanhaMembroPapelEnum,
  TipoFichaEnum,
  TipoMotorEnum,
  TipoUsuarioEnum,
} from '@contratados-rpg/shared/enums';
import type { MotorFicha } from '@contratados-rpg/shared/motores/motor';
import {
  ARMAZENAMENTO_PROVEDOR,
  ArmazenamentoPastaEnum,
  type ArmazenamentoProvedor,
} from '../../core/armazenamento';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../core/exceptions';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import {
  motorTemTrava,
  obterMotorDoRegistro,
  obterMotorParaCriarFicha,
  recuperarMotorDaRequisicao,
  validarDocumentoInteiro,
  validarMotorDaCampanha,
  validarMotorDaFicha,
} from '../../core/motor';
import type { JwtPayload } from '../../core/sessao/jwt-payload.interface';
import { CampanhaRepository } from '../campanha/campanha.repository';
import { CampanhaService } from '../campanha/campanha.service';
import { omitirCamposPrivados, preservarCamposPrivados } from './ficha-campos-privados.util';
import { FichaRepository } from './ficha.repository';
import { validarDadosNpc } from "./ficha-npc-validacao.util";

/** Item do inventário da ficha, na forma do contrato. */
type ItemInventarioFicha = FichaJogadorDadosDto['inventario']['itens'][number];

/** Tamanho máximo do avatar da ficha (m3-62) — 2MB. */
const TAMANHO_MAXIMO_IMAGEM_BYTES = 2 * 1024 * 1024;

/**
 * Regras da ficha de jogador (SYSTEM.SPEC §13/§14): CRUD com a **matriz de permissões** (§14) e a
 * **validação do documento de jogo contra o motor da ficha** (§11 camada 2) antes de persistir.
 * As contas são sempre as da versão marcada na ficha, ou na campanha para as médias (m12-07).
 * Toda a inteligência — permissões e validação — vive aqui; a service é o único árbitro (proibição
 * #28) e a controller apenas repassa (proibição #2). As queries de `ficha`/`usuario_ficha_acesso`
 * vêm do `FichaRepository` (módulo dono — proibição #23); o papel do usuário na campanha vem do
 * `CampanhaRepository` (módulo dono de `campanha_membro`), reusado sem duplicar a regra.
 *
 * Escopo m3-03: a ficha criada aqui é sempre do tipo `JOGADOR`, com dono = usuário autenticado
 * (`@ActiveUser().sub`) por padrão — **o mestre pode informar outro dono** (§14: "criar ficha de
 * jogador" é irrestrito para o mestre, só a própria para os demais). A concessão de visualização
 * a outro membro (`usuario_ficha_acesso`) é criada em m3-04; aqui só se **lê** essa concessão
 * para arbitrar a visualização. A criação e a alteração emitem, após persistir,
 * `ficha:criada`/`ficha:alterada` pelo `CampanhaGateway` (broadcast-only — m3-05).
 */
@Injectable()
export class FichaService {
  constructor(
    private readonly fichaRepositorio: FichaRepository,
    private readonly campanhaRepositorio: CampanhaRepository,
    @Inject(forwardRef(() => CampanhaService))
    private readonly campanhaService: CampanhaService,
    @Inject(forwardRef(() => CampanhaGateway))
    private readonly campanhaGateway: CampanhaGateway,
    @Inject(ARMAZENAMENTO_PROVEDOR)
    private readonly armazenamentoProvedor: ArmazenamentoProvedor,
  ) {}

  /**
   * Cria uma ficha de jogador — numa campanha de que o autenticado é membro (§14), ou **solta**
   * no acervo do dono (m3-28) quando `campanhaId` está ausente/`null`. Sem `usuarioId` no `dto`,
   * o dono é o próprio autenticado; **com** `usuarioId`, o dono é o membro indicado — só permitido
   * se o autenticado for o **mestre** da campanha (matriz §14: "criar ficha de jogador" é
   * irrestrito para o mestre, só a própria para os demais), e o alvo precisa ser membro
   * (`validarMembroAlvo`, mesma checagem da concessão de acesso — m3-04). O documento de jogo é
   * validado contra o motor da ficha antes de persistir; dados incoerentes → `BusinessException`.
   *
   * **Ficha solta (m3-28).** Sem `campanhaId`, `validarMembro` é pulada por completo — não há
   * campanha para validar o vínculo — e o dono é sempre o próprio autenticado (`usuarioId` do
   * `dto`, que só faz sentido para o mestre atribuir a outro membro, é ignorado). A ficha nasce
   * sem sala de campanha, então `emitirFichaCriada` não dispara (ninguém está esperando).
   *
   * **Versão das regras (m12-07).** A ficha nasce com as do site que a criou. Numa campanha, elas
   * têm de ser as mesmas da campanha; senão, `BusinessException`.
   */
  async criarFicha(dto: FichaCriarDto, usuarioAtivo: JwtPayload): Promise<FichaCriadaDto> {
    // `== null` cobre `undefined` (corpo da requisição, DTO público) e `null` (repasse direto de
    // `duplicarFicha`, que lê `campanhaId` de uma `FichaRecuperadaDto` já tipada `number | null`).
    if (dto.campanhaId == null) {
      const motor = obterMotorParaCriarFicha();
      this.validarDadosContraRegras(dto.dados, motor.ficha);
      this.validarCor(dto.cor);
      return this.fichaRepositorio.criarFicha({
        campanhaId: null,
        usuarioId: usuarioAtivo.sub,
        tipo: TipoFichaEnum.JOGADOR,
        motor: motor.codigo,
        nome: dto.nome,
        cor: dto.cor ?? null,
        dados: this.aplicarPresetIniciativa(
          this.aplicarSnapshotDeMaximos(dto.dados, motor.ficha),
        ),
      });
    }

    const membroAtivo = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membroAtivo || this.campanhaService.ehEspectador(membroAtivo.papel)) {
      throw new UnauthorizedAccessException();
    }

    const donoId = dto.usuarioId ?? usuarioAtivo.sub;
    if (donoId !== usuarioAtivo.sub) {
      if (membroAtivo.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
        throw new UnauthorizedAccessException();
      }
      await this.validarMembroAlvo({ campanhaId: dto.campanhaId, usuarioId: donoId });
    }

    const motor = obterMotorParaCriarFicha();
    validarMotorDaCampanha(membroAtivo, { motor: motor.codigo });
    this.validarDadosContraRegras(dto.dados, motor.ficha);
    this.validarCor(dto.cor);

    const fichaCriada = await this.fichaRepositorio.criarFicha({
      campanhaId: dto.campanhaId,
      usuarioId: donoId,
      tipo: TipoFichaEnum.JOGADOR,
      motor: motor.codigo,
      nome: dto.nome,
      cor: dto.cor ?? null,
      dados: this.aplicarPresetIniciativa(this.aplicarSnapshotDeMaximos(dto.dados, motor.ficha)),
    });

    // A ficha nasce sempre visível (`oculta` só muda por `alterarFicha`).
    this.emitirFichaEntrouNaCampanha(fichaCriada, { tipo: TipoFichaEnum.JOGADOR, oculta: false });
    return fichaCriada;
  }

  /**
   * Lista as fichas de uma campanha respeitando a matriz de permissões (§14): o mestre vê todas; um
   * membro comum vê só as próprias e as concedidas (`usuario_ficha_acesso`). Exige que o autor seja
   * `MESTRE` ou `JOGADOR` da campanha — **m8-02**: `ESPECTADOR` é sempre rejeitado
   * (`UnauthorizedAccessException`), mesmo sendo membro (decisão de produto #4 —
   * `m8-espectadores-campanha`: espectador nunca vê ficha).
   */
  async listarFichas(dto: FichaListarDto, usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
    const membroEncontrado = await this.recuperarMembroLeitor(dto, usuarioAtivo);
    return this.listarFichasDoMembro(dto, membroEncontrado, usuarioAtivo);
  }

  /** Vínculo de quem pode listar as fichas da campanha: `MESTRE` ou `JOGADOR`, nunca espectador. */
  private async recuperarMembroLeitor(
    dto: FichaListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CampanhaMembroInternoRecuperadoDto> {
    const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membroEncontrado || this.campanhaService.ehEspectador(membroEncontrado.papel)) {
      throw new UnauthorizedAccessException();
    }
    return membroEncontrado;
  }

  /** As fichas que o membro, já conferido, enxerga: o mestre todas; o jogador as dele e as concedidas. */
  private async listarFichasDoMembro(
    dto: FichaListarDto,
    membro: CampanhaMembroInternoRecuperadoDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaResumoDto[]> {
    if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
      const fichas = await this.fichaRepositorio.listarPorCampanha(dto);
      return fichas.map((ficha) => this.paraResumoPublico(ficha));
    }

    const fichas = await this.fichaRepositorio.listarVisiveisParaUsuario({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    return fichas.map((ficha) => this.paraResumoPublico(ficha));
  }

  /**
   * Lista as fichas de uma campanha visíveis a um **alvo** específico (m8-02, prévia de jogador
   * — `CampanhaProjecaoService`) — a mesma regra de `listarFichas` no ramo não-mestre
   * (`listarVisiveisParaUsuario`), mas calculada com a identidade do `usuarioAlvoId`, nunca do
   * mestre que pede a prévia (decisão de produto #6: "a service calcula... exatamente com a
   * identidade do alvo"). Quem pode pedir a prévia de quem já foi decidido pelo chamador; aqui
   * só se confirma que o alvo é `JOGADOR` ativo da campanha — a mesma consulta que qualquer outro
   * método deste service já faz, não uma regra nova. `UnauthorizedAccessException` se o alvo não
   * for `JOGADOR` da campanha.
   */
  async listarFichasParaAlvo(dto: {
    readonly campanhaId: number;
    readonly usuarioAlvoId: number;
  }): Promise<FichaResumoDto[]> {
    const membroAlvo = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioAlvoId,
    });
    if (!membroAlvo || !this.campanhaService.ehJogador(membroAlvo.papel)) {
      throw new UnauthorizedAccessException();
    }

    const fichas = await this.fichaRepositorio.listarVisiveisParaUsuario({
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioAlvoId,
    });
    return fichas.map((ficha) => this.paraResumoPublico(ficha));
  }

  /**
   * Lista os agentes (`JOGADOR`) não ocultos de uma campanha inteira (m8-07, Painel do
   * espectador) — diferente de `listarFichas`/`listarFichasParaAlvo`, aqui não há "dono" de
   * referência: o espectador não possui ficha nenhuma na campanha, então a matriz de visibilidade
   * por dono (§14) não se aplica. O único corte é a ocultação da própria ficha (m3-65, "Continua
   * valendo" da spec da task): nenhuma ficha `oculta` aparece, sem exceção — nem para o mestre em
   * prévia (`CampanhaProjecaoService` chama este método pros dois casos). Reusa `listarPorCampanha`
   * (mesma consulta do mestre) e filtra tipo/ocultação em memória, sem SQL novo. Nunca chamado
   * direto pela controller de ficha — só pela projeção do painel de espectador.
   */
  async listarFichasParaEspectador(dto: FichaListarDto): Promise<FichaResumoDto[]> {
    const fichas = await this.fichaRepositorio.listarPorCampanha(dto);
    return fichas
      .filter(
        (ficha) => (ficha.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR && !ficha.oculta,
      )
      .map((ficha) => this.paraResumoPublico(ficha));
  }

  /**
   * Ficha completa (com `dados`) calculada com a identidade do **alvo** (m8-04, `m8-espectadores-
   * campanha`) — igual a `recuperarFicha`, mas a visibilidade/redação nunca usa `usuarioAtivo`, e
   * sim `dto.usuarioAlvoId` (`avaliarVisibilidadePara`, a mesma regra de `recuperarFicha` — nunca
   * reimplementada, só avaliada para outro usuário). Só o **mestre** da campanha da ficha pode
   * requisitar; o alvo precisa ser `JOGADOR` ativo dessa campanha. Alimenta a Prévia de jogador
   * (`CampanhaProjecaoService.recuperarFichaPreviaJogador`) — nunca chamado direto pela controller
   * de ficha (proibido pedir a ficha de outra pessoa "por fora"; só via a projeção de prévia, que
   * já valida mestre+alvo antes de chegar aqui). `ResourceNotFoundException` se a ficha não
   * existir ou não tiver campanha (m3-28: prévia não se aplica a ficha solta);
   * `UnauthorizedAccessException` se o requisitante não for mestre da campanha, o alvo não for
   * `JOGADOR`, ou o alvo não tiver nenhuma visibilidade sobre a ficha.
   */
  async recuperarFichaParaAlvo(
    dto: FichaPreviaJogadorRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!fichaEncontrada || fichaEncontrada.campanhaId === null) {
      throw new ResourceNotFoundException('Ficha');
    }

    const membroAtivo = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: fichaEncontrada.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membroAtivo || !this.campanhaService.ehMestre(membroAtivo.papel)) {
      throw new UnauthorizedAccessException();
    }

    const membroAlvo = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: fichaEncontrada.campanhaId,
      usuarioId: dto.usuarioAlvoId,
    });
    if (!membroAlvo || !this.campanhaService.ehJogador(membroAlvo.papel)) {
      throw new UnauthorizedAccessException();
    }

    const ehSoVisualizador = await this.avaliarVisibilidadePara(fichaEncontrada, dto.usuarioAlvoId);
    if (ehSoVisualizador) {
      return { ...fichaEncontrada, dados: omitirCamposPrivados(fichaEncontrada.dados) };
    }
    return fichaEncontrada;
  }

  /**
   * Agrega apenas os agentes autorizados por `listarFichas`, preservando dono, mestre e
   * concessão suspensa. O motor da campanha calcula médias sem arredondamento antecipado.
   * Fonte: sistema-v4.1.5.md, “Iniciando um Novo Agente”.
   */
  async calcularMediasEsquadrao(
    dto: FichaListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaMediasEsquadraoDto> {
    const membro = await this.recuperarMembroLeitor(dto, usuarioAtivo);
    const fichas = await this.listarFichasDoMembro(dto, membro, usuarioAtivo);
    return obterMotorDoRegistro(membro).ficha.calcularMediasEsquadrao({
      fichas: fichas.filter(ficha => (ficha.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR),
    });
  }

  /**
   * Lista **todas** as fichas ativas do dono — com e sem campanha (m3-28, o acervo `/fichas`).
   * Sem checagem de permissão além do JWT: cada usuário só enxerga o próprio acervo (`usuarioId`
   * vem do autenticado, montado pela controller). Cada site lista só as fichas da sua versão das
   * regras (m13-03).
   */
  async listarAcervo(dto: FichaAcervoListarDto): Promise<FichaResumoDto[]> {
    const fichas = await this.fichaRepositorio.listarPorUsuario({
      ...dto,
      motor: recuperarMotorDaRequisicao(),
    });
    return fichas.map((ficha) => this.paraResumoPublico(ficha));
  }

  /** As cópias 5.0.0 que o usuário edita por ser Mestre da campanha da original (m14-02). */
  async listarCopiasParaMestre(usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
    const copias = await this.fichaRepositorio.listarCopiasParaMestre({
      usuarioId: usuarioAtivo.sub,
    });
    return copias.map((copia) => this.paraResumoPublico(copia));
  }

  /**
   * Reduz o `FichaResumoInternoDto` (repository) ao `FichaResumoDto` público, computando
   * `sobrecarregado` com exatidão (`calcularResumoCompras`, do motor da ficha — a mesma
   * conta da aba Inventário) em vez da aproximação em SQL da 1ª tentativa. Monta o objeto público
   * campo a campo (não um spread) para não vazar `itens`/`amplificadores`/`dinheiro`/`vontade`/
   * `inventarioMaximo` bruto pra fora do backend — esses só existem pra alimentar este cálculo.
   */
  private paraResumoPublico(fichaInterna: FichaResumoInternoDto): FichaResumoDto {
    if (fichaInterna.dadosMotor) return this.paraResumoPublicoPeloMotor(fichaInterna, fichaInterna.dadosMotor);
    const motor = obterMotorDoRegistro(fichaInterna).ficha;
    const defesasNpc = fichaInterna.tipo === TipoFichaEnum.NPC
      && fichaInterna.defesa !== undefined && fichaInterna.esquiva !== undefined
      && fichaInterna.bloqueio !== undefined
      ? motor.calcularDefesasNpc({
          defesaBase: fichaInterna.defesa,
          esquivar: fichaInterna.esquiva,
          bloquear: fichaInterna.bloqueio,
          inventario: fichaInterna.itens,
        })
      : null;
    const statsEfetivos =
      fichaInterna.tipo === TipoFichaEnum.JOGADOR
        ? motor.calcularStatsEfetivos({
            classe: fichaInterna.classe,
            nivel: fichaInterna.nivel,
            atributos: fichaInterna.atributos,
            habilidades: fichaInterna.habilidades,
            derivados: {
              defesa: fichaInterna.defesa,
              esquiva: fichaInterna.esquiva,
              bloqueio: fichaInterna.bloqueio,
              contraAtaque: fichaInterna.contraAtaque,
            },
            estado: {
              vidaMaxima: fichaInterna.vidaMaxima,
              energiaMaxima: fichaInterna.energiaMaxima,
            },
            itens: fichaInterna.itens,
            amplificadores: fichaInterna.amplificadores,
          })
        : null;
    return {
      id: fichaInterna.id,
      campanhaId: fichaInterna.campanhaId,
      campanhaNome: fichaInterna.campanhaNome,
      usuarioId: fichaInterna.usuarioId,
      nome: fichaInterna.nome,
      cor: fichaInterna.cor,
      imagemUrl: fichaInterna.imagemUrl,
      tipo: fichaInterna.tipo,
      categoria: fichaInterna.categoria,
      na: fichaInterna.na,
      vd: fichaInterna.vd,
      registro: fichaInterna.registro,
      porte: fichaInterna.porte,
      comportamento: fichaInterna.comportamento,
      classe: fichaInterna.classe,
      arquetipo: fichaInterna.arquetipo,
      nivel: fichaInterna.nivel,
      vidaAtual: fichaInterna.vidaAtual,
      vidaMaxima: statsEfetivos?.vidaMaxima ?? fichaInterna.vidaMaxima,
      energiaAtual: fichaInterna.energiaAtual,
      energiaMaxima: statsEfetivos?.energiaMaxima ?? fichaInterna.energiaMaxima,
      morrendo: fichaInterna.morrendo,
      machucado: fichaInterna.machucado,
      inconsciente: fichaInterna.inconsciente,
      prestigio: fichaInterna.prestigio,
      defesa: statsEfetivos?.defesa ?? defesasNpc?.defesa ?? fichaInterna.defesa,
      esquiva: statsEfetivos?.esquiva ?? defesasNpc?.esquiva ?? fichaInterna.esquiva,
      bloqueio: statsEfetivos?.bloqueio ?? defesasNpc?.bloqueio ?? fichaInterna.bloqueio,
      contraAtaque: statsEfetivos?.contraAtaque ?? fichaInterna.contraAtaque,
      personalidade: fichaInterna.personalidade,
      origemNome: fichaInterna.origemNome,
      sobrecarregado: this.calcularSobrecarregado(fichaInterna, motor),
      motor: fichaInterna.motor,
    };
  }

  /**
   * Resumo de uma ficha cujo motor calcula o agente inteiro de uma vez (5.0.0, m13-03). Criatura e NPC
   * ainda não têm conta nessa versão (M17): aparecem com nome e imagem, sem derrubar a lista.
   */
  private paraResumoPublicoPeloMotor(
    fichaInterna: FichaResumoInternoDto,
    dados: FichaJogadorDadosDto,
  ): FichaResumoDto {
    const { id, campanhaId, campanhaNome, usuarioId, nome, cor, imagemUrl, tipo, motor } =
      fichaInterna;
    const agente = tipo === TipoFichaEnum.JOGADOR
      ? obterMotorDoRegistro(fichaInterna).resumirAgenteEmJogo?.(dados)
      : undefined;
    return {
      id, campanhaId, campanhaNome, usuarioId, nome, cor, imagemUrl, tipo, motor,
      classe: (agente ?? dados).classe,
      arquetipo: agente?.arquetipo ?? null,
      nivel: agente?.nivel ?? 0,
      vidaAtual: agente?.vidaAtual ?? 0,
      vidaMaxima: agente?.vidaMaxima,
      energiaAtual: agente?.energiaAtual ?? 0,
      energiaMaxima: agente?.energiaMaxima,
      defesa: agente?.defesa,
      esquiva: agente?.esquiva,
      bloqueio: agente?.bloqueio,
      morrendo: agente?.morrendo ?? false,
      machucado: agente?.machucado ?? false,
      inconsciente: agente?.inconsciente ?? false,
      sobrecarregado: agente?.sobrecarregado,
      prestigio: agente?.prestigio,
      personalidade: agente?.personalidade,
      origemNome: agente?.origemNome,
    };
  }

  /**
   * `true` quando o peso do inventário principal excede o Inventário Máximo efetivo (aviso, não
   * trava — `sistema-v4.1.3.md`). Soma o ajuste de amplificador (`ajusteInventarioAmplificadores`)
   * ao snapshot bruto de `inventarioMaximo` antes de chamar `calcularResumoCompras` — mesmo passo
   * que a aba Inventário já faz no cliente (`inventarioMaximoEfetivo`) antes de montar o resumo de
   * compras. `undefined` numa ficha sem `derivados.inventarioMaximo` salvo (retrocompat) — sem o
   * máximo não há o que comparar.
   */
  private calcularSobrecarregado(
    fichaInterna: FichaResumoInternoDto,
    motor: MotorFicha,
  ): boolean | undefined {
    // NPC recebe equipamento diretamente; não participa do teto de inventário de agente.
    if (fichaInterna.tipo === TipoFichaEnum.NPC) return undefined;
    if (fichaInterna.inventarioMaximo === undefined) {
      return undefined;
    }
    const inventarioMaximoEfetivo =
      fichaInterna.inventarioMaximo
      + motor.ajusteInventarioAmplificadores(fichaInterna.amplificadores);
    const resumoCompras = motor.calcularResumoCompras({
      itens: fichaInterna.itens,
      amplificadores: fichaInterna.amplificadores,
      dinheiro: fichaInterna.dinheiro ?? 0,
      prestigio: fichaInterna.prestigio ?? 0,
      inventario: inventarioMaximoEfetivo,
      vontade: fichaInterna.vontade,
    });
    return resumoCompras.pesoUsado > resumoCompras.inventarioEfetivo;
  }

  /**
   * Recupera uma ficha pelo `id`, exigindo permissão de **visualização** (§14): dono, mestre da
   * campanha ou membro com concessão em `usuario_ficha_acesso`. `ResourceNotFoundException` se a
   * ficha não existir; `UnauthorizedAccessException` se o autor não puder vê-la. Um visualizador
   * só-acesso (nem dono, nem mestre) nunca recebe `CAMPOS_PRIVADOS_FICHA` (m3-50 — `historia`) — o
   * dado nem trafega, não é só ocultado no front.
   */
  async recuperarFicha(
    dto: FichaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    const { ficha, podeEditar } = await this.recuperarFichaComPermissao(dto, usuarioAtivo);
    return podeEditar ? ficha : { ...ficha, dados: omitirCamposPrivados(ficha.dados) };
  }

  /** A ficha inteira para a tela da 4.1.4, que não entende o documento de outra versão (m13-05). */
  async recuperarFichaInteira(
    dto: FichaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    const ficha = await this.recuperarFicha(dto, usuarioAtivo);
    validarDocumentoInteiro(ficha);
    return ficha;
  }

  /** A ficha e se quem pediu a edita, com as permissões de `recuperarFicha` (m13-05). */
  async recuperarFichaComPermissao(
    dto: FichaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<{ readonly ficha: FichaRecuperadaDto; readonly podeEditar: boolean }> {
    const ficha = await this.fichaRepositorio.recuperarPorId(dto);
    if (!ficha) throw new ResourceNotFoundException('Ficha');
    const ehSoVisualizador = await this.validarPermissaoVisualizacao(ficha, usuarioAtivo);
    return { ficha, podeEditar: !ehSoVisualizador };
  }

  /**
   * Altera `nome` e o documento de jogo de uma ficha, exigindo permissão de **edição** (§14): só o
   * dono ou o mestre da campanha. O `id` vem no DTO (montado pela controller com o `@Param`). O
   * documento é validado contra o motor da ficha antes de persistir. Para o **dono**, a Identidade
   * já definida (Personalidade/Origem) é travada (m3-24 — `validarImutabilidadeIdentidade`); o
   * mestre altera as duas livremente. O Contrato (m3-40) segue a mesma lógica — o dono nunca o
   * altera, só o mestre (`validarContratoSomenteMestre`). `ResourceNotFoundException` se a ficha
   * não existir; `UnauthorizedAccessException` se o autor não puder editá-la; `BusinessException`
   * se os dados forem incoerentes, a Identidade travada for alterada pelo dono, ou o dono tentar
   * alterar o Contrato. `CAMPOS_PRIVADOS_FICHA` ausentes no documento enviado são mantidos como
   * estão gravados (`preservarCamposPrivados`, P-080).
   */
  async alterarFicha(
    dto: FichaInternoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaAlteradaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);
    validarDocumentoInteiro(fichaEncontrada);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);
    this.validarDadosContraRegras(dto.dados, obterMotorDoRegistro(fichaEncontrada).ficha);
    this.validarCor(dto.cor);
    this.validarImagemFoco(dto.imagemFoco);
    if (fichaEncontrada.usuarioId === usuarioAtivo.sub) {
      this.validarImutabilidadeIdentidade(fichaEncontrada.dados.identidade, dto.dados.identidade);
      this.validarContratoSomenteMestre(fichaEncontrada.dados.contrato, dto.dados.contrato);
    }

    const fichaAlterada = await this.fichaRepositorio.alterarFicha({
      ...dto,
      dados: preservarCamposPrivados(fichaEncontrada.dados, dto.dados),
    });
    if (!fichaEncontrada.oculta && fichaAlterada.oculta) {
      // O retorno de `alterarFicha` não traz `tipo` (sem o `JOIN`); ele não muda nesta rota.
      await this.expulsarConcessionariosSuspensos({ ...fichaAlterada, tipo: fichaEncontrada.tipo });
    }
    this.campanhaGateway.emitirFichaAlterada(fichaAlterada);
    this.emitirRecortesAlterados(fichaEncontrada, fichaAlterada);
    if (
      fichaAlterada.campanhaId !== null &&
      fichaEncontrada.oculta !== fichaAlterada.oculta
    ) {
      this.campanhaGateway.emitirFichaVisibilidadeAlterada({
        campanhaId: fichaAlterada.campanhaId,
      });
      await this.campanhaGateway.invalidarRolagemRecortesDaFicha({
        fichaId: fichaAlterada.id, campanhaIds: [fichaAlterada.campanhaId],
      });
    }
    return fichaAlterada;
  }

  /**
   * "Pegar" um item do inventário de esquadrão pra própria ficha (§ inventário de esquadrão) —
   * só o dono da ficha pode (não o mestre em nome de outro jogador: quem recebe o item decide).
   * Reusa o gate único de acesso ao inventário (`CampanhaService.validarAcessoInventario` —
   * proibição #28). Sem `quantidade`, transfere o item inteiro; com `quantidade`, subtrai do lado
   * da campanha e soma só essa parte à ficha. `ResourceNotFoundException` se a ficha ou o item da
   * campanha não existirem; `UnauthorizedAccessException` se a ficha não for do autenticado ou
   * ele não tiver acesso ao inventário (gate); `BusinessException` se a ficha não tiver campanha
   * ou a quantidade pedida for inválida.
   */
  async pegarItemInventario(
    dto: FichaInventarioItemPegarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }
    if (fichaEncontrada.usuarioId !== usuarioAtivo.sub) {
      throw new UnauthorizedAccessException();
    }
    validarMotorDaFicha(fichaEncontrada);
    validarDocumentoInteiro(fichaEncontrada);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);
    if (fichaEncontrada.campanhaId === null) {
      throw new BusinessException('Ficha sem campanha não tem inventário de esquadrão');
    }

    await this.campanhaService.validarAcessoInventario({
      campanhaId: fichaEncontrada.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });

    const itensCampanha = await this.campanhaRepositorio.recuperarInventario({
      campanhaId: fichaEncontrada.campanhaId,
    });
    const itemCampanha = itensCampanha.find((item) => item.id === dto.campanhaItemId);
    if (!itemCampanha) {
      throw new ResourceNotFoundException('Item do inventário de esquadrão');
    }

    const quantidadeTransferida = dto.quantidade ?? itemCampanha.quantidade;
    if (quantidadeTransferida <= 0 || quantidadeTransferida > itemCampanha.quantidade) {
      throw new BusinessException('Quantidade inválida para transferência');
    }

    const itensCampanhaAlterados =
      quantidadeTransferida === itemCampanha.quantidade
        ? itensCampanha.filter((item) => item.id !== itemCampanha.id)
        : itensCampanha.map((item) =>
            item.id === itemCampanha.id
              ? { ...item, quantidade: item.quantidade - quantidadeTransferida }
              : item,
          );

    const itemParaFicha: ItemInventarioFicha = {
      nome: itemCampanha.nome,
      categoria: itemCampanha.categoria,
      custo: itemCampanha.custo,
      peso: itemCampanha.peso,
      quantidade: quantidadeTransferida,
      guardada: true,
      descricao: itemCampanha.descricao,
      dano: itemCampanha.dano,
      informacao: itemCampanha.informacao,
      resistencia: itemCampanha.resistencia,
      bonus: itemCampanha.bonus,
      modificacoes: itemCampanha.modificacoes ?? [],
    };

    const fichaAlterada = await this.fichaRepositorio.alterarInventario({
      id: dto.fichaId,
      dados: {
        ...fichaEncontrada.dados,
        inventario: {
          ...fichaEncontrada.dados.inventario,
          itens: [...fichaEncontrada.dados.inventario.itens, itemParaFicha],
        },
      },
    });
    await this.campanhaRepositorio.alterarInventario({
      campanhaId: fichaEncontrada.campanhaId,
      itens: itensCampanhaAlterados,
    });

    this.campanhaGateway.emitirFichaAlterada(fichaAlterada);
    this.emitirRecortesAlterados(fichaEncontrada, fichaAlterada);
    this.campanhaGateway.emitirInventarioAlterado({ campanhaId: fichaEncontrada.campanhaId });

    return fichaAlterada;
  }

  /**
   * "Mandar pra base" um item do inventário da própria ficha (§ inventário de esquadrão) — o
   * `indice` endereça a posição em `dados.inventario.itens` (mesmo endereçamento por posição do
   * `ficha-inventario.component.ts`, já que `CarrinhoItemDto.id` só existe em containers de
   * sub-inventário). Bloqueado se o item estiver `equipado: true` (precisa desequipar primeiro).
   * Mesmas exceptions de `pegarItemInventario`; `ResourceNotFoundException` também para índice
   * fora dos limites do array atual.
   */
  async mandarItemInventarioParaBase(
    dto: FichaInventarioItemMandarParaBaseDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }
    if (fichaEncontrada.usuarioId !== usuarioAtivo.sub) {
      throw new UnauthorizedAccessException();
    }
    validarMotorDaFicha(fichaEncontrada);
    validarDocumentoInteiro(fichaEncontrada);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);
    if (fichaEncontrada.campanhaId === null) {
      throw new BusinessException('Ficha sem campanha não tem inventário de esquadrão');
    }

    await this.campanhaService.validarAcessoInventario({
      campanhaId: fichaEncontrada.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });

    const itensFicha = fichaEncontrada.dados.inventario.itens;
    const itemOrigem = itensFicha[dto.indice];
    if (!itemOrigem) {
      throw new ResourceNotFoundException('Item do inventário da ficha');
    }
    if (itemOrigem.equipado) {
      throw new BusinessException('Desequipe o item antes de mandá-lo para a base');
    }

    const quantidadeTransferida = dto.quantidade ?? itemOrigem.quantidade;
    if (quantidadeTransferida <= 0 || quantidadeTransferida > itemOrigem.quantidade) {
      throw new BusinessException('Quantidade inválida para transferência');
    }

    const itensFichaAlterados =
      quantidadeTransferida === itemOrigem.quantidade
        ? itensFicha.filter((_item, indiceAtual) => indiceAtual !== dto.indice)
        : itensFicha.map((item, indiceAtual) =>
            indiceAtual === dto.indice ? { ...item, quantidade: item.quantidade - quantidadeTransferida } : item,
          );

    const itensCampanha = await this.campanhaRepositorio.recuperarInventario({
      campanhaId: fichaEncontrada.campanhaId,
    });
    const itemNovoCampanha: CampanhaInventarioItemDto = {
      id: randomUUID(),
      nome: itemOrigem.nome,
      categoria: itemOrigem.categoria,
      custo: itemOrigem.custo,
      peso: itemOrigem.peso,
      quantidade: quantidadeTransferida,
      descricao: itemOrigem.descricao,
      dano: itemOrigem.dano,
      informacao: itemOrigem.informacao,
      resistencia: itemOrigem.resistencia,
      bonus: itemOrigem.bonus,
      ...(itemOrigem.modificacoes.length > 0 ? { modificacoes: itemOrigem.modificacoes } : {}),
    };

    const fichaAlterada = await this.fichaRepositorio.alterarInventario({
      id: dto.fichaId,
      dados: {
        ...fichaEncontrada.dados,
        inventario: { ...fichaEncontrada.dados.inventario, itens: itensFichaAlterados },
      },
    });
    await this.campanhaRepositorio.alterarInventario({
      campanhaId: fichaEncontrada.campanhaId,
      itens: [...itensCampanha, itemNovoCampanha],
    });

    this.campanhaGateway.emitirFichaAlterada(fichaAlterada);
    this.emitirRecortesAlterados(fichaEncontrada, fichaAlterada);
    this.campanhaGateway.emitirInventarioAlterado({ campanhaId: fichaEncontrada.campanhaId });

    return fichaAlterada;
  }

  /** Altera somente Vida/Energia atual, sem expor o `PUT` completo aos cards da campanha. */
  async alterarVitalidade(
    dto: FichaVitalidadeInternoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaAlteradaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);
    validarDocumentoInteiro(fichaEncontrada);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);
    const estado = this.extrairVitalidade(dto.estado);
    this.validarVitalidade(estado);
    const estadoComMachucado = this.resolverMachucadoNaVitalidade(fichaEncontrada, estado);
    const fichaAlterada = await this.fichaRepositorio.alterarVitalidade({
      id: dto.id,
      estado: estadoComMachucado,
    });
    this.campanhaGateway.emitirFichaAlterada(fichaAlterada);
    this.emitirRecortesAlterados(fichaEncontrada, fichaAlterada);
    return fichaAlterada;
  }

  /**
   * Deriva o Machucado (I-032) a partir da Vida quando `estado` traz `vidaAtual` — histerese de
   * `resolverMachucadoPelaVida` (motor da ficha): liga em ≤ 50%, mantém entre 50%-99%,
   * desliga só em 100%. Não altera nada quando só `energiaAtual` mudou (Vida intacta) — o toggle
   * manual (Anestesia etc., `ajustarCondicoes`) continua valendo até a próxima mudança de Vida.
   */
  private resolverMachucadoNaVitalidade(
    ficha: FichaRecuperadaDto,
    estado: FichaVitalidadeAlterarDto,
  ): FichaVitalidadeAlterarDto & { readonly machucado?: boolean } {
    if (estado.vidaAtual === undefined) {
      return estado;
    }
    const { estado: estadoAtual } = ficha.dados;
    const machucado = obterMotorDoRegistro(ficha).ficha.resolverMachucadoPelaVida({
      vidaAtual: estado.vidaAtual,
      vidaMaxima: estadoAtual.vidaMaxima,
      machucado: estadoAtual.machucado ?? false,
    });
    return { ...estado, machucado };
  }

  /**
   * Altera só a Vida corrente de uma **criatura** — o equivalente de `alterarVitalidade` para o
   * documento de criatura, cujo `vidaAtual` mora no topo (criatura não tem Energia). Existe para o
   * Encontro de Combate aplicar dano/cura **na ficha**, mantendo aqui — no módulo dono da regra —
   * a permissão de edição (§14) e a emissão de `ficha:alterada`.
   */
  async alterarVitalidadeCriatura(
    dto: FichaCriaturaVitalidadeInternoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaAlteradaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.CRIATURA);
    if (!Number.isInteger(dto.vidaAtual)) {
      throw new BusinessException('Vida atual deve ser um número inteiro');
    }

    const fichaAlterada = await this.fichaRepositorio.alterarVitalidadeCriatura(dto);
    this.campanhaGateway.emitirFichaAlterada(fichaAlterada);
    this.emitirRecortesAlterados(fichaEncontrada, fichaAlterada, TipoFichaEnum.CRIATURA);
    return fichaAlterada;
  }

  /** Troca o avatar da ficha sem alterar os demais campos. */
  async alterarImagem(
    dto: FichaImagemAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaImagemAlteradaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }
    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);

    if (dto.arquivo.tamanho === 0) {
      throw new BusinessException('Envie um arquivo de imagem');
    }
    const extensao = IMAGEM_EXTENSAO_POR_MIME[dto.arquivo.mimetype];
    if (!extensao) {
      throw new BusinessException('Formato de imagem inválido: use JPEG, PNG ou WEBP');
    }
    if (dto.arquivo.tamanho > TAMANHO_MAXIMO_IMAGEM_BYTES) {
      throw new BusinessException('Imagem maior que o limite permitido (2MB)');
    }

    const imagemSalva = await this.armazenamentoProvedor.salvarImagem({
      pasta: ArmazenamentoPastaEnum.AGENTES,
      conteudo: dto.arquivo.conteudo,
      mimetype: dto.arquivo.mimetype,
      extensao,
    });

    if (fichaEncontrada.imagemUrl) {
      await this.armazenamentoProvedor.excluirImagem({ caminho: fichaEncontrada.imagemUrl });
    }

    const imagemAlterada = await this.fichaRepositorio.alterarImagem({
      id: dto.id,
      imagemUrl: imagemSalva.caminho,
    });
    this.campanhaGateway.emitirFichaAlterada({ ...fichaEncontrada, imagemUrl: imagemAlterada.imagemUrl });
    this.emitirRecortesAlterados(fichaEncontrada, {
      ...fichaEncontrada,
      imagemUrl: imagemAlterada.imagemUrl,
    });
    return imagemAlterada;
  }

  /**
   * Remove o avatar da ficha (m3-62): exclui o arquivo do armazenamento e limpa `imagemUrl`, exigindo
   * permissão de **edição** (§14). No-op no armazenamento se a ficha já não tinha avatar.
   * `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException` se o autor
   * não puder editá-la. Emite `ficha:alterada` após persistir, mesmo racional de `alterarImagem`.
   */
  async excluirImagem(
    dto: FichaImagemExcluirDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaImagemAlteradaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }
    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);

    if (fichaEncontrada.imagemUrl) {
      await this.armazenamentoProvedor.excluirImagem({ caminho: fichaEncontrada.imagemUrl });
    }

    const imagemAlterada = await this.fichaRepositorio.alterarImagem({ id: dto.id, imagemUrl: null });
    this.campanhaGateway.emitirFichaAlterada({ ...fichaEncontrada, imagemUrl: null });
    this.emitirRecortesAlterados(fichaEncontrada, { ...fichaEncontrada, imagemUrl: null });
    return imagemAlterada;
  }

  /**
   * Exclui uma ficha (soft delete), exigindo permissão de **edição** (§14): só o dono ou o mestre
   * da campanha. `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException`
   * se o autor não puder editá-la.
   */
  async excluirFicha(dto: FichaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);
    await this.fichaRepositorio.excluirFicha(dto);
    await this.campanhaGateway.invalidarRolagemRecortesDaFicha({
      fichaId: fichaEncontrada.id,
      campanhaIds: fichaEncontrada.campanhaId === null ? [] : [fichaEncontrada.campanhaId],
    });
  }

  /**
   * ── Ficha de criatura (M4, `m4-03`) ──────────────────────────────────────────────────────
   * Ferramenta do mestre para ameaças (`docs/core/guia_de_mestre-v4.2.0.md` — "Guia de Criação
   * de Ameaças"). Só o **mestre** cria (§14 — "criar criatura/NPC": mestre irrestrito, demais
   * nunca; sem delegação de dono, diferente de jogador); dono é sempre o próprio mestre — dentro
   * de uma campanha (mestre daquela campanha) ou solto no acervo (m4-11: mestre de **alguma**
   * campanha, já que VD/NA continuam calibrados a um grupo que só existe dentro de uma campanha).
   *
   * **Contratos de operação próprios** (`FichaCriatura*Dto`, decisão de abertura da task — ver
   * `shared/src/dtos/ficha/ficha-criatura-operacao.dtos.ts`), não uma união em cima dos contratos
   * de jogador. O `FichaRepository` continua único e sem duplicação (`criarFicha`/
   * `recuperarPorId`/`alterarFicha` já são SQL agnóstico da forma do JSONB — só `colunasResumo()`,
   * não usada aqui, é jogador-específica): a ponte entre os dois contratos de tipo acontece só
   * aqui, num cast documentado — o `dados` armazenado sempre foi JSONB, o tipo do repositório
   * sempre foi uma promessa de forma no lado do TypeScript, nunca uma garantia de runtime (mesmo
   * para jogador).
   *
   * **Sem regra de negócio duplicada** (§16 proibição — "nenhuma regra de criação duplicada fora
   * do motor"): a única validação de domínio é `validarFichaCriatura`
   * (`m4-02`) — mesmo padrão de `validarDadosContraRegras`, mas sem as camadas extras que só
   * fazem sentido para o formato de jogador (Maestria, Identidade, Contrato, munição).
   *
   * **Visibilidade oculta por padrão, sem mudança de mecanismo** (§14 — "Regras fundamentais":
   * "invisíveis aos jogadores por padrão; reveláveis via `usuario_ficha_acesso`. Sem caso
   * especial."): dono = mestre e nenhum jogador ganha acesso automático — o mesmo
   * `validarPermissaoVisualizacao`/`validarPermissaoEdicao` já usados por `recuperarFicha`/
   * `alterarFicha` (só olham `usuarioId`/`campanhaId`, nunca a forma de `dados`) bastam, reusados
   * tal como estão. Exclusão (`excluirFicha`) e acesso (`concederAcesso`/`revogarAcesso`/
   * `listarAcessos`) já são 100% agnósticos de tipo — reusa as mesmas rotas, sem DTO próprio.
   *
   * **Tempo real — `ficha:criada` não é emitido na criação.** `CampanhaGateway.emitirFichaCriada`
   * monta o resumo direto de `ficha.dados.classe`/`.estado.vidaAtual` (forma de jogador) e
   * transmite pra sala `campanha:<id>` **inteira** — qualquer membro, sem checar permissão
   * (§14: a visualização do documento é mais restrita que a sala). Chamá-lo aqui vazaria
   * nome/vida da criatura recém-criada a todo jogador da campanha antes de qualquer revelação
   * deliberada, contradizendo a regra de "invisível por padrão" acima — por isso a criação de
   * criatura **não** transmite `ficha:criada` (mesma lógica do `if (campanhaId === null) return`
   * já existente ali, aplicada por tipo em vez de por ausência de campanha). `emitirFichaAlterada`
   * já é seguro de reusar sem essa ressalva: ele só atinge a sala `ficha:<id>`, cuja entrada
   * (`CampanhaGateway.entrarSalaFicha`) já exige a mesma permissão de visualização via
   * `recuperarFicha` — quem está na sala já podia ver a ficha.
   */
  async criarFichaCriatura(
    dto: FichaCriaturaCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaCriaturaCriadaDto> {
    let membroAtivo: CampanhaMembroInternoRecuperadoDto | null = null;
    if (dto.campanhaId !== null) {
      membroAtivo = await this.campanhaRepositorio.recuperarMembro({
        campanhaId: dto.campanhaId,
        usuarioId: usuarioAtivo.sub,
      });
      if (!membroAtivo || membroAtivo.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
        throw new UnauthorizedAccessException();
      }
    } else {
      // Criatura solta (m4-11): sem campanha para checar papel, a trava vira "mestre de alguma
      // campanha" (reusa `CampanhaRepository.contarCampanhasComoMestre`, já usado por
      // `UsuarioService` — proibição #28, nenhuma consulta nova).
      const totalComoMestre = await this.campanhaRepositorio.contarCampanhasComoMestre({
        id: usuarioAtivo.sub,
      });
      if (totalComoMestre === 0) {
        throw new UnauthorizedAccessException();
      }
    }

    const motor = obterMotorParaCriarFicha();
    if (membroAtivo) {
      validarMotorDaCampanha(membroAtivo, { motor: motor.codigo });
    }
    this.validarDadosCriaturaContraRegras(dto.dados, motor.ficha);
    const violacoesDistribuicao = motor.ficha.validarRealocacaoAtributos({
        vd: dto.dados.vd, atributosFinal: dto.dados.atributos,
    });
    if (violacoesDistribuicao.length > 0) {
        throw new BusinessException(
            `Ficha de criatura inválida: ${violacoesDistribuicao.join('; ')}`,
        );
    }
    this.validarCor(dto.cor);

    const fichaCriada = await this.fichaRepositorio.criarFicha({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
      tipo: TipoFichaEnum.CRIATURA,
      motor: motor.codigo,
      nome: dto.nome,
      cor: dto.cor ?? null,
      dados: dto.dados as unknown as FichaJogadorDadosDto,
    });

    return this.paraCriaturaCriada(fichaCriada);
  }

  /** Recupera uma ficha de criatura pelo `id` — mesma permissão de visualização de `recuperarFicha` (§14). */
  async recuperarFichaCriatura(
    dto: FichaCriaturaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaCriaturaRecuperadaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId(dto);
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    const ehSoVisualizador = await this.validarPermissaoVisualizacao(fichaEncontrada, usuarioAtivo);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.CRIATURA);
    const dados = ehSoVisualizador
      ? omitirCamposPrivados(fichaEncontrada.dados)
      : fichaEncontrada.dados;
    return this.paraCriaturaRecuperada({ ...fichaEncontrada, dados });
  }

  /**
   * Altera `nome` e o documento de jogo de uma ficha de criatura — mesma permissão de edição de
   * `alterarFicha` (§14: só o dono, que é sempre o mestre). O `id` vem no DTO (montado pela
   * controller com o `@Param`).
   */
  async alterarFichaCriatura(
    dto: FichaCriaturaInternoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaCriaturaAlteradaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);
    this.validarTipoFicha(fichaEncontrada, TipoFichaEnum.CRIATURA);
    this.validarDadosCriaturaContraRegras(dto.dados, obterMotorDoRegistro(fichaEncontrada).ficha);
    this.validarCor(dto.cor);
    this.validarImagemFoco(dto.imagemFoco);

    const fichaAlterada = await this.fichaRepositorio.alterarFicha({
      id: dto.id,
      nome: dto.nome,
      cor: dto.cor,
      imagemFoco: dto.imagemFoco,
      oculta: dto.oculta,
      dados: preservarCamposPrivados(
        fichaEncontrada.dados,
        dto.dados as unknown as FichaJogadorDadosDto,
      ),
    });

    // `FichaRecuperadaDto` (retorno de `alterarFicha`) e `FichaAlteradaDto` têm forma idêntica —
    // sem cast necessário (a fronteira de tipos entre os dois contratos só existe para `dados`,
    // já resolvida acima).
    this.campanhaGateway.emitirFichaAlterada(fichaAlterada);
    this.emitirRecortesAlterados(fichaEncontrada, fichaAlterada, TipoFichaEnum.CRIATURA);
    if (fichaEncontrada.oculta !== fichaAlterada.oculta) {
      this.campanhaGateway.emitirFichaVisibilidadeAlterada({
        // Criatura sempre pertence a uma campanha (sem "avulsa" — entregável 2); `campanhaId`
        // chega `number | null` no tipo do repositório (agnóstico de tipo de ficha), mas nunca
        // é `null` em runtime aqui.
        campanhaId: fichaAlterada.campanhaId!,
      });
    }

    return this.paraCriaturaAlterada(fichaAlterada);
  }

    /** Cria NPC para o mestre da campanha ou, solto, para mestre de alguma campanha. */
    async criarFichaNpc(
        dto: FichaNpcCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcCriadaDto> {
        let mestre: CampanhaMembroInternoRecuperadoDto | null = null;
        if (dto.campanhaId !== null) {
            mestre = await this.validarMestreAlvo({
                campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub,
            });
        } else if (await this.campanhaRepositorio.contarCampanhasComoMestre({
            id: usuarioAtivo.sub,
        }) === 0) {
            throw new UnauthorizedAccessException();
        }
        const motor = obterMotorParaCriarFicha();
        if (mestre) validarMotorDaCampanha(mestre, { motor: motor.codigo });
        validarDadosNpc(dto.dados, true, motor.ficha);
        this.validarCor(dto.cor);
        const dados = this.resolverCondicoesNpc(dto.dados, motor.ficha);
        // Mesma fronteira JSONB da criatura (m4-03); o contrato público permanece próprio.
        const ficha = await this.fichaRepositorio.criarFicha({
            campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub, tipo: TipoFichaEnum.NPC,
            motor: motor.codigo, nome: dto.nome, cor: dto.cor ?? null,
            dados: dados as unknown as FichaJogadorDadosDto,
        });
        this.emitirFichaEntrouNaCampanha(ficha, { tipo: TipoFichaEnum.NPC, oculta: false });
        return {
            ...ficha, tipo: TipoFichaEnum.NPC, dados: ficha.dados as unknown as FichaNpcDadosDto,
        };
    }

    /** Recupera NPC usando a mesma autorização de leitura e privacidade das demais fichas. */
    async recuperarFichaNpc(
        dto: FichaNpcRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcRecuperadaDto> {
        const ficha = await this.recuperarFicha(dto, usuarioAtivo);
        this.validarTipoFicha(ficha, TipoFichaEnum.NPC);
        return {
            ...ficha, tipo: TipoFichaEnum.NPC, dados: ficha.dados as unknown as FichaNpcDadosDto,
        };
    }

    /** Altera o documento de NPC sem recalcular máximos; leitor nunca ganha edição. */
    async alterarFichaNpc(
        dto: FichaNpcInternoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcAlteradaDto> {
        const ficha = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
        if (!ficha) throw new ResourceNotFoundException("Ficha");
        await this.validarPermissaoEdicao(ficha, usuarioAtivo);
        validarMotorDaFicha(ficha);
        this.validarTipoFicha(ficha, TipoFichaEnum.NPC);
        const anteriores = ficha.dados as unknown as FichaNpcDadosDto;
        const motor = obterMotorDoRegistro(ficha).ficha;
        validarDadosNpc(dto.dados, anteriores.competencias !== undefined, motor);
        this.validarCor(dto.cor);
        this.validarImagemFoco(dto.imagemFoco);
        const dados = this.resolverCondicoesNpc(
            preservarCamposPrivados(anteriores, dto.dados), motor, anteriores,
        );
        const alterada = await this.fichaRepositorio.alterarFicha({
            id: dto.id, nome: dto.nome,
            cor: dto.cor === undefined ? ficha.cor : dto.cor,
            imagemFoco: dto.imagemFoco === undefined ? ficha.imagemFoco : dto.imagemFoco,
            oculta: dto.oculta ?? ficha.oculta, dados: dados as unknown as FichaJogadorDadosDto,
        });
        this.campanhaGateway.emitirFichaAlterada(alterada);
        this.emitirRecortesAlterados(ficha, alterada, TipoFichaEnum.NPC);
        if (alterada.campanhaId !== null && ficha.oculta !== alterada.oculta) {
            this.campanhaGateway.emitirFichaVisibilidadeAlterada({
                campanhaId: alterada.campanhaId,
            });
        }
        return {
            ...alterada, tipo: TipoFichaEnum.NPC,
            dados: alterada.dados as unknown as FichaNpcDadosDto,
        };
    }

    /** Ajusta Vida/Energia na fonte da ficha; máximos, recarga e demais campos ficam intactos. */
    async alterarVitalidadeNpc(
        dto: FichaNpcVitalidadeInternoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcAlteradaDto> {
        const ficha = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
        if (!ficha) throw new ResourceNotFoundException("Ficha");
        await this.validarPermissaoEdicao(ficha, usuarioAtivo);
        validarMotorDaFicha(ficha);
        this.validarTipoFicha(ficha, TipoFichaEnum.NPC);
        if ((dto.vidaAtual === undefined && dto.energiaAtual === undefined
            && dto.morrendo === undefined)
            || (dto.vidaAtual !== undefined && !Number.isInteger(dto.vidaAtual))
            || (dto.energiaAtual !== undefined && !Number.isInteger(dto.energiaAtual))
            || (dto.morrendo !== undefined && typeof dto.morrendo !== "boolean")) {
            throw new BusinessException("Vitalidade do NPC inválida");
        }
        const dados = ficha.dados as unknown as FichaNpcDadosDto;
        const morrendo = obterMotorDoRegistro(ficha).ficha.resolverMorrendo({
            vidaAtual: dto.vidaAtual ?? dados.vidaAtual,
            morrendo: dto.morrendo ?? dados.condicoes?.morrendo ?? false,
        });
        const alterada = await this.fichaRepositorio.alterarVitalidadeNpc({
            id: dto.id, vidaAtual: dto.vidaAtual, energiaAtual: dto.energiaAtual, morrendo,
        });
        this.campanhaGateway.emitirFichaAlterada(alterada);
        this.emitirRecortesAlterados(ficha, alterada, TipoFichaEnum.NPC);
        return {
            ...alterada, tipo: TipoFichaEnum.NPC,
            dados: alterada.dados as unknown as FichaNpcDadosDto,
        };
    }

    private resolverCondicoesNpc(
        dados: FichaNpcDadosDto,
        motor: MotorFicha,
        anteriores?: FichaNpcDadosDto,
    ): FichaNpcDadosDto {
        return {
            ...dados,
            condicoes: { morrendo: motor.resolverMorrendo({
                vidaAtual: dados.vidaAtual,
                morrendo: dados.condicoes?.morrendo ?? anteriores?.condicoes?.morrendo ?? false,
            }) },
        };
    }

    private validarTipoFicha(ficha: FichaRecuperadaDto, tipo: TipoFichaEnum): void {
        // SQL resolve sempre tipo; o contrato legado ainda o declara opcional (m4-03).
        if (ficha.tipo !== undefined && ficha.tipo !== tipo) {
            throw new BusinessException("Tipo de ficha incompatível com esta operação");
        }
    }

  /**
   * Avisa a sala ampla `campanha:<id>` que uma ficha passou a pertencer à campanha (criação ou
   * atribuição). A decisão de **o que** trafega é daqui, não do gateway
   * (fix-ficha-oculta-eventos-campanha): só uma ficha de JOGADOR **não oculta** — a que todo membro
   * já vê no Esquadrão — vai como resumo em `ficha:criada`. Ficha oculta e criatura/NPC (invisível
   * por padrão, §14) viram só o invalidador sem identidade `ficha:recortes-alterados`: mestre e
   * dono refazem o GET e a encontram no próprio recorte, e o terceiro refaz e não acha nada. Resta
   * a inferência de que "alguma ficha mudou" — mesma já aceita para as flags desse evento.
   */
  private emitirFichaEntrouNaCampanha(
    ficha: FichaCriadaDto,
    visibilidade: { readonly tipo: TipoFichaEnum; readonly oculta: boolean },
  ): void {
    if (ficha.campanhaId === null) {
      return;
    }
    const ehJogador = visibilidade.tipo === TipoFichaEnum.JOGADOR;
    if (ehJogador && !visibilidade.oculta) {
      this.campanhaGateway.emitirFichaCriada(ficha);
      return;
    }
    this.campanhaGateway.emitirFichaRecortesAlterados({
      campanhaId: ficha.campanhaId,
      fichas: true,
      membros: ehJogador,
    });
  }

  /**
   * Compara somente os campos materializados nas duas projeções de campanha. Assim dinheiro,
   * anotações e demais conteúdo do documento continuam em `ficha:alterada`, mas não provocam GET
   * de listas. Ausência e `false` das condições são normalizados para o mesmo valor.
   * A ficha 5.0.0 grava na `FichaAgenteService`, que chama este aviso depois de confirmar (m15-01).
   */
  emitirRecortesAlterados(
    anterior: FichaRecuperadaDto,
    posterior: FichaRecuperadaDto,
    tipoForcado?: TipoFichaEnum,
  ): void {
    if (posterior.campanhaId === null) {
      return;
    }

    const tipo = tipoForcado ?? anterior.tipo ?? TipoFichaEnum.JOGADOR;
    const fichas =
      JSON.stringify(this.recorteListaFichas(anterior, tipo)) !==
      JSON.stringify(this.recorteListaFichas(posterior, tipo));
    const membros =
      tipo === TipoFichaEnum.JOGADOR &&
      JSON.stringify(this.recorteListaMembros(anterior)) !==
        JSON.stringify(this.recorteListaMembros(posterior));

    if (fichas || membros) {
      this.campanhaGateway.emitirFichaRecortesAlterados({
        campanhaId: posterior.campanhaId,
        fichas,
        membros,
      });
    }
  }

  /** Um agente 5.0.0 mudou: o combate aberto que o tem mostra os números novos (m15-05). */
  sincronizarCombate(dto: { readonly id: number; readonly campanhaId: number }): void {
    this.campanhaGateway.sincronizarEncontroDaFicha(dto);
  }

  private recorteListaMembros(ficha: FichaRecuperadaDto): unknown {
    const agente = obterMotorDoRegistro(ficha).resumirAgenteEmJogo?.(ficha.dados);
    if (agente) {
      const { classe, arquetipo, morrendo, machucado, inconsciente } = agente;
      return {
        nome: ficha.nome, oculta: ficha.oculta, cor: ficha.cor, imagemUrl: ficha.imagemUrl,
        classe, arquetipo, morrendo, machucado, inconsciente,
      };
    }
    const estado = ficha.dados.estado;
    return {
      nome: ficha.nome,
      oculta: ficha.oculta,
      cor: ficha.cor,
      imagemUrl: ficha.imagemUrl,
      classe: ficha.dados.classe,
      arquetipo: ficha.dados.arquetipo,
      morrendo: estado?.morrendo ?? false,
      machucado: estado?.machucado ?? false,
      inconsciente: estado?.inconsciente ?? false,
    };
  }

  private recorteListaFichas(ficha: FichaRecuperadaDto, tipo: TipoFichaEnum): unknown {
    const { ficha: motor, resumirAgenteEmJogo } = obterMotorDoRegistro(ficha);
    if (resumirAgenteEmJogo) {
      return {
        nome: ficha.nome, cor: ficha.cor, imagemUrl: ficha.imagemUrl,
        agente: tipo === TipoFichaEnum.JOGADOR ? resumirAgenteEmJogo(ficha.dados) : null,
      };
    }
    if (tipo === TipoFichaEnum.NPC) {
      const dados = ficha.dados as unknown as FichaNpcDadosDto;
      const defesas = motor.calcularDefesasNpc(dados);
      return {
        nome: ficha.nome, cor: ficha.cor, imagemUrl: ficha.imagemUrl,
        nivel: dados.nivel, categoria: dados.categoria, cooperacao: dados.cooperacao,
        vidaAtual: dados.vidaAtual, vidaMaxima: dados.vidaMaxima, energia: dados.energia,
        defesa: defesas.defesa, esquiva: defesas.esquiva, bloqueio: defesas.bloqueio,
        morrendo: dados.condicoes?.morrendo ?? false,
      };
    }
    if (tipo === TipoFichaEnum.CRIATURA) {
      const dados = ficha.dados as unknown as FichaCriaturaDadosDto;
      return {
        nome: ficha.nome,
        cor: ficha.cor,
        imagemUrl: ficha.imagemUrl,
        na: dados.na,
        vd: dados.vd,
        registro: dados.registro ?? null,
        porte: dados.porte,
        comportamento: dados.identidade.comportamento,
        vidaAtual: dados.vidaAtual,
        vidaMaxima: dados.vidaMaxima,
      };
    }

    const dados = ficha.dados;
    const statsEfetivos = dados.atributos && dados.habilidades && dados.inventario
      ? motor.calcularStatsEfetivos({
          classe: dados.classe,
          nivel: dados.nivel,
          atributos: dados.atributos,
          habilidades: dados.habilidades,
          derivados: dados.derivados ?? {},
          estado: {
            vidaMaxima: dados.estado?.vidaMaxima,
            energiaMaxima: dados.estado?.energiaMaxima,
          },
          itens: dados.inventario.itens,
          amplificadores: dados.inventario.amplificadores,
        })
      : null;
    return {
      nome: ficha.nome,
      cor: ficha.cor,
      imagemUrl: ficha.imagemUrl,
      classe: dados.classe,
      arquetipo: dados.arquetipo,
      nivel: dados.nivel,
      prestigio: dados.prestigio,
      estado: {
        vidaAtual: dados.estado?.vidaAtual,
        vidaMaxima: statsEfetivos?.vidaMaxima ?? dados.estado?.vidaMaxima,
        energiaAtual: dados.estado?.energiaAtual,
        energiaMaxima: statsEfetivos?.energiaMaxima ?? dados.estado?.energiaMaxima,
        morrendo: dados.estado?.morrendo ?? false,
        machucado: dados.estado?.machucado ?? false,
        inconsciente: dados.estado?.inconsciente ?? false,
      },
      defesa: statsEfetivos?.defesa ?? dados.derivados?.defesa,
      esquiva: statsEfetivos?.esquiva ?? dados.derivados?.esquiva,
      bloqueio: statsEfetivos?.bloqueio ?? dados.derivados?.bloqueio,
      contraAtaque: statsEfetivos?.contraAtaque ?? dados.derivados?.contraAtaque,
      personalidade: dados.identidade?.personalidade ?? null,
      origemNome: dados.identidade?.origem?.nome ?? null,
      sobrecarregado: this.calcularSobrecarregadoDados(dados, motor),
    };
  }

  private calcularSobrecarregadoDados(
    dados: FichaJogadorDadosDto,
    motor: MotorFicha,
  ): boolean | undefined {
    const inventarioMaximo = dados.derivados?.inventarioMaximo;
    if (inventarioMaximo === undefined || !dados.inventario || !dados.atributos) {
      return undefined;
    }
    const inventarioEfetivo =
      inventarioMaximo + motor.ajusteInventarioAmplificadores(dados.inventario.amplificadores);
    const resumo = motor.calcularResumoCompras({
      itens: dados.inventario.itens,
      amplificadores: dados.inventario.amplificadores,
      dinheiro: dados.dinheiro ?? 0,
      prestigio: dados.prestigio ?? 0,
      inventario: inventarioEfetivo,
      vontade: dados.atributos.vontade,
    });
    return resumo.pesoUsado > resumo.inventarioEfetivo;
  }

  /**
   * Importação administrativa de ficha (`ficha-json-exportar-importar-admin`): recebe o arquivo
   * exportado pelo acervo e cria a ficha **solta** no acervo do administrador. Valida como a edição
   * de cada tipo (`alterarFichaCriatura`/`alterarFichaNpc`), não como a criação: as regras do jogo
   * valem, mas a distribuição de atributos da criação de criatura não — uma criatura ajustada depois
   * de criada precisa voltar igual. Sem campanha, nenhum evento de sala é emitido.
   */
  async importarFicha(dto: FichaImportarDto, usuarioAtivo: JwtPayload): Promise<FichaImportadaDto> {
    if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) {
      throw new UnauthorizedAccessException();
    }
    const ficha = dto?.ficha;
    if (!ficha || ficha.formato !== 'contratados-rpg.ficha' || ficha.versao !== 1) {
      throw new BusinessException('Arquivo de ficha inválido ou de versão não suportada');
    }
    if (typeof ficha.nome !== 'string' || !ficha.nome.trim()) {
      throw new BusinessException('A ficha importada não tem nome');
    }
    // O site da 4.1.4 exporta sem a marca (m12-06).
    const motorDoArquivo = ficha.motor ?? TipoMotorEnum.V4;
    if (!Object.values(TipoMotorEnum).includes(motorDoArquivo)) {
      throw new BusinessException('Arquivo de ficha inválido ou de versão não suportada');
    }
    if (motorDoArquivo !== recuperarMotorDaRequisicao()) {
      const { versaoRegras } = obterMotorDoRegistro({ motor: motorDoArquivo });
      throw new BusinessException(
        `Este arquivo é de uma ficha das regras ${versaoRegras}. Abra o site dessa versão para importá-lo.`,
      );
    }
    const motor = obterMotorParaCriarFicha();
    this.validarCor(ficha.cor);

    let dados: FichaJogadorDadosDto;
    if (ficha.tipo === TipoFichaEnum.CRIATURA) {
      this.validarDadosCriaturaContraRegras(ficha.dados, motor.ficha);
      dados = ficha.dados as unknown as FichaJogadorDadosDto;
    } else if (ficha.tipo === TipoFichaEnum.NPC) {
      // Mesmo critério de `alterarFichaNpc`: competências só são exigidas de NPC que já as tem.
      validarDadosNpc(ficha.dados, ficha.dados?.competencias !== undefined, motor.ficha);
      dados = this.resolverCondicoesNpc(ficha.dados, motor.ficha) as unknown as FichaJogadorDadosDto;
    } else {
      throw new BusinessException('Só é possível importar ficha de Criatura ou de NPC');
    }

    const criada = await this.fichaRepositorio.criarFicha({
      campanhaId: null,
      usuarioId: usuarioAtivo.sub,
      tipo: ficha.tipo,
      motor: motor.codigo,
      nome: ficha.nome.trim(),
      cor: ficha.cor ?? null,
      dados,
    });
    return { id: criada.id, tipo: ficha.tipo };
  }

  /** Valida o documento de criatura contra o motor da ficha (`m4-02`), o único árbitro. */
  private validarDadosCriaturaContraRegras(
    dados: FichaCriaturaDadosDto,
    motor: MotorFicha,
  ): void {
    const { violacoes } = motor.validarFichaCriatura(dados);
    if (violacoes.length > 0) {
      throw new BusinessException(`Ficha de criatura inválida: ${violacoes.join('; ')}`);
    }
  }

  /**
   * Estreita o retorno agnóstico de `FichaRepository` (contrato interno, forma de jogador) para o
   * contrato público de criatura — ver nota de "Contratos de operação próprios" acima.
   */
  private paraCriaturaCriada(fichaCriada: FichaCriadaDto): FichaCriaturaCriadaDto {
    return fichaCriada as unknown as FichaCriaturaCriadaDto;
  }

  private paraCriaturaRecuperada(fichaRecuperada: FichaRecuperadaDto): FichaCriaturaRecuperadaDto {
    return fichaRecuperada as unknown as FichaCriaturaRecuperadaDto;
  }

  private paraCriaturaAlterada(fichaAlterada: FichaAlteradaDto): FichaCriaturaAlteradaDto {
    return fichaAlterada as unknown as FichaCriaturaAlteradaDto;
  }

  /**
   * Duplica uma ficha (m3-52, item 26): clona o documento de jogo (`dados`) e cria uma ficha nova
   * com nome `"<nome> (cópia)"`, dono = quem duplicou (nunca o dono original) e sem herdar acessos
   * de visualização (`usuario_ficha_acesso`) — o clone nasce sem nenhuma concessão, já que
   * `criarFicha` nunca as toca. Exige permissão de **edição** da ficha original (§14: só dono ou
   * mestre). Reusa `criarFicha` por inteiro (mesmo snapshot de máximas/preset de Iniciativa/
   * validação contra o motor da ficha), então o retorno é o próprio `FichaCriadaDto` — a duplicação
   * **é** uma criação, sem DTO de saída dedicado. `ResourceNotFoundException` se a ficha original
   * não existir; `UnauthorizedAccessException` se o autor não puder editá-la.
   *
   * **Adaptação de escopo (m3-52, a pedido do autor).** A spec original previa o clone nascendo
   * **solto** (sem campanha) — hoje possível (`campanha_id` nullable, m3-28), mas a superfície de
   * duplicar segue restrita ao **painel da campanha** (`CampanhaDetalhe`), como decidido em m3-52:
   * duplicar uma ficha **em campanha** clona **na mesma campanha** (`campanhaId` repassado
   * intacto); duplicar uma ficha **solta** (hipotético — sem affordance no acervo ainda) clonaria
   * solta também, pela mesma passagem direta. Trazer "duplicar" para o acervo é um passo futuro,
   * não coberto por esta task.
   */
  async duplicarFicha(dto: FichaDuplicarDto, usuarioAtivo: JwtPayload): Promise<FichaCriadaDto> {
    const fichaOriginal = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaOriginal) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaOriginal, usuarioAtivo);
    validarMotorDaFicha(fichaOriginal);
    const motor = obterMotorParaCriarFicha();

    // O clone herda o `tipo` da original (m4-11) — `criarFicha` (abaixo) sempre fixa JOGADOR, o
    // que tipava uma criatura duplicada como agente com `dados` de criatura (defeito já vivo,
    // alcançável pelo menu do acervo desde que criaturas passaram a listar lá). CRIATURA/NPC vão
    // direto ao repositório (mesma ponte de tipos documentada em `criarFichaCriatura` — sem a
    // validação/snapshot/preset de Iniciativa, que só fazem sentido pro formato de jogador).
    if (fichaOriginal.tipo !== undefined && fichaOriginal.tipo !== TipoFichaEnum.JOGADOR) {
      return this.fichaRepositorio.criarFicha({
        campanhaId: fichaOriginal.campanhaId,
        usuarioId: usuarioAtivo.sub,
        tipo: fichaOriginal.tipo,
        motor: motor.codigo,
        nome: `${fichaOriginal.nome} (cópia)`,
        cor: fichaOriginal.cor,
        dados: fichaOriginal.dados,
      });
    }

    return this.criarFicha(
      {
        campanhaId: fichaOriginal.campanhaId ?? undefined,
        nome: `${fichaOriginal.nome} (cópia)`,
        cor: fichaOriginal.cor,
        dados: fichaOriginal.dados,
      },
      usuarioAtivo,
    );
  }

  /**
   * Move a ficha entre o acervo solto e uma campanha (m3-28) — cardinalidade 1:N (no máximo uma
   * campanha por vez; reatribuir **move**). Só o **dono ou o mestre atual** da ficha atribuem/
   * desatribuem (`validarPermissaoEdicao`, mesma regra de edição — §14); atribuir a uma campanha
   * (`campanhaId !== null`) exige que o **dono da ficha** seja membro dela (`validarMembroAlvo`,
   * mesma checagem da concessão de acesso — m3-04); `campanhaId: null` desatribui sem checagem
   * extra. Ao entrar numa campanha nova, avisa a sala dela por `emitirFichaEntrouNaCampanha` — o
   * mesmo caminho de `criarFicha` (m3-05): resumo em `ficha:criada` só para JOGADOR visível,
   * invalidador sem identidade para oculta/criatura/NPC; ao sair de uma
   * campanha (desatribuir ou mover para outra), emite `ficha:removida-da-campanha` (só o
   * `campanhaId`, sem `fichaId`) na sala que ela deixou, para qualquer tipo de ficha — os membros
   * conectados refazem o recorte e a ficha some do Esquadrão sem recarregar. `ResourceNotFoundException` se a ficha não
   * existir; `UnauthorizedAccessException` se o autor não puder editá-la ou o dono não for membro
   * (JOGADOR) ou mestre (CRIATURA/NPC) da campanha-alvo.
   *
   * **CRIATURA/NPC — mestre, não só membro (m4-11).** Quem cria criatura/NPC é sempre mestre
   * (§14); atribuí-la exige a mesma trava, senão um jogador membro-comum bastaria para "adotar"
   * uma Ameaça alheia. **Sem emitir `ficha:criada`** para os dois tipos: o evento monta o resumo
   * na forma de jogador e transmite para a sala `campanha:<id>` inteira sem checar permissão — a
   * mesma razão já documentada em `criarFichaCriatura` (invisível por padrão, §14); vai só o
   * invalidador `ficha:recortes-alterados`.
   */
  async atribuirCampanha(
    dto: FichaCampanhaInternoAtribuirDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaCampanhaAtribuidaDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.id });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    validarMotorDaFicha(fichaEncontrada);
    const ehJogador = (fichaEncontrada.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR;

    if (dto.campanhaId !== null) {
      this.validarDonoAoEntrar(fichaEncontrada, usuarioAtivo);
      const alvo = { campanhaId: dto.campanhaId, usuarioId: fichaEncontrada.usuarioId };
      const membroAlvo = ehJogador
        ? await this.validarMembroAlvo(alvo)
        : await this.validarMestreAlvo(alvo);
      validarMotorDaCampanha(membroAlvo, fichaEncontrada);
    }

    const fichaAtribuida = await this.fichaRepositorio.atribuirCampanha(dto);
    if (ehJogador && dto.campanhaId !== fichaEncontrada.campanhaId) {
      await this.campanhaGateway.invalidarRolagemRecortesDaFicha({
        fichaId: fichaEncontrada.id,
        campanhaIds: [fichaEncontrada.campanhaId, dto.campanhaId].filter((campanhaId): campanhaId is number => campanhaId !== null),
      });
    }
    if (dto.campanhaId !== null && dto.campanhaId !== fichaEncontrada.campanhaId) {
      // Atribuir não muda tipo nem ocultação: a decisão usa o estado lido antes da mutação.
      this.emitirFichaEntrouNaCampanha(fichaAtribuida, {
        tipo: fichaEncontrada.tipo ?? TipoFichaEnum.JOGADOR,
        oculta: fichaEncontrada.oculta,
      });
    }
    if (fichaEncontrada.campanhaId !== null && dto.campanhaId !== fichaEncontrada.campanhaId) {
      this.campanhaGateway.emitirFichaRemovidaDaCampanha({
        campanhaId: fichaEncontrada.campanhaId,
      });
    }

    return { id: fichaAtribuida.id, campanhaId: fichaAtribuida.campanhaId };
  }

  /**
   * Na 5.0.0, só o dono põe a ficha numa campanha (m15-01). O Mestre da campanha da original edita a
   * cópia enquanto ela está solta, e essa permissão não chega a escolher onde o agente joga.
   */
  private validarDonoAoEntrar(ficha: FichaRecuperadaDto, usuarioAtivo: JwtPayload): void {
    if (ficha.motor === TipoMotorEnum.V5 && ficha.usuarioId !== usuarioAtivo.sub) {
      throw new UnauthorizedAccessException();
    }
  }

  /**
   * Concede acesso de **visualização** de uma ficha a outro membro da campanha
   * (`usuario_ficha_acesso`, §14) — m3-04. Só o **dono** ou o **mestre** concedem
   * (`validarPermissaoEdicao`, reusando a mesma regra de permissão — proibição #28); o alvo precisa
   * ser membro da campanha (`ResourceNotFoundException('Membro')` caso contrário). Idempotente: se já
   * houver concessão ativa, devolve a existente sem inserir de novo (a unicidade do par é garantida
   * pelo índice `uix_usuario_ficha_acesso_ficha_usuario_ativo`). `ResourceNotFoundException` se a
   * ficha não existir; `UnauthorizedAccessException` se o autor não puder conceder.
   */
  async concederAcesso(
    dto: FichaAcessoConcederDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaAcessoConcedidoDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    await this.validarMembroAlvo({
      campanhaId: fichaEncontrada.campanhaId,
      usuarioId: dto.usuarioId,
    });

    const acessoExistente = await this.fichaRepositorio.recuperarAcesso({
      fichaId: dto.fichaId,
      usuarioId: dto.usuarioId,
    });
    if (acessoExistente) {
      return { id: acessoExistente.id, fichaId: dto.fichaId, usuarioId: dto.usuarioId };
    }

    const acessoConcedido = await this.fichaRepositorio.concederAcesso(dto);
    if (fichaEncontrada.campanhaId !== null) {
      this.campanhaGateway.emitirFichaVisibilidadeAlterada({
        campanhaId: fichaEncontrada.campanhaId,
      });
    }
    return acessoConcedido;
  }

  /**
   * Revoga o acesso de visualização de uma ficha a um membro (soft delete de `usuario_ficha_acesso`,
   * §14) — m3-04. Só o **dono** ou o **mestre** revogam (`validarPermissaoEdicao` — proibição #28).
   * Idempotente: revogar uma concessão inexistente é um no-op. `ResourceNotFoundException` se a ficha
   * não existir; `UnauthorizedAccessException` se o autor não puder revogar.
   *
   * **Expulsão em tempo real (m3-51, item 27).** Após persistir, emite `ficha:acesso-revogado` na
   * sala `ficha:<id>` (`CampanhaGateway.emitirAcessoRevogado`) — se o alvo estiver com a ficha aberta,
   * o front o redireciona para fora da tela; o revogado nunca deveria continuar vendo um documento
   * que o REST já negaria num próximo `recuperarFicha`.
   */
  async revogarAcesso(
    dto: FichaAcessoRevogarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaAcessoRevogadoDto> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    await this.fichaRepositorio.revogarAcesso(dto);

    const acessoRevogado: FichaAcessoRevogadoDto = { fichaId: dto.fichaId, usuarioId: dto.usuarioId };
    this.campanhaGateway.emitirAcessoRevogado(acessoRevogado);
    if (fichaEncontrada.campanhaId !== null) {
      this.campanhaGateway.emitirFichaVisibilidadeAlterada({
        campanhaId: fichaEncontrada.campanhaId,
      });
    }
    await this.campanhaGateway.expulsarUsuarioDaFicha(acessoRevogado);
    return acessoRevogado;
  }

  /**
   * Lista as concessões de visualização ativas de uma ficha (§14) — m3-04. Só o **dono** ou o
   * **mestre** enxergam a lista de acessos (`validarPermissaoEdicao` — quem gere as concessões).
   * `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException` caso contrário.
   */
  async listarAcessos(
    dto: FichaAcessosListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaAcessoResumoDto[]> {
    const fichaEncontrada = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!fichaEncontrada) {
      throw new ResourceNotFoundException('Ficha');
    }

    await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
    return this.fichaRepositorio.listarAcessos(dto);
  }

  /**
   * Garante permissão de **visualização** da ficha (§14): dono (posse), mestre da campanha (papel)
   * ou membro com concessão ativa em `usuario_ficha_acesso` — suspensa enquanto a ficha de
   * `JOGADOR` da campanha estiver oculta (`concessaoSuspensaPorOcultacao`). Do contrário lança
   * `UnauthorizedAccessException`. Devolve `true` quando quem pediu é **só-visualizador**
   * (nem dono, nem mestre) — usado por `recuperarFicha` para decidir se omite
   * `CAMPOS_PRIVADOS_FICHA` (m3-50).
   *
   * **Ficha solta (m3-28).** Sem `campanhaId`, não há campanha nem mestre a consultar — o ramo
   * de mestre fica atrás de `ficha.campanhaId !== null` (nunca chama `recuperarMembro` com
   * `null`); a visualização vira dono-ou-concessão explícita.
   */
  private async validarPermissaoVisualizacao(
    ficha: FichaRecuperadaDto,
    usuarioAtivo: JwtPayload,
  ): Promise<boolean> {
    return this.avaliarVisibilidadePara(ficha, usuarioAtivo.sub);
  }

  /** A identidade pública só é reservada pela ocultação vigente de jogador em campanha. */
  async avaliarIdentidadeRolagem(dto: FichaRolagemIdentidadeAvaliarDto): Promise<boolean> {
    const ficha = await this.fichaRepositorio.recuperarPorId({ id: dto.fichaId });
    if (!ficha) return true;
    if (!this.concessaoSuspensaPorOcultacao(ficha)) return false;
    if (dto.usuarioId === null) return true;
    try {
      await this.avaliarVisibilidadePara(ficha, dto.usuarioId);
      return false;
    } catch (erro: unknown) {
      if (erro instanceof UnauthorizedAccessException) return true;
      throw erro;
    }
  }

  /**
   * Núcleo de `validarPermissaoVisualizacao` (§14), parametrizado por `usuarioId` em vez de
   * `JwtPayload` — permite avaliar a visibilidade de uma ficha para **outro** usuário que não o
   * requisitante (m8-04: `recuperarFichaParaAlvo` avalia para `usuarioAlvoId`, nunca para
   * `usuarioAtivo.sub`). A regra em si é a mesma, uma única vez (proibição #28); só quem chama
   * decide de qual identidade.
   */
  private async avaliarVisibilidadePara(
    ficha: FichaRecuperadaDto,
    usuarioId: number,
  ): Promise<boolean> {
    await this.validarAcessoMotor(ficha, usuarioId);
    if (ficha.campanhaId !== null) {
      const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
        campanhaId: ficha.campanhaId,
        usuarioId,
      });
      // m8-02: um espectador nunca vê ficha — nem a própria, se o mestre o rebaixou de JOGADOR
      // depois de ele já possuir uma (`CampanhaService.alterarPapelMembro`), nem por concessão
      // (decisão de produto #4: "uma concessão em usuario_ficha_acesso não amplia este papel").
      // Checado antes da posse para não deixar a ficha antiga do ex-jogador escapar pelo `return`
      // logo abaixo.
      if (membroEncontrado && this.campanhaService.ehEspectador(membroEncontrado.papel)) {
        throw new UnauthorizedAccessException();
      }
      if (ficha.usuarioId === usuarioId) {
        return false;
      }
      if (membroEncontrado?.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
        return false;
      }
      if (this.concessaoSuspensaPorOcultacao(ficha)) {
        throw new UnauthorizedAccessException();
      }
    } else if (ficha.usuarioId === usuarioId || await this.ehMestreDaOriginal(ficha, usuarioId)) {
      return false;
    }

    const acessoConcedido = await this.fichaRepositorio.recuperarAcesso({
      fichaId: ficha.id,
      usuarioId,
    });
    if (!acessoConcedido) {
      throw new UnauthorizedAccessException();
    }
    return true;
  }

  /**
   * Ficha de uma versão ainda em teste só abre para testers e admins (m13-03); nem o dono escapa. Vale
   * antes de qualquer outra permissão e lê o tipo do usuário no banco, a cada vez.
   */
  private async validarAcessoMotor(ficha: FichaRecuperadaDto, usuarioId: number): Promise<void> {
    if (!motorTemTrava(obterMotorDoRegistro(ficha).codigo)) return;
    const alcanca = await this.fichaRepositorio.avaliarAcessoMotor({ fichaId: ficha.id, usuarioId });
    if (!alcanca) throw new UnauthorizedAccessException();
  }

  /**
   * Precedência da ocultação sobre a concessão (§14, fix-ficha-oculta-concessao-e-leitura): uma
   * ficha de `JOGADOR` vinculada a campanha e marcada `oculta` não é lida por concessão — a linha
   * de `usuario_ficha_acesso` continua gravada, só fica **suspensa** até a ficha ser exibida de
   * novo. Dono e mestre são decididos antes deste teste. Criatura/NPC não entram: nelas a própria
   * concessão é a revelação. Ficha solta também não: sem campanha, não há esquadrão do qual ocultar.
   * Mesmo predicado das consultas `FichaRepository.listarVisiveisParaUsuario` e
   * `CampanhaRepository.listarPorUsuario` (SQL não chama a service).
   */
  private concessaoSuspensaPorOcultacao(ficha: FichaRecuperadaDto): boolean {
    return (
      ficha.campanhaId !== null &&
      ficha.oculta &&
      (ficha.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR
    );
  }

  /**
   * Ao ocultar, quem só lia pela concessão perde a leitura na hora: mesmo caminho de
   * `revogarAcesso` (`ficha:acesso-revogado` + saída da sala `ficha:<id>`), sem apagar a concessão.
   * Cada concessionário é reavaliado por `avaliarVisibilidadePara` sobre o estado já gravado — a
   * mesma decisão do REST, nunca uma lista paralela de quem perde. Roda **antes** de
   * `emitirFichaAlterada`, para o documento recém-ocultado não chegar a quem acabou de perdê-lo.
   */
  private async expulsarConcessionariosSuspensos(ficha: FichaRecuperadaDto): Promise<void> {
    if (!this.concessaoSuspensaPorOcultacao(ficha)) {
      return;
    }
    const acessos = await this.fichaRepositorio.listarAcessos({ fichaId: ficha.id });
    for (const acesso of acessos) {
      const mantemLeitura = await this.avaliarVisibilidadePara(ficha, acesso.usuarioId).then(
        () => true,
        (erro: unknown) => {
          if (erro instanceof UnauthorizedAccessException) return false;
          throw erro;
        },
      );
      if (mantemLeitura) continue;
      const acessoSuspenso: FichaAcessoRevogadoDto = { fichaId: ficha.id, usuarioId: acesso.usuarioId };
      this.campanhaGateway.emitirAcessoRevogado(acessoSuspenso);
      await this.campanhaGateway.expulsarUsuarioDaFicha(acessoSuspenso);
    }
  }

  /**
   * Garante permissão de **edição** da ficha (§14): só o dono (posse) ou o mestre da campanha
   * (papel). Um membro com concessão de visualização **nunca** edita. Do contrário lança
   * `UnauthorizedAccessException`.
   *
   * **Ficha solta (m3-28).** Sem `campanhaId`, não há mestre — vira dono-apenas (mesmo racional
   * de `validarPermissaoVisualizacao`, sem chamar `recuperarMembro` com `null`).
   */
  private async validarPermissaoEdicao(
    ficha: FichaRecuperadaDto,
    usuarioAtivo: JwtPayload,
  ): Promise<void> {
    await this.validarAcessoMotor(ficha, usuarioAtivo.sub);
    if (ficha.campanhaId !== null) {
      const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
        campanhaId: ficha.campanhaId,
        usuarioId: usuarioAtivo.sub,
      });
      // m8-02: mesmo racional de `validarPermissaoVisualizacao` — espectador nunca edita ficha,
      // nem a própria, checado antes da posse.
      if (membroEncontrado && this.campanhaService.ehEspectador(membroEncontrado.papel)) {
        throw new UnauthorizedAccessException();
      }
      if (ficha.usuarioId === usuarioAtivo.sub) {
        return;
      }
      if (membroEncontrado?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
        throw new UnauthorizedAccessException();
      }
      return;
    }

    if (
      ficha.usuarioId !== usuarioAtivo.sub
      && !await this.ehMestreDaOriginal(ficha, usuarioAtivo.sub)
    ) {
      throw new UnauthorizedAccessException();
    }
  }

  /**
   * A cópia 5.0.0 de uma ficha da 4.1.4 fica fora da campanha, mas o Mestre de onde a original está
   * agora a vê e edita como o dono (m14-02). Só a 5.0.0 tem cópia: nas outras, nada é consultado.
   */
  private async ehMestreDaOriginal(ficha: FichaRecuperadaDto, usuarioId: number): Promise<boolean> {
    if (ficha.campanhaId !== null || ficha.motor !== TipoMotorEnum.V5) return false;
    const origem = await this.fichaRepositorio.recuperarOrigem({ id: ficha.id });
    if (!origem || origem.campanhaId === null) return false;
    const membro = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: origem.campanhaId, usuarioId,
    });
    return membro?.papel === TipoCampanhaMembroPapelEnum.MESTRE;
  }

  /**
   * Garante que o **alvo** de uma concessão de acesso (ou de uma atribuição de ficha de jogador a
   * uma campanha) é membro `MESTRE`/`JOGADOR` da campanha (§14 — a concessão revela a ficha a
   * "outro membro da campanha"). Alvo não-membro, ou alvo `ESPECTADOR` (m8-02, decisão de produto
   * #4: "uma concessão em usuario_ficha_acesso não amplia este papel") →
   * `ResourceNotFoundException('Membro')` (mesmo tratamento da transferência de mestre em m2-10).
   */
  private async validarMembroAlvo(dto: {
    campanhaId: number | null;
    usuarioId: number;
  }): Promise<CampanhaMembroInternoRecuperadoDto> {
    // Ficha solta (m3-28): sem campanha não existe "membro" a validar — o alvo nunca qualifica.
    if (dto.campanhaId === null) {
      throw new ResourceNotFoundException('Membro');
    }

    const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioId,
    });
    if (!membroEncontrado || this.campanhaService.ehEspectador(membroEncontrado.papel)) {
      throw new ResourceNotFoundException('Membro');
    }
    return membroEncontrado;
  }

  /**
   * Garante que o **alvo** de uma atribuição de criatura/NPC é **mestre** da campanha-alvo, não
   * só membro (m4-11 — quem cria criatura/NPC é sempre mestre, §14; atribuir exige a mesma
   * trava). `UnauthorizedAccessException` para não-mestre (membro comum ou não-membro) — mesmo
   * tratamento de permissão negada que `criarFichaCriatura` já usa, diferente do
   * `ResourceNotFoundException('Membro')` de `validarMembroAlvo` (ali "não é membro" é o único
   * jeito de recusar; aqui "é membro mas não mestre" também recusa).
   */
  private async validarMestreAlvo(dto: {
    campanhaId: number;
    usuarioId: number;
  }): Promise<CampanhaMembroInternoRecuperadoDto> {
    const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioId,
    });
    if (membroEncontrado?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    return membroEncontrado;
  }

  /**
   * Valida o documento de jogo salvo contra o motor de regras dela (§11 camada 2) — o
   * documento vence (proibição #27).
   *
   * **Revisto em m3-10 — liberdade total de edição.** O backend **não trava mais faixas do estado
   * salvo**: caíram as coerções "Nível/atributo dentro do limite de classe" e "Vida/Energia atual ≤
   * máximo" (o mestre/jogador reflete eventos de campanha; a atual pode exceder a máxima, que é
   * stored/editável — §10.4/§11). A única regra de domínio que permanece na ficha é a **Maestria**:
   * `null` ou um atributo com `MAESTRIA_PONTOS_MINIMO`+ pontos (`maestriaValida`, única por
   * construção). Incoerência → `BusinessException`.
   */
  private validarDadosContraRegras(dados: FichaJogadorDadosDto, motor: MotorFicha): void {
    if (!motor.maestriaValida(dados.atributos, dados.maestria)) {
      throw new BusinessException(
        `Maestria inválida: o atributo "${dados.maestria}" precisa existir e ter ${motor.obterPontosMinimosMaestria()}+ pontos`,
      );
    }

    this.validarFormaIdentidade(dados.identidade, dados.classe, dados.habilidades, motor);
    this.validarContagensMunicao(dados);
  }

  /**
   * Valida a **forma** da cor de identidade visual da ficha (m3-61, §11 camada 1): ausente/`null`
   * é sempre válido (sem cor definida); presente, precisa ser hex de 6 dígitos (`#rrggbb`) — o
   * mesmo formato que `<input type="color">` sempre produz no frontend. Sem trava de contraste
   * (ao contrário do accent de tema, M1) — decisão explícita da spec, o picker é livre.
   */
  private validarCor(cor: string | null | undefined): void {
    if (cor == null) {
      return;
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(cor)) {
      throw new BusinessException('Cor inválida: use o formato hexadecimal #RRGGBB');
    }
  }

  /** Enquadramento do avatar (ajuste pós-mockup) — `x`/`y` percentuais, `escala` o zoom. */
  private validarImagemFoco(foco: FichaImagemFocoDto | null | undefined): void {
    if (foco == null) {
      return;
    }
    if (foco.x < 0 || foco.x > 100 || foco.y < 0 || foco.y > 100) {
      throw new BusinessException('Enquadramento inválido: x/y devem estar entre 0 e 100');
    }
    if (foco.escala < 1 || foco.escala > 3) {
      throw new BusinessException('Enquadramento inválido: escala deve estar entre 1 e 3');
    }
  }

  private extrairVitalidade(vitalidade: FichaVitalidadeAlterarDto | null | undefined): FichaVitalidadeAlterarDto {
    return {
      ...(vitalidade?.vidaAtual !== undefined ? { vidaAtual: vitalidade.vidaAtual } : {}),
      ...(vitalidade?.energiaAtual !== undefined ? { energiaAtual: vitalidade.energiaAtual } : {}),
    };
  }

  private validarVitalidade(vitalidade: FichaVitalidadeAlterarDto): void {
    const valores = [vitalidade.vidaAtual, vitalidade.energiaAtual].filter(
      (valor): valor is number => valor !== undefined,
    );
    if (
      !valores.length ||
      valores.some((valor) => !Number.isInteger(valor)) ||
      (vitalidade.vidaAtual !== undefined && vitalidade.vidaAtual < 0)
    ) {
      throw new BusinessException('Informe Vida atual (não negativa) e/ou Energia atual como inteiros');
    }
  }

  /** Protege o JSONB contra saldo impossível de munição, inclusive clientes externos. */
  private validarContagensMunicao(dados: FichaJogadorDadosDto): void {
    for (const item of dados.inventario.itens) {
      const contagem = item.contagemMunicao;
      if (!contagem) continue;
      const elegivel = item.categoria === ItemCategoriaEnum.MUNICOES ||
        (item.categoria === ItemCategoriaEnum.FRAGMENTO_CONSTRUTOR && item.categoriaEmprestada === ItemCategoriaEnum.MUNICOES);
      if (!elegivel || !Number.isInteger(contagem.atual) || !Number.isInteger(contagem.maxima) ||
        contagem.atual < 0 || contagem.maxima < 0 || contagem.atual > contagem.maxima ||
        (contagem.unidade !== 'CENA' && contagem.unidade !== 'DISPARO')) {
        throw new BusinessException('Contagem de munição inválida');
      }
    }
  }

  /**
   * Valida a **forma** do bloco `identidade` (m3-24, §11 camada 1 — não trava faixa, só forma):
   * Personalidade uma única palavra (sem espaço interno, aparada), Origem com `nome`/`descricao`/
   * `saberDeCampo` preenchidos e exatamente 2 Formações, cada bônus de Formação existente em
   * `FORMACOES` com `parametro` presente quando a definição exige, `texto` sempre obrigatório
   * (inclusive no bônus custom `bonus: null`) e Especialidade com `gatilho`/`efeito` preenchidos
   * (`efeito` é texto livre — o Mestre arbitra o teto de poder, `sistema-v4.1.3.md` "⬦
   * Especialidade" não lista um catálogo fechado como a Formação lista). Reusa o catálogo de
   * Formações do motor da ficha (m3-23) — nenhuma regra de conteúdo é reimplementada aqui
   * (proibições #26/#28). Ficha sem `identidade` (anterior à m3-23) não valida nada.
   *
   * **Experimento + Peculiaridade zera a Origem (m3-41).** `classe`/`habilidades` entram só pra essa
   * checagem — `experimentoComPeculiaridade` (motor da ficha) reusa o mesmo catálogo que
   * já descreve a habilidade "Peculiaridade" das três subclasses de Experimento.
   */
  private validarFormaIdentidade(
    identidade: FichaIdentidadeDto | undefined,
    classe: ClasseEnum,
    habilidades: readonly FichaHabilidadeDto[],
    motor: MotorFicha,
  ): void {
    if (!identidade) {
      return;
    }

    if (identidade.personalidade !== null && /\s/.test(identidade.personalidade)) {
      throw new BusinessException(
        'Personalidade inválida: precisa ser uma única palavra, sem espaços',
      );
    }

    if (identidade.origem !== null) {
      if (motor.experimentoComPeculiaridade(classe, habilidades)) {
        throw new BusinessException(
          'Origem inválida: um Experimento com a habilidade Peculiaridade não pode ter Origem — a Peculiaridade substitui os bônus de Origem',
        );
      }
      this.validarFormaOrigem(identidade.origem, motor);
    }
  }

  /**
   * Valida a forma da Origem (m3-24), incluindo os textos livres obrigatórios (`nome`/
   * `saberDeCampo` — `descricao` é opcional) e a **Especialidade acoplada** (m3-41 — Entregável 3):
   * `especialidade` é campo obrigatório de `FichaOrigemDto` (nunca existe Origem sem Especialidade,
   * por construção do contrato); esta validação garante que nenhum dos textos obrigatórios chega
   * **vazio/incompleto** — mesma exigência já feita para o `texto` de cada Formação.
   */
  private validarFormaOrigem(origem: FichaOrigemDto, motor: MotorFicha): void {
    if (!origem.nome.trim()) {
      throw new BusinessException('Origem inválida: o nome é obrigatório');
    }
    if (!origem.saberDeCampo.trim()) {
      throw new BusinessException('Origem inválida: o Saber de Campo é obrigatório');
    }
    if (origem.formacao.length !== 2) {
      throw new BusinessException('Origem inválida: a Formação precisa ter exatamente 2 entradas');
    }

    for (const formacaoAplicada of origem.formacao) {
      if (!formacaoAplicada.texto) {
        throw new BusinessException('Formação inválida: o texto é obrigatório');
      }
      if (formacaoAplicada.bonus !== null) {
        const definicao = motor.obterFormacao(formacaoAplicada.bonus);
        if (!definicao) {
          throw new BusinessException(`Formação inválida: bônus "${formacaoAplicada.bonus}" não existe`);
        }
        if (definicao.parametro !== null && !formacaoAplicada.parametro) {
          throw new BusinessException(`Formação inválida: "${definicao.rotulo}" exige parâmetro`);
        }
      }
    }

    if (!origem.especialidade.gatilho.trim()) {
      throw new BusinessException('Especialidade inválida: o gatilho é obrigatório');
    }
    if (!origem.especialidade.efeito.trim()) {
      throw new BusinessException('Especialidade inválida: o efeito é obrigatório');
    }
  }

  /**
   * Impõe a imutabilidade de Personalidade e Origem já definidas, só para o **dono** da ficha
   * (m3-24 — "trava para o dono, o mestre passa"): `docs/core/sistema-v4.1.3.md` — "Assim que
   * receber a descrição e efeito de sua personalidade, ela não poderá mais ser mudada" e "Uma vez
   * definida, a Origem não pode ser alterada." O mestre é quem constrói as duas (erro de digitação
   * precisa de conserto) e o sistema não versiona ficha (SYSTEM.SPEC) — por isso só o dono é
   * travado. Campo a campo: travar Personalidade não trava Origem; definir pela primeira vez
   * (`null` → valor) é sempre permitido, inclusive ao dono.
   */
  private validarImutabilidadeIdentidade(
    identidadeAtual: FichaIdentidadeDto | undefined,
    identidadeNova: FichaIdentidadeDto | undefined,
  ): void {
    const personalidadeAtual = identidadeAtual?.personalidade ?? null;
    const personalidadeNova = identidadeNova?.personalidade ?? null;
    if (personalidadeAtual !== null && personalidadeNova !== personalidadeAtual) {
      throw new BusinessException('Personalidade já definida — imutável para o dono da ficha');
    }

    const origemAtual = identidadeAtual?.origem ?? null;
    if (origemAtual !== null && !this.origensIguais(origemAtual, identidadeNova?.origem ?? null)) {
      throw new BusinessException('Origem já definida — imutável para o dono da ficha');
    }
  }

  /**
   * Trava o Contrato (m3-40) para o **dono** — só o mestre da campanha define/altera o número
   * (o front já esconde o lápis; aqui é a validação autoritativa, mesmo padrão de
   * `validarImutabilidadeIdentidade`). O dono nunca dispara este caminho pra Contrato; se o
   * payload trouxer um valor diferente do persistido (ex.: chamada direta à API), rejeita.
   */
  private validarContratoSomenteMestre(contratoAtual: string | undefined, contratoNovo: string | undefined): void {
    if ((contratoNovo ?? '') !== (contratoAtual ?? '')) {
      throw new BusinessException('Contrato só pode ser alterado pelo Mestre');
    }
  }

  /**
   * Igualdade estrutural de duas Origens — usada só pela trava de imutabilidade (m3-24): compara
   * campo a campo, não por referência/serialização, porque o payload que o dono reenvia é a mesma
   * Origem persistida, só reconstruída pelo cliente (a ordem das chaves não é garantida).
   */
  private origensIguais(atual: FichaOrigemDto, nova: FichaOrigemDto | null): boolean {
    if (!nova) {
      return false;
    }
    return (
      atual.nome === nova.nome &&
      atual.descricao === nova.descricao &&
      atual.saberDeCampo === nova.saberDeCampo &&
      atual.especialidade.gatilho === nova.especialidade.gatilho &&
      atual.especialidade.efeito === nova.especialidade.efeito &&
      atual.formacao.length === nova.formacao.length &&
      atual.formacao.every(
        (formacaoAtual, indice) =>
          formacaoAtual.bonus === nova.formacao[indice]?.bonus &&
          formacaoAtual.parametro === nova.formacao[indice]?.parametro &&
          formacaoAtual.texto === nova.formacao[indice]?.texto,
      )
    );
  }

  /**
   * Preenche o **snapshot** de derivados no `dados` **na criação** (m3-10 — "nada é exclusivamente
   * calculado"): calcula uma vez pelo motor da ficha e grava Vida/Energia máximas (`estado`) e o
   * bloco `derivados` (Defesa, Deslocamento, Dano, Percepção, Inventário, Hab./turno…), que a partir
   * daí são editáveis e nunca recalculados. Respeita valores já enviados pelo cliente (só preenche os
   * ausentes) — a `alterarFicha` **não** passa por aqui, preservando o que foi editado.
   *
   * **Delta de Formação da Origem (m3-41).** Quando o backend precisa calcular `derivados` do zero
   * (cliente não enviou) e a ficha já chega com `identidade.origem` definida, o snapshot já nasce
   * com o delta da Formação aplicado (`aplicarFormacaoAosDerivados`) — mesmo cálculo que o frontend
   * faz ao vivo (`ficha-visualizacao.component.ts`) e ao trocar a Origem (`ajustarOrigem`,
   * `visualizar.page.ts`), agora também coberto quando é o **backend** quem deriva o snapshot pela
   * primeira vez. Cliente que já manda `derivados` pronto (fluxo normal da UI) não passa por aqui —
   * ele já aplicou o delta antes de enviar.
   */
  private aplicarSnapshotDeMaximos(
    dados: FichaJogadorDadosDto,
    motor: MotorFicha,
  ): FichaJogadorDadosDto {
    const vidaMaxima =
      dados.estado.vidaMaxima ??
      motor.calcularVida({
        classe: dados.classe,
        nivel: dados.nivel,
        vigor: dados.atributos.vigor,
        habilidades: dados.habilidades,
      });
    const energiaMaxima =
      dados.estado.energiaMaxima ??
      motor.calcularEnergia({
        classe: dados.classe,
        nivel: dados.nivel,
        destreza: dados.atributos.destreza,
      });
    const derivados = dados.derivados ?? this.calcularDerivadosComOrigem(dados, motor);

    return { ...dados, estado: { ...dados.estado, vidaMaxima, energiaMaxima }, derivados };
  }

  /**
   * Garante o preset de Iniciativa (m3-47) em toda ficha nova, sem duplicar caso o cliente já
   * tenha enviado um preset de mesmo nome (ex.: wizard futuro que replique a mesma semente).
   */
  private aplicarPresetIniciativa(dados: FichaJogadorDadosDto): FichaJogadorDadosDto {
    const rolagens = dados.rolagens ?? [];
    if (rolagens.some((preset) => preset.nome === PRESET_INICIATIVA_PADRAO.nome)) {
      return dados;
    }
    return { ...dados, rolagens: [...rolagens, PRESET_INICIATIVA_PADRAO] };
  }

  /** `calcularDerivados` cru + delta de Formação da Origem, quando `identidade.origem` já está definida. */
  private calcularDerivadosComOrigem(
    dados: FichaJogadorDadosDto,
    motor: MotorFicha,
  ): FichaDerivadosDto {
    const derivadosBase = motor.calcularDerivados(
      dados.classe,
      dados.nivel,
      dados.atributos,
      dados.habilidades,
    );
    const formacao = dados.identidade?.origem?.formacao ?? [];
    return formacao.length > 0 ? motor.aplicarFormacaoAosDerivados(derivadosBase, formacao) : derivadosBase;
  }
}
