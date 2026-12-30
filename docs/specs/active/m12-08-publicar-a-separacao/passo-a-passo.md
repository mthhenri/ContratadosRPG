# Passo a passo — publicar a separação

## Antes

1. **Cópia de segurança.** Na tela de mestre de cada campanha, "Exportar campanha". O arquivo traz as fichas de agentes,
   criaturas e NPCs, e **não** traz cenas, documentos, quadro nem calendário. O plano gratuito do Supabase
   [não faz cópia automática](https://supabase.com/kb/faqs/platform/free-plan-backups). As migrations
   da `0048` à `0052` só acrescentam tabelas e colunas. A `0053` **apaga as dez tabelas da transcrição e o que houver
   nelas**, por decisão do autor em 29/12; o resto do conteúdo não muda. A `0054` só troca índices, e a `0055` só
   acrescenta a coluna do GUID. A cópia é para o imprevisto.
2. Conferir que a `master` não andou desde o ensaio. Se andou, trazer para a `contratados-5` e rodar os testes de novo.
3. **O ensaio novo já foi feito**, em 30/12, com as migrations da `0048` à `0055` ([verificação](verificacao.md)). Só
   precisa de outro se entrar migration ou se a `master` andar. O roteiro e os scripts estão em
   [`backend/tools/ensaio`](../../../../backend/tools/ensaio/README.md).
4. **Publicar num horário sem ninguém jogando.** Com o site em uso, um pedido e a migration podem travar um ao outro, e o
   banco cancela um dos dois. Se for o pedido, a pessoa vê um erro e tenta de novo. Se for a migration, todas as da leva se
   desfazem e basta rodar a publicação outra vez.

## Publicação

1. Pedido de junção da `contratados-5` na `master`. A conferência automática (lint e testes) precisa passar.
2. Juntar. A partir daí, tudo roda sozinho: imagens, migrations da `0048` em diante, livros (sem efeito), API nova. A Cloudflare
   compila o mesmo site. Se uma migration falhar, todas as da
   publicação se desfazem juntas e a API de hoje continua no ar (ensaiado). As notas de versão são enviadas de novo, iguais,
   porque o `package.json` mudou; nenhuma tag nova sai.
3. Conferir no ar: entrar, abrir uma ficha, mudar a Vida, recarregar, abrir a campanha.

### Se der errado

No console do Google Cloud: Cloud Run, o serviço da API, "Revision history", os três pontos da revisão anterior,
"Manage traffic", "Send all traffic to one revision", "Save"
([documentação](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration)). O banco fica como está: a API
de hoje funciona sobre ele (ensaiado).
**Depois de uma volta assim, as publicações seguintes não recebem acesso** até alguém mandar o tráfego de novo para a
revisão mais recente.

Para tirar também da `master`: reverter a junção. As migrations podem ficar no banco sem atrapalhar. Desfazê-las também
funciona, mas as tabelas da transcrição voltam vazias.
