import { FOLGA_EMBLEMA, FOLGA_NOME } from './recortes-parede';
import { GOTAS, GOTAS_PAREDE } from './gotas-parede';
import { LEVAS } from './rachaduras-parede';

// O que roda na placa de vídeo. São três desenhos, nesta ordem:
//   1. RAIOS: a luz que sai do emblema e do nome, em metade do tamanho.
//   2. ABERTAS: só as rachaduras que já abriram e já encheram de sangue, para a mancha em volta.
//   3. CENA: junta a parede, a luz, as rachaduras, os fios e os recortes.
//
// A foto do concreto não está aqui. Ela é o fundo da página, e a CENA pinta por cima dela.

export const VERTICES = `
attribute vec2 canto;

void main() {
  gl_Position = vec4(canto, 0., 1.);
}`;

/** Número com casa decimal, do jeito que o GLSL exige. */
const decimal = (valor: number): string => valor.toFixed(4);

const COMUM = `
precision highp float;

uniform vec2 tamanho;          // do desenho, em pontos
uniform float escala;          // pontos do desenho em cada pixel da página
uniform vec2 pagina;           // largura e altura da parede, em pixels
uniform vec4 caixaEmblema;     // x, y, largura, altura
uniform vec4 caixaNome;
uniform vec2 lampadaEmblema;   // as lâmpadas ficam atrás de cada recorte
uniform vec2 lampadaNome;

uniform float tempo;
uniform float forca;
uniform float escuro;
uniform float sangueEmblema;   // 0 limpo, 1 coberto
uniform float sangueNome;
uniform float aberturas[${LEVAS}];

uniform sampler2D moldeEmblema;
uniform sampler2D moldeNome;
uniform sampler2D moldeRachaduras;
uniform sampler2D raios;
uniform sampler2D abertas;

// ---------- sorteio e manchas

float aleatorio(vec2 p) {
  p = fract(p * vec2(.1031, .1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

vec2 aleatorio2(vec2 p) {
  float primeiro = aleatorio(p);
  return vec2(primeiro, aleatorio(p + primeiro + 17.7));
}

// Mancha macia, de 0 a 1.
float mancha(vec2 p) {
  vec2 canto = floor(p);
  vec2 dentro = fract(p);
  dentro = dentro * dentro * (3. - 2. * dentro);

  float cima = mix(aleatorio(canto), aleatorio(canto + vec2(1., 0.)), dentro.x);
  float baixo = mix(aleatorio(canto + vec2(0., 1.)), aleatorio(canto + 1.), dentro.x);
  return mix(cima, baixo, dentro.y);
}

float manchaFina(vec2 p) {
  return mancha(p) * .55 + mancha(p * 2.1 + 3.7) * .3 + mancha(p * 4.3 + 9.1) * .15;
}

// ---------- onde estou

// O ponto da página, em pixels, contado de cima para baixo.
vec2 acharPonto() {
  return vec2(gl_FragCoord.x, tamanho.y - gl_FragCoord.y) / escala;
}

vec2 acharNoEmblema(vec2 ponto) {
  return ((ponto - caixaEmblema.xy) / caixaEmblema.zw + ${decimal(FOLGA_EMBLEMA)}) / ${decimal(1 + FOLGA_EMBLEMA * 2)};
}

vec2 acharNoNome(vec2 ponto) {
  return (ponto - caixaNome.xy + ${decimal(FOLGA_NOME)}) / (caixaNome.zw + ${decimal(FOLGA_NOME * 2)});
}

float estaDentro(vec2 lugar) {
  return step(0., lugar.x) * step(0., lugar.y) * step(lugar.x, 1.) * step(lugar.y, 1.);
}

// ---------- o sangue que desce por cima dos recortes

// Devolve se já cobriu (x) e a espessura (y). "lugar" vai de 0 a 1 na caixa do recorte, e "coluna"
// usa sempre a largura do emblema, para os dentes terem o mesmo tamanho nos dois.
vec2 cobrir(vec2 lugar, float coluna, float andamento, float semente) {
  // A frente do sangue não é reta: dentes largos, médios e finos.
  float dentes = mancha(vec2(coluna * 5., 2. + semente)) * .26
    + pow(mancha(vec2(coluna * 17., 7. + semente)), 3.) * .5
    + pow(mancha(vec2(coluna * 41., 11. + semente)), 4.) * .22;
  float frente = andamento * 1.8 - .64 + dentes * (.35 + andamento * .9);

  float espessura = .35 + .65 * manchaFina(vec2(coluna * 13. + semente, lugar.y * 2.6 - tempo * .11));
  // Perto da frente ele acumula.
  espessura = mix(espessura, 1., smoothstep(.09, 0., frente - lugar.y));

  return vec2(smoothstep(0., .018, frente - lugar.y), espessura);
}

vec2 cobrirEmblema(vec2 ponto) {
  vec2 lugar = (ponto - caixaEmblema.xy) / caixaEmblema.zw;
  return cobrir(lugar, lugar.x, sangueEmblema, 0.);
}

vec2 cobrirNome(vec2 ponto) {
  vec2 lugar = (ponto - caixaNome.xy) / caixaNome.zw;
  float coluna = (ponto.x - caixaNome.x) / caixaEmblema.z;
  return cobrir(lugar * vec2(1., .92) + vec2(0., .04), coluna, sangueNome, 30.);
}
`;

