import { describe, expect, it } from "vitest";
import {
    calendarioDataParaDias,
    compararCalendarioData,
    corTextoSobreFaixaCalendario,
    CALENDARIO_CONTRASTE_MINIMO,
    CALENDARIO_TEXTO_CLARO,
    CALENDARIO_TEXTO_ESCURO,
    diaDaSemanaCalendario,
    diasParaCalendarioData,
    duracaoCalendarioDias,
    intervaloContemCalendarioData,
    intervalosSeSobrepoem,
    lerCalendarioData,
    montarGradeCalendarioMes,
    normalizarCalendarioCor,
    posicaoCalendarioDia,
    razaoContrasteCalendario,
    recortarFaixaPorSemana,
    somarDiasCalendario,
    validarCalendarioCor,
    validarCalendarioIntervalo,
} from "./index";

describe("aritmética de datas do calendário", () => {
    it.each([
        ["2027-02-28", 1, "2027-03-01"],
        ["2028-02-28", 2, "2028-03-01"],
        ["2028-02-28", 1, "2028-02-29"],
        ["2026-12-31", 1, "2027-01-01"],
        ["2027-01-01", -1, "2026-12-31"],
        ["2026-03-31", 1, "2026-04-01"],
        ["2100-02-28", 1, "2100-03-01"],
        ["2000-02-28", 1, "2000-02-29"],
        ["2026-03-10", 0, "2026-03-10"],
    ])("%s + %i = %s", (data, quantidade, esperado) => {
        expect(somarDiasCalendario(data, quantidade)).toBe(esperado);
    });

    it("ida e volta por dias corridos preserva a data em muitos anos", () => {
        // 0001-01-01 = -719162 dias; 9999-12-31 = 2932896 dias.
        for (let dias = -719162; dias <= 2932896; dias += 997) {
            expect(calendarioDataParaDias(diasParaCalendarioData(dias))).toBe(dias);
        }
        expect(calendarioDataParaDias("1970-01-01")).toBe(0);
    });

    it("rejeita datas inexistentes e formatos inválidos", () => {
        expect(lerCalendarioData("2027-02-29")).toBeNull();
        expect(lerCalendarioData("2026-04-31")).toBeNull();
        expect(lerCalendarioData("2026-13-01")).toBeNull();
        expect(lerCalendarioData("2026-1-01")).toBeNull();
        expect(lerCalendarioData("2026-03-10T00:00:00Z")).toBeNull();
        expect(lerCalendarioData("0000-01-01")).toBeNull();
        expect(lerCalendarioData("2028-02-29")).toEqual({ ano: 2028, mes: 2, dia: 29 });
        expect(() => somarDiasCalendario("lixo", 1)).toThrow(RangeError);
    });

    it("calcula o dia da semana", () => {
        expect(diaDaSemanaCalendario("1970-01-01")).toBe(4);
        expect(diaDaSemanaCalendario("2026-03-08")).toBe(0);
        expect(diaDaSemanaCalendario("2026-12-01")).toBe(2);
        expect(diaDaSemanaCalendario("1969-12-31")).toBe(3);
    });

    it("intervalo é inclusivo e sem fim vale só o dia de início", () => {
        expect(duracaoCalendarioDias("2026-03-02", "2026-03-05")).toBe(4);
        expect(duracaoCalendarioDias("2026-03-02", null)).toBe(1);
        expect(intervaloContemCalendarioData("2026-03-02", null, "2026-03-02")).toBe(true);
        expect(intervaloContemCalendarioData("2026-03-02", null, "2026-03-03")).toBe(false);
        expect(intervaloContemCalendarioData("2026-03-02", "2026-03-05", "2026-03-05")).toBe(true);
        expect(intervaloContemCalendarioData("2026-03-02", "2026-03-05", "2026-03-06")).toBe(false);
        expect(intervalosSeSobrepoem("2026-03-02", "2026-03-05", "2026-03-05", null)).toBe(true);
        expect(intervalosSeSobrepoem("2026-03-02", "2026-03-04", "2026-03-05", null)).toBe(false);
    });

    it("valida o intervalo (fim >= início e no máximo 1000 dias)", () => {
        expect(validarCalendarioIntervalo("2026-03-02", null)).toBeNull();
        expect(validarCalendarioIntervalo("2026-03-02", "2026-03-02")).toBeNull();
        expect(validarCalendarioIntervalo("2026-03-02", "2026-03-01")).not.toBeNull();
        expect(validarCalendarioIntervalo("2026-02-30", null)).not.toBeNull();
        expect(validarCalendarioIntervalo("2026-03-02", "2026-13-01")).not.toBeNull();
        const limite = somarDiasCalendario("2026-03-02", 999);
        expect(validarCalendarioIntervalo("2026-03-02", limite)).toBeNull();
        expect(validarCalendarioIntervalo("2026-03-02", somarDiasCalendario(limite, 1))).not.toBeNull();
    });

    it("compara e posiciona em relação ao hoje do jogo", () => {
        expect(compararCalendarioData("2026-03-01", "2026-03-02")).toBeLessThan(0);
        expect(posicaoCalendarioDia("2026-03-07", "2026-03-08")).toBe("PASSADO");
        expect(posicaoCalendarioDia("2026-03-08", "2026-03-08")).toBe("HOJE");
        expect(posicaoCalendarioDia("2026-03-09", "2026-03-08")).toBe("FUTURO");
    });

    it("não depende do fuso do processo (UTC−12 e UTC+14)", () => {
        const original = process.env.TZ;
        try {
            for (const fuso of ["Etc/GMT+12", "Pacific/Kiritimati"]) {
                process.env.TZ = fuso;
                expect(somarDiasCalendario("2026-12-31", 1)).toBe("2027-01-01");
                expect(diaDaSemanaCalendario("2026-03-08")).toBe(0);
                expect(montarGradeCalendarioMes(2026, 3)[0][0].data).toBe("2026-03-01");
            }
        } finally {
            if (original === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = original;
            }
        }
    });
});

