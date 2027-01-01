# Verificação — combinações em passos (2027-01-01)

**Referência:** opção A do [desenho](mockup/index.html), com os primitivos de `shared/ui` e o `app-resultado-rolagem`.

## Comandos

- `frontend-v5`: testes, 232 arquivos e 1912 testes; lint sem erros; build.
- `shared`: 182 arquivos e 3366 testes; contratos do OpenAPI gerados de novo.
- `backend`: 1698 testes (78 de banco pulados). `frontend` (4.1.4): build.
- `npm run lint --workspace=shared`: um erro em `shared/src/dtos/encontro/encontro-interno.dtos.ts`, arquivo que
  esta tarefa não mudou.

## Na tela

Aplicação real, com a API local, numa ficha de teste, em 1366×768, 1920×1080, 360×800, 960×1080 e 1920×890.

- Criar com ataque, teste e rolagem, montar a fórmula no montador, guardar, recarregar, rolar os três passos,
  editar e remover com confirmação. As combinações antigas apareceram como combinações de um passo.
- Passo de habilidade: abre a janela, gasta a Energia e fica feito.
- Cartão Ataques: a combinação mista abre os passos ali, e o editor cabe no cartão.
- Sem erro no console e sem rolagem horizontal. A aba Ficha não rola a página em 1920×890.

## Mudanças em peça compartilhada

- `app-montador-rolagem` ganhou `comSalvar` (padrão ligado): o "Salvar" do rodapé some quando um passo pede a
  fórmula. O único consumidor é o montador da ficha.
- `app-rolagens-salvas` e `app-editar-combo` saíram; o cartão Combinações e o editor novo tomam o lugar.

## Limites

- A aba Rolagens rola a página em 1920×890 (81 px na ficha de teste, pela coluna Ações), como as outras abas além
  da Ficha.
- Não conferido na tela: o tema claro, a ficha só de leitura (há teste), habilidades marcadas num passo de ataque e
  arma que saiu do inventário (há teste).
