import { vi } from "vitest";

/** Faz os próximos dados caírem nestes valores, na ordem. Cada um diz o valor e as faces. */
export function marcarDados(...dados: readonly (readonly [valor: number, faces: number])[]): void {
  const sorteio = vi.spyOn(Math, "random");
  for (const [valor, faces] of dados) sorteio.mockReturnValueOnce((valor - 0.5) / faces);
}
