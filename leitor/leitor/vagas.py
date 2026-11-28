"""Vagas de garagem da arquitetura: camada C-PRKG e rótulos "VAGA nn" com a medida ("2,30X5,00").

A camada desenha a grade das vagas: cada traço sai de um nó (canto de vaga) — marcas de 0,80 m ao longo das
divisórias, de 0,20 m no outro sentido e linhas cheias onde uma vaga encosta na outra. A vaga é o retângulo da grade
em volta do seu rótulo, conferido com a medida escrita no rótulo; sem grade que feche, vale o rótulo (centrado nele).

Depois de lidas, cada vaga é comparada com a arquitetura do modelo: coberta ou descoberta (área coberta da garagem),
pilar ou parede dentro dela, lados pintados (divisórias e a linha entre vagas em fila; não se pinta junto à parede
nem a frente aberta para o corredor) e o corredor de manobra livre em frente.
"""
from __future__ import annotations

import math
import re
from collections import Counter, defaultdict

CAMADA = "C-PRKG"
RX_DIM = re.compile(r"^(\d+[,.]\d+)\s*[xX×]\s*(\d+[,.]\d+)$")
TOL_M = 0.15                    # diferença aceita entre a grade e a medida do rótulo
PINTURA = 102500                # SINAPI: pintura de demarcação de vaga, tinta acrílica, e = 10 cm (m)


def _n(s):
    return float(s.replace(",", "."))


def _clusters(vals, tol=3.0):
    out = []
    for v in sorted(vals):
        if out and v - out[-1][-1] <= tol:
            out[-1].append(v)
        else:
            out.append([v])
    return [sum(c) / len(c) for c in out]


def rotulos(pag):
    """[(número, (x, y) centro do rótulo, largura m, comprimento m, texto da medida)] da página."""
    ws = pag.palavras
    out = []
    for w in ws:
        if w[4].upper() != "VAGA":
            continue
        num = next((x for x in ws if x[5] == w[5] and x[6] == w[6] and x[0] > w[0] and re.fullmatch(r"\d{1,3}", x[4])), None)
        if not num:
            continue
        cx, cy = (w[0] + num[2]) / 2, (w[1] + w[3]) / 2
        h = w[3] - w[1]
        dim = next((x for x in ws if RX_DIM.match(x[4]) and abs((x[0] + x[2]) / 2 - cx) < 40 and 0 < (x[1] + x[3]) / 2 - cy < 3 * h), None)
        if not dim:
            continue
        a, b = (_n(v) for v in RX_DIM.match(dim[4]).groups())
        cy2 = (cy + (dim[1] + dim[3]) / 2) / 2
        out.append((num[4].zfill(2), (cx, cy2), min(a, b), max(a, b), dim[4].upper()))
    return out


