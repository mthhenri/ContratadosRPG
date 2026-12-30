import { describe, expect, it, vi } from "vitest";
import { AvisosInternos } from "./avisos-internos";

describe("AvisosInternos", () => {
    const ficha = { id: 5, campanhaId: 3 };

    it("entrega a todos os inscritos naquele aviso, e só a eles", async () => {
        const avisos = new AvisosInternos();
        const primeiro = vi.fn();
        const segundo = vi.fn();
        const outro = vi.fn();
        avisos.ouvir("fichaMudou", primeiro);
        avisos.ouvir("fichaMudou", segundo);
        avisos.ouvir("conexaoSaiu", outro);

        await avisos.avisar("fichaMudou", ficha);

        expect(primeiro).toHaveBeenCalledExactlyOnceWith(ficha);
        expect(segundo).toHaveBeenCalledExactlyOnceWith(ficha);
        expect(outro).not.toHaveBeenCalled();
    });

    it("sem inscrito, não faz nada", async () => {
        await expect(new AvisosInternos().avisar("fichaMudou", ficha)).resolves.toBeUndefined();
    });

    it("espera quem demora, e entrega o erro a quem avisou", async () => {
        const avisos = new AvisosInternos();
        const terminou = vi.fn();
        avisos.ouvir("fichaMudou", async () => {
            await Promise.resolve();
            terminou();
        });
        await avisos.avisar("fichaMudou", ficha);
        expect(terminou).toHaveBeenCalledOnce();

        avisos.ouvir("fichaMudou", () => Promise.reject(new Error("falhou")));
        await expect(avisos.avisar("fichaMudou", ficha)).rejects.toThrow("falhou");
    });
});
