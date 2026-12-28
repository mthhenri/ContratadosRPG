# m15-01-criar-convidar-entrar-e-ligar.spec.md

> Task 1 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md), passo 40 do plano.

## Objetivo

No site novo, um tester ou admin cria uma campanha 5.0.0, convida a mesa, e cada um liga a ficha dele.

## Entregáveis

1. **A versão nasce com a campanha:** a API marca a campanha com a versão do site que a criou, e nada a troca depois.
2. **Lista de campanhas:** só as 5.0.0 da pessoa, com criar, entrar por código e abrir.
3. **Página da campanha:** o esquadrão, com o cartão da ficha nova; quem não pode abrir a ficha do colega vê só a carteirinha.
4. **Convites, membros, editar e excluir**, com as permissões de hoje.
5. **Ligar uma ficha:** só o dono, só 5.0.0 com 5.0.0, e a cópia de teste da M14 também pode entrar. Tirar também.
6. **Avisos ao vivo:** entrada, saída, ficha ligada e Vida mudada aparecem sem recarregar, relendo só a parte que mudou.

## Critérios de Aceite

1. Campanha criada no site novo é 5.0.0; criada no atual, 4.1.4. Cada site lista só as suas.
2. O jogador comum não cria nem entra: vê o aviso, e o convite continua valendo para quando ele puder.
3. O convite de uma versão é recusado no site da outra, com uma frase que diz o motivo.
4. O Mestre não liga a ficha de um jogador por ele. A ficha 4.1.4 não entra em campanha 5.0.0, nem o contrário.
5. A cópia de teste entra na campanha, e a original continua na dela.
6. O colega sem acesso não recebe Vida nem Energia, nem no aviso.
7. As telas funcionam em 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado.

## Fora de Escopo

- O aviso ao abrir o link de uma campanha da outra versão (m15-02).
- Caderno, quadro, Biblioteca, calendário, espectador e prévia (m15-03); painéis de jogo e combate (m15-04 a m15-06).

## Decisões de implementação

- **`CampanhaAberta`** vive na página e guarda a campanha aberta. Os avisos que chegam juntos viram uma leitura só.
- **Gravar a ficha avisa a campanha** pelos mesmos recortes da 4.1.4 (`FichaService.emitirRecortesAlterados`).
- **Análogos visuais:** a lista de campanhas e a página de detalhe do site atual, com o cartão da lista de fichas do novo.
  Nenhuma peça nova em `shared/ui`.

## Dependências

- [`m13-08`](m13-08-ficha-principal.spec.md) e [`m14-02`](m14-02-trazer-a-ficha.spec.md).