def ler(paginas, dados, log=print):
    """Vagas de todas as páginas com a camada C-PRKG, no sistema de coordenadas das vistas (pt do PDF)."""
    vagas = []
    for pag in paginas:
        segs = [s for s in pag.segmentos if s[0] == CAMADA]
        rs = rotulos(pag)
        if not rs:
            continue
        nos = [(s[2], s[3]) for s in segs if math.dist(s[2:4], s[4:6]) >= 10]   # nó = onde começa uma marca (>= 10 pt)
        for num, (cx, cy), W, C, txt in rs:
            v = next((x for x in dados["vistas"] if x.get("pagina") == pag.numero and
                      x["caixa"][0] <= cx <= x["caixa"][2] and x["caixa"][1] <= cy <= x["caixa"][3]), None)
            if not v:
                log(f"  ! vaga {num}: rótulo fora de qualquer vista")
                continue
            m = v["m_por_pt"]
            alc = (C + 4.0) / m                         # nós da mesma faixa de vagas (inclusive das colunas vizinhas)
            perto = [(x, y) for x, y in nos if abs(x - cx) < alc and abs(y - cy) < alc]
            xs = _clusters([x for x, _ in perto])
            ys = _clusters([y for _, y in perto])

            def par(vals, c, alvo):
                """Par de nós em volta de c: o que fecha a medida do rótulo (o mais centrado); senão a célula em volta."""
                ok = [(a, b) for a in vals if a < c - 2 for b in vals if b > c + 2 and abs((b - a) * m - alvo) <= TOL_M]
                if ok:
                    return min(ok, key=lambda ab: (round(abs((ab[1] - ab[0]) * m - alvo), 2), abs((ab[0] + ab[1]) / 2 - c))), True
                a, b = max((x for x in vals if x < c - 2), default=None), min((x for x in vals if x > c + 2), default=None)
                return (a, b), False
            opcoes = []
            for eixo_, (Lx, Ly) in (("x", (C, W)), ("y", (W, C))):
                (xa_, xb_), okx = par(xs, cx, Lx)
                (ya_, yb_), oky = par(ys, cy, Ly)
                if None in (xa_, xb_, ya_, yb_):
                    continue
                erro = abs((xb_ - xa_) * m - Lx) + abs((yb_ - ya_) * m - Ly)
                opcoes.append(((not (okx and oky)), erro, eixo_, (xa_, xb_, ya_, yb_)))
            pela_grade = bool(opcoes) and min(opcoes)[1] < 1.0
            if pela_grade:
                _, erro, eixo, (xa, xb, ya, yb) = min(opcoes)
            else:
                # sem grade em volta: retângulo do rótulo, centrado nele
                eixo = "x"
                xa, xb, ya, yb = cx - C / 2 / m, cx + C / 2 / m, cy - W / 2 / m, cy + W / 2 / m
                log(f"  ! vaga {num} ({v['titulo']}): sem a grade da camada {CAMADA} em volta; retângulo pelo rótulo")
            med = ((yb - ya) * m, (xb - xa) * m) if eixo == "x" else ((xb - xa) * m, (yb - ya) * m)
            vagas.append({"numero": num, "vista": v["id"], "pavimento": v["titulo"], "rotulo": txt, "largura_m": W, "comprimento_m": C,
                          "medida_m": [round(med[0], 3), round(med[1], 3)], "eixo": eixo, "pela_grade": pela_grade,
                          "poligono": [[round(xa, 2), round(ya, 2)], [round(xb, 2), round(ya, 2)], [round(xb, 2), round(yb, 2)], [round(xa, 2), round(yb, 2)]],
                          "rotulo_xy": [round(cx, 2), round(cy, 2)]})
    vagas.sort(key=lambda x: int(x["numero"]))
    return vagas


def partes_cobertas(paginas, dados):
    """{vista: [[x, y], ...]} parte da garagem sob a projeção do pavimento de cima (linha tracejada A-FLOR-OVHD),
    em coordenadas do modelo. O polígono do ambiente "Área Coberta da Garagem" é a garagem inteira."""
    from shapely.geometry import Polygon
    from .ambientes import _parte_coberta
    from .eletrica import conv_modelo
    pags = {p.numero: p for p in paginas}
    out = {}
    for a in dados["ambientes"]:
        if "Coberta" not in a["nome"] or not a.get("poligono"):
            continue
        v = next(x for x in dados["vistas"] if x["id"] == a["vista"])
        pag = pags.get(v.get("pagina"))
        cob = _parte_coberta(pag, Polygon(a["poligono"]).buffer(0)) if pag else None
        if cob is None or cob.is_empty:
            continue
        g = max(getattr(cob, "geoms", [cob]), key=lambda x: x.area)
        cv = conv_modelo(dados, a["vista"])
        out[a["vista"]] = [[round(c, 3) for c in cv(q)] for q in list(g.exterior.coords)[:-1]]
    return out


