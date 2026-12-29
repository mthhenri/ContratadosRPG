# m12-motores-e-contas.spec.md

**[APROVADO em 27/12] Milestone M12: motores e contas do Contratados 5.** Fase 1 do plano, passos 1 a 22. Este arquivo é o guarda-chuva: a implementação segue as tarefas m12-01 a m12-15, cada uma com a sua spec.

## Objetivo

A API passa a saber calcular as duas regras, a 4.1.4 e a 5.0.0, e cada campanha e cada ficha guarda de qual delas é. Quem usa o site não percebe diferença nenhuma.

## Vocabulário

- **Motor:** a pasta com todas as contas de uma versão das regras. O motor V4 é o da 4.1.4, e o V5 é o da 5.0.0.
- **Seletor:** o arquivo que entrega o motor certo para a versão pedida.
- **Oficina:** a página do Contratados 5, onde o texto das regras é editado até o lançamento.
- **Ficha de prova:** um agente inventado, com os números certos calculados antes, usado para testar as contas.

O nome do motor não acompanha a versão do livro. O livro que está no repositório já é o 4.1.5, e ele usa o motor V4.

## Decisões

| Tema | Decisão | De quem |
| --- | --- | --- |
| Contas separadas | Uma pasta para a 4.1.4 e outra para a 5.0.0, sem código dividido entre elas | Autor, 23/12 |
| Onde fica a versão | Em coluna, na campanha e na ficha. O que já existe entra como 4.1.4 | Autor, 23/12 |
| Campanha 5.0.0 antes do lançamento | Só testers e admins criam | Autor, 23/12 |
| Fonte dos números | O Contratados 5 publicado na Oficina, com proficiência igual ao Nível | Autor, 23/12 |
| Forma da coluna | Tabela tipo_motor, com os códigos V4 e V5, e uma referência a ela | Autor, 27/12, pela regra §10.2 do repositório |
| Site atual | Continua importando as contas pelo nome de hoje, que vira um apelido da pasta V4 | Autor, 27/12 |
| Pedido sem versão | Vale como 4.1.4, fixo no código e não em env. Versão desconhecida dá erro. O site novo sempre informa a dele, pela própria configuração | Autor, 27/12 |
| Listas da 5.0.0 | Classes, itens, habilidades e o formato da ficha ficam dentro da pasta V5 | Autor, 27/12 |
| Texto da 5.0.0 | Uma cópia gerada da Oficina entra em docs/core, e ninguém a edita à mão | Autor, 27/12 |

## Modelagem

### As pastas

```text
shared/src/motores/
  motor.ts      seletor e resumo da ficha (só a API usa)
  v4/           as 13 pastas de shared/src/regras, sem mudar conta nenhuma
  v5/           as contas da 5.0.0
    enums/      classes, categorias de item, condições e outras listas
    dtos/       formato da ficha 5.0.0
```

- O caminho `@contratados-rpg/shared/regras/*` passa a apontar para `motores/v4`, no pacote shared e na configuração do site atual.
- As listas e os formatos da 4.1.4 ficam onde estão, em `shared/src/enums` e `shared/src/dtos`. Tirá-los de lá obrigaria a mexer no site atual.
- V4 não importa V5, nem o contrário. Os sites não importam o seletor, para o navegador não carregar as duas regras.

### O seletor

Ele recebe `V4` ou `V5` e devolve as funções que a API usa hoje em ficha, combate e cena. Também monta o resumo que toda ficha informa: nome, nível, Vida, Energia e Defesa. Um código desconhecido é erro, nunca 4.1.4 por descuido.

### O banco

- Tabela `tipo_motor`, com `V4` (4.1.4) e `V5` (5.0.0).
- Coluna `tipo_motor_id` em `campanha` e em `ficha`, com chave estrangeira.
- Os códigos viajam para os sites. O número interno fica só no banco.

A mudança entra em uma migration, que cria a tabela e as colunas e marca tudo o que existe como V4. As colunas aceitam vazio, porque a publicação no Google Cloud atualiza o banco antes de trocar a API, e nesse intervalo a API antiga ainda cria fichas sem a marca. A API nova grava a marca e lê vazio como V4.

Havia uma segunda migration, para tornar a coluna obrigatória. O autor a descartou em 29/12: a coluna continua aceitando vazio.

