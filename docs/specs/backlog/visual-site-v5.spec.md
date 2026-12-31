# visual-site-v5.spec.md

> Guarda-chuva do visual novo do `frontend-v5`. O autor aprovou a cópia clicável em 30/12/2026 e
> decidiu escrever o visual no código por aqui, uma parte por vez.

## Objetivo

Vestir o site da 5.0.0 com o visual aprovado, sem perder nada do que ele já faz.

## Entregáveis

As partes, na ordem. A spec de cada uma é escrita logo antes de ela começar.

1. [visual-01-base](../done/visual-01-base.spec.md): cores, letras, concreto e as peças que todas as telas usam.
2. [visual-02-login](../done/visual-02-login.spec.md): login e criar conta, com a parede animada.
3. [visual-03-barra](../done/visual-03-barra.spec.md): a barra lateral no computador e a de baixo no celular.
4. [visual-04-fichas](../active/visual-04-fichas.spec.md): a lista, a ficha do agente e a criação.
   - A habilidade se marca para gastar tudo de uma vez, num botão. Tocar no nome abre o texto
     inteiro; no celular, segurar.
   - No celular, a barra da Energia do turno fica presa no topo quando a tela rola.
   - Teste e dano são rolagens separadas.
   - Botões de menos e mais no começo e no fim da barra de Vida.
   - A habilidade mostra o tipo por extenso, e tocar no tipo explica. O custo é um quadrado azul com o
     número.
   - A DT de cada atributo fica no topo da ficha.
5. **Campanhas**: a lista e a página de uma campanha, do Mestre e do jogador. O convite só aparece para
   o Mestre.
6. **Combate e cenas**. O autor quer conversar sobre o combate antes desta spec.
7. **Perfil, Admin, Novidades, entrada, acesso negado e área desligada.** Em Perfil, o aviso de quem não
   pode excluir a conta por ser Mestre mostra as campanhas e, em cada uma, excluir ou passar o Mestre.
8. **Quadro, Calendário, Biblioteca e Caderno.** Só trocam de cor, letra e peça. A disposição continua
   como está.

## Critérios de Aceite

- A cada parte, as telas já vestidas batem com a cópia, em `1920×1080` e `360×800`, nos dois temas.
- As telas ainda não vestidas continuam funcionando e legíveis.
- No fim, nenhum `--font-mono` nem `text-transform: uppercase` antigo sobra em `frontend-v5/src`.
- Nada que existe hoje some sem o autor decidir.

## Fora de Escopo

- `frontend/` e `docs/design/tema/`, que são do site da 4.1.4.
- API, banco, motores e regras. Se uma tela da cópia pedir um dado que a API não entrega, registrar e
  perguntar.
- Automação que o site não tem hoje.
- Publicar o site.

## Dependências

- [`docs/design/site-v5/VISUAL.md`](../../design/site-v5/VISUAL.md), a fonte das medidas e cores.
- [`docs/design/examples/site-v5/`](../../design/examples/site-v5/README.md), com a cópia clicável e as
  imagens.
- [`visual-site-v5/amostra/`](visual-site-v5/amostra/LEIA-ME.md), com as partes 1 e 2 já escritas.

## Riscos e Mitigação

- **As regras do repositório mandam ler `DESIGN.md` antes de mexer em tela, e ele descreve o visual da
  4.1.4.** A primeira parte acrescenta no `CLAUDE.md` e no `AGENTS.md`, que são iguais, que o
  `frontend-v5` segue `docs/design/site-v5/VISUAL.md`.
- **Copiar o código da cópia.** Ela é um rascunho em outra tecnologia. Serve para ver e medir. O código
  do site nasce com as peças de `shared/ui`.
- **O repositório é público.** Os agentes da cópia são inventados e podem aparecer em teste. Os da mesa,
  nunca.
