# Passo a passo — publicar a separação

## Antes

1. **Cópia de segurança.** Na tela de mestre de cada campanha, "Exportar campanha". O arquivo traz as fichas de agentes,
   criaturas e NPCs, e **não** traz cenas, documentos, quadro nem calendário. O plano gratuito do Supabase
   [não faz cópia automática](https://supabase.com/kb/faqs/platform/free-plan-backups). As migrations
   da `0048` à `0052` só acrescentam tabelas e colunas. A `0053` **apaga as dez tabelas da transcrição e o que houver
   nelas**, por decisão do autor em 29/12; o resto do conteúdo não muda. A cópia é para o imprevisto.
2. Conferir que a `master` não andou desde o ensaio. Se andou, trazer para a `contratados-5` e rodar os testes de novo.
3. **Ensaiar de novo.** O ensaio foi antes da M13, que mudou a API e o site e trouxe outras migrations.

## Primeira publicação

1. Pedido de junção da `contratados-5` na `master`. A conferência automática (lint e testes) precisa passar.
2. Juntar. A partir daí, tudo roda sozinho: imagens, migrations da `0048` em diante, livros (sem efeito), API nova. A Cloudflare
   compila o mesmo site. Se a migration falhar, ela se desfaz inteira e a API de hoje continua no ar.
3. Conferir no ar: entrar, abrir uma ficha, mudar a Vida, recarregar, abrir a campanha.

### Se der errado

No console do Google Cloud: Cloud Run, o serviço da API, "Revision history", os três pontos da revisão anterior,
"Manage traffic", "Send all traffic to one revision", "Save"
([documentação](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration)). O banco fica como está.
**Depois de uma volta assim, as publicações seguintes não recebem acesso** até alguém mandar o tráfego de novo para a
revisão mais recente.

Para tirar também da `master`: reverter a junção. As migrations podem ficar no banco sem atrapalhar.

## Segunda publicação, com pelo menos um dia de intervalo

1. Pôr a "Motor de regras obrigatorio em campanha e ficha" em `backend/src/database/migrations/`, com o próximo
   número livre, ajustar o arquivo citado na spec, rodar os testes e juntar.
2. Conferir no ar criando uma campanha de teste e apagando-a.

### Se der errado

Desfazer essa migration primeiro (o bloco `DOWN` dela, só duas linhas) e só então voltar a revisão da API.
