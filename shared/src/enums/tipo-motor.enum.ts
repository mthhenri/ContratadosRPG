/**
 * Motor de regras de uma campanha ou ficha: `V4` calcula a 4.1.x e `V5`, a 5.0.0. O código não
 * acompanha a versão do livro. Enum de COLUNA — espelha a tabela de referência `tipo_motor`; a
 * coluna é a FK `tipo_motor_id` e o repositório traduz `codigo ↔ id` no SQL (§10.2.12 / SCHEMA.md).
 */
export enum TipoMotorEnum {
  V4 = "V4",
  V5 = "V5",
}
