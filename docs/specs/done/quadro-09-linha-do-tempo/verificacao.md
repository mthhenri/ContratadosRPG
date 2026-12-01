# quadro-09 — verificação e impacto

> Anexo de [`quadro-09-linha-do-tempo.spec.md`](../quadro-09-linha-do-tempo.spec.md). Evidência local em
> `.artifacts/quadro-09-linha-do-tempo/` (ignorada pelo Git); este texto não depende das imagens.

## O que mudou

- **Dado:** migration `0046` — `quadro_lugar.quando_ano`, `quando_mes`, `quando_dia`, `quando_minuto` e `quadro_zona_linha_id`. Estar numa
  linha exige "Quando"; sair dela o mantém. Aplicada, revertida e reaplicada no banco local.
- **Contrato:** `QuadroQuandoDto`, `quando` e `linhaZonaId` no lugar, `PUT quadro-lugar/:id/quando`,
  `validators/quadro.quando.ts` e a ação `DATOU`.
- **Tela:** "+ Linha" cria a zona; o eixo é em colunas, calculado em `quadro-tempo.ts` (posições na linha nunca são
  gravadas); soltar sem hora pede o "Quando" ali (folha no pé, no celular); inspetor com "Quando", "Pôr/Tirar da
  linha" e "Limpar"; setas esquerda/direita trocam para o "Quando" vizinho; alça de largura (arrasto e setas);
  "Ver em lista" no celular; o "Quando" aparece no papel e no nome acessível.

## Data e autoformatação (pedido do autor antes do commit)

O "Dia N" virou **data do mundo do jogo** (`AAAA-MM-DD`, bissextos conferidos, nunca `Date` do JavaScript) e os
campos se formatam sozinhos. Ao vivo, digitando tecla a tecla, `01022026` e `2240` viraram `01/02/2026 22:40`.
A primeira versão da máscara **perdia o ano** depois da segunda barra; o teste de unidade formatava o texto de uma
vez e não via, e o defeito só apareceu rodando. O teste agora digita um caractere por vez.

Depois disso o autor pediu **ano e hora opcionais**: `06/02` sem ano e "foi nesse dia" sem hora. A data sem ano é
`--MM-DD` no contrato; datas sem ano ficam antes das com ano, e nenhum intervalo é escrito a partir do que falta.

## Leituras da spec

- Criar a linha por um botão próprio na barra ("+ Linha"); o mockup não dizia como.
- A largura pedida é um mínimo: a faixa nunca fica menor que as colunas.
- "Levar para o meu quadro" não copia o "Quando": a hora é a leitura de cada quadro.
- Excluir a zona solta os itens, que mantêm o "Quando" e voltam à posição em que tinham sido soltos.

## Impacto

`QuadroLugarDto` ganhou dois campos obrigatórios (fixtures atualizadas). `QuadroMural` passou a desenhar os itens
da linha na posição calculada e sem rotação; fios, pinos, "Ver tudo" e "ir até" usam essa posição. A barra do
quadro no celular não quebra mais rótulos em duas linhas, em todas as telas do quadro.

## Gates

| Gate | Resultado |
|---|---|
| `shared` | 83 arquivos, 1.377 testes |
| `backend` testes, lint, build | 1.502 passam (101 pulados); 0 erros |
| `frontend` testes | por pasta: `quadro` 149, `cena` 182, `documento` 216 |
| `frontend` lint e build | 0 erros; aviso de orçamento é a `P-004` |
| `repo:verificar` | passa |

**Não rodado:** as demais pastas de teste do frontend; o spec de Postgres do repositório (só roda com flag), embora o
SQL novo tenha sido exercitado no stack real.

## Ao vivo (Playwright, mestre e dois jogadores, 1920×1080 e 360×800)

Análogo: o mockup aprovado.

- Quatro itens soltos sem hora, cada um pedindo o "Quando"; cancelar o quinto não grava nada.
- A outra pessoa vê as colunas e a mudança de hora sem recarregar.
- Seta leva ao "Quando" vizinho; arrastar para fora mantém a hora; a alça grava a largura.
- REST: mestre datando no quadro dos jogadores, 403; hora `27:00`, 400.
- Celular: lista, ir ao item pela lista e pedido de hora; sem transbordo horizontal. O roteiro inteiro foi repetido nos dois viewports antes do commit, já com
  data e hora opcionais, sem erros de console.
- **Achados só na captura, corrigidos:** o rótulo do dia cobria o nome da zona; ações do "Quando" coladas no
  inspetor; "Ver em lista" em três linhas; a alça passando por cima dos papéis.

**Não observado:** tema claro, toque real (o arrasto no celular foi com mouse em viewport de 360), leitor de tela, duas
linhas no mesmo quadro e uma linha com páginas altas.

## Revisão independente

Sem furo de permissão ou privacidade. Corrigidos: item preso a uma zona excluída ao mesmo tempo; pedido de hora
sobrevivendo à troca de quadro; "Quando" ausente do nome acessível e da ajuda; rascunho do "Quando" passando de um
item a outro; largura gravada sem efeito visível; cor fixa no selo; nome da coluna fora do padrão.

## Limites aceitos

- Ano com menos de quatro dígitos não é completado: o ano é o do mundo do jogo.
- A alça de largura é um botão próprio do objeto do quadro, como o pino e a etiqueta de zona, e não um primitivo de
  `shared/ui`. **A confirmar com o autor.**
- Soltar um item na própria faixa deixa o papel parado por um instante nas outras telas antes de voltar.
- "Revelar no quadro" estima a área da linha; uma linha muito grande ainda pode receber um documento por cima.
- "Levar para o meu quadro" parte da posição gravada, não da calculada na linha.
- Contradição entre horários não é detectada (decisão da spec).
