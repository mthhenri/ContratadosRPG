---
name: regras-do-jogo
description: >
  Alterar ou investigar fórmula, cálculo ou regra do jogo, na 4.1.x ou na 5.0.0: atributo, teste,
  dano, defesa, resistência, vida, energia, sanidade, lesão, condição, iniciativa, nível, patente,
  maestria, habilidade, fragmento, amplificador, item, preço, Civil, classe, criatura, NPC ou Bando.
  Use também quando "o valor está errado na tela X", ao copiar um livro novo, e ao tirar ou renomear
  campo ou código da ficha.
---

# Regras do jogo — livro, motor e quem consome

> A regra vive no livro; `docs/core/` é a cópia que se lê aqui. A arquitetura está em
> `SYSTEM.SPEC.md` §1.1 e §6.6, e em `CONVENTIONS.md` ("Motor de Regras"). Em conflito, o documento
> vence: a skill só diz o caminho, não repete regra nem fórmula.

## 0. Qual versão

Há dois jogos no repositório, sem código em comum. Se o pedido não disser qual, **pergunte**.
Consertar um não conserta o outro: se o mesmo erro está nos dois, diga.

| | 4.1.x (`V4`) | 5.0.0 (`V5`) |
|---|---|---|
| Livro | `sistema-v4.1.5.md`, `guia_de_mestre-v4.2.0.md` | `sistema-v5.0.0.md` |
| O texto muda | na Oficina das Regras do site; depois `npm run regras:exportar` | na Oficina do Contratados 5, e é copiado de lá; depois `npm run regras:textos-v5` |
| Motor | `shared/src/motores/v4/` (`shared/regras/<área>`) | `shared/src/motores/v5/` |
| Site | `frontend/` | `frontend-v5/` |

**Nunca edite `docs/core/` à mão** (`repo:verificar` acusa). Quem muda a regra é o autor, na Oficina.

Exportar só atualiza `docs/core/` e as condições do site: tabelas e preços (`*.dados.ts`) se mudam à
mão. E o `regras:exportar` lê o banco **local**: se a publicação foi no site no ar, traga-a antes
(`docs/DEVELOPMENT.md`, "Trazer a publicação atual dos livros"), senão você exporta o livro velho.

O **Guia de Mestre da 5.0.0 não tem cópia** no repositório. Para criatura, NPC e Bando, as tabelas
que os testes conferem estão em `motores/v5/_livro/guia.ts`; o que não estiver ali, pergunte.

## 1. Antes de editar

1. Leia a seção do livro **antes** do código. Código diferente do livro: muda o código e o teste.
   Livro ambíguo ou que parece errado: pergunte, não escolha.
2. Ache o motor (abaixo) e confira os arquivos, não só o nome da pasta.
3. Liste quem consome o resultado (§3).

### Motor da 4.1.x

| Assunto | Pasta em `motores/v4/` |
|---|---|
| Agente: atributos, saúde, defesa, dano, inventário, habilidades, progressão | `agente/` |
| Loja, carrinho, modificações, amplificadores, venda, fragmentos | `compras/` |
| Ameaças: criatura · NPC | `criatura/` · `npc/` |
| Tabelas de progressão, Civil e patentes | `dados/` · `patente/` |
| Descanso · DT · cena | `descanso/` · `dt/` · `cena/` |
| Ordem, condições e dano recebido no combate | `encontro/` |
| Personalidade, origem, formação, Experimento | `identidade/` |
| Entrada de novo agente · dados e rolagem | `novo-agente/` · `rolagem/` |

### Motor da 5.0.0

Uma pasta por assunto. O mapa de arquivos está em `MEMORY.md`, "Contas da 5.0.0". Escreva no
[padrão do motor 5](../../../docs/specs/done/m12-18-motor-por-assunto/padrao-de-codigo.md), que não é
o do resto do código: um motor por assunto, nomes curtos em português sem "de/do/da", nada de `Dto`
dentro do motor e a fórmula em português acima da conta. Não usa `enums/` nem `dtos/` do shared.

## 2. Limites

- Só função pura e dado tipado: sem banco, API, tela, permissão ou estado. Aleatoriedade só na
  rolagem. (`v5/_livro/` lê arquivo porque é só de teste.)
- A service autoriza e orquestra, a tela mostra. Nenhuma das duas refaz a conta.
- Toda conta mudada ganha teste contra o livro, citando a seção.

## 3. Quem consome

Procure o nome da função, os campos de entrada e o campo gravado. Além das telas:

- **Nas duas:** `shared/src/motores/motor.ts`, o seletor por onde a API resume ficha e conduz combate.
- **Cartões, nas duas:** `FichaService.paraResumoPublico` (e `…PeloMotor`) e a lista de campanhas
  (`campanha.repository.ts` entrega a Vida atual crua; `campanha.service.ts` recalcula só a máxima).
- **4.1.x:** ficha, Inventário, loja,
  `features/encontro/mappers/encontro-combatente.mapper.ts` e o combate.
- **5.0.0:** `backend/src/features/ficha-agente/`, os serviços `*-agente.ts` de
  `frontend-v5/src/app/modules/ficha/` e as telas de campanha e combate.
- **Entre as duas:** `motores/trazer-ficha.ts` (copia ficha da 4.1.4) e `ler-ficha-antiga.ts`.

Estado gravado, modificação de equipamento, Maestria, Civil, progressão, formato da ficha ou livro
copiado: leia [`references/armadilhas.md`](references/armadilhas.md).

## 4. Fecho

- [ ] Versão, livro e seção citados; divergência resolvida a favor do livro.
- [ ] Conta só no motor, sem cópia em tela, service ou mapper.
- [ ] `npm run test --workspace=shared` passou; depois, `npm run build --workspace=shared`, senão o
  backend continua com a conta velha.
- [ ] Consumidores listados e conferidos.
