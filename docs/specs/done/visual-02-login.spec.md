# visual-02-login.spec.md

> Parte 2 de [visual-site-v5](../backlog/visual-site-v5.spec.md). Depende da parte 1.

## Objetivo

Login e criar conta no centro da tela, com o emblema e o nome iluminados e a parede que racha e sangra.

## Entregáveis

1. **A parede**, em `modules/autenticacao/parede/`, um arquivo por assunto. Está pronta na amostra
   (`02-login.patch`).

   | Arquivo | O que faz |
   | --- | --- |
   | `roteiro-parede.ts` | O que acontece e em que segundo |
   | `medidas-parede.ts` | Onde estão o emblema, o nome e os furos |
   | `rachaduras-parede.ts` | Desenha as rachaduras |
   | `recortes-parede.ts` | Recorta o emblema e o nome |
   | `gotas-parede.ts` | Onde o sangue escorre |
   | `sombreadores-parede.ts` | A luz, o concreto e o sangue, na placa de vídeo |
   | `pintor-parede.ts` | Junta tudo e pinta um quadro |
   | `parede.component.*` | A peça que as duas páginas usam |

2. **A sequência**, aprovada pelo autor: tudo calmo na luz branca; num momento sorteado (entre 5 e
   30 segundos na primeira vez na tela, e entre 10 segundos e 1 minuto nas voltas seguintes), abre a primeira rachadura e sangra um pouco; as rachaduras aumentam; o sangue
   cobre o emblema e depois o nome; fica coberto uns 10 segundos; as luzes apagam de uma vez; recomeça.
3. **Login e criar conta** com `app-parede` e `app-cartao`, e um estilo só para as duas
   (`formulario-acesso.scss`). Senha visível, erros, retorno e links ficam como estão.
4. **A barra some nessas duas telas**, mas os avisos e as confirmações continuam. É por eles que o erro de
   login aparece.

## Critérios de Aceite

- `/login?parede=20` para a parede no segundo 20 do evento, só em desenvolvimento. Comparar os segundos 5,
  12, 30, 40 e 44.5 com `docs/design/examples/site-v5/imagens/`.
- Login e criar conta cabem sem rolar em `1920×1080`, `1366×700` e `360×700`.
- Com menos movimento pedido no aparelho, a parede fica parada. Sem placa de vídeo, fica a foto do concreto
  com o emblema branco, e o login funciona.
- Sair do login para de desenhar.
- No apagão, quem está digitando continua vendo o formulário.
- Os testes de rotas, do layout e do roteiro da parede passam.
- **Num computador e num celular de verdade, a animação não engasga.** A amostra só foi testada sem placa de
  vídeo.

## Fora de Escopo

- Os atalhos do login para Simulação e Regras, que ainda são áreas desligadas no site da 5.0.0.
- Mudar o que a API de autenticação faz.

## Dependências

[visual-01-base](../done/visual-01-base.spec.md) e [`02-login.patch`](../backlog/visual-site-v5/amostra/02-login.patch).

## Decidido pelo autor

Sem a barra, quem não entrou perderia o botão Tema e o acesso a Novidades nessas duas telas. Os dois ficam,
pequenos, embaixo da placa (30/12/2026).

A luz vaza pelos próprios recortes: os raios saem das bordas do emblema e das letras. Aqui ela fica
diferente da cópia, a pedido do autor, que achou a de lá estranha (30/12/2026).
