import type {
  ArquetipoEnum,
  ClasseEnum,
  FormacaoBonusEnum,
  FragmentoModuloEnum,
  HabilidadeCategoriaEnum,
  PersonalidadeEstagioEnum,
  RolagemPresetTipoEnum,
  SeveridadeLesaoEnum,
  TipoDanoEnum,
} from '../../enums';
import type { AmplificadorAplicadoDto, CarrinhoItemDto, OpcaoBonusConsumoFragmentoDto } from '../../motores/v4/compras';
import type { FichaComboDto } from './ficha-combo.dtos';

/**
 * Contrato tipado do documento JSONB `ficha.dados` para a **ficha de jogador**
 * (m3-01). Forma final derivada de `docs/core/sistema-v4.1.3.md` — o documento
 * vence o código (proibição #27). É a fundação consumida pelo backend (validação
 * autoritativa via `shared/regras`, m3-03) e pelo frontend (cálculo/exibição ao
 * vivo). Camada `shared/` pura: nenhuma migration, service ou endpoint aqui.
 *
 * ── Modelo relacional × JSONB (SYSTEM.SPEC §10.4) ────────────────────────────
 * Identidade, posse e permissão são colunas de `ficha` (campanha, dono, tipo,
 * nome). Tudo abaixo é **conteúdo de jogo** e vive só no JSONB `dados`.
 *
 * ── Derivado: calculado ao vivo, salvo Vida/Energia máximas (revisto m3-10) ──
 * A maioria dos derivados **não entra** neste documento — limite de Energia
 * negativa, Defesa/Esquiva/Bloqueio, Deslocamento, Dano de Corpo/Furtivo,
 * Inventário máximo, Área de Percepção (`5 + Sentidos × 5`), DT de atributo,
 * Proficiência, Sanidade (não é barra), Patente (do Prestígio), Salário e Limite
 * de Modificações — são funções de classe/nível/atributos calculadas por
 * `shared/regras` no front (exibição) e no back. **Exceção (m3-10):** Vida máxima
 * e Energia máxima **são persistidas** (`estado.vidaMaxima`/`energiaMaxima`):
 * snapshot na criação, depois **editáveis** (o motor não as recalcula). Opcionais
 * — ausentes em fichas antigas, caem no derivado.
 *
 * ── Validação estrutural + liberdade de edição (SYSTEM.SPEC §11, revisto m3-10) ─
 * Este contrato é um `interface readonly` puro, como todos os DTOs do shared. A
 * validação **estrutural** (class-validator: `@IsEnum`/`@IsInt`) da forma do
 * documento é a camada 1. A camada 2 (`shared/regras`) **deixou de travar faixas
 * do estado salvo** (m3-10 — liberdade total do usuário): **não** há mais coerção
 * "HP ≤ máximo" nem "atributo dentro do limite de classe". A única regra de
 * domínio que permanece na ficha é a **Maestria** (atributo com 6+; única).
 *
 * ── Escopo ───────────────────────────────────────────────────────────────────
 * Casamento 1:1 com o documento em **classe / atributos / maestria / identidade / estado /
 * inventário** (+ arquétipo, nível, prestígio, habilidades, anotações, dinheiro). Ainda
 * **fora**: Peculiaridade de Experimento — entra quando as tasks de ficha o exigirem. A
 * **Maestria** entrou no contrato em m3-10; a **Identidade** (Personalidade, Origem) em
 * m3-23; **Dinheiro** em m3-34 (Salário é derivado da Patente, `shared/regras/patente` —
 * não persistido). Ver SCHEMA.md.
 */

