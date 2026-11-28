"""Projeto de segurança contra incêndio (PT — medidas básicas): extintores, iluminação de emergência, sinalização de
emergência e saídas de emergência.

Leitura (folha das plantas):
  - regiões das plantas pelo título (Sub-Solo, Pavimento Térreo, Pavimento-Tipo (5x)); plantas lado a lado são
    separadas no meio do caminho entre os títulos;
  - registro de cada planta sobre a arquitetura do modelo (votação das linhas de parede, escala e translação);
  - símbolos ancorados no rótulo que o projetista escreve junto de cada um:
      extintor = triângulo vermelho acima de "Pó ABC 2A:20B:C - 6kg" ("EXTINTOR EM ABRIGO METÁLICO" ao lado = abrigo);
      luminária de emergência = retângulo cheio com bolinha, acima de "70 LUMENS / h=2,60m";
      placas = círculo com o código (S2, S3, S8, S12, S17, S19, P4, E5, E12, M1) e o tamanho embaixo;
      rotas de fuga = traços cheios em fila; a divisa (">") dá o sentido;
  - legenda (quantidade de cada item), notas (regras de instalação: alturas, distâncias), quadros (classificação,
    áreas, altura, dimensionamento das saídas, observações).
O pavimento-tipo é desenhado uma vez ("5x") e vale para o 1º ao 5º.

Modelo: cada peça vai para a parede mais próxima (ou teto/piso), na altura da nota ou do rótulo; a porta corta-fogo
é a porta da arquitetura entre o hall e a escada, onde estão as placas S19. Coordenadas do modelo: metros, origem
no centro do elevador (as mesmas do 3D).
"""
from __future__ import annotations

import math
import re
from collections import Counter, defaultdict

import pymupdf

from .eletrica import textos, dentro, conv_modelo

TIPO = ["1ºPavimento", "2ºPavimento", "3ºPavimento", "4ºPavimento", "5ºPavimento"]
TITULOS = {"Sub-Solo": ["Sub-Solo"], "Pavimento Térreo": ["Pavimento Térreo"], "Pavimento-Tipo (5x)": TIPO}
REGISTRO = {"Sub-Solo": "Sub-Solo", "Pavimento Térreo": "Pavimento Térreo", "Pavimento-Tipo (5x)": "1ºPavimento"}
VERMELHO = (1.0, 0.0, 0.0)

# código: (nome, largura × altura padrão em m, onde vai, cor no 3D)
PLACAS = {
    "S2": ("Saída de emergência (seta lateral)", (0.30, 0.15), "parede", "verde"),
    "S3": ("Saída de emergência (seta em frente)", (0.30, 0.15), "saida", "verde"),
    "S8": ("Escada de emergência", (0.30, 0.15), "parede", "verde"),
    "S12": ("Saída de emergência (SAÍDA)", (0.30, 0.15), "saida", "verde"),
    "S17": ("Número do pavimento (na escada)", (0.30, 0.15), "parede", "verde"),
    "S19": ("Porta corta-fogo — mantenha fechada", (0.30, 0.15), "pcf", "verde"),
    "P4": ("Proibido usar o elevador em caso de incêndio", (0.20, 0.20), "parede", "proibicao"),
    "E5": ("Localização do extintor", (0.19, 0.19), "extintor", "vermelho"),
    "E12": ("Sinalização de piso do extintor (1 × 1 m)", (1.00, 1.00), "piso", "piso"),
    "M1": ("Sistemas de proteção contra incêndio da edificação", (0.30, 0.50), "parede", "verde"),
}
ITENS_LEGENDA = {"EXTINTOR": "extintor", "LUMINÁRIA": "luminaria"}

# premissas de instalação quando a nota não traz o valor
PADRAO = {"ext_alca_m": 1.60, "ext_piso_min_m": 0.20, "ext_porta_max_m": 5.0, "ext_dist_max_m": 15.0,
          "lum_dist_max_m": 15.0, "lum_lumens": 70, "lum_autonomia_h": 2, "lum_parede_m": 2.50,
          "sin_equip_base_m": 1.80, "sin_verga_max_m": 0.10, "sin_orient_max_m": 15.0, "sin_porta_base_m": 1.80,
          "gc_interno_m": 1.10, "gc_externo_m": 1.30, "corr_min_m": 0.80, "corr_max_m": 0.92}
EXT_CORPO = (0.16, 0.50)          # extintor de PQS 6 kg: diâmetro e altura do cilindro (m)
ABRIGO = (0.40, 0.75, 0.25)       # abrigo metálico de sobrepor: largura, altura, profundidade (m)


def _num(s):
    return float(s.replace(".", "").replace(",", ".")) if s else None


# ----------------------------------------------------------------------------------------------
# Folha: desenhos com cor, regiões das plantas
# ----------------------------------------------------------------------------------------------
def _desenhos(pg):
    """Desenhos em coordenadas exibidas, com cor do traço e do preenchimento."""
    R = pg.rotation_matrix
    out = []
    for d in pg.get_drawings():
        r = d["rect"] * R
        pts = []
        for it in d["items"]:
            for p in it[1:]:
                if isinstance(p, pymupdf.Point):
                    q = p * R
                    pts.append((q.x, q.y))
                elif isinstance(p, pymupdf.Rect):
                    for c in (p.tl, p.tr, p.br, p.bl):
                        q = c * R
                        pts.append((q.x, q.y))
                elif isinstance(p, pymupdf.Quad):
                    for c in (p.ul, p.ur, p.lr, p.ll):
                        q = c * R
                        pts.append((q.x, q.y))
        cor = tuple(round(x, 2) for x in d["color"]) if d.get("color") else None
        fill = tuple(round(x, 2) for x in d["fill"]) if d.get("fill") else None
        out.append({"tipo": d["type"], "cor": cor, "fill": fill, "w": round(d.get("width") or 0, 2),
                    "its": "".join(i[0] for i in d["items"]), "r": (r.x0, r.y0, r.x1, r.y1), "pts": pts})
    return out


def _tam(d):
    return d["r"][2] - d["r"][0], d["r"][3] - d["r"][1]


def _c(r):
    return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


def regioes(pg, tx):
    """[(título, caixa)] das plantas da folha. Usa o aglomerado de linhas acima de cada título (hidraulica.plantas) e
    corta ao meio do caminho até o título vizinho da mesma fileira (plantas lado a lado encostadas)."""
    from .hidraulica import plantas
    tits = [t for t in tx if t["t"] in TITULOS and t["size"] > 20]
    out = []
    for p in plantas(pg, tx, {k: k for k in TITULOS}):
        x0, y0, x1, y1 = p["caixa"]
        t = next(t for t in tits if t["t"] == p["titulo"])
        for o in tits:
            if o is t or abs(o["c"][1] - t["c"][1]) > 40:
                continue
            meio = (o["c"][0] + t["c"][0]) / 2
            if o["c"][0] < t["c"][0]:
                x0 = max(x0, meio)
            else:
                x1 = min(x1, meio)
        out.append((p["titulo"], (x0, y0, x1, y1)))
    return out


# ----------------------------------------------------------------------------------------------
# Símbolos
# ----------------------------------------------------------------------------------------------
def _vermelho(d):
    return d["cor"] == VERMELHO or d["fill"] == VERMELHO


def simbolos(D, T):
    """Extintores, luminárias e placas da planta, cada um ancorado no rótulo escrito junto."""
    out = []
    usados = set()
    # extintor: triângulo (3 linhas) logo acima do rótulo "Pó ABC"
    tri = [d for d in D if d["tipo"] == "s" and d["cor"] == VERMELHO and d["its"] == "lll" and 12 < _tam(d)[0] < 20 and 10 < _tam(d)[1] < 17]
    for t in T:
        if not t["t"].startswith("Pó ABC"):
            continue
        cand = [d for d in tri if id(d) not in usados and abs(_c(d["r"])[0] - t["c"][0]) < 12 and 0 < t["c"][1] - d["r"][3] < 10]
        if not cand:
            continue
        d = min(cand, key=lambda d: t["c"][1] - d["r"][3])
        usados.add(id(d))
        ag = next((u["t"] for u in T if math.dist(u["c"], (t["c"][0], t["c"][1] + 4)) < 8 and "kg" in u["t"].lower()), "")
        abrigo = any("ABRIGO" in u["t"].upper() and math.dist(u["c"], _c(d["r"])) < 45 for u in T)
        out.append({"tipo": "extintor", "xy": _c(d["r"]), "sub": f"Pó ABC {ag}".strip(), "abrigo": abrigo})
    # luminária: retângulo cheio ~2,6 × 7,9 logo acima de "70 LUMENS"
    corpo = [d for d in D if d["fill"] == VERMELHO and 2.0 < min(_tam(d)) < 3.2 and 6.5 < max(_tam(d)) < 9.5]
    for t in T:
        if not t["t"].upper().startswith("70 LUMENS"):
            continue
        cand = [d for d in corpo if id(d) not in usados and abs(_c(d["r"])[0] - t["c"][0]) < 6 and 0 < t["c"][1] - d["r"][3] < 8]
        if not cand:
            continue
        d = min(cand, key=lambda d: t["c"][1] - d["r"][3])
        usados.add(id(d))
        h = next((_num(m.group(1)) for u in T if math.dist(u["c"], (t["c"][0], t["c"][1] + 4)) < 7
                  for m in [re.match(r"h=([\d,]+)m", u["t"])] if m), None)
        out.append({"tipo": "luminaria", "xy": _c(d["r"]), "sub": "70 lúmens", "h_rotulo": h})
    # placas: círculo com o código dentro
    circ = [d for d in D if d["tipo"] == "s" and d["cor"] == VERMELHO and d["its"] == "cccc" and 12 < _tam(d)[0] < 20 and 12 < _tam(d)[1] < 20]
    for t in T:
        if t["t"] not in PLACAS:
            continue
        cand = [d for d in circ if dentro(t["c"], d["r"]) and t["c"][1] < _c(d["r"])[1]]
        if not cand:
            continue
        d = min(cand, key=lambda d: math.dist(_c(d["r"]), t["c"]))
        tam = next((u["t"] for u in T if dentro(u["c"], d["r"]) and u["c"][1] > _c(d["r"])[1] and u is not t), "")
        out.append({"tipo": "placa", "codigo": t["t"], "xy": _c(d["r"]), "sub": PLACAS[t["t"]][0], "tamanho": tam.upper()})
    return out


