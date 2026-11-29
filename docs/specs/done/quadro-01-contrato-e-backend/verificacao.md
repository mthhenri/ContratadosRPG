# quadro-01 — relatório de implementação e verificação (2026-11-29)

## Decisões tomadas na implementação

- **Cargo do quadro em tabela própria (`tipo_quadro`)**, e não em `tipo_documento_organizacao`: aquela
  descreve a organização em pastas da Biblioteca, e o quadro não deve mudar junto com ela.
- **Largura do papel** atribuída pelo servidor, pela forma do item (nota 250, documento 270, foto 250,
  página 340, as do protótipo). O cliente não a envia.
- **Cargo de origem da nota** gravado em `quadro_nota`.
- **Contrato sem campo por leitor:** o mesmo objeto viaja no `GET` e no evento. Em lugar de
  "posso editar" em cada item, o cliente deduz pelo papel, autor e "Só eu vejo". Para "Já está no seu
  quadro", o `QuadroDto` traz `itensNoQuadroMestre`, só para o mestre.
- **Eventos carregam o objeto** (o cliente aplica); `quadro:removido` leva só ids.
- **Rotas:** `GET campanha/:id/quadro` e `quadro-jogadores`; criação em `campanha/:id/quadro-*`;
  alteração em `quadro-*/:id`; "levar" em `POST quadro-lugar/:id/mestre`. Entrada nova no proxy de
  desenvolvimento.
- **Gancho sem dependência circular:** porta injetada. `QuadroPropagacaoService`, em módulo próprio que
  não conhece Documento nem Caderno, é chamada por eles. A remoção é em duas fases: lê antes (enquanto
  a privacidade se sabe), apaga pelo item e emite depois.
- **Membro removido:** as notas dele ficam (conteúdo do esquadrão). A página **privada** dele deixa de
  ser lida no quadro, como já deixa no Caderno.

## Impacto

| Item alterado | Consumidores | Efeito |
|---|---|---|
| `DocumentoService.revelarDocumento` | controller e `CenaDocumentoService` | os dois passam a atualizar o quadro |
| `DocumentoService.ocultarDocumento` / `removerDocumento` | controller | idem |
| `PaginaCadernoService.excluirPagina` / `excluirPaginaEsquadrao` | controller | tiram lugares e fios |
| `PaginaCadernoService.recuperarPaginaDoQuadro` (novo) | `QuadroService` | nenhum consumidor antigo muda |
| Gateway: sala `campanha:<id>:usuario:<id>` | `campanha:entrar`, `campanha:sair`, recalibração de papel | entram e saem junto com as salas de papel; nenhum evento antigo usa a sala |
| `frontend/proxy.conf.json` | `ng serve` | precisa reiniciar para ler a regra nova |

Nenhuma tela mudou: a tarefa não tem UI, então não há gate visual.

## Verificação

- `shared`: 1.359 testes e os 3 novos da âncora; lint sem erros; build.
- `backend`: 1.434 testes verdes, 101 pulados (os de banco/API, ligados por variável de ambiente); lint,
  `tsc` e build.
- `quadro-postgres.spec.ts` (`TESTAR_POSTGRES_QUADRO=1`): índice único, as travas do lugar, a gravação
  de nota privada, fios e remoção pelo item, no PostgreSQL real.
- Migration `0042`: aplicada, desfeita e reaplicada numa cópia do banco de desenvolvimento; depois
  aplicada no banco de desenvolvimento.
- **Ao vivo:** 62 conferências com REST e quatro sockets (mestre, autor, outro jogador, espectador)
  contra um backend na porta 3102 sobre a cópia do banco, descartada no fim.
- `repo:test` 14/14.
- `frontend`: 3.837 testes verdes, mas a execução sai com erro por duas exceções não tratadas em
  `detalhe-shell.page.spec.ts`. Nenhum arquivo-fonte do frontend mudou nesta tarefa; registrado como
  `P-144`.

## Revisão independente

Subagente `revisor`, sobre a primeira versão. Cinco achados, todos corrigidos com teste:

1. Corrida em que a gravação de outro jogador desfazia o "Só eu vejo": a condição foi para o próprio
   `UPDATE`.
2. Página privada de quem saiu da campanha continuava legível pelo quadro.
3. `quadro:removido` levava ids que o destinatário nunca viu (documento já oculto; fio com o item
   privado de um terceiro).
4. Resposta REST relia o lugar sem rechecar a visibilidade.
5. Remoção em duas fases podia deixar lugar ou fio órfão: agora apaga pelo item, logo após excluí-lo.

## Limites conhecidos

- Os limites por quadro (500 lugares etc.) são conferidos antes de gravar e podem ser ultrapassados por
  pedidos simultâneos.
- Prender um item no instante exato em que ele é excluído ainda pode deixar um lugar escondido.
- Editar página pelo Caderno ou documento pela Biblioteca **não** emite evento do quadro. A página
  chega na `quadro-03`; para o documento, a `quadro-02` precisa ouvir `documento:alterado`.
- O selo "Nova" fica para a `quadro-02`, com o `createdDate` do item.
- As âncoras de trecho e de ponto têm formato e validador, e são gravadas nulas.
