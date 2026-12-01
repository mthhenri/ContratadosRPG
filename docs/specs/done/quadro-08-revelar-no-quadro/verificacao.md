# quadro-08 — verificação e impacto

> Anexo de [`quadro-08-revelar-no-quadro.spec.md`](../quadro-08-revelar-no-quadro.spec.md). Evidência local em
> `.artifacts/quadro-08-revelar-no-quadro/` (ignorada pelo Git); este texto não depende das imagens.

## O que mudou

- `POST /quadro-documento/:documentoId/revelar` (`QuadroService.revelarDocumentoNoQuadro`): só o mestre; revela,
  se preciso, e prende no quadro dos jogadores. Idempotente. Escolha de posição e gravação sob
  `travarQuadro`, com emissão depois do commit.
- `QuadroLugarDto.presoPeloMestre` (calculado no SQL; sem migration) dá o selo "Do mestre".
- Frontend: "Revelar no quadro" / "Mostrar no quadro dos jogadores" no ⋯ do documento da cena e da Biblioteca;
  destaque "Chegou agora" (30 s ou primeira interação; sem animação em `prefers-reduced-motion`);
  `?mostrar=<documentoId>` na tela do quadro.
- `frontend/proxy.conf.json` passou a encaminhar `quadro-documento`. **Quem já tem `ng serve` aberto precisa
  reiniciá-lo.**

## Leituras da spec

- **"Área livre visível":** o servidor não sabe o que cada pessoa vê. Vale um espaço livre dentro da região que o
  quadro já ocupa, com tamanho estimado dos papéis; sem espaço, zona "Do mestre".
- **"Mestre prendeu …":** a linha "No quadro" usa o nome do membro, como nas demais ações.
- Documento que um **jogador** tinha prendido e o mestre revela de novo só reaparece: não vira ato do mestre.

## Impacto

`QuadroLugarDto` ganhou um campo obrigatório (fixtures atualizadas). `QuadroMural` e `QuadroPapel` valem para
todas as telas do quadro. `CenaInvestigacao` ganhou o método `mostrarQuadro()`; os outros dois consumidores não
mudam. O ⋯ do documento ganhou um item para o mestre (testes de menu atualizados).

## Gates

| Gate | Resultado |
|---|---|
| `shared` | 1.375 testes passam |
| `backend` testes, lint, build | 1.498 passam (101 pulados); 0 erros |
| `frontend` testes | por pasta: `quadro` 140, `cena` 182, `documento` 216 |
| `frontend` lint e build | 0 erros; aviso de orçamento é a `P-004` |
| `repo:test`, `repo:verificar` | passam |

**Não rodado:** as demais pastas de teste do frontend; o spec de Postgres do repositório (só roda com flag), embora
o SQL de `presoPeloMestre` tenha sido exercitado no stack real.

## Ao vivo (Playwright, mestre e jogador, 1920×1080 e 360×800)

Análogos: o menu ⋯ do documento (quadro-07) e o selo "Nova" do papel.

- Revelar na cena: o jogador recebe **sem recarregar**, com "Do mestre", "Chegou agora" e a linha "No quadro";
  o destaque sai no primeiro clique.
- "Mostrar no quadro dos jogadores" na cena (desktop e celular) e a ação na Biblioteca.
- REST: jogador pedindo para revelar documento oculto recebe 404; jogador move o item (200); mestre não (403).
- **Achados só ao vivo, corrigidos:** a rota não passava pelo proxy do dev server (404); no celular, "Mostrar"
  deixava o mestre na aba Documentos.

Na verificação, a rota nova foi redirecionada pelo navegador de teste, porque o `ng serve` em uso era anterior à
mudança do proxy.

**Não observado:** tema claro, toque real, leitor de tela, `prefers-reduced-motion` e a gaveta em largura média.

## Revisão independente

Sem furo de permissão nem vazamento. Corrigidos: corrida no posicionamento (podia criar duas zonas "Do mestre"),
papel caindo sobre página alta, evento em dobro e dispensa do destaque só por Enter.

## Limites aceitos

- `presoPeloMestre` olha o papel **atual** de quem prendeu: transferir o cargo muda o selo de lugares antigos.
- A revelação acontece antes de gravar o lugar; se a gravação falhar, o documento fica revelado e repetir a ação
  resolve.
- Quem estava desconectado na hora não vê "Chegou agora".
- O item pode chegar fora da vista de quem está olhando outra parte do mural; a linha "No quadro" avisa.
- "Mostrar" pela Biblioteca flutuante aberta numa cena leva à tela do quadro.