def rotas(D, R):
    """Rotas de fuga: traços cheios vermelhos de ~3,1 × 2,0 pt em fila (horizontal ou vertical), interrompidos pelas
    divisas (">", direção a seguir) e terminados pela ponta de seta (saída final). O sentido sai da forma das peças de
    seta: a ponta é estreita, as costas são largas. Devolve [{"a", "b" (pt, de onde vem para onde vai), "sentido",
    "final"}]."""
    tracos, setas = [], []
    for d in D:
        if d["fill"] != VERMELHO or not dentro(_c(d["r"]), R):
            continue
        w, h = _tam(d)
        if 2.6 < max(w, h) < 3.6 and 1.6 < min(w, h) < 2.4:
            classe = "n"                          # traço da rota (direção a seguir)
        elif 5.4 < max(w, h) < 6.8 and 3.6 < min(w, h) < 4.6:
            classe = "f"                          # traço largo da saída final
        else:
            if 1.0 < max(w, h) < 14 and min(w, h) >= 1.2 and len(d["its"]) >= 3:
                setas.append(d)                   # peças da divisa e da ponta (o contorno dos traços é degenerado)
            continue
        c = _c(d["r"])
        if not any(math.dist(c, q[0]) < 0.6 for q in tracos):
            tracos.append((c, ("h" if w > h else "v") if classe == "n" else ("v" if h > w else "h"), classe))
    viz = defaultdict(set)
    for i, (a, oa, ca) in enumerate(tracos):
        for j in range(i + 1, len(tracos)):
            b, ob, cb = tracos[j]
            passo = 10.5 if ca == "n" else 18.0
            if oa == ob and ca == cb and ((oa == "h" and abs(b[1] - a[1]) < 1.2 and abs(b[0] - a[0]) < passo) or
                                          (oa == "v" and abs(b[0] - a[0]) < 1.2 and abs(b[1] - a[1]) < passo)):
                viz[i].add(j)
                viz[j].add(i)
    vistos, out = set(), []
    for i in range(len(tracos)):
        if i in vistos:
            continue
        pilha, comp = [i], []
        vistos.add(i)
        while pilha:
            k = pilha.pop()
            comp.append(k)
            for j in viz[k]:
                if j not in vistos:
                    vistos.add(j)
                    pilha.append(j)
        if len(comp) < 2:
            continue
        eixo = 0 if tracos[comp[0]][1] == "h" else 1
        outro = 1 - eixo
        meio = 1.55 if tracos[comp[0]][2] == "n" else 3.05
        cs = sorted((tracos[k][0] for k in comp), key=lambda c: c[eixo])
        a, b = list(cs[0]), list(cs[-1])
        a[eixo] -= meio
        b[eixo] += meio
        lin = sum(c[outro] for c in cs) / len(cs)
        larg_max = 3.2 if tracos[comp[0]][2] == "n" else 6.0
        pcs = [d for d in setas if abs(_c(d["r"])[outro] - lin) < larg_max and a[eixo] - 14 <= _c(d["r"])[eixo] <= b[eixo] + 14]
        sentido, final = 0, tracos[comp[0]][2] == "f"
        if pcs:
            ps = [p for d in pcs for p in d["pts"]]
            lo, hi = min(p[eixo] for p in ps), max(p[eixo] for p in ps)
            larg = lambda v: max(p[outro] for p in ps if abs(p[eixo] - v) < 0.4) - min(p[outro] for p in ps if abs(p[eixo] - v) < 0.4)
            l_lo, l_hi = larg(lo), larg(hi)
            if abs(l_lo - l_hi) > 0.5:
                sentido = 1 if l_hi < l_lo else -1
            if final:                             # a ponta de seta da saída final prolonga a rota
                if sentido >= 0:
                    b[eixo] = max([b[eixo]] + [d["r"][2 + eixo] for d in pcs])
                else:
                    a[eixo] = min([a[eixo]] + [d["r"][eixo] for d in pcs])
        if sentido < 0:
            a, b = b, a
        out.append({"a": tuple(a), "b": tuple(b), "sentido": sentido, "final": final, "tracos": len(comp)})
    return out


# ----------------------------------------------------------------------------------------------
# Legenda, notas e quadros
# ----------------------------------------------------------------------------------------------
def ler_legenda(tx, D=()):
    """{item: quantidade} da legenda: códigos das placas (texto no círculo); extintor e luminária pelo símbolo desenhado
    na linha (a descrição dessas linhas está em curvas, não em texto)."""
    tit = next((t for t in tx if t["t"] == "LEGENDA" and t["size"] > 15), None)
    if not tit:
        return {}
    nums = [t for t in tx if re.fullmatch(r"\d+", t["t"]) and t["size"] > 15 and t["c"][1] > tit["c"][1] and abs(t["c"][0] - (tit["c"][0] - 275)) < 30]
    out = {}
    for n in nums:
        linha = [t for t in tx if abs(t["c"][1] - n["c"][1]) < 14 and n["c"][0] < t["c"][0] < n["c"][0] + 700 and t is not n]
        cod = next((t["t"] for t in linha if t["t"] in PLACAS), None)
        if cod:
            out[cod] = int(n["t"])
        elif any(t["t"].upper().startswith("70 LUMENS") for t in linha):
            out["luminaria"] = int(n["t"])
        elif any(d["tipo"] == "s" and d["cor"] == VERMELHO and d["its"] == "lll" and abs(_c(d["r"])[1] - n["c"][1]) < 14
                 and n["c"][0] < _c(d["r"])[0] < n["c"][0] + 150 for d in D):
            out["extintor"] = int(n["t"])
    return out


def ler_notas(tx):
    """Regras das notas (texto corrido da coluna de notas) e quadros: valores numéricos com o trecho de origem."""
    corpo = " ".join(t["t"] for t in sorted(tx, key=lambda t: (round(t["o"][1], 0), t["o"][0])) if t["size"] < 10)
    corpo = re.sub(r"\s+", " ", corpo)
    regras = {}

    def pega(chave, rx, f=_num):
        m = re.search(rx, corpo, re.I)
        if m:
            regras[chave] = {"valor": f(m.group(1)), "fonte": m.group(0)[:160]}
    pega("ext_alca_m", r"ALTURA MÁXIMA DE ([\d,]+) ?M DO PISO ATÉ A ALÇA")
    pega("ext_piso_min_m", r"NO MÍNIMO (\d+) ?CM DO PISO", lambda s: _num(s) / 100)
    pega("ext_porta_max_m", r"NÃO PODERÁ DISTAR MAIS DE (\d+) ?M DA PORTA")
    pega("ext_dist_max_m", r"6 ?KG A CADA (\d+) ?M")
    pega("lum_dist_max_m", r"ACLARAMENTO DEVE SER DE (\d+) ?M")
    pega("lum_lumens", r"POTÊNCIA MÍNIMA DE (\d+) L[ÚU]MENS")
    pega("lum_autonomia_h", r"AUTON[ÔO]MIA DE (\d+) HORAS")
    pega("lum_parede_m", r"QUANDO NA PAREDE SERÁ A UMA ALTURA DE ([\d,]+) ?M")
    pega("sin_equip_base_m", r"COMBATE A INCÊNDIOS DEVE ESTAR A UMA ALTURA DE ([\d,]+) ?M")
    pega("sin_verga_max_m", r"NO MÁXIMO A ([\d,]+) ?M DA VERGA")
    pega("sin_porta_base_m", r"CENTRALIZADA A UMA ALTURA DE ([\d,]+) ?M")
    pega("sin_orient_max_m", r"SEJA DE, NO MÁXIMO, (\d+) ?M")
    pega("gc_interno_m", r"NO MÍNIMO, DE ([\d,]+) ?M AO LONGO DOS PATAMARES")
    pega("gc_externo_m", r"EXTERNAS ([\d,]+) ?M")
    m = re.search(r"ENTRE (\d+) ?CM E (\d+) ?CM", corpo)
    if m:
        regras["corr_min_m"] = {"valor": int(m.group(1)) / 100, "fonte": m.group(0)}
        regras["corr_max_m"] = {"valor": int(m.group(2)) / 100, "fonte": m.group(0)}
    for k, v in PADRAO.items():
        regras.setdefault(k, {"valor": v, "fonte": "premissa (nota não encontrada)"})
    # quadros
    q = {}
    m = re.search(r"\b(A-\d)\b", corpo)
    q["divisao"] = m.group(1) if m else None
    m = re.search(r"(\d+) ?MJ/M²", corpo, re.I)
    q["carga_mj_m2"] = int(m.group(1)) if m else None
    q["risco"] = "baixo" if re.search(r"\bBAIXO\b", corpo) else ("médio" if re.search(r"\bMÉDIO\b", corpo) else None)
    m = re.search(r"Área = ([\d.,]+) ?m²", corpo)
    q["area_m2"] = _num(m.group(1)) if m else None
    m = re.search(r"Altura: ([\d,]+) ?m", corpo)
    q["altura_m"] = _num(m.group(1)) if m else None
    m = re.search(r"composto por (\d+) apartamentos .*? em (\d+) pavimentos", corpo)
    if m:
        q["apartamentos"], q["pavimentos"] = int(m.group(1)), int(m.group(2))
    m = re.search(r"Possui (\d+) saídas de emergência", corpo)
    q["saidas"] = int(m.group(1)) if m else None
    m = re.search(r"DISTÂNCIA MÁXIMA A SER PERCORRIDA .*? (\d+) ?m\b", corpo)
    q["dist_max_percorrer_m"] = int(m.group(1)) if m else None
    q["medidas"] = [x.strip(" .") for x in re.findall(r"\.(Extintores de Incêndio|Saída de Emergência|Iluminação de Emergência|Sinalização de Emergência)", corpo)]
    q["endereco"] = (re.search(r"Local: (.+?) Uso, divisão", corpo) or [None, None])[1]
    return regras, q


