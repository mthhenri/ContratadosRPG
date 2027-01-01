# rolagens-organizacao-v5.spec.md

> Task solta. Pedido do autor sobre a aba Rolagens da ficha 5.0.0, com a captura dos cartões Testes e Turno.

## Objetivo

A aba Rolagens fica só com o que se usa: um cartão de botões, e as combinações salvas montadas no montador.

## Entregáveis

1. Os cartões **Testes** e **Turno** viram um só, **Ações**, com os botões do turno (Novo turno, Levei dano, Resistir,
   Recebi um efeito, Rolar Iniciativa, Cicatriz, Descansar, Fim da cena) e os testes do livro.
2. Saem os botões de teste por atributo (os atributos no alto da ficha já rolam), a frase de situação do turno e a barra
   de gasto no turno (o número está na caixa de Energia).
3. Fica o que só aparece quando há: avisos de condição e o dano a rolar, Fúria, Vida extra, dados guardados e o que
   está em vigor. Sem isso não haveria onde tirar um efeito.
4. O aviso de quanto o teste ajudaria um aliado passa a sair no toque do atributo.
5. **Nova combinação** e **Editar** abrem o montador, que guarda com um nome. O montador aberto pelo cartão Rolar
   também guarda.

## Critérios de Aceite

- `frontend-v5` com testes e lint sem erro; `npm run repo:verificar`.
- Na aplicação, em `360×800`, `960×1080`, `1366×768` e `1920×1080`: criar, editar, rolar e remover uma combinação;
  os botões do cartão Ações abrem o que abriam; sem rolagem lateral e sem erro no console.

## Fora de Escopo

- Outras melhorias no montador: o autor ainda vai dizer quais.
- Qualquer mudança no `frontend/` ou no `shared/`.

## Dependências

[montador-rolagem-v5](../done/montador-rolagem-v5.spec.md).

## Riscos e Mitigação

- Perder uma função junto com o que sai: cada item de Testes e Turno está listado acima como fica ou sai.
