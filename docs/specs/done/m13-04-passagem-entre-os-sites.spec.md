# m13-04-passagem-entre-os-sites.spec.md

> Task 4 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 33 do plano.

## Objetivo

Um tester ou admin que está no site da 4.1.4 abre o site da 5.0.0 já com a própria conta, sem digitar a senha.

## Entregáveis

1. **Pedir a passagem.** `POST /autenticacao/passagem`, com login: devolve um código de uso único que vale
   1 minuto. Só para quem alcança a 5.0.0 (`core/motor/motor-acesso.ts`). O banco guarda apenas o resumo
   (SHA-256) do código.
2. **Trocar o código.** `POST /autenticacao/passagem/trocar`, sem login: gasta o código e devolve uma sessão
   nova, igual à do login. Código vencido, gasto ou inventado tem a mesma resposta. Ele também cai se a conta foi
   excluída ou teve as sessões encerradas depois do pedido, e a conta precisa ainda alcançar a 5.0.0.
3. **Migration `0049`**, com a tabela `usuario_passagem`. A segunda migration da
   [m12-08](../active/m12-08-publicar-a-separacao.spec.md), ainda fora da pasta, espera sem número.
4. **Link no site da 4.1.4.** "Contratados 5", no menu do perfil, só para tester e admin e só onde o endereço do
   site novo está configurado. Em produção o endereço fica vazio até a m13-15, e o link não aparece.
5. **Chegada no site novo.** `/entrada` lê o código depois do `#`, o apaga do endereço antes de qualquer pedido e
   abre a sessão. Se o código não serve, diz o motivo e oferece entrar pelo login.

## Critérios de Aceite

1. Na API e no banco reais: tester e admin passam; jogador comum é recusado ao pedir e, se foi rebaixado, ao trocar.
2. O código falha na segunda vez, depois de 1 minuto, com a conta excluída e com a sessão encerrada. Dois pedidos
   ao mesmo tempo com o mesmo código abrem uma sessão só.
3. O código não fica no banco, no endereço, no histórico do navegador nem em pedido `GET`.
4. A migration sobe, desce e sobe de novo.
5. No navegador, em 1920×1080 e 360×800: tester clica e chega logado; jogador comum e visitante não têm o link; o
   endereço reaberto mostra a recusa, com saída.
6. Sair de um site não encerra a sessão do outro.
7. Build do site da 4.1.4 em produção: o link não aparece. Testes, lint e builds dos quatro workspaces.

## Fora de Escopo

- A forma final da entrada no site da 4.1.4: fica para perto da m13-15.
- A volta do site novo para o atual já com a conta.
- Endereço do site novo em produção (m13-15).

## Dependências

- [`m13-02`](m13-02-enderecos-na-api.spec.md) e [`m13-03`](m13-03-trava-de-tester.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Alguém copiar o link de outra pessoa | O código vale 1 minuto e uma vez, e vai depois do `#`, que o navegador não envia a servidor nenhum |
| Vazamento do banco servir para entrar | Só o resumo é guardado, e o código tem 256 bits aleatórios |
| O link aparecer no ar antes da hora | Sem endereço configurado, o site não o mostra |
