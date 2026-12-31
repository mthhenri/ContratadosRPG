import { TestBed } from '@angular/core/testing';

import { Icone, IconeNome } from './icone.component';

/**
 * Prova o componente de ícone reutilizável: renderiza um SVG monocromático (herda a cor via
 * `currentColor`, sem emoji) e desenha formas diferentes conforme o `nome`.
 */
describe('Icone', () => {

    // Geometrias votadas em 20/10/2026: prancha-acoes.html, cópia de aceite independente.
    const acoesAprovadas = {
    "apagar-termo": "<path d=\"M9 5h12v14H9M14 10h4M12 12H3m4-4-4 4 4 4\" />",
    "rolagem-encadeada": "<path d=\"M2 7h6v10H2zM16 7h6v10h-6zM8 12h8m-3-3 3 3-3 3M4 10h2M18 14h2\" />",
    "mover-acima": "<path d=\"M6 20V4m-3 3 3-3 3 3M13 5h8M13 12h6M13 19h4\" />",
    "mover-abaixo": "<path d=\"M6 4v16m-3-3 3 3 3-3M13 5h8M13 12h6M13 19h4\" />",
    "restaurar-padrao": "<path d=\"M5 9a8 8 0 1 1-1 7M5 9V3M5 9h6M10 11h5v5h-5z\" />"
};

    it('preserva a geometria aprovada das ações que são desenho nosso e o SVG decorativo', () => {
        for (const [nome, geometria] of Object.entries(acoesAprovadas)) {
            const svg = montar(nome as IconeNome).querySelector('svg')!;
            const esperado = document.createElement('div');
            esperado.innerHTML = '<svg>' + geometria + '</svg>';
            const atributos = (elemento: Element) => Array.from(elemento.attributes)
                .filter(atributo => !atributo.name.startsWith('_ngcontent-'))
                .map(atributo => atributo.name + '=' + atributo.value).sort().join('|');
            const assinaturaFormas = (elemento: Element) => Array.from(elemento.children)
                .map(forma => forma.tagName.toLowerCase() + ':' + atributos(forma));
            expect(assinaturaFormas(svg)).toEqual(assinaturaFormas(esperado.firstElementChild!));
            expect(svg.getAttribute('fill')).toBe('none');
            expect(svg.getAttribute('stroke')).toBe('currentColor');
            expect(svg.getAttribute('aria-hidden')).toBe('true');
            expect(svg.querySelector('[id], mask, clipPath')).toBeNull();
        }
    });

    it('distingue as ações entre si e dos conceitos vizinhos', () => {
        const nomes = [...Object.keys(acoesAprovadas), 'excluir', 'mais', 'voltar',
            'refazer', 'desfazer', 'vincular', 'link', 'tamanho-real', 'ajustar-largura',
            'menu-acoes', 'fechar-painel', 'janela-maximizar', 'rolar-inicio'];
        const formas = nomes.map(nome => assinatura(nome as IconeNome));
        expect(formas.every(Boolean)).toBe(true);
        expect(new Set(formas).size).toBe(nomes.length);
    });

    it('mantém Maestria e Crítico como glifos próprios de contorno, distintos dos vizinhos', () => {
        const nomes: IconeNome[] = ['maestria', 'critico', 'habilidade-geral', 'patente', 'd20'];
        const formas = nomes.map(assinatura);
        expect(formas.every(Boolean)).toBe(true);
        expect(new Set(formas).size).toBe(nomes.length);
        for (const nome of ['maestria', 'critico'] as const) {
            const svg = montar(nome).querySelector('svg')!;
            expect(svg.getAttribute('fill')).toBe('none');
            expect(svg.getAttribute('stroke')).toBe('currentColor');
            expect(svg.getAttribute('aria-hidden')).toBe('true');
        }
    });
    it('VD e Tenacidade são glifos próprios de contorno, distintos de Vida, Defesa, Patente e DT', () => {
        const nomes: IconeNome[] = ['valor-desafio', 'tenacidade', 'vida', 'defesa', 'patente', 'dt'];
        const formas = nomes.map(assinatura);
        expect(formas.every(Boolean)).toBe(true);
        expect(new Set(formas).size).toBe(nomes.length);
        for (const nome of ['valor-desafio', 'tenacidade'] as const) {
            const svg = montar(nome).querySelector('svg')!;
            expect(svg.getAttribute('fill')).toBe('none');
            expect(svg.getAttribute('stroke')).toBe('currentColor');
        }
    });
    it("incorpora o trio preenchido aprovado, sem confundir Vida com Machucado", () => {
        for (const nome of ["vida", "energia", "defesa"] as const) {
            const svg = montar(nome).querySelector("svg")!;
            expect(svg.getAttribute("fill")).toBe("currentColor");
            expect(svg.getAttribute("stroke")).toBe("none");
            expect(svg.querySelectorAll("path")).toHaveLength(1);
        }
        expect(assinatura("vida")).not.toBe(assinatura("machucado"));
        expect(assinatura("energia")).not.toBe(assinatura("defesa"));
    });
  function montar(nome: IconeNome) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [Icone] });
    const fixture = TestBed.createComponent(Icone);
    fixture.componentRef.setInput('nome', nome);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  /** Assinatura das formas do glifo (jsdom não serializa innerHTML de SVG). */
  function assinatura(nome: IconeNome): string {
    const formas = montar(nome).querySelectorAll('svg circle, svg path, svg rect, svg line, svg polyline');
    return Array.from(formas)
      .map((forma) => forma.tagName + (forma.getAttribute('d') ?? forma.getAttribute('r') ?? ''))
      .join('|');
  }

  it('renderiza um <svg> que herda a cor do texto (currentColor)', () => {
    const raiz = montar('agente');
    const svg = raiz.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute('stroke')).toBe('currentColor');
    expect(svg!.querySelectorAll('circle, path, rect').length).toBeGreaterThan(0);
  });

  it('desenha formas distintas para nomes distintos', () => {
    expect(assinatura('descanso')).not.toBe(assinatura('compras'));
  });

  it('distingue visualmente a simulação da calculadora aritmética', () => {
    expect(assinatura('simulacao')).not.toBe(assinatura('calculadora'));
  });

  it('representa a simulação como árvore vertical de cenários', () => {
    expect(montar('simulacao').querySelectorAll('svg > circle')).toHaveLength(7);
  });

  it('renderiza o glifo monocromático próprio de documentos', () => {
    const nome: IconeNome = 'documentos';
    const raiz = montar(nome);
    const svg = raiz.querySelector('svg');

    expect(svg?.getAttribute('stroke')).toBe('currentColor');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(assinatura(nome)).not.toBe('');
    expect(assinatura(nome)).not.toBe(assinatura('anotacoes'));
  });

  it('distingue o caderno da campanha das anotações da própria ficha', () => {
    expect(assinatura('caderno')).not.toBe('');
    expect(assinatura('caderno')).not.toBe(assinatura('anotacoes'));
    expect(assinatura('caderno')).not.toBe(assinatura('documentos'));
  });

  it('os dados têm o contorno no traço dos demais e as linhas de dentro, onde há, mais finas', () => {
    const faces = ['d2', 'd3', 'd4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as const;
    for (const nome of [...faces, 'dados', 'dado-mais'] as const) {
      const svg = montar(nome).querySelector('svg')!;
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg.getAttribute('stroke-width')).toBe('1.75');
      // O D2 e o D3 são só o contorno.
      const temDentro = nome !== 'd2' && nome !== 'd3';
      expect(svg.querySelector('[stroke-width="1.1"]') !== null).toBe(temDentro);
      expect(svg.querySelector('[fill], [id], mask')).toBeNull();
    }
    expect(new Set(faces.map(assinatura)).size).toBe(faces.length);
  });

  it('os selos de olho (rolagens/acesso) desenham formas distintas entre si e do olho puro', () => {
    const nomes: IconeNome[] = [
      'olho',
      'olho-fechado',
      'olho-rolagens',
      'olho-fechado-rolagens',
      'olho-membros',
    ];
    const formas = nomes.map(assinatura);
    expect(new Set(formas).size).toBe(formas.length);
  });

  it('os glifos da biblioteca (m9-04) são próprios e distintos dos vizinhos', () => {
    const nomes: IconeNome[] = [
      'biblioteca',
      'documentos',
      'caderno',
      'anotacoes',
      'imagem',
      'tamanho-real',
      'ajustar-largura',
      'pasta',
      'pasta-aberta',
      'opcoes',
    ];
    const formas = nomes.map(assinatura);
    expect(formas.every((forma) => forma !== '')).toBe(true);
    expect(new Set(formas).size).toBe(nomes.length);
  });

  it('os glifos de navegação e condução (ui-43) são próprios e não reaproveitam vizinhos', () => {
    const nomes: IconeNome[] = [
      'barra-lateral-recolher',
      'barra-lateral-expandir',
      'parar',
      'trocar',
      'voltar',
      'chevron-direita',
      'excluir',
      'cena-investigacao',
    ];
    const formas = nomes.map(assinatura);
    expect(formas.every((forma) => forma !== '')).toBe(true);
    expect(new Set(formas).size).toBe(nomes.length);
  });

  it('`senha` tem glifo próprio, sem reaproveitar a medalha de `patente`', () => {
    expect(assinatura('senha')).not.toBe('');
    expect(assinatura('senha')).not.toBe(assinatura('patente'));
    expect(assinatura('senha')).not.toBe(assinatura('vincular'));
  });

    // Identidade: desenhos aprovados pelo autor (M10-03 e lote 3 do refino, icones-v5).
    const identidade: ReadonlyArray<readonly [IconeNome, string]> = [
        [
            "combatente",
            "<path d=\"M3 3l14 14M3 3h3.500L19 15.500M3 3v3.500L15.500 19\"/>" +
            "<path d=\"M14 20l6-6M17 17l4 4\"/>" +
            "<path d=\"M21 3h-3.500l-5 5M21 3v3.500l-5 5M8 12.500 4.500 16M11.500 16 8 19.500M4 14l6 6M7 17l-4 4\"/>",
        ],
        [
            "especialista",
            "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/>" +
            "<path d=\"M16 8l-2.500 5.500L8 16l2.500-5.500z\"/>" +
            "<path d=\"M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2\" stroke-width=\"1.1\"/>",
        ],
        [
            "suporte",
            "<circle cx=\"12\" cy=\"12\" r=\"9.5\"/>" +
            "<path d=\"M10 7h4v3h3v4h-3v3h-4v-3H7v-4h3z\"/>",
        ],
        [
            "lutador",
            "<path d=\"M12 2l3 3v10H9V5z\"/>" +
            "<path d=\"M5 15h14M12 15v5\"/>" +
            "<circle cx=\"12\" cy=\"21\" r=\"1\"/>" +
            "<path d=\"M12 5v10\" stroke-width=\"1.1\"/>",
        ],
        [
            "mercenario",
            "<circle cx=\"12\" cy=\"12\" r=\"7.5\"/>" +
            "<path d=\"M12 2v5M12 17v5M2 12h5M17 12h5\"/>" +
            "<path d=\"M12 12h.010\" stroke-width=\"1.1\"/>",
        ],
        [
            "vanguarda",
            "<path d=\"M12 2.5l8 3V11c0 5-3.5 8.5-8 10.500-4.500-2-8-5.500-8-10.500V5.500z\"/>" +
            "<path d=\"M8 12l4-4 4 4\"/>" +
            "<path d=\"M8 16l4-4 4 4\" stroke-width=\"1.1\"/>",
        ],
        [
            "engenheiro",
            "<path d=\"M14.500 6.500a4 4 0 0 0-5.300 5.300L4 17a2.100 2.100 0 0 0 3 3l5.200-5.200a4 4 0 0 0 5.300-5.300l-2.500 2.500-2.500-.500-.500-2.500z\"/>" +
            "<path d=\"M5.700 18.300h.010\" stroke-width=\"1.1\"/>",
        ],
        [
            "assassino",
            "<path d=\"M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z\"/>" +
            "<circle cx=\"12\" cy=\"12\" r=\"1.8\" stroke-width=\"1.1\"/>" +
            "<path d=\"M14.500 9.500 17 7M14.500 14.500 17 17M9.500 14.500 7 17M9.500 9.500 7 7\" stroke-width=\"1.1\"/>",
        ],
        [
            "academico",
            "<circle cx=\"6.5\" cy=\"14\" r=\"4\"/>" +
            "<circle cx=\"17.5\" cy=\"14\" r=\"4\"/>" +
            "<path d=\"M10.500 13c1-1 2-1 3 0M2.500 14 5 6h2M21.500 14 19 6h-2\"/>",
        ],
        [
            "paramedico",
            "<path d=\"M3 8h18v12H3zM9 8V4h6v4\"/>" +
            "<path d=\"M12 11v6M9 14h6\"/>",
        ],
        [
            "diplomata",
            "<path d=\"M12 4v16M7.500 20h9M5 7h14\"/>" +
            "<path d=\"M5 7 2 13a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z\"/>" +
            "<circle cx=\"12\" cy=\"3.5\" r=\"1\" stroke-width=\"1.1\"/>",
        ],
        [
            "comandante",
            "<path d=\"M5 9l7-5 7 5M5 14l7-5 7 5M5 19l7-5 7 5\"/>",
        ],
        [
            "bestial",
            "<path d=\"M6 3c-2 6-1 12 3 18-.5-6-1-12-3-18zM12 2c-2 7-1 13 3 20 0-7-.5-13-3-20zM18 3c-2 5-1 10 3 15 0-6-.5-10-3-15z\"/>",
        ],
        [
            "artificial",
            "<path d=\"M6 6h12v12H6z\"/>" +
            "<path d=\"M9.500 9.500h5v5h-5z\" stroke-width=\"1.1\"/>" +
            "<path d=\"M9 2.500V6M15 2.500V6M9 18v3.500M15 18v3.500M2.500 9H6M2.500 15H6M18 9h3.500M18 15h3.500\"/>",
        ],
        [
            "hibrido",
            "<path d=\"M7 2.500c0 7 10 7 10 9.500s-10 2.500-10 9.500M17 2.500c0 7-10 7-10 9.500s10 2.500 10 9.500\"/>" +
            "<path d=\"M8 5h8M9.500 9h5M9.500 15h5M8 19h8\" stroke-width=\"1.1\"/>",
        ],
        [
            "civil",
            "<circle cx=\"12\" cy=\"8\" r=\"4.5\"/>" +
            "<path d=\"M4 21a8 7 0 0 1 16 0\"/>",
        ],
        [
            "npc",
            "<circle cx=\"12\" cy=\"6\" r=\"3\"/>" +
            "<path d=\"M9 11h6l1.500 7h-9zM6 21.500h12\"/>" +
            "<path d=\"M7.500 18h9\" stroke-width=\"1.1\"/>",
        ],
    ];

    // UI-41: escolhas da prancha + homem encapuzado pedido pelo autor para Furtiva.
    const cenas: ReadonlyArray<readonly [IconeNome, string]> = [
        [
            "cena-investigacao",
            '<path d="M12 21H5V3h10l4 4v4M15 3v5h4M8 7h3M8 11h3"/>' +
            '<circle cx="16" cy="16" r="3"/>' +
            '<path d="m18.2 18.2 2.8 2.8"/>',
        ],
        [
            "cena-combate",
            '<path d="M4 3h3l12 15-2 2L4 6zM20 3h-3l-5 6M20 6l-6 7M6 14l4 4M14 16l4-4M7 17l-3 4M17 17l3 4"/>',
        ],
        [
            "cena-furtiva",
            '<path d="M3 21l2-9c1-4 4-7 7-9 3 2 6 5 7 9l2 9z"/>' +
            '<path d="M8 12c1-1 3-2 4-4 1 2 3 3 4 4v2a4 4 0 0 1-8 0z"/>',
        ],
        [
            "cena-perseguicao",
            '<path d="M3 6h8M3 11h5M3 16h4M9 20l10-10M12 10h7v7"/>',
        ],
        [
            "cena-resistencia",
            '<path d="M4 4h16v4H4zM8 8v12M16 8v12M5 20h14M12 11v6M2 12h3M19 12h3"/>',
        ],
    ];

    it.each([...identidade, ...cenas])("renderiza %s com o desenho aprovado", (nome, desenho) => {
        const svg = montar(nome).querySelector("svg")!;
        expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
        expect(svg.getAttribute("fill")).toBe("none");
        expect(svg.getAttribute("stroke")).toBe("currentColor");
        expect(svg.getAttribute("stroke-width")).toBe("1.75");
        expect(svg.getAttribute("stroke-linecap")).toBe("round");
        expect(svg.getAttribute("stroke-linejoin")).toBe("round");
        expect(svg.getAttribute("aria-hidden")).toBe("true");

        const referencia = new DOMParser().parseFromString(
            '<svg xmlns="http://www.w3.org/2000/svg">' + desenho + "</svg>",
            "image/svg+xml",
        ).documentElement;
        // Compara toda a árvore.
        function descrever(elemento: Element): unknown {
            return {
                nome: elemento.localName,
                atributos: Object.fromEntries(Array.from(elemento.attributes)
                    .filter((atributo) => !atributo.name.startsWith("_ngcontent"))
                    .map((atributo) => [atributo.name, atributo.value])),
                filhos: Array.from(elemento.children).map(descrever),
            };
        }
        expect(Array.from(svg.children).map(descrever))
            .toEqual(Array.from(referencia.children).map(descrever));
    });

    it("distingue todos os desenhos de identidade e seus vizinhos existentes", () => {
        const nomes: IconeNome[] = [
            ...identidade.map(([nome]) => nome),
            "agente", "dt", "corpo-a-corpo", "protecoes", "patente", "documentos",
        ];
        const formas = nomes.map(assinatura);
        expect(formas.every((forma) => forma !== "")).toBe(true);
        expect(new Set(formas).size).toBe(nomes.length);
    });

    it("distingue os glifos de cena dos ícones existentes de combate, busca e defesa", () => {
        const nomes: IconeNome[] = [
            ...cenas.map(([nome]) => nome), "combate", "busca", "defesa",
        ];
        const formas = nomes.map(assinatura);
        expect(formas.every((forma) => forma !== "")).toBe(true);
        expect(new Set(formas).size).toBe(nomes.length);
    });

    it.each(["scp", "criatura", "contratados"] as const)(
        "renderiza %s como formas preenchidas com cor herdada",
        (nome) => {
            const svg = montar(nome).querySelector("svg")!;
            expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
            expect(svg.getAttribute("fill")).toBe("currentColor");
            expect(svg.getAttribute("stroke")).toBe("none");
            expect(svg.getAttribute("aria-hidden")).toBe("true");
            expect(svg.querySelectorAll("path").length).toBeGreaterThan(0);
            expect(svg.querySelector("image, filter, script")).toBeNull();
        },
    );

    it("reserva o SCP oficial a criatura e mantém nossa marca distinta", () => {
        expect(assinatura("criatura")).toBe(assinatura("scp"));
        expect(assinatura("contratados")).not.toBe(assinatura("scp"));
        expect(montar("scp").querySelectorAll("path")).toHaveLength(5);
        expect(montar("contratados").querySelectorAll("path")).toHaveLength(20);
    });

    // icones-dano-habilidade-fragmento-reacao: 19 nomes novos + 2 fragmentos redesenhados.
    const dano: IconeNome[] = [
        "dano-fisico", "dano-balistico", "dano-explosao", "dano-quimico", "dano-geral", "dano-composto",
    ];
    const categorias: IconeNome[] = [
        "habilidade-geral", "habilidade-geral-melhorada", "habilidade-classe", "habilidade-arquetipo",
        "habilidade-subclasse", "habilidade-outra-classe", "habilidade-personalidade",
        "habilidade-especialidade", "habilidade-civil", "habilidade-unica",
    ];
    const reacoes: IconeNome[] = ["reacao-esquiva", "reacao-bloqueio", "reacao-contra-ataque"];
    const fragmentos: IconeNome[] = ["fragmento-construtor", "fragmento-potencializador"];

    it.each([...dano, ...categorias, ...reacoes, ...fragmentos])(
        "%s é um glifo de contorno decorativo com cor herdada",
        (nome) => {
            const svg = montar(nome).querySelector("svg")!;
            expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
            expect(svg.getAttribute("fill")).toBe("none");
            expect(svg.getAttribute("stroke")).toBe("currentColor");
            expect(svg.getAttribute("aria-hidden")).toBe("true");
            expect(svg.querySelectorAll("circle, path, rect").length).toBeGreaterThan(0);
        },
    );

    it("distingue os 21 ícones entre si e dos vizinhos que podem se confundir", () => {
        const nomes: IconeNome[] = [
            ...dano, ...categorias, ...reacoes, ...fragmentos,
            // `civil` fica de fora: o autor escolheu para ele a mesma pessoa de `habilidade-personalidade`.
            "fragmento", "link", "chama", "defesa", "explosivos", "corpo-a-corpo", "armas-de-fogo",
        ];
        const formas = nomes.map(assinatura);
        expect(formas.every((forma) => forma !== "")).toBe(true);
        expect(new Set(formas).size).toBe(nomes.length);
    });

    it("desenha o Estouro duplo com um estouro menor dentro do maior", () => {
        const caminhos = montar("dano-explosao").querySelectorAll("svg > path");
        expect(caminhos).toHaveLength(2);
    });

    it("não depende de mask/clipPath com id (várias instâncias na mesma tela)", () => {
        for (const nome of [...dano, ...categorias, ...reacoes, ...fragmentos]) {
            expect(montar(nome).querySelector("mask, clipPath, [id]")).toBeNull();
        }
    });

    it("os genéricos vêm da Lucide, com o mesmo traço dos nossos e sem ler nada em voz alta", () => {
        for (const nome of ["voltar", "excluir", "campanhas", "tema"] as const) {
            const svg = montar(nome).querySelector("svg")!;
            expect(svg.querySelectorAll("path, circle, rect, line").length).toBeGreaterThan(0);
            expect(svg.getAttribute("fill")).toBe("none");
            expect(svg.getAttribute("stroke-width")).toBe("1.75");
            expect(svg.getAttribute("aria-hidden")).toBe("true");
        }
    });

    it("desenha os glifos do calendário (calendario, chevron-esquerda, anexo)", () => {
        const formas = (["calendario", "chevron-esquerda", "anexo"] as const).map(
            (nome) => montar(nome).querySelector("svg")!.innerHTML,
        );
        expect(formas.every((forma) => forma.includes("<path"))).toBe(true);
        expect(new Set(formas).size).toBe(3);
    });
});
