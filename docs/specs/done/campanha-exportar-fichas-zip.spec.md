# campanha-exportar-fichas-zip.spec.md

> Task avulsa. Origem: pedido do autor (2026-11-30): o mestre exporta todas as fichas da campanha num
> ZIP, para balancear e fazer prospecção de builds, sem nada novo na ficha do jogador. Estende o envelope
> de `ficha-json-exportar-importar-admin` (`done/`). Não substitui
> `ficha-exportar-criatura-npc-agente.spec.md` (PDF/Markdown/HTML), que continua no backlog.

## Objetivo

O mestre de uma campanha baixa, num único ZIP, um JSON por ficha da campanha (agentes, criaturas e NPCs).

## Decisões do autor

- **Quem:** qualquer mestre, só da própria campanha. O "Exportar" do acervo e do cabeçalho da ficha
  continua só para administrador.
- **Onde:** item "Exportar campanha" na coluna de ações da tela do mestre, depois de "Editar campanha".
- **Montagem no navegador:** lista as fichas e lê uma a uma pelas rotas que já existem; compacta com
  `fflate`. Sem rota nova e sem mudança de permissão no backend.

## Entregáveis

1. `FichaJogadorExportadaDto` em `shared/src/dtos/ficha/ficha-arquivo.dtos.ts`: o envelope atual
   (`formato`, `versao: 1`, `tipo: JOGADOR`, `exportacaoData`, `nome`, `cor`, `dados`). Só para análise:
   a importação continua aceitando apenas Criatura e NPC.
2. ZIP `campanha-<nome>-<AAAA-MM-DD>.zip` com as pastas `agentes/`, `criaturas/` e `npcs/`; um arquivo
   por ficha não excluída da campanha, inclusive as ocultas, com os dados que o mestre enxerga. Nomes
   repetidos na mesma pasta ganham sufixo `-2`, `-3`…
3. Item "Exportar campanha" em `detalhe-mestre`, inerte enquanto a exportação roda, com ícone próprio
   `exportar` (par do `importar`, sem emprestar glifo de outro conceito).
4. Avisos: sucesso com a contagem de fichas; campanha sem fichas não baixa nada e avisa; falha ao ler uma
   ficha cancela o ZIP inteiro e o aviso diz qual ficha falhou.

## Critérios de Aceite

- Testes unitários: envelope de agente, nomes de arquivo com colisão, conteúdo do ZIP (descompactado no
  teste), falha parcial sem download, campanha vazia, item na tela do mestre.
- Build e lint dos workspaces tocados; testes do `shared` e do `frontend`.
- Gate visual (`verify`) em `1920×1080` e `360×800`: coluna de ações do mestre com o item, comparado aos
  itens vizinhos ("Editar campanha"); download real conferido.

## Fora de Escopo

- Imagens, cenas, documentos, quadro, rolagens, inventário do esquadrão.
- Importar em lote ou importar ficha de agente.
- Mudar quem vê o "Exportar" do acervo ou da ficha.

## Dependências

`ficha-json-exportar-importar-admin` (`done/`).
