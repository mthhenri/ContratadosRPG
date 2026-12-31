import type {
  ArquetipoEnum,
  CadenciaEnum,
  ClasseEnum,
  CombatenteOrigemEnum,
  EncontroEventoTipoEnum,
  EncontroStatusEnum,
  NivelAmeacaEnum,
  TipoDanoEnum,
  TipoFichaEnum,
} from '../../enums';
import type { FichaImagemArquivoDto, FichaImagemFocoDto } from '../ficha';

/**
 * DTOs do módulo `encontro` (m7) — o Encontro de Combate: ordem de iniciativa com a Cadência das
 * criaturas intercalada, rodadas/turnos, vida e condições dos combatentes, espelhado em tempo real
 * para a campanha. Seguem a fórmula `Entidade + Complemento? + Verbo + Dto` (CONVENTIONS):
 * entrada no infinitivo, saída no particípio, `Interno` marca o que trafega só entre service e
 * repository.
 *
 * **Fonte única (decisão do milestone).** Vida e condições de um combatente **com ficha** são as da
 * própria ficha — o encontro **não** guarda uma segunda cópia. `EncontroCombatenteResumoDto` traz
 * esses valores **lidos** da ficha no momento da consulta; só o combatente `AVULSO` (sem ficha)
 * persiste `vidaMaxima`/`vidaAtual` próprios. "Encontro" é o nome do **domínio**; a tela se chama
 * "Iniciativa".
 */

// ── Value objects ────────────────────────────────────────────────────────────

/**
 * Um slot da sequência de turnos de uma rodada. `ocorrencia` distingue os turnos múltiplos de um
 * mesmo combatente com Cadência > Singular (1 = primeiro turno, 2 = segundo, …), já
 * **intercalados** pela regra do guia — o turno extra cai no próximo slot disponível abaixo;
 * sem espaço para intercalar, a sobra fica no fim da iniciativa (P-101-03;
 * `docs/core/guia_de_mestre-v4.2.0.md` — "Intercalação na Iniciativa").
 */
export interface OrdemTurnoDto {
  readonly combatenteId: number;
  readonly ocorrencia: number;
}

/**
 * Marcador de condição sobre um combatente, com duração em rodadas (mockup: `Sangramento ·
 * 2 rodadas`). `rodadasRestantes: null` = permanente até remoção manual; `perdeTurno` marca a
 * condição que **consome** o próximo turno do combatente (ex.: `Inconsciente`, `Insolação` —
 * `sistema-v4.1.3.md`, "Condições").
 *
 * Distinto das três condições da ficha (`morrendo`/`machucado`/`inconsciente`, em
 * `FichaEstadoDto`), que são **flags alternadas manualmente** por quem joga — o motor nunca as
 * recalcula a partir de `vidaAtual` (m3-10). O encontro as **lê** da ficha; não as grava aqui.
 */
export interface CondicaoCombatenteDto {
  readonly nome: string;
  readonly rodadasRestantes: number | null;
  readonly perdeTurno: boolean;
  /**
   * Só na 5.0.0 (m15-05), em que a duração conta fins de turno do próprio combatente: o código da
   * condição do livro e, nas de dano, os acúmulos e as faces do dado de cada um.
   */
  readonly condicao?: string;
  readonly acumulos?: number;
  readonly faces?: number;
  /** Só na 5.0.0, no agente que está no turno: o dano dela neste turno ainda não entrou. */
  readonly danoPendente?: boolean;
  /** Só na 5.0.0, no avulso: a última rodada em que o dano dela já entrou. */
  readonly rodadaDoDano?: number;
  /** Só na 5.0.0, no avulso: a última rodada em que o tempo dela já contou. */
  readonly rodadaContada?: number;
}

/** As resistências de um avulso da 5.0.0 (m15-06). */
export interface EncontroAvulsoResistenciasDto {
  /** A resistência a dano. */
  readonly dano: number;
  /** Por código do tipo de dano da 5.0.0. Abaixo de zero é Fraqueza. */
  readonly tipos: Readonly<Record<string, number>>;
}

/**
 * O que o mestre informa de um avulso da 5.0.0 (m15-05), até as criaturas dela chegarem (M17):
 * Destreza e Sentidos, para a Iniciativa, o Nível de Ameaça e as resistências. O jogador só recebe
 * o Nível de Ameaça; `null` é Desconhecido.
 */
export interface EncontroAvulsoDadosDto {
  readonly destreza: number;
  readonly sentidos: number;
  readonly nivelAmeaca: NivelAmeacaEnum | null;
  /** Ausente quando ele não tem nenhuma. */
  readonly resistencias?: EncontroAvulsoResistenciasDto;
}

