# quadro-07-cena-investigacao.spec.md

> Task 7/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).
> Direção "1 · O quadro é o palco", escolhida pelo autor no canvas de 2026-11-28. Comportamento em
> `quadro-investigacao-campanha/prototipo-cena.html`.

## Objetivo

Refazer a cena de Investigação para que o quadro seja o centro dela. O mestre apresenta documentos
enquanto vê o quadro. Os jogadores veem o que foi apresentado e montam o quadro deles na mesma
tela.

## Entregáveis

1. **Cena do mestre** (substitui o painel sem iniciativa do mestre quando a cena é de
   Investigação). Em `1920` de largura, são três colunas:
   - **Documentos da cena (esquerda):**
     - cada documento tem um chip de estado (Oculto, Revelado ou No palco);
     - a ação principal é "Apresentar", ou "Revelar e apresentar" quando está oculto;
     - "Tirar do palco" quando está no palco;
     - "Quadro", que prende no quadro do mestre;
     - miniatura nas fotos.
   - **Quadro (centro):** o mural da `quadro-02`, com o seletor "Meu quadro / Quadro dos jogadores
     · N novas".
   - **Agentes e rolagens (direita):** sempre à vista, no padrão do painel de hoje.
2. **Palco flutuante:** o cartão "● No palco" sobre o canto do quadro mostra o documento apresentado
   (o texto ou a foto). O mestre tem "Tirar". Ele reaproveita `apresentar` e `limparFoco` de
   `cena-documento.service.ts`.
3. **Cena do jogador:**
   - a coluna da esquerda mostra só o que foi revelado, com "Quadro", que prende no quadro dos
     jogadores;
   - o centro é o quadro dos jogadores, editável;
   - o palco flutuante mostra **sozinho** o que o mestre apresentou, com "Mestre apresentou";
   - a direita mostra agentes e rolagens.

   Hoje o jogador só vê uma lista e abre o documento num modal. Passar a ter palco é mudança de
   comportamento e precisa de evento: `apresentar` passa a emitir o foco para a mesa, e `focar`
   continua sem emitir.
4. **Cena do espectador e prévia do jogador:**
   - o espectador vê o palco e o quadro dos jogadores em só leitura;
   - a prévia do mestre (`/campanhas/:id/previa/:usuarioAlvoId/investigacao`) mostra o que aquele
     jogador vê, incluindo os privados dele.
5. **Larguras menores:**
   - **`1366` e `960`:** as colunas laterais recolhem em gavetas.
   - **`360`:** abas Palco · Quadro · Documentos · Mesa, com o palco aparecendo por cima quando
     algo é apresentado.
6. **Impacto** (`gerenciamento-de-impacto`): lista as telas da cena que mudam e o que acontece com o
   painel de Investigação atual (m7-25). O relatório diz o que é substituído e o que é reaproveitado.

## Critérios de Aceite

1. "Apresentar" no mestre mostra o documento no palco do jogador e do espectador sem recarregar.
   "Tirar" limpa. "Focar", que é só navegação do mestre, não aparece para ninguém.
2. O jogador prende um documento revelado no quadro dos jogadores a partir da cena, e o mestre vê
   em "Quadro dos jogadores · 1 nova".
3. Documento oculto nunca aparece para jogador, espectador ou prévia, em REST e evento.
4. Gate visual comparado ao canvas da direção 1 e ao `prototipo-cena.html`, com capturas em
   `.artifacts/quadro-07-cena-investigacao/`:
   - **Viewports:** `1920×1080`, `1366×768`, `960×1080` e `360×800`.
   - **Estados:** mestre com e sem algo no palco, jogador recebendo algo apresentado, espectador,
     prévia, cena encerrada (somente leitura) e cena sem documentos.
5. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Revelar direto no quadro (`quadro-08`).
- Outros tipos de cena.
- Mudar a Biblioteca.

## Dependências

- `quadro-02-mural` em `done/`.
- `docs/specs/done/` das cenas de Investigação (m7).
- A spec `ui-45`, pelo roteiro que abre a cena.
