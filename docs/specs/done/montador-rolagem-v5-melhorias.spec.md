# montador-rolagem-v5-melhorias.spec.md

> Task solta. O autor pediu para melhorar o
> [montador de rolagem](../done/montador-rolagem-v5.spec.md), viu três desenhos e escolheu o
> **A · Fita** em 2027-01-01.

## Objetivo

Um montador em que o que se soma fica sempre à vista, sem rolar dentro da janela num notebook.

## Entregáveis

O desenho está em [mockup](montador-rolagem-v5-melhorias/mockup/index.html), opção A. No site:

1. **Fita.** Em Dano e Livre, a fórmula aparece como peças, cada uma com a faixa da cor do tipo de dano.
   Tocar numa peça escolhe a peça.
2. **Gaveta.** Embaixo, só as opções da peça escolhida: quantidade, somar ou subtrair, explodir,
   remover, tipo e subtipo de dano, quais dados ficam, conta e crítico.
3. **Bandeja presa.** Os sete dados, os dez atributos, Nível, Número e Conta ficam sempre embaixo. No
   telefone os atributos abrem pelo botão "+ Atributo".
4. **Teste.** O atributo é escolhido numa grade, no lugar da lista que abre.
5. **Leitura.** A faixa da rolagem vira o resultado depois de rolar. A frase por extenso sai.
6. **Rodapé.** Desfazer, Limpar, Salvar e Rolar. "Salvar" abre a linha do nome; numa combinação aberta
   da lista, ela já vem aberta.
7. **Texto.** O desenho não tinha o campo da fórmula escrita. Ele continua existindo atrás de um botão
   ao lado da fita, e aparece sozinho quando a fórmula não pode ser lida.

## Critérios de Aceite

- A 1366×768, a janela mostra a bandeja e o rodapé sem rolar, e a peça escolhida se ajusta ali.
- A 360×800 não há rolagem horizontal, e os controles têm alvo de toque.
- Nada do que o montador fazia se perde: digitar, conta, repetir, manter maiores ou menores, explodir,
  subtipo, crítico, Nível no teste, Desfazer, Guia, maximizar e redimensionar.

## Fora de Escopo

- Mudar o motor de rolagem, o cartão Rolar e o site da 4.1.4.
- Ampliar primitivo de `shared/ui`.

## Dependências

[montador-rolagem-v5](../done/montador-rolagem-v5.spec.md).