def ler_quadro_saidas(tx):
    """Dimensionamento das saídas: {ACESSOS: 1.2, ESCADAS: 1.2, RAMPAS: 1.2, PORTAS: 0.8, DESCARGAS: 1.2}."""
    out = {}
    for cab in ("ACESSOS", "ESCADAS", "RAMPAS", "PORTAS", "DESCARGAS"):
        h = next((t for t in tx if t["t"] == cab), None)
        if not h:
            continue
        v = next((t for t in tx if t["t"].startswith("L =") and abs(t["c"][0] - h["c"][0]) < 15 and 0 < t["c"][1] - h["c"][1] < 40), None)
        if v:
            out[cab] = _num(re.search(r"([\d,]+)", v["t"]).group(1))
    return out


def ler_areas(tx):
    """Quadro de áreas: {SUBSOLO: m², TÉRREO: m², PAVIMENTO-TIPO (5x): m², TOTAL: m²}."""
    out = {}
    for cab in ("SUBSOLO", "TÉRREO", "PAVIMENTO-TIPO (5x)", "TOTAL"):
        h = next((t for t in tx if t["t"] == cab), None)
        if not h:
            continue
        v = next((t for t in tx if re.fullmatch(r"[\d.,]+m²", t["t"]) and abs(t["c"][0] - h["c"][0]) < 30 and 0 < t["c"][1] - h["c"][1] < 30), None)
        if v:
            out[cab] = _num(v["t"].replace("m²", ""))
    return out


# ----------------------------------------------------------------------------------------------
# Plantas → modelo
# ----------------------------------------------------------------------------------------------
def _candidatos(rh, rv, hh, hv, s, tx0, ty0, m, k=4):
    """Translações alternativas com a escala s: os picos de votação em x e em y (a até 4 m da achada)."""
    import numpy as np

    def picos(r, h):
        rr = np.array([c for c, *_ in r]); rw = np.array([L for *_, L in r])
        hc = np.array([c for c, *_ in h]); hw = np.array([L for *_, L in h])
        if not len(rr) or not len(hc):
            return []
        t = (rr[:, None] - s * hc[None, :]).ravel()
        w = np.minimum(rw[:, None], hw[None, :]).ravel()
        b = np.round(t / 0.5).astype(np.int64)
        u, inv = np.unique(b, return_inverse=True)
        acc = np.bincount(inv, weights=w)
        out = []
        for i in np.argsort(-acc):
            v = u[i] * 0.5
            if all(abs(v - o) > 0.3 / m for o in out):
                out.append(v)
            if len(out) >= k:
                break
        return out
    xs = [tx0] + [v for v in picos(rv, hv) if abs(v - tx0) * m < 4.0]
    ys = [ty0] + [v for v in picos(rh, hh) if abs(v - ty0) * m < 4.0]
    return [(x, y) for x in xs for y in ys]


def _coerencia(itens, dados, va, s, tx, ty):
    """Pontos de coerência de uma translação: S19 na porta hall × escada (10), P4 junto à porta do elevador (5),
    cada luminária ou extintor dentro de um ambiente (1)."""
    from shapely.geometry import Point, Polygon, box
    m = va["m_por_pt"]
    cv = lambda p: (s * p[0] + tx, s * p[1] + ty)
    ambs = [Polygon(a["poligono"]).buffer(0) for a in dados["ambientes"] if a["vista"] == va["id"] and a["poligono"]]
    portas = [(box(*x["retangulo"]), x) for x in dados["vaos"] if x["vista"] == va["id"] and x["tipo"] == "porta"]
    nota = 0.0
    s19 = [cv(i["xy"]) for i in itens if i["tipo"] == "placa" and i["codigo"] == "S19"]
    if s19:
        c = Point(sum(p[0] for p in s19) / len(s19), sum(p[1] for p in s19) / len(s19))
        d = min((r.distance(c) * m for r, x in portas if any("Escada" in a for a in x.get("ambientes") or [])), default=99)
        nota += 10 if d < 0.5 else (5 if d < 1.0 else 0)
    for i in itens:
        if i["tipo"] == "placa" and i["codigo"] == "P4":
            d = min((r.distance(Point(cv(i["xy"]))) * m for r, x in portas if x.get("elevador") or "Elevador" in (x.get("ambientes") or [])), default=99)
            nota += 5 if d < 1.0 else 0
        elif i["tipo"] in ("luminaria", "extintor"):
            P = Point(cv(i["xy"]))
            nota += any(a.contains(P) for a in ambs)
    return nota


def ler_plantas(pg, dados, log=print):
    import numpy as np
    from .hidraulica import linhas_finas, _linhas_eixo, linhas_paredes_modelo, registrar
    tx, D = textos(pg), _desenhos(pg)
    out = []
    regs = regioes(pg, tx)
    # todas as plantas da folha estão na mesma escala: a com mais linhas de parede casadas (pavimento-tipo) fixa a
    # escala; nas outras (subsolo: pouca parede e muita hachura) só a translação é procurada, perto dessa escala
    lin = {}
    for tit, R in regs:
        va = next(v for v in dados["vistas"] if v["titulo"] == REGISTRO[tit])
        lin[tit] = (va, linhas_paredes_modelo(dados, va["id"]), _linhas_eixo(linhas_finas(pg, R)))
    ref = max(regs, key=lambda x: len(lin[x[0]][2][0]) + len(lin[x[0]][2][1]))[0]
    va, (rh, rv), (hh, hv) = lin[ref]
    s_ref = registrar(rh, rv, hh, hv, escalas=np.arange(1.45, 1.55, 0.0002))[0]
    for tit, R in regs:
        va, (rh, rv), (hh, hv) = lin[tit]
        # a translação vem do núcleo (elevador, hall e escada), igual em todos os andares; o resto da planta (garagem,
        # muros, hachura de piso) varia de um andar para outro e engana a votação
        el = next((t for t in tx if t["t"] == "ELEVADOR" and dentro(t["c"], R)), None)
        if el:
            from shapely.geometry import Polygon
            elv = next(a for a in dados["ambientes"] if a["vista"] == va["id"] and a["nome"] == "Elevador" and a["poligono"])
            ce = Polygon(elv["poligono"]).centroid
            raio_m = 6.0
            rm, rf = raio_m / va["m_por_pt"], raio_m / (va["m_por_pt"] * s_ref)
            perto = lambda L, c, r, o: [x for x in L if abs((x[0]) - (c[0] if o == "v" else c[1])) < r and
                                         min(x[2], (c[1] if o == "v" else c[0]) + r) - max(x[1], (c[1] if o == "v" else c[0]) - r) > 0]
            rh_, rv_ = perto(rh, (ce.x, ce.y), rm, "h"), perto(rv, (ce.x, ce.y), rm, "v")
            hh_, hv_ = perto(hh, el["c"], rf, "h"), perto(hv, el["c"], rf, "v")
            s, txx, tyy, info = registrar(rh_, rv_, hh_, hv_, escalas=np.arange(s_ref - 0.0006, s_ref + 0.0007, 0.0001))
        else:
            s, txx, tyy, info = registrar(rh, rv, hh, hv, escalas=np.arange(s_ref - 0.0006, s_ref + 0.0007, 0.0001))
        # o núcleo é simétrico (hall e escada com a mesma largura): a votação pode casar a face de baixo de uma parede
        # com a de cima de outra. Entre as translações mais votadas, fica a que dá sentido às peças: placas S19 na
        # porta hall × escada, P4 junto à porta do elevador, luminárias e extintores dentro dos ambientes.
        T = [t for t in tx if dentro(t["c"], R)]
        Dr = [d for d in D if dentro(_c(d["r"]), R)]
        itens0 = simbolos(Dr, T)
        cand = _candidatos(rh, rv, hh, hv, s, txx, tyy, va["m_por_pt"])
        notas = [(_coerencia(itens0, dados, va, s, cx_, cy_), cx_, cy_) for cx_, cy_ in cand]
        melhor = max(notas, key=lambda x: x[0])
        if melhor[0] > notas[0][0]:
            log(f"    {tit}: translação trocada pela coerência das peças ({notas[0][0]:.0f} -> {melhor[0]:.0f} pontos; "
                f"{(melhor[1] - txx) * va['m_por_pt']:+.2f}, {(melhor[2] - tyy) * va['m_por_pt']:+.2f} m)")
            txx, tyy = melhor[1], melhor[2]
            info = {**info, "rms_pt": None, "pares": info["pares"]}
        cv = conv_modelo(dados, va["id"])
        para_m = lambda p: [float(v) for v in cv((s * p[0] + txx, s * p[1] + tyy))]
        itens = itens0
        for it in itens:
            it["xy"] = para_m(it["xy"])
        rts = rotas(Dr, R)
        for r in rts:
            r["a"], r["b"] = para_m(r["a"]), para_m(r["b"])
        rms = round(info["rms_pt"] * va["m_por_pt"] * 1000, 1) if info["rms_pt"] else None
        log(f"  planta {tit} (pág. {pg.number + 1}) -> {va['titulo']}: escala {s:.5f}, erro {rms} mm, {info['pares']} linhas casadas; "
            f"{Counter(i['tipo'] for i in itens)}, {len(rts)} trechos de rota")
        out.append({"titulo": tit, "pavimentos": TITULOS[tit], "pagina": pg.number + 1, "vista_registro": va["id"],
                    "escala": round(s, 5), "rms_mm": rms, "pares": info["pares"], "itens": itens, "rotas": rts})
    return out