/**
 * Uma entrada do log do encontro — a trilha legível exibida no painel "Log da rodada". `texto` já
 * chega pronto para leitura ("sofreu 11 de dano de V. Corvalho"); `rodada`/`turno` posicionam a
 * entrada (`R3`, `T3 · 2`). `combatenteId` é nulo para eventos da rodada inteira.
 */
export interface EncontroEventoDto {
  readonly id: number;
  readonly tipo: EncontroEventoTipoEnum;
  readonly rodada: number;
  readonly turno: number;
  readonly texto: string;
  readonly combatenteId: number | null;
  readonly createdDate: string;
}

// ── Combatente ───────────────────────────────────────────────────────────────

/**
 * Item da lista de combatentes do encontro. Um combatente é **ou** uma ficha (`origem: FICHA`,
 * `fichaId` preenchido) **ou** um avulso (`origem: AVULSO`, `fichaId: null`).
 *
 * Vida/Energia: para `FICHA`, `vidaAtual`/`vidaMaxima`/`energiaAtual`/`energiaMaxima` são **lidos
 * da ficha** (fonte única, nunca duplicados em `encontro_combatente`); para `AVULSO`, vêm das
 * colunas próprias e a Energia é nula. `iniciativa` é nula enquanto não for rolada/atribuída.
 *
 * Defesas: `esquiva`/`bloqueio`/`contraAtaque` só existem para agente e NPC. **Criatura não reage
 * a ataques** — `FichaCriaturaDadosDto` tem apenas `defesa`, então os três vêm nulos para
 * `tipoFicha: CRIATURA` (a regra vence o mockup, §16 #27).
 */
