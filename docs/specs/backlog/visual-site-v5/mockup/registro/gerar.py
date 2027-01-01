"""Gera as três opções do quadro Registro da aba "Quem é" (canvas do artifact).

Os dados são os que a ficha já tem; o agente é inventado. Rodar daqui: `python gerar.py`.
"""

import json
from pathlib import Path

RAIZ = Path(__file__).parent / "project"
CORES = [
    "#d53030", "#4c8dd0", "#4a9d6b", "#d9a441", "#9a6dd7", "#d95a9d", "#c9a227", "#3bb9b3",
    "#8b929b", "#ffffff", "#000000",
]

# Peças repetidas nas três opções ----------------------------------------------------------------

ROTULO = ("font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase;"
          " color: #9aa1a9")
BOTAO = ("min-height: 44px; border: 0; border-radius: 8px; font: 600 15px Geist, sans-serif;"
         " padding: 0 18px; cursor: pointer")


def moldura(miolo: str, largura: int, altura: int, etiqueta: str, direita: str) -> str:
    """O quadro do site: dois cantos cortados, a etiqueta branca no alto e a nota à direita."""
    corte = ("polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%,"
             " 0 calc(100% - 16px))")
    return f"""<div style="width: {largura}px; height: {altura}px; box-sizing: border-box; padding: 24px; background: #101112; color: #f1f2f3; font-family: Geist, sans-serif">
  <div style="position: relative; height: 100%; background: rgba(255,255,255,0.1); clip-path: {corte}">
    <div style="position: absolute; inset: 1px; background: #17191b; clip-path: {corte}"></div>
    <div style="position: relative; height: 100%; box-sizing: border-box; display: flex; flex-direction: column">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-right: 28px">
        <h2 style="margin: 0; padding: 9px 34px 9px 16px; background: #f1f2f3; color: #101112; font-size: 15px; font-weight: 700; clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%)">{etiqueta}</h2>
        <span style="{ROTULO}">{direita}</span>
      </div>
{miolo}
    </div>
  </div>
</div>"""


def foto(estilo: str) -> str:
    """A foto pontilhada na cor da ficha; sob o ponteiro, a foto e o convite para trocar."""
    return f"""<button class="foto" aria-label="Trocar a foto do agente" style="position: relative; display: block; overflow: hidden; padding: 0; border: 1px solid {{{{ cor }}}}; background: #1d2022; cursor: pointer; {estilo}">
  <svg viewBox="0 0 200 260" preserveAspectRatio="xMidYMax slice" width="100%" height="100%" aria-hidden="true" style="position: absolute; inset: 0">
    <defs><pattern id="pontos" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.2" fill="{{{{ cor }}}}"></circle></pattern></defs>
    <rect width="200" height="260" fill="url(#pontos)" opacity="0.22"></rect>
    <g class="pontilhada" fill="url(#pontos)"><circle cx="100" cy="104" r="44"></circle><path d="M24 260 C28 188 62 162 100 162 C138 162 172 188 176 260 Z"></path></g>
    <g class="real" fill="#c3c8cf"><circle cx="100" cy="104" r="44"></circle><path d="M24 260 C28 188 62 162 100 162 C138 162 172 188 176 260 Z"></path></g>
  </svg>
  <span class="trocar" style="position: absolute; left: 0; right: 0; bottom: 0; padding: 10px; background: rgba(16,17,18,0.86); color: #f1f2f3; font: 600 14px Geist, sans-serif">Trocar foto</span>
</button>"""


def cores(rotulo: str, colunas: int = 6) -> str:
    return f"""<div style="display: flex; flex-direction: column; gap: 8px">
  <span style="{ROTULO}">{rotulo}</span>
  <div style="display: grid; grid-template-columns: repeat({colunas}, 22px); gap: 8px 6px">
    <sc-for list="{{{{ amostras }}}}" as="amostra" hint-placeholder-count="11">
      <button aria-label="{{{{ amostra.nome }}}}" aria-pressed="{{{{ amostra.marcada }}}}" onClick="{{{{ amostra.escolher }}}}" style="width: 22px; height: 22px; padding: 0; border: 1px solid rgba(255,255,255,0.18); border-radius: 4px; background: {{{{ amostra.cor }}}}; box-shadow: {{{{ amostra.anel }}}}; cursor: pointer"></button>
    </sc-for>
  </div>
</div>"""


