# Site da 5.0.0

O site do Contratados 5 (M13). Nasceu do `frontend/`, que segue sendo o site da 4.1.4, e usa a mesma API.
As telas que dependem das regras entram uma a uma, conforme `docs/specs/backlog/m13-site-v5-e-ficha.spec.md`.

- `npm run frontend-v5:dev` (na raiz) abre em `http://localhost:4301`.
- As contas vêm de `@contratados-rpg/shared/motores/v5/<área>`. As da 4.1.4 são recusadas pelo lint.
- O que vai para o navegador recebe o nome por `chaveNavegador()`, com `v5` no começo.
- Todo pedido à API leva `X-Motor-Regras: V5`.
- `/entrada` recebe quem vem do site da 4.1.4 com a conta aberta, por um código de uso único (m13-04).
- Só testers e admins entram, até o lançamento (m13-03). Para testar com outra conta, um admin muda o
  tipo dela em Admin > Gestão, no site da 4.1.4 ou neste.