/**
 * Os dez atributos de um agente (`docs/core/sistema-v4.1.3.md` — "Atributos").
 * O documento agrupa cinco como Físicos (Destreza, Força, Luta, Pontaria, Vigor)
 * e cinco como Mentais (Intelecto, Medicina, Sentidos, Social, Vontade), mas isso
 * é só um agrupamento de leitura — todos moram no mesmo bloco.
 *
 * "Sentidos" é um atributo (não um campo à parte): a Área de Percepção é derivada
 * dele (`5 + Sentidos × 5`) e não é guardada. Cada atributo inicia com 1 ponto
 * base; na criação distribuem-se 4 pontos (máx. 3 num único atributo, 2 nos
 * demais), teto por atributo que sobe para 6 após finalizar a ficha; a Maestria
 * (única na ficha) leva um atributo além disso. Lesões podem reduzir atributos.
 */
export interface FichaAtributosDto {
  readonly destreza: number;
  readonly forca: number;
  readonly luta: number;
  readonly pontaria: number;
  readonly vigor: number;
  readonly intelecto: number;
  readonly medicina: number;
  readonly sentidos: number;
  readonly social: number;
  readonly vontade: number;
}

/**
 * Uma sequela: instabilidade mental **temporária** (`sistema-v4.1.3.md` —
 * "Saúde" > Sanidade). Ganha ao falhar num teste de Vontade; removida ao voltar à
 * base ou num descanso longo e confortável. O limite (Vontade) e os efeitos
 * mecânicos são domínio de `shared/regras`; aqui guarda-se só a entrada nomeada.
 */
export interface FichaSequelaDto {
  readonly nome: string;
  readonly descricao?: string;
}

/**
 * Um trauma: versão **permanente** de uma sequela (`sistema-v4.1.3.md` — Sanidade).
 * Não é removível, apenas **tratável** (o tratamento reduz a penalidade, não some
 * com o trauma) — daí `tratado`. O limite de traumas não-tratados (Vontade + 1;
 * Experimentos Vontade − 1) é validado por `shared/regras`.
 */
export interface FichaTraumaDto {
  readonly nome: string;
  readonly descricao?: string;
  /** `true` se já recebeu tratamento (penalidade reduzida). O trauma permanece na ficha. */
  readonly tratado: boolean;
}

/**
 * Registro de um Fragmento Potencializador **consumido** (`sistema-v4.1.3.md` — "⬦ Consumo de
 * Fragmentos"; m3-64). A sequela "Rejeição Biológica" carrega o mesmo texto na `descricao`, mas só é
 * gerada quando o jogador **não** evita o Preço de Sanidade com o teste de Vontade. Este registro é
 * incondicional: existe sempre que um fragmento é consumido, independente da sequela.
 *
 * Guarda também o suficiente para **reverter** o consumo (m3-64, correção — "remover um fragmento
 * consumido"): o bônus estruturado (`opcao`/`atributoEscolhido`, entrada de
 * `reverterBonusConsumoFragmento`), o delta de Energia Máxima que o consumo aplicou
 * (`custoAquisicao - energiaMaximaExtra` do Preço de Sanidade) e o próprio item removido do
 * inventário, para devolvê-lo. Sem isso o registro seria só um texto de exibição, incapaz de desfazer
 * o que descreve.
 */
export interface FichaFragmentoConsumidoDto {
  readonly modulo: FragmentoModuloEnum;
  /** Bônus "Consumido" escolhido, já formatado (ex.: "+3 em Defesa"). Só exibição — não é regra. */
  readonly bonusEscolhido: string;
  /** Opção estruturada escolhida — entrada de `reverterBonusConsumoFragmento` ao remover o registro. */
  readonly opcao: OpcaoBonusConsumoFragmentoDto;
  /** Atributo-alvo quando `opcao.tipo === 'TESTE'`; `null` nos demais tipos. */
  readonly atributoEscolhido: keyof FichaAtributosDto | null;
  /** Delta de Energia Máxima que o consumo aplicou (pode ser negativo) — subtraído ao reverter. */
  readonly deltaEnergiaMaxima: number;
  /** Snapshot do item de fragmento removido do inventário ao consumir — devolvido ao reverter. */
  readonly item: CarrinhoItemDto;
}