# ----------------------------------------------------------------------------------------------
# Peças no modelo: parede, teto ou piso; altura; porta corta-fogo
# ----------------------------------------------------------------------------------------------
def _cv_inv(dados, vista):
    """Modelo (m, origem no centro do elevador) → coordenadas da vista (pt do PDF arquitetônico)."""
    from shapely.geometry import Polygon
    v = next(x for x in dados["vistas"] if x["id"] == vista)
    el = next(a for a in dados["ambientes"] if a["vista"] == vista and a["nome"] == "Elevador" and a["poligono"])
    c, m = Polygon(el["poligono"]).centroid, v["m_por_pt"]
    return lambda p: (p[0] / m + c.x, p[1] / m + c.y)


class _Planta:
    """Paredes, portas e ambientes de um pavimento, em metros do modelo."""

    def __init__(self, dados, pav):
        from shapely.geometry import Polygon, LineString, box
        self.v = next(x for x in dados["vistas"] if x["titulo"] == pav)
        vid, m = self.v["id"], self.v["m_por_pt"]
        cv = conv_modelo(dados, vid)
        self.pd = dados["premissas"]["pe_direito_m"].get(pav, 2.6)
        self.paredes = []
        for p in dados["paredes"]:
            if p["vista"] != vid:
                continue
            a, b = cv(p["eixo"][:2]), cv(p["eixo"][2:])
            t = p["espessura_m"] / 2
            self.paredes.append((p["id"], LineString([a, b]).buffer(t, cap_style="flat"), p["o"], p["espessura_m"]))
        for i, mu in enumerate(dados.get("muros_inclinados", [])):
            if mu["vista"] == vid:
                a, b = cv(mu["eixo"][:2]), cv(mu["eixo"][2:])
                self.paredes.append((f"muro{i}", LineString([a, b]).buffer(mu["espessura_m"] / 2, cap_style="flat"), "i", mu["espessura_m"]))
        self.portas = []
        for k, x in enumerate(dados["vaos"]):
            if x["vista"] != vid or x["tipo"] != "porta":
                continue
            x0, y0 = cv(x["retangulo"][:2])
            x1, y1 = cv(x["retangulo"][2:])
            r = box(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))
            o = "h" if (r.bounds[2] - r.bounds[0]) >= (r.bounds[3] - r.bounds[1]) else "v"   # o vão corre ao longo da parede
            self.portas.append({"k": k, "id": x["id"], "rect": r, "o": o, "larg": x["largura_m"], "alt": x.get("altura_m") or 2.10,
                                "ambs": x.get("ambientes") or [], "elevador": bool(x.get("elevador")) or "Elevador" in (x.get("ambientes") or [])})
        self.ambs = [(a["nome"], a.get("unidade"), Polygon([cv(q) for q in a["poligono"]]).buffer(0))
                     for a in dados["ambientes"] if a["vista"] == vid and a["poligono"]]
        de_unidade = {n for n, u, _ in self.ambs if u}
        for pt in self.portas:
            pt["comum"] = not any(a in de_unidade for a in pt["ambs"])       # porta da rota de fuga (áreas comuns)

    def ambiente(self, xy):
        from shapely.geometry import Point
        P = Point(xy)
        dentro_ = [(n, u) for n, u, pol in self.ambs if pol.contains(P)]
        if dentro_:
            return dentro_[0]
        return min(((pol.distance(P), n, u) for n, u, pol in self.ambs), default=(0, None, None))[1:]

    def _faces(self):
        """Faces das paredes (só as compridas, paralelas ao eixo), com os vãos de porta descontados: [(linha, normal, id, esp)]."""
        if hasattr(self, "_fc"):
            return self._fc
        from shapely.geometry import LineString
        from shapely.ops import unary_union
        portas = unary_union([p["rect"].buffer(0.02) for p in self.portas]) if self.portas else None
        fc = []
        for pid, pol, o, esp in self.paredes:
            pecas = pol.difference(portas) if portas is not None else pol
            for g in getattr(pecas, "geoms", [pecas]):
                if g.is_empty or g.geom_type != "Polygon":
                    continue
                cs = list(g.exterior.coords)
                cx, cy = g.centroid.x, g.centroid.y
                for a, b in zip(cs[:-1], cs[1:]):
                    L = math.dist(a, b)
                    if L < 0.05:
                        continue
                    ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                    if o == "h" and abs(uy) > 0.2 or o == "v" and abs(ux) > 0.2:
                        continue                          # topo da parede ou lado do vão (ombreira)
                    if o == "i" and L < esp * 1.5:
                        continue
                    nx, ny = -uy, ux
                    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                    if (mx - cx) * nx + (my - cy) * ny < 0:
                        nx, ny = -nx, -ny
                    fc.append((LineString([a, b]), (nx, ny), pid, esp))
        self._fc = fc
        return fc

    def face(self, xy, lim=1.5):
        """Ponto da face de parede mais próxima (fora dos vãos de porta), normal para fora da parede e distância (m)."""
        from shapely.geometry import Point
        P = Point(xy)
        best = None
        for ln, n, pid, esp in self._faces():
            d = ln.distance(P)
            if best is None or d < best[0]:
                best = (d, ln, n, pid, esp)
        if best is None or best[0] > lim:
            return None
        d, ln, n, pid, esp = best
        q = ln.interpolate(ln.project(P))
        lado = (P.x - q.x) * n[0] + (P.y - q.y) * n[1]
        return {"q": (q.x, q.y), "n": n, "d": round(d if lado >= 0 else -d, 3), "parede": pid, "esp": esp}

    def porta_perto(self, xy, lim=1.5, filtro=None):
        from shapely.geometry import Point
        P = Point(xy)
        c = [(pt["rect"].distance(P), pt) for pt in self.portas if not filtro or filtro(pt)]
        c = [x for x in c if x[0] <= lim]
        return min(c, key=lambda x: x[0])[1] if c else None


def _ang(n):
    """Ângulo (rad) da normal no plano do modelo (x, y)."""
    return round(math.atan2(n[1], n[0]), 4)