def analisar(vagas, dados, cobertas=None):
    """Coberta, obstrução (pilar/parede dentro), lados pintados e corredor livre em frente de cada vaga (em m).
    cobertas: {vista: polígono da parte coberta no modelo}; sem ela, vale o polígono do ambiente da garagem."""
    from shapely.geometry import LineString, Point, Polygon, box
    from shapely.ops import unary_union
    from .eletrica import conv_modelo
    por_vista = defaultdict(list)
    for v in vagas:
        por_vista[v["vista"]].append(v)
    linhas_pint = {}
    for vid, vs in por_vista.items():
        cv = conv_modelo(dados, vid)
        R = {v["numero"]: box(*cv(v["poligono"][0]), *cv(v["poligono"][2])) for v in vs}
        paredes = []
        for p in dados["paredes"]:
            if p["vista"] == vid:
                paredes.append((p, LineString([cv(p["eixo"][:2]), cv(p["eixo"][2:])]).buffer(p["espessura_m"] / 2, cap_style="flat")))
        muros = [LineString([cv(mu["eixo"][:2]), cv(mu["eixo"][2:])]).buffer(mu["espessura_m"] / 2, cap_style="flat")
                 for mu in dados.get("muros_inclinados", []) if mu["vista"] == vid]
        solidos = unary_union([g for _, g in paredes] + muros)
        if cobertas and vid in cobertas:
            cob = Polygon(cobertas[vid]).buffer(0)
        else:
            cob = unary_union([Polygon([cv(q) for q in a["poligono"]]).buffer(0) for a in dados["ambientes"]
                               if a["vista"] == vid and a["poligono"] and "Coberta" in a["nome"]])
        pint = []
        for v in vs:
            r = R[v["numero"]]
            v["xy"] = [[round(c, 3) for c in cv(q)] for q in v["poligono"]]
            v["area_m2"] = round(r.area, 2)
            v["fracao_coberta"] = round(r.intersection(cob).area / r.area, 2) if not cob.is_empty else 0.0
            v["coberta"] = v["fracao_coberta"] > 0.5
            obst = []
            for p, g in paredes + [({"id": f"muro{i}", "tipo": "muro"}, g) for i, g in enumerate(muros)]:
                it = r.intersection(g)
                if it.is_empty or it.area < 1e-4:
                    continue
                b = it.bounds
                prof = min(b[2] - b[0], b[3] - b[1])           # quanto entra na vaga (o lado curto da sobreposição)
                if prof >= 0.03:                                # encostar (até 3 cm) não é obstrução
                    obst.append({"id": p["id"], "tipo": p["tipo"], "area_m2": round(it.area, 3), "entra_m": round(prof, 2),
                                 "comprimento_m": round(max(b[2] - b[0], b[3] - b[1]), 2)})
            v["obstrucao"] = obst
            # lados: compartilhado com outra vaga, encostado em parede, ou livre (frente para o corredor / lateral)
            x0, y0, x1, y1 = r.bounds
            lados = {"y0": LineString([(x0, y0), (x1, y0)]), "y1": LineString([(x0, y1), (x1, y1)]),
                     "x0": LineString([(x0, y0), (x0, y1)]), "x1": LineString([(x1, y0), (x1, y1)])}
            longos = ("y0", "y1") if (x1 - x0) >= (y1 - y0) else ("x0", "x1")
            v["lados"] = {}
            for k, ln in lados.items():
                outras = [R[n] for n in R if n != v["numero"]]
                comp = sum(ln.intersection(o.exterior.buffer(0.02)).length for o in outras)
                parede = ln.intersection(solidos.buffer(0.25)).length if not solidos.is_empty else 0.0
                if comp > 0.5 * ln.length:
                    tipo = "vaga"
                elif parede > 0.6 * ln.length:
                    tipo = "parede"
                else:
                    tipo = "livre"
                v["lados"][k] = tipo
                if tipo == "vaga" or (tipo == "livre" and k in longos):
                    pint.append(ln)
            # corredor: de cada lado curto livre até o primeiro obstáculo, no sentido do comprimento; a frente é o lado
            # com mais espaço. Vaga sem frente de pelo menos 2,5 m é presa (em fila atrás de outra vaga)
            curtos = [k for k in lados if k not in longos]
            obst_ = unary_union([solidos] + [o for n, o in R.items() if n != v["numero"]])
            livres = {}
            for k in curtos:
                if v["lados"][k] != "livre":
                    continue
                mid = lados[k].interpolate(0.5, normalized=True)
                sx, sy = {"x0": (-1, 0), "x1": (1, 0), "y0": (0, -1), "y1": (0, 1)}[k]
                raio = LineString([(mid.x + sx * 0.01, mid.y + sy * 0.01), (mid.x + sx * 20, mid.y + sy * 20)])
                cr = raio.intersection(obst_)
                livres[k] = 20.0 if cr.is_empty else round(min(Point(mid.x, mid.y).distance(g) for g in getattr(cr, "geoms", [cr])), 2)
            v["frente"] = max(livres, key=livres.get) if livres else None
            v["corredor_m"] = livres.get(v["frente"]) if v["frente"] else None
            v["presa"] = not v["corredor_m"] or v["corredor_m"] < 2.5
        # vaga com as duas pontas livres: a frente é a mesma das vizinhas de fileira (que dividem o lado comprido)
        for v in vs:
            r = R[v["numero"]]
            longo_x = (r.bounds[2] - r.bounds[0]) >= (r.bounds[3] - r.bounds[1])
            livres_v = [k for k in (("x0", "x1") if longo_x else ("y0", "y1")) if v["lados"][k] == "livre"]
            if len(livres_v) == 2:
                viz = [x for x in vs if x is not v and r.exterior.intersection(R[x["numero"]].exterior.buffer(0.02)).length > 1.0]
                fr = Counter(x["frente"] for x in viz if x["frente"] in livres_v)
                if fr:
                    k = fr.most_common(1)[0][0]
                    mid = (r.centroid.x, r.centroid.y)
                    v["frente"] = k
                    sx, sy = {"x0": (-1, 0), "x1": (1, 0), "y0": (0, -1), "y1": (0, 1)}[k]
                    x0_, y0_, x1_, y1_ = r.bounds
                    pt = {"x0": (x0_, mid[1]), "x1": (x1_, mid[1]), "y0": (mid[0], y0_), "y1": (mid[0], y1_)}[k]
                    raio = LineString([(pt[0] + sx * 0.01, pt[1] + sy * 0.01), (pt[0] + sx * 20, pt[1] + sy * 20)])
                    obst_ = unary_union([solidos] + [o for n, o in R.items() if n != v["numero"]])
                    cr = raio.intersection(obst_)
                    v["corredor_m"] = 20.0 if cr.is_empty else round(min(Point(*pt).distance(g) for g in getattr(cr, "geoms", [cr])), 2)
                    v["presa"] = v["corredor_m"] < 2.5
        for v in vs:
            v["atras_de"] = None
            if v["presa"]:
                r = R[v["numero"]]
                viz = [n for n, o in R.items() if n != v["numero"] and r.exterior.intersection(o.exterior.buffer(0.02)).length > 0.5
                       and not next(x for x in vs if x["numero"] == n)["presa"]]
                curtos_viz = [n for n in viz if (abs(R[n].bounds[1] - r.bounds[1]) < 0.05 and abs(R[n].bounds[3] - r.bounds[3]) < 0.05)
                              or (abs(R[n].bounds[0] - r.bounds[0]) < 0.05 and abs(R[n].bounds[2] - r.bounds[2]) < 0.05)]
                v["atras_de"] = curtos_viz[0] if curtos_viz else None
        # linhas pintadas sem repetir o lado comum de duas vagas
        uniao = unary_union(pint)
        linhas_pint[vid] = [[[round(c, 3) for c in g.coords[0]], [round(c, 3) for c in g.coords[-1]]]
                            for g in getattr(uniao, "geoms", [uniao]) if not g.is_empty and g.length > 0.05]
    return linhas_pint


