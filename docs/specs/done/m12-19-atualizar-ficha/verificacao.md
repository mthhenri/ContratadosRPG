# m12-19: verificação

Conferido em 29/12/2026.

| Critério | Resultado |
| --- | --- |
| Formato 1 e formato 2 chegam ao 3 | Passa, com uma lista de prova em `atualizador-ficha.spec.ts` |
| Atualizar de novo não muda nada, e a ficha recebida não muda | Passa |
| O código renomeado mantém os números, e a escolha sem substituto sai das contas e vira aviso | Passa |
| A ficha de um formato mais novo é recusada | Passa, nos quatro tipos de ficha |
| Tirar um campo do formato faz a trava falhar | Passa. Tirei a Fúria do estado de propósito: o teste acusou "estado.furia: saiu do formato", e regravar foi negado |
| As 24 fichas de prova | Mesmos números, e nenhuma muda ao passar pelo preparador |
| A Estátua, exemplo do Guia | Passa sem aviso, com Vida, Defesa, DTs, Iniciativa, resistências e os dois ataques do livro |
| `shared/` | 3.327 testes, lint sem erro e compilação |
| API | Tipos, 668 testes de ficha, campanha e combate, e os 18 que gravam num PostgreSQL local vazio |
| `frontend-v5` | Compila, e os 307 testes da ficha passam |

Na API ligada, com um banco local descartável: a ficha criada guarda `formato` e `paraResolver`; sem os dois no banco, ela
abre com o formato 1; mudar `formato` por uma mudança é recusado; e criar uma ficha de formato 2 também.

## O que mudou em relação à spec

- `PreparadorFicha` recebe o tipo da ficha: `new PreparadorFicha(PADRAO_CRIATURA)`. Os quatro estão em `padroes.ts`.
- O NPC com uma arma que a Categoria dele não usa ganha um aviso, porque o ataque ficaria sem dano.
- O Porte e a Regeneração da criatura têm conta no motor, mas não estavam na lista aprovada, e ficaram fora da ficha.
  Entram depois sem formato novo, por serem campos novos.

## Limites

- A trava pega campo e código que saíram, e campo que virou obrigatório. Um limite de número que diminuiu não é acusado.
- Nenhuma tela ou rota chama o preparador ainda. O autor ainda não leu o código.