A migration desliga o gatilho de `updated_date` enquanto marca. Sem isso, todas as fichas e campanhas apareceriam como editadas naquele dia. A próxima migration livre é a 0048.

### Proteção contra conta errada

[APROVADO em 27/12] O motor 5 é refinado ao máximo, para evitar falhas, e a ficha continua aceitando mudança na mão.

No site de hoje, a ficha guarda o número pronto, e cada mudança soma ou tira um pedaço dele. Se uma mudança esquece um pedaço, o número fica errado para sempre. [APROVADO em 27/12] Na 5.0.0:

1. **Nenhum total é guardado sozinho.** A ficha guarda as escolhas e o ajuste na mão. O motor refaz o total a partir delas toda vez.
2. **Cada número tem um lugar só.** Uma função calcula a Defesa, e as reações partem dela. Nenhuma tela refaz a conta por fora.
3. **Todo bônus tem dono.** A ficha mostra de onde veio cada ponto, como “+2 do fragmento”. Quando a fonte sai, o bônus sai junto.
4. **A ordem não importa.** Subir de Nível e depois pegar uma habilidade dá o mesmo número que o contrário.
5. **[APROVADO em 27/12] O ajuste na mão guarda só a diferença, entra por último** e não se perde quando o resto muda.

[APROVADO em 27/12] Calcular tudo tem de ser extremamente rápido. A meta é a ficha inteira em menos de 1 milésimo de segundo no servidor. As contas da 4.1.4 já mostram que cabe: refazer Vida, Energia, Defesa, reações e resistências de seis fichas reais levou cerca de 0,005 milésimo por ficha, e 0,07 num navegador com o processador seis vezes mais lento. A conta não busca nada no banco nem na rede enquanto roda.

A lista de todas as contas, com as três dúvidas de regra já decididas, está em [Contas da 5.0.0](m12-motores-e-contas/contas-da-5.0.0.md).

## Entregáveis

As quinze tarefas abaixo, na ordem das dependências.

### Quem faz o quê

> As tarefas m12-01 e m12-02 (texto da Oficina, lista do que muda e fichas de prova) são feitas fora do repositório, na conversa de regras com o autor, e chegam prontas. Nenhuma sessão de código as escreve.

### Preparar e separar a 4.1.4

[APROVADO em 27/12] As tarefas m12-03 a m12-08, com a publicação do banco (eram duas; a segunda saiu em 29/12) e a recusa de misturar versões. O ambiente de teste e a publicação ainda pedem a autorização do autor na hora.

| Tarefa | Passos | Entrega | Depende de |
| --- | --- | --- | --- |
| m12-01 Texto e lista do que muda | 1 | Cópia da Oficina em `docs/core/sistema-v5.0.0.md`, com a versão da página e a conferência automática aceitando esse arquivo. Lista de todos os tópicos: igual, muda número, regra nova ou sai | Nada |
| m12-02 Fichas de prova | 2 | 24 agentes: as 3 classes e os 3 Experimentos, nos níveis 0, 7, 14 e 20, com os números esperados e a conta de cada um | m12-01 |
| m12-03 Ambiente de teste | 3 | Site e API rodando com um banco de teste. Prévias de branch desligadas na Cloudflare | Autorização do autor |
| m12-04 Mover as contas | 4 e 9 | `regras` vira `motores/v4`, com o apelido e a trava entre as pastas. Os documentos do repositório que citam o caminho antigo são corrigidos | m12-03 |
| m12-05 Seletor | 5 | `motor.ts`, com o resumo da ficha | m12-04 |
| m12-06 Marca no banco | 6 | `tipo_motor`, as duas colunas e a primeira migration. Criar, duplicar, importar e listar campanhas e fichas passam a levar a marca | m12-05 |
| m12-07 API com dois motores | 7 e 8 | Os 5 arquivos de ficha, combate e cena usam o motor da marca. A API recusa salvar por um site da outra versão e pôr ficha em campanha de versão diferente | m12-06 |
| m12-08 Publicar a separação | 10 | Cópia de segurança pelo Exportar campanha, a publicação e uma sessão conferida | m12-04, m12-07 e autorização do autor |

### Escrever a 5.0.0

[APROVADO em 27/12] As tarefas m12-09 a m12-15, nesta ordem, com as 24 fichas de prova da m12-02 e os exemplos do livro como testes. Regra ambígua vira pergunta para o autor.