def posicionar(plantas, dados, regras):
    """Peças 3D por pavimento: {pav: [peça]}; peça = {tipo, cod, xy (m), h (centro, m acima do piso), dim [l, a, p],
    ang (normal da face, rad), montagem, ambiente, nota}. Também a porta corta-fogo de cada pavimento e as rotas."""
    R = {k: v["valor"] for k, v in regras.items()}
    out, pcfs, avisos = {}, {}, []
    for pl in plantas:
        for pav in pl["pavimentos"]:
            A = _Planta(dados, pav)
            pecas = []
            exts = []
            # porta corta-fogo: a porta hall × escada onde estão as placas S19
            s19 = [it for it in pl["itens"] if it["tipo"] == "placa" and it["codigo"] == "S19"]
            pcf = None
            if s19:
                mx = (sum(i["xy"][0] for i in s19) / len(s19), sum(i["xy"][1] for i in s19) / len(s19))
                pcf = A.porta_perto(mx, 2.0, lambda p: any("Escada" in a for a in p["ambs"])) or A.porta_perto(mx, 1.5)
            if pcf:
                c = pcf["rect"].centroid
                b = pcf["rect"].bounds
                pcfs[pav] = {"xy": [round(c.x, 3), round(c.y, 3)], "larg": pcf["larg"], "alt": pcf["alt"], "o": pcf["o"],
                             "ambientes": pcf["ambs"], "vao": pcf["id"], "esp": round(min(b[2] - b[0], b[3] - b[1]), 3)}
                pecas.append({"tipo": "pcf", "cod": "PCF", "xy": pcfs[pav]["xy"], "h": round(pcf["alt"] / 2, 3),
                              "dim": [pcf["larg"], pcf["alt"], 0.05], "ang": 0.0 if pcf["o"] == "v" else round(math.pi / 2, 4),
                              "montagem": "porta", "ambiente": " × ".join(pcf["ambs"]), "nota": "porta corta-fogo (S19 nas duas faces)"})
            elif s19:
                avisos.append(f"{pav}: placas S19 sem porta da arquitetura por perto")
            # extintores
            for it in pl["itens"]:
                if it["tipo"] != "extintor":
                    continue
                f = A.face(it["xy"], 1.2)
                amb = A.ambiente(it["xy"])[0]
                dc, hc = EXT_CORPO
                hcorpo = R["ext_alca_m"] - 0.05 - hc / 2
                if f:
                    p = (f["q"][0] + f["n"][0] * (dc / 2 + 0.05), f["q"][1] + f["n"][1] * (dc / 2 + 0.05))
                    e = {"tipo": "extintor", "cod": "PQS ABC 6 kg", "xy": [round(p[0], 3), round(p[1], 3)], "h": round(hcorpo, 3),
                         "dim": [dc, hc, dc], "ang": _ang(f["n"]), "montagem": "parede", "ambiente": amb, "parede": f["parede"],
                         "dist_parede_m": f["d"], "abrigo": it["abrigo"], "rotulo": it["sub"],
                         "nota": f"alça a {_f(R['ext_alca_m'])} m do piso; fundo a {_f(hcorpo - hc / 2)} m" + (" — em abrigo metálico" if it["abrigo"] else "")}
                else:
                    e = {"tipo": "extintor", "cod": "PQS ABC 6 kg", "xy": [round(v, 3) for v in it["xy"]], "h": round(0.20 + hc / 2, 3),
                         "dim": [dc, hc, dc], "ang": 0.0, "montagem": "suporte de piso", "ambiente": amb, "abrigo": it["abrigo"],
                         "rotulo": it["sub"], "nota": "sem parede a menos de 1,2 m: suporte de piso"}
                pecas.append(e)
                exts.append((e, f))
                if it["abrigo"] and f:
                    aw, ah, ap = ABRIGO
                    pa = (f["q"][0] + f["n"][0] * ap / 2, f["q"][1] + f["n"][1] * ap / 2)
                    pecas.append({"tipo": "abrigo", "cod": "abrigo metálico", "xy": [round(pa[0], 3), round(pa[1], 3)],
                                  "h": round(hcorpo + 0.02, 3), "dim": [aw, ah, ap], "ang": _ang(f["n"]), "montagem": "parede",
                                  "ambiente": amb, "nota": "abrigo metálico de sobrepor do extintor"})
            # luminárias
            for it in pl["itens"]:
                if it["tipo"] != "luminaria":
                    continue
                f = A.face(it["xy"], 1.5)
                amb = A.ambiente(it["xy"])[0]
                hr = it.get("h_rotulo") or R["lum_parede_m"]
                if f and f["d"] < 0.45:
                    hh = min(hr, A.pd - 0.05)
                    p = (f["q"][0] + f["n"][0] * 0.04, f["q"][1] + f["n"][1] * 0.04)
                    pecas.append({"tipo": "luminaria", "cod": "70 lm", "xy": [round(p[0], 3), round(p[1], 3)], "h": round(hh, 3),
                                  "dim": [0.30, 0.07, 0.06], "ang": _ang(f["n"]), "montagem": "parede", "ambiente": amb,
                                  "h_rotulo": it.get("h_rotulo"), "nota": f"parede, centro a {_f(hh)} m (rótulo h={_f(hr)} m)"})
                else:
                    pecas.append({"tipo": "luminaria", "cod": "70 lm", "xy": [round(v, 3) for v in it["xy"]], "h": round(A.pd - 0.035, 3),
                                  "dim": [0.30, 0.06, 0.07], "ang": 0.0, "montagem": "teto", "ambiente": amb, "h_rotulo": it.get("h_rotulo"),
                                  "nota": f"no meio do ambiente: no teto ({_f(A.pd)} m); rótulo h={_f(hr)} m"})
            # placas
            for it in pl["itens"]:
                if it["tipo"] != "placa":
                    continue
                cod = it["codigo"]
                nome, (lw, lh), onde, cor = PLACAS[cod]
                amb = A.ambiente(it["xy"])[0]
                base = {"tipo": "placa", "cod": cod, "cor": cor, "ambiente": amb, "nome": nome, "tamanho": it.get("tamanho")}
                if onde == "piso":
                    e, f = min(exts, key=lambda x: math.dist(x[0]["xy"], it["xy"])) if exts else (None, None)
                    if e and f and math.dist(e["xy"], it["xy"]) < 1.5:
                        p = (f["q"][0] + f["n"][0] * lw / 2, f["q"][1] + f["n"][1] * lw / 2)
                        pecas.append({**base, "xy": [round(p[0], 3), round(p[1], 3)], "h": 0.002, "dim": [lw, lh, 0.004],
                                      "ang": _ang(f["n"]), "montagem": "piso", "nota": "quadrado de 1 × 1 m no piso, em frente ao extintor"})
                    else:
                        pecas.append({**base, "xy": [round(v, 3) for v in it["xy"]], "h": 0.002, "dim": [lw, lh, 0.004], "ang": 0.0,
                                      "montagem": "piso", "nota": "sem extintor por perto"})
                    continue
                if onde == "extintor" and exts:
                    e, f = min(exts, key=lambda x: math.dist(x[0]["xy"], it["xy"]))
                    if f and math.dist(e["xy"], it["xy"]) < 1.5:
                        p = (f["q"][0] + f["n"][0] * 0.01, f["q"][1] + f["n"][1] * 0.01)
                        hb = R["sin_equip_base_m"]
                        pecas.append({**base, "xy": [round(p[0], 3), round(p[1], 3)], "h": round(hb + lh / 2, 3), "dim": [lw, lh, 0.003],
                                      "ang": _ang(f["n"]), "montagem": "parede", "nota": f"acima do extintor, base a {_f(hb)} m"})
                        continue
                porta = None
                if onde == "saida":                   # placa de saída: só em porta da rota (áreas comuns), nunca na do elevador
                    porta = A.porta_perto(it["xy"], 1.3, lambda p: not p["elevador"] and p["comum"])
                elif onde == "pcf" and pcf:
                    porta = pcf
                if porta:
                    c = porta["rect"].centroid
                    # lado da porta onde está o símbolo
                    if porta["o"] == "h":
                        n = (0.0, 1.0 if it["xy"][1] > c.y else -1.0)
                        meia = (porta["rect"].bounds[3] - porta["rect"].bounds[1]) / 2
                    else:
                        n = (1.0 if it["xy"][0] > c.x else -1.0, 0.0)
                        meia = (porta["rect"].bounds[2] - porta["rect"].bounds[0]) / 2
                    p = (c.x + n[0] * (meia + 0.005), c.y + n[1] * (meia + 0.005))
                    if onde == "pcf":
                        hb = R["sin_porta_base_m"]
                        txt = f"na folha da porta corta-fogo, base a {_f(hb)} m"
                    else:
                        hb = porta["alt"] + min(0.05, R["sin_verga_max_m"])
                        txt = f"acima da porta ({_f(porta['larg'])} × {_f(porta['alt'])} m), base a {_f(hb)} m"
                    pecas.append({**base, "xy": [round(p[0], 3), round(p[1], 3)], "h": round(hb + lh / 2, 3), "dim": [lw, lh, 0.003],
                                  "ang": _ang(n), "montagem": "porta" if onde == "pcf" else "parede", "porta": porta["id"], "nota": txt})
                    continue
                f = A.face(it["xy"], 2.0)
                if cod == "P4":
                    el = A.porta_perto(it["xy"], 2.5, lambda p: p["elevador"])
                    if el:
                        txt = "ao lado da porta do elevador"
                    else:
                        txt = "sem porta de elevador por perto"
                else:
                    txt = ""
                hb = R["sin_equip_base_m"]
                if f:
                    p = (f["q"][0] + f["n"][0] * 0.01, f["q"][1] + f["n"][1] * 0.01)
                    pecas.append({**base, "xy": [round(p[0], 3), round(p[1], 3)], "h": round(hb + lh / 2, 3), "dim": [lw, lh, 0.003],
                                  "ang": _ang(f["n"]), "montagem": "parede", "nota": (txt + "; " if txt else "") + f"base a {_f(hb)} m"})
                else:
                    avisos.append(f"{pav}: placa {cod} sem parede a menos de 2 m")
                    pecas.append({**base, "xy": [round(v, 3) for v in it["xy"]], "h": round(hb + lh / 2, 3), "dim": [lw, lh, 0.003],
                                  "ang": 0.0, "montagem": "sem parede", "nota": "sem parede a menos de 2 m"})
            # rotas de fuga (no piso)
            for r in pl["rotas"]:
                a, b = r["a"], r["b"]
                if r["final"] and not r["sentido"] and math.hypot(*a) > math.hypot(*b):
                    a, b = b, a                                   # saída final sem divisa legível: aponta para fora do prédio
                pecas.append({"tipo": "rota", "cod": "saída final" if r["final"] else "direção a seguir", "a": [round(v, 3) for v in a],
                              "b": [round(v, 3) for v in b], "h": 0.004, "sentido_lido": bool(r["sentido"]), "ambiente": A.ambiente(a)[0]})
            out[pav] = pecas
    return out, pcfs, avisos


