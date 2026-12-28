# m12-11-classes-e-habilidades.spec.md

> Task 11/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 16 do
> plano. Aprovada pelo autor em 28/12/2026, junto com as outras até a m12-15.

## Objetivo

Escrever o que a classe, as habilidades, a Maestria, a Personalidade e a Origem mudam nas contas da 5.0.0. Nenhuma
tela muda, e nada usa estas contas ainda.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela.

1. **Classes (`classes/`).** Arquétipos e Experimentos, com classe de origem e atributos bônus.
2. **Habilidades (`habilidades/`).** O catálogo com custo e momento, quem pode ter cada uma, a conferência Nível a
   Nível com as trocas, os números que a ficha mostra, os bônus das passivas e dos efeitos temporários, e o que
   cada uma muda num ataque.
3. **Maestrias (`maestrias/`).** As trinta, com o atributo, e a exigência de 6 pontos.
4. **Identidade (`identidade/`).** Personalidade, Fortificação, Área e Cicatriz.

## Critérios de Aceite

1. Nome, custo, momento e lista de cada habilidade iguais aos do livro, por teste que lê o livro. O mesmo para as
   Maestrias e os atributos bônus.
2. O Tanque dá a mesma Vida em qualquer momento em que for pego.
3. As trocas de melhoria valem num sentido só.
4. Testes, lint e build do `shared`.

## Fora de Escopo

- Cura com item medicinal e as habilidades que a mudam (m12-13).
- O texto das habilidades, que a tela lê do livro (M13), e o que elas fazem na narrativa.
- Peculiaridade, escrita por mesa.

## Dependências

- [`m12-10-dano-e-equipamento`](../done/m12-10-dano-e-equipamento.spec.md).
