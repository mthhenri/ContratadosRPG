# m13-14-celular-e-computador.spec.md

> Task 14 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 32 do plano. É a
> última antes da publicação (m13-15), que só anda com autorização do autor.

## Objetivo

Provar que a ficha 5.0.0 serve para jogar, no computador e no celular, e corrigir o que impedir isso.

## Entregáveis

1. **As 24 fichas de prova montadas pela tela**, do "Criar ficha" até o último número, comparadas com os 1.430 esperados.
   A ficha lida do banco dá os números, e os que aparecem na tela são os mesmos.
2. **Um turno completo**, nos dois tamanhos: Iniciativa, movimento, ataque com habilidade, dano, uma reação e o fim do
   turno. O movimento é o Deslocamento à vista: a ficha não tem mapa.
3. **Duas pessoas na mesma ficha:** partes diferentes ao mesmo tempo, e dois golpes simultâneos.
4. **Um minuto sem internet** no meio de uma edição, sem perder nada.
5. **Tudo do livro cabe numa ficha:** cada habilidade, item, modificação, Amplificador e fragmento.
6. **A lista do que só existe no computador**, para o autor aprovar.
7. **Dois ajustes da criação**, vindos das dúvidas da m13-13:
   - Amaldiçoado pelo Passado dá outra Área inteira, com 3 a 4 assuntos, também a quem tem Peculiaridade;
   - a ficha guarda os pontos de atributo do Treinamento e do Instrutor de Esquadrão, e a contagem os mostra na conta.

## Critérios de Aceite

1. Os critérios 7 a 15 do milestone passam, com a evidência no relatório.
2. Nenhuma tela da ficha tem rolagem para o lado em 1920×1080 nem em 360×800.
3. Toda ação do turno existe nos dois tamanhos.
4. O que falhar é corrigido aqui, com teste, ou vai para o `PROBLEMS.md` com o motivo.
5. Uma ficha gravada antes dos campos novos continua abrindo.

## Fora de Escopo

- Publicar (m13-15), trazer ficha da 4.1.4 (M14) e as guias de ajuda (tarefa própria).
- Jogar com outras fichas na campanha: M15.

## Decisões de implementação

- **O esperado não muda.** Se a tela der um número diferente do das fichas de prova, o erro é da tela ou do motor, e
  volta para o autor se for de regra.
- **Os dois ajustes do item 7 são leitura do livro ainda por confirmar com o autor.** Ficam em campos próprios, fáceis
  de tirar.