# ----------------------------------------------------------------------------------------------
# Distâncias percorridas (grade de 10 cm sobre as áreas comuns, portas abertas)
# ----------------------------------------------------------------------------------------------
NAO_COBRE = ("Elevador", "Escada")              # ambientes fora da área a proteger por extintor/placa


def _grade(A, inclui=lambda nome, uni: not uni and not any(k in nome for k in NAO_COBRE), passo=0.10):
    """Máscara das áreas comuns do pavimento (+ portas entre elas) e conversões ponto ↔ célula."""
    import numpy as np
    from shapely.geometry import Point
    from shapely.ops import unary_union
    from skimage.draw import polygon as fill_poly
    alvo = unary_union([pol for n, u, pol in A.ambs if inclui(n, u)])
    if alvo.is_empty:
        return None
    portas = unary_union([p["rect"].buffer(0.06) for p in A.portas if p["comum"] and not p["elevador"]]) if A.portas else None
    passa = alvo.union(portas.intersection(alvo.buffer(0.4))) if portas is not None else alvo
    x0, y0, x1, y1 = passa.bounds
    W, H = int((x1 - x0) / passo) + 3, int((y1 - y0) / passo) + 3
    mask, mask_alvo = np.zeros((H, W), bool), np.zeros((H, W), bool)
    for geom, mk in ((passa, mask), (alvo, mask_alvo)):
        for g in getattr(geom, "geoms", [geom]):
            if g.geom_type != "Polygon":
                continue
            xs, ys = g.exterior.xy
            rr, cc = fill_poly([(y - y0) / passo + 1 for y in ys], [(x - x0) / passo + 1 for x in xs], mk.shape)
            mk[rr, cc] = True
            for f in g.interiors:
                xs, ys = f.xy
                rr, cc = fill_poly([(y - y0) / passo + 1 for y in ys], [(x - x0) / passo + 1 for x in xs], mk.shape)
                mk[rr, cc] = False
    cel = lambda p: (int(round((p[1] - y0) / passo + 1)), int(round((p[0] - x0) / passo + 1)))
    pto = lambda rc: (x0 + (rc[1] - 1) * passo, y0 + (rc[0] - 1) * passo)
    return {"mask": mask, "alvo": mask_alvo, "cel": cel, "pto": pto, "passo": passo}


def _geodesica(G, fontes):
    """Distância percorrida (m) de cada célula até a fonte mais próxima, desviando de paredes."""
    import numpy as np
    from skimage.graph import MCP_Geometric
    mask = G["mask"]
    custo = np.where(mask, 1.0, np.inf)
    ini = []
    for p in fontes:
        r, c = G["cel"](p)
        if not (0 <= r < mask.shape[0] and 0 <= c < mask.shape[1]):
            continue
        if not mask[r, c]:                             # peça na parede: a célula livre mais perto
            rr, cc = np.nonzero(mask[max(0, r - 8):r + 9, max(0, c - 8):c + 9])
            if not len(rr):
                continue
            k = int(np.argmin((rr + max(0, r - 8) - r) ** 2 + (cc + max(0, c - 8) - c) ** 2))
            r, c = rr[k] + max(0, r - 8), cc[k] + max(0, c - 8)
        ini.append((r, c))
    if not ini:
        return None
    dist, _ = MCP_Geometric(custo).find_costs(ini)
    return dist * G["passo"]


# ----------------------------------------------------------------------------------------------
# Conferência
# ----------------------------------------------------------------------------------------------
def _f(v, n=2):
    return f"{v:.{n}f}".replace(".", ",")


