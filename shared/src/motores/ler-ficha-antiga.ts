import type {
    FichaAtributosDto, FichaJogadorDadosDto, FichaLeituraItemDto, FichaLeituraNumeroDto,
    FichaLeituraParteDto, FichaLeituraSecaoDto,
} from "../dtos/ficha";
import {
    ArquetipoEnum, ClasseEnum, FichaLeituraParteEnum, ItemCategoriaEnum,
    PatenteEnum, PersonalidadeEstagioEnum, ROTULOS_HABILIDADE_CATEGORIA,
    ROTULOS_PERSONALIDADE_ESTAGIO, SeveridadeLesaoEnum,
} from "../enums";
import {
    ajusteDanoFurtivoAmplificadores, ajusteDeslocamentoAmplificadores,
    ajusteInventarioAmplificadores, aplicarBonusProtecaoNaResistencia, calcularAtributosEfetivos,
    calcularDerivados, calcularStatsEfetivos, incrementarDanoFurtivo, montarResistencias,
} from "./v4/agente";
import {
    AMPLIFICADORES, CATALOGO_CATEGORIAS, calcularStatItem, contarComprasModificacao,
    descreverEfeitosModificacao, escalarDescricaoCatalogoPorCompras, listarModificacoesDisponiveis,
    resolverDadosItem, type CarrinhoItemDto, type ModificacaoAplicadaDto,
} from "./v4/compras";
import { obterResistenciaFormacao } from "./v4/identidade";
import { obterPatente } from "./v4/patente";

/**
 * Escreve uma ficha da 4.1.4 em texto, para ser lida ao lado da cópia dela (m14-03). Os números são
 * os que a tela da 4.1.4 mostra: o que está gravado na ficha vence a conta, e equipamento e
 * amplificador entram por cima. Nada aqui converte nem compara com a 5.0.0.
 */

const CLASSES: Readonly<Record<ClasseEnum, string>> = {
    [ClasseEnum.COMBATENTE]: "Combatente",
    [ClasseEnum.ESPECIALISTA]: "Especialista",
    [ClasseEnum.SUPORTE]: "Suporte",
    [ClasseEnum.EXPERIMENTO_BESTIAL]: "Experimento Bestial",
    [ClasseEnum.EXPERIMENTO_ARTIFICIAL]: "Experimento Artificial",
    [ClasseEnum.EXPERIMENTO_HIBRIDO]: "Experimento Híbrido",
    [ClasseEnum.CIVIL]: "Civil",
};

const ARQUETIPOS: Readonly<Record<ArquetipoEnum, string>> = {
    [ArquetipoEnum.LUTADOR]: "Lutador",
    [ArquetipoEnum.MERCENARIO]: "Mercenário",
    [ArquetipoEnum.VANGUARDA]: "Vanguarda",
    [ArquetipoEnum.ENGENHEIRO]: "Engenheiro",
    [ArquetipoEnum.ASSASSINO]: "Assassino",
    [ArquetipoEnum.ACADEMICO]: "Acadêmico",
    [ArquetipoEnum.PARAMEDICO]: "Paramédico",
    [ArquetipoEnum.DIPLOMATA]: "Diplomata",
    [ArquetipoEnum.COMANDANTE]: "Comandante",
};

const PATENTES: Readonly<Record<PatenteEnum, string>> = {
    [PatenteEnum.AGENTE]: "Agente",
    [PatenteEnum.OPERADOR]: "Operador",
    [PatenteEnum.EXPERIENTE]: "Experiente",
    [PatenteEnum.VETERANO]: "Veterano",
    [PatenteEnum.FORCA_TAREFA]: "Força Tarefa",
    [PatenteEnum.FORCA_TAREFA_ESPECIAL]: "Força Tarefa Especial",
    [PatenteEnum.OPERACOES_ESPECIAIS]: "Operações Especiais",
    [PatenteEnum.LIDER_OPERACIONAL]: "Líder Operacional",
};

