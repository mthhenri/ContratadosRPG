import { dirname, relative, resolve, sep } from "node:path";

const PACOTE = "@contratados-rpg/shared";
const MOTOR_V5 = "motores/v5/";
/**
 * Os pontos que conhecem os dois motores, com os testes deles: o seletor `motores/motor.ts` e
 * `motores/trazer-ficha.ts`, que copia uma ficha da 4.1.4 para a 5.0.0 (m14-02).
 */
const SELETOR = /^motores\/(motor|trazer-ficha)(\.spec)?(\.[jt]s)?$/;

/** Caminho do módulo importado relativo a `shared/src`; `null` para pacote externo. */
function resolverDestino(especificador, arquivo, raiz) {
    if (especificador.startsWith(".")) {
        return relative(raiz, resolve(dirname(arquivo), especificador)).split(sep).join("/");
    }
    if (!especificador.startsWith(`${PACOTE}/`)) return null;
    return especificador.slice(PACOTE.length + 1).replace(/^regras(?=\/|$)/, "motores/v4");
}

/**
 * Trava entre os motores de regras (m12-04): as contas da 4.1.4 e da 5.0.0 não dividem código.
 * - `motores/v5` só importa de dentro de `motores/v5`; as listas e os formatos de `enums/` e
 *   `dtos/` são da 4.1.4 e ficam barrados.
 * - Fora de `motores/v5` e desses dois pontos, ninguém importa a V5 nem eles, que a trariam junto.
 *
 * A decisão usa o caminho resolvido, não o texto: `../enums` é permitido em `motores/v5/agente`
 * (lista da V5) e proibido quando chega em `src/enums`.
 */
export default {
    meta: {
        type: "problem",
        schema: [
            {
                type: "object",
                properties: { raiz: { type: "string" } },
                required: ["raiz"],
                additionalProperties: false,
            },
        ],
        messages: {
            saiDaV5: "O motor V5 só importa de motores/v5; \"{{destino}}\" está fora dele.",
            entraNaV5: "Só motores/motor.ts e motores/trazer-ficha.ts conhecem o motor V5; não importe \"{{destino}}\" aqui.",
        },
    },
    create(contexto) {
        const { raiz } = contexto.options[0];
        const arquivo = contexto.filename;
        const origem = relative(raiz, arquivo).split(sep).join("/");
        const origemNaV5 = origem.startsWith(MOTOR_V5);
        const origemNoSeletor = SELETOR.test(origem);

        const verificar = (fonte) => {
            if (typeof fonte?.value !== "string") return;
            const destino = resolverDestino(fonte.value, arquivo, raiz);
            if (destino === null) return;
            const destinoNaV5 = `${destino}/`.startsWith(MOTOR_V5);
            if (origemNaV5 && !destinoNaV5) {
                contexto.report({ node: fonte, messageId: "saiDaV5", data: { destino } });
            } else if (!origemNaV5 && !origemNoSeletor && (destinoNaV5 || SELETOR.test(destino))) {
                contexto.report({ node: fonte, messageId: "entraNaV5", data: { destino } });
            }
        };

        return {
            ImportDeclaration: (no) => verificar(no.source),
            ExportNamedDeclaration: (no) => verificar(no.source),
            ExportAllDeclaration: (no) => verificar(no.source),
            ImportExpression: (no) => verificar(no.source),
            TSImportType: (no) => verificar(no.source ?? no.argument?.literal),
            TSExternalModuleReference: (no) => verificar(no.expression),
            CallExpression: (no) => {
                if (no.callee.type === "Identifier" && no.callee.name === "require") verificar(no.arguments[0]);
            },
        };
    },
};
