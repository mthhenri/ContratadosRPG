import type { UsuarioSessaoDto } from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum, UsuarioSituacaoEnum } from "@contratados-rpg/shared/enums";
import { describe, expect, it } from "vitest";
import { arrumarSql, criarConexaoFalsa } from "../../core/generico/conexao-falsa-spec";
import { UsuarioRepository } from "./usuario.repository";

/* O que é da genérica, como a página e a ordem, está no generico.spec.ts. */

describe("UsuarioRepository", () => {
    const tipo = "JOIN tipo_usuario ON tipo_usuario.id = usuario.tipo_usuario_id " +
        "AND tipo_usuario.is_deleted = false";

    function criar(respostas?: unknown[][]) {
        const { conexao, consultas } = criarConexaoFalsa(respostas);
        return { usuarioRepository: new UsuarioRepository(conexao), consultas };
    }

    it("lista com filtros combinados, uma página de cada vez", async () => {
        const { usuarioRepository, consultas } = criar([[{ total: "11" }], [{ id: 7 }]]);

        const pagina = await usuarioRepository.listar({
            login: "zero", nome: "Agente", tipo: TipoUsuarioEnum.ADMIN,
            situacao: UsuarioSituacaoEnum.EXCLUIDOS, ordenarPor: "login", pagina: 2, itensPorPagina: 10,
        });

        const filtro = `${tipo} where usuario.is_deleted = true and usuario.login ILIKE '%zero%' ` +
            "and usuario.nome ILIKE '%Agente%' and tipo_usuario.codigo = 'ADMIN'";
        expect(arrumarSql(consultas[0])).toContain(filtro);
        expect(arrumarSql(consultas[1])).toContain(filtro);
        expect(consultas[1]).toContain("order by usuario.login ASC");
        expect(consultas[1]).toMatch(/limit 10 offset 10$/);
        expect(pagina).toMatchObject({ itens: [{ id: 7 }], totalItens: 11, paginaAtual: 2, totalPaginas: 2 });
    });

    it("lista só as contas ativas quando ninguém diz a situação, e nunca a senha", async () => {
        const { usuarioRepository, consultas } = criar();
        await usuarioRepository.listar({});

        expect(consultas[0]).toContain("usuario.is_deleted = false");
        expect(consultas[0]).not.toContain("senha");
    });

    it("procura a busca no login e no nome ao mesmo tempo", async () => {
        const { usuarioRepository, consultas } = criar();
        const dto = { busca: "ana", situacao: UsuarioSituacaoEnum.TODOS };
        await usuarioRepository.listar(dto);

        expect(consultas[0]).toContain("(usuario.login ILIKE '%ana%' OR usuario.nome ILIKE '%ana%')");
        expect(consultas[0]).not.toMatch(/ usuario\.is_deleted = /);
    });

    it("não põe no SQL a ordem que veio de fora", async () => {
        const { usuarioRepository, consultas } = criar();
        await usuarioRepository.listar({
            ordenarPor: "senha; DROP TABLE usuario", direcao: "DESC; DROP TABLE usuario" as "DESC",
        });

        expect(consultas[0]).toMatch(/order by usuario\.nome ASC$/);
    });

    it("cria a conta com o id do tipo ativo", async () => {
        const { usuarioRepository, consultas } = criar();
        await usuarioRepository.criar({
            login: "agente.novo", senha: "hash", nome: "Agente Novo",
            tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 1,
        });

        expect(consultas[0]).toContain(
            `(select "id" from "tipo_usuario" where "codigo" = 'NORMAL' and is_deleted = false)`,
        );
    });

    it("recupera pelo login exato", async () => {
        const { usuarioRepository, consultas } = criar([[]]);

        expect(await usuarioRepository.recuperar({ login: "agente.zero" })).toBeNull();
        expect(consultas[0]).toContain("usuario.login = 'agente.zero'");
    });

    it("recupera a sessão até da conta excluída, para a segurança poder recusar", async () => {
        const { usuarioRepository, consultas } = criar();
        await usuarioRepository.recuperar<UsuarioSessaoDto>({ id: 7, situacao: UsuarioSituacaoEnum.TODOS });

        expect(consultas[0]).toContain(`usuario.is_deleted AS "isDeleted"`);
        expect(consultas[0]).toContain(`usuario.token_versao AS "tokenVersao"`);
        expect(consultas[0]).not.toMatch(/ usuario\.is_deleted = /);
    });

    it("desconecta a conta somando um na versão do token", async () => {
        const { usuarioRepository, consultas } = criar();
        await usuarioRepository.revogarTokens({ id: 7 });

        expect(consultas).toEqual([
            `update "usuario" set "token_versao" = "token_versao" + 1 where "id" = 7`,
        ]);
    });
});
