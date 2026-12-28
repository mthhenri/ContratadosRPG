# m13-01-site-novo.spec.md

> Task 1 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 23 do plano.

## Objetivo

O site do Contratados 5 existe em `frontend-v5/`, com a aparência de hoje, e abre no ambiente de teste com
login, perfil e tema. O que depende das regras aparece como área desligada.

## Entregáveis

1. **O workspace `frontend-v5`**, com build, testes e lint próprios, na porta `4301` e com o mesmo proxy para a
   API. Os scripts da raiz ganham `frontend-v5:dev`.
2. **Só entra código usado e que não depende das regras da 4.1.4:** os serviços e guardas de `core/`, os
   primitivos de `shared/ui/` e as peças de que eles precisam, o shell, login, registro, perfil, gestão de
   usuários, acesso negado e notas de versão. Ficha, campanha, cena, combate, livro e calculadoras não são
   copiados: cada um entra na tarefa que o religa.
3. **Áreas desligadas.** `/fichas` (destino depois do login), `/campanhas`, `/simulacao` e `/regras` abrem uma
   página que diz que a área ainda não chegou à 5.0.0. A barra do topo mostra só Fichas e, para quem é admin,
   Admin.
4. **A pessoa sabe em qual site está:** selo "Regras 5.0.0" na barra do topo (só "5.0.0" no celular) e versão no
   título da aba.
5. **Nomes próprios no navegador.** Tudo que vai para o `localStorage` passa por um único ponto, que põe `v5:` no
   começo. O lint recusa o nome antigo escrito à mão.
6. **A versão em todo pedido à API:** cabeçalho `X-Motor-Regras: V5`, tirado de `environment`.
7. **Trava entre os motores:** no `frontend-v5`, o lint recusa importar as contas da 4.1.4 e o seletor.
8. **O `environment` de produção não tem endereço de API.** Ele é preenchido na publicação do site novo.
9. **Ferramentas do repositório** passam a conhecer o workspace: sincronização de versão, `npm run impacto`,
   verificação de organização e a imagem Docker da API, que precisa do `package.json` de cada workspace.

## Critérios de Aceite

1. `build`, `lint` e testes do `frontend-v5` passam. Os do `frontend` dão o mesmo resultado de antes e nenhum
   arquivo dentro de `frontend/` muda.
2. A imagem Docker da API constrói e responde `/health`.
3. No ambiente de teste, nos viewports `1920×1080` e `360×800`: registro, login, perfil, troca de tema, gestão
   de usuários, notas de versão, área desligada e saída, sem erro no navegador nem rolagem para o lado.
   Análogos: as mesmas telas do site atual e, para a área desligada, o acervo de fichas vazio.
4. **Os dois sites no mesmo endereço**, um depois do outro, no mesmo navegador: a sessão e o tema de um não
   aparecem no outro e continuam lá na volta.
5. Todo pedido do site novo leva o cabeçalho da versão, e nenhum do site atual leva.

## Fora de Escopo

- Aceitar os dois endereços na mesma API (m13-02). Aqui a verificação usa uma API de teste com a origem do
  site novo.
- Listar e criar fichas, a trava de tester e a passagem entre os sites.
- Publicar o site novo, criar projeto na Cloudflare ou mudar o visual.

## Dependências

- [`m12-05-seletor`](m12-05-seletor.spec.md) e [`m12-07`](m12-07-api-com-dois-motores.spec.md).

## Riscos e Mitigação

| Risco | Como evitar |
| --- | --- |
| Uma tela copiada trazer conta da 4.1.4 junto | Nada de `shared/regras` entra, e o lint cobra isso |
| Mudar a instalação dos pacotes do site atual ou da API | As dependências são as mesmas versões, e a imagem da API é construída no fim |
