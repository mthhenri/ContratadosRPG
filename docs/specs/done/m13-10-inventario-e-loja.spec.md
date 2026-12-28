# m13-10-inventario-e-loja.spec.md

> Task 10 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 28 do plano.

## Objetivo

O agente compra, usa, modifica, gasta, conserta e vende os seus itens na ficha, e cada um mostra o que faz nas contas
dele.

## Entregáveis

1. **Aba Inventário:** peso carregado e máximo, dinheiro, limites da Patente e a lista de itens, separada entre o que
   está em uso e o que está guardado.
2. **Cada item** mostra peso, dano ou bônus já calculados, que abrem a conta, as modificações e o texto do livro.
3. **Usar e guardar** com um toque. A munição entra numa arma. Mais de um no mesmo lugar, mãos demais e Pochete cheia
   avisam.
4. **Gastar:** um consumível por vez; a munição, por cena, e o dobro num par; o Lockpick, por uso.
5. **Loja:** todos os itens do livro, por categoria e busca, com o preço, o peso e os números deste agente. Paga com o
   dinheiro, entra como equipamento inicial ou entra sem pagar.
6. **Modificações:** pôr, subir e tirar empilhamentos, com a conta do preço. O que bloqueia e o que passa da Patente
   avisa e não proíbe. Em campo, mostra a DT e as tentativas.
7. **Vender, tirar e consertar**, com a conta do valor.
8. **Fim da missão e queda de Patente:** entregar o que passa do limite, ou ficar com o item e perder 1 de Prestígio.
9. **Item da mesa:** nome, texto, peso, custo, bônus na ficha e ataque.
10. **No motor:** os textos dos itens e das modificações, tirados do livro; os números de um item; o preço de uma troca
    de modificações; e o gasto de uso.

## Critérios de Aceite

1. Todo item da loja pode ser posto, e o texto dele e das modificações é igual ao do livro. Um teste acusa a diferença.
2. Comprar desconta o preço. Sem dinheiro ou acima do peso, a loja avisa e deixa comprar.
3. A troca de modificações cobra só o que entrou. Tirar não devolve nada, a não ser no fim da missão (75%) ou na queda
   de Patente (metade).
4. Pôr o Akimbo depois das outras modificações custa o mesmo que pôr antes.
5. Um item em uso muda os números da ficha na hora. Guardado, Quebrado ou acabado, não muda.
6. A munição desconta cena a cena, com a Munição Extra. No fim da última, sai do inventário.
7. A venda é a metade do preço, e um quarto num item que ficou acima da Patente. Quebrado e equipamento inicial antes do
   Operador avisam.
8. Mexer em dois itens ao mesmo tempo, em duas telas, guarda os dois.
9. Quem só visualiza vê e não muda. Funciona por teclado e nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Fragmentos e Amplificadores, e o item Forjado: m13-11.
- Rolar o ataque e a cura, o efeito de um item tomado, montar um Explosivo e o teste de Reparo: m13-12.
- Inventário do esquadrão: M15.

## Decisões de implementação

- **Análogo visual:** a aba Inventário e a janela "Adicionar itens" da ficha 4.1.4.
- **Campos novos num item gravado:** `apelido`, `gastos` (cenas ou usos já gastos da unidade aberta), `inicial` e
  `irregular` (ficou acima da Patente).
- **Empilha na mesma linha** só o que é igual: Explosivos, Munições, Operacionais e Medicinais sem modificação, fora de
  uso e sem gasto.
- **O livro não diz quanto vale uma munição já começada.** A venda usa o preço cheio dela, e a mesa decide.
- **O preço das modificações é uma conta só.** O Akimbo posto depois cobra a diferença das que já estavam no item.

## Dependências

- [`m13-08`](../done/m13-08-ficha-principal.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Lista longa demais no celular | Texto recolhido, modificações numa linha e ações em ícones |
| Preço cobrado duas vezes | A compra e a troca vão num envio só, com o dinheiro e o item juntos |
