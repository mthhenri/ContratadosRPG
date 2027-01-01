import { OperacaoEnum } from "@contratados-rpg/shared/enums";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import type {
    UsuarioAdministrativoCriarDto, UsuarioCriadoDto, UsuarioCriarDto, UsuarioExcluirDto,
    UsuarioListarDto, UsuarioRecuperarDto,
} from "@contratados-rpg/shared/dtos/usuario";
import type { FichaInternoAlterarDto } from "@contratados-rpg/shared/dtos/ficha";
import { describe, expect, it } from "vitest";
import { vite as dtoTipo } from "../../../tools/dto-type.js";
import { gerarDtos } from "../../../tools/gerar-dtos";
import { FichaAcessoRepository } from "../../features/ficha/repositories/ficha-acesso.repository";
import { UsuarioRepository } from "../../features/usuario/repositories/usuario.repository";
import { arrumarSql, criarConexaoFalsa } from "./fake-connection-spec";
import { criarEntidade, dto } from "./entity";
import { validarEstrutura } from "./structure";
import { GenericRepository } from "./generic.repository";
import { GenericService } from "./generic.service";

/* Confere se o código segue o `generics.md`. Se falhar, mude o código, não o texto. */

const ler = (arquivo: string): string =>
    readFileSync(join(__dirname, arquivo), "utf8").replace(/\r\n/g, "\n");
const TEXTO = ler("generics.md");
const CODIGO: Record<string, string> = {
    service: ler("generic.service.ts"),
    repository: ler("generic.repository.ts"),
};

/** O texto de cada seção `##`, pelo título. */
const SECOES = new Map(TEXTO.split(/^## /m).slice(1).map((secao) => {
    const fim = secao.indexOf("\n");
    return [secao.slice(0, fim).trim(), secao.slice(fim)];
}));
const METODOS = [...SECOES.keys()].filter((titulo) => /^(service|repository)\./.test(titulo));

