# m13-07-conta-aberta-e-ajuste.spec.md

> Task 7 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 26 do plano.

## Objetivo

Todo número calculado da ficha 5.0.0 abre a própria conta, e os números combinados aceitam um ajuste na mão que se
mantém quando o resto muda.

## Entregáveis

1. **Ajuste de atributo no motor.** O número `ATRIBUTO` recebe ajuste. O atributo final é: pontos, lesões Mortais e
   ajuste. Tudo que depende do atributo usa o final. `calcularAgente` devolve a conta de cada atributo.
2. **A lista do que aceita ajuste** (`NUMEROS_AJUSTAVEIS`): atributos, Vida e Energia máximas, limite de gasto, Defesa,
   cada reação, cada resistência, deslocamento, inventário e as DTs. A API recusa ajuste em qualquer outro número.
3. **Nome e conta de um número pelo alvo dele** (`nomearNumero`, `obterContaNumero`), para as telas não repetirem isso.
4. **A conta aberta** (`frontend-v5/src/app/modules/ficha/componentes/conta-aberta/`): cada parte com a origem e o
   valor, uma barra que mostra o peso de cada uma, o número da regra, o ajuste (com motivo, autor e data) e o total.
   Quem edita muda o total desejado, e a tela guarda a diferença. Zerar volta à regra.
5. **O número tocável** (`componentes/numero-ficha/`): mostra o total e, com ajuste, "90 (100 − 10)". Tocar abre a conta.

## Critérios de Aceite

1. A soma das partes é igual ao total em todos os números das 24 fichas de prova.
2. Ajuste num atributo muda Vida, Energia, reações, DT, testes, deslocamento e inventário que dependem dele.
3. Ajuste na Defesa muda Esquivar, Bloquear e Resistir, e a conta de cada uma diz que ele veio da Defesa.
4. Trocar classe, Nível, item ou condição não apaga ajuste nenhum.
5. A API recusa ajuste em número fora da lista.
6. Quem só visualiza abre a conta e não vê o ajuste como formulário.
7. A conta aberta muda sozinha quando a ficha muda, por esta pessoa ou por outra.
8. Funciona por teclado e em 1920×1080 e 360×800, sem rolagem para o lado.

## Fora de Escopo

- A ficha principal, que usa estas peças (m13-08). Aqui, a verificação visual é numa página de prova local.

## Decisões de implementação

- **Peças da ficha, e não da biblioteca.** A conta aberta usa os primitivos `app-modal`, `app-botao`, `app-campo` e
  `app-step-input`. Nada novo entra em `shared/ui/`.
- **Uma conta aberta por página.** Os números pedem a abertura a um serviço da página, e a janela lê a ficha viva.
- **Análogo visual:** os ladrilhos e cartões de `ficha-visualizacao` da 4.1.4 e o `app-modal`.

## Dependências

- [`m13-05`](../done/m13-05-formato-e-gravacao.spec.md) e [`m13-06`](../done/m13-06-tempo-real-da-ficha.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Quem ajusta duas vezes somar as diferenças | Há um ajuste por número, e o novo troca o anterior |
| A pessoa digitar o total sobre um número que mudou | A diferença sai do número da regra no momento de salvar |
