# montador-rolagem-v5.spec.md

> Task solta. Pedido do autor na aba Rolagens da ficha 5.0.0: trazer o montador de rolagem do `frontend/`.

## Objetivo

O site da 5.0.0 ganha o montador de rolagem: montar uma fórmula por controles, ver o que ela pode dar e rolar, com a
escrita de fórmula e as regras de teste da 5.0.0.

## Entregáveis

1. `shared/src/motores/v5/rolagem`: ler uma expressão em peças e escrevê-la de volta, a partir do próprio
   `LeitorExpressao` (um só leitor), e a faixa e a média exatas de uma rolagem.
2. `frontend-v5/src/app/shared/montador-rolagem`: a janela do montador, com os três modelos (Teste de atributo, Dano
   de arma, Dados livres), o visor, a leitura, os termos e o inspetor, o Desfazer, o Limpar, o Rolar e o guia.
3. O cartão Rolar da aba Rolagens abre o montador, sem perder o que já faz.

## O que muda em relação ao da 4.1

As regras do 5 tiram o que não existe nelas:

- Teste: um atributo só (o livro manda escolher um), sem Proficiência e sem "manter maior ou menor" (a quantidade de
  dados decide). Entram o que a ficha já soma ao teste do atributo, Nível, bônus, margem de crítico e repetição.
- Dano: tipo e subtipo no lugar do "meio a meio"; sem implosão e sem margem de crítico fora do teste.
- Sem os atalhos `CORPO` e `FURTIVO`.

## Critérios de Aceite

- Toda peça escrita é lida de volta como a mesma peça (teste do motor).
- `shared` e `frontend-v5` com testes e lint sem erro; `npm run repo:verificar`.
- Na aplicação, em `360×800`, `960×1080`, `1366×768` e `1920×1080`: montar nos três modelos, rolar e ver o resultado
  no histórico, sem rolagem lateral e sem erro no console.

## Fora de Escopo

- O montador no painel do Mestre e no rolador avulso.
- Qualquer mudança no `frontend/` ou no motor da 4.1.
- Presets de rolagem em passos (as combinações salvas guardam uma fórmula).

## Dependências

Nenhuma. Regras: `docs/core/sistema-v5.0.0.md`, "Testes", "Dados e Dificuldade", "Crítico".

## Riscos e Mitigação

- Um segundo leitor de fórmula divergir do motor: as peças saem dos passos do `LeitorExpressao`.
- Editar por controles reescrever o que a pessoa digitou: a escrita só acontece quando ela mexe num controle, e o
  Desfazer guarda o texto anterior.
