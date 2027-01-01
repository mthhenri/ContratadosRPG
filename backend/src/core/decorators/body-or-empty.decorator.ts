import { Body, DefaultValuePipe } from "@nestjs/common";

/**
 * O corpo do pedido, ou um objeto vazio quando ele nem foi lido (sem o cabeçalho de JSON). É para a
 * rota que monta o DTO campo por campo: sem isto, `dto.campo` responderia 500 no lugar da recusa.
 */
export function BodyOrEmpty(): ParameterDecorator {
    const corpoAusente = {};

    const decorator = Body(new DefaultValuePipe(corpoAusente));

    return decorator;
}
