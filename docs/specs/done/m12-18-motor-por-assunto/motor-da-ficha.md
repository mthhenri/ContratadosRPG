# Motor da ficha

## O que o autor pediu (28/12/2026)

- O motor não é só de cálculos. Ele é o motor do sistema, e por isso também lida com a ficha.
- São duas partes: o **motor de cálculo** e o **motor da ficha**.
- O motor da ficha é um **preparador**. Ele recebe uma ficha e passa por mecanismos que veem se ela está no padrão
  desenhado, se cumpre os requisitos e o que precisa ser corrigido.
- Ele **não guarda a ficha**. Funciona igual se quem chamou vai gravar, só validar ou outra coisa.

## O que existia antes

A pasta `shared/src/motores/v5/gravacao/` misturava as duas coisas. Nada nela acessa o banco.

| Antes | O que faz | Destino |
| --- | --- | --- |
| `conferencia.ts`, `formato.ts` | Conferem a estrutura, campo por campo | Motor da ficha |
| `montar.ts` | Cria a ficha vazia, completa a que veio sem uma parte e a entrega às contas | Motor da ficha |
| `criacao/pendencias.ts` | Diz o que falta ou não fecha nas regras | Motor da ficha |
| `ajustes.ts` | Confere se um ajuste na mão aponta para um número que existe | Motor da ficha |
| `turno.ts`, `golpe.ts`, `uso.ts`, `passagem.ts` | O que um turno, um golpe, um uso ou um descanso muda na ficha | Motor do assunto de cada um, na parte 16: `combate/`, `cena/` e `recuperacao/` |
| `mudancas.ts`, `comparar.ts`, `envio.ts`, `privado.ts`, `registro.dtos.ts` | Mudança por partes, histórico e o que cada um pode ver | Fora do motor, quando a gravação for repensada |

**Uma diferença do que ele pediu:** `conferirFicha` para no primeiro problema de estrutura. O `PreparadorFicha` devolve
todos, com o lugar de cada um.

## Forma

Aprovada pelo autor em 28/12/2026 e escrita em `shared/src/motores/v5/preparador/`.

```ts
// Um ponto da ficha que precisa de correção.
export interface Problema {
    // Onde está, como "escolhas.atributos.VIGOR".
    readonly lugar: string;

    // O que corrigir, em português.
    readonly texto: string;

    // Estrutura: a ficha não está no formato. Regra: está no formato, mas não segue o livro.
    readonly tipo: "estrutura" | "regra";
}

// Recebe uma ficha qualquer e diz se ela está no padrão.
export class PreparadorFicha {
    /** Passa a ficha por todas as conferências. */
    preparar(ficha: unknown): FichaPreparada;
}
```

As duas etapas:

1. **Estrutura.** Completa o que veio faltando e confere cada campo. Com problema aqui, as contas não rodam.
2. **Regras.** Atributos, habilidades, itens, Fragmentos e identidade. Cada motor de cálculo confere o próprio assunto, e o
   preparador junta as respostas.

## Decisões do autor (28/12/2026)

1. **Problema de regra só avisa.** O Mestre pode abrir exceção. Só a ficha fora do formato é recusada.
2. **O motor só completa o que falta.** O campo ausente entra com o valor vazio. O resto ele aponta e não mexe.
