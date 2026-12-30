# Amostra

As duas primeiras partes do visual, já escritas e testadas no `frontend-v5`. Na raiz do repositório:

```
git apply docs/specs/backlog/visual-site-v5/amostra/01-base.patch
git apply docs/specs/backlog/visual-site-v5/amostra/02-login.patch
```

| Arquivo | O que faz |
| --- | --- |
| `01-base.patch` | Cores, letras, concreto, placa e campo ([visual-01-base](../../../done/visual-01-base.spec.md), itens 1 e 2) |
| `02-login.patch` | Login e criar conta, com a parede animada ([visual-02-login](../../../active/visual-02-login.spec.md)) |

- O segundo depende do primeiro. Os dois foram feitos sobre o commit `8355943`.
- As texturas, a letra do nome e o emblema já estão em `frontend-v5/public/`.
- Se um deles não encaixar, porque o código andou, faça as mesmas mudanças à mão.
- Com as duas partes aplicadas e no ar, apague esta pasta.
