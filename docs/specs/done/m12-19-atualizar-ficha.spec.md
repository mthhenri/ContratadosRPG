# m12-19-atualizar-ficha.spec.md

> Tarefa do milestone m12-motores-e-contas. **[APROVADO]** pelo autor em 29/12/2026: o passo Atualizar para agente,
> criatura e NPC, a lista "Para resolver" e o formato de criatura, NPC e Bando só com o que o motor já usa. Escrita no
> mesmo dia, a pedido dele. Falta a leitura dele. Conferência: [verificação](m12-19-atualizar-ficha/verificacao.md).

## Objetivo

Uma ficha salva antes de uma mudança do sistema continua abrindo depois dela. O motor da ficha troca o que tem
substituto certo, diz o que trocou e aponta o que o jogador precisa decidir.

## Como fica

Hoje o preparador completa, confere o formato e confere as regras. O passo novo vem antes dos três:

1. **Atualizar:** leva a ficha do formato em que foi salva até o formato de hoje.
2. **Completar:** o campo ausente entra com o valor vazio.
3. **Formato:** o que está errado recusa a ficha, com o lugar de cada erro.
4. **Regras:** o que não segue o livro só avisa.

| Mudança no sistema | O que o Atualizar faz |
| --- | --- |
| Uma habilidade, um item ou outro código mudou de nome | Troca pelo nome novo e conta na lista do que mudou |
| Um campo mudou de lugar ou de forma | Leva o valor para o lugar novo e conta na lista do que mudou |
| Um campo deixou de existir | Tira o campo e conta na lista do que mudou |
| Uma escolha saiu do jogo e não tem substituto certo | Tira das contas, guarda em "Para resolver" e avisa |
| Um campo novo | Nada: o passo Completar já cuida |
| Uma regra ou um número do livro mudou | Nada: as contas já saem da regra nova, e o passo Regras avisa |

O motor continua sem gravar. Ele devolve a ficha atualizada, e quem chamou decide se salva.

## Entregáveis

### Parte 1: o passo e a ficha de agente

1. **O número do formato na ficha.** Campo `formato`, um inteiro. A ficha sem ele é do formato 1. A ficha nova nasce no
   formato de hoje. Ninguém altera esse campo pela tela nem por uma mudança enviada à API.
2. **`AtualizadorFicha`**, em `preparador/`. Recebe a lista de atualizações e aplica, em ordem, só as que faltam. Não
   altera a ficha recebida. Ele não sabe se a ficha é de agente, criatura ou NPC: quem muda é a lista.
3. **A lista do agente**, em `atualizacoes-agente.ts`. Cada atualização diz o formato a que leva, o que mudou em uma
   frase e como trocar. **A lista nasce vazia**, porque nenhuma ficha da 5.0.0 foi publicada.
4. **"Para resolver"**, uma lista na ficha com o que perdeu o lugar: onde estava, o que era e por que saiu. Ela não entra
   em conta nenhuma. Cada elemento vira um aviso de regra até o jogador escolher outra coisa ou dispensar.
5. **`PreparadorFicha` com o passo novo.** Além da ficha e dos problemas, ele devolve `trocas`: o que foi atualizado, com
   o lugar e o texto em português.
6. **A ficha de um formato mais novo que o do motor é recusada**, com o aviso de que ela foi salva por uma versão mais
   nova do site.
7. **Uma trava nos testes.** Um arquivo guarda os campos e os códigos que o formato de hoje aceita. Se alguém tirar ou
   renomear um deles sem escrever a atualização, o teste falha e diz o que faltou. Campo ou código novo não pede número
   novo, a não ser um campo obrigatório dentro de uma lista.

### Parte 2: criatura, NPC e Bando

8. **O preparador deles**, com os mesmos quatro passos e o mesmo `AtualizadorFicha`. Hoje eles só têm as contas: falta o
   formato guardado, que nasce aqui, já com o número 1.
9. **Só os campos que o motor já usa.** Nome, imagem, textos e habilidades escritas entram com as telas, na M17.

| Ficha | Campos |
| --- | --- |
| Criatura | Nível, Efetivo, atributos, Tenacidade, resistências, imunidades, Fraquezas, Cadência, ataques, deslocamento, Jeito de Caçar, fases e Vida atual |
| NPC | Categoria, Nível, ataques e Vida atual |
| Bando | Número de membros, o NPC que se repete e Vida atual |

10. **As regras da criatura só avisam**, com os conferidores que já existem.

## Forma

```ts
// Uma mudança no formato da ficha.
export interface Atualizacao {
    // O formato em que a ficha fica depois dela.
    readonly formato: number;

    /** Devolve a ficha trocada, o que mudou e o que ficou sem substituto. */
    aplicar(ficha: FichaRecebida): FichaAtualizada;
}

// Leva uma ficha salva até o formato de hoje.
export class AtualizadorFicha {
    constructor(private readonly atualizacoes: readonly Atualizacao[]) {}

    /** Aplica, em ordem, só as atualizações que a ficha ainda não tem. */
    atualizar(ficha: FichaRecebida): FichaAtualizada;
}
```

## Critérios de Aceite

- Com uma lista de prova de três formatos, a ficha do formato 1 e a do formato 2 chegam iguais ao formato 3.
- Atualizar uma ficha já atualizada não muda nada e devolve `trocas` vazia.
- Um código renomeado mantém os mesmos números de antes. Uma escolha sem substituto sai das contas e aparece em "Para
  resolver", com aviso.
- A ficha recebida não muda, e a de um formato mais novo é recusada.
- Tirar um código do formato sem escrever a atualização faz o teste da trava falhar.
- As 24 fichas de prova continuam com os mesmos 1.430 números.
- A Estátua, exemplo do Guia, passa pelo preparador da criatura e sai com os números do livro.
- Testes, lint e compilação de `shared/` passam, e a API e o `frontend-v5` compilam.
- O autor leu o código e aprovou.

## Fora de Escopo

- **Telas**, inclusive a que mostra o que mudou e a lista "Para resolver".
- **Ligar o preparador à API e à gravação.** Espera a modelagem. Quando chegar a hora, a gravação precisa responder:
  - quando a ficha atualizada é salva: ao abrir ou só na próxima mudança;
  - o rascunho antigo no navegador, que hoje é descartado, passa pelo Atualizar;
  - a mudança feita sem internet numa ficha de formato antigo;
  - voltar no histórico a um ponto anterior à atualização.
- **Trazer ficha da 4.1.4.** Já existe, faz uma cópia e continua separado (m14-02).
- Mudar regra, número ou o motor da 4.1.4.

## Dependências

- m12-18, o motor por assunto, já fechada.
- Padrão de código do motor 5, em `docs/specs/done/m12-18-motor-por-assunto/padrao-de-codigo.md`.

## Riscos e Mitigação

- **Adivinhar pelo jogador.** Só troca sozinho o que o autor disser que é a mesma coisa. Na dúvida, vai para "Para
  resolver".
- **Classe ou arquétipo sair do jogo.** A ficha não tem conta sem eles, então essa atualização só entra com um substituto
  escolhido pelo autor.
- **Esquecer a atualização.** É o que a trava dos testes pega.
