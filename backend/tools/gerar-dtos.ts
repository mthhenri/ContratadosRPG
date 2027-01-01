import { readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";

const RAIZ = resolve(__dirname, "..", "..");
const DTOS = join(RAIZ, "shared", "src", "dtos");
const SAIDA = join(RAIZ, "backend", "src", "core", "generics", "generated-dtos.ts");

/** Lê os DTOs do `shared` e escreve os campos deles, para a genérica poder ler com o programa rodando. */
export function gerarDtos(): string {
    const arquivos = readdirSync(DTOS, { recursive: true, encoding: "utf8" })
        .filter((arquivo) => arquivo.endsWith(".ts") && !arquivo.endsWith(".spec.ts"))
        .sort()
        .map((arquivo) => join(DTOS, arquivo));
    const programa = ts.createProgram(arquivos, {
        strict: true, skipLibCheck: true,
        target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext,
    });
    const leitor = programa.getTypeChecker();
    const campos: string[] = [];

    for (const arquivo of arquivos) {
        for (const declaracao of programa.getSourceFile(arquivo)?.statements ?? []) {
            if (!ts.isInterfaceDeclaration(declaracao) || declaracao.typeParameters) continue;

            const nome = declaracao.name.text;
            const exportada = declaracao.modifiers?.some((modificador) => modificador.kind === ts.SyntaxKind.ExportKeyword);
            if (!nome.endsWith("Dto") || !exportada) continue;

            campos.push(`    ${nome}: ${JSON.stringify(lerCampos(leitor, leitor.getTypeAtLocation(declaracao), 1))},`);
        }
    }
    return [
        "// Gerado por backend/tools/gerar-dtos.ts a partir de shared/src/dtos. Não edite à mão.",
        "", "export const dtos = {", ...campos, "} as const;",
        "",
    ].join("\n");
}

/** `{ "nome": "string", "tipo?": ["ADMIN", "NORMAL"], "dono": { "nome": "string" } }` */
function lerCampos(leitor: ts.TypeChecker, tipo: ts.Type, niveis: number): Record<string, unknown> {
    return Object.fromEntries(leitor.getPropertiesOfType(tipo).map((campo) => {
        const opcional = campo.flags & ts.SymbolFlags.Optional ? "?" : "";
        return [campo.name + opcional, lerTipo(leitor, leitor.getTypeOfSymbol(campo), niveis)];
    }));
}

function lerTipo(leitor: ts.TypeChecker, tipo: ts.Type, niveis: number): unknown {
    const partes = (tipo.isUnion() ? tipo.types : [tipo]).filter((parte) => !(parte.flags & ts.TypeFlags.Undefined));
    const valores = partes.filter((parte) => !(parte.flags & ts.TypeFlags.Null));
    const nulo = valores.length < partes.length ? "|null" : "";

    if (valores.length > 0 && valores.every((parte) => parte.isStringLiteral())) {
        return [...valores.map((parte) => (parte).value), ...(nulo ? [null] : [])];
    }
    if (valores.every((parte) => parte.flags & ts.TypeFlags.StringLike)) return `string${nulo}`;
    if (valores.every((parte) => parte.flags & ts.TypeFlags.NumberLike)) return `number${nulo}`;
    if (valores.every((parte) => parte.flags & ts.TypeFlags.BooleanLike)) return `boolean${nulo}`;

    const [objeto] = valores;
    // Só abre o que é nosso. Data e arquivo são do JavaScript, e ficam como "object".
    const nosso = objeto?.symbol?.declarations?.[0].getSourceFile().fileName.includes("/shared/src/");
    const simples = valores.length === 1 && nosso && !leitor.isArrayType(objeto);
    // O que pode ser nulo não abre: o formato aberto não teria onde dizer que o "null" vale.
    return simples && niveis > 0 && !nulo ? lerCampos(leitor, objeto, niveis - 1) : `object${nulo}`;
}

if (process.argv[1]?.includes("gerar-dtos")) writeFileSync(SAIDA, gerarDtos());
