import { RuleTester } from "eslint";
import { resolve } from "node:path";
import tseslint from "typescript-eslint";
import { describe, it } from "vitest";
import regra from "./motores-separados.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const RAIZ = resolve(import.meta.dirname, "..", "..", "src");
const caso = (arquivo, code) => ({
    name: `${arquivo}: ${code}`,
    filename: resolve(RAIZ, arquivo),
    options: [{ raiz: RAIZ }],
    code,
});
const recusa = (arquivo, code, messageId) => ({ ...caso(arquivo, code), errors: [{ messageId }] });

const V4 = "motores/v4/agente/saude.ts";
const V5 = "motores/v5/agente/saude.ts";

new RuleTester({ languageOptions: { parser: tseslint.parser } }).run("motores-separados", regra, {
    valid: [
        caso(V4, "import { ClasseEnum } from '../../../enums';"),
        caso(V4, "import { obterProgressao } from '../dados';"),
        caso(V5, "import { ClasseEnum } from '../enums';"),
        caso(V5, "import type { FichaDto } from \"../dtos/ficha\";"),
        caso(V5, "import { readFileSync } from \"node:fs\";"),
        caso("dtos/ficha/ficha.dtos.ts", "import type { CarrinhoItemDto } from '../../motores/v4/compras';"),
        caso("motores/motor.ts", "import * as v4 from './v4/agente'; import * as v5 from './v5/agente';"),
        caso("motores/motor.spec.ts", "import { obterMotor } from './motor';"),
        caso("motores/trazer-ficha.ts", "import { ClasseEnum } from '../enums'; import * as v5 from './v5/enums';"),
    ],
    invalid: [
        recusa(V4, "import { calcularVida } from '../../v5/agente';", "entraNaV5"),
        recusa(V4, "import type { Vida } from '../../v5/agente';", "entraNaV5"),
        recusa(V4, "export * from '../../v5/agente';", "entraNaV5"),
        recusa(V4, "export { calcularVida } from '../../v5/agente';", "entraNaV5"),
        recusa(V4, "const v5 = import('../../v5/agente');", "entraNaV5"),
        recusa(V4, "const v5 = require('../../v5/agente');", "entraNaV5"),
        recusa(V4, "type Vida = import('../../v5/agente').Vida;", "entraNaV5"),
        recusa(V4, "import v5 = require('../../v5/agente');", "entraNaV5"),
        recusa(V4, "import { obterMotor } from '../../motor';", "entraNaV5"),
        recusa(V4, "import { trazerFicha } from '../../trazer-ficha';", "entraNaV5"),
        recusa("index.ts", "export * from './motores/v5';", "entraNaV5"),
        recusa("dtos/ficha/ficha.dtos.ts", "import type { Vida } from '../../motores/v5/dtos';", "entraNaV5"),
        recusa(V5, "import { calcularVida } from '../../v4/agente';", "saiDaV5"),
        recusa(V5, "import { ClasseEnum } from '../../../enums';", "saiDaV5"),
        recusa(V5, "import type { FichaJogadorDadosDto } from '../../../dtos/ficha';", "saiDaV5"),
        recusa(V5, "import { calcularVida } from '@contratados-rpg/shared/regras/agente';", "saiDaV5"),
        recusa(V5, "import { obterMotor } from '../../motor';", "saiDaV5"),
    ],
});
