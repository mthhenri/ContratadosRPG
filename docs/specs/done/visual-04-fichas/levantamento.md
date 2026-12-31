# visual-04 — levantamento do código (30/12/2026)

Base: `frontend-v5/src/app/`. Nenhum código foi alterado.

## Como está hoje

- **Lista** (`modules/ficha/paginas/acervo`): um cartão com a lista, `componentes/cartao-agente`, cópias dos
  jogadores e `componentes/fichas-antigas`.
- **Ficha** (`paginas/agente` + `componentes/partes-ficha`): coluna fixa (identidade, saúde, defesas) e seis
  abas: Agente (só em uma coluna), Em jogo, Rolagens, Inventário, Habilidades e História.
- **Criação** (`paginas/criar`): sete passos, com `componentes/resumo-criacao` ao lado.

## Onde é fácil quebrar

- `partes-ficha` também é usada por `ficha-na-mesa`, que vai dentro da campanha e da `ficha-flutuante`.
  Mudar as abas muda as três.
- `shared/ui/abas` também serve a `cena/componentes/casca-investigacao` e a `ficha-original`. A forma de
  pasta entra como variante, sem mudar as outras.
- `shared/ui/retrato` tem onze consumidores, a maioria na campanha. A foto em pontos é peça nova.
- `shared/ui/barra-recurso` é da campanha; a Vida da ficha é `componentes/linha-vital`.
- A altura da ficha depende da barra nova e da coluna de ações (`agente.page.scss`).
- A habilidade hoje é usada uma a uma (`componentes/habilidades`, `usar(...)`, e `usos-habilidade`).
- Os testes das três páginas e das peças procuram classes e textos de hoje.

## Arquivos

### 4a. Lista

Alterados: `modules/ficha/paginas/acervo/acervo.page.{ts,html,scss,spec.ts}`;
`componentes/cartao-agente/*`; `componentes/fichas-antigas/*`.

Nenhum novo.

### 4b. Ficha

Novos:

- `modules/ficha/componentes/topo-ficha/` — foto, tarja do nome, Vida, Energia e atributos.
- `modules/ficha/componentes/foto-reticula/` — a foto impressa em pontos.
- `modules/ficha/componentes/energia-turno/` — a faixa presa no topo do celular.

Alterados:

- `shared/ui/abas/*` (variante de pasta).
- `modules/ficha/paginas/agente/*`.
- `componentes/`: `partes-ficha`, `ficha-na-mesa`, `ficha-flutuante`, `identidade`, `saude`, `linha-vital`,
  `defesas`, `atributos`, `numeros-jogo`, `ataques`, `testes`, `turno`, `ultimas-rolagens`, `habilidades`,
  `usos-habilidade`, `niveis-habilidades`, `inventario`, `fragmentos`, `amplificadores`, `condicoes`,
  `lesoes`, `sanidade`, `origem`, `historia`, `situacao-ficha`, `faixa-copia`.
- Se a gaveta "Esta ficha" for aprovada: `shared/layout/navegacao/gavetas.ts` e o
  `TopbarContextoService`.

### 4c. Criação

Alterados: `paginas/criar/*`; `componentes/`: `passo-comeco`, `passo-agente`, `passo-atributos`,
`passo-equipamento`, `passo-revisao`, `passo`, `_passo-criacao.scss` e `resumo-criacao`. Os passos de
Habilidades e Origem usam as peças da ficha, que já chegam vestidas do 4b.

Nenhum novo.

As janelas da ficha (`janela-*`) herdam a aparência da base; só mudam se a comparação mostrar diferença.