/**
 * Uma lesão física (`sistema-v4.1.3.md` — "Lesões"): remove pontos de um atributo
 * conforme a severidade. Guarda-se qual atributo foi afetado, quantos pontos
 * restam removidos (pode ser reduzido por tratamento/reabilitação) e se já se
 * tornou permanente (após entrar em "Morrendo" o suficiente enquanto lesionado).
 */
export interface FichaLesaoDto {
  /** Atributo afetado — uma das chaves de `FichaAtributosDto`. */
  readonly atributo: keyof FichaAtributosDto;
  /** Pontos de atributo removidos por esta lesão (LEVE 1 / GRAVE 3 / MORTAL 5 na origem; reduzível por tratamento). */
  readonly pontos: number;
  readonly severidade: SeveridadeLesaoEnum;
  /** `true` quando a lesão se tornou irreversível (afeta todo cálculo que usa o atributo). */
  readonly permanente: boolean;
  /** Descrição livre da lesão (o quê/como) — opcional, só exibição. */
  readonly descricao?: string;
}

/**
 * Uma habilidade da ficha (`sistema-v4.1.3.md` — "Habilidades"). Sem catálogo
 * tipado de habilidades no `shared/regras` (diferente de compras), a ficha guarda
 * a habilidade de forma desnormalizada: nome, custo de Energia, categoria de
 * origem e o texto do efeito.
 */
export interface FichaHabilidadeDto {
  readonly nome: string;
  readonly categoria: HabilidadeCategoriaEnum;
  /**
   * Custo em Energia (a notação `[N E]` do documento). `0` para habilidades
   * gratuitas (`[0 E]`); `null` para custo variável (`[X E]`).
   */
  readonly custoEnergia: number | null;
  readonly descricao: string;
  /**
   * Classe/arquétipo/subclasse **de origem** quando a habilidade veio do catálogo do
   * sistema (para o chip nomear a fonte — "Classe - Especialista" quando é de outra classe).
   * Indefinida em habilidades personalizadas e nas Gerais. Retrocompatível: fichas antigas
   * sem o campo exibem só o rótulo da categoria.
   */
  readonly origem?: ClasseEnum | ArquetipoEnum;
}

/**
 * Inventário do agente — **reusa o formato do carrinho da calculadora M1**
 * (entregável #2): itens (com suas modificações) + amplificadores acoplados, os
 * mesmos contratos tipados de `shared/regras/compras` (`CarrinhoItemDto` já
 * carrega as `modificacoes`). Nenhum tipo duplicado; `regras/` continua zero-dep.
 * O limite de inventário (`Força × 5`) e a validação de custo/peso/limites de
 * modificação por patente são domínio de `shared/regras`, não deste documento.
 */
export interface FichaInventarioDto {
  readonly itens: readonly CarrinhoItemDto[];
  readonly amplificadores: readonly AmplificadorAplicadoDto[];
}

/**
 * Estado mutável de saúde do agente durante o jogo (`sistema-v4.1.3.md` —
 * "Saúde"). Vida e Energia atuais são valores correntes (os máximos são
 * derivados). A Sanidade não é uma barra: materializa-se nas listas de sequelas
 * (temporárias) e traumas (permanentes). As lesões físicas removem atributos.
 */
