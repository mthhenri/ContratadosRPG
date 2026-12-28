# Padrão de código do motor 5

O motor é a parte mais importante do site. Ele precisa atender o sistema e também quem lê o código.

## Decidido pelo autor (28/12/2026)

1. **Um motor por assunto**, com objetivo claro. O de atributos calcula atributos, e só isso.
2. **Tudo em português.** A regra de negócio é em português. Só as palavras da linguagem ficam em inglês.
3. **O nome diz o que faz, é curto e não leva "de", "do" ou "da".** Bons: `calcularDados`, `contarPontosUsados`,
   `calcularPontosDisponiveis`. Ruins: `MotorDeAtributos`, `juntarPartesDoMesmoTipo`.
4. **Sem abreviação que não faz sentido e sem função "só porque sim".**
5. **Código com respiro.** Nada grudado: linha em branco entre os blocos, e um comentário onde o passo pede.
6. **`/** */` só documenta método ou função.** Todo o resto usa `//`: classe, interface, campo, constante e passo.
7. **O sistema responde ao motor, e não o contrário.** O motor não importa banco, API nem tela.

```ts
/** Dados do teste = 1 + atributo ÷ 2. De 0 para baixo, é o próprio atributo. */
calcularDados(atributo: AtributoEnum): number {
    const valor = this.calcularValor(atributo).total;

    if (valor < 1) return valor;

    return 1 + Math.floor(valor / 2);
}
```

## Sugestão, à espera do autor

A amostra segue estes pontos, mas ele ainda não falou deles.

1. Função é verbo e assunto, com até três palavras. Classe diz o que faz: `CalculadorAtributos`, `LeitorExpressao`.
2. Sem `Dto` nos nomes de dentro do motor. Hoje as [convenções](../../../CONVENTIONS.md) pedem `Dto` em todo formato de dados.
3. Em cima de cada conta, a fórmula em português. Em cima de cada classe, o capítulo do livro.
4. Uma função existe se der nome a um passo da regra ou se for usada em mais de um lugar.
5. Interface serve para dizer o que entra e o que sai, ou quando mais de uma classe a cumpre.
6. Tabelas e contas de uma linha continuam sem classe.

Um custo do item 6 do decidido: o editor só mostra ao passar o mouse o comentário `/** */`. Campo e classe com `//` não
aparecem ali.
