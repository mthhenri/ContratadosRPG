import { TIPOS_COM_ACESSO_ANTECIPADO } from "./motor-acesso";

const MOTOR_SEM_MARCA = "'V4'";

/**
 * O motor de uma campanha ou ficha: o `codigo` de `tipo_motor`, nunca o id (§10.2.12).
 *
 * Sem marca é `V4` (4.1.4). A coluna aceita vazio até a segunda publicação do banco (m12-08), porque a
 * API anterior ainda cria registros sem ela durante a troca. Este é o único arquivo que decide isso.
 */
export function expressaoMotor(tabela: "campanha" | "ficha"): string {
    return `COALESCE((SELECT tipo_motor.codigo FROM tipo_motor
                      WHERE tipo_motor.id = ${tabela}.tipo_motor_id
                        AND tipo_motor.is_deleted = false), ${MOTOR_SEM_MARCA})`;
}

/**
 * O documento de uma ficha 5.0.0, para a service ler pelo motor dela (m15-01); vazio na 4.1.4, que
 * guarda os números prontos.
 */
export function expressaoDadosMotor(): string {
    return `CASE WHEN ${expressaoMotor("ficha")} = ${MOTOR_SEM_MARCA} THEN NULL ELSE ficha.dados END`;
}

/** O motor de um registro que pertence a uma campanha: o motor dela. */
function expressaoMotorDaCampanha(tabela: "campanha_membro" | "cena" | "encontro"): string {
    return `COALESCE((SELECT tipo_motor.codigo FROM campanha
                      INNER JOIN tipo_motor ON tipo_motor.id = campanha.tipo_motor_id
                             AND tipo_motor.is_deleted = false
                      WHERE campanha.id = ${tabela}.campanha_id), ${MOTOR_SEM_MARCA})`;
}

/** Coluna do motor de uma campanha ou ficha. Serve em `SELECT` e em `RETURNING`. */
export function colunaMotor(tabela: "campanha" | "ficha", nome = "motor"): string {
    return `${expressaoMotor(tabela)} AS "${nome}"`;
}

/**
 * Coluna `motor` de um registro que pertence a uma campanha. Subconsulta, e não `JOIN`, para não
 * mudar quais linhas a consulta devolve. Não filtra `campanha.is_deleted`: os vínculos de uma
 * campanha excluída continuam legíveis, e a versão dela continua a mesma.
 */
export function colunaMotorDaCampanha(
    tabela: "campanha_membro" | "cena" | "encontro",
): string {
    return `${expressaoMotorDaCampanha(tabela)} AS motor`;
}

/**
 * Condição que deixa passar um registro de versão aberta, ou de versão com trava quando `:usuarioId`
 * é de um tipo liberado (m13-03). Lê o tipo do usuário no banco, e por isso vale também para o tempo
 * real, em que o token pode ser mais velho que a mudança.
 */
function condicaoAcessoMotor(motor: string): string {
    const travas = [...TIPOS_COM_ACESSO_ANTECIPADO].map(([codigo, tipos]) =>
        `(${motor} <> '${codigo}' OR EXISTS (
            SELECT 1 FROM usuario
            INNER JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id
                   AND tipo_usuario.is_deleted = false
            WHERE usuario.id = :usuarioId AND usuario.is_deleted = false
              AND tipo_usuario.codigo IN (${tipos.map((tipo) => `'${tipo}'`).join(", ")})))`);
    return travas.length > 0 ? travas.join(" AND ") : "true";
}

/** `:usuarioId` alcança a versão desta ficha. */
export function condicaoAcessoMotorDaFicha(): string {
    return condicaoAcessoMotor(expressaoMotor("ficha"));
}

/** `:usuarioId` alcança a versão da campanha deste vínculo. */
export function condicaoAcessoMotorDoVinculo(): string {
    return condicaoAcessoMotor(expressaoMotorDaCampanha("campanha_membro"));
}