const ATRIBUTOS: Readonly<Record<keyof FichaAtributosDto, string>> = {
    destreza: "Destreza",
    forca: "Força",
    luta: "Luta",
    pontaria: "Pontaria",
    vigor: "Vigor",
    intelecto: "Intelecto",
    medicina: "Medicina",
    sentidos: "Sentidos",
    social: "Social",
    vontade: "Vontade",
};

const SEVERIDADES: Readonly<Record<SeveridadeLesaoEnum, string>> = {
    [SeveridadeLesaoEnum.LEVE]: "Lesão Leve",
    [SeveridadeLesaoEnum.GRAVE]: "Lesão Grave",
    [SeveridadeLesaoEnum.MORTAL]: "Lesão Mortal",
};

function juntar(partes: readonly (string | false | null | undefined)[]): string {
    return partes.filter(Boolean).join(" · ");
}

function comSinal(valor: number): string {
    return valor < 0 ? String(valor) : `+${valor}`;
}

function escreverVezes(vezes: number): string {
    return vezes > 1 ? ` ×${vezes}` : "";
}

function escreverCusto(custo: number | null): string {
    return custo === null ? "X E" : `${custo} E`;
}

function criarItem(
    campos: Partial<FichaLeituraItemDto> & Pick<FichaLeituraItemDto, "nome">,
): FichaLeituraItemDto {
    return { etiqueta: "", valor: "", resumo: "", texto: "", detalhes: [], ...campos };
}

function criarSecao(
    titulo: string, campos: Partial<Omit<FichaLeituraSecaoDto, "titulo">>,
): FichaLeituraSecaoDto {
    return { titulo, numeros: [], itens: [], texto: "", ...campos };
}

/** O número só entra quando a classe o tem. */
function criarNumeros(
    pares: readonly (readonly [nome: string, valor: string | null | undefined])[],
): readonly FichaLeituraNumeroDto[] {
    return pares.flatMap(([nome, valor]) => (valor ? [{ nome, valor }] : []));
}

function lerCarreira(dados: FichaJogadorDadosDto): FichaLeituraSecaoDto {
    return criarSecao("Carreira", { numeros: criarNumeros([
        ["Classe", CLASSES[dados.classe]],
        ["Arquétipo", dados.arquetipo && ARQUETIPOS[dados.arquetipo]],
        ["Nível", String(dados.nivel)],
        ["Prestígio", String(dados.prestigio)],
        ["Patente", PATENTES[obterPatente({ prestigio: dados.prestigio }).patente]],
        ["Dinheiro", `D$ ${(dados.dinheiro ?? 0).toLocaleString("pt-BR")}`],
        ["Contrato", dados.contrato],
    ]) });
}

/** O valor de agora, com o de antes das lesões ao lado quando elas tiram algo. */
function lerAtributos({ atributos, estado, maestria }: FichaJogadorDadosDto): FichaLeituraSecaoDto {
    const chaves = Object.keys(ATRIBUTOS) as (keyof FichaAtributosDto)[];
    const efetivos = calcularAtributosEfetivos(atributos, estado.lesoes);
    const escrever = (chave: keyof FichaAtributosDto) => (efetivos[chave] === atributos[chave]
        ? String(atributos[chave]) : `${efetivos[chave]} (era ${atributos[chave]})`);
    return criarSecao("Atributos", {
        numeros: chaves.map((chave) => ({
            nome: ATRIBUTOS[chave], valor: escrever(chave),
        })),
        texto: maestria ? `Maestria em ${ATRIBUTOS[maestria]}.` : "",
    });
}

