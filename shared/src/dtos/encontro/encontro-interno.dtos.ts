import type { FichaCriaturaDadosDto } from '../ficha/ficha-criatura.dtos';
import type { FichaJogadorDadosDto } from '../ficha/ficha.dtos';
import type { FichaNpcDadosDto } from "../ficha/ficha-npc.dtos";
import type { FichaImagemFocoDto } from '../ficha/ficha-operacao.dtos';
import type {
  CadenciaEnum,
  CenaStatusEnum,
  EncontroEventoTipoEnum,
  EncontroStatusEnum,
  TipoFichaEnum,
  TipoMotorEnum,
} from '../../enums';
import type { MomentoTurnoEnum } from '../../motores/v5/enums';
import type {
  CondicaoCombatenteDto,
  EncontroAvulsoDadosDto,
  EncontroCombatenteResumoDto,
  OrdemTurnoDto,
} from './encontro.dtos';

/**
 * DTOs **internos** do módulo `encontro` — trafegam só entre `EncontroService` e
 * `EncontroRepository`, nunca chegam ao frontend. `Interno` vem antes do verbo (CONVENTIONS).
 */

/**
 * Linha crua de `encontro`, como o repositório a devolve, com o status da **cena-mãe** (m7-22)
 * resolvido pelo `JOIN` — é dele que depende a trava anti-vazamento de cena `PLANEJADA`.
 */
export interface EncontroLinhaDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly cenaId: number;
  readonly cenaStatus: CenaStatusEnum;
  readonly nome: string;
  readonly status: EncontroStatusEnum;
  readonly rodadaAtual: number;
  readonly turnoIndice: number;
  /** Motor de regras da campanha (m12-07): rodada, ordem e condições. O repositório sempre preenche. */
  readonly motor?: TipoMotorEnum;
}

/**
 * Linha crua de `encontro_combatente` **já com a ficha resolvida** pelo `JOIN`. `fichaDados` é o
 * JSONB da ficha — quem interpreta a forma (jogador × criatura) é a service, que conhece os dois
 * contratos. NPC ainda não tem contrato tipado (`m4-05`): cai no ramo genérico e usa só o que é
 * comum.
 */
export interface EncontroCombatenteLinhaDto {
  readonly id: number;
  readonly encontroId: number;
  readonly fichaId: number | null;
  readonly nomeAvulso: string | null;
  readonly iniciativa: number | null;
  readonly cadencia: CadenciaEnum;
  readonly turnosPorRodada?: number;
  readonly ordem: number;
  readonly vidaMaximaAvulso: number | null;
  readonly vidaAtualAvulso: number | null;
  readonly condicoes: readonly CondicaoCombatenteDto[];
  /** Expressão de dados que sobrescreve o cálculo padrão de Iniciativa deste combatente (m7-19). */
  readonly iniciativaFormulaCustom: string | null;
  readonly fichaNome: string | null;
  readonly fichaCor: string | null;
  readonly fichaImagemUrl: string | null;
  readonly fichaImagemFoco: FichaImagemFocoDto | null;
  readonly tipoFicha: TipoFichaEnum | null;
  /** Motor de regras da ficha (m12-07): recursos, defesas e resistências do combatente. */
  readonly fichaMotor?: TipoMotorEnum;
  readonly fichaDados: FichaJogadorDadosDto | FichaCriaturaDadosDto | FichaNpcDadosDto | null;
  /**
   * Dado bruto pro recorte de identidade "de carteirinha" (m7-16) — se a ficha esconde a própria
   * identidade de quem não tem concessão (`ficha.oculta`, m3-65) e o nome de quem a possui. Nunca
   * serializado ao cliente: `EncontroService` os usa para decidir o conjunto de fichas com
   * identidade visível antes de descartar as duas colunas.
   */
  readonly fichaOculta: boolean | null;
  readonly fichaDonoNome: string | null;
  readonly corAvulso: string | null;
  readonly imagemUrlAvulso: string | null;
  /** Destreza, Sentidos e Nível de Ameaça do avulso da 5.0.0 (m15-05), sempre; vazio na 4.1.4. */
  readonly dadosAvulso?: EncontroAvulsoDadosDto | null;
}

