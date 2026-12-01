# Verificação — investigacao-espectador-como-mestre (2026-12-01)

## Gates

- Frontend: 330 arquivos, 4063 testes passando (com `NODE_OPTIONS=--no-experimental-webstorage`, P-138).
- Lint sem erros, build concluído e `npm run repo:verificar` aprovado.

## Impacto

A Mesa saiu da página do mestre para `app-cena-mesa`; o recolhimento passou ao `CenaInvestigacaoLayout`.

| Consumidor | Classe | Resultado |
|---|---|---|
| Espectador na Investigação | pedido | retratos, colunas, partes e palco recolhíveis |
| Mestre na Investigação | acompanha (mesma Mesa) | medidas iguais às de antes: histórico 160px empilhado, 618px lado a lado |
| Jogador | não provê o estado | sem mudança (cartão grande, sem botões) |
| Prévia como jogador (usa a mesma leitura) | não provê o estado | sem botões; coberta pelos testes existentes |
| Mestre em prévia de espectador (mesma página) | pedido | como o espectador |

As preferências do navegador são as mesmas para mestre e espectador (mesma chave).

## Tela real

Base local recém-semeada, cena "Plataforma 3". Capturas em `.artifacts/espectador-investigacao/` (fora do Git).
Espectador em 1920×920, 1600×760, 1366×768 e 360×800: aberto, "Revelado pelo mestre" recolhido, só
rolagens, só agentes, tudo recolhido, recarga, selo do palco e gaveta. Mestre em 1920 e 360, jogador em 1920.
Nenhum estado teve rolagem horizontal; a coluna não rolou.

Corrigido na inspeção: um espaçamento extra entre o rolador e o histórico do mestre.

## Limites

- Não observados na tela: a prévia do mestre, foco só por teclado, outros navegadores.
- Empilhado, o botão de fechar rolagens do espectador ocupa uma linha própria.
