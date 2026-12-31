---
name: padrao-codigo
description: >
  Escrever ou revisar código do ContratadosRPG. Use antes de criar ou mudar controller, service,
  repository, entidade, módulo, pasta ou arquivo, ao dar nome a método, variável, classe ou enum, ao
  passar uma feature para a genérica, ao refatorar, e quando o pedido disser "padrão", "do jeito do
  projeto" ou "o lint reclamou".
---

# Padrão de código — como se escreve aqui

> A regra vive em `backend/PADRAO.md` (como escrever), `backend/src/core/generics/generics.md` (o que
> a genérica faz) e `docs/CONVENTIONS.md`; `docs/SYSTEM.SPEC.md` vence todos. Esta skill só diz o que
> ler, em que ordem, e onde se erra.

## 1. Antes de escrever

| Vai mexer em | Leia |
|---|---|
| `backend/` | `backend/PADRAO.md` inteiro |
| feature que estende a genérica | também o `generics.md`, o método que for usar |
| `shared/` ou um site | `docs/CONVENTIONS.md`, a seção do assunto |
| DTO | skill `dto` |
| banco ou SQL | skill `sql-migrations` |
| aviso em tempo real | skill `tempo-real` |
| fórmula ou regra do jogo | skill `regras-do-jogo` |
| tela ou estilo | skill `design-fidelity` |
| algo usado em vários lugares | skill `gerenciamento-de-impacto` |
| conferir rodando | skill `verify` |

O padrão escrito ainda é só o da API. Nos sites valem os nomes e o `CONVENTIONS.md`: não leve para
lá uma regra do `PADRAO.md` sem o autor decidir.

Abra o código do `usuario` (`backend/src/features/usuario/`), o primeiro no padrão, antes de inventar
uma forma. O arquivo vizinho pode ainda ser do jeito antigo: copiar dele é o erro mais comum.

## 2. Nomes

- Peça técnica em inglês (`TransactionService`); verbo, negócio e jogo em português.
- O que é injetado tem o nome da classe: `usuarioRepository`.
- `alterar`, nunca `atualizar`. Sem abreviar e sem "de", "do", "por", "pela".

**Nome de método com DTO** (`CONVENTIONS.md`, "Métodos"): não se inventa, sai do DTO.

1. Tire `Dto` e `Web` (no nome antigo, também `Interno`): `UsuarioSenhaAlterarWebDto` →
   `UsuarioSenhaAlterar`.
2. Verbo do fim para o começo: `alterarUsuarioSenha`.
3. Na classe da própria entidade, tire a entidade: `alterarSenha`.

Do método para o DTO é o caminho inverso. Os seis da genérica (`listar`, `recuperar`, `criar`,
`alterar`, `excluir`, `reativar`) ficam só com o verbo, seja qual for o DTO: não crie
`recuperarLogin`. Se o nome que sai não descreve o que o método faz, o errado é o DTO.

## 3. Passar uma feature para o padrão

1. Veja o que já existe. Uma feature pode ter entidade, service ou repositório novos **fora do
   `*.module.ts`**: eles compilam e os testes passam sem nunca rodar.
2. Liste o que ela precisa que a genérica não faz (`generics.md`, "O que a genérica ainda não faz").
   Se faltar algo, ensine a genérica e escreva o passo lá, ou mantenha o repositório à mão.
3. Guarde as respostas e os avisos de hoje, numa cópia do banco, para comparar depois.
4. Reescreva e registre no módulo. Regra de negócio vai no `Custom` da operação, nunca em override do
   `criar` e companhia.
5. **Ponha a pasta na lista do padrão em `backend/eslint.config.mjs`.** Fora dela, o lint não cobra
   as regras do padrão e passa verde.
6. Compare: mesmos pedidos, mesmas respostas e mesmos avisos. Diferença é decisão do autor. Os
   testes `*-postgres.spec.ts` são pulados sem a variável `TESTAR_POSTGRES_…` de cada um.

## 4. Conferência

Passe o `backend/PADRAO.md` §7. O lint não vê comentário por bloco, nome, nem DTO de cada uso: isso é
leitura do diff.
