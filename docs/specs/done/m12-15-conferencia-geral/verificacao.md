# Verificação — m12-15, conferência geral

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| 24 fichas de prova | 1.406 de 1.406 resultados iguais, sem faltar nem sobrar linha. Lista das diferenças: vazia |
| Itens das fichas | vagas, preço e peso iguais |
| Ordem | 200 ordens sorteadas de 23 mudanças (Nível, arquétipo, itens, fragmentos, lesões, condições, ajustes), sempre os mesmos números |
| Defesa | proteção, escudo, fragmento, habilidade, efeito de aliado, condição e ajuste mexem igual nas três reações |
| Ajuste na mão | a diferença se mantém ao trocar classe, Nível, itens e ao sofrer uma lesão Mortal |
| Pontas | Níveis 0 e 20 com os atributos em −1, 0 e 6, conferidos à mão |
| Tempo | a ficha mais pesada em até 1 ms, por teste |
| O teste pega erro? | oito erros plantados numa cópia, um por vez (Vida, reação, Anomalia, cura, prótese, munição, Machucado, furtivo): os oito foram acusados |
| Pacote compilado e API local | o seletor resume o agente 5.0.0 e avisa em criatura, NPC e combate; as fichas 4.1.4 abrem como antes, e criar campanha 5.0.0 segue recusado |
| Correções da revisão | um teste para cada; mais 27 erros plantados, um por vez, todos acusados |
| `shared` | 1925 de 1925 testes. Lint da pasta sem aviso, build ok |
| API | 1627 passaram, 107 pulados (pedem banco), nenhum falhou |
| Site atual | 4144 de 4144, em três partes, mais 89 de 89 da conversão do livro. Na suíte inteira, um teste passou do limite de 5 s e o contêiner ficou sem memória no fim; em partes, tudo passa |

## Onde cada conta da lista é testada

Os arquivos são de `shared/src/motores/v5`. Além deles, as fichas de prova passam por todas as contas da ficha.

| Contas de `contas-da-5.0.0.md` | Teste |
| --- | --- |
| Arredondamento, ordem do teste, dados do atributo | `comum/conta.spec.ts`, `testes/testes.spec.ts`, `atributos/` |
| Zero dados ou menos, crítico em teste, DTs, Iniciativa, Deslocamento | `testes/testes.spec.ts` |
| Vida, Energia, piso, limite de gasto, faixa negativa, Machucado | `saude/saude.spec.ts` |
| Defesa, reações, resistência, metade do dano, dois tipos (G) | `defesa/defesa.spec.ts` |
| Crítico em dano, Perfurante, Troca de Tipo, condição por turno, soco, Peso do Corpo (B) | `dano/dano.spec.ts` |
| Modificações, vagas, pesos, preços, inventário, venda (A, C, D, F, H, I) | `equipamento/` |
| Lesões, lesão Mortal, prótese Pesada (J), Morrendo (K) | `estado/estado.spec.ts` |
| Descanso e cura | `recuperacao/recuperacao.spec.ts` |
| Anomalia Biológica e Amplificadores | `fragmentos/`, `amplificadores/` |
| Tanque, Conexão Bizarra, Sempre Preparado, Força Interior | `habilidades/habilidades.spec.ts` |
| Destreza 0 age por último (E) | `testes/testes.spec.ts`, `ficha/ficha.spec.ts` |
| Novo agente, Prestígio, bônus monetário | `carreira/carreira.spec.ts` |

O Observar da cena de Perseguição, uma das exceções de arredondamento, é das cenas e fica para a M15.

## Achados da junção

- **Dom de Domínio na DT de habilidade.** A DT da arma o recebia, a da habilidade não. Corrigido.
- **Maestria De Pé.** Morrendo trazia Inconsciente mesmo com ela. Corrigido.

## Revisão independente

Duas revisões separadas leram o livro e o código sem conhecer as conclusões uma da outra. As fichas de prova batiam
antes e batem depois: o que elas acharam está fora do que as fichas exercitam. Corrigido, com teste:

