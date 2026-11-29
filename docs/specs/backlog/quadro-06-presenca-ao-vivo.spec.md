# quadro-06-presenca-ao-vivo.spec.md

> Task 6/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).
> O pedido do autor é ver as mãos das outras pessoas no quadro, como num tabletop.

## Objetivo

Mostrar ao vivo quem está no quadro: a mão de cada pessoa, o item que ela arrasta se movendo junto
e o fio que ela está puxando. Nada disso é gravado.

## Entregáveis

1. **Canal de presença do quadro**, no molde da presença do Caderno do esquadrão
   (`campanha.gateway.ts`, `caderno-esquadrao:presenca`):
   - o cliente envia e o gateway só retransmite, sem decodificar nem persistir;
   - a retransmissão é limitada a uns 20 envios por segundo por conexão.

   A presença carrega:
   - o quadro;
   - a posição da mão em coordenadas do mundo;
   - o item segurado e a posição dele durante o arrasto;
   - a origem do fio sendo puxado.

   A identidade vem do servidor (usuário e papel), nunca do payload.
2. **Quem vê a presença de quem:**
   - no quadro dos jogadores, jogadores, mestre e espectador veem as mãos de jogadores e mestre,
     como no protótipo. O mestre não segura itens ali, porque é só leitura. O espectador não emite
     presença;
   - no quadro do mestre não há presença, porque só ele vê;
   - quem segura um item privado não revela a posição desse item para quem não pode vê-lo.
3. **Mão na tela:**
   - ícone de mão aberta e fechada (segurando) na cor da pessoa, com o nome;
   - a cor é a mesma da presença do Caderno;
   - o movimento é suavizado entre atualizações e respeita `prefers-reduced-motion`.
4. **Item segurado por outra pessoa:**
   - aparece com o contorno na cor dela e o nome;
   - tentar arrastá-lo mostra "<nome> está segurando este item";
   - ao soltar, vale a gravação dela (a `quadro-01` já decide a última gravação).
5. **Linha "No quadro"** acima do mural:
   - avatares de quem está ali, com "você" marcado;
   - a última ação ("Codex moveu …"), vinda dos eventos de gravação;
   - estado da conexão.
6. **Saída e queda:** a mão some quando a pessoa sai, perde a conexão ou fica parada mais de 60 s.

## Critérios de Aceite

1. Com dois jogadores em duas sessões, cada um vê a mão do outro, o item se movendo durante o
   arrasto e o fio sendo puxado, sem recarregar.
2. O espectador vê as mãos e não aparece como mão. A mão do mestre aparece no quadro dos jogadores
   e nunca segura item.
3. Nada de presença é gravado no banco, e o gateway não decodifica o payload. Há teste de gateway
   para a retransmissão, para o limite e para a identidade vinda do servidor.
4. Arrastar um item privado não move nada na tela de quem não pode vê-lo.
5. Gate visual em `1920×1080` e `360×800`, com capturas em `.artifacts/quadro-06-presenca-ao-vivo/`:
   - duas mãos;
   - item segurado por outra pessoa;
   - aviso de "está segurando";
   - fio sendo puxado;
   - linha "No quadro".
6. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Seguir a vista de outra pessoa.
- Chat ou reações.
- Presença no quadro do mestre.

## Dependências

- `quadro-02-mural` em `done/`.
- Skill `tempo-real`.
- `docs/specs/done/caderno-esquadrao-colaborativo.spec.md`, pela presença como referência.
