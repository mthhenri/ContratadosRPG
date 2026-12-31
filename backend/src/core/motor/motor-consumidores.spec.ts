import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Quem calcula ficha, combate e cena pega a conta no motor da marca (m12-07). Importar `shared/regras`
 * direto calcularia uma ficha 5.0.0 com as contas da 4.1.4 sem nenhum erro aparecer.
 */
describe("consumidores do motor", () => {
    it.each([
        "ficha/services/ficha.service.ts",
        "ficha/utils/ficha-npc-validacao.util.ts",
        "encontro/mappers/encontro-combatente.mapper.ts",
        "encontro/services/encontro.service.ts",
        "cena/services/cena.service.ts",
    ])("%s não importa as contas de uma versão", (arquivo) => {
        const codigo = readFileSync(resolve(__dirname, "../../features", arquivo), "utf8");
        expect(codigo).not.toMatch(/from\s+['"]@contratados-rpg\/shared\/(regras|motores\/v\d)/);
        expect(codigo).toMatch(/shared\/motores\/motor['"]|core\/motor['"]/);
    });
});