def conferir(inc, dados):
    """[(grupo, item, resultado, ok)] do projeto de incêndio: legenda × plantas, regras das notas no modelo,
    arquitetura, elétrica e enquadramento."""
    import numpy as np
    out = []
    G_ = "Incêndio"
    R = {k: v["valor"] for k, v in inc["regras"].items()}
    pec = inc["pecas"]
    pavs = [p for p in ["Sub-Solo", "Pavimento Térreo"] + TIPO if p in pec]
    # --- legenda × plantas
    cont = Counter()
    for pav in pavs:
        for p in pec[pav]:
            if p["tipo"] in ("extintor", "luminaria"):
                cont[p["tipo"]] += 1
            elif p["tipo"] == "placa":
                cont[p["cod"]] += 1
    nomes = {"extintor": "Extintores PQS ABC 6 kg", "luminaria": "Luminárias de emergência 70 lm", **{k: f"Placa {k} ({v[0]})" for k, v in PLACAS.items()}}
    for k, q in inc["legenda"].items():
        n = cont.get(k, 0)
        por = ", ".join(f"{pav.replace('Pavimento ', '').replace('ºPavimento', 'º')} {sum(1 for p in pec[pav] if (p['tipo'] == k or p.get('cod') == k))}"
                        for pav in pavs if any((p["tipo"] == k or p.get("cod") == k) for p in pec[pav]))
        out.append((G_, f"{nomes.get(k, k)}: legenda × plantas", f"legenda {q} · plantas {n} ({por})", q == n))
    # --- extintores
    sem = [pav for pav in pavs if not any(p["tipo"] == "extintor" for p in pec[pav])]
    out.append((G_, "Extintor em todos os pavimentos", "todos têm" if not sem else "sem extintor: " + ", ".join(sem), not sem))
    na_esc = [f"{pav}" for pav in pavs for p in pec[pav] if p["tipo"] == "extintor" and "Escada" in (p.get("ambiente") or "")]
    out.append((G_, "Extintor fora da escada enclausurada (nota)", "nenhum dentro da escada" if not na_esc else "na escada: " + ", ".join(na_esc), not na_esc))
    alt = [p for pav in pavs for p in pec[pav] if p["tipo"] == "extintor"]
    piso = [p for p in alt if p["montagem"] != "parede"]
    out.append((G_, f"Extintor na parede, alça a até {_f(R['ext_alca_m'])} m e fundo a {_f(R['ext_piso_min_m'])} m ou mais (nota)",
                f"{len(alt) - len(piso)} de {len(alt)} na parede (alça {_f(R['ext_alca_m'])} m, fundo {_f(R['ext_alca_m'] - 0.05 - EXT_CORPO[1])} m)"
                + (f"; sem parede a menos de 1,2 m: {', '.join(p['ambiente'] or '?' for p in piso)}" if piso else ""), not piso))
    # distância percorrida até um extintor e até uma placa de saída/orientação (áreas comuns, sem escada e elevador)
    dmax_e, dmax_s, dmax_l = {}, {}, {}
    for pav in pavs:
        A = _Planta(dados, pav)
        G = _grade(A)
        if not G:
            continue
        ex = [p["xy"] for p in pec[pav] if p["tipo"] == "extintor"]
        d = _geodesica(G, ex)
        if d is not None:
            v = d[G["alvo"] & np.isfinite(d)]
            dmax_e[pav] = float(v.max()) if v.size else None
        sg = [p["xy"] for p in pec[pav] if p["tipo"] == "placa" and p["cod"] in ("S2", "S3", "S8", "S12")]
        d = _geodesica(G, sg)
        if d is not None:
            v = d[G["alvo"] & np.isfinite(d)]
            dmax_s[pav] = float(v.max()) if v.size else None
        G2 = _grade(A, lambda n, u: not u and "Elevador" not in n)
        lu = [p["xy"] for p in pec[pav] if p["tipo"] == "luminaria"]
        d = _geodesica(G2, lu) if G2 else None
        if d is not None:
            v = d[G2["alvo"] & np.isfinite(d)]
            dmax_l[pav] = float(v.max()) if v.size else None
    ruim = {p: v for p, v in dmax_e.items() if v is not None and v > R["ext_dist_max_m"]}
    out.append((G_, f"Distância percorrida até um extintor ≤ {_f(R['ext_dist_max_m'], 0)} m (áreas comuns; nota 'a cada 15 m')",
                "; ".join(f"{p.replace('Pavimento ', '')} {_f(v, 1)} m" for p, v in dmax_e.items() if v is not None), not ruim))
    # extintor junto à entrada
    A = _Planta(dados, "Pavimento Térreo") if "Pavimento Térreo" in pec else None
    if A:
        ent = [p for p in A.portas if p["comum"] and any("Garagem" in a for a in p["ambs"]) and any(a == "Hall" for a in p["ambs"])]
        exs = [p["xy"] for p in pec["Pavimento Térreo"] if p["tipo"] == "extintor"]
        if ent and exs:
            c = ent[0]["rect"].centroid
            d = min(math.dist((c.x, c.y), e) for e in exs)
            out.append((G_, f"Extintor a até {_f(R['ext_porta_max_m'], 0)} m da porta de entrada (nota)",
                        f"porta do hall ({_f(ent[0]['larg'])} m): extintor a {_f(d)} m", d <= R["ext_porta_max_m"]))
    # --- iluminação
    falta = []
    for pav in pavs:
        A = _Planta(dados, pav)
        lus = [p for p in pec[pav] if p["tipo"] == "luminaria"]
        for n, u, pol in A.ambs:
            if u or not re.search(r"Hall|Escada|Garagem|Salão|Circula|Corredor", n):
                continue
            if not any(pol.buffer(0.05).contains(__import__("shapely.geometry", fromlist=["Point"]).Point(l["xy"])) for l in lus):
                falta.append(f"{pav.replace('Pavimento ', '')} {n}")
    out.append((G_, "Luminária de emergência em cada área de circulação e reunião (hall, escada, garagem, salão)",
                "todas têm" if not falta else "sem luminária: " + ", ".join(falta), not falta))
    nn = []
    for pav in pavs:
        lus = [p["xy"] for p in pec[pav] if p["tipo"] == "luminaria"]
        for i, a in enumerate(lus):
            ds = [math.dist(a, b) for j, b in enumerate(lus) if j != i]
            if ds:
                nn.append((min(ds), pav))
    mx = max(nn) if nn else (0, "")
    out.append((G_, f"Luminárias: distância até a vizinha ≤ {_f(R['lum_dist_max_m'], 0)} m (nota)",
                f"maior {_f(mx[0], 1)} m ({mx[1]}); ponto mais longe de uma luminária: "
                + "; ".join(f"{p.replace('Pavimento ', '')} {_f(v, 1)} m" for p, v in dmax_l.items() if v is not None), mx[0] <= R["lum_dist_max_m"]))
    hs = Counter(p.get("h_rotulo") for pav in pavs for p in pec[pav] if p["tipo"] == "luminaria")
    teto = sum(1 for pav in pavs for p in pec[pav] if p["tipo"] == "luminaria" and p["montagem"] == "teto")
    nl = sum(hs.values())
    out.append((G_, "Altura das luminárias: rótulo das plantas × nota e detalhe 7",
                f"plantas: h={', '.join(_f(h) for h in hs if h)} m em {nl}; nota e detalhe 7: {_f(R['lum_parede_m'])} m na parede (ou no teto). "
                f"No modelo: {teto} no teto (estão no meio dos ambientes), {nl - teto} na parede. Conferir com o projetista qual altura vale",
                all(abs((h or 0) - R["lum_parede_m"]) < 0.01 for h in hs)))
    # tomada para cada luminária (detalhe 7: tomada ao lado, a 2,50 m) no projeto elétrico
    ele = dados.get("eletrica")
    if ele:
        tom = defaultdict(list)
        for r in ele["plantas"]:
            cv = conv_modelo(dados, r["vista"])
            for p in r["pontos"]:
                if p["tipo"].startswith("tomada") or p["tipo"] == "forca":
                    tom[r["pavimento"]].append((cv(p["xy"]), p["tipo"], p.get("h")))
        com, sem_ = 0, Counter()
        for pav in pavs:
            for p in pec[pav]:
                if p["tipo"] != "luminaria":
                    continue
                if any(math.dist(p["xy"], t[0]) < 1.0 for t in tom.get(pav, [])):
                    com += 1
                else:
                    sem_[pav] += 1
        tot = com + sum(sem_.values())
        out.append((G_, "Tomada para cada luminária de emergência no projeto elétrico (detalhe 7: tomada ao lado, a 2,50 m)",
                    f"{com} de {tot} com tomada a menos de 1 m; sem tomada: " + ", ".join(f"{p.replace('Pavimento ', '')} {n}" for p, n in sem_.items())
                    + ". A nota pede eletrodutos exclusivos para a iluminação de emergência: o projeto elétrico não tem esse circuito (fica fora do orçamento)",
                    not sem_))
    # --- sinalização
    erros = []
    for pav in pavs:
        exs = [p for p in pec[pav] if p["tipo"] == "extintor"]
        for e in exs:
            for cod in ("E5", "E12"):
                if not any(p["tipo"] == "placa" and p["cod"] == cod and math.dist(p["xy"], e["xy"]) < 1.5 for p in pec[pav]):
                    erros.append(f"{pav} {cod}")
    out.append((G_, "Placa E5 (acima, base a 1,80 m) e sinalização de piso E12 (1 × 1 m) em cada extintor",
                "todos os extintores sinalizados" if not erros else "falta: " + ", ".join(erros), not erros))
    pcf = inc["pcf"]
    s19 = []
    for pav in pavs:
        if pav not in pcf:
            s19.append(f"{pav}: sem porta corta-fogo")
            continue
        ss = [p for p in pec[pav] if p["tipo"] == "placa" and p["cod"] == "S19" and p.get("montagem") == "porta"]
        lados = {round(math.cos(p["ang"]), 1) for p in ss} | {round(math.sin(p["ang"]), 1) for p in ss}
        if len(ss) != 2:
            s19.append(f"{pav}: {len(ss)} S19 na porta")
    out.append((G_, "Porta corta-fogo da escada em todos os pavimentos, com a placa S19 nas duas faces",
                f"{len(pcf)} portas ({', '.join(sorted({_f(v['larg']) for v in pcf.values()}))} × {_f(2.10)} m)" + ("; " + "; ".join(s19) if s19 else ""),
                not s19 and len(pcf) == len(pavs)))
    p4 = [pav for pav in pavs if not any(p["tipo"] == "placa" and p["cod"] == "P4" and "elevador" in (p.get("nota") or "") for p in pec[pav])]
    out.append((G_, "Placa P4 (não usar o elevador) junto à porta do elevador em cada pavimento", "todos" if not p4 else "falta: " + ", ".join(p4), not p4))
    s17 = [pav for pav in pavs if not any(p["tipo"] == "placa" and p["cod"] == "S17" and "Escada" in (p.get("ambiente") or "") for p in pec[pav])]
    out.append((G_, "Placa S17 (número do pavimento) dentro da escada em cada pavimento", "todos" if not s17 else "falta: " + ", ".join(s17), not s17))
    ruim = {p: v for p, v in dmax_s.items() if v is not None and v > R["sin_orient_max_m"] + 0.3}
    lim_ = [p for p, v in dmax_s.items() if v is not None and R["sin_orient_max_m"] < v <= R["sin_orient_max_m"] + 0.3]
    out.append((G_, f"Distância percorrida até uma placa de saída/orientação ≤ {_f(R['sin_orient_max_m'], 0)} m (nota)",
                "; ".join(f"{p.replace('Pavimento ', '')} {_f(v, 1)} m" for p, v in dmax_s.items() if v is not None)
                + (f" ({', '.join(lim_)} no limite: a diferença cabe na incerteza da posição das placas, ±0,3 m)" if lim_ else ""), not ruim))
    # --- saídas de emergência: escada da arquitetura × projeto de incêndio
    q = inc["quadros"]
    esc = [e for e in dados.get("escadas", []) if e.get("n_espelhos")]
    if esc:
        e = esc[0]
        pd = dados["premissas"]["pe_direito_m"]
        piso_a_piso = pd.get("1ºPavimento", 2.6) + 0.15
        e_med = piso_a_piso / e["n_espelhos"]
        an = e.get("anotacoes") or {}
        inc_e, inc_p, inc_l = inc.get("escada", {}).get("e"), inc.get("escada", {}).get("p"), inc.get("escada", {}).get("L")
        ok = inc_e is not None and abs(inc_e - e_med) < 0.005 and abs((inc_p or 0) - e["piso_m"]) < 0.005
        bl = lambda ee, pp: 2 * ee + pp
        out.append((G_, "Escada: espelho e piso do projeto de incêndio × arquitetura",
                    f"incêndio: L={_f(inc_l or 0)} e={_f(inc_e or 0)} p={_f(inc_p or 0)} m (Blondel {_f(bl(inc_e or 0, inc_p or 0) * 100, 1)} cm); "
                    f"arquitetura: L={_f(e['largura_m'])}, anota e={_f(an.get('espelho_m') or 0)} p={_f(e['piso_m'])} m, mas {e['n_espelhos']} espelhos em "
                    f"{_f(piso_a_piso)} m de piso a piso dão e={_f(e_med, 3)} m (Blondel {_f(bl(e_med, e['piso_m']) * 100, 1)} cm; NBR 9077: 63 a 64 cm). "
                    "Os dois projetos precisam fechar o mesmo degrau", ok))
        larg = inc["saidas"].get("ESCADAS")
        out.append((G_, "Largura da escada: quadro das saídas × arquitetura", f"quadro {_f(larg or 0)} m · arquitetura {_f(e['largura_m'])} m",
                    larg is not None and abs(larg - e["largura_m"]) < 0.01))
        cor = [len(x.get("corrimaos") or []) for x in esc]
        out.append((G_, f"Corrimãos dos dois lados da escada, entre {_f(R['corr_min_m'])} e {_f(R['corr_max_m'])} m (nota; plantas: h=0,88 m)",
                    f"arquitetura: {min(cor)} a {max(cor)} corrimãos por pavimento (2 lances × 2 lados); guarda-corpo de 1,10 m no vão central "
                    "entre os lances (plantas) não está no modelo de arquitetura", min(cor) >= 4))
    lp = inc["saidas"].get("PORTAS")
    if lp:
        estreitas = sorted({_f(v["larg"]) for v in pcf.values() if v["larg"] < lp - 0.005})
        out.append((G_, f"Porta corta-fogo com largura ≥ {_f(lp)} m (quadro das saídas)",
                    "todas com " + ", ".join(sorted({_f(v['larg']) for v in pcf.values()})) + " m" if not estreitas else "estreitas: " + ", ".join(estreitas),
                    not estreitas))
    # distância a percorrer até a escada (pavimento-tipo): da porta de cada apartamento até a porta corta-fogo
    if "1ºPavimento" in pcf:
        A = _Planta(dados, "1ºPavimento")
        G = _grade(A, lambda n, u: not u and "Elevador" not in n and "Escada" not in n)
        d = _geodesica(G, [pcf["1ºPavimento"]["xy"]]) if G else None
        if d is not None:
            ds = []
            for p in A.portas:
                if not p["comum"]:
                    c = p["rect"].centroid
                    r, cc = G["cel"]((c.x, c.y))
                    viz = d[max(0, r - 3):r + 4, max(0, cc - 3):cc + 4]
                    viz = viz[np.isfinite(viz)]
                    if viz.size:
                        ds.append(float(viz.min()))
            lim = q.get("dist_max_percorrer_m") or 40
            if ds:
                out.append((G_, f"Distância a percorrer até a escada ≤ {lim} m (quadro das saídas)",
                            f"da porta do apartamento à porta corta-fogo: até {_f(max(ds), 1)} m (pavimento-tipo)", max(ds) <= lim))
    # guarda-corpo das varandas e janela de ventilação da escada (destacados em vermelho nas fachadas do projeto)
    var = (dados.get("premissas") or {}).get("varanda") or {}
    if var:
        out.append((G_, f"Guarda-corpo das varandas: h = {_f(R['gc_externo_m'])} m (plantas do incêndio e nota de áreas externas)",
                    f"a fachada da arquitetura mostra mureta até {_f(var.get('peitoril_m') or 0)} m com gradil e corrimão até ~1,10 m "
                    "(premissa do modelo): os dois projetos precisam fechar a altura", False))
    jan = defaultdict(list)
    for x in dados["vaos"]:
        if x["tipo"] == "janela" and any("Escada" in a for a in x.get("ambientes") or []):
            jan[x.get("pavimento") or x["vista"]].append(x)
    if jan:
        tam = Counter((v["largura_m"], v.get("altura_m"), v.get("peitoril_m")) for vs in jan.values() for v in vs)
        (lw, lh, pe), n = tam.most_common(1)[0]
        out.append((G_, "Janela da escada enclausurada (destacada nas fachadas do projeto de incêndio)",
                    f"{sum(len(v) for v in jan.values())} janelas, uma por pavimento: {_f(lw)} × {_f(lh or 0)} m ({_f(lw * (lh or 0))} m²), peitoril "
                    f"{_f(pe or 0)} m. A área de ventilação exigida para escada enclausurada (NBR 9077 / IT do Corpo de Bombeiros) fica para o "
                    "projetista confirmar", True))
    # --- edificação
    ar = inc["areas"]
    if ar:
        mod = {"SUBSOLO": "Sub-Solo", "TÉRREO": "Pavimento Térreo", "PAVIMENTO-TIPO (5x)": "1ºPavimento"}
        rot = {"SUBSOLO": "subsolo", "TÉRREO": "térreo", "PAVIMENTO-TIPO (5x)": "tipo"}
        am = dados.get("orcamento", {}).get("areas") or {}
        partes = []
        okA = True
        for k, pav in mod.items():
            if k in ar and pav in am:
                dif = am[pav] / ar[k] - 1
                okA &= abs(dif) < 0.02
                partes.append(f"{rot[k]} {_f(ar[k])} × {_f(am[pav])} m² ({_f(dif * 100, 1).replace('-', '−') if dif < 0 else '+' + _f(dif * 100, 1)}%)")
        if "TOTAL" in ar and dados.get("orcamento", {}).get("area_total"):
            t = dados["orcamento"]["area_total"]
            dt = (t / ar["TOTAL"] - 1) * 100
            partes.append(f"total {_f(ar['TOTAL'])} × {_f(t)} m² ({'+' if dt >= 0 else ''}{_f(dt, 1)}%)")
        out.append((G_, "Quadro de áreas do projeto de incêndio × áreas medidas no modelo (projeto × modelo)", "; ".join(partes)
                    + ". O projeto de incêndio repete no térreo a área do tipo", okA))
    pd = dados["premissas"]["pe_direito_m"]
    alt_mod = (pd.get("Pavimento Térreo", 2.8) + 0.15) + sum(pd.get(p, 2.6) + 0.15 for p in TIPO[:-1])
    if q.get("altura_m"):
        out.append((G_, "Altura da edificação (piso da descarga ao piso do último pavimento)",
                    f"projeto {_f(q['altura_m'])} m · modelo {_f(alt_mod)} m (térreo {_f(pd.get('Pavimento Térreo', 2.8))} m + 4 tipos de "
                    f"{_f(pd.get('1ºPavimento', 2.6))} m, lajes de 0,15 m)", abs(q["altura_m"] - alt_mod) < 0.15))
    medidas = inc.get("medidas") or []
    area = q.get("area_m2") or 0
    out.append((G_, "Enquadramento (classificação e medidas exigidas)",
                f"{q.get('divisao')} (residencial multifamiliar), {q.get('carga_mj_m2')} MJ/m², risco {q.get('risco')}, {_f(area)} m², altura "
                f"{_f(q.get('altura_m') or 0)} m. O projeto traz só as medidas básicas ({', '.join(medidas) or 'extintores, saídas, iluminação e sinalização'}) "
                "e usa a nomenclatura de Minas Gerais (PSCIP, Bombeiro Militar); a obra é em Campinas/SP. Com mais de 750 m² e mais de 12 m de altura, "
                "em SP a edificação entra na tabela de exigências do Grupo A acima desses limites (Decreto 69.118/2024): conferir com o projetista "
                "se faltam medidas (hidrantes/mangotinhos e reserva de incêndio, alarme, brigada, compartimentação vertical). Não há reserva técnica "
                "de incêndio nos reservatórios (4 × 5.000 L)", False))
    return out


