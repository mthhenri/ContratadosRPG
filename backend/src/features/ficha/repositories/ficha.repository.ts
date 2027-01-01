import { Inject, Injectable } from "@nestjs/common";
import type { Knex } from "knex";
import type {
    FichaAcervoInternoListarDto,
    FichaAcessoConcederDto,
    FichaAcessoConcedidoDto,
    FichaAcessoInternoRecuperadoDto,
    FichaAcessoInternoRecuperarDto,
    FichaAcessoResumoDto,
    FichaAcessoRevogarDto,
    FichaAcessosListarDto,
    FichaCampanhaInternoAtribuirDto,
    FichaCriadaDto,
    FichaCriaturaVitalidadeInternoAlterarDto,
    FichaNpcVitalidadeInternoAlterarDto,
    FichaExcluirDto,
    FichaImagemAlteradaDto,
    FichaImagemInternoAlterarDto,
    FichaInternoAlterarDto,
    FichaInternoCriarDto,
    FichaInventarioInternoAlterarDto,
    FichaListarDto,
    FichaRecuperadaDto,
    FichaRecuperarDto,
    FichaResumoInternoDto,
    FichaVitalidadeInternoAlterarDto,
    FichaMotorInternoAvaliarDto,
    FichaVisiveisInternoListarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import { TipoCampanhaMembroPapelEnum, TipoFichaEnum, TipoMotorEnum } from "@contratados-rpg/shared/enums";
import type {
    FichaAgenteInternoAlterarDto,
    FichaAgenteInternoRecuperadaDto,
    FichaCopiaInternoResumoDto,
    FichaCopiasInternoListarDto,
    FichaOrigemInternoRecuperadaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import { BaseRepository } from "../../../core/base/base.repository";
import { colunaMotor, condicaoAcessoMotorDaFicha, expressaoMotor } from "../../../core/motor/motor.sql";
import { KNEX_CONNECTION } from "../../../database/database.provider";

/**
 * Repositório do módulo `ficha` — SQL bruto only, sem lógica de negócio (SYSTEM.SPEC §7.1). Dono
 * das queries das tabelas `ficha` e `usuario_ficha_acesso` (proibição #23); a permissão em si é
 * arbitrada na service. Identidade/posse são colunas (`campanha_id`/`usuario_id`/`nome`); o
 * conteúdo de jogo vive no JSONB `dados` (§10.4) — as listagens leem só o recorte `dados->>'campo'`.
 * Todo SELECT filtra `is_deleted = false`; a tradução `codigo ↔ id` de `tipo_ficha` acontece aqui,
 * no SQL (§10.2.12) — a service só vê o `codigo` (`TipoFichaEnum`).
 */
@Injectable()
export class FichaRepository extends BaseRepository {
    constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
        super(conexao, "ficha");
    }

    /**
     * Insere uma nova ficha e retorna seus dados. O `dono` (`usuarioId`) e o `tipo` já vêm
     * resolvidos da service; os `codigo`s do tipo e do motor de regras (m12-06) são traduzidos para os
     * `id`s de `tipo_ficha` e `tipo_motor` por subconsulta (§10.2.12) e o documento de jogo entra no JSONB `dados`
     * (cast `::jsonb`). Segue o padrão `INSERT ... SELECT ... RETURNING` com BaseEntity explícita, sem `VALUES`
     * e sem `DEFAULT` (§10.2.6/§10.2.8).
     */
    async criarFicha(dto: FichaInternoCriarDto): Promise<FichaCriadaDto> {
        // A ficha sempre nasce sem avatar (m3-62): não há `id` ainda para o endpoint dedicado de
        // upload — o cliente sobe a imagem num segundo request, logo após este retornar. A exceção é
        // a cópia de uma ficha da 4.1.4, que já chega com o arquivo dela (m14-02).
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
            tipo: dto.tipo,
            motor: dto.motor,
            nome: dto.nome,
            cor: dto.cor,
            imagemUrl: dto.imagemUrl ?? null,
            dados: JSON.stringify(dto.dados),
            fichaOrigemId: dto.fichaOrigemId ?? null,
        };

        const [fichaCriada] = await this.executarConsulta<FichaCriadaDto>(
            `INSERT INTO ficha
         (campanha_id, usuario_id, tipo_ficha_id, tipo_motor_id, nome, cor, imagem_url, dados,
          ficha_origem_id, created_date, updated_date, is_deleted)
       SELECT :campanhaId, :usuarioId,
              (SELECT id FROM tipo_ficha WHERE codigo = :tipo AND is_deleted = false),
              (SELECT id FROM tipo_motor WHERE codigo = :motor AND is_deleted = false),
              :nome, :cor, :imagemUrl, :dados::jsonb, :fichaOrigemId::int, NOW(), NOW(), false
       RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor,
                 imagem_url AS "imagemUrl", ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaCriada;
    }

    /**
     * Recupera a ficha ativa pelo `id` (ou `null`) — inclui posse/campanha para a checagem de
     * permissão e o `tipo` (m4-11, mesmo `JOIN tipo_ficha`/tradução `codigo ↔ id` de
     * `colunasResumo()`, §10.2.12), que `FichaService.atribuirCampanha`/`duplicarFicha` usam para
     * ramificar por tipo sem reconsultar o banco.
     */
    async recuperarPorId(dto: FichaRecuperarDto): Promise<FichaRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [fichaEncontrada = null] = await this.executarConsulta<FichaRecuperadaDto>(
            `SELECT ficha.id, ficha.campanha_id AS "campanhaId", ficha.usuario_id AS "usuarioId", ficha.nome, ficha.cor,
              ficha.imagem_url AS "imagemUrl", ficha.imagem_foco AS "imagemFoco",
              COALESCE(ficha.oculta, false) AS oculta, tipo_ficha.codigo AS tipo,
              ${colunaMotor("ficha")}, ficha.dados
       FROM ficha
       ${this.juncaoTipoResumo()}
       WHERE ficha.id = :id AND ficha.is_deleted = false`,
            parametros,
        );

        return fichaEncontrada;
    }

    /**
     * Colunas do recorte `FichaResumoDto` (§10.4) — compartilhadas por `listarPorCampanha`,
     * `listarVisiveisParaUsuario` e `listarPorUsuario` (acervo, m3-28), que só diferem no
     * `FROM`/`WHERE`. Vida/Energia e as três condições (m2-16b — mini-card de ficha no detalhe da
     * campanha) somam-se a `classe`/`arquetipo`/`nivel`, todas lidas do JSONB `dados`. As condições
     * usam `COALESCE(..., false)`: ausentes no documento (fichas sem o campo, ou nunca marcadas)
     * viram `false` explícito — o resumo nunca devolve `undefined` aqui, diferente de
     * `FichaEstadoDto` (que é opcional por retrocompatibilidade do documento completo). `arquetipo`
     * fica `NULL` quando o JSON já é `null` (subclasse Experimento ou `CIVIL`) — mesma leitura de
     * `dados->>'campo'` usada pelas demais colunas. `campanhaId`/`campanhaNome` (m3-28) vêm do
     * `LEFT JOIN campanha` que os três métodos precisam declarar no `FROM` — `LEFT` porque
     * `campanha_id` tolera `NULL` (ficha solta no acervo); nesse caso as duas colunas saem `NULL`.
     *
     * `prestigio`/`defesa`/`esquiva`/`bloqueio`/`contraAtaque`/`personalidade`/`origemNome` (mini-card
     * compacto do detalhe da campanha): lidos direto do JSONB, sem recalcular nada aqui — `defesa`/
     * `esquiva`/`bloqueio`/`contraAtaque` vêm do snapshot `derivados` (m3-10), `NULL` em ficha sem o
     * bloco salvo ou classe Civil (não possui defesa/esquiva/bloqueio).
     *
     * `tipo` (m4-04): resolvido via `JOIN tipo_ficha` (mesma tradução `codigo ↔ id` do `criar`,
     * §10.2.12) — alimenta a divisão Esquadrão (`JOGADOR`) × Criaturas (`CRIATURA`) no painel da
     * campanha. `na`/`vd` só existem no JSONB de uma `CRIATURA` (`FichaCriaturaDadosDto.na`/`vd`) —
     * `NULL` numa ficha `JOGADOR`. `vidaAtual`/`vidaMaxima`/`defesa` usam `COALESCE` entre os dois formatos de
     * `dados` (jogador aninha em `estado`/`derivados`; criatura guarda os três no nível raiz, ver
     * `FichaCriaturaDadosDto`) — sem isso, uma criatura sairia sempre com essas colunas `NULL`.
     *
     * `atributos`/`habilidades` (ajuste pós-m2-19/m3-39): material bruto só para o `FichaService`
     * recalcular `contraAtaque` **ao vivo** quando o snapshot vem `NULL` — a habilidade "Contra-Ataque"
     * normalmente entra na ficha **depois** da criação (`ajustarHabilidades`, `visualizar.page.ts`, "sem
     * cascata/progressão"), então o snapshot gravado na criação nunca ganha o valor sozinho; a tela da
     * própria ficha já cobre essa lacuna caindo no calculado ao vivo (`montarInformacoesExtras`,
     * "stored > calculado"), mas o mini-card só lê este resumo — sem o fallback aqui, ficaria
     * permanentemente em branco para qualquer ficha que ganhou a habilidade após nascer.
     *
     * `itens`/`amplificadores`/`dinheiro`/`vontade`/`inventarioMaximo`: **não** entram no
     * `FichaResumoDto` público — são o material bruto de `FichaResumoInternoDto` que o
     * `FichaService` usa para computar `sobrecarregado` chamando `calcularResumoCompras`
     * (`shared/regras/compras`, o mesmo motor da aba Inventário) em vez de aproximar em SQL puro
     * (uma 1ª tentativa somava `peso × quantidade` direto na query — dava falso positivo em
     * mochila vestida e falso "conta contra o principal" em item dentro de sub-inventário/container,
     * m3-44; a fórmula completa já resolve os dois certo, então movida para o service). `itens`/
     * `amplificadores` saem como `jsonb` — o driver (`pg`) já entrega array/objeto JS, sem parse
     * manual. `inventarioMaximo` é o snapshot **bruto** de `derivados` (o service soma o ajuste de
     * amplificador antes de chamar a fórmula, mesmo passo que a aba Inventário já faz no cliente).
     *
     * `oculta` (m8-07): também não entra no `FichaResumoDto` público — só
     * `FichaService.listarFichasParaEspectador` (Painel do espectador) a lê, pra excluir toda ficha
     * oculta do recorte sem depender de "dono" (§14/m3-65).
     *
     * **Ficha 5.0.0 (m13-03):** os campos saem de `documento`, vazio nela, porque o formato é outro e um
     * `::int` num campo de mesmo nome derrubaria a lista inteira. No lugar vai `dadosMotor`, o documento
     * completo, que a service resume pelo motor V5.
     */
    private colunasResumo(): string {
        const colunas = `ficha.id,
              ficha.campanha_id AS "campanhaId",
              campanha.nome AS "campanhaNome",
              ficha.usuario_id AS "usuarioId", ficha.nome, ficha.cor,
              ficha.imagem_url AS "imagemUrl",
              COALESCE(ficha.oculta, false) AS oculta,
              tipo_ficha.codigo AS tipo,
              ${colunaMotor("ficha")},
              documento."dadosMotor",
              documento.dados->>'classe' AS classe,
              documento.dados->>'arquetipo' AS arquetipo,
              (documento.dados->>'nivel')::int AS nivel,
              documento.dados->>'categoria' AS categoria,
              documento.dados->>'na' AS na,
              (documento.dados->>'vd')::int AS vd,
              documento.dados->>'registro' AS registro,
              documento.dados->>'porte' AS porte,
              documento.dados->'identidade'->>'comportamento' AS comportamento,
              COALESCE((documento.dados->'estado'->>'vidaAtual')::int,
                       (documento.dados->>'vidaAtual')::int) AS "vidaAtual",
              COALESCE((documento.dados->'estado'->>'vidaMaxima')::int,
                       (documento.dados->>'vidaMaxima')::int) AS "vidaMaxima",
              COALESCE((documento.dados->'estado'->>'energiaAtual')::int,
                       (documento.dados->'energia'->>'atual')::int) AS "energiaAtual",
              COALESCE((documento.dados->'estado'->>'energiaMaxima')::int,
                       (documento.dados->'energia'->>'maxima')::int) AS "energiaMaxima",
              COALESCE((documento.dados->'estado'->>'morrendo')::boolean,
                       (documento.dados->'condicoes'->>'morrendo')::boolean, false) AS morrendo,
              COALESCE((documento.dados->'estado'->>'machucado')::boolean, false) AS machucado,
              COALESCE((documento.dados->'estado'->>'inconsciente')::boolean, false) AS inconsciente,
              (documento.dados->>'prestigio')::int AS prestigio,
              COALESCE((documento.dados->'derivados'->>'defesa')::int,
                       (documento.dados->>'defesa')::int,
                       (documento.dados->>'defesaBase')::int) AS defesa,
              COALESCE((documento.dados->'derivados'->>'esquiva')::int,
                       (documento.dados->>'esquivar')::int) AS esquiva,
              COALESCE((documento.dados->'derivados'->>'bloqueio')::int,
                       (documento.dados->>'bloquear')::int) AS bloqueio,
              (documento.dados->'derivados'->>'contraAtaque')::int AS "contraAtaque",
              documento.dados->'identidade'->>'personalidade' AS personalidade,
              documento.dados->'identidade'->'origem'->>'nome' AS "origemNome",
              documento.dados->'atributos' AS atributos,
              COALESCE(documento.dados->'habilidades', '[]'::jsonb) AS habilidades,
              CASE WHEN jsonb_typeof(documento.dados->'inventario') = 'array'
                   THEN documento.dados->'inventario'
                   ELSE COALESCE(documento.dados->'inventario'->'itens', '[]'::jsonb)
              END AS itens,
              COALESCE(documento.dados->'inventario'->'amplificadores', '[]'::jsonb) AS amplificadores,
              (documento.dados->>'dinheiro')::numeric AS dinheiro,
              (documento.dados->'atributos'->>'vontade')::int AS vontade,
              (documento.dados->'derivados'->>'inventarioMaximo')::int AS "inventarioMaximo"`;

        return colunas;
    }

    /** `LEFT JOIN` que resolve `campanhaNome` em `colunasResumo()` — `campanha_id` tolera `NULL`. */
    private juncaoCampanhaResumo(): string {
        const juncao = "LEFT JOIN campanha ON campanha.id = ficha.campanha_id AND campanha.is_deleted = false";

        return juncao;
    }

    /** Separa o documento da 4.1.4, lido campo a campo, do da 5.0.0, entregue inteiro (m13-03). */
    private juncaoDocumentoResumo(): string {
        const ehV4 = `${expressaoMotor("ficha")} = '${TipoMotorEnum.V4}'`;
        const juncao = `CROSS JOIN LATERAL (
              SELECT CASE WHEN ${ehV4} THEN ficha.dados ELSE '{}'::jsonb END AS dados,
                     CASE WHEN ${ehV4} THEN NULL ELSE ficha.dados END AS "dadosMotor"
            ) AS documento`;

        return juncao;
    }

    /** `JOIN` que resolve `tipo` (`codigo`) em `colunasResumo()` (m4-04) — `tipo_ficha_id` é `NOT NULL`. */
    private juncaoTipoResumo(): string {
        const juncao = "JOIN tipo_ficha ON tipo_ficha.id = ficha.tipo_ficha_id AND tipo_ficha.is_deleted = false";

        return juncao;
    }

    /**
     * Lista **todas** as fichas ativas de uma campanha (uso do mestre — §14). Recorte resumido: os
     * campos de jogo `classe`/`nivel` são lidos do JSONB (`dados->>'campo'`, §10.4). Ordena por nome.
     */
    async listarPorCampanha(dto: FichaListarDto): Promise<FichaResumoInternoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
        };

        const linhas = await this.executarConsulta<FichaResumoInternoDto>(
            `SELECT ${this.colunasResumo()}
       FROM ficha
       ${this.juncaoCampanhaResumo()}
       ${this.juncaoTipoResumo()}
       ${this.juncaoDocumentoResumo()}
       WHERE ficha.campanha_id = :campanhaId AND ficha.is_deleted = false
       ORDER BY ficha.nome ASC`,
            parametros,
        );

        return linhas;
    }

    /**
     * Lista as fichas da campanha **visíveis** a um membro comum (§14): as do próprio dono ou as
     * concedidas por `usuario_ficha_acesso`. Mesmo recorte resumido de `listarPorCampanha`; a
     * concessão é conferida por `EXISTS` sobre `usuario_ficha_acesso` (ativo) e fica suspensa numa
     * ficha de `JOGADOR` oculta (mesmo predicado de `FichaService.concessaoSuspensaPorOcultacao`;
     * a campanha já é garantida pelo `WHERE`). Ordena por nome.
     */
    async listarVisiveisParaUsuario(dto: FichaVisiveisInternoListarDto): Promise<FichaResumoInternoDto[]> {
        const parametros = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
            tipoJogador: TipoFichaEnum.JOGADOR,
        };

        const linhas = await this.executarConsulta<FichaResumoInternoDto>(
            `SELECT ${this.colunasResumo()}
       FROM ficha
       ${this.juncaoCampanhaResumo()}
       ${this.juncaoTipoResumo()}
       ${this.juncaoDocumentoResumo()}
       WHERE ficha.campanha_id = :campanhaId AND ficha.is_deleted = false
         AND (
           ficha.usuario_id = :usuarioId
           OR (
             EXISTS (
               SELECT 1 FROM usuario_ficha_acesso
               WHERE usuario_ficha_acesso.ficha_id = ficha.id
                 AND usuario_ficha_acesso.usuario_id = :usuarioId
                 AND usuario_ficha_acesso.is_deleted = false
             )
             AND NOT (COALESCE(ficha.oculta, false) AND tipo_ficha.codigo = :tipoJogador)
           )
         )
       ORDER BY ficha.nome ASC`,
            parametros,
        );

        return linhas;
    }

    /** Se o usuário alcança a versão desta ficha: a 5.0.0 é de testers e admins (m13-03). */
    async avaliarAcessoMotor(dto: FichaMotorInternoAvaliarDto): Promise<boolean> {
        const parametros = {
            fichaId: dto.fichaId,
            usuarioId: dto.usuarioId,
        };

        const linhas = await this.executarConsulta<{ id: number }>(
            `SELECT ficha.id
       FROM ficha
       WHERE ficha.id = :fichaId AND ficha.is_deleted = false
         AND ${condicaoAcessoMotorDaFicha()}`,
            parametros,
        );
        const alcanca = linhas.length > 0;

        return alcanca;
    }

    /**
     * Lista **todas** as fichas ativas do dono — com e sem campanha (m3-28, o acervo `/fichas`).
     * Mesmo recorte resumido dos demais, com `campanhaId`/`campanhaNome` alimentando o chip da
     * campanha (ou "Sem campanha", resolvido no frontend quando `campanhaId` é `null`). Só entram as
     * fichas da versão das regras do site que pediu (m13-03). Ordena por nome.
     */
    async listarPorUsuario(dto: FichaAcervoInternoListarDto): Promise<FichaResumoInternoDto[]> {
        const parametros = {
            usuarioId: dto.usuarioId,
            motor: dto.motor,
        };

        const linhas = await this.executarConsulta<FichaResumoInternoDto>(
            `SELECT ${this.colunasResumo()}
       FROM ficha
       ${this.juncaoCampanhaResumo()}
       ${this.juncaoTipoResumo()}
       ${this.juncaoDocumentoResumo()}
       WHERE ficha.usuario_id = :usuarioId AND ficha.is_deleted = false
         AND ${expressaoMotor("ficha")} = :motor
       ORDER BY ficha.nome ASC`,
            parametros,
        );

        return linhas;
    }

    /**
     * Recupera a concessão de visualização (`usuario_ficha_acesso`) ativa de um usuário sobre uma
     * ficha, ou `null` — alimenta a checagem de permissão de um membro comum na service (§14).
     */
    async recuperarAcesso(dto: FichaAcessoInternoRecuperarDto): Promise<FichaAcessoInternoRecuperadoDto | null> {
        const parametros = {
            fichaId: dto.fichaId,
            usuarioId: dto.usuarioId,
        };

        const [acessoEncontrado = null] = await this.executarConsulta<FichaAcessoInternoRecuperadoDto>(
            `SELECT id
       FROM usuario_ficha_acesso
       WHERE ficha_id = :fichaId AND usuario_id = :usuarioId AND is_deleted = false`,
            parametros,
        );

        return acessoEncontrado;
    }

    /**
     * Concede acesso de visualização de uma ficha a um usuário — insere a linha em
     * `usuario_ficha_acesso` e retorna a concessão (m3-04). Segue o padrão
     * `INSERT ... SELECT ... RETURNING` com BaseEntity explícita, sem `VALUES` e sem `DEFAULT`
     * (§10.2.6/§10.2.8). A unicidade do par (ficha, usuário) entre ativos é garantida pelo índice
     * `uix_usuario_ficha_acesso_ficha_usuario_ativo` — a service confere a concessão existente antes
     * de inserir (idempotência), então este método só é chamado quando ainda não há linha ativa.
     */
    async concederAcesso(dto: FichaAcessoConcederDto): Promise<FichaAcessoConcedidoDto> {
        const parametros = {
            fichaId: dto.fichaId,
            usuarioId: dto.usuarioId,
        };

        const [acessoConcedido] = await this.executarConsulta<FichaAcessoConcedidoDto>(
            `INSERT INTO usuario_ficha_acesso (ficha_id, usuario_id, created_date, updated_date, is_deleted)
       SELECT :fichaId, :usuarioId, NOW(), NOW(), false
       RETURNING id, ficha_id AS "fichaId", usuario_id AS "usuarioId"`,
            parametros,
        );

        return acessoConcedido;
    }

    /**
     * Revoga o acesso de visualização de uma ficha a um usuário via soft delete da linha ativa de
     * `usuario_ficha_acesso` (chave composta `ficha_id`/`usuario_id`; nunca `DELETE` físico —
     * proibição #14). Idempotente: se não houver concessão ativa, nenhuma linha é afetada.
     */
    async revogarAcesso(dto: FichaAcessoRevogarDto): Promise<void> {
        const parametros = {
            fichaId: dto.fichaId,
            usuarioId: dto.usuarioId,
        };

        await this.executarComando(
            `UPDATE usuario_ficha_acesso
       SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE ficha_id = :fichaId AND usuario_id = :usuarioId AND is_deleted = false`,
            parametros,
        );
    }

    /**
     * Lista as concessões de visualização **ativas** de uma ficha (m3-04): cada membro que recebeu
     * acesso, com o `nome` lido de `usuario`. Todo SELECT filtra `is_deleted = false` (nos dois
     * lados do `JOIN`). Ordena por nome.
     */
    async listarAcessos(dto: FichaAcessosListarDto): Promise<FichaAcessoResumoDto[]> {
        const parametros = {
            fichaId: dto.fichaId,
        };

        const linhas = await this.executarConsulta<FichaAcessoResumoDto>(
            `SELECT usuario_ficha_acesso.usuario_id AS "usuarioId", usuario.nome
       FROM usuario_ficha_acesso
       INNER JOIN usuario
         ON usuario.id = usuario_ficha_acesso.usuario_id
        AND usuario.is_deleted = false
       WHERE usuario_ficha_acesso.ficha_id = :fichaId
         AND usuario_ficha_acesso.is_deleted = false
       ORDER BY usuario.nome ASC`,
            parametros,
        );

        return linhas;
    }

    /**
     * Altera `nome`, `oculta` (m3-65) e o documento de jogo `dados` (cast `::jsonb`) da ficha e
     * retorna os dados atualizados. Só toca ficha ativa (`WHERE is_deleted = false`), sem `DEFAULT`.
     */
    async alterarFicha(dto: FichaInternoAlterarDto): Promise<FichaRecuperadaDto> {
        const parametros = {
            id: dto.id,
            nome: dto.nome,
            cor: dto.cor ?? null,
            imagemFoco: dto.imagemFoco ? JSON.stringify(dto.imagemFoco) : null,
            oculta: dto.oculta ?? false,
            dados: JSON.stringify(dto.dados),
        };

        const [fichaAlterada] = await this.executarConsulta<FichaRecuperadaDto>(
            `UPDATE ficha
       SET nome = :nome, cor = :cor, imagem_foco = :imagemFoco::jsonb, oculta = :oculta, dados = :dados::jsonb, updated_date = NOW()
       WHERE id = :id AND is_deleted = false
       RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor, imagem_url AS "imagemUrl",
                 imagem_foco AS "imagemFoco", COALESCE(oculta, false) AS oculta,
                 ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaAlterada;
    }

    /**
     * De qual ficha da 4.1.4 esta cópia veio e em que campanha a original está agora (m14-02), ou
     * `null` se ela não é cópia. Original excluída fica sem campanha.
     */
    async recuperarOrigem(dto: FichaRecuperarDto): Promise<FichaOrigemInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [origem = null] = await this.executarConsulta<FichaOrigemInternoRecuperadaDto>(
            `SELECT ficha.ficha_origem_id AS "fichaId", original.campanha_id AS "campanhaId"
       FROM ficha
       LEFT JOIN ficha AS original
         ON original.id = ficha.ficha_origem_id AND original.is_deleted = false
       WHERE ficha.id = :id AND ficha.is_deleted = false AND ficha.ficha_origem_id IS NOT NULL`,
            parametros,
        );

        return origem;
    }

    /** As cópias de fichas da 4.1.4 que o usuário tem (m14-02). */
    async listarCopias(dto: FichaCopiasInternoListarDto): Promise<FichaCopiaInternoResumoDto[]> {
        const parametros = {
            usuarioId: dto.usuarioId,
        };

        const linhas = await this.executarConsulta<FichaCopiaInternoResumoDto>(
            `SELECT ficha.id, ficha.ficha_origem_id AS "fichaOrigemId", ficha.created_date AS "criadaEm"
       FROM ficha
       WHERE ficha.usuario_id = :usuarioId AND ficha.is_deleted = false
         AND ficha.ficha_origem_id IS NOT NULL`,
            parametros,
        );

        return linhas;
    }

    /**
     * As cópias que o usuário edita como Mestre (m14-02): as de fichas que estão agora numa campanha
     * dele, menos as próprias. Mesma regra de `FichaService.ehMestreDaOriginal`.
     */
    async listarCopiasParaMestre(dto: FichaCopiasInternoListarDto): Promise<FichaResumoInternoDto[]> {
        const parametros = {
            usuarioId: dto.usuarioId,
            papelMestre: TipoCampanhaMembroPapelEnum.MESTRE,
        };

        const linhas = await this.executarConsulta<FichaResumoInternoDto>(
            `SELECT ${this.colunasResumo()}
       FROM ficha
       INNER JOIN ficha AS original
         ON original.id = ficha.ficha_origem_id AND original.is_deleted = false
       ${this.juncaoCampanhaResumo()}
       ${this.juncaoTipoResumo()}
       ${this.juncaoDocumentoResumo()}
       WHERE ficha.is_deleted = false AND ficha.campanha_id IS NULL
         AND ficha.usuario_id <> :usuarioId
         AND EXISTS (
           SELECT 1 FROM campanha_membro
           INNER JOIN campanha AS campanha_original
             ON campanha_original.id = campanha_membro.campanha_id
            AND campanha_original.is_deleted = false
           INNER JOIN tipo_campanha_membro_papel
             ON tipo_campanha_membro_papel.id = campanha_membro.tipo_campanha_membro_papel_id
            AND tipo_campanha_membro_papel.is_deleted = false
           WHERE campanha_membro.campanha_id = original.campanha_id
             AND campanha_membro.usuario_id = :usuarioId
             AND campanha_membro.is_deleted = false
             AND tipo_campanha_membro_papel.codigo = :papelMestre
         )
       ORDER BY ficha.nome ASC`,
            parametros,
        );

        return linhas;
    }

    /** Nome, cor, documento, revisão e origem de uma ficha 5.0.0 (m13-05). */
    async recuperarAgente(dto: FichaRecuperarDto): Promise<FichaAgenteInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [ficha = null] = await this.executarConsulta<FichaAgenteInternoRecuperadaDto>(
            `SELECT ficha.campanha_id AS "campanhaId", ficha.nome, ficha.cor, ficha.dados,
              COALESCE(ficha.revisao, 0) AS revisao,
              ficha.ficha_origem_id AS "fichaOrigemId", ficha.created_date AS "criadaEm"
       FROM ficha
       WHERE ficha.id = :id AND ficha.is_deleted = false`,
            parametros,
        );

        return ficha;
    }

    /** O mesmo, segurando a ficha até o fim da transação: a segunda gravação espera a primeira. */
    async recuperarAgenteParaAlterar(dto: FichaRecuperarDto): Promise<FichaAgenteInternoRecuperadaDto | null> {
        const parametros = {
            id: dto.id,
        };

        const [ficha = null] = await this.executarConsulta<FichaAgenteInternoRecuperadaDto>(
            `SELECT ficha.campanha_id AS "campanhaId", ficha.nome, ficha.cor, ficha.dados,
              COALESCE(ficha.revisao, 0) AS revisao,
              ficha.ficha_origem_id AS "fichaOrigemId", ficha.created_date AS "criadaEm"
       FROM ficha
       WHERE ficha.id = :id AND ficha.is_deleted = false
       FOR UPDATE`,
            parametros,
        );

        return ficha;
    }

    async alterarAgente(dto: FichaAgenteInternoAlterarDto): Promise<void> {
        const parametros = {
            id: dto.id,
            nome: dto.nome,
            cor: dto.cor,
            dados: JSON.stringify(dto.dados),
            revisao: dto.revisao,
        };

        await this.executarComando(
            `UPDATE ficha
       SET nome = :nome, cor = :cor, dados = :dados::jsonb, revisao = :revisao, updated_date = NOW()
       WHERE id = :id AND is_deleted = false`,
            parametros,
        );
    }

    /** Altera apenas os valores informados de `dados.estado`, sem regravar a ficha inteira. */
    async alterarVitalidade(dto: FichaVitalidadeInternoAlterarDto): Promise<FichaRecuperadaDto> {
        const parametros = {
            id: dto.id,
            estado: JSON.stringify(dto.estado),
        };

        const [fichaAlterada] = await this.executarConsulta<FichaRecuperadaDto>(
            `UPDATE ficha
       SET dados = jsonb_set(dados, '{estado}', dados -> 'estado' || :estado::jsonb, true),
           updated_date = NOW()
       WHERE id = :id AND is_deleted = false
       RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor, imagem_url AS "imagemUrl",
                 imagem_foco AS "imagemFoco", COALESCE(oculta, false) AS oculta,
                 ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaAlterada;
    }

    /**
     * Altera só a Vida corrente de uma **criatura**. O documento de criatura guarda `vidaAtual` no
     * **topo** (não em `dados.estado`, como o de agente), então precisa do seu próprio `jsonb_set` —
     * o `alterarVitalidade` acima escreveria numa chave que a criatura não tem.
     */
    async alterarVitalidadeCriatura(dto: FichaCriaturaVitalidadeInternoAlterarDto): Promise<FichaRecuperadaDto> {
        const parametros = {
            id: dto.id,
            vidaAtual: dto.vidaAtual,
        };

        const [fichaAlterada] = await this.executarConsulta<FichaRecuperadaDto>(
            `UPDATE ficha
       SET dados = jsonb_set(dados, '{vidaAtual}', to_jsonb(:vidaAtual::int), true),
           updated_date = NOW()
       WHERE id = :id AND is_deleted = false
       RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor, imagem_url AS "imagemUrl",
                 imagem_foco AS "imagemFoco", COALESCE(oculta, false) AS oculta,
                 ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaAlterada;
    }

    /** Mescla somente recursos correntes e Morrendo do NPC, preservando seus snapshots. */
    async alterarVitalidadeNpc(dto: FichaNpcVitalidadeInternoAlterarDto): Promise<FichaRecuperadaDto> {
        const vida = {
            vidaAtual: dto.vidaAtual,
        };

        const energia = {
            atual: dto.energiaAtual,
        };

        const condicoes = {
            morrendo: dto.morrendo,
        };

        const parametros = {
            id: dto.id,
            vida: JSON.stringify(vida),
            energia: JSON.stringify(energia),
            condicoes: JSON.stringify(condicoes),
        };

        const [fichaAlterada] = await this.executarConsulta<FichaRecuperadaDto>(
            `UPDATE ficha
             SET dados = jsonb_set(
                   jsonb_set(dados || :vida::jsonb, '{energia}',
                     COALESCE(dados->'energia', '{}'::jsonb) || :energia::jsonb, true),
                   '{condicoes}',
                   COALESCE(dados->'condicoes', '{}'::jsonb) || :condicoes::jsonb, true),
                 updated_date = NOW()
             WHERE id = :id AND is_deleted = false
             RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor,
                       imagem_url AS "imagemUrl", imagem_foco AS "imagemFoco",
                       COALESCE(oculta, false) AS oculta,
                 ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaAlterada;
    }

    /**
     * `UPDATE` dedicado só para `dados` (transferência de item do inventário de esquadrão) — fora
     * do `alterarFicha` genérico, que também mexe em `nome`/`cor`/`oculta` e roda validação de
     * identidade/contrato que não se aplica aqui (mesmo raciocínio de `alterarImagem`).
     */
    async alterarInventario(dto: FichaInventarioInternoAlterarDto): Promise<FichaRecuperadaDto> {
        const parametros = {
            id: dto.id,
            dados: JSON.stringify(dto.dados),
        };

        const [fichaAlterada] = await this.executarConsulta<FichaRecuperadaDto>(
            `UPDATE ficha
       SET dados = :dados::jsonb, updated_date = NOW()
       WHERE id = :id AND is_deleted = false
       RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor, imagem_url AS "imagemUrl",
                 imagem_foco AS "imagemFoco", COALESCE(oculta, false) AS oculta,
                 ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaAlterada;
    }

    /**
     * `UPDATE` dedicado só para `imagem_url` (m3-62) — fora do `alterarFicha` genérico, que
     * continua só `nome`/`cor`/`dados`. Reusado tanto para setar (`POST /ficha/:id/imagem`) quanto
     * para limpar (`imagemUrl: null`, `DELETE /ficha/:id/imagem`) o avatar.
     */
    async alterarImagem(dto: FichaImagemInternoAlterarDto): Promise<FichaImagemAlteradaDto> {
        const parametros = {
            id: dto.id,
            imagemUrl: dto.imagemUrl,
        };

        const [fichaAlterada] = await this.executarConsulta<FichaImagemAlteradaDto>(
            `UPDATE ficha
       SET imagem_url = :imagemUrl, updated_date = NOW()
       WHERE id = :id AND is_deleted = false
       RETURNING imagem_url AS "imagemUrl"`,
            parametros,
        );

        return fichaAlterada;
    }

    /** Exclui a ficha via soft delete (nunca `DELETE` físico — proibição #14). */
    async excluirFicha(dto: FichaExcluirDto): Promise<void> {
        await this.executarSoftDelete(dto.id);
    }

    /**
     * Move a ficha entre o acervo solto e uma campanha (m3-28) — atualiza `campanha_id` e devolve a
     * ficha completa (mesmo recorte de `FichaCriadaDto`) para a service reusar `emitirFichaCriada`
     * ao atribuir a uma nova sala. `campanhaId: null` desatribui (volta ao acervo). Só toca ficha
     * ativa (`WHERE is_deleted = false`), sem `DEFAULT`.
     */
    async atribuirCampanha(dto: FichaCampanhaInternoAtribuirDto): Promise<FichaCriadaDto> {
        const parametros = {
            id: dto.id,
            campanhaId: dto.campanhaId,
        };

        const [fichaAtribuida] = await this.executarConsulta<FichaCriadaDto>(
            `UPDATE ficha
       SET campanha_id = :campanhaId, updated_date = NOW()
       WHERE id = :id AND is_deleted = false
       RETURNING id, campanha_id AS "campanhaId", usuario_id AS "usuarioId", nome, cor,
                 imagem_url AS "imagemUrl", ${colunaMotor("ficha")}, dados`,
            parametros,
        );

        return fichaAtribuida;
    }
}
