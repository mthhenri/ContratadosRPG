# Amostra

Quatro motores no jeito que o autor gostou, já com o espaçamento e os comentários que ele pediu depois.

| Arquivo | Objetivo |
| --- | --- |
| `calculador-atributos.ts` | Quanto vale cada atributo, os dados e os pontos |
| `leitor-expressao.ts` | Lê `2d6 + FOR*2` e devolve os passos, sem rolar |
| `calculador-defesa.ts` | A Defesa e as três reações |
| `calculador-dano.ts` | O que passa de um golpe |
| `base-agente.ts` | O que a Defesa consulta do agente |
| `amostra.spec.ts` | Compara atributos, Defesa e dano com o motor de hoje |

Aqui os `import` aparecem com erro no editor. Para abrir e testar de verdade, copie os `.ts` para
`shared/src/motores/v5/_amostra/` e rode, dentro de `shared/`, `npx vitest run src/motores/v5/_amostra`. Apague a cópia
antes do commit.