export const RAIOS = `${COMUM}
const int PASSOS_EMBLEMA = 48;
const int PASSOS_NOME = 36;

// Quanto do caminho até a lâmpada cada ponto olha para trás. É o comprimento dos raios: perto de 1,
// eles vão longe.
const float ALCANCE_EMBLEMA = .74;
const float ALCANCE_NOME = .7;

// A luz é branca. Onde ela atravessa o sangue, sai vermelha, e mais escura onde ele é grosso.
vec3 filtrarLuz(vec2 sangue) {
  vec3 vermelha = mix(vec3(1.05, .075, .045), vec3(.5, 0., .008), sangue.y);
  return mix(vec3(1.), vermelha, sangue.x);
}

// A luz vaza pelos próprios recortes. Cada ponto anda na direção da lâmpada e soma o que encontra de
// aberto no caminho, pesando mais o que está perto. Assim cada traço solta o seu raio.
void main() {
  vec2 ponto = acharPonto();
  float sorteio = aleatorio(gl_FragCoord.xy + fract(tempo) * 61.);
  // A poeira do ar deixa os raios irregulares.
  float ar = mancha(ponto / caixaEmblema.z * 1.7 + vec2(tempo * .05, -tempo * .03)) * .62
    + mancha(ponto / caixaEmblema.z * 4.1 + vec2(-tempo * .07, -tempo * .05)) * .38;

  // ---------- a luz do emblema
  vec2 caminho = ponto - lampadaEmblema;
  float soma = 0.;
  float pesos = 0.;
  vec3 cor = vec3(0.);
  for (int passo = 0; passo < PASSOS_EMBLEMA; passo++) {
    float andado = (float(passo) + sorteio) / float(PASSOS_EMBLEMA);
    float peso = 1. - andado * .8;
    vec2 lugar = lampadaEmblema + caminho * (1. - andado * ALCANCE_EMBLEMA);
    vec2 molde = acharNoEmblema(lugar);
    float aberto = estaDentro(molde) * texture2D(moldeEmblema, molde).a * peso;

    pesos += peso;
    soma += aberto;
    if (aberto > .02) cor += aberto * (sangueEmblema > 0. ? filtrarLuz(cobrirEmblema(lugar)) : vec3(1.));
  }
  cor /= max(soma, .001);
  soma /= pesos;

  // Longe do emblema sobra um clarão fraco no ar.
  float longe = max(length(caminho) / (caixaEmblema.z * .5), 1.);
  float luz = pow(soma, 1.1) * (.3 + 1.4 * ar) * .62 + pow(longe, -1.7) * .09 * (.5 + ar);
  // Dentro do emblema e atrás do nome ela é fraca, para os dois continuarem legíveis.
  luz *= mix(.12, 1., smoothstep(.65, 1.25, length(caminho) / (caixaEmblema.z * .5)));
  vec2 doNome = (ponto - caixaNome.xy - caixaNome.zw * .5) / (caixaNome.zw * vec2(.55, .8));
  luz *= 1. - .5 * exp(-dot(doNome, doNome));

  // A luz vermelha parece mais fraca que a branca: coberta de sangue, ela ganha força.
  vec3 total = cor * luz * (1. + .9 * sangueEmblema);

  // ---------- a luz do nome
  caminho = ponto - lampadaNome;
  soma = 0.;
  pesos = 0.;
  cor = vec3(0.);
  for (int passo = 0; passo < PASSOS_NOME; passo++) {
    float andado = (float(passo) + sorteio) / float(PASSOS_NOME);
    float peso = 1. - andado * .8;
    vec2 lugar = lampadaNome + caminho * (1. - andado * ALCANCE_NOME);
    vec2 molde = acharNoNome(lugar);
    float aberto = estaDentro(molde) * texture2D(moldeNome, molde).a * peso;

    pesos += peso;
    soma += aberto;
    if (aberto > .02) cor += aberto * (sangueNome > 0. ? filtrarLuz(cobrirNome(lugar)) : vec3(1.));
  }
  cor /= max(soma, .001);
  soma /= pesos;

  vec2 borda = max(abs(ponto - caixaNome.xy - caixaNome.zw * .5) - caixaNome.zw * .5, 0.);
  float afastado = length(borda);
  luz = pow(soma, 1.1) * (.3 + 1.4 * ar) * .55 + .05 * exp(-afastado / 90.);

  total += cor * luz * (1. + .9 * sangueNome);

  // Logo em volta das letras fica escuro, para o nome continuar legível no meio dos raios.
  vec2 moldeLetras = acharNoNome(ponto);
  float junto = estaDentro(moldeLetras) * texture2D(moldeNome, moldeLetras, 3.2).a;
  total *= 1. - .72 * clamp(junto * 2.2, 0., 1.);

  // Guarda a raiz, para não perder os tons escuros. A CENA desfaz.
  gl_FragColor = vec4(sqrt(min(total * forca * .7, 1.)), 1.);
}`;

