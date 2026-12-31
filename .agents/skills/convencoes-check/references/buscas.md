# Buscas do `convencoes-check`

**Rode no Git Bash** (ou pela ferramenta de busca do agente): o PowerShell do projeto não tem `rg`
nem `grep`. Liste os arquivos do recorte, um por item, porque há nomes com espaço e acento:

```bash
A=( "caminho/um.ts" )                      # todos
B=( "backend/src/.../x.repository.ts" )    # os .ts e .sql do backend
T=( "frontend-v5/src/.../x.html" )         # os .html
S=( "frontend-v5/src/.../x.scss" )         # os .scss
```

O `/dev/null` no fim evita que a busca trave esperando entrada quando a lista está vazia. Acerto em
trecho que você não mudou é problema antigo: confira com `git diff`.

**Commit já feito:** a lista sai de `git show --name-only --format= <commit>`, e a busca é no
conteúdo dele, não no disco: `git grep -nE '...' <commit> -- "${A[@]}"`.

## Nomes e contratos

```bash
grep -niE 'atualiza(r|d[oa])' "${A[@]}" /dev/null
grep -nE '(interface|class|type) \w*Interno\w*Dto' "${A[@]}" /dev/null
grep -nE '^export (interface|class|type) \w+Dto\b|\benum +\w+' "${A[@]}" /dev/null
grep -nE '\b(NgModule|ngModel|ngForm)\b' "${A[@]}" /dev/null
```

- É `alterar`, em identificador; texto de tela e comentário não contam. **Exceção:** a atualização de
  formato da ficha da 5.0.0 (`AtualizadorFicha`, `atualizacoes-*.ts`) é nome do assunto.
- `Interno` só pode aparecer em DTO que já existia.
- DTO e enum moram em `shared/`: `dtos/`, `enums/`, ou dentro do motor, nos formatos dele. Enum é
  string enum, valor igual ao nome, `SCREAMING_SNAKE_CASE`; união de textos no lugar de enum também
  é achado.
- Componente é standalone e formulário é reativo.

## SQL (`B`)

```bash
grep -niE '([=<>(,]|\b(like|limit|offset|in)) *\?([^.:?]|$)' "${B[@]}" /dev/null
grep -n '\${' "${B[@]}" /dev/null
grep -niE '\binsert +into\b.*\bvalues\b|\bdefault\b' "${B[@]}" /dev/null
grep -niE '\bdelete +from\b' "${B[@]}" /dev/null
grep -niE '\bselect\b' "${B[@]}" /dev/null
grep -n 'process\.env' "${B[@]}" /dev/null
```

- Parâmetro é `:nome`; `${...}` só com trecho fixo de SQL, nunca com valor vindo de fora.
- INSERT é `INSERT ... SELECT ... RETURNING`, sem `DEFAULT` (migration com constante é outra coisa:
  skill `sql-migrations`). `VALUES` em outra linha não aparece na busca: leia o INSERT.
- Cada `SELECT` filtra `is_deleted = false` em **toda** tabela lida. A busca só aponta onde ler.
- DELETE físico é proibido. `process.env` só em `backend/src/config/` e, comentado, no `knexfile.ts`.

## Tela (os dois sites)

```bash
grep -nE '(^|[[:space:].[])(title|style|ngStyle)]? *=' "${T[@]}" /dev/null
grep -nE '#[A-Fa-f0-9]{3,8}\b|\b(rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(|color *: *(white|black|red|green|blue|gray|grey)\b|(font|font-family|border[a-z-]*radius) *: *[^v ]' "${S[@]}" /dev/null
grep -nE '(^|[ ,>+~}])#[A-Za-z_][A-Za-z0-9_-]* *([{,:.>+~]|$)' "${S[@]}" /dev/null
LC_ALL=C.UTF-8 grep -nE '.{101,}' "${T[@]}" "${S[@]}" /dev/null
printf '%s\n' "${A[@]}" | grep '\.css$'
```

- Tooltip é `[appTooltip]`, não `title` (menos em `iframe`). `[title]` num componente nosso pode ser
  só o nome de um input: veja o que ele faz.
- Cor, fonte e raio saem dos tokens. `#000` em máscara de gradiente, `border-radius: 0` e
  `font-family: inherit` pedem leitura. `[style.--cor-ficha]` é a exceção por personagem.
- Seletor de ID e arquivo `.css` não existem no projeto.
- Linha acima de 100 em HTML ou SCSS: formate **só o arquivo**, na pasta do site,
  `npx prettier --write src/...`. O `format:html-scss` reescreve o site inteiro.
