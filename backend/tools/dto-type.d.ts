import type { SourceFile, TransformerFactory } from "typescript";

export function before(): TransformerFactory<SourceFile>;

export const vite: {
    readonly name: string;
    readonly enforce: "pre";
    transform(codigo: string, caminho: string): string | null;
};
