---
name: gerenciamento-de-impacto
description: >
  Medir o impacto antes de alterar algo usado em vários lugares — ícone, glifo, primitivo de
  shared/ui, botão, token, cor, SCSS de tema, classe BEM, regra pura dos motores, DTO, enum,
  service, evento, no frontend/, no frontend-v5/ ou na API — e antes de reaproveitar um item
  existente num uso novo. Use ao trocar, redesenhar, renomear, remover ou mudar
  comportamento/assinatura de qualquer coisa compartilhada, quando o hook avisar "Gerenciamento de
  impacto", ou quando algo mudou "sozinho" numa tela que ninguém tocou ("o ícone virou outro", "o
  botão mudou na tela X").
---

# Gerenciamento de Impacto — quem mais muda quando isto muda?

> As regras de arquitetura vivem em `CLAUDE.md`/`AGENTS.md`, `docs/CONVENTIONS.md` e, no visual, em
> `docs/design/DESIGN.md` (`frontend/`) e `docs/design/site-v5/VISUAL.md` (`frontend-v5/`). Em
> conflito, o documento vence e esta skill é corrigida. O que esta skill carrega de próprio é a
> **ordem de execução**, a **regra de decisão do autor** e os **pontos cegos** da busca.

Origem: o botão "Trocar senha" do Perfil exibia a medalha de `patente`, um ícone com sentido próprio
pego emprestado. Ninguém mediu o impacto nem na entrada nem depois.

## Regra do autor: tudo tem impacto

Todo consumidor de um item compartilhado é avaliado, um por um — não só o que motivou a tarefa.
Consumidor que muda **além do que o pedido nomeou** para a tarefa: leve ao autor o mapa e uma
recomendação antes de aplicar. Seguir sem perguntar só quando o pedido cobre explicitamente
todos os consumidores ("todos os botões primários", "o token `--accent` inteiro") — e mesmo
assim o mapa vai no fecho. "Troca o ícone X" ou "muda a função Y" nomeia o item, não cobre os usos.

O impacto corre nos dois sentidos:

- **Para fora** — alterar o item muda todos os seus consumidores, inclusive os que só o pegaram
  emprestado.
- **Para dentro** — reaproveitar um item com sentido próprio prende o uso novo à evolução
  daquele sentido. Ícone com nome de conceito (`patente`, `caderno`, `duplicar`) não serve a
  outro conceito: crie um próprio (precedentes: `caderno` × `anotacoes`, `vincular` × `duplicar`,
  `senha` × `patente`). Variante/primitivo genérico (`editar`, `excluir`, `app-botao`) pode ser
  reaproveitado no mesmo sentido.

## Os dois sites são separados

`frontend/` e `frontend-v5/` têm cada um os seus primitivos, ícones e tokens: mudar um **não** muda o
outro. O que atravessa os dois é `shared/` e a API. Passado um arquivo de um site, o script fica nele; o
`--simbolo` **não** separa: descarte o outro site e confira de onde cada um importa, porque há
**homônimos** (`rolarFormula` existe na `v4` e na `v5`).

## Ordem de execução

1. **Nomear a mudança.** Qual item, em qual site, e que tipo de mudança: aparência, comportamento,
   contrato/assinatura (campo, parâmetro, retorno, seletor, nome) ou sentido.
2. **Levantar consumidores** com o script — ponto de partida, não prova:
   ```bash
   npm run impacto -- <arquivo>          # importadores TS (também pelo pacote e index.ts), seletor, @use, var(--x)
   npm run impacto -- --icone <nome>     # ícone, nos dois sites
   npm run impacto -- --simbolo <Nome>   # identificador, classe BEM, valor de enum, evento
   ```
   Depois cubra os pontos cegos do tipo do item (tabela abaixo).
3. **Classificar cada consumidor** em uma das quatro classes:
   - **pedido** — é o alvo da tarefa;
   - **acompanha** — muda junto e o efeito é o mesmo desejado;
   - **destoa** — muda, mas o sentido ali é outro (empréstimo, contexto diferente);
   - **quebra** — deixa de compilar, de casar o contrato ou de funcionar.
4. **Decidir.** Só **pedido** e **acompanha** explicitamente coberto → aplique. Qualquer
   **acompanha** não nomeado, **destoa** ou **quebra** → mapa ao autor com as opções:
   alterar o compartilhado para todos · criar item/variante nova só para o pedido · separar
   antes o consumidor emprestado (dar a ele item próprio) · não alterar. Ampliar primitivo de
   `shared/ui/` é sempre decisão do autor (`CLAUDE.md`, "Biblioteca de componentes"). Consumidor com
   mudança não commitada de outra sessão: não edite, diga ao autor.
