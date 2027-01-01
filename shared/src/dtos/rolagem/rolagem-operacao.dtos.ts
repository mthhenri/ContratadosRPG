import type { RolagemVisibilidadeEnum } from '../../enums';
import type { ResultadoRolagemDto } from '../../motores/v4/rolagem';

/**
 * DTOs de **operação** do módulo `rolagem` (m3-27) — persistência das rolagens disparadas a
 * partir de uma ficha. Seguem a fórmula `Entidade + Complemento? + Verbo + Dto`
 * (CONVENTIONS): entrada no infinitivo, saída no particípio, `Interno` marca o que trafega
 * apenas entre service e repository.
 *
 * `resultado` **reusa** `ResultadoRolagemDto` de `shared/regras/rolagem` — nenhum tipo novo de
 * resultado (proibições #26/#27). Não há mais campo `modo`: a gramática v3/v4 do motor (m3-29/
 * m3-46) já expressa tudo na própria fórmula — persistir um campo que o motor aposentou seria
 * gravar um conceito morto.
 */

/**
 * Entrada do registro de uma rolagem — o `fichaId` vem da rota (`@Param`, injetado no DTO pela
 * controller). `visibilidade` decide quem além do autor enxerga a rolagem (`PUBLICA` = todos os
 * membros da campanha; `PRIVADA` = autor + mestre). Para NPC, a service sempre força `PRIVADA`.
 */
export interface RolagemRegistrarDto {
  readonly rotulo: string;
  /**
   * Expressão de dados usada na rolagem (ex.: `2d6+3[Físico]`), exibida como legenda discreta no
   * histórico/feed. `null` quando quem registra não a informa. O teste direto de NPC envia a
   * fórmula completa, incluindo Nível, ajustes e dados de Competência.
   */
  readonly formula: string | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
  readonly resultado: ResultadoRolagemDto;
}

/** Rolagem de uma ficha, com o `fichaId` que a controller tirou da rota. */
export interface RolagemFichaRegistrarDto {
  readonly fichaId: number;
  readonly rotulo: string;
  readonly formula: string | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
  readonly resultado: ResultadoRolagemDto;
}

/** Entrada de uma rolagem livre atribuída a um combatente avulso do encontro. */
export interface RolagemAvulsoRegistrarDto {
  readonly encontroId: number;
  readonly combatenteId: number;
  readonly rotulo: string;
  readonly formula: string | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
  readonly resultado: ResultadoRolagemDto;
}

/** Rolagem livre do mestre diretamente na campanha, sem ficha nem combatente de encontro. */
export interface RolagemCampanhaAvulsaRegistrarDto {
  readonly campanhaId: number;
  readonly rotulo: string;
  readonly formula: string | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
  readonly resultado: ResultadoRolagemDto;
}

/**
 * Entrada interna do `RolagemRepository.registrarRolagem` — `campanhaId`/`usuarioId` já resolvidos
 * pela service a partir da ficha (dono da rolagem = quem a disparou, não necessariamente o dono da
 * ficha). NPC exige gestão; concessão de leitura não permite rolar. Só service ↔ repository.
 */
export interface RolagemInternoRegistrarDto {
  readonly fichaId: number | null;
  readonly encontroCombatenteId: number | null;
  readonly campanhaId: number | null;
  readonly usuarioId: number;
  readonly rotulo: string;
  readonly formula: string | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
  readonly resultado: ResultadoRolagemDto;
}

/**
 * Item de listagem/feed — usado tanto pelo histórico da ficha (`GET /ficha/:id/rolagem`) quanto
 * pelo feed da campanha (`GET /campanha/:id/rolagem`) e como saída do próprio registro. `nomeAutor`/
 * `nomeFicha` vêm de `JOIN` (nunca duplicados como coluna). A service aplica a reserva vigente
 * da identidade sem alterar os registros originais.
 * `createdDate` chega como string ISO (serialização padrão do `StandardResponse` sobre `Date`).
 */
export interface RolagemResumoDto {
  readonly id: number;
  readonly fichaId: number | null;
  readonly encontroCombatenteId: number | null;
  readonly campanhaId: number | null;
  readonly usuarioId: number;
  readonly nomeAutor: string;
  /**
   * Nome da ficha autora ou do combatente avulso. `null` significa rolagem avulsa do mestre na
   * campanha ou identidade reservada — `identidadeReservada` distingue as duas origens.
   */
  readonly nomeFicha: string | null;
  readonly rotulo: string;
  readonly formula: string | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
  readonly resultado: ResultadoRolagemDto;
  readonly createdDate: string;
  /**
   * Cor de identidade visual da ficha autora (m3-61) — "pega carona" no mesmo `JOIN ficha` que já
   * resolve `nomeFicha` (`RolagemRepository`). `null` sem cor definida: quem exibe cai no
   * `--accent` de quem visualiza (`var(--cor-ficha, var(--accent))`).
   */
  readonly corFicha: string | null;
  /** Origem de ficha reservada no recorte vigente; distingue-a da rolagem avulsa do mestre. */
  readonly identidadeReservada?: boolean;
}

