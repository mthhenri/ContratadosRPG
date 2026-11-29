# P-145 — relatório de implementação e verificação (2026-11-29)

**Análogo visual:** o rodapé "por X" da nota, já aprovado na `quadro-02`. A linha "preso por X" usa o
mesmo elemento e a mesma classe (`quadro-papel__autor`); nenhum estilo novo.

## Migration

`0043` — coluna anulável, sem `DEFAULT`, com FK. Numa cópia do banco de desenvolvimento:
`db:migrate` → `db:rollback` → `db:migrate` sem erro; os 527 lugares existentes ficaram `null`.
Depois, aplicada no banco de desenvolvimento. Em produção, o deploy a aplica.

## Impacto

| Item alterado | Consumidores | Efeito |
|---|---|---|
| `QuadroLugarDto.presoPorNome` (campo novo) | projeção do backend, store e componentes do quadro | aditivo; a tela aceita o campo ausente |
| `QuadroLugarInternoCriarDto.usuarioAutorId` | só o `QuadroRepository` | os três caminhos que criam lugar o informam |
| `autorDoLugar` | cabeçalho do inspetor | documento e foto passam a dizer `Documento · X`, como no protótipo |
| `app-quadro-papel` | mural e prévia do inspetor | a linha aparece nos dois |
| Contratos OpenAPI | regenerados | só o campo novo |

## Gates

| Gate | Resultado |
|---|---|
| `shared` testes | 1.359 verdes |
| `backend` testes | 1.436 verdes (101 pulados, os de PostgreSQL) |
| `quadro-postgres.spec` com `TESTAR_POSTGRES_QUADRO=1` | verde: nome gravado, e `null` no lugar sem autor |
| `frontend` testes (`P-138` contornado) | 3.915 verdes; a execução sai com erro pelas duas exceções do `P-144`, anteriores |
| `npm run lint` | sem erros (só os avisos já existentes) |
| `frontend` build | ok, com o aviso de orçamento conhecido (`P-004`) |
| `backend` compilação | `tsc -p tsconfig.build.json` para uma pasta temporária |

O `nest build` **não** foi rodado: ele apaga o `dist` usado pelo backend em execução.

## Ao vivo

Backend (3100) e frontend (4300) de desenvolvimento, que já tinham recarregado o código novo.
Roteiro por REST, três sockets na sala da campanha e navegador (mestre e duas jogadoras), sem falha:

- documento e foto trazem quem prendeu no REST e no `quadro:lugar-alterado`, a outro jogador e ao
  mestre; outra pessoa mover o item não troca o nome;
- "Levar para o meu quadro": o lugar novo é do mestre, no REST, no evento e no `GET`; os jogadores
  não recebem o evento, e o lugar deles não muda;
- lugar sem registro (coluna zerada por SQL, como os anteriores à `0043`): vem `null`, sem linha no
  papel, e o inspetor diz só "Documento";
- tela de quem observa recebe o documento preso por outra pessoa sem recarregar;
- `1920×1080`, `1366×768`, `960×1080` e `360×800`: sem overflow nem vazamento da linha, mesmo
  tamanho, opacidade e caixa da assinatura da nota, nome longo quebrando dentro do papel, sem erro
  de console. Capturas em `.artifacts/p-145-quem-prendeu-no-quadro/` (locais).

## Revisão independente

Subagente `revisor`, só leitura, sobre o diff completo: nenhum achado (migration, os três caminhos de
gravação, leitura, audiência, deploys separados e tela).

## Limites

- Tema claro não foi capturado: a linha usa a mesma regra da assinatura da nota, sem cor própria.
- Toque não exercitado; nenhum controle mudou.
- Com nome longo, o cabeçalho do inspetor ocupa três linhas, como já acontecia no da nota.
- `P-146` (inspetor da foto abre rolado no celular) é anterior à mudança e ficou registrado.
- Os roteiros deixaram usuários `p145_*` e campanhas "P-145 Estação …" no banco de desenvolvimento.
