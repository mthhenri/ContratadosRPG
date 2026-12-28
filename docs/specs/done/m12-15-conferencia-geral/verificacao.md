# Verificação — m12-15, conferência geral

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| 24 fichas de prova | 1.406 de 1.406 resultados iguais, sem faltar nem sobrar linha. Lista das diferenças: vazia |
| Itens das fichas | vagas, preço e peso iguais |
| Ordem | 200 ordens sorteadas de 23 mudanças (Nível, arquétipo, itens, fragmentos, lesões, condições, ajustes), sempre os mesmos números |
| Defesa | proteção, escudo, fragmento, habilidade, efeito de aliado, condição e ajuste mexem igual nas três reações |
| Ajuste na mão | a diferença se mantém ao trocar classe, Nível, itens e ao sofrer uma lesão Mortal |
| Pontas | Níveis 0 e 20 com os atributos em −1, 0 e 6, conferidos à mão |
| Tempo | a ficha mais pesada em até 1 ms, por teste |
| O teste pega erro? | oito erros plantados numa cópia, um por vez (Vida, reação, Anomalia, cura, prótese, munição, Machucado, furtivo): os oito foram acusados |
| Pacote compilado e API local | o seletor resume o agente 5.0.0 e avisa em criatura, NPC e combate; as fichas 4.1.4 abrem como antes, e criar campanha 5.0.0 segue recusado |
| `shared` | 1890 de 1890 testes. Lint da pasta sem aviso, build ok |

## Onde cada conta da lista é testada

Os arquivos são de `shared/src/motores/v5`. Além deles, as fichas de prova passam por todas as contas da ficha.

| Contas de `contas-da-5.0.0.md` | Teste |
| --- | --- |
| Arredondamento, ordem do teste, dados do atributo | `comum/conta.spec.ts`, `testes/testes.spec.ts`, `atributos/` |
| Zero dados ou menos, crítico em teste, DTs, Iniciativa, Deslocamento | `testes/testes.spec.ts` |
| Vida, Energia, piso, limite de gasto, faixa negativa, Machucado | `saude/saude.spec.ts` |
| Defesa, reações, resistência, metade do dano, dois tipos (G) | `defesa/defesa.spec.ts` |
| Crítico em dano, Perfurante, Troca de Tipo, condição por turno, soco, Peso do Corpo (B) | `dano/dano.spec.ts` |
| Modificações, vagas, pesos, preços, inventário, venda (A, C, D, F, H, I) | `equipamento/` |
| Lesões, lesão Mortal, prótese Pesada (J), Morrendo (K) | `estado/estado.spec.ts` |
| Descanso e cura | `recuperacao/recuperacao.spec.ts` |
| Anomalia Biológica e Amplificadores | `fragmentos/`, `amplificadores/` |
| Tanque, Conexão Bizarra, Sempre Preparado, Força Interior | `habilidades/habilidades.spec.ts` |
| Destreza 0 age por último (E) | `testes/testes.spec.ts`, `ficha/ficha.spec.ts` |
| Novo agente, Prestígio, bônus monetário | `carreira/carreira.spec.ts` |

O Observar da cena de Perseguição, uma das exceções de arredondamento, é das cenas e fica para a M15.

## Achados da junção

- **Dom de Domínio na DT de habilidade.** A DT da arma o recebia, a da habilidade não. Corrigido.
- **Maestria De Pé.** Morrendo trazia Inconsciente mesmo com ela. Corrigido.

## Leituras feitas aqui

- Machucado e Sobrecarregado são sempre calculados. Marcados na mão, são ignorados.
- Vida e Energia atuais acima da máxima são lidas como a máxima.

## Limites

- As fichas de prova foram calculadas por um programa separado, a partir do mesmo livro. Uma leitura errada do livro
  igual nos dois não aparece aqui.
- O Forjado num par Akimbo está `[ABERTO]`: hoje o par é cobrado.
- O formato em que a ficha 5.0.0 será gravada é da M13. O seletor lê o formato de `calcularAgente`.
