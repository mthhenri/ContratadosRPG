# campanha-exportar-fichas-zip — verificação (2026-11-30)

## Gates

- `npm run test --workspace=frontend` com `NODE_OPTIONS=--no-experimental-webstorage` (contorno já registrado em
  `PROBLEMS.md` para o Node 26): 327 arquivos, 4044 testes, todos passaram.
- `lint` de `frontend` e `shared`: 0 erros (só os avisos de aspas preexistentes).
- `build` de `shared` e `frontend`: ok. O aviso de budget do bundle inicial é preexistente; o código novo e o
  `fflate` ficam em chunk lazy.
- Backend sem mudança; testes e build dele não foram rodados.

## Ao vivo

Backend local já no ar (3100) e frontend próprio na 4302. Campanha descartável com cópias de fichas do banco local
(2 agentes de mesmo nome, 2 criaturas, 2 NPCs ocultos), marcada como excluída no fim.

- `1920×1080` e `360×800`: ZIP baixado com 6 arquivos nas três pastas, sufixo `-2` no nome repetido, NPCs ocultos
  incluídos; sem overflow horizontal nem erro de página; alvo de 44px.
- Falha simulada (500 numa criatura): nenhum download, item volta a ficar ativo. Aparecem dois avisos: o genérico
  do interceptor e "Exportação cancelada", com o nome da ficha.
- `1366×768`, campanha vazia: aviso "Nada para exportar", sem download.

## Comparação visual

Análogo: os itens vizinhos da coluna ("Editar campanha"). Mesmo primitivo (`app-coluna-acoes-item`), densidade,
tooltip e comportamento retraído, expandido e folha "Mais" no mobile.

## Limites

- Em `1366×768` a coluna do mestre passou a rolar por dentro (30px): "Excluir campanha" fica em parte sob
  "Ferramentas" até rolar. É o comportamento do primitivo (`coluna-acoes-regiao.component.scss`).
- Não observado ao vivo: o estado inerte durante a exportação (coberto por teste da página) e `960×1080`.
- Sem revisão independente.

## Impacto

| Item | Consumidores | Efeito |
|---|---|---|
| `FichaArquivoJsonService.baixar`/`recuperar` | acervo, `ExportarFichaJson` | mesmo comportamento |
| `nomeArquivoFichaExportada` | service acima | mesmos nomes para Criatura/NPC |
| `shared/.../ficha-arquivo.dtos.ts` | importação | só um DTO novo |
| Glifo `exportar` | nenhum anterior | glifo novo, par do `importar` |

Evidências brutas (locais): `.artifacts/campanha-exportar-fichas-zip/`.