export interface EncontroCombatenteResumoDto {
  readonly id: number;
  readonly encontroId: number;
  readonly origem: CombatenteOrigemEnum;
  readonly fichaId: number | null;
  readonly tipoFicha: TipoFichaEnum | null;
  readonly nome: string;
  readonly iniciativa: number | null;
  readonly cadencia: CadenciaEnum;
  /** Quantidade efetiva; em Cadência Frenética pode ser qualquer inteiro a partir de 4. */
  readonly turnosPorRodada?: number;
  readonly ordem: number;
  readonly vidaAtual: number;
  readonly vidaMaxima: number;
  readonly energiaAtual: number | null;
  readonly energiaMaxima: number | null;
  readonly defesa: number | null;
  readonly esquiva: number | null;
  readonly bloqueio: number | null;
  readonly contraAtaque: number | null;
  readonly condicoes: readonly CondicaoCombatenteDto[];
  /**
   * As três condições da própria ficha (`FichaEstadoDto`), **lidas** e nunca gravadas pelo
   * encontro: são alternadas à mão por quem joga (m3-10), não deduzidas de `vidaAtual`. Nulas
   * para o combatente avulso, que não tem ficha.
   */
  readonly morrendo: boolean | null;
  readonly machucado: boolean | null;
  readonly inconsciente: boolean | null;
  /** Destreza efetiva — desempate da ordenação de iniciativa (`shared/regras/encontro`). */
  readonly destreza: number;
  /**
   * Bônus fixo de Iniciativa do combatente — hoje só a criatura o possui
   * (`FichaCriaturaDadosDto.iniciativaBonus`, ≈ 10% do VD); agente e avulso saem `0`. Serve ao
   * atalho **Rolar tudo** do mestre, que o soma à rolagem de Destreza. O bônus de Iniciativa do
   * agente **não** é um número fixo: são **dados extras** (amplificador `Atento` + Formação da
   * Origem) que só o documento completo da ficha resolve — por isso o jogador rola a própria
   * iniciativa pelo fluxo normal (decisão do milestone) e o `Rolar tudo` é fallback.
   */
  readonly iniciativaBonus: number;
  /**
   * Dado extra de Iniciativa: amplificador `Atento` (`ajusteDadoIniciativaAmplificadores`) +
   * Formação da Origem (`PERICIA_DADO_INICIATIVA`, `obterDadoExtraIniciativaFormacao`) — soma à
   * quantidade de D6 do atalho **Rolar tudo** do mestre, ao lado da Destreza; mesma soma que
   * `dadoExtraIniciativaDaFicha` já faz para o caminho do jogador. Só o agente pode ter
   * amplificador/Formação; criatura, NPC e avulso saem sempre `0`.
   */
  readonly dadoExtraIniciativa: number;
  /** Só no agente da 5.0.0: quantos dados da Iniciativa ele pode rolar de novo. */
  readonly rerolagensIniciativa?: number;
  /** Só na 5.0.0: o que o mestre informou do avulso. Quem não é mestre não o recebe. */
  readonly dadosAvulso?: EncontroAvulsoDadosDto;
  /**
   * Só no avulso da 5.0.0, e para a mesa inteira: ela sabe o nome, a foto e o Nível de Ameaça de um
   * inimigo. `null` é Desconhecido.
   */
  readonly nivelAmeaca?: NivelAmeacaEnum | null;
  /**
   * Expressão de dados que **sobrescreve** o cálculo padrão de Iniciativa deste combatente **neste
   * encontro** (m7-19) — cobre efeito temporário de cena, condição homebrew ou ajuste pontual sem
   * precisar de sequela/Formação permanente na ficha. `null` usa o cálculo padrão (Destreza em D6 +
   * `dadoExtraIniciativa` + `iniciativaBonus`). Quando presente, tem prioridade **total** sobre esse
   * cálculo — o mestre sobrescreve a fórmula inteira, não soma a ela. Mestre-only para editar;
   * sujeita à mesma regra de `revelado` acima (zerada junto dos demais números).
   */
  readonly iniciativaFormulaCustom: string | null;
  /** Cor de identidade da ficha (m3-61); `null` cai no `--accent` de quem visualiza. */
  readonly corFicha: string | null;
  /**
   * Avatar e enquadramento da ficha. Para um agente (`tipoFicha: JOGADOR`) cuja ficha não está
   * `oculta` (m3-65), sobrevive mesmo sem `revelado` — mesmo recorte de identidade que
   * `CampanhaRepository.listarMembros` já usa fora do encontro (m7-16); `null` quando a ficha
   * está oculta ou é de uma criatura/NPC não revelado.
   */
  readonly imagemUrl: string | null;
  readonly imagemFoco: FichaImagemFocoDto | null;
  /**
   * Dono da ficha (`usuario.nome`) e classe/arquétipo — só presentes num agente (`JOGADOR`) e
   * sujeitos à mesma regra de `imagemUrl` acima: sobrevivem sem `revelado` quando a ficha não está
   * oculta. `null` para criatura/NPC/avulso ou agente oculto/não revelado (m7-16). Nível fica de
   * fora de propósito — a carteirinha identifica quem é o agente, não avalia sua força.
   */
  readonly donoNome: string | null;
  readonly classe: ClasseEnum | null;
  readonly arquetipo: ArquetipoEnum | null;
  /**
   * Resistência a dano por tipo (m7-17), mesmo total que a ficha mostra na aba Combate — soma de
   * base manual + equipamento + Formação para o agente (`montarResistencias`), soma das linhas de
   * `resistencias` para a criatura (`somarResistenciasCriaturaPorTipo`). Tipo ausente do mapa vale
   * `0`. `null` para NPC (contrato ainda não tipado, m4-05) e avulso, que não têm ficha nenhuma —
   * é um número como os outros, sujeito à mesma regra de `revelado` acima.
   */
  readonly resistencias: Partial<Record<TipoDanoEnum, number>> | null;
  /**
   * `false` quando quem consulta **não** tem direito de ver os **números** deste combatente fora
   * do encontro (m7-06): a criatura que o mestre ainda não revelou (`usuario_ficha_acesso`), a
   * ficha de outro jogador sem concessão e o avulso, que não tem ficha para revelar. Nesse caso o
   * backend **já zera** vida, energia, defesas, condições e Destreza antes de responder — o resumo
   * conserva a identidade mínima da ordem de turno (nome, iniciativa, Cadência) e, para um agente
   * de ficha não oculta, também a identidade "de carteirinha" acima (avatar, dono, classe, nível)
   * — só os números ficam atrás da concessão. O mestre recebe sempre `true`.
   */
  readonly revelado: boolean;
}

/**
 * Entrada da adição de um combatente — o `encontroId` vem da rota (`@Param`, injetado no DTO pela
 * controller). Para `FICHA`, basta `fichaId` (nome, vida, defesas e cadência são resolvidos da
 * ficha). Para `AVULSO`, o mestre informa `nomeAvulso`, `vidaMaximaAvulso` e a `cadencia`.
 */
export interface EncontroCombatenteAdicionarDto {
  readonly fichaId: number | null;
  readonly nomeAvulso: string | null;
  readonly vidaMaximaAvulso: number | null;
  readonly cadencia: CadenciaEnum | null;
  /** Obrigatório e ≥ 4 quando o avulso usa Cadência Frenética; ignorado nas cadências fixas. */
  readonly turnosPorRodada?: number | null;
  /** Obrigatória para avulso; nula/ignorada quando a origem é uma ficha. */
  readonly corAvulso?: string | null;
  /** Só no avulso da 5.0.0. */
  readonly dadosAvulso?: EncontroAvulsoDadosDto | null;
}

