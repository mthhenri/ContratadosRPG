# visual-03-barra.spec.md

> Parte 3 de [visual-site-v5](../backlog/visual-site-v5.spec.md). Depende das partes 1 e 2. Não tem amostra: a
> referência são as imagens `barra-*.jpg` e a cópia (`js/casca.js`, `css/base.css` e `css/marca.css`), em
> `docs/design/examples/site-v5/copia/`. O levantamento do código de hoje está em
> [levantamento.md](visual-03-barra/levantamento.md).

## Objetivo

Trocar a barra de cima por uma lateral de gavetas no computador e por uma barra de baixo no celular.

## Entregáveis

1. **Uma lista só de gavetas**, num arquivo que não desenha nada: recebe quem está logado e a campanha
   aberta e devolve as gavetas com os itens. O computador e o celular leem a mesma lista.

   | Gaveta | Quando aparece | Itens de hoje |
   | --- | --- | --- |
   | Contratados | Sempre a primeira | Campanhas, Fichas e, para administrador, Admin |
   | Nome da campanha | Dentro de uma campanha | Campanha, Cenas, Quadro, Biblioteca, Calendário |
   | Nome da pessoa | Sempre a última | Perfil, Novidades com a versão, Tema, Encerrar sessão |

   Sem sessão, a última gaveta mostra Entrar, Novidades e Tema. Simulação, Regras, Ferramentas e "Esta
   ficha" entram quando existirem na 5.0.0.
2. **Barra lateral.** 216 px, emblema e nome no alto, uma gaveta aberta por vez, item atual com uma barra de
   3 px na cor do site. "Recolher" fica no pé.
3. **Barra recolhida.** 66 px, só ícones. Abaixo de 1240 px de largura ela já começa assim. Clicar numa gaveta
   abre os itens ao lado, e **a barra continua recolhida**. Só o botão do pé abre a barra. A escolha fica
   guardada no navegador, com `chaveNavegador()`.
4. **Celular**, abaixo de 820 px, um corte novo em `_breakpoints.scss` (o `bp.mobile` é 560 px). Uma linha em cima, com o emblema e o nome. Embaixo, 60 px com até quatro
   atalhos e Mais, que sobe um painel com todas as gavetas.
5. **O contexto da campanha.** Hoje as páginas só informam o nome dela, pelo `TopbarContextoService`. A
   gaveta precisa também do identificador e do papel da pessoa.
6. **Altura.** Dez arquivos, além do próprio layout, descontam `--altura-topbar`. No computador ela vira `0px`. No celular, vira a
   altura da linha de cima, e a barra de baixo ganha um token próprio.

## Critérios de Aceite

- Nada da barra de hoje se perde: versão das regras, novidades com o ponto de versão nova, contexto,
  Campanhas, Fichas, Admin, tempo real offline, tipo da conta, Perfil, Tema, Encerrar sessão e Entrar.
- Dá para usar tudo pelo teclado. `Escape` fecha a gaveta ao lado e o Mais, e o foco volta para o botão que
  abriu.
- As janelas (`/janela/...`) e o acesso negado continuam sem barra.
- A ficha, a campanha, o Quadro e o Calendário continuam ocupando a altura certa, sem rolagem dupla.
- Os testes do layout são reescritos para a barra nova, com a mesma cobertura.
- Conferido em `1920×1080`, `1366×700` e `360×800`, nos dois temas.

## Fora de Escopo

- As abas de pasta da ficha e da campanha, que vêm com essas telas.
- O item "Todas as telas", que só existe na cópia.

## Dependências

[visual-01-base](../done/visual-01-base.spec.md) e [visual-02-login](../done/visual-02-login.spec.md).

## Perguntar ao autor

A cópia não mostra dois avisos que a barra de hoje tem.

- [DECIDIDO pelo autor] "Regras 5.0.0" em letra pequena no pé da barra e no fim do Mais.
- [DECIDIDO pelo autor] "Tempo real offline" acima do pé da barra e, no celular, numa faixa embaixo da linha de cima. Na barra recolhida, só o ponto, com o texto na dica.
