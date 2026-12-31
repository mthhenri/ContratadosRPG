# Ícones do site da 5.0.0

## Objetivo

Os ícones genéricos vêm da biblioteca Lucide, a mesma dos outros projetos do autor; os que a biblioteca não tem
continuam nossos, num padrão único. Vale só para o `frontend-v5/`.

## Parte 1: a troca (feita em 31/12/2026)

- [DECIDIDO pelo autor] 69 ícones passam a vir da Lucide (`shared/icone/icones-lucide.ts`).
- [DECIDIDO pelo autor] Continuam nossos, embora genéricos: `mover-acima`, `mover-abaixo`, `restaurar-padrao`,
  `atualizar`, `carregando`, `senha` e `parar`.
- Usa o pacote `lucide`, só de dados: o `@lucide/angular` traz um componente por ícone e aumentava o pacote inicial
  em 213 kB. O desenho e o traço (1,75) são os mesmos dos nossos.

## Parte 2: refino dos nossos (110)

- [DECIDIDO pelo autor] Todos passam a um padrão só, com a mesma grossura de linha.
- [PROPOSTA] Padrão: grade 24×24 com 2 de margem, traço 1,75, pontas redondas, sem máscara; preenchidos só Vida,
  Energia, Defesa e as marcas.
- [PROPOSTA] Lotes, cada um com prancha para o autor aprovar: dados; dano, habilidade e reação; classes e
  arquétipos; itens e categorias; o resto.
- Fora do padrão hoje: 8 em outra grade (os dados), 4 com traço próprio, 16 com preenchimento e 2 com máscara.

- [DECIDIDO pelo autor] Lote dos dados (aplicado em 31/12/2026): contorno em 1,75 e linhas de dentro em 1,1, do D2
  ao D100; o D2 e o D100 são novos.

- [DECIDIDO pelo autor] Lote de dano, habilidade e reação (aplicado em 31/12/2026): físico e geral ficam com o
  desenho antigo (o físico com as linhas de dentro finas); entram o dano Mental e a reação Resistir, os da cópia clicável.

- [DECIDIDO pelo autor] Lote de classes e arquétipos (31/12/2026): opção A da prancha nas classes, arquétipos e
  figuras; o guerreiro fica com o halter até haver desenho melhor. Revistos depois: combatente com as espadas
  finas, guerreiro com o espadão, assassino com a estrela ninja e analista com os óculos.

- [DECIDIDO pelo autor] Lote de itens e categorias (31/12/2026): corpo a corpo e medicinal ficam como estavam; proteções
  vira o colete; nasce o de escudos. Os três de fragmento são provisórios: o autor vai mexer nos tipos. Papel de
  jogador, conta admin, conta de teste e modificador de atributo ganham nome próprio com o desenho antigo.

- [DECIDIDO pelo autor] Lote do resto (31/12/2026): maestria, vendas e cena de investigação ficam como estavam; o
  crítico mantém a estrela, com o D6 novo atrás. Depois: DT com o medidor, patente com a medalha de fita em V,
  simulação com o cubo projetado, perseguição com a seta atrás do alvo e machucado com a rachadura inteira. A cena de combate passa a usar as
  espadas da Lucide.

- [DECIDIDO pelo autor] Volta à Lucide (31/12/2026): 42 desenhos desta parte passam a vir da biblioteca; os nossos
  ficam só onde o autor não quis o par. Os glifos de classe ganham o nome da 5.0 (`guerreiro`, `artilheiro`,
  `analista`), `link` e `chama` viram `fragmento-acoplar` e `fragmento-consumir`, e sai
  `habilidade-geral-melhorada`, que não existe mais. Vida, Energia e Defesa vêm da Lucide, preenchidos.

## Parte 3: ícones novos

- [PROPOSTA] Condições (só 3 das 28 têm ícone), os 10 atributos, dinheiro, deslocamento, iniciativa e lesão.

- [DECIDIDO pelo autor] Primeira leva (31/12/2026): 14 condições, dinheiro, deslocamento e iniciativa, todos da
  Lucide. Os atributos ficam sem ícone: a sigla basta.
- [DECIDIDO pelo autor] Segunda leva (31/12/2026): as outras 11 condições e a lesão. Quatro vêm da Lucide; oito são
  cópias de bibliotecas livres (Tabler, Hugeicons e Lucide Lab), como desenho nosso, sem dependência nova.