/** Entrada da troca dos dados de um avulso da 5.0.0, como o Nível de Ameaça que a mesa descobriu. */
export interface EncontroCombatenteDadosAlterarDto {
  readonly id: number;
  readonly dados: EncontroAvulsoDadosDto;
}

/** Entrada da troca da cor de identidade de um combatente avulso. */
export interface EncontroCombatenteIdentidadeAlterarDto {
  readonly id: number;
  readonly cor: string;
}

/** Entrada multipart da troca de imagem de um combatente avulso. */
export interface EncontroCombatenteImagemAlterarDto {
  readonly id: number;
  readonly arquivo: FichaImagemArquivoDto;
}

/** Entrada da remoção da imagem de um combatente avulso. */
export interface EncontroCombatenteImagemExcluirDto {
  readonly id: number;
}

/** Saída da adição — o combatente já resolvido, pronto para entrar na lista. */
export interface EncontroCombatenteAdicionadoDto {
  readonly combatente: EncontroCombatenteResumoDto;
}

/** Entrada da remoção de um combatente do encontro (soft delete). */
export interface EncontroCombatenteRemoverDto {
  readonly id: number;
}

/**
 * Entrada da atribuição de iniciativa a um combatente — vale tanto para o **resultado da rolagem
 * do jogador** quanto para o **override manual do mestre**. O valor final já vem somado (rolagem +
 * bônus): o cálculo é do motor de rolagem/ficha, não deste módulo.
 */
export interface EncontroCombatenteIniciativaAtribuirDto {
  readonly id: number;
  readonly iniciativa: number;
}

/** Saída da atribuição de iniciativa. */
export interface EncontroCombatenteIniciativaAtribuidaDto {
  readonly combatente: EncontroCombatenteResumoDto;
}

/**
 * Entrada da sobrescrita da expressão de dados de Iniciativa de um combatente (m7-19) —
 * mestre-only. `formula: null` remove a customização e volta ao cálculo padrão do sistema.
 */
export interface EncontroCombatenteIniciativaFormulaAlterarDto {
  readonly id: number;
  readonly formula: string | null;
}

/** Entrada da aplicação de uma condição a um combatente. `rodadasRestantes: null` = permanente. */
export interface EncontroCombatenteCondicaoAtribuirDto {
  readonly id: number;
  readonly nome: string;
  readonly rodadasRestantes: number | null;
  readonly perdeTurno: boolean;
  /** Só na 5.0.0: os mesmos campos de `CondicaoCombatenteDto`. */
  readonly condicao?: string;
  readonly acumulos?: number;
  readonly faces?: number;
}

/** Entrada da remoção manual de uma condição (antes de expirar sozinha). */
export interface EncontroCombatenteCondicaoRemoverDto {
  readonly id: number;
  readonly nome: string;
}

// ── Encontro ─────────────────────────────────────────────────────────────────

/**
 * Entrada da criação do encontro — o `campanhaId` vem da rota. Nasce em `MONTAGEM`, sem
 * combatentes. Só o **mestre** da campanha cria, e a campanha aceita no máximo **um** encontro
 * não-encerrado por vez.
 */
export interface EncontroCriarDto {
  readonly nome: string;
}

/** Saída da criação — o encontro recém-criado, ainda vazio. */
export interface EncontroCriadoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly nome: string;
  readonly status: EncontroStatusEnum;
}

/** Entrada da recuperação individual do encontro (recuperação individual sempre `{ id }`). */
export interface EncontroRecuperarDto {
  readonly id: number;
}

/**
 * Estado completo do encontro — o que a tela "Iniciativa" precisa para desenhar tudo: cabeçalho
 * (`rodadaAtual`, `turnoIndice`), lista de combatentes, a `ordemRodada` já intercalada por
 * `shared/regras/encontro` e o log. `turnoIndice` aponta para uma posição de `ordemRodada`.
 * `cenaId` é a cena dona do encontro (m7-21: todo encontro vive dentro de uma cena).
 */
export interface EncontroRecuperadoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly cenaId: number;
  readonly nome: string;
  readonly status: EncontroStatusEnum;
  readonly rodadaAtual: number;
  readonly turnoIndice: number;
  readonly combatentes: readonly EncontroCombatenteResumoDto[];
  readonly ordemRodada: readonly OrdemTurnoDto[];
  readonly eventos: readonly EncontroEventoDto[];
}

