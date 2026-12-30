import { COLUNAS_EMBLEMA, COLUNAS_NOME, GotasParede } from './gotas-parede';
import { acharFuro, ehGrande, type CaixaParede, type MedidasParede } from './medidas-parede';
import { DesenhistaRachaduras } from './rachaduras-parede';
import {
  acharBeiraEmblema,
  acharBeiraNome,
  apararNome,
  recortarEmblema,
  recortarNome,
} from './recortes-parede';
import type { InstanteParede } from './roteiro-parede';
import { ABERTAS, CENA, RAIOS, VERTICES } from './sombreadores-parede';

// Pinta um instante da parede na tela, com a placa de vídeo.

// Teto de pontos do desenho. Acima disso a diferença não se vê, e o aparelho sofre.
const MAXIMO_PONTOS = 2_300_000;
const MAXIMO_DENSIDADE = 1.5;
const LADO_ABERTAS = 512;

// Em que lugar da placa de vídeo fica cada imagem.
const LUGAR = { moldeEmblema: 0, moldeNome: 1, raios: 2, moldeRachaduras: 3, abertas: 4 } as const;
type Lugar = keyof typeof LUGAR;

interface Programa {
  programa: WebGLProgram;
  campos: Map<string, WebGLUniformLocation>;
}

// Um desenho que não vai para a tela, e sim para uma imagem que o próximo desenho usa.
interface Rascunho {
  destino: WebGLFramebuffer;
  largura: number;
  altura: number;
}

export class PintorParede {
  private readonly gl: WebGLRenderingContext;
  private readonly programas: Record<'raios' | 'abertas' | 'cena', Programa>;
  private readonly texturas = new Map<Lugar, WebGLTexture>();
  private readonly moldeEmblema: HTMLCanvasElement;
  private readonly rascunhoRaios: Rascunho;
  private readonly rascunhoAbertas: Rascunho;

  private medidas!: MedidasParede;
  private letras!: CaixaParede;
  private gotas!: GotasParede;
  private escala = 1;

  constructor(
    private readonly tela: HTMLCanvasElement,
    emblema: HTMLImageElement,
  ) {
    const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error('Este aparelho não desenha com a placa de vídeo.');

    this.gl = gl;
    this.programas = {
      raios: this.criarPrograma(RAIOS),
      abertas: this.criarPrograma(ABERTAS),
      cena: this.criarPrograma(CENA),
    };

    // Um triângulo só, maior que a tela. Todo desenho aqui é a tela inteira.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    this.moldeEmblema = recortarEmblema(emblema);
    this.guardarImagem('moldeEmblema', this.moldeEmblema);
    this.rascunhoRaios = { destino: gl.createFramebuffer()!, largura: 0, altura: 0 };
    this.rascunhoAbertas = {
      destino: gl.createFramebuffer()!,
      largura: LADO_ABERTAS,
      altura: LADO_ABERTAS,
    };
  }

  /** Refaz tudo que depende do tamanho da página. A nitidez vai de 0 a 1. */
  medir(medidas: MedidasParede, nome: HTMLElement, nitidez: number): void {
    this.medidas = medidas;

    const { largura, altura } = medidas;
    const densidade = Math.min(devicePixelRatio || 1, MAXIMO_DENSIDADE);
    this.escala = Math.min(densidade, Math.sqrt(MAXIMO_PONTOS / (largura * altura))) * nitidez;
    this.tela.width = Math.round(largura * this.escala);
    this.tela.height = Math.round(altura * this.escala);

    this.rascunhoRaios.largura = Math.round(largura * 0.5 * nitidez);
    this.rascunhoRaios.altura = Math.round(altura * 0.5 * nitidez);
    this.prepararRascunho('raios', this.rascunhoRaios);
    this.prepararRascunho('abertas', this.rascunhoAbertas);

    const moldeNome = recortarNome(nome, medidas.nome);
    this.letras = apararNome(moldeNome, medidas.nome);
    this.guardarImagem('moldeNome', moldeNome);

    const rachaduras = this.desenharRachaduras();
    this.guardarImagem('moldeRachaduras', rachaduras.imagem);

    this.gotas = new GotasParede(
      medidas,
      rachaduras.pontos,
      COLUNAS_EMBLEMA.map((coluna) => acharBeiraEmblema(this.moldeEmblema, medidas, coluna)),
      COLUNAS_NOME.map((coluna) => acharBeiraNome(moldeNome, medidas, coluna)),
    );
  }

