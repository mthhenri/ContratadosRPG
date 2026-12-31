# Armadilhas de campo — regras do jogo

Recortes que já causaram erro. A regra continua no livro.

## 4.1.x

### Gravado não é o mesmo que valendo

`dados.derivados` e `dados.estado` guardam o que se grava e se edita. Bônus passageiro, de
amplificador portado ou Proteção equipada, é somado **na leitura** e não volta para o JSONB: gravar
esse delta vira ajuste manual. Faça a soma numa função pura de `motores/v4/agente/` e percorra ficha,
Inventário, loja, `paraResumoPublico` e o combate. Ler só o gravado já fez painel e Iniciativa
divergirem da ficha: consertar um consumidor não conserta os outros.

### Stat já fundido

Uma modificação pode criar um tipo de resistência na Proteção. Bônus que incide sobre a
Proteção-base (Maestria de Vigor, Tanque) precisa receber a base separada, senão beneficia o tipo
criado. Em `motores/v4/agente/resistencia.ts` a conta está em **dois lugares**:
`aplicarBonusProtecaoNaResistencia` (Inventário e leitura da ficha antiga) e
`calcularResistenciaEquipamento` (totais e combate). Conserte os dois, com base e final separadas.

### Classe fora da tabela

`motores/v4/dados/progressao-civil.dados.ts` só tem Treinamento 0 a 5, e Civil não usa Prestígio.
Fora da faixa, as funções de progressão devolvem lista vazia sem acusar erro. O guia de criação ainda
trata Civil como as outras classes: `PROBLEMS.md` `P-018`.

## 5.0.0

### Tirar ou renomear campo ou código da ficha

Ficha gravada continua com o nome antigo. Escreva a atualização em
`motores/v5/preparador/atualizacoes-agente.ts` (ou `atualizacoes-ameacas.ts`). O teste
`trava-formato.spec.ts` acusa o que sumiu. `GRAVAR_FORMATO=1` regrava o retrato: rode **depois** de
escrever a atualização, nunca para calar o teste. Campo ou código novo não pede atualização, salvo
campo obrigatório dentro de lista.

**A atualização ainda não migra ficha gravada:** ela roda no `PreparadorFicha`, que nenhuma tela ou
API chama (`CONTEXT.md`). A API lê o código antigo como está, o desfazer também o guarda e o rascunho
do aparelho é descartado. Antes de renomear, diga isso ao autor.

### Livro copiado de novo

`motores/v5/textos/` é gerado do livro por `npm run regras:textos-v5`: não edite à mão. Os testes leem
o livro (`v5/_livro/`), então copiar um novo pode quebrar tabelas e fichas de prova. A falha é o
aviso do que mudou: ajuste o motor, não o teste.

Antes de concluir isso: **no Windows o livro em CRLF derruba esses testes** ("O livro não tem a
seção…") sem a regra ter mudado (`PROBLEMS.md` `P-154`). E versão com outro nome de arquivo não é
lida: `_livro/livro.ts` e `scripts/textos-v5.mjs` apontam para `sistema-v5.0.0.md`.