function lerNumeros(dados: FichaJogadorDadosDto): FichaLeituraSecaoDto {
    const { atributos, classe, estado, habilidades, inventario, nivel } = dados;
    const { amplificadores, itens } = inventario;
    const calculados = calcularDerivados(classe, nivel, atributos, habilidades);
    // Só o que está gravado vence a conta: `undefined` não apaga o calculado.
    const gravados = Object.fromEntries(
        Object.entries(dados.derivados ?? {}).filter(([, valor]) => valor != null),
    );
    const derivados = { ...calculados, ...gravados };
    const efetivos = calcularStatsEfetivos({
        classe, nivel, atributos, habilidades, derivados, estado, amplificadores, itens,
    });
    const escrever = (valor: number | null | undefined, unidade = "", ajuste = 0) =>
        (valor == null ? null : `${valor + ajuste}${unidade}`);
    const furtivo = ajusteDanoFurtivoAmplificadores(amplificadores);
    return criarSecao("Números", { numeros: criarNumeros([
        ["Vida", `${estado.vidaAtual}/${efetivos.vidaMaxima}`],
        ["Energia", `${estado.energiaAtual}/${efetivos.energiaMaxima}`],
        ["Defesa", escrever(efetivos.defesa)],
        ["Esquiva", escrever(efetivos.esquiva)],
        ["Bloqueio", escrever(efetivos.bloqueio)],
        ["Contra-ataque", escrever(efetivos.contraAtaque)],
        ["Deslocamento", escrever(
            derivados.deslocamento, " m", ajusteDeslocamentoAmplificadores(amplificadores),
        )],
        ["Percepção", escrever(derivados.percepcao, " m")],
        ["Proficiência", derivados.proficiencia == null ? null : comSinal(derivados.proficiencia)],
        ["Dano de Corpo", derivados.danoCorpoACorpo],
        ["Dano Furtivo", derivados.danoFurtivo && furtivo > 0
            ? incrementarDanoFurtivo(derivados.danoFurtivo, furtivo) : derivados.danoFurtivo],
        ["Inventário", escrever(
            derivados.inventarioMaximo, "", ajusteInventarioAmplificadores(amplificadores),
        )],
        ["Habilidades por turno", escrever(derivados.habilidadesPorTurno)],
    ]) });
}

function lerResistencias(dados: FichaJogadorDadosDto): FichaLeituraSecaoDto {
    return criarSecao("Resistências", {
        numeros: montarResistencias({
            itens: dados.inventario.itens,
            amplificadores: dados.inventario.amplificadores,
            habilidades: dados.habilidades,
            manual: dados.derivados?.resistencias,
            formacao: obterResistenciaFormacao(dados.identidade?.origem?.formacao ?? []),
            maestria: dados.maestria,
            vigor: calcularAtributosEfetivos(dados.atributos, dados.estado.lesoes).vigor,
        }).filter(({ total }) => total !== 0)
            .map(({ tipo, total }) => ({ nome: tipo, valor: String(total) })),
    });
}

function lerSaude({ estado }: FichaJogadorDadosDto): readonly FichaLeituraSecaoDto[] {
    return [
        criarSecao("Lesões", { itens: estado.lesoes.map((lesao) => criarItem({
            nome: SEVERIDADES[lesao.severidade],
            etiqueta: lesao.permanente ? "Permanente" : "",
            valor: `−${lesao.pontos} ${ATRIBUTOS[lesao.atributo]}`,
            texto: lesao.descricao ?? "",
        })) }),
        criarSecao("Sequelas", { itens: estado.sequelas.map(({ nome, descricao }) =>
            criarItem({ nome, texto: descricao ?? "" })) }),
        criarSecao("Traumas", { itens: estado.traumas.map(({ nome, descricao, tratado }) =>
            criarItem({ nome, etiqueta: tratado ? "Tratado" : "", texto: descricao ?? "" })) }),
    ];
}

