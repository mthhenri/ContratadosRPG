import { describe, expect, it } from "vitest";
import { ATRIBUTOS, contarPontosAtributo, converterAtributoEmDados } from "../atributos";
import { criarAtributos } from "../_livro/atributos";
import { calcularDanoRecebido, calcularDefesa, calcularReacao } from "../defesa";
import {
    DesvantagemProteseEnum, GrauLesaoEnum, NumeroAgenteEnum, ReacaoEnum, TipoDanoEnum,
    TipoProteseEnum,
} from "../enums";
import { calcularAtributo } from "../estado";
import { BaseAgente } from "./base-agente";
import { CalculadorAtributos } from "./calculador-atributos";
import { CalculadorDefesa } from "./calculador-defesa";
import { CalculadorDano } from "./calculador-dano";

const sorte = (n: number) => Math.floor(Math.random() * n);
const TIPOS = Object.values(TipoDanoEnum);
describe("amostra igual ao motor de hoje", () => {
    it("20 mil golpes sorteados", () => {
        let doisTipos = 0;
        for (let i = 0; i < 20000; i++) {
            const porTipo = () => Object.fromEntries(
                TIPOS.filter(() => sorte(2)).map((t) => [t, sorte(15)]));
            const partes = Array.from({ length: 1 + sorte(3) }, () => ({
                dano: sorte(40), ...(sorte(5) ? { tipo: TIPOS[sorte(5)] } : {}),
            }));
            if (partes.length > 1) doisTipos++;
            const golpe = {
                partes, metades: sorte(3), reducoes: sorte(12), resistenciaIgnorada: sorte(8),
            };
            const protecao = {
                resistenciaDano: sorte(8), resistencias: porTipo(), fraquezas: porTipo(),
            };
            const antes = calcularDanoRecebido({ ...golpe, ...protecao });
            const { total, partes: passou, parcelas } = new CalculadorDano(golpe, protecao);
            expect({ total, partes: passou, parcelas }).toEqual(antes);
        }
        expect(doisTipos).toBeGreaterThan(5000);
    });
    it("Defesa e reações, 2 mil agentes", () => {
        for (let i = 0; i < 2000; i++) {
            const nivel = sorte(21);
            const atributos = criarAtributos({
                DESTREZA: sorte(8) - 1, VIGOR: sorte(8) - 1, VONTADE: sorte(8) - 1,
            });
            const mod = {
                bonus: [{ numero: NumeroAgenteEnum.DEFESA, origem: "Escudo", valor: sorte(4) },
                    { numero: NumeroAgenteEnum.ESQUIVAR, origem: "Botas", valor: sorte(3) }],
                ajustes: [{ numero: NumeroAgenteEnum.DEFESA, diferenca: sorte(3) - 1 },
                    { numero: NumeroAgenteEnum.BLOQUEAR, diferenca: sorte(3) - 1 }],
            };
            const defesa = new CalculadorDefesa(new BaseAgente(nivel, atributos, mod));
            const dto = { nivel, atributos, ...mod };
            expect(defesa.calcularDefesa()).toEqual(calcularDefesa(dto));
            expect(defesa.calcularEsquivar())
                .toEqual(calcularReacao({ ...dto, reacao: ReacaoEnum.ESQUIVAR }));
            expect(defesa.calcularBloquear())
                .toEqual(calcularReacao({ ...dto, reacao: ReacaoEnum.BLOQUEAR }));
            expect(defesa.calcularResistir())
                .toEqual(calcularReacao({ ...dto, reacao: ReacaoEnum.RESISTIR }));
        }
    });
    it("Atributos, 2 mil agentes com lesões, próteses, bônus e ajustes", () => {
        const um = <T>(lista: readonly T[]): T => lista[sorte(lista.length)];
        let comMortal = 0;
        for (let i = 0; i < 2000; i++) {
            const pontos = criarAtributos(Object.fromEntries(ATRIBUTOS.map((a) => [a, sorte(7)])));
            const lesoes = Array.from({ length: sorte(4) }, (_, id) => ({
                id: String(id), atributo: um(ATRIBUTOS), grau: um(Object.values(GrauLesaoEnum)),
                suprimida: sorte(2) === 1,
                ...(sorte(2) ? { protese: {
                    tipo: um(Object.values(TipoProteseEnum)), quebrada: sorte(2) === 1,
                    desvantagem: um(Object.values(DesvantagemProteseEnum)),
                } } : {}),
            }));
            if (lesoes.some(({ grau }) => grau === GrauLesaoEnum.MORTAL)) comMortal++;
            const alvo = { numero: NumeroAgenteEnum.ATRIBUTO, atributo: um(ATRIBUTOS) };
            const mod = {
                bonus: [{ ...alvo, origem: "Avulso", valor: sorte(3) }],
                ajustes: [{ ...alvo, diferenca: sorte(5) - 2 }],
            };
            const motor = new CalculadorAtributos({ pontos, lesoes, modificadores: mod });
            for (const atributo of ATRIBUTOS) {
                const antes = calcularAtributo({
                    atributo, pontos: pontos[atributo], lesoes, ...mod,
                });
                expect(motor.calcularValor(atributo)).toEqual(antes);
                expect(motor.calcularDados(atributo)).toBe(converterAtributoEmDados(antes.total));
            }
            const herdados = { treinamento: sorte(3), instrutor: sorte(2) };
            const [nivel, classe, temMaestria] = [sorte(21), sorte(3), sorte(2) === 1];
            const { usados, previstos } = contarPontosAtributo({
                atributos: pontos, nivel, bonusCriacao: classe, temMaestria, herdados,
            });
            expect(motor.contarPontosUsados()).toBe(usados);
            expect(motor.calcularPontosDisponiveis({ nivel, classe, temMaestria, ...herdados }))
                .toEqual(previstos);
        }
        expect(comMortal).toBeGreaterThan(300);
    });
});
