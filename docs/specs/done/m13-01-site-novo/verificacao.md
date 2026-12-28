# Verificação — m13-01, site novo

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local. Capturas e
> roteiros ficam em `.artifacts/m13-01/`, só na máquina em que rodou.

## O que foi copiado

Cerca de 300 arquivos: `core/`, os primitivos de `shared/ui/` e as peças de que eles precisam, o shell, login,
registro, perfil, gestão, acesso negado e notas de versão. Ficaram fora ficha, campanha, cena, combate, livro e
calculadoras, e com eles três dependências (`fflate`, `jspdf`, `@angular/cdk`) e as fontes de PDF. Nenhum
arquivo de `frontend/` mudou.

Novos: `chaveNavegador()`, o interceptor do cabeçalho e a página de área desligada.

## No navegador, em 1920×1080 e 360×800

| Conferido | Resultado |
| --- | --- |
| Registro, login, perfil gravado e recarregado, tema claro e escuro, saída | funcionam |
| `/fichas`, `/fichas/12`, `/campanhas`, `/simulacao`, `/regras` | área desligada, na moldura do acervo vazio |
| Notas de versão e gestão de usuários com admin | abrem; quem não é admin não entra na gestão |
| Rolagem para o lado e texto vazando na barra | nenhuma |
| Console | sem erro |
| Cabeçalho `X-Motor-Regras` | em todos os pedidos do site novo, em nenhum do atual |
| Nomes no `localStorage` | todos com `v5:contratados-rpg:` |

**Comparação com o análogo** (login e acervo vazio do site atual, lado a lado): mesmas cores, fontes, densidade
e controles. A diferença é o selo da versão e a navegação só com Fichas e Admin. Corrigido na inspeção: o selo
era grande demais e estourava 8 px no celular.

**Mesmo endereço:** servidos um depois do outro na mesma porta, no mesmo navegador, nenhum viu a sessão ou o tema
do outro, e os dois continuaram lá na volta.

## Build, testes e lint

| Item | Resultado |
| --- | --- |
| Testes do `frontend-v5` | 778 de 778 |
| Testes do `frontend` | 4.144, rodados em partes; 1 falhou na leva e passou à parte (P-151). Nenhum arquivo de `frontend/` mudou |
| Build do `frontend-v5` | 547 kB no início (o atual tem 610 kB), sem nenhuma conta da 4.1.4 no pacote |
| Lint | 0 erros. Os avisos de estilo são os dos arquivos copiados |
| Imagem Docker da API | constrói com o workspace novo e responde `/health` (ver [m13-02](../m13-02-enderecos-na-api/verificacao.md)) |

## Limite

O `environment` de produção não tem endereço de API, de propósito: o site novo ainda não pode ser publicado.
