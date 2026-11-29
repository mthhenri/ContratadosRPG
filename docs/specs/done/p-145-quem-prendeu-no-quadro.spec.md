# p-145-quem-prendeu-no-quadro.spec.md

> Task solta. Origem: `P-145` (`docs/context/PROBLEMS.md`), aberto na `quadro-02`.

## Objetivo

Documento e foto presos no quadro de investigação passam a dizer quem os prendeu ("preso por X"),
como no protótipo (`quadro-investigacao-campanha/prototipo-cena.html`). Para isso o **lugar** passa
a guardar o usuário que o criou.

## Decisões

- **Quem prendeu é do lugar, não do item.** Cada quadro tem o próprio lugar: em "Levar para o meu
  quadro", o lugar novo, no quadro do mestre, é do mestre; o do quadro dos jogadores não muda.
- **Lugares que já existem ficam sem quem prendeu.** Não há registro de quem foi, e a migration não
  preenche por dedução. Neles o papel continua como hoje, sem a linha. Tirar e prender de novo grava
  o usuário.
- **A coluna é anulável** (`quadro_lugar.usuario_autor_id`), sem `DEFAULT`, por causa dos lugares
  antigos. Todo lugar criado daqui em diante a recebe.
- **Nota e página não mudam:** continuam mostrando o autor do conteúdo ("por X"), não quem prendeu.
- **No contrato, o campo é `presoPorNome`** (`string | null`), separado de `nota.autorNome` e
  `pagina.autorNome`. Não vai id: nada na tela decide por ele.

## Entregáveis

> Relatório da task: pasta `p-145-quem-prendeu-no-quadro/` ao lado desta spec. Capturas e saídas
> brutas: `.artifacts/p-145-quem-prendeu-no-quadro/`.

1. Migration `0043`: `quadro_lugar.usuario_autor_id` anulável, com FK para `usuario`, e `DOWN`.
2. Backend: o repositório grava o usuário nos três caminhos que criam lugar (nota nova, "Prender no
   quadro", "Levar para o meu quadro") e devolve o nome dele na leitura.
3. `presoPorNome` no `QuadroLugarDto`, no REST e no evento `quadro:lugar-alterado`.
4. Tela: documento e foto mostram "preso por X" no papel, e o cabeçalho do inspetor mostra o nome
   (`Documento · X`), como no protótipo.
5. `docs/SCHEMA.md`, contratos OpenAPI gerados e `docs/context/` atualizados.

## Critérios de Aceite

- `db:migrate` → `db:rollback` → `db:migrate` sem erro numa cópia do banco.
- Teste do repositório no PostgreSQL local (`TESTAR_POSTGRES_QUADRO=1`) confirma o nome gravado e
  o `null` do lugar sem autor.
- Testes, lint e builds dos três workspaces passam (falhas anteriores relatadas à parte).
- Ao vivo, com o app real: documento e foto recém-presos mostram "preso por X" na resposta do REST,
  no evento recebido por outro usuário e na tela; o lugar criado por "Levar para o meu quadro" mostra
  o mestre; um lugar anterior à migration não mostra a linha nem quebra.
- Gate visual (`design-fidelity` + `verify`) em `1920×1080` e `360×800`, contra o rodapé "por X" da
  nota, que é o análogo já aprovado.

## Fora de Escopo

- Página do Caderno no quadro (`quadro-03`).
- Mostrar data de quando foi preso, ou histórico de quem moveu ou tirou.
- Preencher quem prendeu nos lugares antigos.

## Dependências

`quadro-01` e `quadro-02` (em `done/`).

## Riscos e Mitigação

- A `0042` já está aplicada em produção: nada nela muda; só a `0043`.
- O deploy da tela e o do backend não saem juntos: a tela precisa aceitar `presoPorNome` ausente.