/**
 * Entrada interna da criação do encontro — nasce em `MONTAGEM`, rodada 0, turno 0, sempre dentro
 * de uma cena (m7-22: só a `CenaService` cria encontro, na mesma transação da cena).
 */
export interface EncontroInternoCriarDto {
  readonly campanhaId: number;
  readonly cenaId: number;
  readonly nome: string;
  readonly status: EncontroStatusEnum;
}

/** Entrada interna da troca de situação do encontro (`MONTAGEM` → `ATIVO` → `ENCERRADO`). */
export interface EncontroInternoAlterarStatusDto {
  readonly id: number;
  readonly status: EncontroStatusEnum;
  readonly rodadaAtual: number;
  readonly turnoIndice: number;
}

/** Entrada interna do avanço/retorno de turno — só as duas colunas de posição. */
export interface EncontroInternoAlterarTurnoDto {
  readonly id: number;
  readonly rodadaAtual: number;
  readonly turnoIndice: number;
}

/**
 * Entrada interna da adição de um combatente. Ou `fichaId` preenchido (nome/vida vêm da ficha), ou
 * os três campos de avulso — o `CHECK` da tabela recusa qualquer mistura.
 */
export interface EncontroCombatenteInternoAdicionarDto {
  readonly encontroId: number;
  readonly fichaId: number | null;
  readonly nomeAvulso: string | null;
  readonly vidaMaximaAvulso: number | null;
  readonly vidaAtualAvulso: number | null;
  readonly cadencia: CadenciaEnum;
  readonly turnosPorRodada: number;
  readonly ordem: number;
  readonly corAvulso: string | null;
  readonly dadosAvulso?: EncontroAvulsoDadosDto | null;
}

/** Entrada interna da troca dos dados do avulso da 5.0.0. */
export interface EncontroCombatenteDadosInternoAlterarDto {
  readonly id: number;
  readonly dados: EncontroAvulsoDadosDto;
}

/** Entrada interna da posição de um combatente entre os empatados com ele. */
export interface EncontroCombatenteOrdemInternoAlterarDto {
  readonly id: number;
  readonly ordem: number;
}

/** Entrada interna da troca de cor/imagem próprias do combatente avulso. */
export interface EncontroCombatenteIdentidadeInternoAlterarDto {
  readonly id: number;
  readonly corAvulso: string;
  readonly imagemUrlAvulso: string | null;
}

/** Entrada interna da atribuição de iniciativa a um combatente. */
export interface EncontroCombatenteInternoAlterarIniciativaDto {
  readonly id: number;
  readonly iniciativa: number;
}

/** Entrada interna da sobrescrita da expressão de dados de Iniciativa de um combatente (m7-19). */
export interface EncontroCombatenteInternoAlterarFormulaIniciativaDto {
  readonly id: number;
  readonly formula: string | null;
}

/** Entrada interna da troca das condições de um combatente (o JSONB inteiro é reescrito). */
export interface EncontroCombatenteInternoAlterarCondicoesDto {
  readonly id: number;
  readonly condicoes: readonly CondicaoCombatenteDto[];
}

/** Entrada interna do ajuste de vida de um combatente **avulso** (quem tem ficha muda na ficha). */
export interface EncontroCombatenteInternoAlterarVidaAvulsoDto {
  readonly id: number;
  readonly vidaAtualAvulso: number;
}

/** Entrada interna do registro de uma entrada do log. */
export interface EncontroEventoInternoRegistrarDto {
  readonly encontroId: number;
  readonly combatenteId: number | null;
  readonly tipo: EncontroEventoTipoEnum;
  readonly rodada: number;
  readonly turno: number;
  readonly texto: string;
}

/** A rota de encontro antiga, com a campanha dela. */
export interface EncontroCampanhaCriarDto {
  readonly campanhaId: number;
  readonly nome: string;
}

/** Exclusão lógica da montagem que a mesa nunca viu. */
export interface EncontroExcluirDto {
    readonly id: number;
}

/** Os encontros de uma campanha. */
export interface EncontroListarDto {
  readonly campanhaId: number;
}