describe("grade do mês", () => {
    it("março de 2026 começa no domingo 01/03 e tem 5 semanas", () => {
        const grade = montarGradeCalendarioMes(2026, 3);
        expect(grade).toHaveLength(5);
        expect(grade[0][0]).toEqual({ data: "2026-03-01", doMes: true, diaSemana: 0 });
        expect(grade[4][6].data).toBe("2026-04-04");
        expect(grade[4][6].doMes).toBe(false);
    });

    it("traz os dias de borda dos meses vizinhos", () => {
        const grade = montarGradeCalendarioMes(2026, 1);
        expect(grade[0][0].data).toBe("2025-12-28");
        expect(grade[0][0].doMes).toBe(false);
        expect(grade[0][4].data).toBe("2026-01-01");
        expect(grade[0][4].doMes).toBe(true);
    });

    it("sempre devolve semanas completas de 7 dias (4 a 6 linhas)", () => {
        for (let ano = 2025; ano <= 2029; ano += 1) {
            for (let mes = 1; mes <= 12; mes += 1) {
                const grade = montarGradeCalendarioMes(ano, mes);
                expect(grade.length).toBeGreaterThanOrEqual(4);
                expect(grade.length).toBeLessThanOrEqual(6);
                grade.forEach((semana) => expect(semana).toHaveLength(7));
            }
        }
        expect(montarGradeCalendarioMes(2026, 2)).toHaveLength(4);
    });
});