/**
 * Payload de broadcast (`encontro:alterado`) — o estado completo após uma mutação já persistida.
 * Emitido pela service **depois** de salvar, na sala `campanha:<id>` (§9, broadcast-only): nenhuma
 * escrita entra pelo gateway.
 */
export interface EncontroAlteradoDto {
  readonly encontro: EncontroRecuperadoDto;
}

/** Item de listagem dos encontros de uma campanha (corrente + histórico), com a cena dona. */
export interface EncontroResumoDto {
  readonly id: number;
  readonly campanhaId: number;
  readonly cenaId: number;
  readonly nome: string;
  readonly status: EncontroStatusEnum;
  readonly rodadaAtual: number;
  readonly quantidadeCombatentes: number;
  readonly createdDate: string;
}

/**
 * Entrada do início do combate (`MONTAGEM` → `ATIVO`) — exige todos os combatentes com iniciativa
 * definida. Calcula a ordem da rodada 1 e posiciona o turno no primeiro slot.
 */
export interface EncontroIniciarDto {
  readonly id: number;
}

/** Entrada do encerramento (`ATIVO` → `ENCERRADO`) — depois disso o encontro é imutável. */
export interface EncontroEncerrarDto {
  readonly id: number;
}

/**
 * Entrada do avanço de turno. Ao passar do último slot da rodada, a rodada **incrementa**, as
 * condições expiram e a ordem é recalculada a partir do estado atual.
 */
export interface EncontroTurnoAvancarDto {
  readonly id: number;
  /**
   * De quem é o turno que está acabando, na tela de quem pediu (m15-05). Se o combate já passou
   * dele, porque duas pessoas passaram a vez juntas, o pedido não avança de novo.
   */
  readonly turnoDe?: EncontroTurnoDto;
}

/** Um turno do combate: a rodada e quem age. */
export interface EncontroTurnoDto {
  readonly rodada: number;
  readonly combatenteId: number;
}

/**
 * Entrada da ordem entre combatentes empatados (m15-05), que a regra da 5.0.0 deixa para a mesa. Os
 * ids chegam na ordem escolhida.
 */
export interface EncontroEmpateOrdenarDto {
  readonly encontroId: number;
  readonly combatenteIds: readonly number[];
}

/**
 * Entrada do retorno ao turno anterior — simétrico ao avanço; nunca antes do 1º turno da rodada 1.
 */
export interface EncontroTurnoVoltarDto {
  readonly id: number;
}

/**
 * Entrada do pedido de iniciativa do mestre — dispara o broadcast
 * (`encontro:iniciativa-pedido`) chamando os jogadores a rolar a própria iniciativa pelo fluxo de
 * rolagem já existente.
 */
export interface EncontroIniciativaPedidoDto {
  readonly id: number;
}

/**
 * Entrada do ajuste de Vida de um combatente (m7-04) — os steppers `−`/`+` do cartão. `delta` é
 * relativo (negativo = dano, positivo = cura), porque é assim que a mesa opera: "levou 11".
 *
 * Para combatente **com ficha** o ajuste é aplicado na própria ficha pelo módulo dono
 * (`FichaService`); só o avulso muda no encontro. `origemTexto` é o complemento opcional que o log
 * exibe ("de V. Corvalho"). Zero só vale na 5.0.0, no dano de condição que a resistência segurou
 * inteiro: ele conta como cobrado.
 */
export interface EncontroCombatenteVidaAjustarDto {
  readonly id: number;
  readonly delta: number;
  readonly origemTexto: string | null;
  /** Só no avulso da 5.0.0: a condição que causou o dano, para não cobrar duas vezes na rodada. */
  readonly condicaoDoDano?: string;
}

/**
 * Entrada do ajuste de Energia de um combatente (m7-04). Só faz sentido para quem tem Energia —
 * agente e NPC; criatura e avulso não têm, e o ajuste é recusado.
 */
export interface EncontroCombatenteEnergiaAjustarDto {
  readonly id: number;
  readonly delta: number;
  readonly origemTexto: string | null;
}

/**
 * Entrada do atalho **Rolar tudo** do mestre — preenche de uma vez a iniciativa de todos os
 * combatentes que ainda não têm uma. O mapa é `combatenteId → iniciativa já somada`; quem já tem
 * iniciativa (o jogador que rolou a sua) é ignorado pelo backend, nunca sobrescrito.
 */
export interface EncontroIniciativaRolarDto {
  readonly encontroId: number;
  readonly iniciativaPorCombatente: Readonly<Record<number, number>>;
}

/** A recuperação individual de um combatente. */
export interface EncontroCombatenteRecuperarDto {
  readonly id: number;
}
