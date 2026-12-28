import type { AtributosDto } from "../atributos";
import type { ContaDto, DadoDto, ParcelaDto } from "../comum";
import type {
    AlcanceEnum, AtributoEnum, CategoriaItemEnum, CondicaoEnum, ItemEnum, ModificacaoEnum,
    PatenteEnum, PorteEnum, SubtipoDanoEnum, TipoDanoEnum,
} from "../enums";

/** Um item como a loja vende. */
export interface ItemDefinicaoDto {
    readonly nome: string;
    readonly categoria: CategoriaItemEnum;
    readonly custo: number;
    readonly peso: number;
    readonly porte: PorteEnum | null;
}

export interface ModificacaoDefinicaoDto {
    /** Empilhamentos que a compra já ocupa. */
    readonly inicial: number;
    readonly maximo: number;
    readonly bloqueia: readonly ModificacaoEnum[];
}

/** Tipo de um dano, com o subtipo quando existe. */
export interface TipoDanoCompletoDto {
    readonly tipo: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

/** Condição que o item aplica de fábrica. */
export interface CondicaoFabricaDto {
    readonly condicao: CondicaoEnum;
    readonly turnos?: number;
}

/** Arma corpo a corpo, de fogo ou exótica. O Acessório de Combate e a Bazuca têm conta própria. */
export interface ArmaDefinicaoDto {
    readonly referencia: CategoriaItemEnum.CORPO_A_CORPO | CategoriaItemEnum.ARMA_DE_FOGO;
    readonly base: DadoDto;
    readonly tipo: TipoDanoCompletoDto;
    readonly atributoDano?: AtributoEnum;
    readonly alcance: AlcanceEnum;
    readonly municao?: ItemEnum;
    readonly condicao?: CondicaoFabricaDto;
}

export interface ExplosivoDefinicaoDto {
    /** `null` na Fumaça, que não causa dano. */
    readonly base: DadoDto | null;
    readonly tipo: TipoDanoCompletoDto | null;
    /** `null` no Míssil: o livro não informa o alcance da Bazuca. */
    readonly alcance: AlcanceEnum | null;
    readonly raio: number;
    readonly condicao?: CondicaoFabricaDto;
    readonly dadosReacaoAlvo?: number;
    /** Turnos em que a área continua. */
    readonly turnosArea?: number;
    /** DT de Intelecto para montar com Sucata; ausente em quem não pode ser montado. */
    readonly dtMontagem?: number;
}

export interface EscudoDefinicaoDto {
    /** Resistência a Físico e a Balístico. */
    readonly resistencia: number;
    readonly golpe: DadoDto;
    readonly base: DadoDto;
}

/** Empilhamentos de cada modificação de um item. */
export type ModificacoesItemDto = Readonly<Partial<Record<ModificacaoEnum, number>>>;

/** Um item que o agente carrega. */
export interface ItemAgenteDto {
    readonly id: string;
    readonly item: ItemEnum;
    readonly quantidade: number;
    readonly modificacoes: ModificacoesItemDto;
    /** Em mãos, vestido ou ativo. Fora de uso, ele só pesa. */
    readonly emUso: boolean;
    /** Quebrado não tem efeito nenhum até o reparo. */
    readonly quebrado?: boolean;
    /** Arma que usa esta munição. */
    readonly armaId?: string;
    /** O item escolhido em cada Compartimento desta mochila: um Medicinal e um Operacional. */
    readonly alvos?: readonly ItemEnum[];
    /** Quantas unidades estão na Pochete, fora do inventário. */
    readonly naPochete?: number;
    /** O Acessório de Combate usado com as duas mãos. */
    readonly duasMaos?: boolean;
    /** Subtipo Físico escolhido na compra da arma corpo a corpo. */
    readonly subtipo?: SubtipoDanoEnum;
    /** Fragmento Forjado: o item saiu de graça, e as modificações custam o dobro. */
    readonly forjado?: boolean;
    /** Explosivo montado com sucata: as modificações dele não olham a patente. */
    readonly montado?: boolean;
    /** Item de herança: fora dos limites da patente. */
    readonly heranca?: boolean;
    /** Sobrecarregar: a modificação com o efeito dobrado até o fim da cena. */
    readonly sobrecarregada?: ModificacaoEnum;
    /** A que foi sobrecarregada e espera o teste de Intelecto: até lá, ela não faz nada. */
    readonly desativada?: ModificacaoEnum;
    /** Reforço: +1 dado de dano até o fim da cena. */
    readonly reforcado?: boolean;
}

/** Entrada de `calcularReativacao`. */
export type ReativacaoCalcularDto = ReparoCampoCalcularDto;

/** Entrada de `validarItem`. */
export interface ItemValidarDto {
    readonly item: ItemAgenteDto;
    readonly patente: PatenteEnum;
}

/** Entrada de `validarItensEmUso`. */
export interface ItensEmUsoValidarDto {
    readonly itens: readonly ItemAgenteDto[];
    /** Habilidade Paiol: o peso dos explosivos na Pochete. */
    readonly paiol?: boolean;
    /** Maestria Mão Pesada: arma corpo a corpo de duas mãos numa mão só. */
    readonly maoPesada?: boolean;
}

/** Entrada de `calcularPesoItem`. */
export interface PesoItemCalcularDto {
    readonly item: ItemAgenteDto;
    /** Todos os itens do agente: as mochilas em uso podem cortar o peso deste. */
    readonly itens: readonly ItemAgenteDto[];
    /** Habilidade Paiol: os explosivos pesam metade. */
    readonly paiol?: boolean;
}

/** Entrada de `calcularPesoCarregado`. */
export interface PesoCarregadoCalcularDto {
    readonly itens: readonly ItemAgenteDto[];
    readonly paiol?: boolean;
    /** Fragmentos soltos no inventário: cada um pesa 1. */
    readonly fragmentosSoltos?: number;
}

/** Entrada de `listarBonusEquipamento`. */
export interface BonusEquipamentoListarDto {
    readonly itens: readonly ItemAgenteDto[];
    /** Soma em cada resistência de loja das proteções e dos escudos, como o Tanque. */
    readonly resistenciaPorItem?: readonly ParcelaDto[];
}

/** Entrada de `calcularTrocaModificacoes`. */
export interface TrocaModificacoesCalcularDto {
    readonly item: Pick<ItemAgenteDto, "item" | "modificacoes" | "forjado">;
    /** Como o item vai ficar. */
    readonly modificacoes: ModificacoesItemDto;
}

export interface TrocaModificacoesDto {
    /** Preço, por unidade, do que entra. */
    readonly custo: ContaDto;
    /** Valor, por unidade, do que sai. Quanto dele volta depende de como o agente o entrega. */
    readonly retirado: number;
}

/** Entrada de `gastarUso`. */
export interface UsoItemGastarDto {
    readonly quantidade: number;
    /** Cenas ou usos já gastos da unidade aberta. */
    readonly gastos: number;
    /** Quantos cada unidade tem. */
    readonly usos: number;
    /** Quantos saem agora: 2 na munição de um par. */
    readonly gasto: number;
}

/** Entrada de `calcularAplicacaoCampo`. */
export interface AplicacaoCampoCalcularDto {
    readonly empilhamento: number;
    readonly intelecto: number;
}

/** Teste de Intelecto repetível entre descansos. */
export interface TesteCampoDto {
    readonly dt: number;
    readonly tentativas: number;
}

/** Entrada de `calcularReparoCampo`. */
export interface ReparoCampoCalcularDto {
    readonly item: ItemAgenteDto;
    readonly intelecto: number;
}

/** Entrada de `calcularMontagemExplosivo`. */
export interface MontagemExplosivoCalcularDto {
    readonly explosivo: ItemEnum;
    readonly resultado: number;
    readonly atributos: AtributosDto;
    /** Habilidade Explosivo Caseiro. */
    readonly explosivoCaseiro?: boolean;
}

export interface MontagemExplosivoDto {
    readonly dt: number;
    readonly sucesso: boolean;
    /** Empilhamentos ganhos por passar da DT. */
    readonly empilhamentos: number;
    readonly modificacoesDiferentes: number;
    /** Quantos D8 o Mestre rola na tabela de defeitos. */
    readonly defeitos: number;
}
