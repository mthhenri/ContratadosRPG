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

## Parte 3: ícones novos

- [PROPOSTA] Condições (só 3 das 28 têm ícone), os 10 atributos, dinheiro, deslocamento, iniciativa e lesão.