def botoes() -> str:
    return f"""<div style="display: flex; gap: 8px">
  <button style="{BOTAO}; background: {{{{ cor }}}}; color: {{{{ corTexto }}}}">Subir de nível</button>
  <button style="{BOTAO}; background: #232527; color: #f1f2f3">Editar</button>
</div>"""


def pagina(titulo: str, miolo: str, largura: int, altura: int, tema: str = "escuro") -> str:
    amostras = json.dumps(CORES)
    fundo, tinta = ("#17191b", "#f1f2f3") if tema == "escuro" else ("#f4f5f5", "#14181d")
    # Branco no tema escuro e preto no claro; troca só quando a cor da ficha engoliria o carimbo.
    carimbo = ('luz > 200 ? "#101112" : "#ffffff"' if tema == "escuro"
               else 'luz < 60 ? "#ffffff" : "#000000"')
    # O carimbo sai da faixa: fica na tinta do tema, e ganha um contorno se a faixa o apagaria.
    contra = "#101112" if tema == "escuro" else "#ffffff"
    apaga = "luz > 200" if tema == "escuro" else "luz < 60"
    halo = f"drop-shadow(0 0 1px {contra}) drop-shadow(0 0 1px {contra})"
    tinta_carimbo = "#ffffff" if tema == "escuro" else "#000000"
    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>{titulo}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Big+Shoulders+Stencil:wght@800;900&family=Caveat:wght@600&display=swap">
<style>
body{{margin:0}}
a{{color:#f1f2f3}}a:hover{{color:#c3c8cf}}
.foto .real,.foto .trocar{{opacity:0}}
.foto:hover .real,.foto:focus-visible .real,.foto:hover .trocar,.foto:focus-visible .trocar{{opacity:1}}
.foto:hover .pontilhada,.foto:focus-visible .pontilhada{{opacity:0}}
button:focus-visible{{outline:2px solid #f1f2f3;outline-offset:2px}}
.escrito{{padding:0 2px;border:0;border-bottom:1px dashed transparent;background:transparent;color:inherit;cursor:pointer}}
.escrito:hover,.escrito:focus-visible{{border-bottom-color:currentColor}}
</style>
</helmet>
{miolo}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{largura},"height":{altura}}}}}'>
class Component extends DCLogic {{
  state = {{ cor: "#4a9d6b" }};
  renderVals() {{
    const cor = this.state.cor;
    const n = parseInt(cor.slice(1), 16);
    const luz = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    return {{
      cor,
      corTexto: luz > 120 ? "#101112" : "#ffffff",
      corCarimbo: {carimbo},
      tintaCarimbo: "{tinta_carimbo}",
      haloCarimbo: {apaga} ? "{halo}" : "none",
      amostras: {amostras}.map((c) => ({{
        cor: c,
        nome: "Cor " + c,
        marcada: c === cor,
        anel: c === cor ? "0 0 0 2px {fundo}, 0 0 0 4px {tinta}" : "none",
        escolher: () => this.setState({{ cor: c }}),
      }})),
    }};
  }}
}}
</script>
</body>
</html>
"""


# A: contrato ------------------------------------------------------------------------------------

def linha(rotulo: str, valor: str) -> str:
    return f"""<div style="display: flex; flex-direction: column; gap: 4px; padding-bottom: 6px; border-bottom: 1px dashed rgba(255,255,255,0.28)">
  <span style="{ROTULO}">{rotulo}</span>
  <span style="font-size: 16px; font-weight: 600">{valor}</span>
