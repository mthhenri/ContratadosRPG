/**
 * Cor livre do acontecimento do calendário (spec `calendario-campanha-mundo`): `#rrggbb` em
 * minúsculas, e o texto sobre a faixa escolhido por luminância para manter 4,5:1 (WCAG AA).
 */

export const CALENDARIO_COR_FORMATO = /^#[0-9a-f]{6}$/;
export const CALENDARIO_TEXTO_ESCURO = "#1a1e24";
export const CALENDARIO_TEXTO_CLARO = "#e5e7eb";
export const CALENDARIO_CONTRASTE_MINIMO = 4.5;

export function validarCalendarioCor(cor: string): boolean {
    return typeof cor === "string" && CALENDARIO_COR_FORMATO.test(cor);
}

/** Aceita `#RRGGBB` em qualquer caixa e devolve minúsculas; `null` se fora do formato. */
export function normalizarCalendarioCor(cor: string): string | null {
    if (typeof cor !== "string") {
        return null;
    }
    const minuscula = cor.trim().toLowerCase();
    return CALENDARIO_COR_FORMATO.test(minuscula) ? minuscula : null;
}

function canaisRgb(cor: string): [number, number, number] {
    return [Number.parseInt(cor.slice(1, 3), 16), Number.parseInt(cor.slice(3, 5), 16), Number.parseInt(cor.slice(5, 7), 16)];
}

export function luminanciaRelativaCalendario(cor: string): number {
    const [vermelho, verde, azul] = canaisRgb(cor).map((valor) => {
        const proporcao = valor / 255;
        return proporcao <= 0.03928 ? proporcao / 12.92 : ((proporcao + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * vermelho + 0.7152 * verde + 0.0722 * azul;
}

export function razaoContrasteCalendario(corA: string, corB: string): number {
    const luminanciaA = luminanciaRelativaCalendario(corA);
    const luminanciaB = luminanciaRelativaCalendario(corB);
    return (Math.max(luminanciaA, luminanciaB) + 0.05) / (Math.min(luminanciaA, luminanciaB) + 0.05);
}

/**
 * Texto sobre a faixa da cor dada. Prefere o tom escuro ou claro do tema (o de maior contraste);
 * se nenhum deles alcança 4,5:1 (cores de meio-tom), cai em preto ou branco puro, que sempre
 * alcançam — por isso a promessa de 4,5:1 vale para qualquer `#rrggbb`.
 */
export function corTextoSobreFaixaCalendario(cor: string): string {
    const contrasteEscuro = razaoContrasteCalendario(cor, CALENDARIO_TEXTO_ESCURO);
    const contrasteClaro = razaoContrasteCalendario(cor, CALENDARIO_TEXTO_CLARO);
    const melhorDoTema = contrasteEscuro >= contrasteClaro ? CALENDARIO_TEXTO_ESCURO : CALENDARIO_TEXTO_CLARO;
    if (Math.max(contrasteEscuro, contrasteClaro) >= CALENDARIO_CONTRASTE_MINIMO) {
        return melhorDoTema;
    }
    return razaoContrasteCalendario(cor, "#000000") >= razaoContrasteCalendario(cor, "#ffffff") ? "#000000" : "#ffffff";
}
