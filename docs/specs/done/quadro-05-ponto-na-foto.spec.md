# quadro-05-ponto-na-foto.spec.md

> Task 5/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).

## Objetivo

Permitir marcar um **ponto** numa foto do quadro, como a porta do porão na planta, e puxar um fio
a partir dele.

## Entregáveis

1. **Âncora de ponto** no formato JSONB reservado pela `quadro-01`. Guarda a posição normalizada
   (x e y de 0 a 1 sobre a imagem) e um rótulo opcional de até 40 caracteres. O ponto é do
   **fio**, não da foto: cada quadro marca os pontos que quiser, e a teoria do mestre continua
   fora do quadro dos jogadores.
2. **Marcar o ponto:**
   - com a foto selecionada, "Marcar ponto" e um clique na imagem criam o ponto e entram no modo
     Ligar com a origem nele;
   - pelo teclado, setas movem uma mira sobre a imagem e Enter confirma.
3. **No quadro:**
   - o ponto aparece como um círculo vermelho pequeno sobre a foto, e o fio sai dali;
   - ao passar o mouse, aparece o rótulo do ponto;
   - a posição acompanha a largura do lugar.
4. **Inspetor do fio:** mostra "Ponto na foto", o rótulo e a ação para remarcar o ponto.

## Critérios de Aceite

1. O ponto fica no mesmo lugar da imagem ao mover a foto, ao dar zoom e em outra largura. Há
   teste de `shared/` para a conversão.
2. Um ponto marcado no quadro do mestre não aparece no quadro dos jogadores.
3. Gate visual em `1920×1080` e `360×800`, com capturas em `.artifacts/quadro-05-ponto-na-foto/`:
   - marcar o ponto com mouse e com teclado;
   - fio saindo do ponto;
   - rótulo.
4. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Desenhar áreas, setas ou recortes sobre a foto.
- Editar a imagem.
- Ponto em documento de texto.

## Dependências

`quadro-02-mural` em `done/`.

## Decisões do autor (2026-11-29)

1. **A foto aparece inteira** na polaroide, na proporção real, com limite de altura para imagens
   muito compridas (hoje era cortada em 3:2).
2. **O ponto é marcado numa janela** com a imagem grande, não sobre a foto do mural.
3. **O `P-146` é corrigido junto** (o inspetor da foto no celular abre sem o cabeçalho).

## Desenho da execução

- **Âncora:** `{ tipo: PONTO, x, y, rotulo }`, só na **origem** do fio e só em foto. `rotulo` vazio
  vira `null`.
- **Rótulo e remarcar** ficam no inspetor do fio; alterar o fio aceita a âncora de ponto nova, só
  num fio que já sai de um ponto.
- Dois fios podem ligar o mesmo par quando saem de pontos diferentes.
- **Janela:** clique marca; pelo teclado, setas movem a mira (1%, com Shift 5%) e Enter confirma.
  Marcar fecha a janela e entra no modo Ligar; `Esc` desiste.
- **No mural:** o círculo fica na camada dos pinos (coberto por outro papel, some), gira com a foto,
  mostra o rótulo ao passar o mouse ou focar e, clicado, seleciona o fio.