export interface FichaEstadoDto {
  /**
   * Vida corrente. **Pode exceder a máxima** (m3-10 — o mestre reflete eventos de campanha);
   * zerá-la dispara "Morrendo".
   */
  readonly vidaAtual: number;
  /**
   * Energia corrente. Pode **negativar** (o documento permite gastar além de 0) e **pode exceder a
   * máxima** (m3-10).
   */
  readonly energiaAtual: number;
  /**
   * Vida **máxima** — snapshot calculado por `shared/regras` **na criação** e depois **editável**
   * (m3-10): o motor não a recalcula automaticamente. **Opcional** por retrocompatibilidade — quando
   * ausente (fichas anteriores a m3-10), cai no derivado `calcularVida(classe, nível, vigor)`. Subir
   * de nível **soma** o delta de progressão a este valor stored (não recalcula do zero).
   */
  readonly vidaMaxima?: number;
  /** Energia **máxima** — mesmo modelo de `vidaMaxima` (snapshot na criação, depois editável; m3-10). */
  readonly energiaMaxima?: number;
  readonly sequelas: readonly FichaSequelaDto[];
  readonly traumas: readonly FichaTraumaDto[];
  readonly lesoes: readonly FichaLesaoDto[];
  /**
   * Condição **Morrendo** (`sistema-v4.1.3.md` — "Condições": teste de Vigor a cada turno, DT
   * crescente; falhar mata). Alternada **manualmente** pelo dono/mestre — não é recalculada
   * automaticamente a partir de `vidaAtual` (mesma filosofia de m3-10: o estado narrativo é
   * refletido por quem joga, não travado pelo motor). Opcional por retrocompatibilidade —
   * ausente equivale a `false`.
   */
  readonly morrendo?: boolean;
  /**
   * Condição **Machucado** (`sistema-v4.1.3.md` — "Condições": resultado de um golpe que
   * removeu metade da vida; só sai ao recuperar 100%). Alternada manualmente, mesmo modelo de
   * `morrendo`.
   */
  readonly machucado?: boolean;
  /**
   * Condição **Inconsciente** (`sistema-v4.1.3.md` — "Condições": impossibilitado de agir ou
   * reagir, também Vulnerável). Alternada manualmente, mesmo modelo de `morrendo`.
   */
  readonly inconsciente?: boolean;
}

/**
 * Bloco de **derivados persistidos** (m3-10 — "nada é exclusivamente calculado"). São calculados
 * **uma vez na criação** por `shared/regras` (`calcularDerivados`) e a partir daí **stored e
 * editáveis**; o motor não os recalcula sobre as edições. Todos **opcionais**: ausentes (fichas
 * anteriores a m3-10) caem no cálculo ao vivo como fallback. `undefined` numa stat que a classe não
 * possui (ex.: Civil sem `defesa`/`proficiencia`/`danoFurtivo`). Vida/Energia máximas moram em
 * `FichaEstadoDto` (mais perto de vida/energia atuais), não aqui.
 */
export interface FichaDerivadosDto {
  readonly defesa?: number;
  readonly esquiva?: number;
  readonly bloqueio?: number;
  /**
   * Contra-Ataque — calculado por `calcularContraAtaque` (`shared/regras/agente/defesa`) a
   * partir da variante da habilidade "Contra-Ataque" em `dados.habilidades`; ausente quando a
   * ficha não tem a habilidade. Editável no próprio lugar como override manual (m3-10, mesmo
   * mecanismo de Defesa/Esquiva/Bloqueio) — o valor digitado vence o calculado.
   */
  readonly contraAtaque?: number;
  readonly deslocamento?: number;
  readonly proficiencia?: number;
  /** Dano de Corpo a Corpo em notação de dados (ex.: `"1d6+3"`) — `calcularDanoCorpo`. */
  readonly danoCorpoACorpo?: string;
  /** Dano Furtivo em notação de dados; `undefined` na classe que não o possui. */
  readonly danoFurtivo?: string;
  readonly percepcao?: number;
  readonly inventarioMaximo?: number;
  readonly habilidadesPorTurno?: number;
  /**
   * Base **manual** de resistência por tipo de dano (ajuste pós-m3-36) — complementada pela soma do
   * equipamento (itens equipados + Fragmento aplicado + amplificadores `Resistente`/`Defesa`,
   * `shared/regras/agente/resistencia` `montarResistencias`). Ausente/tipo ausente = 0 manual;
   * a aba Combate sempre mostra os cinco tipos, mesmo em 0.
   */
  readonly resistencias?: Partial<Record<TipoDanoEnum, number>>;
}

