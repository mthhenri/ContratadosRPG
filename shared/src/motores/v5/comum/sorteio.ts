/** O dado que o site rola. É o único sorteio do motor: o resto recebe o resultado pronto. */
export function sortearDado(faces: number): number {
    return Math.floor(Math.random() * faces) + 1;
}
