# Levantamento para a visual-03-barra

Lido no código em 30/12/2026, na `9b92c42`. Nada da barra foi escrito ainda. As sugestões são de quem levantou, e o autor
decide.

## O contexto da campanha

Onze páginas usam o `TopbarContextoService`, que hoje guarda só um texto. A gaveta precisa de identificador, nome e papel.

| Página | De onde vem o papel |
| --- | --- |
| `campanha.page`, `cena.page`, `calendario.page` | `papel()` da própria página |
| `hub.page` (cenas), `biblioteca-mestre.page` | Sempre Mestre |
| `quadro.page` | O sinal `papel`, preenchido em `iniciar` |
| `biblioteca-jogador.page` | Sempre jogador |
| `biblioteca-espectador.page`, `quadro-espectador.page` | Espectador |
| `projecao.page` | Espectador, ou prévia do Mestre, em `previa()` |
| `agente.page`, `criar.page` | Não têm campanha: passam o nome da ficha e "Novo agente" |

- Os itens por papel já estão resolvidos em `campanha-ir-para.component`: só o Mestre tem Cenas; os endereços do espectador
  passam por `/espectador`; numa prévia, parte dos itens fica indisponível. A lista de gavetas precisa seguir o mesmo.
- O "Ir para" da coluna de ações repete a gaveta da campanha. Tirar é decisão do autor, e a parte 5 é o lugar de perguntar.
- Sugestão para a ficha e "Novo agente": o nome aparece embaixo do item Fichas.

## Onde é fácil quebrar

- **`janela-externa-cabecalho`** usa `--altura-topbar` como altura mínima dele, e não como desconto. Com `0px` no computador
  ele murcha. Precisa de uma altura própria.
- **Já existe barra no pé do celular.** Abaixo de 560 px, a `coluna-acoes` vira uma, e a folha do "Mais" dela sobe por cima.
  As duas ficariam no mesmo lugar da barra nova. Também encostam no pé: o rodapé de `criar.page`, a gaveta do dia no
  `calendario.page` (conta 56 px) e o `historico-rolagens-sidebar`. Todos somam o token novo.
- **Entre 561 e 819 px** a barra nova já é a de baixo, mas a `coluna-acoes` ainda é lateral, com a altura da janela. A conta
  dela desconta as duas alturas.
- **Os avisos** sobem por `--piso-flutuante`, em `notificacao`.
- **Item atual:** "Campanha" é o começo do endereço de todos os outros da gaveta, então só vale o endereço exato.
- **`configuracoes-tema`** tem as formas `topbar` e `menu`, usadas só pelo layout. A gaveta pede uma linha com o tema atual à
  direita. A forma `parede`, do login, fica.

## Medidas

- Barra, gavetas, gaveta ao lado e celular: `css/base.css` da cópia, linhas 27 a 54 e 168 a 183.
- Emblema e nome: `css/marca.css`, linhas 8 a 25. No alto da barra, 92 px e 25,5 px; recolhida, 48 px; no celular, 40 px e
  26 px. O canto cortado das gavetas está nas linhas 60 a 64, e é o mesmo do `app-cartao`.
- O emblema já é desenhado por máscara em `parede.component.scss`, com a cor do texto.
- Na cópia, "Simulação", "Regras", "Combate", "Ferramentas", "Ajuda" e "Todas as telas" não entram agora.

## Testes

`layout.component.spec.ts` procura as classes `topbar__*` em três grupos: navegação e identidade, contexto e tempo real,
e versão. Reescrever com a mesma cobertura.