/**
 * Um passo **seguinte** de um preset encadeado (m3-21): uma rolagem disparada após a primária
 * (ex.: o dano depois do teste da arma, ou o dano crítico).
 */
export interface FichaRolagemPassoDto {
  readonly nome: string;
  /** Fórmula do passo — expressão de dados completa (m3-29; ex.: `LUTd20kh1 + PROF`, `2d8 [Físico]`). */
  readonly formula: string;
  readonly descricao?: string;
  /**
   * Nomes das **habilidades** da ficha usadas **neste passo** (m3-22; efeitos aposentados em m3-31): ao
   * rolá-lo, debita a **Energia** de cada ocorrência. A lista é um **multiconjunto** — o mesmo nome pode
   * repetir para aplicar a habilidade mais de uma vez (energia soma por ocorrência). As habilidades
   * **não** alteram mais a fórmula: quem lê a descrição aplica o efeito na mão. Ausente = passo sem habilidade.
   */
  readonly habilidades?: readonly string[];
  /**
   * `true` marca o passo como **critável** (m3-30): a UI oferece um botão "Rolar crítico" além do
   * "Rolar", e o crítico **dobra** o dano (dados, fixos e atributos da fórmula), exceto valores de
   * Patente/Nível (`PROF`/`NIV`), por decisão D4 de m3-30. No livro corrente,
   * `sistema-v4.1.3.md` ("Medicinais"), essa exclusão é explícita na cura; a aplicação por
   * contexto de operação continua sob revisão, conforme `docs/context/CONTEXT.md` §7. Ausente = não.
   */
  readonly critico?: boolean;
}

/**
 * Preset de rolagem de dados salvo na ficha (m3-15; estendido em m3-21). Atalho nomeado para uma
 * fórmula (ex.: `1d20+LUT`); o motor de avaliação vive em `shared/regras/rolagem` (m3-15 —
 * `regras/dados` já é a pasta de dados/tabelas de jogo, por isso o motor mora em `regras/rolagem`).
 *
 * A fórmula é uma expressão de dados completa (m3-29) — não há mais "modo"; um teste é `LUTd20kh1 + PROF`.
 * Presets legados (`modo:'TESTE'`) migram na carga via `normalizarPresetLegado` (`shared/regras/rolagem`).
 */
export interface FichaRolagemDto {
  readonly nome: string;
  readonly formula: string;
  readonly descricao?: string;
  /** `SIMPLES` (uma rolagem) ou `ENCADEADO` (primária + `seguintes`). Ausente = `SIMPLES`. */
  readonly tipo?: RolagemPresetTipoEnum;
  /** Passos disparados após a primária, na ordem (m3-21). */
  readonly seguintes?: readonly FichaRolagemPassoDto[];
  /**
   * Nomes das **habilidades** da ficha usadas no **passo primário** (m3-21; por-passo em m3-22): ao
   * rolá-lo, debita a Energia de cada ocorrência (multiconjunto — repetir o nome aplica a habilidade
   * mais de uma vez). **Não** altera a fórmula (efeitos aposentados em m3-31). Cada passo seguinte tem o
   * seu próprio `habilidades` (`FichaRolagemPassoDto`).
   */
  readonly habilidades?: readonly string[];
  /** `true` marca o **passo primário** como critável (m3-30) — ver `FichaRolagemPassoDto.critico`. Ausente = não. */
  readonly critico?: boolean;
}

/**
 * Uma linha de bônus de **Formação** já aplicada a um personagem (`docs/core/sistema-v4.1.3.md` —
 * "⬦ Formação"). `bonus: null` **não é lacuna, é o escape do documento**: *"A lista apresentada não é
 * definitiva. Bônus adicionais podem ser autorizados pelo Mestre."* — nesse caso só o `texto` livre
 * existe. Quando `bonus` aponta para uma linha de `FormacaoBonusEnum`, `parametro` guarda a escolha
 * livre que a linha exige (ex.: "Vigor", "Armas de Fogo", "Químico", "Esquiva") — `null` quando a
 * linha não exige parâmetro. `texto` é sempre a fonte de exibição, independente do tipo do bônus.
 */
