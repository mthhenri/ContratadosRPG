# visual-04-fichas.spec.md

> Parte 4 de [visual-site-v5](../backlog/visual-site-v5.spec.md). Depende das partes 1 a 3. A referência é a
> cópia (`js/telas/ficha.js`, `criar.js` e `inicio.js`, mais `js/reticula.js`), em
> `docs/design/examples/site-v5/copia/`. O levantamento do código e os arquivos estão em
> [levantamento.md](visual-04-fichas/levantamento.md).

## Objetivo

Vestir a lista de fichas, a ficha do agente e a criação com o visual aprovado, sem perder nada do que fazem.

## Entregáveis

A parte é grande e sai em três cortes, cada um com comparação e commit próprios, nesta ordem.

### 4a. Lista

1. Título em estêncil, com a frase de quantas são, e "Criar agente" ao lado.
2. Cartões em grade: etiqueta "Agente", campanha no canto, foto, nome, classe e nível, Vida e Energia em
   barra, "Abrir ficha" e o menu.
3. Cópia de teste, cópias dos jogadores e fichas da 4.1.4 continuam, no mesmo desenho.

### 4b. Ficha

1. Abas em forma de pasta: Ficha, Habilidades, Mochila, Quem é, Lesões, Rolagens e Anotações.
2. Topo com a foto impressa em pontos na cor da ficha, nome com tarja, Vida e Energia com menos e mais nas
   pontas, e os atributos com a DT.
3. A aba Ficha reúne Ataques, Habilidades, Defesa e Mochila, e cabe em 1920×890 sem rolar a página.
4. A habilidade se marca e um botão gasta tudo de uma vez. Tocar no nome abre o texto; no celular, segurar.
5. O tipo aparece por extenso e explica ao toque; o custo é um quadrado azul com o número.
6. No celular, a Energia do turno fica presa no topo.
7. Teste e dano são rolagens separadas.
8. A ficha aberta dentro da campanha usa as mesmas peças.

### 4c. Criação

1. Título em estêncil, passos numerados à esquerda, o passo no meio e a ficha se montando à direita.
2. "Sair", "Voltar" e "Continuar" embaixo do passo, com o que falta.

## Critérios de Aceite

- Nada que a ficha, a lista ou a criação fazem hoje se perde.
- Conferido em `1920×1080`, `1366×700` e `360×800`, nos dois temas, ao lado da cópia.
- A ficha na mesa e a ficha flutuante da campanha continuam funcionando.
- A coluna de ações continua até o autor decidir para onde vai cada item.
- Sem rolagem lateral e sem rolagem dupla.

## Fora de Escopo

- API, banco, motores, regras e automação que o site não tem.
- "Criar criatura", "Criar NPC", "Importar JSON", "Quem pode ver" e "Ocultar do grupo": a 5.0.0 ainda não
  faz nada disso.
- A página da campanha (parte 5) e o combate (parte 6).

## Dependências

[visual-03-barra](../done/visual-03-barra.spec.md).

## Perguntar ao autor

Uma de cada vez, quando o corte chegar.

- [DECIDIDO pelo autor] 4a: a busca da cópia entra, por nome, classe ou campanha, filtrando só o que já está
  carregado. O filtro por tipo fica para quando houver criatura e NPC.
- [DECIDIDO pelo autor] 4b: o que a cópia não mostra entra assim: condições e sanidade em Lesões; fragmentos e
  amplificadores na Mochila; testes e turno em Rolagens; níveis de habilidade em Habilidades; aparência e
  história em Quem é.
- [DECIDIDO pelo autor] 4b: Histórico, Duplicar, Excluir e Ficha da 4.1.4 saem da coluna de ações para a gaveta "Esta
  ficha", na barra, como na cópia.
- [DECIDIDO pelo autor] 4b: marcar e gastar tudo de uma vez troca o "usar" de cada habilidade, chamando os mesmos usos,
  um por um.
- [DECIDIDO pelo autor] 4c: a cópia tem nove passos e o site tem sete. Ficam os sete de hoje, só com o desenho novo.
