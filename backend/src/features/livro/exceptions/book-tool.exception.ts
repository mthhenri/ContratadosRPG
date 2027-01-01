/**
 * Recusa das ferramentas dos livros (importar, exportar, empacotar, recuperar). Não é uma `HttpException`
 * de propósito: o comando mostra a mensagem, e a API a troca pela recusa dela.
 */
export class BookToolException extends Error {}
