# m12-18-motor-por-assunto.spec.md

> Tarefa do milestone [m12-motores-e-contas](../backlog/m12-motores-e-contas.spec.md). É conduzida pelo autor, no computador dele, um
> motor por vez. Nenhum motor começa sem o autor ter aprovado o anterior.

## Objetivo

Reescrever o motor da 5.0.0 para uma pessoa ler: um motor por assunto, com objetivo claro, em vez de centenas de funções
soltas. As regras e os números não mudam.

## Entregáveis

1. Os motores de cálculo, na ordem de [ordem-dos-motores.md](m12-18-motor-por-assunto/ordem-dos-motores.md), escritos pelo
   [padrão de código](m12-18-motor-por-assunto/padrao-de-codigo.md).
2. O motor da ficha, descrito em [motor-da-ficha.md](m12-18-motor-por-assunto/motor-da-ficha.md).
3. As telas e a API da 5.0.0 funcionando durante a troca: a função antiga continua exportada e só chama o motor novo. Ela
   sai quando a tela que a usa for refeita.

A pasta [amostra/](m12-18-motor-por-assunto/amostra) tem quatro motores já escritos, e o autor gostou do jeito. Eles passam nos testes e
servem de modelo.

## Critérios de Aceite

- As 24 fichas de prova continuam com os mesmos 1.430 números depois de cada motor.
- Um teste compara cada motor novo com a função antiga antes de ela virar repasse.
- `npx vitest run src/motores`, `npx eslint src/motores/v5` e `npm run build`, dentro de `shared/`, passam.
- O autor leu o motor no editor e aprovou.

## Fora de Escopo

- Telas, banco, API e modelagem da 5.0.0. Só mudam se a compilação pedir.
- Mudar regra ou número. Texto ambíguo do livro vira pergunta para o autor.
- O motor da 4.1.4.

## Dependências

- [m12-17](../done/m12-17-divergencias-e-efeitos.spec.md): o Sistema inteiro já está no motor.
- [Livro 5.0.0](../../core/sistema-v5.0.0.md), fonte das regras.

## Riscos e Mitigação

- **Reescrever tudo de uma vez.** Um motor por commit, com o autor lendo cada um.
- **Trocar o número sem perceber.** O teste de comparação vem antes de apagar a conta antiga.
- **Duas sessões na mesma branch.** Só uma escreve no motor por vez.
