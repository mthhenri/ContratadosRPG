# m15-02-link-da-outra-versao.spec.md

> Task 2 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md), passo 41 do plano.

## Objetivo

Quem abre o link de uma campanha no site da outra versão entende o que houve, e nenhum site lê a campanha do outro.

## Entregáveis

1. **`CampanhaVersaoGuard`**, na API: vale em toda rota `campanha/:id/…`, de qualquer módulo.
   - No site da 4.1.4, uma campanha 5.0.0 responde "não encontrada", para membro ou não.
   - No site da 5.0.0, o membro de uma campanha 4.1.4 recebe um conflito (409) que diz a versão dela.
   - Quem não é membro ouve o mesmo "sem acesso" de qualquer campanha alheia, sem saber de versão nenhuma.
2. **O aviso no site novo:** "Esta campanha é das regras 4.1.4.", com o botão que abre a mesma campanha no outro site.

## Critérios de Aceite

1. Nenhuma linha do site atual muda. O link de uma 5.0.0 nele se comporta como o de uma campanha que não existe.
2. Nem o Mestre lê ou grava uma campanha pelo site da outra versão.
3. O botão leva à mesma campanha no site atual. Sem o endereço configurado, o aviso aparece sem o botão.
4. O aviso funciona nos quatro tamanhos, com alvos de 44 no celular.

## Fora de Escopo

- Levar a conta aberta de um site para o outro neste sentido: quem não está no site atual entra lá e segue para a campanha.
- Página nova no site da 4.1.4.

## Decisões de implementação

- **Um guard, e não uma checagem em cada service:** as rotas de campanha moram em nove módulos. O custo é uma consulta
  curta a mais por pedido de campanha.
- **O tempo real fica de fora:** ele não informa a versão do site, e nenhuma tela entra na sala sem antes abrir a campanha.
- **`enderecoSiteV4` fica vazio na produção** até a publicação do site novo (m13-15).

## Dependências

- [`m15-01`](m15-01-criar-convidar-entrar-e-ligar.spec.md).