| Tarefa | Passos | Entrega | Depende de |
| --- | --- | --- | --- |
| m12-09 Base do agente | 11 a 13 | Dados por atributo, tetos, pontos, tabela de níveis, Vida, Energia, limite de gasto, faixas negativas, Defesa, reações, resistências e DTs | m12-01 e m12-05 |
| m12-10 Dano e equipamento | 14 e 15 | Dano, furtivo, crítico que maximiza, itens, modificações, bloqueios, preços, pesos e limites | m12-09 |
| m12-11 Classes e identidade | 16 e 17 | Classes, arquétipos, Experimentos, habilidades, trocas, Maestrias, Personalidade e Origem | m12-09 |
| m12-12 Fragmentos e Amplificadores | 18 | Moldes, Módulos, efeitos, custos, limites e a extração, com o Módulo pelo Nível da criatura | m12-10 |
| m12-13 Estado e recuperação | 19 e 20 | Condições, lesões, Sanidade, Morrendo, descanso e itens medicinais | m12-09 |
| m12-14 Carreira | 21 | Patente, salário, Limite de Crédito, novo agente, Herança e recompensas de missão | m12-09 |
| m12-15 Conferência geral | 22 | Todas as fichas de prova calculadas de uma vez, com a lista das diferenças | m12-02 e m12-09 a m12-14 |
| [m12-16](../done/m12-16-contas-das-cenas.spec.md) Contas das cenas | | Investigação, Interação Social, Furtiva, Perseguição e Resistência, só como contas | m12-15 |
| [m12-17](../done/m12-17-divergencias-e-efeitos.spec.md) Divergências e efeitos | | O que divergia do livro e os números que só existem na mesa | m12-16 |
| [m12-18](../done/m12-18-motor-por-assunto.spec.md) Motor por assunto | | O motor reescrito para uma pessoa ler, mais o motor da ficha | m12-17 |
| [m12-19](../done/m12-19-atualizar-ficha.spec.md) Atualizar a ficha | | A ficha guardada num formato antigo passa para o de hoje, e o preparador de criatura, NPC e Bando | m12-18 |

A separação e a escrita da 5.0.0 podem andar juntas a partir da m12-05. A publicação da m12-08 não espera a 5.0.0 ficar pronta.

## Critérios de Aceite

### A 4.1.4 continua igual

1. Os 1.403 testes do pacote shared passam, 1.138 deles das contas. Só mudam caminhos de arquivo, nunca um valor esperado.
2. Os testes da API passam, o site atual compila, e os testes dele dão o mesmo resultado medido antes da mudança.
3. No site atual, a única mudança é o apelido na configuração. Nenhuma tela, serviço ou teste é editado.
4. Depois da migration, nenhuma campanha ou ficha fica sem marca, e nenhuma data de edição muda.
5. A API antiga, rodando sobre o banco novo, ainda cria e salva uma ficha.
6. Um código da V4 que importa a V5, ou o contrário, é recusado pelo lint.
7. A API recusa, com aviso claro, salvar uma ficha 4.1.4 por um site 5.0.0 e pôr uma ficha em campanha de outra versão.
8. Uma sessão no site no ar corre sem diferença depois da publicação.

### A 5.0.0 bate com o livro

Toda conta tem teste feito a partir do texto da Oficina. Os exemplos do próprio livro são os primeiros testes:

| Caso | Resultado esperado | Tarefa |
| --- | --- | --- |
| Combatente nível 7, Vigor 4 | 97 de Vida | m12-09 |
| Combatente nível 7, Destreza 6 | 50 de Energia | m12-09 |
| Nível 7 | Limite de gasto 9 | m12-09 |
| DT de atributo 3, nível 7 | 23 | m12-09 |
| Resistência a dano 5 e Físico 2, golpe Físico de 10 | 3 de dano | m12-09 |
| Crítico em 1D10 + 3D6 + 18 | 46 de dano | m12-10 |
| Par de Submetralhadoras com Potência 2, Calibre 2 e Instável 2 | 2D8 + 2D6 + 24 | m12-10 |
| Descanso médio insalubre, nível 7, Destreza 3 e Vigor 3 | 27 de Energia e 0 de Vida | m12-13 |
| Bônus de novo agente, Prestígio 24, Força Tarefa | D$ 36.000 | m12-14 |
| Extração em criatura de Nível 7 (DT 22), testes 12, 13, 22 e 32 | Destruído, Módulo VI, Módulo V e Módulo IV | m12-12 |

