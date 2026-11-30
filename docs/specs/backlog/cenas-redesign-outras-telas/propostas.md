# Outras telas de cena — onde estão e para onde podem ir

> Anexo de `cenas-redesign-outras-telas.spec.md`. Levantamento por leitura do código em 2026-11-30;
> **nenhuma tela foi capturada ao vivo** (o encontro de teste não foi montado) e **nenhuma direção foi
> decidida**. O ponto de partida é a cena de Investigação da `quadro-07`.

## O que existe hoje

| Tela | Tipos | Casca | Composição (1920) |
|---|---|---|---|
| Iniciativa do mestre | COMBATE, FURTIVA, PERSEGUICAO | `_casca-iniciativa.scss` (`painel-mestre`) | coluna de ações · trilha de turnos (262) · rolagens (300–450) · palco com todos os combatentes |
| Iniciativa do jogador | idem | `painel-jogador` | coluna de ações · trilha · rolagens · palco com a própria ficha |
| Iniciativa do espectador | idem | `painel-espectador` | sem coluna de ações · trilha · rolagens · combatentes |
| Resistência (mestre) | RESISTENCIA | `painel-sem-iniciativa-mestre` | coluna de ações · rolador + rolagens · grade de agentes |
| Resistência (jogador) | RESISTENCIA | `painel-sem-iniciativa-jogador` | coluna de ações · rolagens · própria ficha embutida |
| Resistência (espectador) | RESISTENCIA | `painel-espectador` | rolagens · agentes |

Antes da `quadro-07`, a Investigação era a Resistência com uma coluna de Documentos a mais. Agora ela tem
casca própria (`app-cena-investigacao`: esquerda · centro · direita, gavetas no `1366`/`960`, abas no
`360`). As demais telas ainda carregam a casca antiga, que **rola a página inteira** e esconde a mesa
abaixo da dobra em alturas menores.

## Observações comuns

1. **A mesa fica abaixo da dobra.** Na Iniciativa, com seis combatentes, as rolagens e o rolador só
   aparecem rolando a página; na Investigação nova eles ficam à vista por layout (cada coluna rola
   sozinha).
2. **A trilha de turnos é a peça mais forte e a mais específica.** Ela não tem equivalente na
   Investigação; qualquer redesenho a mantém como elemento próprio, não como "esquerda genérica".
3. **Mobile:** a Iniciativa empilha trilha → palco → rolagens. A casca nova (abas Palco · Quadro ·
   Documentos · Mesa) sugere abas análogas: **Turnos · Combatentes · Mesa**.
4. **Jogador:** a ficha embutida (Resistência e Iniciativa) é a ação principal do jogador em combate.
   Na Investigação ela virou um cartão no topo de Agentes por decisão do autor; em combate isso **não
   deve** ser replicado sem decisão nova.

## Direções propostas

### A. Iniciativa (COMBATE, FURTIVA, PERSEGUICAO)

- **A1 — Trilha como palco.** Esquerda: a trilha de turnos. Centro: o combatente da vez em destaque, os
  demais em fila compacta embaixo. Direita: mesa (rolagens + rolador fixos). *Ganha:* foco no turno.
  *Custo:* muda a leitura "todos os combatentes de uma vez".
- **A2 — Mesa fixa, mantendo a grade.** Mantém trilha e grade de combatentes, mas prende a página à
  altura da janela e faz cada coluna rolar sozinha, como na Investigação. *Ganha:* menor mudança, resolve
  a dobra. *Custo:* não traz a linguagem "palco".
- **Recomendação:** A2 primeiro (barata, resolve o problema real); A1 só se o autor quiser mudar o ritmo
  da leitura do combate.

### B. Resistência

- **B1 — Palco = o desafio.** Centro: o contador/DT da prova (quando o sistema tiver o Limiar, hoje fora
  de escopo da m7-24), esquerda: documentos/regras da cena, direita: mesa. *Depende* de decisão de
  regra.
- **B2 — Mesma casca da Investigação, sem quadro.** Esquerda: documentos opcionais; centro: agentes em
  grade; direita: rolagens. *Ganha:* reaproveita `app-cena-investigacao` sem inventar regra.
- **Recomendação:** B2 agora; B1 quando a mecânica da Resistência for especificada.

### C. Mobile (todas)

Abas por tela, no padrão `app-abas` já usado em `app-cena-investigacao`. Para a Iniciativa:
**Turnos · Combatentes · Mesa**; o jogador ganha uma quarta, **Minha ficha**, porque a ficha é a ação
principal.

## O que o autor precisa decidir

1. Iniciativa: A1 ou A2 (ou outra)?
2. Resistência: B1 ou B2?
3. Mobile: aprova as abas propostas em C?
4. A ficha embutida do jogador em combate fica como está?