describe("faixa recortada por semana", () => {
    const grade = montarGradeCalendarioMes(2026, 3);

    it("acontecimento de um dia ocupa uma coluna", () => {
        expect(recortarFaixaPorSemana(grade, "2026-03-10", null)).toEqual([
            { semana: 1, colunaInicio: 2, colunaFim: 2, continuaAntes: false, continuaDepois: false },
        ]);
    });

    it("faixa que cruza a semana vira dois pedaços encadeados", () => {
        expect(recortarFaixaPorSemana(grade, "2026-03-06", "2026-03-10")).toEqual([
            { semana: 0, colunaInicio: 5, colunaFim: 6, continuaAntes: false, continuaDepois: true },
            { semana: 1, colunaInicio: 0, colunaFim: 2, continuaAntes: true, continuaDepois: false },
        ]);
    });

    it("faixa que cruza mês e ano aparece nos dois meses", () => {
        const dezembro = montarGradeCalendarioMes(2026, 12);
        const janeiro = montarGradeCalendarioMes(2027, 1);
        const emDezembro = recortarFaixaPorSemana(dezembro, "2026-12-30", "2027-01-02");
        const emJaneiro = recortarFaixaPorSemana(janeiro, "2026-12-30", "2027-01-02");
        expect(emDezembro.at(-1)).toMatchObject({ colunaInicio: 3, colunaFim: 6, continuaDepois: false });
        expect(emJaneiro[0]).toMatchObject({ semana: 0, colunaInicio: 3, colunaFim: 6 });
    });

    it("faixa fora da grade não gera pedaços e faixa maior que a grade continua nas duas pontas", () => {
        expect(recortarFaixaPorSemana(grade, "2026-05-01", "2026-05-03")).toEqual([]);
        const longa = recortarFaixaPorSemana(grade, "2026-01-01", "2026-12-31");
        expect(longa).toHaveLength(5);
        expect(longa[0]).toMatchObject({ continuaAntes: true, continuaDepois: true, colunaInicio: 0, colunaFim: 6 });
    });
});

describe("cor do acontecimento", () => {
    it("aceita só #rrggbb em minúsculas e normaliza", () => {
        expect(validarCalendarioCor("#a1b2c3")).toBe(true);
        expect(validarCalendarioCor("#A1B2C3")).toBe(false);
        expect(validarCalendarioCor("#abc")).toBe(false);
        expect(validarCalendarioCor("vermelho")).toBe(false);
        expect(normalizarCalendarioCor(" #A1B2C3 ")).toBe("#a1b2c3");
        expect(normalizarCalendarioCor("#xyz123")).toBeNull();
    });

    it("texto da faixa passa em 4,5:1 para cor clara, escura e qualquer cor", () => {
        const sobreClara = corTextoSobreFaixaCalendario("#e5e7eb");
        const sobreEscura = corTextoSobreFaixaCalendario("#1a1e24");
        expect(sobreClara).toBe(CALENDARIO_TEXTO_ESCURO);
        expect(sobreEscura).toBe(CALENDARIO_TEXTO_CLARO);
        expect(razaoContrasteCalendario("#e5e7eb", sobreClara)).toBeGreaterThanOrEqual(CALENDARIO_CONTRASTE_MINIMO);
        expect(razaoContrasteCalendario("#1a1e24", sobreEscura)).toBeGreaterThanOrEqual(CALENDARIO_CONTRASTE_MINIMO);
    });

    it("qualquer cor do espectro (inclusive meio-tom) mantém 4,5:1, caindo em preto/branco se preciso", () => {
        let menor = Infinity;
        for (let vermelho = 0; vermelho <= 255; vermelho += 17) {
            for (let verde = 0; verde <= 255; verde += 17) {
                for (let azul = 0; azul <= 255; azul += 17) {
                    const cor = `#${[vermelho, verde, azul].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
                    menor = Math.min(menor, razaoContrasteCalendario(cor, corTextoSobreFaixaCalendario(cor)));
                }
            }
        }
        expect(menor).toBeGreaterThanOrEqual(CALENDARIO_CONTRASTE_MINIMO);
        expect(corTextoSobreFaixaCalendario("#808080")).toMatch(/^#(000000|ffffff)$/);
    });
});