- **Situação do ataque:** Flanqueando, alvo Frágil, Braços Pesados, Adrenalina, Planejamento Tático e Esforço Extra não
  chegavam ao golpe. O explosivo não recebia habilidades, legados nem a margem do crítico.
- **Efeitos por um tempo:** as penalidades de Energia negativa, o Corroído, o fim da Carga Vital, o Machucado tirado
  pelo Técnico de Emergência, a maldição da aposentadoria e os legados não chegavam à ficha.
- **Itens:** a Pochete Quebrada ou guardada ainda aliviava o peso; o Compartimento valia para a categoria inteira; as
  mãos ocupadas não eram conferidas; um item Quebrado, solto ou gasto ainda atacava; o explosivo de sucata seguia o
  limite da patente.
- **Fragmentos:** entre duas curas iguais do Sustento, vencia o Módulo e não a maior média; o Estojo Quebrado ainda
  continha o fragmento.
- **Habilidades:** um benefício com atributo negativo virava penalidade; Queima-Roupa, Força Bruta, Dilacerar e Olho
  Fixo valiam em ataques que não deviam; o Furtivo não cortava o deslocamento.

## Leituras feitas aqui

- Machucado e Sobrecarregado são sempre calculados. Marcados na mão, são ignorados.
- Vida e Energia atuais acima da máxima são lidas como a máxima.
- O bônus de uma habilidade não fica abaixo de 0 com o atributo negativo.
- Lento e Furtivo cortam o deslocamento pela metade, um depois do outro.
- Arremessar um explosivo é um ataque e aceita as habilidades de ataque.
- A Torreta dispara sem bônus nenhum do dono (nº 16, abaixo).
- A Adrenalina sobe só o dado da arma. Os Braços Pesados tiram um dado atual dela.
- Fragmento guardado sem um Estojo inteiro só para ele conta como solto.

## Limites

- As fichas de prova foram calculadas por um programa separado, a partir do mesmo livro. Uma leitura errada do livro
  igual nos dois não aparece aqui.
- O formato em que a ficha 5.0.0 será gravada é da M13. O seletor lê o formato de `calcularAgente`.

### Efeitos que ficam para a rolagem (M13)

Sobrecarregar (a modificação dobrada), a Vida extra da Carapaça Excessiva, Mãos Firmes, Organismo Teimoso, "Ainda de
Pé", "Ninguém Mais Morre Hoje" e as penalidades de um turno só (Pressão Baixa e Insolação).

## Dúvidas de regra para o autor

**Decidida em 28/12/2026 (era a nº 1):** o fragmento Forjado num par Akimbo não paga o par em dinheiro. Ele custa 50% a
mais de Energia máxima, arredondado para baixo (3, 4, 7, 10, 15, 19, 27 e 37, do VII ao Zero). O Dom vale uma vez por
ataque, e as outras modificações seguem pagas, a D$ 1.500 cada no par. O par só se desfaz num descanso longo, e aí a
Energia máxima volta: essa trava é da tela, na M13, porque a conta só olha se o item é um par. Com a passiva Anomalia, o
arredondamento vem antes de dobrar: é leitura do código, a confirmar. O livro traz a regra em "Forjado em par".

O livro não diz, ou diz de dois jeitos. O código faz o que está em "hoje" até o autor decidir.

