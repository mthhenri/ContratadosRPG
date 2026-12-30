# Verificação — dependência circular da API

> 2026-12-30, PostgreSQL 16 local, dados de desenvolvimento. Nada foi publicado.

## O círculo

| | Antes (`51db175`) | Depois |
| --- | --- | --- |
| Partes no círculo | 13 (12 módulos e o tempo real) | 0 |
| `forwardRef` | 44, em 27 arquivos | 0 |
| O tempo real importa de `modules/` | 6 módulos | nenhum |

A trava (`backend/src/dependencia-circular.spec.ts`) foi posta à prova: com um import da ficha escrito de propósito no
tempo real, ela falha e diz o nome das três partes que entram no círculo.

## Antes e depois, com pessoas conectadas

A API de antes e a de agora subiram lado a lado, cada uma com uma cópia do mesmo banco. Um script fez as mesmas 58 ações
nas duas, com seis conexões: Mestre, dois jogadores, um espectador, um jogador ligado sem entrar em sala, e uma com
token inválido. Para cada ação ele guarda a resposta e o que cada conexão recebeu, em ordem.

**Resultado: iguais, nos 203 avisos.** Data, id sorteado e o texto binário do Caderno, que mudam a cada execução, ficam
fora da comparação.

- **Ficha:** entrar, ser recusado, mudar a vida, dar e tirar acesso, ocultar e voltar a mostrar, sair. A história e as
  anotações não chegam em nenhum aviso.
- **Combate:** a vida mudada na ficha chega à Iniciativa, e a de quem está fora da luta não gera aviso de combate.
- **Rolagem:** a pública vai a todos, a privada só ao Mestre, e o feed se refaz quando a ficha fica oculta.
- **Documento:** a leitura de documento oculto é recusada; quem lê, sai, cai ou perde o acesso muda a lista do Mestre.
- **Quadro e Caderno:** a mão, o item "Só eu vejo", o pedido do espectador, e a presença que chega antes da sala.
- **Campanha:** papel trocado, membro removido, estado, inventário e calendário.

A exclusão de uma rolagem foi recusada nas duas (403), então só os testes a cobrem.

## Testes

- API: 99 arquivos e 1.679 testes passam, contra 92 e 1.674 antes. Os 78 pulados são os que pedem banco.
- Os que pedem banco rodaram à parte e passam, menos um que não rodou, o da ferramenta que importa pacote de regras. O da
  importação dos livros passou do limite de 5 segundos junto com os
  outros, e passou sozinho com limite maior.
- Tipos, lint sem erro e build passam.