function lerHabilidades(dados: FichaJogadorDadosDto): readonly FichaLeituraSecaoDto[] {
    const nomes: Readonly<Record<string, string>> = { ...CLASSES, ...ARQUETIPOS };
    return [
        criarSecao("Habilidades", { itens: dados.habilidades.map((habilidade) => criarItem({
            nome: habilidade.nome,
            etiqueta: juntar([
                ROTULOS_HABILIDADE_CATEGORIA[habilidade.categoria],
                habilidade.origem && nomes[habilidade.origem],
            ]),
            valor: escreverCusto(habilidade.custoEnergia),
            texto: habilidade.descricao,
        })) }),
        criarSecao("Rolagens salvas", { itens: (dados.rolagens ?? []).map((rolagem) => criarItem({
            nome: rolagem.nome,
            resumo: rolagem.formula,
            texto: rolagem.descricao ?? "",
            detalhes: (rolagem.seguintes ?? []).map(({ nome, formula }) => `${nome}: ${formula}`),
        })) }),
        criarSecao("Combos", { itens: (dados.combos ?? []).map(({ nome, passos }) => criarItem({
            nome, detalhes: passos.map((passo) => `${passo.nome}: ${passo.rolagemNome}`),
        })) }),
    ];
}

function lerModificacao(item: CarrinhoItemDto, modificacao: ModificacaoAplicadaDto): string {
    const { nome, descricao, efeitos, empilhamentos, origemFragmento } = modificacao;
    const fragmento = origemFragmento ? ` (Fragmento ${origemFragmento.modulo})` : "";
    const compras = contarComprasModificacao({ item, modificacao: nome, empilhamentos });
    const doCatalogo = listarModificacoesDisponiveis(item).find((dados) => dados.nome === nome);
    const texto = juntar([
        descreverEfeitosModificacao(efeitos, compras),
        descricao?.trim()
            || (doCatalogo
                && escalarDescricaoCatalogoPorCompras(nome, doCatalogo.descricao, compras)),
    ]);
    return `${nome}${fragmento}${escreverVezes(empilhamentos)}${texto ? `: ${texto}` : ""}`;
}

/** Onde o item está, quando isso muda alguma coisa. */
function lerPorte(item: CarrinhoItemDto, itens: readonly CarrinhoItemDto[]): string {
    const dentro = item.containerId !== undefined
        && itens.find(({ id }) => id === item.containerId);
    if (dentro) return `Em ${dentro.apelido?.trim() || dentro.nome}`;
    if (item.categoria === ItemCategoriaEnum.ARMAZENAMENTO) {
        return item.guardada ? "Guardado" : "Vestido";
    }
    return item.equipado ? "Equipado" : "";
}

function lerItem(item: CarrinhoItemDto, dados: FichaJogadorDadosDto): FichaLeituraItemDto {
    const { contagemMunicao: contagem, modulo } = item;
    const apelido = item.apelido?.trim();
    const catalogo = resolverDadosItem(item);
    const stat = calcularStatItem({ item });
    const resistencia = aplicarBonusProtecaoNaResistencia({
        resistencia: stat?.resistencia,
        categoria: item.categoria,
        resistenciaBase: catalogo?.resistencia,
        maestria: dados.maestria,
        vigor: dados.atributos.vigor,
        habilidades: dados.habilidades,
    });
    const unidade = contagem?.unidade === "DISPARO" ? "disparos" : "cenas";
    const bonus = ([
        ["Defesa", stat?.bonusDefesa], ["Esquiva", stat?.bonusEsquiva],
        ["Bloqueio", stat?.bonusBloqueio], ["de inventário", stat?.bonusArmazenamento],
    ] as const).flatMap(([nome, valor]) => (valor ? [`${comSinal(valor)} ${nome}`] : []));
    return criarItem({
        nome: apelido || item.nome,
        etiqueta: juntar([
            apelido && apelido !== item.nome && item.nome,
            modulo && `Módulo ${modulo}`,
            lerPorte(item, dados.inventario.itens),
        ]),
        valor: item.quantidade > 1 ? `×${item.quantidade}` : "",
        resumo: juntar([
            stat?.dano, resistencia, ...bonus, stat?.informacao,
            contagem && `${contagem.atual} de ${contagem.maxima} ${unidade}`,
        ]),
        texto: item.descricao?.trim() || catalogo?.descricao || "",
        detalhes: item.modificacoes.map((modificacao) => lerModificacao(item, modificacao)),
    });
}