# ----------------------------------------------------------------------------------------------
# Leitura completa
# ----------------------------------------------------------------------------------------------
def ler_incendio(pdf, dados, log=print):
    doc = pymupdf.open(str(pdf))
    pl, legenda, regras, quadros, saidas, areas, medidas, escada = [], {}, {}, {}, {}, {}, [], {}
    for pg in doc:
        tx = textos(pg)
        if any(t["t"] in TITULOS and t["size"] > 20 for t in tx):
            pl += ler_plantas(pg, dados, log)
            D = _desenhos(pg)
            legenda = legenda or ler_legenda(tx, D)
        if not regras:
            r, q = ler_notas(tx)
            if any(v["fonte"] != "premissa (nota não encontrada)" for v in r.values()):
                regras, quadros = r, q
        saidas = saidas or ler_quadro_saidas(tx)
        areas = areas or ler_areas(tx)
        for t in tx:
            m = re.match(r"^\.(Extintores de Incêndio|Saída de Emergência|Iluminação de Emergência|Sinalização de Emergência)$", t["t"])
            if m and m.group(1) not in medidas:
                medidas.append(m.group(1))
            m = re.match(r"^([Lep])=([\d,]+)m$", t["t"])
            if m and m.group(1) not in escada:
                escada[m.group(1)] = _num(m.group(2))
    if not regras:
        regras = {k: {"valor": v, "fonte": "premissa (nota não encontrada)"} for k, v in PADRAO.items()}
    pecas, pcf, avisos = posicionar(pl, dados, regras)
    for a in avisos:
        log("  ! " + a)
    inc = {"documento": str(getattr(pdf, "name", pdf)), "folhas": len(doc), "plantas": [{k: v for k, v in p.items() if k not in ("itens", "rotas")}
           for p in pl], "pecas": pecas, "pcf": pcf, "legenda": legenda, "regras": regras, "quadros": quadros, "saidas": saidas,
           "areas": areas, "medidas": medidas, "escada": escada, "avisos": avisos}
    inc["conferencia"] = conferir(inc, dados)
    import json
    inc = json.loads(json.dumps(inc, ensure_ascii=False, default=float))    # números do numpy viram float (obra.json)
    n = Counter(p["tipo"] for ps in pecas.values() for p in ps)
    log(f"  incêndio: {n.get('extintor', 0)} extintores, {n.get('luminaria', 0)} luminárias, {n.get('placa', 0)} placas, {len(pcf)} portas "
        f"corta-fogo, {n.get('rota', 0)} trechos de rota; conferência {sum(1 for c in inc['conferencia'] if c[3])}/{len(inc['conferencia'])}")
    return inc
