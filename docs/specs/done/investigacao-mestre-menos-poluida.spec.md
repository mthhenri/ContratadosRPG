# Investigação, tela do mestre: menos poluída

## Por quê

O autor, como mestre, acha a tela de Investigação poluída: Biblioteca da cena, quadro, cartão do
palco e agentes disputam espaço. Quer recolher o que não está usando e ver os agentes por foto e
nome, com os números em segundo plano.

Aprovado pelo autor em 2026-12-01 sobre um desenho navegável (opção A, "grade de retratos"):
<https://claude.ai/artifact/Mu3a352irF8a8ZVda7h3Vg>.

## Escopo

Só a visão do **mestre** na cena de **Investigação**. Jogador, espectador, prévia, cenas com
iniciativa e Resistência não mudam.

## Requisitos

1. **Colunas recolhíveis** (só no modo largo, ≥1500px; em larguras menores já há gavetas e abas):
   Biblioteca da cena e "Agentes e rolagens" recolhem cada uma numa faixa fina, com rótulo vertical
   e botão de reabrir; o quadro ocupa o espaço. O conteúdo recolhido continua vivo (não perde o que
   foi digitado no rolador).
2. **Palco minimizável** (largo e médio; no celular vale o aviso dispensável que já existe): vira um
   selo "○ Palco" / "● No palco" no canto do quadro. Quando um documento é posto no palco (também
   ao abrir a tela já com um documento), o cartão reabre sozinho.
3. **Agentes em grade de retratos**: dois por linha, foto grande, nome, Vida e Energia compactas.
   Sem dono, classe nem última rolagem. O botão sobre a foto continua abrindo a ficha; o alerta de
   Vida ≤ 0 continua.
4. **Defesas sob demanda**: um botão no cabeçalho de Agentes mostra ou oculta Defesa, Esquiva,
   Bloqueio e Contra-ataque nos cartões. Nasce oculto.
5. **Memória**: colunas, palco e defesas ficam salvos no navegador (`localStorage`); sem
   armazenamento, a tela funciona com o padrão (tudo aberto, defesas ocultas).

## Abordagens consideradas

- **A · grade de retratos** (escolhida): maior destaque para rosto e nome; ocupa mais altura.
- B · lista de linhas: mais baixa, foto pequena.
- Componente de cartão novo só para a Investigação: duplicaria avatar, prévia e estado crítico; a
  variação entra no `app-espectador-ficha-card` como input opcional, sem mudar os demais usos.

## Contrato de design

Análogos: o próprio cartão do espectador (avatar hachurado, `--cor-ficha`), `app-barra-recurso`
compacto, `app-botao-icone` com `[ativo]` e os ícones de recolher da coluna de ações
(`barra-lateral-recolher`/`-expandir`). Nenhum primitivo novo.

## Fora de escopo

Mudar o conteúdo dos documentos, o quadro, o rolador, o histórico ou regras do jogo.

## Verificação

Testes focados dos componentes tocados, lint, `repo:verificar`, e a tela real em 1920×1080, 1366 e
360×800 com os estados: tudo aberto, cada coluna recolhida, palco minimizado e ocupado, defesas
visíveis, recarga com preferências salvas.