/** Invalida o feed sem revelar qual ficha mudou de identidade autorizada. */
export interface RolagemRecortesAlteradosDto {
  readonly campanhaId: number;
}

/** Campanhas históricas que contêm rolagens ainda ativas desta ficha. */
export interface RolagemFichaCampanhasListarDto {
  readonly fichaId: number;
}

/** Atualiza todos os feeds históricos e os vínculos atuais afetados por uma ficha. */
export interface RolagemFichaRecortesInvalidarDto {
  readonly fichaId: number;
  readonly campanhaIds?: readonly number[];
}

/** Recorte da identidade de um lote; null representa sempre a projeção de espectador. */
export interface RolagemIdentidadeRecortarDto {
  readonly rolagens: readonly RolagemResumoDto[];
  readonly usuarioId: number | null;
}

/** Recorte do payload mínimo de exclusão para o observador. */
export interface RolagemExclusaoIdentidadeRecortarDto {
  readonly rolagem: RolagemExcluidaDto;
  readonly usuarioId: number | null;
}

/**
 * Entrada da listagem do histórico de uma ficha — o `fichaId` vem do `@Param`. Exige permissão de
 * **visualização** da ficha (§14, reusa `FichaService.recuperarFicha` — quem pode ver a ficha pode
 * ver o histórico dela). Paginado (`executarConsultaPaginada`, §10.5), mais recente primeiro.
 */
export interface RolagemHistoricoListarDto {
  readonly fichaId: number;
  readonly pagina: number;
  readonly itensPorPagina: number;
}

/**
 * Entrada da listagem do feed de uma campanha — o `campanhaId` vem do `@Param`. Exige ser
 * **membro** da campanha (mesmo gate de `FichaService.listarFichas`); o recorte de visibilidade
 * (`PRIVADA` só para o autor ou o mestre) é resolvido na service/repository, nunca no frontend.
 */
export interface RolagemFeedListarDto {
  readonly campanhaId: number;
  /** Quantas trazer, das mais recentes. */
  readonly limite: number;
}

/** O feed que um membro vê — `ehMestre` já resolvido pela service (papel do solicitante). */
export interface RolagemFeedMembroListarDto {
  readonly campanhaId: number;
  readonly usuarioId: number;
  readonly ehMestre: boolean;
  readonly limite: number;
}

/**
 * Listagem **paginada** de rolagens `PUBLICA` de uma campanha (m8-02) —
 * alimenta o painel de espectador e a prévia de jogador (`shared/dtos/campanha`). Diferente de
 * `RolagemFeedMembroListarDto` (feed sem página, com as mais recentes até o `limite`, inclui
 * `PRIVADA` do autor/mestre): aqui o recorte é sempre e só `PUBLICA`, qualquer que seja quem
 * pede — por isso não carrega `usuarioId`/`ehMestre`.
 */
export interface RolagemFeedPublicoListarDto {
  readonly campanhaId: number;
  readonly pagina: number;
  readonly itensPorPagina: number;
}

/**
 * Entrada da exclusão de uma rolagem — o `id` vem do `@Param`. Só o `ADMIN` (papel global da conta,
 * `TipoUsuarioEnum`) exclui; a exclusão é soft delete (`is_deleted`), nunca física.
 */
export interface RolagemExcluirDto {
  readonly id: number;
}

/** A rolagem que vai ser excluída, lida antes para saber a sala do aviso. */
export interface RolagemExclusaoRecuperarDto {
  readonly id: number;
}

/**
 * Saída da exclusão — também o payload de `rolagem:excluida` no tempo real. Carrega só o necessário
 * para cada cliente tirar a rolagem da lista e para o gateway escolher a sala: nada do conteúdo
 * (`resultado`, `rotulo`) viaja, então uma rolagem `PRIVADA` excluída não vaza para a sala cheia.
 */
export interface RolagemExcluidaDto {
  readonly id: number;
  readonly fichaId: number | null;
  readonly campanhaId: number | null;
  readonly visibilidade: RolagemVisibilidadeEnum;
}

/** Quem vai rolar sem ficha própria tem de ser o mestre da campanha. */
export interface RolagemMestreValidarDto {
  readonly campanhaId: number;
  readonly usuarioId: number;
}

/** Quem recebe um aviso de rolagem tem de continuar na campanha; `null` é rolagem sem campanha. */
export interface RolagemMembroEventoValidarDto {
  readonly campanhaId: number | null;
  readonly usuarioId: number;
}
