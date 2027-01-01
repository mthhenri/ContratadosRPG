import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type {
    EncontroCombatenteDadosInternoAlterarDto,
    EncontroCombatenteInternoAdicionarDto,
    EncontroCombatenteIdentidadeInternoAlterarDto,
    EncontroCombatenteInternoAlterarCondicoesDto,
    EncontroCombatenteInternoAlterarFormulaIniciativaDto,
    EncontroCombatenteInternoAlterarIniciativaDto,
    EncontroCombatenteInternoAlterarVidaAvulsoDto,
    EncontroCombatenteLinhaDto,
    EncontroCombatenteOrdemInternoAlterarDto,
    EncontroEventoDto,
    EncontroEventoInternoRegistrarDto,
    EncontroInternoAlterarStatusDto,
    EncontroInternoAlterarTurnoDto,
    EncontroInternoCriarDto,
    EncontroLinhaDto,
    EncontroResumoDto,
    CondicaoCombatenteDto,
    EncontroAbertoRecuperarDto,
    EncontroAbertosListarDto,
    EncontroAlteracaoRecuperarDto,
    EncontroCampanhaListarDto,
    EncontroCombatentePosseConferirDto,
    EncontroCombatenteRecuperarDto,
    EncontroCombatenteRemoverDto,
    EncontroCombatentesListarDto,
    EncontroEventosListarDto,
    EncontroExcluirDto,
    EncontroMaiorOrdemRecuperarDto,
    EncontroRecuperarDto,
} from "@contratados-rpg/shared/dtos/encontro";
import { CenaStatusEnum, EncontroStatusEnum, TipoFichaEnum } from "@contratados-rpg/shared/enums";
import { BaseRepository } from "../../../core/base/base.repository";
import { colunaMotor, colunaMotorDaCampanha } from "../../../core/motor/motor.sql";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/**
 * Repositório do módulo `encontro` (m7-03) — SQL bruto only, sem lógica de negócio. Dono das
 * queries de `encontro`, `encontro_combatente` e `encontro_evento` (proibição #23); permissão e
 * regra são arbitradas na service. `status` traduz `codigo ↔ id` de `tipo_encontro_status` no SQL
 * (§10.2.12) — a service só vê o `codigo` (`EncontroStatusEnum`). Toda linha de encontro traz também
 * o status da cena-mãe (m7-22), resolvido pelo `JOIN` — é o dado da trava anti-vazamento de cena
 * `PLANEJADA`; nenhuma escrita em `cena` sai daqui (dona: `CenaRepository`).
 *
 * **Fonte única:** nenhuma query aqui grava vida/energia de combatente com ficha. Só o avulso tem
 * `vida_atual_avulso`; quem tem ficha muda pela `FichaService`, dona dessa regra.
 */
