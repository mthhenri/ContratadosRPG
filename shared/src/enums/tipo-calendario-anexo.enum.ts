/**
 * Tipo do alvo de um anexo do calendário. Enum de COLUNA — espelha a tabela de referência
 * `tipo_calendario_anexo`; a coluna de negócio é INTEGER FK `calendario_anexo.tipo_calendario_anexo_id`.
 * O Quadro de investigação entra depois como um novo valor.
 */
export enum TipoCalendarioAnexoEnum {
  DOCUMENTO = 'DOCUMENTO',
  PAGINA_CADERNO = 'PAGINA_CADERNO',
}
