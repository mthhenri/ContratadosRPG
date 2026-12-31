/** O programa foi compilado sem o passo que escreve o nome dos DTOs. Erro de programação: responde 500. */
export class MissingDtoTransformException extends Error {
    constructor() {
        super("O código foi compilado sem o tools/dto-type.js");
    }
}