- Cada lista do motor V5 tem os mesmos nomes, custos e quantidades do livro, conferidos por teste.
- As 24 fichas de prova são calculadas sem diferença, ou cada diferença tem uma decisão do autor.
- Cada linha de [Contas da 5.0.0](m12-motores-e-contas/contas-da-5.0.0.md) tem pelo menos um teste, com o valor comum e os casos de borda: Nível 0 e 20, atributo 0 e negativo.
- Um teste sorteia mudanças de ficha em ordens diferentes, e o resultado é sempre o mesmo.
- Um bônus de Defesa sobe as três reações, venha de onde vier. No site de hoje, um fragmento consumido sobe a Defesa e a Esquiva, mas não o Bloqueio.
- O Tanque dá a mesma Vida em qualquer momento que for pego. Uma ficha real de hoje tem 6 de Vida a menos por falta dele.
- Mudar de classe, Nível ou item não apaga o ajuste na mão.
- Um teste mede o cálculo da ficha de prova mais pesada, já aquecido, e falha se passar de 1 milésimo de segundo.

## Fora de Escopo

- **Qualquer tela.** O site novo e a ficha 5.0.0 são da M13.
- **Criar campanha ou ficha 5.0.0 de verdade.** Até a M13, a API recusa esse pedido de qualquer pessoa.
- **Criaturas e NPCs da 5.0.0.** São da M17, com os números do Guia de Mestre do Contratados 5, que fechou em 27/12. Até lá, o motor V5 responde que não os calcula.
- **Civil jogável.** O Contratados 5 o deixou para um suplemento.
- **O livro novo no site.** É da M15. Aqui entra só a cópia de texto que os testes usam.
- **Corrigir regra da 4.1.4.** Erro antigo achado no caminho vai para o PROBLEMS.md.
- **Mudar regra da 5.0.0.** Texto ambíguo vira pergunta para o autor, nunca uma escolha de quem programa.

## Dependências

- Aprovação desta spec e autorização para o primeiro commit na branch contratados-5.
- Prévias de branch desligadas no painel da Cloudflare antes desse commit, porque elas usam a API de produção.
- Texto do Contratados 5 na Oficina, conferido de novo em 27/12. Se ele mudar durante a fase, a cópia é gerada de novo e os testes mostram quais contas mudaram.

## O que depende do autor

- Revisar a lista do que muda (m12-01).
- Autorizar o ambiente de teste (m12-03) e a publicação (m12-08).
- Decidir as diferenças que sobrarem na conferência geral (m12-15).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| A mudança de pasta alterar uma conta da 4.1.4 | A m12-04 não muda nenhuma conta e termina com os mesmos 1.403 testes |
| A API quebrar durante a troca do banco | A coluna aceita vazio, e vazio vale V4 |
| Um erro da publicação cair num dia de jogo | Publicar longe da sessão, com cópia de segurança e caminho de volta ensaiado |
| O texto da Oficina mudar no meio da fase | A cópia guarda a versão da página, e a diferença aparece nos testes |
| Uma lista da 4.1.4 ser reaproveitada por engano na 5.0.0 | O motor V5 só usa as próprias listas, e o lint barra o resto |

## Ensaio da m12-04

Em 23/12, a mudança de pasta foi ensaiada numa cópia descartável do código, sem tocar na branch.

- As contas foram para `motores/v4`, e os 1.403 testes do shared passaram.
- A API passou em 1.547 testes. Outros 102 precisam de banco e não rodaram.
- O site atual compilou com uma linha a mais na configuração e nenhum outro arquivo alterado.
- Três testes das contas leem arquivos por caminho relativo e precisaram do caminho novo.
- Seis arquivos de formato do shared importam as contas e também precisaram do caminho novo.

**Falta medir melhor os testes do site.** São cerca de 4.130. Na rodada completa, 2 testes de cena falharam, e passaram quando rodados à parte. O código sem a mudança também teve 1 falha, em outro teste. Nas duas versões, faltou memória para terminar um dos 342 arquivos. A m12-04 começa repetindo essa medição em um ambiente com mais memória.
