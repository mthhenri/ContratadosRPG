# m15-03-caderno-quadro-e-espectador.spec.md

> Task 3 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md).

## Objetivo

O que a mesa usa em volta das fichas volta a existir na campanha 5.0.0, como é no site da 4.1.4.

## Entregáveis

1. **Caderno** (meu, do Esquadrão e dos jogadores), flutuante e em janela própria.
2. **Quadro**, **Biblioteca** (página e flutuante) e **calendário**, também para o espectador.
3. **Histórico de rolagens** da campanha, na lateral e em janela própria. A rolagem feita na ficha 5.0.0 passa a ser
   gravada e a chegar na hora. Na aba Rolagens da ficha o dono escolhe entre públicas e privadas.
4. **Painel do espectador:** os agentes visíveis, com Vida, Energia, defesas e a última rolagem, e as rolagens públicas.
5. **Prévia:** o Mestre vê a campanha como um jogador ou como o espectador, pela janela de Membros.

## Critérios de Aceite

1. Nenhuma linha do site atual muda.
2. O espectador e a prévia não recebem da API a ficha inteira, nem o que está oculto para quem olha.
3. Rolagem privada chega só ao dono e ao Mestre.
4. Dois membros escrevem na mesma página do Esquadrão ao mesmo tempo, e os dois textos ficam.
5. As telas funcionam nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- Cenas, missão e descanso (m15-07 em diante) e o acompanhamento do combate pelo espectador.
- Abrir a ficha de dentro da prévia do jogador: vai com as telas da m15-04.

## Decisões de implementação

- **As telas foram copiadas** do site atual, com as contas da 4.1.4 trocadas pelas da 5.0.0. O que é de cena ficou fora.
- **A coluna da campanha abre o Caderno.** O botão flutuante que o abria no site atual não veio, porque os dois fariam o mesmo.
- **O painel nunca mostra o que vem no aviso:** cada aviso só faz reler pela API, que decide o que cada um pode ver.
- **`modules/campanha/paginas/_casca.scss`** é o molde único das páginas da campanha.

## Dependências

- [`m15-01`](m15-01-criar-convidar-entrar-e-ligar.spec.md), [`m15-02`](m15-02-link-da-outra-versao.spec.md).