def ler_vagas(paginas, dados, log=print):
    vagas = ler(paginas, dados, log)
    if not vagas:
        return None
    cobertas = partes_cobertas(paginas, dados)
    pint = analisar(vagas, dados, cobertas)
    tot = sum(math.dist(a, b) for ls in pint.values() for a, b in ls)
    por = Counter(v["pavimento"] for v in vagas)
    log(f"  vagas: {len(vagas)} ({', '.join(f'{p} {n}' for p, n in por.items())}); {sum(1 for v in vagas if v['coberta'])} cobertas; "
        f"{sum(1 for v in vagas if not v['pela_grade'])} sem grade; demarcação {tot:.1f} m")
    return {"vagas": vagas, "pintura": pint, "pintura_m": round(tot, 2), "cobertas": cobertas}


def conferir(gar, dados):
    """[(grupo, item, resultado, ok)] das vagas de garagem."""
    G = "Garagem"
    vs = gar["vagas"]
    out = []
    unid = len({(a["vista"], a["unidade"]) for a in dados["ambientes"] if a.get("unidade")})
    por = Counter(v["pavimento"] for v in vs)
    out.append((G, "Vagas lidas × apartamentos", f"{len(vs)} vagas ({', '.join(f'{p.replace('Pavimento ', '')} {n}' for p, n in por.items())}) para "
                f"{unid} apartamentos", len(vs) >= unid))
    nums = sorted(int(v["numero"]) for v in vs)
    rep = [n for n, k in Counter(nums).items() if k > 1]
    falta = [n for n in range(1, max(nums) + 1) if n not in nums]
    out.append((G, "Numeração das vagas sem falta nem repetição", f"{nums[0]:02d} a {nums[-1]:02d}" + (f"; repetidas {rep}" if rep else "")
                + (f"; faltam {falta}" if falta else ""), not rep and not falta))
    ruins = [v for v in vs if not v["pela_grade"] or abs(v["medida_m"][0] - v["largura_m"]) > 0.05 or abs(v["medida_m"][1] - v["comprimento_m"]) > 0.05]
    tam = Counter(v["rotulo"] for v in vs)
    fmt = lambda a, b: f"{a:.2f} × {b:.2f}".replace(".", ",")
    out.append((G, "Medida de cada vaga no desenho (grade da camada C-PRKG e cotas) × rótulo",
                "rótulos: " + " · ".join(f"{n}× {t.replace('X', ' × ')} m" for t, n in tam.items())
                + ("; todas conferem (±5 cm)" if not ruins else "; no desenho: " + ", ".join(
                    f"vaga {v['numero']} {fmt(*v['medida_m'])} m (rótulo {v['rotulo'].replace('X', ' × ')})" for v in ruins)
                   + ". O modelo segue o desenho"), not ruins))
    from shapely.geometry import box
    sob = []
    for i, a in enumerate(vs):
        for b in vs[i + 1:]:
            if a["vista"] == b["vista"] and box(*a["xy"][0], *a["xy"][2]).intersection(box(*b["xy"][0], *b["xy"][2])).area > 0.01:
                sob.append(f"{a['numero']}×{b['numero']}")
    out.append((G, "Vagas sem sobreposição", "nenhuma" if not sob else ", ".join(sob), not sob))
    obs = [v for v in vs if v["obstrucao"]]
    nome = lambda o: "pilar" if o["tipo"] == "concreto" else ("muro" if o["tipo"] == "muro" else "parede")
    out.append((G, "Pilar ou parede dentro da vaga (modelo da arquitetura; encostar até 3 cm não conta)",
                "nenhum" if not obs else "; ".join(f"vaga {v['numero']}: " + ", ".join(f"{nome(o)} entra {o['entra_m'] * 100:.0f} cm em {o['comprimento_m']:.2f} m".replace(".", ",")
                                                                                    for o in v["obstrucao"]) for v in obs)
                + ("" if not obs else ". O pilar estreita a vaga nesse trecho: conferir com o arquiteto"), not obs))
    cob = [v["numero"] for v in vs if v["coberta"]]
    parc = [f"{v['numero']} ({v['fracao_coberta'] * 100:.0f}%)" for v in vs if 0.05 < v.get("fracao_coberta", 1) < 0.95]
    out.append((G, "Vagas cobertas × descobertas (projeção do pavimento-tipo)",
                f"{len(cob)} cobertas ({', '.join(cob) or '—'}), {len(vs) - len(cob)} descobertas"
                + (f"; parcialmente cobertas: {', '.join(parc)}" if parc else ""), True))
    cor = [min(v["corredor_m"], 20) for v in vs if not v["presa"]]
    if cor:
        out.append((G, "Corredor de manobra em frente às vagas com acesso direto", f"{len(cor)} vagas; corredor livre de "
                    + f"{min(cor):.2f} a {max(cor):.2f} m".replace(".", ","), min(cor) >= 2.5))
    presas = [v for v in vs if v["presa"]]
    if presas:
        out.append((G, "Vagas presas (em fila: para sair, a vaga da frente precisa estar livre)",
                    "; ".join(f"vaga {v['numero']} atrás da {v['atras_de'] or '?'}" for v in presas)
                    + f". São {len(presas)} de {len(vs)}: cada par em fila costuma ficar vinculado ao mesmo apartamento "
                    "(conferir a distribuição das vagas com o incorporador)", False))
    if gar.get("piso"):
        from . import piso_garagem as PG
        out += PG.conferir(gar["piso"], dados)
    return out


