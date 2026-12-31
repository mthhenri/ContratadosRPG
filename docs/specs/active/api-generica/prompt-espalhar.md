# Prompt da sessão que espalha o padrão

Cole o bloco numa sessão nova, na branch `contratados-5`.

```
Vamos passar o resto da API para o padrão que já vale em core/generics, features/usuario e
features/impersonacao. O autor aprovou o padrão e pediu para espalhar.

Leia antes, nesta ordem:
1. backend/PADRAO.md (como se escreve; é o que mais importa)
2. backend/src/core/generics/generics.md (o que a genérica faz)
3. docs/specs/active/api-generica.spec.md e api-generica/desenho.md
4. backend/src/features/usuario/ como modelo

Como fazer:
- Uma feature por vez, da menor para a maior: patchnote, rolagem, campanha-projecao, autenticacao,
  ficha-agente, calendario, pagina-caderno, cena, quadro-propagacao, quadro, campanha, documento,
  encontro, livro, ficha. Passo a lista e a ordem antes de começar.
- Nem tudo cabe na genérica. O que não é "uma tabela com filtros" fica escrito à mão, mas segue o
  padrão de escrita (PADRAO.md §3 a §5).
- Se a genérica precisar aprender algo (veja "O que a genérica ainda não faz" no generics.md),
  me mostre a proposta antes de mudar.
- Cada feature trocada responde igual a antes: compare numa cópia do banco local, nunca no original.
- Ponha a pasta da feature no eslint.config.mjs quando ela passar para o padrão.
- Lint, build e testes a cada feature. Um commit por feature, só quando eu pedir.
- Há outra sessão trabalhando nesta pasta (frontend-v5). Não toque nos arquivos dela e nunca use
  git add -A.

Fora do escopo: GUID/UUID (ainda vamos conversar), os frontends, e os pontos em aberto do §8 do
desenho. Fale comigo em português.
```
