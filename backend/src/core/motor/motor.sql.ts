const MOTOR_SEM_MARCA = "'V4'";

/**
 * Coluna do motor de uma campanha ou ficha: o `codigo` de `tipo_motor`, nunca o id (§10.2.12). Serve em
 * `SELECT` e em `RETURNING`.
 *
 * Sem marca é `V4` (4.1.4). A coluna aceita vazio até a segunda publicação do banco (m12-08), porque a
 * API anterior ainda cria registros sem ela durante a troca. Este é o único arquivo que decide isso.
 */
export function colunaMotor(tabela: "campanha" | "ficha", nome = "motor"): string {
    return `COALESCE((SELECT tipo_motor.codigo FROM tipo_motor
                      WHERE tipo_motor.id = ${tabela}.tipo_motor_id
                        AND tipo_motor.is_deleted = false), ${MOTOR_SEM_MARCA}) AS "${nome}"`;
}

/**
 * Coluna `motor` de um registro que pertence a uma campanha: o motor dela. Subconsulta, e não `JOIN`,
 * para não mudar quais linhas a consulta devolve. Não filtra `campanha.is_deleted`: os vínculos de uma
 * campanha excluída continuam legíveis, e a versão dela continua a mesma.
 */
export function colunaMotorDaCampanha(
    tabela: "campanha_membro" | "cena" | "encontro",
): string {
    return `COALESCE((SELECT tipo_motor.codigo FROM campanha
                      INNER JOIN tipo_motor ON tipo_motor.id = campanha.tipo_motor_id
                             AND tipo_motor.is_deleted = false
                      WHERE campanha.id = ${tabela}.campanha_id), ${MOTOR_SEM_MARCA}) AS motor`;
}