5. **Aplicar e verificar consumidor por consumidor.** UI: `design-fidelity` + `verify` também nas
   telas consumidoras afetadas, não só na do pedido. Regra de jogo: `regras-do-jogo`. Dado que
   propaga: `tempo-real`. Contrato: typecheck, build e testes dos workspaces tocados (`task-flow`).
6. **Registrar.** O mapa de impacto vai no relatório da spec (ou no fecho da tarefa).
   Empréstimo/divergência achado fora do escopo → `PROBLEMS.md`, nunca diff desta tarefa.

## Onde procurar — e o que o script não vê

| Item | Comando | Ponto cego a conferir à mão |
|---|---|---|
| Ícone | `--icone <nome>` | nome vindo de dado (`icone: 'x'` em abas/menus, `icones-dominio.ts`), ternário em `[nome]`, nome montado (`dano-${tipo}`), alias em `glifo()`, teste de assinatura em `icone.component.spec.ts`; no `frontend-v5/`, dois nomes podem usar o mesmo desenho (`Link`, em `icones-lucide.ts`) |
| Primitivo `shared/ui/` | `<arquivo .ts>` | input com default novo muda quem não o passa; classes de receita no SCSS do consumidor |
| Token / tema | `<_tokens.scss>` | na 4.1.x são **duas** cópias (`docs/design/tema/` e `frontend/src/styles/tema/`, `P-126`); `tailwind.config.ts`; `color-mix` |
| Classe BEM / SCSS | `--simbolo <classe>` | classe montada por interpolação/`[class.x]`; cópia local de `.botao` encapsulado |
| Regra pura (`shared/src/motores`) | `<arquivo .ts>` e `--simbolo <funcao>` | ver "Fachada" abaixo; consumidores derivados e gravado × efetivo → `regras-do-jogo` |
| DTO / campo | `--simbolo <NomeDto>` e `--simbolo <campo>` | SQL dos repositórios e entidades (alias de coluna), JSONB `dados` e `docs/SCHEMA.md`; build do `shared` antes de testar o backend |
| Enum | `--simbolo <VALOR>` | tabela `tipo_*` e migrations → `sql-migrations`; `switch` exaustivo; rótulos na UI |
| Evento / sala | `--simbolo <evento>` | emissores e assinantes nos dois sites → `tempo-real` |
| Service / método | `--simbolo <metodo>` | injeção por outro módulo; ponte gateway → `EncontroService` |

**Fachada.** Passado um arquivo, o script lista quem importa **qualquer** export dele, direto ou por
`index.ts`: filtre pela função que muda. Quem chega à regra por um objeto, como `combate.validarFormula`
da `shared/src/motores/motor.ts`, não importa o nome e não aparece: veja se a função está lá.

## Formato do mapa de impacto

```markdown
### Impacto — <item> (<tipo de mudança>)
Busca: `…` → N consumidores; pontos cegos conferidos: …
| Consumidor | Classe | Decisão |
|---|---|---|
| `caminho/arquivo:linha` (tela/uso) | pedido · acompanha · destoa · quebra | aplicar · item próprio · autor decidiu … |
```

## Gatilho automático (Claude Code)

`scripts/agentes/hook-impacto.mjs` (registrado em `.claude/settings.json`) injeta o lembrete quando o
arquivo editado fica numa zona compartilhada (`CONFIG.zonas` de `scripts/impacto.mjs`) ou tem 3+
consumidores diretos, uma vez por arquivo por sessão, sem bloquear. Ele chega **depois** da primeira
edição: se ela já mudou o sentido para algum consumidor, trate como mudança ainda não aprovada.
Só dispara nas ferramentas de edição: **arquivo mudado por comando ou script não avisa**, e a contagem
dele tem os mesmos pontos cegos. O Codex não tem o hook: segue esta skill pela linha de `AGENTS.md`.

## Armadilhas

- **Contagem alta não é risco alto, nem o inverso.** `icone.component.html` tem centenas de
  consumidores, mas o impacto real é só o dos glifos tocados; um service com 2 consumidores pode
  quebrar o tempo real inteiro.
- **"Literal (conferir se é ícone)"** inclui falsos positivos (`[value]="patente"`, rotas,
  chaves de estado). Leia a linha antes de classificar.
- **Teste verde não mede impacto visual.** Mudança de glifo, token ou default de primitivo passa
  em build/lint/teste e só aparece na tela do consumidor.