/** Uma chamada da genérica, ou o aviso que ela passa adiante sem chamar. */
const PASSO = /this\.(?:((?:repository\.)?\w+)\(|(\w+Concluido)\b)/g;

/** Os passos que o método chama, na ordem. */
function passosNoCodigo(titulo: string): string[] {
    const [camada, metodo] = titulo.split(".");
    const codigo = CODIGO[camada];
    const declaracao = [...codigo.matchAll(new RegExp(`^ {4}async ${metodo}\\b`, "gm"))].at(-1)!;
    const corpo = codigo.slice(declaracao.index, codigo.indexOf("\n    }\n", declaracao.index));

    // De dentro para fora: em `traduzir(separar(x))`, quem roda primeiro é o separar.
    const linhas = corpo.split("\n").map((linha) => [...linha.matchAll(PASSO)].map(([, chamado, aviso]) => chamado ?? aviso).reverse());
    return linhas.flat().filter((nome) => !["tabela", "avisar"].includes(nome));
}

const { conexao, consultas } = criarConexaoFalsa();
const arrumar = (sql: string): string => arrumarSql(sql).toLowerCase();

const REPOSITORIOS = {
    acessos: new FichaAcessoRepository(conexao),
    usuarios: new UsuarioRepository(conexao),
};

async function executar(chamada: string): Promise<string[]> {
    consultas.length = 0;
    const codigo = dtoTipo.transform(chamada, "exemplo.ts") ?? chamada;
    await runInNewContext(codigo.replace(/<\w+>/, ""), REPOSITORIOS);
    return consultas.map(arrumar);
}

describe("o código segue o generics.md", () => {
    it.each(METODOS)("%s faz os passos do texto, na mesma ordem", (titulo) => {
        const escritos = [...SECOES.get(titulo)!.matchAll(/^\d+\. \*\*([\w.]+)\*\*/gm)].map(([, nome]) => nome);
        expect(escritos.length).toBeGreaterThan(0);
        expect(passosNoCodigo(titulo)).toEqual(escritos);
    });

    const exemplos = [...TEXTO.matchAll(/```ts\n([^`]*)\n```\n```sql\n([^`]*)\n```/g)];
    it.each(exemplos.map(([, chamada, sql]) => [chamada, sql]))("exemplo: %s", async (chamada, sql) => {
        expect(await executar(chamada)).toEqual(sql.split(/;\s*\n/).map(arrumar));
    });

    const recusas = [...TEXTO.matchAll(/^\| `(\w+\.\w+\(.*\))` \| (.+?) \|$/gm)];
    it.each(recusas.map(([, chamada, recusa]) => [chamada, recusa]))("recusa: %s", async (chamada, recusa) => {
        const erro = await executar(chamada).catch((recebido: Error & { response?: { mensagem: string } }) => recebido);
        expect(erro).toBeInstanceOf(Error);
        expect((erro as { response?: { mensagem: string } }).response?.mensagem ?? (erro as Error).message).toBe(recusa);
    });
});

/* Uma service pequena, que anota o que chega em cada espaço. */
const CONTA = criarEntidade({
    tabela: "usuario",
    nome: "Conta",
    ordem: "nome",
    campos: { id: "id", login: "login", senha: "senha", nome: "nome", tipo: "tipo_usuario.codigo" },
    entradas: {
        [OperacaoEnum.LISTAR]: [dto<UsuarioListarDto>()],
        [OperacaoEnum.RECUPERAR]: [dto<UsuarioRecuperarDto>()],
        [OperacaoEnum.CRIAR]: [dto<UsuarioCriarDto>(), dto<UsuarioAdministrativoCriarDto>()],
        [OperacaoEnum.EXCLUIR]: [dto<UsuarioExcluirDto>()],
    },
    saidas: {
        [OperacaoEnum.LISTAR]: dto<UsuarioCriadoDto>(),
        [OperacaoEnum.RECUPERAR]: dto<UsuarioCriadoDto>(),
        [OperacaoEnum.CRIAR]: dto<UsuarioCriadoDto>(),
    },
});

class ContaService extends GenericService<typeof CONTA> {
    readonly anotado: unknown[] = [];

    constructor(private readonly recusar = false) {
        super(new (class extends GenericRepository<typeof CONTA> {})(conexao, CONTA));
    }

    protected override criarCustom(dto: object) {
        this.anotado.push(dto);
        return dto;
    }

    protected override excluirCustom() {
        if (this.recusar) throw new Error("não pode");
    }

    protected override criarConcluido() {
        this.anotado.push(consultas.at(-1));
    }

    protected override excluirConcluido() {
        this.anotado.push("avisou");
    }
}

describe("a service", () => {
    const conta = { login: "ana", senha: "x", nome: "Ana", tipo: "ADMIN" as never };

    it("usa o DTO que está entre < >", async () => {
        const service = new ContaService();
        await service.criar<UsuarioCriarDto>(conta, null);
        await service.criar<UsuarioAdministrativoCriarDto>(conta, null);
        expect(service.anotado[0]).toEqual({ login: "ana", senha: "x", nome: "Ana" });
        expect(service.anotado[2]).toEqual(conta);
    });

    it("não compila nem roda com DTO errado, sem dizer qual, ou sem a operação na entidade", async () => {
        const service = new ContaService();
        // @ts-expect-error: o UsuarioExcluirDto não está nas entradas do criar.
        await expect(service.criar<UsuarioExcluirDto>(conta, null)).rejects.toThrow("não aceita UsuarioExcluirDto");
        // @ts-expect-error: o criar aceita dois DTOs, e aqui ninguém disse qual.
        await expect(service.criar(conta, null)).rejects.toThrow("chamada sem DTO");
        // @ts-expect-error: a entidade não tem alterar.
        await expect(service.alterar({ id: 1 }, null)).rejects.toThrow("chamada sem DTO");
        // @ts-expect-error: o nome em texto não serve.
        await expect(service.criar(conta, null, "UsuarioCriadoDto")).rejects.toThrow("não aceita UsuarioCriadoDto");
        // @ts-expect-error: o DTO escolhido pede o tipo.
        await expect(service.criar<UsuarioAdministrativoCriarDto>({ login: "a", senha: "b", nome: "c" }, null)).rejects.toMatchObject({ response: { mensagem: "Dados inválidos" } });
    });

    it("só avisa depois que tudo ficou gravado", async () => {
        const service = new ContaService();
        await service.criar<UsuarioCriarDto>(conta, null);
        expect(service.anotado[1]).toMatch(/^commit/i);
    });

    it("não grava nem avisa se a regra recusar", async () => {
        const service = new ContaService(true);
        consultas.length = 0;
        await expect(service.excluir({ id: 1 }, null)).rejects.toThrow("não pode");
        expect(service.anotado).toEqual([]);
        expect(consultas.join()).not.toMatch(/update/i);
    });
});

describe("o tipo entre < >", () => {
    it("vira o nome do DTO na hora de compilar", () => {
        const codigo = "service.criar<UsuarioCriarDto, UsuarioCriadoDto>(dto, null);\nnew ReadQuery<UsuarioListarDto>();";
        expect(dtoTipo.transform(codigo, "exemplo.ts")).toBe(
            "service.criar<UsuarioCriarDto, UsuarioCriadoDto>(dto, null, \"UsuarioCriarDto\", \"UsuarioCriadoDto\");\n" +
            "new ReadQuery<UsuarioListarDto>( \"UsuarioListarDto\");",
        );
    });

    it("aceita a vírgula no fim da chamada", () => {
        const codigo = "service.criar<UsuarioCriarDto>(\n    dto, null,\n);";
        expect(dtoTipo.transform(codigo, "exemplo.ts")).toBe(
            "service.criar<UsuarioCriarDto>(\n    dto, null, \"UsuarioCriarDto\"\n);",
        );
    });

    it("não mexe no que não é da genérica", () => {
        expect(dtoTipo.transform("this.executarConsulta<UsuarioCriadoDto>(sql);", "exemplo.ts")).toBe("this.executarConsulta<UsuarioCriadoDto>(sql);");
    });

    it("recusa o que não é um DTO pelo nome", () => {
        const compilar = () => dtoTipo.transform("service.criar<Array<UsuarioCriarDto>>(dto, null);", "exemplo.ts");
        expect(compilar).toThrow("pede um DTO pelo nome");
    });
});

describe("a estrutura", () => {
    it("diz todos os campos errados de uma vez", () => {
        const erro = (): unknown => validarEstrutura<UsuarioAdministrativoCriarDto>({ senha: 5, nome: "Ana", tipo: "REI" } as never);
        expect(erro).toThrow(expect.objectContaining({
            response: { mensagem: "Dados inválidos", erros: ["login: obrigatório", "senha: formato inválido", "tipo: formato inválido"] },
        }));
    });

    it("descarta o que não está no DTO", () => {
        expect(validarEstrutura<UsuarioRecuperarDto>({ id: 7, tipo: "ADMIN" } as never)).toEqual({ id: 7 });
    });

    it("aceita null no campo de objeto que pode ser nulo, e recusa no que não pode", () => {
        const ficha = { id: 1, nome: "Ana", imagemFoco: null, dados: {} };

        expect(validarEstrutura<FichaInternoAlterarDto>(ficha as never)).toEqual(ficha);
        expect(() => validarEstrutura<FichaInternoAlterarDto>({ id: 1, nome: "Ana", dados: null } as never)).toThrow();
    });

    it("lê os DTOs como eles estão hoje", () => {
        expect(ler("generated-dtos.ts")).toBe(gerarDtos());
    }, 30_000);
});