/** Os encontros de uma campanha, no recorte do papel de quem pede. */
export interface EncontroCampanhaListarDto {
  readonly campanhaId: number;
  readonly incluirCenaPlanejada: boolean;
  readonly incluirCenaEncerrada: boolean;
  readonly usuarioId: number;
  readonly omitirAgentesOcultosDeTerceiro: boolean;
}

/** O encontro segurado até o fim da transação. */
export interface EncontroAlteracaoRecuperarDto {
  readonly id: number;
}

/** O encontro em andamento da cena ativa de uma campanha. */
export interface EncontroAbertoRecuperarDto {
  readonly campanhaId: number;
}

/** Os encontros ainda abertos de uma campanha. */
export interface EncontroAbertosListarDto {
  readonly campanhaId: number;
}

/** O encontro em andamento, visto por quem enxerga só estas fichas. */
export interface EncontroAbertoRedigirDto {
  readonly campanhaId: number;
  readonly fichaIdsVisiveis: ReadonlySet<number>;
}

/** O encontro em andamento, como o espectador o vê. */
export interface EncontroEspectadorRecuperarDto {
  readonly campanhaId: number;
}

/** O encontro em andamento, como um jogador o vê. */
export interface EncontroAlvoRecuperarDto {
  readonly campanhaId: number;
  readonly usuarioAlvoId: number;
}

/** A ficha que mudou fora do encontro. */
export interface EncontroFichaSincronizarDto {
  readonly fichaId: number;
  readonly campanhaId: number | null;
}

/** O combate cuja ordem vai ser refeita. */
export interface EncontroOrdemRefazerDto {
  readonly id: number;
}

/** Os combatentes de um encontro. */
export interface EncontroCombatentesListarDto {
  readonly encontroId: number;
}

/** O log de um encontro. */
export interface EncontroEventosListarDto {
  readonly encontroId: number;
}

/** A maior posição já usada num encontro. */
export interface EncontroMaiorOrdemRecuperarDto {
  readonly encontroId: number;
}

/** Se a ficha do combatente é daquele usuário. */
export interface EncontroCombatentePosseConferirDto {
  readonly id: number;
  readonly usuarioId: number;
}

/** Um combatente novo, com o encontro em que entra. */
export interface EncontroMontagemCombatenteAdicionarDto {
  readonly encontroId: number;
  readonly fichaId: number | null;
  readonly nomeAvulso: string | null;
  readonly vidaMaximaAvulso: number | null;
  readonly cadencia: CadenciaEnum | null;
  readonly turnosPorRodada?: number | null;
  readonly corAvulso?: string | null;
  readonly dadosAvulso?: EncontroAvulsoDadosDto | null;
}

/** Os números de um avulso, ainda por conferir. */
export interface EncontroCombatenteDadosConferirDto {
  readonly dados?: EncontroAvulsoDadosDto | null;
}

/** Quem está no combate e o que foi rolado para cada um. */
export interface EncontroIniciativasPreencherDto {
  readonly combatentes: readonly EncontroCombatenteLinhaDto[];
  readonly iniciativaPorCombatente: Readonly<Record<number, number>>;
}

/** Uma entrada do log na posição corrente do encontro. */
export interface EncontroEventoDoTurnoRegistrarDto {
  readonly encontro: EncontroLinhaDto;
  readonly combatenteId: number | null;
  readonly tipo: EncontroEventoTipoEnum;
  readonly texto: string;
}

/** O combate e a ordem de quem quer passar a vez. */
export interface EncontroAvancoValidarDto {
  readonly encontro: EncontroLinhaDto;
  readonly ordemRodada: readonly OrdemTurnoDto[];
}

/** O turno a abrir; depois do último, começa a rodada seguinte. */
export interface EncontroTurnoAbrirDto {
  readonly encontro: EncontroLinhaDto;
  readonly indice: number;
}

/** O começo ou o fim do turno de quem está na vez. */
export interface EncontroTempoPassarDto {
  readonly momento: MomentoTurnoEnum;
  readonly encontro: EncontroLinhaDto;
  readonly combatentes: readonly EncontroCombatenteResumoDto[];
}

/** O começo ou o fim do turno de um combatente. */
export interface EncontroCombatenteTempoPassarDto {
  readonly momento: MomentoTurnoEnum;
  readonly encontro: EncontroLinhaDto;
  readonly combatente: EncontroCombatenteResumoDto;
}