@Injectable()
export class EncontroRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "encontro");
    }

    /**
     * Colunas do recorte `EncontroLinhaDto`, com o `codigo` do status do encontro e o da cena-mãe
     * resolvidos pelos `JOIN`s.
     */
    private colunasEncontro(): string {
        const colunas = `encontro.id, encontro.campanha_id AS "campanhaId", encontro.cena_id AS "cenaId",
            tipo_cena_status.codigo AS "cenaStatus", encontro.nome,
            tipo_encontro_status.codigo AS status,
            encontro.rodada_atual AS "rodadaAtual", encontro.turno_indice AS "turnoIndice",
            ${colunaMotorDaCampanha("encontro")}`;

        return colunas;
    }

    /** `JOIN`s que resolvem o `codigo` do status do encontro e o da cena-mãe. */
    private juncaoStatus(): string {
        const juncao = `INNER JOIN tipo_encontro_status
              ON tipo_encontro_status.id = encontro.tipo_encontro_status_id
             AND tipo_encontro_status.is_deleted = false
            INNER JOIN cena
              ON cena.id = encontro.cena_id
             AND cena.is_deleted = false
            INNER JOIN tipo_cena_status
              ON tipo_cena_status.id = cena.tipo_cena_status_id
             AND tipo_cena_status.is_deleted = false`;

        return juncao;
    }

    /**
     * Insere o encontro e devolve a linha já com o `codigo` do status (o `RETURNING` não junta a
     * tabela de referência). Padrão `INSERT ... SELECT ... RETURNING`, BaseEntity explícita, sem
     * `VALUES` e sem `DEFAULT`. Chamado só pela `CenaService`, dentro da transação que cria a cena —
     * `created_date` sai igual ao da cena (`NOW()` é o instante da transação), o que o `DOWN` da
     * migration 0032 usa para distinguir cena de aplicação de cena de backfill.
     */
    async criarEncontro(dto: EncontroInternoCriarDto): Promise<EncontroLinhaDto> {
        // A gravação.
        const parametros = {
            campanhaId: dto.campanhaId,
            cenaId: dto.cenaId,
            status: dto.status,
            nome: dto.nome,
        };

        const [encontroInserido] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO encontro
         (campanha_id, cena_id, tipo_encontro_status_id, nome, rodada_atual, turno_indice,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, :cenaId,
              (SELECT id FROM tipo_encontro_status WHERE codigo = :status AND is_deleted = false),
              :nome, 0, 0, NOW(), NOW(), false
       RETURNING id`,
            parametros,
        );

        // Relê para devolver a linha completa.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: encontroInserido.id,
        };
        const encontroCriado = (await this.recuperarPorId(encontroRecuperarDto))!;

        return encontroCriado;
    }

    /** Recupera um encontro por id, ou `null` quando não existe/está excluído. */
    async recuperarPorId(dto: EncontroRecuperarDto): Promise<EncontroLinhaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [encontroEncontrado] = await this.executarConsulta<EncontroLinhaDto>(
            `SELECT ${this.colunasEncontro()}
       FROM encontro
       ${this.juncaoStatus()}
       WHERE encontro.id = :id AND encontro.is_deleted = false`,
            parametros,
        );

        const encontro = encontroEncontrado ?? null;

        return encontro;
    }

    /** O mesmo encontro, segurado até o fim da transação (m15-05): duas vezes passadas juntas esperam. */
    async recuperarPorIdParaAlterar(dto: EncontroAlteracaoRecuperarDto): Promise<EncontroLinhaDto | null> {
        const parametros = {
            id: dto.id,
        };

        // Trava a linha até o fim da transação.
        await this.executarConsulta(
            `SELECT encontro.id FROM encontro
       WHERE encontro.id = :id AND encontro.is_deleted = false
       FOR UPDATE`,
            parametros,
        );

        // Lê com as junções, que o travamento deixa de fora.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };
        const encontroSegurado = await this.recuperarPorId(encontroRecuperarDto);

        return encontroSegurado;
    }

    /**
     * O encontro não-encerrado da cena **ativa** da campanha, se houver — o combate "em andamento"
     * que a mesa vê (m7-22: a invariante de uma cena ativa por campanha é da `CenaService`).
     */
    async recuperarAbertoDaCenaAtiva(dto: EncontroAbertoRecuperarDto): Promise<EncontroLinhaDto | null> {
        const parametros = {
            campanhaId: dto.campanhaId,
            statusEncerrado: EncontroStatusEnum.ENCERRADO,
            statusCenaAtiva: CenaStatusEnum.ATIVA,
        };

        const [encontroAberto] = await this.executarConsulta<EncontroLinhaDto>(
            `SELECT ${this.colunasEncontro()}
       FROM encontro
       ${this.juncaoStatus()}
       WHERE encontro.campanha_id = :campanhaId
         AND encontro.is_deleted = false
         AND tipo_encontro_status.codigo <> :statusEncerrado
         AND tipo_cena_status.codigo = :statusCenaAtiva`,
            parametros,
        );

        const aberto = encontroAberto ?? null;

        return aberto;
    }

    /**
     * Todos os encontros não-encerrados da campanha — o da cena ativa e os das cenas planejadas que
     * o mestre está pré-montando (m7-22). Usado para ressincronizar os cartões depois que uma ficha
     * muda fora do módulo.
     */
    async listarAbertosPorCampanha(dto: EncontroAbertosListarDto): Promise<EncontroLinhaDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            statusEncerrado: EncontroStatusEnum.ENCERRADO,
        };

        const encontros = await this.executarConsulta<EncontroLinhaDto>(
            `SELECT ${this.colunasEncontro()}
       FROM encontro
       ${this.juncaoStatus()}
       WHERE encontro.campanha_id = :campanhaId
         AND encontro.is_deleted = false
         AND tipo_encontro_status.codigo <> :statusEncerrado
       ORDER BY encontro.id ASC`,
            parametros,
        );

        return encontros;
    }

    /**
     * Encontros de uma campanha (corrente + histórico), mais recente primeiro. Sem
     * `incluirCenaPlanejada`, os encontros de cena `PLANEJADA` ficam de fora; sem
     * `incluirCenaEncerrada`, os de cena `ENCERRADA` — o recorte de cada papel vem de
     * `recorteCenasDoPapel` (`cena-visibilidade.ts`), o mesmo da listagem de cenas. Com
     * `omitirAgentesOcultosDeTerceiro` (quem não é mestre), `quantidadeCombatentes` não conta o
     * agente de ficha oculta de outro dono — o mesmo recorte que tira o combatente do estado
     * (`encontro-revelacao.ts`, fix-ficha-oculta-identidade-encontro); senão a contagem o
     * denunciaria.
     */
    async listarPorCampanha(dto: EncontroCampanhaListarDto): Promise<EncontroResumoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            incluirCenaPlanejada: dto.incluirCenaPlanejada,
            incluirCenaEncerrada: dto.incluirCenaEncerrada,
            statusCenaPlanejada: CenaStatusEnum.PLANEJADA,
            statusCenaEncerrada: CenaStatusEnum.ENCERRADA,
            usuarioId: dto.usuarioId,
            omitirAgentesOcultosDeTerceiro: dto.omitirAgentesOcultosDeTerceiro,
            tipoJogador: TipoFichaEnum.JOGADOR,
        };

        const resumos = await this.executarConsulta<EncontroResumoDto>(
            `SELECT encontro.id, encontro.campanha_id AS "campanhaId", encontro.cena_id AS "cenaId",
              encontro.nome, tipo_encontro_status.codigo AS status,
              encontro.rodada_atual AS "rodadaAtual",
              (SELECT COUNT(*) FROM encontro_combatente
                WHERE encontro_combatente.encontro_id = encontro.id
                  AND encontro_combatente.is_deleted = false
                  AND NOT (
                    :omitirAgentesOcultosDeTerceiro::boolean
                    AND EXISTS (
                      SELECT 1 FROM ficha AS ficha_combatente
                      JOIN tipo_ficha AS tipo_ficha_combatente
                        ON tipo_ficha_combatente.id = ficha_combatente.tipo_ficha_id
                       AND tipo_ficha_combatente.is_deleted = false
                      WHERE ficha_combatente.id = encontro_combatente.ficha_id
                        AND ficha_combatente.is_deleted = false
                        AND COALESCE(ficha_combatente.oculta, false)
                        AND tipo_ficha_combatente.codigo = :tipoJogador
                        AND ficha_combatente.usuario_id <> :usuarioId
                    )
                  ))::int AS "quantidadeCombatentes",
              encontro.created_date AS "createdDate"
       FROM encontro
       ${this.juncaoStatus()}
       WHERE encontro.campanha_id = :campanhaId AND encontro.is_deleted = false
         AND (:incluirCenaPlanejada::boolean OR tipo_cena_status.codigo <> :statusCenaPlanejada)
         AND (:incluirCenaEncerrada::boolean OR tipo_cena_status.codigo <> :statusCenaEncerrada)
       ORDER BY encontro.created_date DESC`,
            parametros,
        );

        return resumos;
    }

    /** Troca a situação do encontro, reposicionando rodada/turno na mesma escrita. */
    async alterarStatus(dto: EncontroInternoAlterarStatusDto): Promise<EncontroLinhaDto> {
        const parametros = {
            id: dto.id,
            status: dto.status,
            rodadaAtual: dto.rodadaAtual,
            turnoIndice: dto.turnoIndice,
        };

        await this.executarComando(
            `UPDATE encontro
       SET tipo_encontro_status_id = (SELECT id FROM tipo_encontro_status
                                      WHERE codigo = :status AND is_deleted = false),
           rodada_atual = :rodadaAtual,
           turno_indice = :turnoIndice
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };
        const encontro = (await this.recuperarPorId(encontroRecuperarDto))!;

        return encontro;
    }

    /** Avança/volta o turno — só as duas colunas de posição. */
    async alterarTurno(dto: EncontroInternoAlterarTurnoDto): Promise<EncontroLinhaDto> {
        const parametros = {
            id: dto.id,
            rodadaAtual: dto.rodadaAtual,
            turnoIndice: dto.turnoIndice,
        };

        await this.executarComando(
            `UPDATE encontro
       SET rodada_atual = :rodadaAtual, turno_indice = :turnoIndice
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };
        const encontro = (await this.recuperarPorId(encontroRecuperarDto))!;

        return encontro;
    }

    /** Soft delete do encontro (proibição #14 — nunca DELETE físico). */
    async excluirEncontro(dto: EncontroExcluirDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    /**
     * Colunas do recorte `EncontroCombatenteLinhaDto`, com a ficha resolvida por `LEFT JOIN` (o
     * combatente avulso não tem ficha). `fichaDados` sai como o JSONB cru — a service interpreta a
     * forma (jogador × criatura).
     */
    private colunasCombatente(): string {
        const colunas = `encontro_combatente.id, encontro_combatente.encontro_id AS "encontroId",
            encontro_combatente.ficha_id AS "fichaId",
            encontro_combatente.nome_avulso AS "nomeAvulso",
            encontro_combatente.iniciativa, encontro_combatente.cadencia,
            encontro_combatente.turnos_por_rodada AS "turnosPorRodada", encontro_combatente.ordem,
            encontro_combatente.vida_maxima_avulso AS "vidaMaximaAvulso",
            encontro_combatente.vida_atual_avulso AS "vidaAtualAvulso",
            encontro_combatente.condicoes,
            encontro_combatente.iniciativa_formula_custom AS "iniciativaFormulaCustom",
            ficha.nome AS "fichaNome", ficha.cor AS "fichaCor",
            ficha.imagem_url AS "fichaImagemUrl", ficha.imagem_foco AS "fichaImagemFoco",
            tipo_ficha.codigo AS "tipoFicha", ficha.dados AS "fichaDados",
            ${colunaMotor("ficha", "fichaMotor")},
            COALESCE(ficha.oculta, false) AS "fichaOculta", ficha_dono.nome AS "fichaDonoNome",
            encontro_combatente.cor_avulso AS "corAvulso",
            encontro_combatente.imagem_url_avulso AS "imagemUrlAvulso",
            encontro_combatente.dados_avulso AS "dadosAvulso"`;

        return colunas;
    }

    /** `JOIN`s de `colunasCombatente()` — `LEFT`, porque avulso não tem ficha. */
    private juncoesCombatente(): string {
        const juncoes = `LEFT JOIN ficha ON ficha.id = encontro_combatente.ficha_id AND ficha.is_deleted = false
            LEFT JOIN tipo_ficha ON tipo_ficha.id = ficha.tipo_ficha_id AND tipo_ficha.is_deleted = false
            LEFT JOIN usuario AS ficha_dono ON ficha_dono.id = ficha.usuario_id AND ficha_dono.is_deleted = false`;

        return juncoes;
    }

    /** Combatentes ativos do encontro, na ordem de entrada (a ordem de turno é do motor puro). */
    async listarCombatentes(dto: EncontroCombatentesListarDto): Promise<EncontroCombatenteLinhaDto[]> {
        const parametros = {
            encontroId: dto.encontroId,
        };

        const combatentes = await this.executarConsulta<EncontroCombatenteLinhaDto>(
            `SELECT ${this.colunasCombatente()}
       FROM encontro_combatente
       ${this.juncoesCombatente()}
       WHERE encontro_combatente.encontro_id = :encontroId AND encontro_combatente.is_deleted = false
       ORDER BY encontro_combatente.ordem ASC, encontro_combatente.id ASC`,
            parametros,
        );

        return combatentes;
    }

    /** Um combatente por id, ou `null` quando não existe/está excluído. */
    async recuperarCombatentePorId(dto: EncontroCombatenteRecuperarDto): Promise<EncontroCombatenteLinhaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [combatenteEncontrado] = await this.executarConsulta<EncontroCombatenteLinhaDto>(
            `SELECT ${this.colunasCombatente()}
       FROM encontro_combatente
       ${this.juncoesCombatente()}
       WHERE encontro_combatente.id = :id AND encontro_combatente.is_deleted = false`,
            parametros,
        );

        const combatente = combatenteEncontrado ?? null;

        return combatente;
    }

    /** Confirma a posse da ficha ligada ao combatente sem ampliar o recorte público do encontro. */
    async combatentePertenceAoUsuario(dto: EncontroCombatentePosseConferirDto): Promise<boolean> {
        const parametros = {
            id: dto.id,
            usuarioId: dto.usuarioId,
        };

        const [resultado] = await this.executarConsulta<{ pertence: boolean }>(
            `SELECT EXISTS (
         SELECT 1
         FROM encontro_combatente
         INNER JOIN ficha ON ficha.id = encontro_combatente.ficha_id
           AND ficha.is_deleted = false
         WHERE encontro_combatente.id = :id
           AND encontro_combatente.is_deleted = false
           AND ficha.usuario_id = :usuarioId
       ) AS pertence`,
            parametros,
        );

        const pertence = resultado?.pertence ?? false;

        return pertence;
    }

    /** Maior `ordem` já usada no encontro — a service posiciona o próximo combatente no fim. */
    async recuperarMaiorOrdem(dto: EncontroMaiorOrdemRecuperarDto): Promise<number> {
        const parametros = {
            encontroId: dto.encontroId,
        };

        const [linhaMaiorOrdem] = await this.executarConsulta<{ maiorOrdem: number | null }>(
            `SELECT MAX(encontro_combatente.ordem) AS "maiorOrdem"
       FROM encontro_combatente
       WHERE encontro_combatente.encontro_id = :encontroId AND encontro_combatente.is_deleted = false`,
            parametros,
        );

        const maiorOrdem = linhaMaiorOrdem?.maiorOrdem ?? 0;

        return maiorOrdem;
    }

    /** Insere o combatente e devolve a linha já com a ficha resolvida. */
    async adicionarCombatente(dto: EncontroCombatenteInternoAdicionarDto): Promise<EncontroCombatenteLinhaDto> {
        // O que vai como JSONB; as condições começam vazias.
        const dadosAvulso = dto.dadosAvulso ? JSON.stringify(dto.dadosAvulso) : null;
        const condicoesIniciais: readonly CondicaoCombatenteDto[] = [];
        const parametros = {
            encontroId: dto.encontroId,
            fichaId: dto.fichaId,
            nomeAvulso: dto.nomeAvulso,
            cadencia: dto.cadencia,
            turnosPorRodada: dto.turnosPorRodada,
            ordem: dto.ordem,
            vidaMaximaAvulso: dto.vidaMaximaAvulso,
            vidaAtualAvulso: dto.vidaAtualAvulso,
            corAvulso: dto.corAvulso,
            dadosAvulso: dadosAvulso,
            condicoes: JSON.stringify(condicoesIniciais),
        };

        // A gravação.
        const [combatenteInserido] = await this.executarConsulta<{ id: number }>(
            `INSERT INTO encontro_combatente
         (encontro_id, ficha_id, nome_avulso, iniciativa, cadencia, turnos_por_rodada,
          ordem, vida_maxima_avulso, vida_atual_avulso, cor_avulso, imagem_url_avulso,
          dados_avulso, condicoes, iniciativa_formula_custom, created_date, updated_date, is_deleted)
       SELECT :encontroId, :fichaId, :nomeAvulso, NULL, :cadencia, :turnosPorRodada, :ordem,
              :vidaMaximaAvulso, :vidaAtualAvulso, :corAvulso, NULL,
              :dadosAvulso::jsonb, :condicoes::jsonb, NULL, NOW(), NOW(), false
       RETURNING id`,
            parametros,
        );

        // Relê para vir com a ficha resolvida.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: combatenteInserido.id,
        };
        const combatenteCriado = (await this.recuperarCombatentePorId(encontroCombatenteRecuperarDto))!;

        return combatenteCriado;
    }

    /** Troca a identidade visual própria de um avulso. */
    async alterarIdentidadeAvulso(
        dto: EncontroCombatenteIdentidadeInternoAlterarDto,
    ): Promise<EncontroCombatenteLinhaDto> {
        const parametros = {
            id: dto.id,
            corAvulso: dto.corAvulso,
            imagemUrlAvulso: dto.imagemUrlAvulso,
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET cor_avulso = :corAvulso, imagem_url_avulso = :imagemUrlAvulso
       WHERE id = :id AND ficha_id IS NULL AND is_deleted = false`,
            parametros,
        );

        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };
        const combatente = (await this.recuperarCombatentePorId(encontroCombatenteRecuperarDto))!;

        return combatente;
    }

    /** Troca Destreza, Sentidos e Nível de Ameaça de um avulso da 5.0.0. */
    async alterarDadosAvulso(dto: EncontroCombatenteDadosInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            dados: JSON.stringify(dto.dados),
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET dados_avulso = :dados::jsonb
       WHERE id = :id AND ficha_id IS NULL AND is_deleted = false`,
            parametros,
        );
    }

    /** Posição na ordem de entrada, que decide entre empatados. */
    async alterarOrdem(dto: EncontroCombatenteOrdemInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            ordem: dto.ordem,
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET ordem = :ordem
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /** Soft delete de um combatente — a tabela não é a do `BaseRepository`, então o UPDATE é local. */
    async removerCombatente(dto: EncontroCombatenteRemoverDto): Promise<void> {
        const parametros = {
            id: dto.id,
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET is_deleted = true, deleted_date = NOW()
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /** Grava a iniciativa de um combatente (rolagem do jogador ou override do mestre). */
    async alterarIniciativa(dto: EncontroCombatenteInternoAlterarIniciativaDto): Promise<EncontroCombatenteLinhaDto> {
        const parametros = {
            id: dto.id,
            iniciativa: dto.iniciativa,
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET iniciativa = :iniciativa
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };
        const combatente = (await this.recuperarCombatentePorId(encontroCombatenteRecuperarDto))!;

        return combatente;
    }

    /** Grava (ou remove, com `formula: null`) a expressão customizada de Iniciativa (m7-19). */
    async alterarFormulaIniciativa(
        dto: EncontroCombatenteInternoAlterarFormulaIniciativaDto,
    ): Promise<EncontroCombatenteLinhaDto> {
        const parametros = {
            id: dto.id,
            formula: dto.formula,
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET iniciativa_formula_custom = :formula
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };
        const combatente = (await this.recuperarCombatentePorId(encontroCombatenteRecuperarDto))!;

        return combatente;
    }

    /** Reescreve o JSONB de condições de um combatente. */
    async alterarCondicoes(dto: EncontroCombatenteInternoAlterarCondicoesDto): Promise<EncontroCombatenteLinhaDto> {
        const parametros = {
            id: dto.id,
            condicoes: JSON.stringify(dto.condicoes),
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET condicoes = :condicoes::jsonb
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );

        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };
        const combatente = (await this.recuperarCombatentePorId(encontroCombatenteRecuperarDto))!;

        return combatente;
    }

    /**
     * Ajusta a vida de um combatente **avulso**. Combatente com ficha nunca passa por aqui: a vida
     * dele é a da ficha (fonte única) e muda pela `FichaService`.
     */
    async alterarVidaAvulso(dto: EncontroCombatenteInternoAlterarVidaAvulsoDto): Promise<EncontroCombatenteLinhaDto> {
        const parametros = {
            id: dto.id,
            vidaAtualAvulso: dto.vidaAtualAvulso,
        };

        await this.executarComando(
            `UPDATE encontro_combatente
       SET vida_atual_avulso = :vidaAtualAvulso
       WHERE id = :id AND is_deleted = false AND ficha_id IS NULL`,
            parametros,
        );

        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.id,
        };
        const combatente = (await this.recuperarCombatentePorId(encontroCombatenteRecuperarDto))!;

        return combatente;
    }

    /** Registra uma entrada no log do encontro. */
    async registrarEvento(dto: EncontroEventoInternoRegistrarDto): Promise<void> {
        const parametros = {
            encontroId: dto.encontroId,
            combatenteId: dto.combatenteId,
            tipo: dto.tipo,
            rodada: dto.rodada,
            turno: dto.turno,
            texto: dto.texto,
        };

        await this.executarComando(
            `INSERT INTO encontro_evento
         (encontro_id, encontro_combatente_id, tipo, rodada, turno, texto,
          created_date, updated_date, is_deleted)
       SELECT :encontroId, :combatenteId, :tipo, :rodada, :turno, :texto, NOW(), NOW(), false
       RETURNING id`,
            parametros,
        );
    }

    /**
     * Log do encontro, mais recente primeiro. Teto de 100 linhas — o painel mostra a rodada corrente
     * e as vizinhas, não o histórico integral de um combate longo.
     */
    async listarEventos(dto: EncontroEventosListarDto): Promise<EncontroEventoDto[]> {
        const parametros = {
            encontroId: dto.encontroId,
        };

        const eventos = await this.executarConsulta<EncontroEventoDto>(
            `SELECT encontro_evento.id, encontro_evento.tipo, encontro_evento.rodada, encontro_evento.turno,
              encontro_evento.texto,
              encontro_evento.encontro_combatente_id AS "combatenteId",
              encontro_evento.created_date AS "createdDate"
       FROM encontro_evento
       WHERE encontro_evento.encontro_id = :encontroId AND encontro_evento.is_deleted = false
       ORDER BY encontro_evento.id DESC
       LIMIT 100`,
            parametros,
        );

        return eventos;
    }
}