| # | Dúvida | Hoje |
| --- | --- | --- |
| 2 | Em Dons iguais de Teste ou Vitalidade, vence o VII Desperto ou o VI Adormecido? | o VI Adormecido |
| 3 | Dom de Dano de Físico[Corte] e de Físico[Impacto] são a mesma opção? | não, somam |
| 4 | O Dom de Dano na carne vale em explosivo? | não |
| 5 | A Refeição Proteica rende no descanso curto insalubre ou interrompido? | rende uma vez |
| 6 | Conexão Bizarra com dano Mental: a resistência a dano reduz? | reduz |
| 7 | Lesão Grave reparada que vira Leve se junta a outra Leve? | não |
| 8 | Com média de Prestígio negativa, com quanto entra um novo agente? E um Experimento? | 0, nos dois casos |
| 9 | Queima-Roupa vale no escudo arremessado contra alvo adjacente? | vale |
| 10 | A resistência ignorada num golpe de dois tipos vale inteira em cada parte? | vale |
| 11 | Escudo Combativo com Veloz, arremessado, testa Destreza ou Força? | Destreza |
| 12 | "Cada resistência do item" inclui a própria do Hazmat e do Antibombas? | não |
| 13 | No Acessório de quem não tem dado no Corpo, qual dado a habilidade soma? | nenhum |
| 14 | O "−1 dado em Destreza" da Armadura Pesada tira da Iniciativa? | não |
| 15 | Os Fones contam no limite de um equipamento por vez? | não |
| 16 | A Torreta recebe a Maestria e o Dom na carne do dono? | recebe |
| 17 | O bônus de uma habilidade pode ficar negativo com o atributo negativo? | não, para em 0 |

### Respostas do autor, em 28/12/2026

Mudaram no motor, com teste, e nenhuma das 24 fichas de prova mudou de número:

| # | Regra |
| --- | --- |
| 2 | Em Dons iguais de Teste ou Vitalidade, vence o Desperto sobre um Módulo acima. De dois Módulos para cima, vence o Módulo |
| 5 | A Refeição Proteica não dá Vida no descanso curto insalubre ou interrompido |
| 6 | Na Conexão Bizarra, contra dano Mental vale a resistência Mental de quem recebe a metade, e não a resistência a dano |
| 7 | A Grave com Reparo tem o efeito de Leve e segue sendo Grave: outra Leve não se junta a ela. Outra Grave se junta, vira Mortal, e a prótese se perde |
| 8 | Com média de Prestígio negativa, com quanto entra um novo agente? E um Experimento? | 0, nos dois casos |
| 9 | Queima-Roupa vale no escudo arremessado contra alvo adjacente? | vale |
| 10 | A resistência ignorada num golpe de dois tipos vale inteira em cada parte? | vale |
| 11 | Escudo Combativo com Veloz, arremessado, testa Destreza ou Força? | Destreza |
| 12 | "Cada resistência do item" inclui a própria do Hazmat e do Antibombas? | não |
| 13 | No Acessório de quem não tem dado no Corpo, qual dado a habilidade soma? | nenhum |
| 14 | O "−1 dado em Destreza" da Armadura Pesada tira da Iniciativa? | não |
| 15 | Os Fones contam no limite de um equipamento por vez? | não |
| 16 | A Torreta recebe a Maestria e o Dom na carne do dono? | recebe |
| 17 | O bônus de uma habilidade pode ficar negativo com o atributo negativo? | não, para em 0 |

### Respostas do autor, em 28/12/2026

Mudaram no motor, com teste, e nenhuma das 24 fichas de prova mudou de número:

| # | Regra |
| --- | --- |
| 2 | Em Dons iguais de Teste ou Vitalidade, vence o Desperto sobre um Módulo acima. De dois Módulos para cima, vence o Módulo |
| 5 | A Refeição Proteica não dá Vida no descanso curto insalubre ou interrompido |
| 6 | Na Conexão Bizarra, a resistência a dano não reduz dano Mental |
| 7 | A Grave com Reparo conta como Leve: outra Leve se junta a ela, vira Grave, e a prótese se perde. O motor já fazia isso, e ganhou teste |
| 8 | Com média negativa, o Experimento entra com −1, e os outros com 0 |
| 9 | Queima-Roupa só ao disparar: não vale no escudo arremessado, nem em outra arma arremessada |
| 16 | A Torreta usa o atributo Pontaria e a Proficiência do dono, e nenhum bônus dele: nem habilidade, Maestria, legado ou Dom. Os Braços Pesados dele também não tiram dado do dano |

As outras ficam como estão: 3, 4, 10, 11, 12, 13, 14, 15, 17 e o arredondamento antes de dobrar da nº 1.