def orcamento(gar, sin, prem):
    k = 3 if prem.get("desonerado") else 2
    linhas, falta, premissas = [], [], []
    if gar.get("piso"):
        from . import piso_garagem as PG
        lp, fp = PG.orcamento_linhas(gar["piso"], sin, k)
        linhas += lp
        falta += fp
        premissas.append(f"Piso intertravado: {PG.PREMISSAS['bloco']}; {PG.PREMISSAS['padrao']}; base de BGS 15 cm sobre subleito "
                         "compactado. Fora: carga e transporte da brita, caimento e grelhas (não projetados).")
    c = sin["composicoes"].get(str(PINTURA))
    if c and c[k]:
        q = gar["pintura_m"]
        linhas.append({"grupo": "Demarcação das vagas", "item": "Pintura de demarcação das vagas (faixa de 10 cm)", "sinapi": PINTURA, "descr": c[0],
                       "un": str(c[1]).lower(), "qtd": round(q, 2), "preco": round(c[k], 2), "custo": round(q * c[k], 2),
                       "nota": "divisórias e linha entre vagas em fila; sem a frente para o corredor nem junto às paredes"})
        premissas.append("Demarcação com tinta acrílica, faixa de 10 cm, aplicação manual (composição SINAPI 102500).")
    if not linhas:
        return None
    total = round(sum(L["custo"] for L in linhas), 2)
    grupos = {}
    for L in linhas:
        grupos[L["grupo"]] = round(grupos.get(L["grupo"], 0) + L["custo"], 2)
    return {"mes": sin.get("mes"), "uf": sin.get("uf"), "desonerado": bool(prem.get("desonerado")), "linhas": linhas, "total": total,
            "grupos": grupos, "nao_achou": falta, "premissas": premissas}