export interface FichaFormacaoDto {
  readonly bonus: FormacaoBonusEnum | null;
  readonly parametro: string | null;
  readonly texto: string;
}

/**
 * A **Especialidade** de um agente (`docs/core/sistema-v4.1.3.md` — "⬦ Especialidade"): um único
 * bônus com gatilho circunstancial, sem custo de Energia. `efeito` não acumula com outras opções
 * (regra do documento). Texto livre — descreve o bônus específico (ex.: "+1 dado em testes de
 * Furtividade"), não um catálogo fechado; o Mestre é o árbitro do teto de poder (mesmo espírito do
 * escape "autorizado pelo Mestre" que `FichaFormacaoDto.bonus: null` já usa).
 */
export interface FichaEspecialidadeDto {
  readonly gatilho: string;
  readonly efeito: string;
}

/**
 * A **Origem** de um agente (`docs/core/sistema-v4.1.3.md` — "⬦ Origem"): passado profissional antes
 * da Fundação SCP, composto por Formação (exatamente 2 bônus), Especialidade e Saber de Campo.
 * **Imutável após definida** (regra do documento) — a trava de imutabilidade é validada no backend
 * (m3-24), não aqui.
 */
export interface FichaOrigemDto {
  readonly nome: string;
  readonly descricao: string;
  readonly formacao: readonly FichaFormacaoDto[];
  readonly especialidade: FichaEspecialidadeDto;
  readonly saberDeCampo: string;
}

/**
 * Texto/custo de um estágio da Habilidade de Personalidade — Base ou uma Fortificação (1ª/2ª,
 * obtidas nos níveis 7 e 14; `docs/core/sistema-v4.1.3.md` — "Identidade" e "Fortificação de
 * Traços"; m3-78). Sem campo de nome: o nome de qualquer estágio é sempre a palavra de
 * personalidade (`FichaIdentidadeDto.personalidade`), sufixada pelo rótulo do estágio nas
 * Fortificações (`materializarHabilidadePersonalidade`, `shared/regras/identidade`) — nunca um
 * texto livre à parte.
 */
export interface FichaPersonalidadeEstagioDto {
  readonly descricao: string;
  readonly custoEnergia: number | null;
}

/**
 * Os 3 estágios da Habilidade de Personalidade (Base, 1ª e 2ª Fortificação; m3-78) e qual deles
 * está **ativo** — o único materializado em `dados.habilidades` (`materializarHabilidadePersonalidade`,
 * `shared/regras/identidade`). Um estágio `null` significa que ele nunca foi preenchido, nem pelo
 * guia de criação nem pela ficha.
 */
export interface FichaPersonalidadeHabilidadeDto {
  readonly ativa: PersonalidadeEstagioEnum;
  readonly base: FichaPersonalidadeEstagioDto | null;
  readonly fortificacao1: FichaPersonalidadeEstagioDto | null;
  readonly fortificacao2: FichaPersonalidadeEstagioDto | null;
}

/**
 * A **Identidade** de um agente (`docs/core/sistema-v4.1.3.md` — "⬡ Identidade"): Personalidade
 * (uma única palavra, um adjetivo — a habilidade correspondente vive em `habilidades[]` com
 * `categoria: HabilidadeCategoriaEnum.PERSONALIDADE`) e Origem. **Imutável após definida** (regra do
 * documento) — validado no backend (m3-24). Opcional — fichas anteriores a esta task (m3-23) não têm.
 */