</div>"""


contrato = f"""<div style="flex: 1; display: grid; grid-template-columns: 2fr 3fr; gap: 24px; padding: 18px 24px 22px">
  <div style="display: flex; flex-direction: column; gap: 14px; min-height: 0">
    {foto("flex: 1; width: 100%")}
    {cores("Cor da ficha")}
  </div>
  <div style="display: flex; flex-direction: column; gap: 16px">
    <div style="display: flex; flex-direction: column; gap: 2px">
      <span style="font: 900 38px/1 'Big Shoulders Stencil', sans-serif; text-transform: uppercase">Helena Vidal</span>
      <span style="font-size: 15px; color: #c3c8cf">Contratada como Suporte, na função de Paramédico</span>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px">
      {linha("Nível", "2")}
      {linha("Prestígio", "1")}
      {linha("Patente", '<span style="text-decoration: underline; text-underline-offset: 3px">Agente</span>')}
      {linha("Salário", "D$ 1.000")}
      {linha("Modificações", "1 empilhamento, 2 vagas")}
      {linha("Limite de crédito", "Baixo")}
    </div>
    <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-top: auto">
      <div style="flex: 1; display: flex; flex-direction: column; border-bottom: 1px solid rgba(255,255,255,0.4)">
        <span style="font: 600 28px Caveat, cursive; color: #c3c8cf">Helena Vidal</span>
        <span style="{ROTULO}; padding-bottom: 4px">Assinatura</span>
      </div>
      <span style="transform: rotate(-8deg); border: 3px double {{{{ cor }}}}; color: #f1f2f3; border-radius: 6px; padding: 6px 14px; font: 900 22px 'Big Shoulders Stencil', sans-serif; letter-spacing: 0.08em; text-transform: uppercase">Agente</span>
    </div>
    {botoes()}
  </div>
</div>"""

# B: currículo -----------------------------------------------------------------------------------

PATENTES = ["Agente", "Operador", "Experiente", "Veterano", "F. Tarefa", "F.T. Especial",
            "Op. Especiais", "Líder"]


def degraus() -> str:
    pecas = []
    for indice, nome in enumerate(PATENTES):
        fundo = "{{ cor }}" if indice == 0 else "rgba(255,255,255,0.12)"
        texto = "#f1f2f3" if indice == 0 else "#9aa1a9"
        pecas.append(f"""<div style="display: flex; flex-direction: column; gap: 6px; min-width: 0">
  <span style="height: 6px; background: {fundo}"></span>
  <span style="font-size: 10px; line-height: 1.2; color: {texto}">{nome}</span>
</div>""")
    return ('<div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px">'
            + "".join(pecas) + "</div>")


def secao(titulo: str, miolo: str) -> str:
    return f"""<section style="display: flex; flex-direction: column; gap: 10px">
  <h3 style="margin: 0; padding-bottom: 6px; border-bottom: 2px solid {{{{ cor }}}}; font: 800 18px 'Big Shoulders Stencil', sans-serif; letter-spacing: 0.08em; text-transform: uppercase">{titulo}</h3>
  {miolo}
</section>"""


def trio(*pares: tuple[str, str]) -> str:
    return ('<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">'
            + "".join(f"""<div style="display: flex; flex-direction: column; gap: 4px">
  <span style="{ROTULO}">{rotulo}</span>
  <span style="font-size: 16px; font-weight: 600">{valor}</span>
</div>""" for rotulo, valor in pares) + "</div>")


curriculo = f"""<div style="flex: 1; display: grid; grid-template-columns: 2fr 3fr; gap: 24px; padding: 14px 24px 22px 1px; min-height: 0">
  <div style="display: flex; flex-direction: column; min-height: 0">
    {foto("flex: 1; width: 100%; border-width: 0 1px 0 0; border-bottom-width: 1px")}
    <div style="padding: 14px 0 0 23px">{cores("Cor da ficha")}</div>
  </div>
  <div style="display: flex; flex-direction: column; gap: 16px">
    <div style="display: flex; flex-direction: column; gap: 2px">
      <span style="font: 900 40px/1 'Big Shoulders Stencil', sans-serif; text-transform: uppercase">Helena Vidal</span>
      <span style="font-size: 15px; color: #c3c8cf">Suporte, Paramédico, nível 2</span>
    </div>
    {secao("Carreira na Fundação", degraus() + '<span style="font-size: 13px; color: #9aa1a9">Prestígio 1. Com 3, passa a Operador.</span>')}
    {secao("Condições do contrato", trio(("Salário", "D$ 1.000"), ("Crédito", "Baixo"), ("Modificações", "1, com 2 vagas")))}
    <div style="margin-top: auto">{botoes()}</div>
  </div>
</div>"""

# C: credencial ----------------------------------------------------------------------------------


def campo(rotulo: str, valor: str) -> str:
    return f"""<div style="display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; background: #232527; border-radius: 8px">
  <span style="{ROTULO}">{rotulo}</span>
  <span style="font-size: 17px; font-weight: 700">{valor}</span>