  /** Pinta um instante. A inclinação é o quanto o mouse empurra a lâmpada. */
  pintar(instante: InstanteParede, inclinacao: { x: number; y: number }): void {
    const { gl } = this;

    // Uma imagem não pode ser lida enquanto é desenhada: solta as duas antes de começar.
    this.soltarImagem('raios');
    this.soltarImagem('abertas');

    this.desenhar('raios', instante, inclinacao, this.rascunhoRaios);
    this.desenhar('abertas', instante, inclinacao, this.rascunhoAbertas);

    this.prenderImagem('raios');
    this.prenderImagem('abertas');
    // As versões menores da imagem são o borrão da mancha em volta das rachaduras.
    gl.generateMipmap(gl.TEXTURE_2D);

    this.desenhar('cena', instante, inclinacao);
  }

  /** Devolve a memória da placa de vídeo. */
  soltar(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private desenharRachaduras(): DesenhistaRachaduras {
    const { largura, altura, emblema } = this.medidas;
    const rachaduras = new DesenhistaRachaduras(largura, altura);
    const furo = (x: number, y: number) => acharFuro(this.medidas, x, y);

    if (ehGrande(this.medidas)) {
      rachaduras.desenharLonge([
        { ...furo(1510, 410), ramos: 4, largura: 4.2, leva: 0, comprimento: largura * 0.15, giro: 0.5 },
        { ...furo(410, 561), ramos: 4, largura: 4, leva: 1, comprimento: largura * 0.14, giro: 2.4 },
        { ...furo(1690, 710), ramos: 3, largura: 3.6, leva: 3, comprimento: largura * 0.13, giro: 1.2 },
        { ...furo(230, 150), ramos: 4, largura: 3.8, leva: 3, comprimento: largura * 0.13, giro: 0.4 },
      ]);
    } else {
      const lugar = (x: number, y: number) => ({ x: largura * x, y: altura * y });

      rachaduras.desenharLonge([
        { ...lugar(0.93, 0.09), ramos: 4, largura: 3, leva: 0, comprimento: largura * 0.34, giro: 2 },
        { ...lugar(0.05, 0.24), ramos: 4, largura: 2.8, leva: 1, comprimento: largura * 0.32, giro: 5.6 },
        { ...lugar(0.5, 0.86), ramos: 4, largura: 2.6, leva: 3, comprimento: largura * 0.4, giro: 0.3 },
      ]);
    }

    rachaduras.desenharEmVolta(emblema, ehGrande(this.medidas));

    return rachaduras;
  }

  private desenhar(
    qual: 'raios' | 'abertas' | 'cena',
    instante: InstanteParede,
    inclinacao: { x: number; y: number },
    rascunho?: Rascunho,
  ): void {
    const { gl } = this;
    const { programa, campos } = this.programas[qual];
    const largura = rascunho?.largura ?? this.tela.width;
    const altura = rascunho?.altura ?? this.tela.height;

    gl.bindFramebuffer(gl.FRAMEBUFFER, rascunho?.destino ?? null);
    gl.viewport(0, 0, largura, altura);
    gl.useProgram(programa);

    const numero = (campo: string, valor: number) => gl.uniform1f(campos.get(campo) ?? null, valor);
    const dupla = (campo: string, x: number, y: number) => gl.uniform2f(campos.get(campo) ?? null, x, y);
    const caixa = (campo: string, { x, y, largura: l, altura: a }: CaixaParede) =>
      gl.uniform4f(campos.get(campo) ?? null, x, y, l, a);

    dupla('tamanho', largura, altura);
    numero('escala', largura / this.medidas.largura);
    dupla('pagina', this.medidas.largura, this.medidas.altura);
    caixa('caixaEmblema', this.medidas.emblema);
    caixa('caixaNome', this.medidas.nome);

    // As duas lâmpadas balançam juntas, com o tempo, com o mouse e com cada rachadura.
    const { tempo } = instante;
    const paraLado =
      Math.sin(tempo * 0.23) * 0.12 +
      Math.sin(tempo * 0.11 + 2) * 0.06 +
      inclinacao.x +
      instante.tremida * 0.05;
    const paraBaixo = Math.cos(tempo * 0.19) * 0.09 - 0.02 + inclinacao.y;
    const { emblema } = this.medidas;
    dupla(
      'lampadaEmblema',
      emblema.x + emblema.largura * (0.5 + paraLado),
      emblema.y + emblema.altura * 0.5 + paraBaixo * emblema.largura,
    );
    dupla(
      'lampadaNome',
      this.letras.x + this.letras.largura * (0.5 + paraLado * 0.9),
      this.letras.y + this.letras.altura / 2 + paraBaixo * 40,
    );

    numero('tempo', tempo);
    numero('forca', instante.forca);
    numero('escuro', instante.escuro);
    numero('sangueEmblema', instante.sangueEmblema);
    numero('sangueNome', instante.sangueNome);
    gl.uniform1fv(campos.get('aberturas') ?? null, instante.aberturas);
    gl.uniform4fv(campos.get('fios') ?? null, this.gotas.calcularFios(instante.evento));

    for (const [nome, lugar] of Object.entries(LUGAR)) {
      gl.uniform1i(campos.get(nome) ?? null, lugar);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private prepararRascunho(lugar: Lugar, rascunho: Rascunho): void {
    const { gl } = this;
    const textura = this.criarTextura(lugar);
    const { largura, altura } = rascunho;

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, largura, altura, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.ajustarTextura(lugar === 'abertas');

    gl.bindFramebuffer(gl.FRAMEBUFFER, rascunho.destino);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
  }

  private guardarImagem(lugar: Lugar, imagem: HTMLCanvasElement): void {
    const { gl } = this;

    this.criarTextura(lugar);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagem);
    this.ajustarTextura(true);
  }

  private criarTextura(lugar: Lugar): WebGLTexture {
    this.gl.deleteTexture(this.texturas.get(lugar) ?? null);

    const textura = this.gl.createTexture()!;
    this.texturas.set(lugar, textura);
    this.prenderImagem(lugar);

    return textura;
  }

  /** Com versões menores, a imagem pode ser lida borrada. O lado dela precisa ser potência de 2. */
  private ajustarTextura(comMenores: boolean): void {
    const { gl } = this;
    const reduzir = comMenores ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR;

    if (comMenores) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, reduzir);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private prenderImagem(lugar: Lugar): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + LUGAR[lugar]);
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texturas.get(lugar) ?? null);
  }

  private soltarImagem(lugar: Lugar): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + LUGAR[lugar]);
    this.gl.bindTexture(this.gl.TEXTURE_2D, null);
  }

  private criarPrograma(fragmentos: string): Programa {
    const { gl } = this;
    const programa = gl.createProgram()!;

    gl.attachShader(programa, this.compilar(gl.VERTEX_SHADER, VERTICES));
    gl.attachShader(programa, this.compilar(gl.FRAGMENT_SHADER, fragmentos));
    gl.bindAttribLocation(programa, 0, 'canto');
    gl.linkProgram(programa);

    // Um campo de lista aparece como "fios[0]". Guarda só "fios".
    const campos = new Map<string, WebGLUniformLocation>();
    const quantos = gl.getProgramParameter(programa, gl.ACTIVE_UNIFORMS) as number;
    for (let numero = 0; numero < quantos; numero++) {
      const { name } = gl.getActiveUniform(programa, numero)!;
      campos.set(name.replace('[0]', ''), gl.getUniformLocation(programa, name)!);
    }

    return { programa, campos };
  }

  private compilar(tipo: number, texto: string): WebGLShader {
    const { gl } = this;
    const sombreador = gl.createShader(tipo)!;

    gl.shaderSource(sombreador, texto);
    gl.compileShader(sombreador);
    if (!gl.getShaderParameter(sombreador, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sombreador) ?? 'O sombreador não compilou.');
    }

    return sombreador;
  }
}