def abas(wb, dados, cabecalho):
    gar = dados.get("garagem")
    if not gar:
        return
    from openpyxl.styles import Font
    br = lambda x, d=2: f"{x:.{d}f}".replace(".", ",")
    nome = {"concreto": "pilar", "muro": "muro"}
    ws = wb.create_sheet("Vagas")
    cabecalho(ws, ["Vaga", "Pavimento", "Rótulo (m)", "Medida no desenho (m)", "Área (m²)", "Coberta", "Pilar/parede dentro da vaga",
                   "Corredor em frente (m)", "Presa atrás da vaga", "Divisas"], [8, 18, 14, 22, 10, 26, 40, 20, 18, 30])
    for v in gar["vagas"]:
        lados = Counter(v["lados"].values())
        ws.append([v["numero"], v["pavimento"], v["rotulo"].replace("X", " × "), f"{br(v['medida_m'][0])} × {br(v['medida_m'][1])}",
                   v["area_m2"], ("sim" if v["coberta"] else "não") + (f" ({v['fracao_coberta'] * 100:.0f}% sob a projeção)" if 0.05 < v.get("fracao_coberta", 0) < 0.95 else ""),
                   ", ".join(f"{nome.get(o['tipo'], 'parede')} entra {o['entra_m'] * 100:.0f} cm em {br(o['comprimento_m'])} m" for o in v["obstrucao"]) or "—",
                   None if v["presa"] else min(v.get("corredor_m") or 0, 20) or None, v.get("atras_de") or "—",
                   " · ".join(f"{n} " + {"vaga": "com vaga", "livre": "livre" if n == 1 else "livres", "parede": "parede" if n == 1 else "paredes"}[t] for t, n in lados.items())])
    r = ws.max_row + 2
    ws.cell(row=r, column=1, value=f"Demarcação pintada: {br(gar['pintura_m'])} m (divisórias e linha entre vagas em fila; a frente para o corredor e as divisas com parede não são pintadas)").font = Font(bold=True)
    o = gar.get("orcamento")
    if not o:
        return
    ws = wb.create_sheet("Garagem (orçamento)")
    cabecalho(ws, ["Grupo", "Item", "SINAPI", "Descrição SINAPI", "Un", "Quantidade", "Preço unitário (R$)", "Custo (R$)", "Nota"],
              [22, 58, 10, 70, 6, 12, 14, 14, 60])
    r = 2
    for L in o["linhas"]:
        ws.append([L["grupo"], L["item"], str(L["sinapi"]), L["descr"], L["un"], L["qtd"], L["preco"], None, L.get("nota") or ""])
        ws.cell(row=r, column=8, value=f"=F{r}*G{r}")
        for c in (6, 7, 8):
            ws.cell(row=r, column=c).number_format = "#,##0.00"
        r += 1
    fim = r - 1
    r += 1
    for g in dict.fromkeys(L["grupo"] for L in o["linhas"]):
        ws.cell(row=r, column=2, value=f"Subtotal · {g}")
        ws.cell(row=r, column=8, value=f'=SUMIF(A2:A{fim},"{g}",H2:H{fim})').number_format = "#,##0.00"
        r += 1
    ws.cell(row=r, column=2, value="Total garagem (custo direto, sem BDI)").font = Font(bold=True)
    c = ws.cell(row=r, column=8, value=f"=SUM(H2:H{fim})")
    c.number_format, c.font = "#,##0.00", Font(bold=True)
    r += 2
    ws.cell(row=r, column=1, value=f"SINAPI {o['mes']} {o['uf']}, {'com' if o['desonerado'] else 'sem'} desoneração.").font = Font(italic=True)
    for x in o["premissas"]:
        r += 1
        ws.cell(row=r, column=1, value=f"• {x}")
    for x in o.get("nao_achou") or []:
        r += 1
        ws.cell(row=r, column=1, value=f"• Sem preço no SINAPI: {x}")