</div>"""


credencial = f"""<div style="flex: 1; display: flex; flex-direction: column; gap: 14px; padding: 14px 22px 20px">
  <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 14px; background: {{{{ cor }}}}; color: {{{{ corTexto }}}}">
    <span style="font: 900 18px 'Big Shoulders Stencil', sans-serif; letter-spacing: 0.16em; text-transform: uppercase">Contratados</span>
    <span style="font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase">Agente</span>
  </div>
  <div style="flex: 1; display: grid; grid-template-columns: 2fr 3fr; gap: 20px; min-height: 0">
    {foto("width: 100%; height: 100%")}
    <div style="display: flex; flex-direction: column; gap: 12px">
      <div style="display: flex; flex-direction: column; gap: 2px">
        <span style="font: 900 34px/1 'Big Shoulders Stencil', sans-serif; text-transform: uppercase">Helena Vidal</span>
        <span style="font-size: 15px; color: #c3c8cf">Suporte, Paramédico</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px">
        {campo("Nível", "2")}
        {campo("Prestígio", "1")}
        {campo("Crédito", "Baixo")}
      </div>
      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px">
        {campo("Salário", "D$ 1.000")}
        {campo("Modificações", "1, com 2 vagas")}
      </div>
    </div>
  </div>
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding-top: 12px; border-top: 1px dashed rgba(255,255,255,0.28)">
    <div>{cores("Cor da ficha", 11)}</div>
    {botoes()}
  </div>
</div>"""

# C revisada: a credencial escolhida, para agente e para Experimento ------------------------------

MAO = "font-family: Caveat, cursive; font-weight: 600"


def manuscrito(texto: str, corpo: int = 26) -> str:
    """O que foi preenchido à mão; a linha pontilhada só aparece sob o ponteiro, para editar."""
    return f'<button class="escrito" style="{MAO}; font-size: {corpo}px; line-height: 1">{texto}</button>'


# Maior que a faixa, de propósito: metade para fora, como um carimbo batido por cima.
CARIMBO = """<button aria-label="Ver as patentes" style="position: absolute; z-index: 1; right: 18px; top: 2px; transform: rotate(-9deg); border: 4px double {{ tintaCarimbo }}; color: {{ tintaCarimbo }}; filter: {{ haloCarimbo }}; background: transparent; border-radius: 8px; padding: 6px 18px; font: 900 28px/1.1 'Big Shoulders Stencil', sans-serif; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer">Agente</button>"""


def anotacao(miolo: str) -> str:
    return f'<p style="margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 6px; font-size: 13px; line-height: 1.6; color: #c3c8cf">{miolo}</p>'


def credencial_final(nome: str, contrato_texto: str, anotacoes: list[str]) -> str:
    notas = "".join(anotacao(linha) for linha in anotacoes)
    return f"""<div style="flex: 1; display: flex; flex-direction: column; gap: 16px; padding: 14px 22px 20px">
  <div style="position: relative; display: flex; align-items: center; height: 34px; padding: 0 16px; background: {{{{ cor }}}}; color: {{{{ corCarimbo }}}}">
    <span style="font: 900 18px 'Big Shoulders Stencil', sans-serif; letter-spacing: 0.14em; text-transform: uppercase">Fundação SCP</span>
    {CARIMBO}
  </div>
  <div style="flex: 1; display: grid; grid-template-columns: 2fr 3fr; gap: 20px; min-height: 0">
    {foto("width: 100%; height: 100%")}
    <div style="display: flex; flex-direction: column; gap: 12px">
      <button class="escrito" style="align-self: flex-start; {MAO}; font-size: 46px; line-height: 1">{nome}</button>
      <p style="margin: 0; font-size: 14px; line-height: 2.2; color: #c3c8cf">{contrato_texto}</p>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px">
        {campo("Nível", "2")}
        {campo("Prestígio", "1")}
        {campo("Crédito", "Baixo")}
      </div>
      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px">
        {campo("Salário", "D$ 1.000")}
        {campo("Modificações", "1, com 2 vagas")}
      </div>
      <div style="display: flex; flex-direction: column; gap: 4px; margin-top: auto; padding: 10px 12px; border: 1px dashed rgba(255,255,255,0.28); border-radius: 8px">
        <span style="{ROTULO}">Observações</span>
        {notas}
      </div>
    </div>
  </div>
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding-top: 12px; border-top: 1px dashed rgba(255,255,255,0.28)">
    <div>{cores("Cor da ficha", 11)}</div>
    {botoes()}
  </div>
