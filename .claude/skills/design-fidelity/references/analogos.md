# Por onde começar, por tipo de tela

Ponto de partida, não lista fechada. Tela que não cabe em nenhuma linha ainda precisa de referência
registrada: procure a mais parecida em densidade e função.

## `frontend-v5/`

A referência é a cópia em `docs/design/examples/site-v5/copia/`: abra "Todas as telas" e escolha a
mesma tela, ou a mais próxima. Como componente vivo, só serve tela **que já está no visual novo**:
ele entra em partes (`docs/specs/backlog/visual-site-v5.spec.md`; quais estão prontas, em
`docs/context/CONTEXT.md`). Tela que ainda não passou pela sua parte tem a disposição antiga.

## `frontend/`

Cada captura em `docs/design/examples/` tem a versão `--mobile`, salvo onde indicado.

| Tipo de tela | Captura | Componente vivo (`modules/`) | O que reaproveitar |
|---|---|---|---|
| Entrar e criar conta | `login`, `cadastro` | `autenticacao/paginas/login`, `.../registro` | painel dividido, campos com rótulo |
| Lista de cartões | `campanhas`, `acervo-de-fichas` | `campanha/paginas/lista`, `ficha/paginas/acervo` | barra do topo, cartão, chip |
| Campanha | `lobby-de-campanha` | `campanha/paginas/detalhe-mestre`, `.../detalhe-jogador` | convite, cartão de membro, barras |
| Tela densa com abas | `ficha-de-jogador` | `ficha/componentes/ficha-visualizacao` | barras, grade de atributos, abas |
| Passo a passo | `ficha-criacao-guia` | `ficha/paginas/criar` | trilha numerada, resumo lateral |
| Perfil e configurações | `perfil` | `usuario/paginas/perfil` | seções empilhadas |
| Calculadora | `calculadora-de-atributos` | `simulacao/paginas/agente` | abas, stepper, grade de números |
| Combate | `iniciativa-desktop`, `iniciativa-mobile` | `encontro/paginas/painel-mestre`, `.../painel-jogador` | cartão de combatente, trilha de turnos |
| Criatura (sem `--mobile`) | `ficha-de-criatura` | `ficha/componentes/criatura-visualizacao` | mockup à mão, ver `examples/README.md` |