function lerInventario(dados: FichaJogadorDadosDto): readonly FichaLeituraSecaoDto[] {
    const { amplificadores, itens } = dados.inventario;
    return [
        ...CATALOGO_CATEGORIAS.map(({ categoria, rotulo }) => criarSecao(rotulo, {
            itens: itens.filter((item) => item.categoria === categoria)
                .map((item) => lerItem(item, dados)),
        })),
        criarSecao("Amplificadores", { itens: amplificadores.map(({ nome, empilhamentos }) =>
            criarItem({
                nome,
                valor: `×${empilhamentos}`,
                texto: AMPLIFICADORES.find((dado) => dado.nome === nome)?.efeito ?? "",
            })) }),
        criarSecao("Fragmentos consumidos", {
            itens: (dados.fragmentosConsumidos ?? []).map(({ bonusEscolhido, item, modulo }) =>
                criarItem({
                    nome: item.apelido?.trim() || item.nome,
                    etiqueta: `Módulo ${modulo}`,
                    texto: bonusEscolhido,
                })),
        }),
    ];
}

function lerHistoria(dados: FichaJogadorDadosDto): readonly FichaLeituraSecaoDto[] {
    const { habilidade, origem, personalidade } = dados.identidade ?? {};
    const estagios = [
        [PersonalidadeEstagioEnum.BASE, habilidade?.base],
        [PersonalidadeEstagioEnum.FORTIFICACAO_1, habilidade?.fortificacao1],
        [PersonalidadeEstagioEnum.FORTIFICACAO_2, habilidade?.fortificacao2],
    ] as const;
    return [
        criarSecao("Personalidade", {
            texto: personalidade ?? "",
            itens: estagios.flatMap(([estagio, texto]) => (texto ? [criarItem({
                nome: ROTULOS_PERSONALIDADE_ESTAGIO[estagio],
                etiqueta: habilidade?.ativa === estagio ? "Em uso" : "",
                valor: escreverCusto(texto.custoEnergia),
                texto: texto.descricao,
            })] : [])),
        }),
        criarSecao("Origem", { itens: origem ? [
            criarItem({ nome: origem.nome, texto: origem.descricao }),
            criarItem({ nome: "Formação", detalhes: origem.formacao.map(({ texto }) => texto) }),
            criarItem({
                nome: "Especialidade",
                texto: juntar([origem.especialidade.gatilho, origem.especialidade.efeito]),
            }),
            criarItem({ nome: "Saber de Campo", texto: origem.saberDeCampo }),
        ] : [] }),
        criarSecao("História", { texto: dados.historia ?? "" }),
        criarSecao("Anotações", { texto: dados.anotacoes ?? "" }),
    ];
}

/** A ficha inteira, sem as seções que não têm nada. */
export function lerFichaAntiga(dados: FichaJogadorDadosDto): readonly FichaLeituraParteDto[] {
    return ([
        [FichaLeituraParteEnum.AGENTE, [
            lerCarreira(dados), lerAtributos(dados), lerNumeros(dados), lerResistencias(dados),
            ...lerSaude(dados),
        ]],
        [FichaLeituraParteEnum.HABILIDADES, lerHabilidades(dados)],
        [FichaLeituraParteEnum.INVENTARIO, lerInventario(dados)],
        [FichaLeituraParteEnum.HISTORIA, lerHistoria(dados)],
    ] as const).map(([parte, secoes]) => ({
        parte,
        secoes: secoes.filter(({ itens, numeros, texto }) =>
            itens.length > 0 || numeros.length > 0 || texto.trim() !== ""),
    }));
}
