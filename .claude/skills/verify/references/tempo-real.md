# Verificar tempo real (WebSocket)

Quem emite e quem escuta cada evento: skill `tempo-real`. Aqui é como observar.

- O cliente conecta em `environment.apiBase || undefined` (mesma origem em dev, via proxy).
- O handshake leva o JWT em `auth.token`. Token ausente ou inválido: o gateway aceita o transporte e
  **só então** chama `disconnect(true)`. O cliente vê `connect` seguido de `disconnect`
  (`io server disconnect`), **não** `connect_error`, e não tenta de novo.
- Entrar numa sala é conferido na service dona: quem não pode ver recebe `{sucesso:false}` e não
  entra. A ficha da 4.1.4 usa `ficha:entrar` e `ficha:alterada`; a da 5.0.0, `ficha-agente:entrar` e
  `ficha-agente:mudou`.
- A entrada na sala sai por **polling**, antes do upgrade: escutar só `framesent` do WebSocket não a
  captura. Capture também os `POST` de `/socket.io/?...transport=polling`.

Cliente cru, para testar o gateway direto:

```js
const { io } = require(require.resolve('socket.io-client', { paths: [REPO] }));
io('http://localhost:3100', { auth: { token } });
```

## Reconexão

`context.setOffline(true)` **não serve**: o socket só percebe pelo ping (`pingInterval` 25s +
`pingTimeout` 20s, os padrões). É preciso derrubar o backend de verdade, **o que pede o ok do autor
se o processo for dele**.

1. Ache quem escuta a 3100 (`netstat -ano`) e derrube com `taskkill /PID <pid> /F`: é o processo
   filho, e o `nest --watch` sobrevive.
2. Com o backend fora, mude o dado **direto no Postgres**
   (`docker exec contratados-rpg-postgres psql -U postgres -d contratados_rpg -c "UPDATE ..."`), para
   não existir evento dessa mudança.
3. Para o watcher subir de novo, acrescente uma linha de comentário num `.ts` de `backend/src` e
   **restaure o arquivo** depois, comparando com uma cópia. Regravar o mesmo conteúdo não reinicia.
4. Se a tela atualizar, foi a releitura da reconexão, não o aviso.

A receita foi usada na ficha da 4.1.4. Na da 5.0.0, que compara revisões, confira antes como a tela
decide o que reler.