const RACHADURA = `
// Lê o recado da imagem das rachaduras. Devolve se está aberta aqui (x) e quanto encheu (y).
vec2 lerRachadura(vec2 lugar) {
  vec4 recado = texture2D(moldeRachaduras, lugar);
  if (recado.a < .02) return vec2(0.);

  float leva = floor(recado.r / recado.a * 10. + .5);
  float caminho = recado.g / recado.a;

  float idade = 0.;
  for (int numero = 0; numero < ${LEVAS}; numero++) {
    if (abs(float(numero) - leva) < .5) idade = aberturas[numero];
  }

  float aberta = recado.a * smoothstep(0., .05, idade / .75 - caminho);
  float cheia = smoothstep(.2, 2.8, idade - caminho * 1.8);
  return vec2(aberta, cheia);
}
`;

export const ABERTAS = `${COMUM}${RACHADURA}
void main() {
  vec2 rachadura = lerRachadura(gl_FragCoord.xy / tamanho);
  gl_FragColor = vec4(rachadura.x * rachadura.y, rachadura.x, 0., 1.);
}`;

export const CENA = `${COMUM}${RACHADURA}
uniform vec4 fios[${GOTAS}];   // x, começo, ponta e largura

const vec3 BRANCO = vec3(.95, .957, .965);
const vec3 VERMELHO = vec3(.9, .06, .05);

vec3 lerRaios(vec2 ponto) {
  vec3 guardado = texture2D(raios, vec2(ponto.x / pagina.x, 1. - ponto.y / pagina.y)).rgb;
  return guardado * guardado / .7;
}

// Um grão de poeira por quadrado, nem sempre presente, boiando devagar.
float poeira(vec2 ponto, float quadrado, float velocidade, float camada) {
  vec2 p = ponto / quadrado + vec2(tempo * velocidade, -tempo * velocidade * .6 + camada * 7.);
  vec2 sorteio = aleatorio2(floor(p) + camada * 31.);
  vec2 centro = .5 + .3 * sin(tempo * (.15 + sorteio * .3) + sorteio * 6.28);

  float distancia = length(fract(p) - centro) * quadrado;
  float brilho = .5 + .5 * sin(tempo * (.4 + sorteio.y) + sorteio.x * 20.);
  return step(.45, sorteio.x) * smoothstep(1., 0., distancia / (1. + 1.5 * sorteio.y)) * brilho;
}

// Como um filme fotográfico: o claro não estoura, e o escuro puxa para o azul.
vec3 revelar(vec3 cor) {
  float claro = max(max(cor.r, cor.g), max(cor.b, .0001));
  vec3 tom = mix(vec3(.80, .87, 1.), vec3(1., .985, .96), smoothstep(.05, .55, claro));
  return cor / claro * (1. - exp(-claro * 1.15)) * tom;
}

// Sangue molhado. "inclinacao" é para que lado a superfície está virada.
vec3 pintarSangue(vec2 ponto, vec2 inclinacao, float espessura, vec3 luz) {
  vec2 paraLuz = normalize(caixaEmblema.xy + caixaEmblema.zw * .5 - ponto);
  vec3 superficie = vec3(inclinacao, sqrt(max(1. - dot(inclinacao, inclinacao), 0.)));

  float claro = max(dot(superficie, normalize(vec3(paraLuz, .75))), 0.);
  float reflexo = pow(max(dot(superficie, normalize(vec3(paraLuz * .72, 1.))), 0.), 46.);
  float intensidade = dot(luz, vec3(.33));
  float vermelha = luz.r / max(luz.g + luz.b, .02);

  vec3 fundo = mix(vec3(.40, .012, .016), vec3(.115, 0., .004), clamp(espessura, 0., 1.));
  vec3 brilho = mix(vec3(1., .86, .82), vec3(1., .22, .18), smoothstep(.8, 4., vermelha));
  return fundo * (.34 + claro * (.75 + intensidade * 3.4)) + brilho * reflexo * (.20 + intensidade * 1.7);
}

// O fio não desce reto: serpenteia bem pouco.
float serpentear(vec4 fio, float y, float semente) {
  float curva = (mancha(vec2(y * .011, semente)) - .5) * 3.2 + (mancha(vec2(y * .06, semente + 5.)) - .5) * .5;
  return fio.x + curva * fio.w * smoothstep(0., 60., y - fio.y);
}

// Acha o fio mais alto neste ponto. Devolve inclinação (xy), espessura (z) e presença (w).
vec4 acharFio(vec2 ponto, float recorte, float noEmblema) {
  vec4 achado = vec4(0.);
  float altura = 0.;

  for (int numero = 0; numero < ${GOTAS}; numero++) {
    vec4 fio = fios[numero];
    if (fio.w <= 0. || abs(ponto.x - fio.x) > fio.w * 7.) continue;
    if (ponto.y < fio.y - fio.w * 3. || ponto.y > fio.z + fio.w * 4.) continue;

    // Os da parede passam por trás dos recortes. Os do emblema passam na frente do nome.
    float visivel = numero < ${GOTAS_PAREDE} ? 1. - recorte : 1. - noEmblema;
    if (visivel <= 0.) continue;

    float semente = float(numero) * 7.3;

    // O rastro: fino, com contas, e mais largo perto da ponta.
    if (ponto.y < fio.z) {
      float perto = smoothstep(120., 0., fio.z - ponto.y);
      float conta = smoothstep(.70, .95, mancha(vec2(ponto.y * .034, semente + 3.)));
      float largura = fio.w * (.30 + .16 * mancha(vec2(ponto.y * .02, semente + 1.)) + .26 * conta + .5 * perto * perto);
      largura *= smoothstep(-fio.w * 2., fio.w * 2., ponto.y - fio.y);

      float lado = (ponto.x - serpentear(fio, ponto.y, semente)) / max(largura, .01);
      float subiu = sqrt(max(1. - lado * lado, 0.)) * largura;
      if (abs(lado) < 1. && subiu > altura) {
        altura = subiu;
        achado = vec4(
          lado * mix(.5, .86, max(perto, conta)),
          0.,
          .30 + .7 * max(perto, conta * .6),
          smoothstep(1., .66, abs(lado)) * mix(.86, 1., perto) * visivel
        );
      }
    }

    // A gota na ponta: comprida para cima, redonda embaixo.
    vec2 daGota = ponto - vec2(serpentear(fio, fio.z, semente), fio.z);
    daGota /= vec2(fio.w * 1.02, fio.w * (ponto.y < fio.z ? 3.4 : 1.15));
    float distancia = length(daGota);
    float subiu = sqrt(max(1. - distancia * distancia, 0.)) * fio.w * 1.12;
    if (distancia < 1. && subiu > altura) {
      altura = subiu;
      achado = vec4(daGota * .9, 1., smoothstep(1., .8, distancia) * visivel);
    }
  }

  return achado;
}

// A mancha úmida em volta das rachaduras cheias e dos furos.
float acharUmidade(vec2 ponto, vec2 lugar) {
  float irregular = mancha(ponto * .16) - .5;
  float perto = texture2D(abertas, lugar, 1.2).r * 1.1
    + texture2D(abertas, lugar, 2.4).r * 1.5
    + texture2D(abertas, lugar, 3.4).r * 1.4;
  float umidade = clamp(perto, 0., 1.) * (.62 + .5 * irregular);

  for (int numero = 0; numero < 6; numero++) {
    vec4 fio = fios[numero];
    if (fio.w <= 0.) continue;

    float distancia = length((ponto - fio.xy) / vec2(1., 1.25)) + irregular * fio.w * 3.2;
    umidade = max(umidade, smoothstep(fio.w * 4.2, fio.w * .8, distancia));
  }

  return umidade;
}

void main() {
  vec2 ponto = acharPonto();
  vec2 lugar = ponto / pagina;

  vec2 moldeE = acharNoEmblema(ponto);
  vec2 moldeN = acharNoNome(ponto);
  float dentroE = estaDentro(moldeE);
  float dentroN = estaDentro(moldeN);
  float noEmblema = dentroE * texture2D(moldeEmblema, moldeE).a;
  float noNome = dentroN * texture2D(moldeNome, moldeN).a;
  float recorte = max(noEmblema, noNome);

  // ---------- a luz no ar
  vec3 claridade = lerRaios(ponto);
  float graos = poeira(ponto, 46., .10, 1.) + poeira(ponto, 74., .16, 2.) * 1.2 + poeira(ponto, 120., .24, 3.) * 1.5;
  vec3 luz = revelar(claridade + graos * (claridade * 2.3 + .012 * forca));

  // ---------- a cor de cada recorte: branco aceso, ou vermelho onde o sangue cobre
  vec3 corEmblema = BRANCO;
  if (dentroE > 0. && sangueEmblema > 0.) {
    vec2 sangue = cobrirEmblema(ponto);
    corEmblema = mix(BRANCO, mix(vec3(.93, .075, .06), vec3(.36, 0., .012), sangue.y * sangue.y), sangue.x);
  }
  vec3 corNome = BRANCO;
  if (dentroN > 0. && sangueNome > 0.) {
    vec2 sangue = cobrirNome(ponto);
    corNome = mix(BRANCO, mix(vec3(1., .10, .08), vec3(.66, .01, .02), sangue.y * sangue.y), sangue.x);
  }

  // O brilho colado neles é o próprio molde borrado. Fica vermelho aos poucos, de cima para baixo.
  float brilhoEmblema = texture2D(moldeEmblema, moldeE, 4.).a * .30 + texture2D(moldeEmblema, moldeE, 5.6).a * .20;
  // No emblema pequeno o borrão chega na beira do molde. Some antes dela, para o quadrado não aparecer.
  vec2 beiraE = min(moldeE, 1. - moldeE);
  brilhoEmblema *= smoothstep(0., .1, min(beiraE.x, beiraE.y));
  float brilhoNome = texture2D(moldeNome, moldeN, 3.6).a * .34 + texture2D(moldeNome, moldeN, 5.).a * .26;
  float desceuEmblema = sangueEmblema * 1.7 - .35 - (ponto.y - caixaEmblema.y) / caixaEmblema.w;
  float desceuNome = sangueNome * 2. - .5 - (ponto.y - caixaNome.y) / caixaNome.w;
  luz += mix(BRANCO, VERMELHO, smoothstep(-.35, .35, desceuEmblema)) * dentroE * brilhoEmblema * (1. - noEmblema) * forca;
  luz += mix(BRANCO, VERMELHO, smoothstep(-.5, .5, desceuNome)) * dentroN * brilhoNome * (1. - noNome) * forca;

  // Longe da luz a foto do concreto escurece. Escurece mais com o emblema coberto.
  float longe = max(length(ponto - caixaEmblema.xy - caixaEmblema.zw * .5) / (caixaEmblema.z * .56), .55);
  float sombra = clamp(smoothstep(.8, 7., longe) * .42 + sangueEmblema * .13 + (1. - forca) * .5, 0., .85);

  // ---------- rachaduras, manchas e fios. Na calma não há nada disso, e a conta é pulada
  vec3 sangue = vec3(0.);
  float presenca = 0.;
  vec4 fio = vec4(0.);
  if (aberturas[0] > 0.) {
    sangue = vec3(.10, .004, .006) * (.35 + dot(claridade, vec3(1.1)));
    presenca = acharUmidade(ponto, lugar) * .66;

    // A rachadura é um risco preto que vai enchendo de vermelho.
    vec2 rachadura = lerRachadura(lugar);
    float risco = smoothstep(.10, .5, rachadura.x);
    vec3 cheia = mix(vec3(.34, .008, .012), vec3(.16, 0., .004), mancha(ponto * .05));
    cheia *= .5 + dot(claridade, vec3(1.5));
    cheia += vec3(.8, .35, .3) * smoothstep(.86, 1., mancha(ponto * .11 + tempo * .12)) * .22 * (.2 + dot(claridade, vec3(1.)));
    sangue = mix(sangue, mix(vec3(.006), cheia, rachadura.y), risco);
    presenca = max(presenca, risco * .97) * (1. - recorte);

    fio = acharFio(ponto, recorte, noEmblema);
    sangue = mix(sangue, pintarSangue(ponto, fio.xy, fio.z, claridade), fio.w);
    presenca = max(presenca, fio.w * .97);
  }

  // ---------- tudo junto
  float aceso = max(noEmblema, noNome * (1. - fio.w));
  vec3 corAcesa = (noEmblema > noNome ? corEmblema : corNome) * (.4 + .6 * forca);
  vec3 cor = mix(luz * (1. - presenca * .82) + sangue * presenca, corAcesa, aceso);
  float cobre = 1. - (1. - sombra) * (1. - presenca) * (1. - aceso);

  // Um grão bem fino evita faixas nos degradês escuros.
  float grao = (aleatorio(gl_FragCoord.xy + tempo) - .5) / 210.;
  gl_FragColor = vec4(max(cor * (1. - escuro * .985) + grao, 0.), mix(cobre, 1., escuro * .97));
}`;