export interface FichaIdentidadeDto {
  readonly personalidade: string | null;
  readonly origem: FichaOrigemDto | null;
  /**
   * Os 3 estágios da Habilidade de Personalidade e qual está ativo (m3-78) — ver
   * `FichaPersonalidadeHabilidadeDto`. Opcional: ausente em fichas anteriores a esta task; nesse
   * caso a ficha trata como sem nenhum estágio preenchido (retrocompatibilidade tolerante no
   * frontend a partir de um item legado solto em `habilidades[]`, se existir).
   */
  readonly habilidade?: FichaPersonalidadeHabilidadeDto;
}

/**
 * Documento completo `ficha.dados` de uma ficha de jogador — a forma final do
 * JSONB (m3-01, estendido em m3-10). Consumível por backend e frontend sem redefinição.
 */
export interface FichaJogadorDadosDto {
  /**
   * Classe do agente. `ClasseEnum` já codifica o eixo inteiro: as três classes
   * base (`COMBATENTE`/`ESPECIALISTA`/`SUPORTE`), as três subclasses Experimento
   * (`EXPERIMENTO_BESTIAL`/`_ARTIFICIAL`/`_HIBRIDO`) e o registro `CIVIL`. Por
   * isso **não há campo `subclasse` à parte** — reusa o enum existente (proibição
   * #21). Um Civil não tem classe base jogável, mas o valor `CIVIL` o representa.
   */
  readonly classe: ClasseEnum;
  /**
   * Arquétipo escolhido — presente **só** quando `classe` é uma das três classes
   * base. `null` quando o agente tomou uma subclasse (Experimento) ou é `CIVIL`,
   * pois nesses casos não há arquétipo (a subclasse ocupa o lugar do arquétipo).
   */
  readonly arquetipo: ArquetipoEnum | null;
  /** Nível do agente. Faixa 0–20 inteiro (o documento veda ultrapassar 20; todos iniciam em 0). */
  readonly nivel: number;
  /**
   * Prestígio do agente — determina a Patente (derivada, não guardada). Inteiro;
   * **pode ser negativo** (Experimentos iniciam com −1 no nível 0). Sem teto fixo.
   */
  readonly prestigio: number;
  readonly atributos: FichaAtributosDto;
  /**
   * Atributo que carrega a **Maestria** (o ápice único da ficha), ou `null` (m3-10). Segue
   * `sistema-v4.1.3.md` ("⬥ Maestrias"): **única na ficha** (por isso um só campo, não um por
   * atributo) e só marcável em atributo com **6+ pontos** (`shared/regras/agente`
   * `maestriaAtingivel`). A ficha guarda apenas **qual** atributo tem a Maestria; o bônus permanente
   * (distinto por atributo, tabela do documento) é exibição derivada, não persistido.
   */
  readonly maestria: keyof FichaAtributosDto | null;
  /**
   * Personalidade e Origem (m3-23). **Opcional** — ausente em fichas anteriores a esta task
   * (fallback: sem Identidade definida). Ver `FichaIdentidadeDto`.
   */
  readonly identidade?: FichaIdentidadeDto;
  readonly estado: FichaEstadoDto;
  /**
   * Derivados persistidos (m3-10). **Opcional** por retrocompatibilidade — ausente em fichas
   * anteriores; uma ficha salva por m3-10 grava o snapshot. Ver `FichaDerivadosDto`.
   */
  readonly derivados?: FichaDerivadosDto;
  readonly habilidades: readonly FichaHabilidadeDto[];
  readonly inventario: FichaInventarioDto;
  /** Presets de rolagem de dados salvos na ficha (m3-15). Opcional; ausente = sem presets. */
  readonly rolagens?: readonly FichaRolagemDto[];
  /**
   * Combos (m3-37) — sequências de rolagens que o jogador monta e executa passo a passo, cada passo
   * referenciando um preset de `rolagens`. Opcional; ausente = sem combos.
   */
  readonly combos?: readonly FichaComboDto[];
  /**
   * Histórico de Fragmentos Potencializador **consumidos** (m3-64) — registro permanente, na aba
   * Extras, que não depende da sequela "Rejeição Biológica" (evitável com Vontade). Mais recente
   * primeiro. Opcional; ausente = nenhum fragmento consumido ainda.
   */
  readonly fragmentosConsumidos?: readonly FichaFragmentoConsumidoDto[];
  /**
   * Anotações livres do jogador/mestre sobre a ficha — visíveis e editáveis só por **dono** e
   * **mestre** (m3-51, mesmo tratamento de `historia`/m3-50); um visualizador só-acesso nunca as
   * recebe (o backend as omite em `FichaService.recuperarFicha` e no broadcast `ficha:alterada` —
   * `omitirCamposPrivados`, `backend/src/modules/ficha/ficha-campos-privados.util.ts`). **Opcional**:
   * ausente para quem não pode vê-las (sempre presentes, mesmo vazias, para dono/mestre — a criação
   * grava `''` por padrão).
   */
  readonly anotacoes?: string;
  /**
   * Dinheiro atual do agente (m3-34). Nasce do dinheiro inicial (`1000 + 4D4 × 250`,
   * `shared/regras/novo-agente` `rolarDinheiroInicial`) e é editável dali em diante (mesma
   * liberdade de edição de m3-10 — sem piso/teto). **Opcional** por retrocompatibilidade —
   * fichas anteriores a m3-34 não têm o campo; consumidores tratam a ausência como `0`. Salário
   * **não** é persistido aqui — é derivado da Patente (`obterPatente(prestigio).salario`).
   */
  readonly dinheiro?: number;
  /**
   * Modificadores temporários de teste por atributo (redesenho de comparação visual): somam direto
   * na fórmula rolada (ex.: Amplificador aplicado), sem alterar o atributo base nem a Maestria.
   * **Opcional** por retrocompatibilidade e parcial — atributo ausente cai em 0.
   */
  readonly modificadoresTeste?: Partial<Record<keyof FichaAtributosDto, number>>;
  /**
   * Ajuste manual de quantos **dados** o atributo rola em testes/rolagens (distinto de
   * `modificadoresTeste`, que soma no **resultado**) — some ao atributo efetivo (lesão) só na
   * contagem de dados do pool, sem alterar o atributo base nem Energia/Deslocamento/Vida/Maestria.
   * Manual apenas — Lesões/Sequelas/Condições não o alimentam automaticamente. Sem piso: pode
   * zerar/negativar, disparando a desvantagem intrínseca já existente no motor de rolagem
   * (atributo ≤ 0 → rola `2+|attr|` dados e mantém o menor). **Opcional** por retrocompatibilidade
   * e parcial — atributo ausente cai em 0.
   */
  readonly dadosTeste?: Partial<Record<keyof FichaAtributosDto, number>>;
  /**
   * Número do Contrato do agente (m3-40) — texto livre, exibido como "CONTRATO — 0000" ao lado do
   * nome no cabeçalho da Identidade. Editável **só pelo mestre** da campanha (`ehMestre()` no
   * `FichaVisualizacao`; o backend trava o dono em `alterarFicha`). **Opcional** — ausente em
   * fichas anteriores a esta task e enquanto o mestre não o define. Sem geração/validação
   * automática — o mestre digita o número livremente (fora de escopo desta task).
   */
  readonly contrato?: string;
  /**
   * Texto livre de história do agente (m3-50) — visível e editável só por **dono** e **mestre**;
   * um visualizador só-acesso nunca a recebe (o backend a omite em `FichaService.recuperarFicha` e
   * no broadcast `ficha:alterada` — `omitirCamposPrivados`, `backend/src/modules/ficha/
   * ficha-campos-privados.util.ts`). **Opcional**: ausente para quem não pode vê-la e em fichas sem
   * texto definido.
   */
  readonly historia?: string;
}

/** A ficha que mudou e o combate da campanha que a mostra. */
export interface FichaCombateSincronizarDto {
  readonly id: number;
  readonly campanhaId: number;
}
