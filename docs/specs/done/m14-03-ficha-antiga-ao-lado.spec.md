# m14-03-ficha-antiga-ao-lado.spec.md

> Task 3 do milestone [`m14-migracao-de-ficha.spec.md`](../backlog/m14-migracao-de-ficha.spec.md), passo 38 do plano.

## Objetivo

Quem monta a cópia lê a ficha da 4.1.4 ao lado, vê o que ainda falta e sabe que aquela ficha é um teste.

## Entregáveis

1. **`motores/ler-ficha-antiga.ts`:** a função pura que escreve uma ficha da 4.1.4 em texto, em quatro partes: Agente,
   Habilidades, Inventário e História. O site novo não conhece as contas nem os catálogos da 4.1.4, então tudo chega pronto.
2. **`GET /ficha/agente/:id/original`:** a ficha de onde a cópia veio, como está agora, para quem edita a cópia.
3. **O painel, no computador:** uma coluna à direita da ficha, presa na altura da janela, que rola sozinha. Abre junto com a
   cópia, e a coluna de ações a fecha e abre.
4. **A folha, no celular e na tela dividida:** abre pelo botão "Ficha da 4.1.4", sempre à mão na barra de baixo. Fechar
   volta ao mesmo ponto da cópia, e abrir de novo volta ao mesmo ponto da ficha antiga.
5. **O selo "Cópia de teste"** no topo da ficha, com a data.
6. **O aviso do que falta:** quantas habilidades, a Peculiaridade do Experimento, a Personalidade e a Origem, com o caminho
   até a aba de cada uma. Some quando não falta nada.

## Critérios de Aceite

1. O painel mostra os mesmos números, nomes e textos que a tela da 4.1.4 mostra da mesma ficha.
2. Nada no painel se edita, e abri-lo não grava nada em ficha nenhuma.
3. A cópia pode ser editada com o painel aberto, sem sobreposição, em 1920×1080 e 1366×768.
4. Em 960×1080 e 360×800, a folha abre, fecha e devolve o mesmo ponto das duas fichas.
5. Só quem edita a cópia lê a original. Se ela foi apagada, o painel diz isso, e a cópia segue funcionando.
6. O selo e a data aparecem em toda cópia, e em nenhuma outra ficha 5.0.0.
7. O aviso conta certo a cada escolha, no Nível 0 e no 20, e some no fim. Ele não impede nada.
8. Uma cópia terminada dá os mesmos números de uma ficha igual criada do zero.

## Fora de Escopo

- Converter, comparar as duas fichas linha a linha, marcar o que já foi feito ou calcular devolução.
- Abrir a ficha antiga ao lado de uma ficha que não é cópia.

## Decisões de implementação

- **A leitura é da original de agora**, e não do dia em que a cópia nasceu: é o que a pessoa vê se abrir a 4.1.4.
- **O texto é montado na API.** A alternativa era o site novo importar as contas da 4.1.4, o que a trava de lint proíbe.
- **Análogos visuais:** no computador, o dia aberto do calendário, uma coluna à direita que fecha; no celular, a folha do
  histórico da ficha. Dentro, as linhas de lista da própria ficha. Nenhuma peça nova em `shared/ui`.
- **Com o painel aberto, a ficha passa a uma coluna só** quando as três não cabem com folga.

## Dependências

- [`m14-02`](m14-02-trazer-a-ficha.spec.md) e [`m13-13`](m13-13-criacao-de-agente.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Um número do painel diferente do que a 4.1.4 mostra | As mesmas funções da 4.1.4, comparadas na tela com a mesma ficha |
| Uma ficha antiga sem campos que vieram depois | Tudo que é opcional tem um vazio, com teste |
