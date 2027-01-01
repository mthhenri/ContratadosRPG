---
name: tempo-real
description: >
  Alterar ou investigar tempo real, WebSocket, socket, broadcast, gateway, evento, sala ou
  sincronização, nos sites da 4.1.4 e da 5.0.0. Use ao criar ou mudar uma mutação que outra pessoa
  precisa ver, quando o outro usuário não vê a mudança, algo não atualiza sem recarregar, aparece
  duplicado, volta depois de excluído, ou o painel do mestre, o combate ou a lista da campanha estão
  desatualizados. Mapeia quem emite, quem escuta e quem não pode receber.
---

# Tempo real

> Salas, eventos e o que cada um carrega: `docs/SYSTEM.SPEC.md` §9 (aviso novo entra na
> tabela dela; em dúvida sobre o destino, confira o gateway). Quem pode ver o quê: §14. Onde os arquivos vivem: `docs/context/MEMORY.md`. Esta skill dá a ordem da investigação e as armadilhas.

Duas regras não têm exceção: **toda escrita entra por REST** (o socket só avisa, e a presença efêmera da
§9 é a única coisa que o cliente manda) e **o aviso sai depois de gravar**.

## Onde cada peça mora

| Peça | Lugar |
|---|---|
| Emissão (`emitir*`) | `backend/src/core/gateway/campanha.gateway.ts`; só a ficha 5.0.0 emite no seu `ficha-agente.gateway.ts` |
| Entrada e saída das salas | o `gateways/` de `campanha`, `ficha` e `ficha-agente`; troca de papel e revogação movem os sockets no `CampanhaGateway` |
| Nome das salas | `core/gateway/salas.ts` e `salas-ficha-agente.ts` |
| Um módulo reagindo a outro | `AvisosInternos`, ouvido em `listeners/` ou no gateway da feature; o aviso interno não vai ao cliente, mas quem o ouve pode emitir um |
| Cliente | `core/services/tempo-real.service.ts`, **um em cada site** |

`ficha:entrar` e `ficha:alterada` são da 4.1.x; `ficha-agente:entrar` e `ficha-agente:mudou`, da 5.0.0.
A lista da campanha, na 5.0.0, se refaz por vários avisos, não por um só (`campanha-aberta.ts`).

## Ordem

1. **Ache o emissor:** `grep -rn "<método emitir>\|<nome:do-evento>" backend/src`, seguindo o `emitir`
   privado de cada service. Confira que vem depois da gravação e que **todo** caminho que muda o dado
   passa por ele.
2. **Ache quem escuta, nos dois sites:** `grep -rnF '<stream>$' frontend/src/app frontend-v5/src/app`,
   com o nome do stream do serviço (`encontroAlterado$`). Se um site não tem assinante, descubra se a
   tela que mostra o dado existe nele: pode não ter sido copiada, e aí não há o que ligar.
3. **Decida quem não pode receber** antes de escolher a sala e o conteúdo (abaixo).
4. **Siga os derivados:** o mesmo dado costuma aparecer na ficha, no resumo da lista, no combatente
   (`encontro-combatente.mapper.ts`, depois `encontro-revelacao.ts`) e no feed. Para cálculo de jogo, some a
   skill `regras-do-jogo`; para DTO novo, `gerenciamento-de-impacto`.

**Evento novo** passa por: DTO no `shared/` → `emitir*` no gateway → `Subject`, stream e `socket.on` no
serviço de cada site que tem a tela → assinante → dublês (`testing/campanha-de-teste.ts` e os specs).

## Qual formato de aviso

| Situação | Formato | Exemplo |
|---|---|---|
| A sala toda pode ver o conteúdo | objeto para a sala | `campanha:estado-alterado` |
| Cada um vê um recorte, ou há o que esconder | aviso sem o conteúdo; o cliente refaz o GET | `ficha:recortes-alterados`, `calendario:alterado` |
| O recorte é por pessoa e o GET seria caro | um envio por socket, perguntando à service | `emitirEncontroAlterado`, rolagem pública |
| A visibilidade decide a sala | sala escolhida no método | cena `PLANEJADA` e documento oculto só ao mestre |

Na dúvida, o segundo: não há como vazar o que não foi enviado. Os formatos se somam: item que pode ficar
oculto vai sem conteúdo **e** com a sala escolhida por quem via antes **ou** vê depois, senão ocultar não
o tira da tela.

## Armadilhas

- **`campanha:<id>` tem mestre e jogador, não o espectador.** Para alcançá-lo, liste as duas salas; para
  falar com jogadores sem o mestre, `.except(salaCampanhaMestre(id))`.
- **Sala nova de campanha** mexe em quatro lugares: `salas.ts`, `campanha:entrar`, `campanha:sair` e
  `recalibrarSalasCampanhaUsuario`.
- **Quem perde o acesso sai da sala antes** de o dado novo ser emitido (`expulsarUsuarioDaFicha`).
- **`ficha:alterada` chega sem `historia` e `anotacoes`, até para o dono.** Aplicar o payload por cima
  apaga os campos da tela; quem gerencia refaz o GET (`P-080`).
- **O eco da própria ação pode chegar antes da resposta do POST.** Não descarte pelo id da resposta:
  conte as ações em voo (`rolagensLocaisEmVoo`, em `frontend/.../visualizar.page.ts`).
- **Entrar na sala é assíncrono**, na primeira vez e a cada reconexão. O que mudou até a entrada não gera
  aviso, e `reconexao$` dispara antes dela: assine também `campanhaIngressada$` (`fichaAgenteIngressada$`
  na ficha 5.0.0; a 4.1.x não tem) e releia. Em `campanha-aberta.ts`, ele só relê as partes listadas ali.
- **Quem muda de papel** continua com o que já carregou: tela com recorte por papel assina
  `campanhaAcessoAlterado$`.
- **Toda entrada tem a sua saída** (`entrarSala*` e `sairSala*`, contadas por referência).
- **Evento perdido não volta.** Cada tela refaz o GET em `reconexao$.pipe(takeUntilDestroyed())`.
  Nunca `effect` sobre `reconexao()`: tela montada depois de uma queda carrega duas vezes (`P-083`).
- **GET antigo que chega depois** desfaz o que o aviso já pôs na tela: cancele o anterior (`switchMap`)
  ou compare a geração (`P-086`).
- **Lista relida não se junta com o signal atual**, que ressuscita o que foi excluído durante a queda.
  Guarde só o que chegar **enquanto** o GET está no ar (`mesclarFeedRolagens`).
- **Presença e leitura vivem na memória de um processo**, e o envio não cruza instâncias (`P-161`).

## Conferir

Teste unitário não mostra eco, ordem nem sala errada. Ao vivo, com mestre e jogador (e espectador, se a
sala dele é alvo): o roteiro está em [`verify/references/tempo-real.md`](../verify/references/tempo-real.md).

- [ ] Todo caminho que grava o dado emite, depois de gravar.
- [ ] Os dois sites conferidos.
- [ ] Quem não pode ver não recebe, nem o conteúdo nem a identidade.
- [ ] Reconexão, entrada tardia na sala e troca de papel releem.
- [ ] Visto ao vivo, ou dito que não foi.