</div>"""


AGENTE = credencial_final(
    "Helena Vidal",
    f"Sob contrato como {manuscrito('Suporte')}, na função de {manuscrito('Paramédico')}.",
    [
        f"Antes da Fundação: {manuscrito('Policial', 20)}",
        f"Cicatriz: {manuscrito('sempre cura duas vezes', 20)}",
        "Próxima patente: Operador, com 3 de Prestígio.",
    ],
)
EXPERIMENTO = credencial_final(
    "Caio Nunes",
    f"Sob contrato como {manuscrito('Combatente')}, após reconstrução em Experimento {manuscrito('Bestial')}.",
    [
        f"Peculiaridade: {manuscrito('segundo coração', 20)}",
        f"Antes da Fundação: {manuscrito('Segurança', 20)}",
        "Diante do gatilho de um Medo ou Trauma: −2 dados. Limite de Traumas: Vontade − 1.",
    ],
)

# No claro, cada cor do escuro tem a sua, como no `TemaService`. A etiqueta vem primeiro.
CLARO = [
    ("background: #f1f2f3; color: #101112", "background: #15181b; color: #ffffff"),
    ("#101112", "#cfd1d3"), ("#17191b", "#f4f5f5"), ("#232527", "#e8e9ea"), ("#1d2022", "#dfe1e3"),
    ("#f1f2f3", "#14181d"), ("#c3c8cf", "#38404a"), ("#9aa1a9", "#59616b"),
    ("rgba(255,255,255,", "rgba(22,28,36,"), ("rgba(16,17,18,0.86)", "rgba(244,245,245,0.92)"),
]


def clarear(miolo: str) -> str:
    for escuro, claro in CLARO:
        miolo = miolo.replace(escuro, claro)
    return miolo


LARGURA = 760
ALTURA = 660


def quadro(miolo: str) -> str:
    return moldura(miolo, LARGURA, ALTURA, "Registro", "")


# (arquivo, título, página, coluna, linha, altura, miolo, tema)
QUADROS = [
    ("Agente.dc.html", "Agente, tema escuro", "credencial", 0, 0, ALTURA, quadro(AGENTE), "escuro"),
    ("Experimento.dc.html", "Experimento, tema escuro", "credencial", 1, 0, ALTURA, quadro(EXPERIMENTO), "escuro"),
    ("AgenteClaro.dc.html", "Agente, tema claro", "credencial", 0, 1, ALTURA, clarear(quadro(AGENTE)), "claro"),
    ("ExperimentoClaro.dc.html", "Experimento, tema claro", "credencial", 1, 1, ALTURA, clarear(quadro(EXPERIMENTO)), "claro"),
    ("Main.dc.html", "A. Contrato", "opcoes", 0, 0, 620, moldura(contrato, LARGURA, 620, "Registro", "Contrato de serviço"), "escuro"),
    ("Curriculo.dc.html", "B. Currículo", "opcoes", 1, 0, 560, moldura(curriculo, LARGURA, 560, "Registro", ""), "escuro"),
    ("Credencial.dc.html", "C. Credencial", "opcoes", 2, 0, 560, moldura(credencial, LARGURA, 560, "Registro", ""), "escuro"),
]

RAIZ.mkdir(parents=True, exist_ok=True)
quadros = {}
for arquivo, titulo, folha, coluna, fileira, altura, miolo, tema in QUADROS:
    (RAIZ / arquivo).write_text(pagina(titulo, miolo, LARGURA, altura, tema), encoding="utf-8", newline="\n")
    quadros[arquivo] = {
        "x": coluna * (LARGURA + 80), "y": fileira * (ALTURA + 120), "w": LARGURA, "h": altura,
        "title": titulo, "page": folha, "is_interactive": True,
    }
(RAIZ / "canvas.json").write_text(json.dumps({
    "v": 3,
    "createdOnFiles": {"v": 1, "at": "2026-12-31T18:00:00Z"},
    "title": "Contratados 5: Registro do agente",
    "launch": {"view": "canvas", "page": "credencial"},
    "pages": [{"id": "credencial", "name": "Credencial"}, {"id": "opcoes", "name": "Primeiras opções"}],
    "boards": quadros,
    "order": list(quadros),
    "notes": {},
    "designSystems": [],
}, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
