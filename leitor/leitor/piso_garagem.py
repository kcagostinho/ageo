"""Piso da garagem em blocos intertravados de concreto (pavers), com a paginação bloco a bloco.

Decisão do proprietário (28/11/2026): o piso das garagens do subsolo e do térreo é intertravado. O projeto de
arquitetura não especifica o piso, o caimento nem a drenagem da garagem; as premissas abaixo são as usuais para
estacionamento de veículos leves sobre solo e ficam editáveis.

Paginação (como se assenta):
  1. Contorno: o piso é o polígono do ambiente "Área Coberta da Garagem" (a garagem inteira, coberta e descoberta).
     Degraus do contorno até 15 cm (face de pilar que avança ou recua, recuo do portão, dentes do muro) são
     alinhados: a fiada de borda passa reta, cortada onde o pilar avança; onde a parede recua, enchimento de concreto.
  2. Fiada de borda (contenção visual e travamento): uma fiada de blocos "em soldado" (a maior dimensão perpendicular
     à parede, 20 cm) em todo o contorno, inclusive no muro inclinado. As fiadas dos lados mais compridos passam
     direto nos cantos; as outras encostam nelas.
  3. Campo em espinha de peixe a 90° (o padrão de melhor travamento para veículos: o bloco trava nas duas direções
     e resiste à frenagem e ao giro das rodas), alinhado às paredes e às vagas. A origem da espinha é escolhida para
     ter o menor número de peças pequenas e de cortes.
  4. Pilares soltos no meio da garagem: o campo é cortado em volta deles.
  5. Peça cortada com menos de 1/4 do bloco não se assenta (quebra na compactação): enchimento com concreto.
"""
from __future__ import annotations

import math
from collections import Counter

import numpy as np
import shapely
from shapely.geometry import LineString, Polygon, box
from shapely.geometry.polygon import orient

BLOCO_C, BLOCO_L = 0.20, 0.10     # módulo do bloco retangular (com a junta de 2 a 3 mm), m
ESPESSURA = 0.08                  # m: 8 cm, 35 MPa
BORDA = BLOCO_C                   # fiada de borda em soldado: 20 cm de largura
RECORTE = 0.15                    # degraus do contorno até 15 cm são alinhados (pilar, recuo do portão)
PECA_MIN = 0.25                   # fração mínima do bloco para uma peça cortada
JUNTA = 0.003                     # junta entre blocos, m (só no desenho)
REQUADRO = 0.10                   # requadro de concreto em volta da tampa da caixa de inspeção, m
A_BLOCO = BLOCO_C * BLOCO_L

PREMISSAS = {
    "bloco": "retangular 20 × 10 cm, espessura 8 cm, resistência 35 MPa, cor natural (NBR 9781)",
    "padrao": "espinha de peixe a 90°, alinhada às paredes e às vagas",
    "borda": "fiada de borda em soldado (20 cm) em todo o contorno",
    "assentamento": "areia média, 4 cm depois de compactada (5 a 6 cm solta); rejunte com pó de pedra; "
                    "compactação com placa vibratória antes e depois do rejunte",
    "base": "brita graduada simples (BGS), 15 cm, compactada",
    "subleito": "regularizado e compactado (solo argiloso, como é comum em Campinas; confirmar pela sondagem)",
    "contencao": "paredes, muros e pilares; guia de concreto nos vãos sem parede (portões)",
    "corte_minimo": "peça com menos de 1/4 do bloco não se assenta: enchimento com concreto",
}


def _br(x, d=2):
    return f"{x:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def _r3(pts):
    return [[round(float(x), 3), round(float(y), 3)] for x, y in pts]


def _furos(a, cv):
    return [Polygon([cv(q) for q in f]).buffer(0) for f in (a.get("furos") or [])]


def _reto(P, degrau=None):
    """Contorno com os degraus pequenos alinhados (face de pilar que avança ou recua até 15 cm, recuo do portão,
    dentes do muro): a aresta curta entre duas paralelas some e a mais curta das duas vai para a linha da mais
    comprida. O resultado pode passar um pouco de P (onde o pilar avança) ou ficar dentro (onde a parede recua):
    as peças são sempre cortadas por P, e o que fica de fora do contorno reto recebe enchimento de concreto."""
    degrau = RECORTE if degrau is None else degrau
    pts = [np.array(q) for q in list(orient(Polygon(P.exterior), 1.0).exterior.coords)[:-1]]
    mudou = True
    while mudou and len(pts) > 4:
        mudou = False
        n = len(pts)
        for k in range(n):
            a, b, c, d = pts[k - 1], pts[k], pts[(k + 1) % n], pts[(k + 2) % n]
            e = c - b
            if np.linalg.norm(e) > degrau or np.linalg.norm(e) < 1e-9:
                continue
            u1, u2 = b - a, d - c
            l1, l2 = np.linalg.norm(u1), np.linalg.norm(u2)
            if l1 < 1e-9 or l2 < 1e-9:
                continue
            par = abs(u1[0] * u2[1] - u1[1] * u2[0]) / (l1 * l2) < 0.05 and np.dot(u1, u2) > 0
            if not par:
                continue
            if l1 >= l2:                       # a mais curta (c→d) vai para a linha de a→b
                t = u1 / l1
                troca = {(k + 2) % n: a + t * np.dot(d - a, t)}
                fora = {k, (k + 1) % n}
            else:                              # a mais curta (a→b) vai para a linha de c→d
                t = u2 / l2
                troca = {(k - 1) % n: c + t * np.dot(a - c, t)}
                fora = {k, (k + 1) % n}
            pts = [troca.get(i, q) for i, q in enumerate(pts) if i not in fora]
            mudou = True
            break
    Q = Polygon(pts).buffer(0)
    if Q.geom_type != "Polygon":
        Q = max(getattr(Q, "geoms", [Q]), key=lambda g: g.area)
    return orient(Polygon(Q.exterior).simplify(0.002), 1.0)


def _arestas(P, tol=0.02):
    """Arestas do contorno, juntando as colineares."""
    pts = list(P.exterior.coords)[:-1]
    ok = []
    n = len(pts)
    for i in range(n):
        a, b, c = np.array(pts[i - 1]), np.array(pts[i]), np.array(pts[(i + 1) % n])
        u, w = b - a, c - b
        cr = abs(u[0] * w[1] - u[1] * w[0]) / max(np.linalg.norm(u) * np.linalg.norm(w), 1e-9)
        if cr > tol:
            ok.append(tuple(b))
    return [(ok[i], ok[(i + 1) % len(ok)]) for i in range(len(ok))]


def _borda(P, furos, limite=None):
    """Fiada de borda em soldado ao longo do contorno P: [(polígono, tipo, (centro, ângulo))]. Tipo: 'borda'
    (bloco inteiro) ou 'corte'. limite: o piso de verdade (as peças são cortadas por ele)."""
    anel = P.difference(P.buffer(-BORDA, join_style=2))
    if limite is not None:
        anel = anel.intersection(limite)
    usados = Polygon()
    pecas = []
    for p0, p1 in sorted(_arestas(P), key=lambda e: -math.dist(*e)):
        L = math.dist(p0, p1)
        if L < 0.05:
            continue
        u = np.array([(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L])
        nrm = np.array([-u[1], u[0]])                       # para dentro (contorno anti-horário)
        a0, a1 = np.array(p0) - u * BORDA, np.array(p1) + u * BORDA
        faixa = Polygon([a0, a1, a1 + nrm * BORDA * 1.01, a0 + nrm * BORDA * 1.01])
        tira = anel.intersection(faixa).difference(usados)
        if tira.is_empty or tira.area < 1e-4:
            continue
        usados = usados.union(tira)
        # fatia de 10 cm em 10 cm a partir do canto onde a tira começa
        ts = [float(np.dot(np.array(q) - np.array(p0), u)) for g in getattr(tira, "geoms", [tira]) if hasattr(g, "exterior")
              for q in g.exterior.coords]
        t, tfim = min(ts), max(ts)
        r = (tfim - t) % BLOCO_L
        if 1e-3 < r < BLOCO_L / 2:                      # sobra pequena: divide entre as duas pontas
            t -= (BLOCO_L - r) / 2
        ang = math.atan2(u[1], u[0])
        while t < tfim - 1e-3:
            q0 = np.array(p0) + u * t
            sl = Polygon([q0, q0 + u * BLOCO_L, q0 + u * BLOCO_L + nrm * BORDA * 1.01, q0 + nrm * BORDA * 1.01])
            pc = tira.intersection(sl)
            for f in furos:
                pc = pc.difference(f)
            for g in getattr(pc, "geoms", [pc]):
                if g.geom_type == "Polygon" and g.area > 1e-5:
                    c = q0 + u * BLOCO_L / 2 + nrm * BORDA / 2
                    pecas.append((g, "borda" if g.area >= 0.97 * A_BLOCO else "corte", (float(c[0]), float(c[1]), ang)))
            t += BLOCO_L
    return pecas


def _espinha(o, x0, y0, x1, y1):
    """Blocos da espinha de peixe 90° que cobrem a caixa: (a, b, tipo 0 = deitado | 1 = em pé, caixa)."""
    A, B = np.array([2 * BLOCO_L, 2 * BLOCO_L]), np.array([BLOCO_L, -BLOCO_L])
    cs = [(x0, y0), (x0, y1), (x1, y0), (x1, y1)]
    aa = [((x - o[0]) + (y - o[1])) / (4 * BLOCO_L) for x, y in cs]
    bb = [((x - o[0]) - (y - o[1])) / (2 * BLOCO_L) for x, y in cs]
    a = np.arange(math.floor(min(aa)) - 2, math.ceil(max(aa)) + 2)
    b = np.arange(math.floor(min(bb)) - 2, math.ceil(max(bb)) + 2)
    AA, BB = np.meshgrid(a, b)
    AA, BB = AA.ravel(), BB.ravel()
    px = o[0] + AA * A[0] + BB * B[0]
    py = o[1] + AA * A[1] + BB * B[1]
    m = (px > x0 - 0.5) & (px < x1 + 0.5) & (py > y0 - 0.5) & (py < y1 + 0.5)
    AA, BB, px, py = AA[m], BB[m], px[m], py[m]
    H = shapely.box(px, py, px + BLOCO_C, py + BLOCO_L)
    V = shapely.box(px + BLOCO_L, py + BLOCO_L, px + BLOCO_C, py + BLOCO_L + BLOCO_C)
    return AA, BB, px, py, H, V


def _classificar(campo, prep_geoms):
    dentro = shapely.contains(campo, prep_geoms)
    toca = shapely.intersects(campo, prep_geoms)
    return dentro, toca & ~dentro


def _custo(campo, o):
    x0, y0, x1, y1 = campo.bounds
    _, _, _, _, H, V = _espinha(o, x0, y0, x1, y1)
    G = np.concatenate([H, V])
    dentro, borda = _classificar(campo, G)
    pc = shapely.area(shapely.intersection(G[borda], campo))
    peq = int((pc < PECA_MIN * A_BLOCO).sum())
    return peq * 10 + int(borda.sum()), peq, int(borda.sum())


def paginar(P_bruto, furos, recortes=(), log=None):
    """Paginação de uma área: dict com as peças e as contagens. furos: pilares soltos; recortes: tampas de caixa
    de inspeção com o requadro (não são piso intertravado, mas também não descontam da área: o requadro é concreto)."""
    S = _reto(P_bruto)
    furos = [f for f in furos if f.intersects(P_bruto)]
    recortes = list(recortes)
    furos_b = furos + recortes
    pecas_b = _borda(S, furos_b, P_bruto)
    campo = S.buffer(-BORDA, join_style=2).intersection(P_bruto)
    for f in furos_b:
        campo = campo.difference(f)
    shapely.prepare(campo)
    # origem da espinha: 10 × 10 posições dentro do período da rede
    A, B = np.array([2 * BLOCO_L, 2 * BLOCO_L]), np.array([BLOCO_L, -BLOCO_L])
    x0, y0 = campo.bounds[:2]
    base = np.array([math.floor(x0 / 0.4) * 0.4, math.floor(y0 / 0.4) * 0.4])
    cands = [base + s * A + t * B for s in np.arange(0, 1, 0.1) for t in np.arange(0, 1, 0.1)]
    # alinhado às arestas retas mais compridas do campo (a espinha encosta sem corte nos dois sentidos)
    hs, vs = Counter(), Counter()
    cs = list(campo.exterior.coords) if campo.geom_type == "Polygon" else \
        [q for g in campo.geoms for q in g.exterior.coords]
    for (xa, ya), (xb, yb) in zip(cs, cs[1:]):
        if abs(ya - yb) < 1e-4:
            hs[round(ya, 3)] += abs(xb - xa)
        elif abs(xa - xb) < 1e-4:
            vs[round(xa, 3)] += abs(yb - ya)
    for Y, _ in hs.most_common(3):
        for X, _ in vs.most_common(3):
            for i in range(2):
                for j in range(2):
                    cands.append(np.array([X + i * BLOCO_L, Y + j * BLOCO_L]))
    melhor = None
    for o in cands:
        c = _custo(campo, o)
        if melhor is None or c[0] < melhor[0][0]:
            melhor = (c, o)
    (_, n_peq, n_corte), o = melhor
    AA, BB, px, py, H, V = _espinha(o, *campo.bounds)
    dH, cH = _classificar(campo, H)
    dV, cV = _classificar(campo, V)
    mask = dH.astype(int) + 2 * dV.astype(int)
    rede = [[int(a), int(b), int(k)] for a, b, k in zip(AA[mask > 0], BB[mask > 0], mask[mask > 0])]
    cortes = []
    for G, c in ((H, cH), (V, cV)):
        for g in shapely.intersection(G[c], campo):
            for h in getattr(g, "geoms", [g]):
                if h.geom_type == "Polygon" and h.area > 1e-6:
                    cortes.append((h, "corte" if h.area >= PECA_MIN * A_BLOCO else "pequena", "campo"))
    for g, tp, _ in pecas_b:
        if tp == "corte":
            cortes.append((g, "corte" if g.area >= PECA_MIN * A_BLOCO else "pequena", "borda"))
    borda_int = [(g, cc) for g, tp, cc in pecas_b if tp == "borda"]
    n_int = int(dH.sum() + dV.sum())
    area_pecas = n_int * A_BLOCO + sum(g.area for g, _ in borda_int) + sum(g.area for g, t, _ in cortes if t == "corte")
    peq_area = sum(g.area for g, t, _ in cortes if t == "pequena")
    area_furos = sum(f.intersection(P_bruto).area for f in furos)
    area_cis = sum(f.intersection(P_bruto).area for f in recortes)
    enchimento = max(P_bruto.area - area_furos - area_cis - area_pecas - peq_area, 0.0)    # sobras junto às paredes
    out = {
        "origem": [round(float(o[0]), 4), round(float(o[1]), 4)],
        "rede": rede,
        "borda": [[round(c[0], 3), round(c[1], 3), round(c[2], 4)] for _, c in borda_int],
        "cortes": [{"p": [[round(x, 3), round(y, 3)] for x, y in list(g.exterior.coords)[:-1]], "t": t, "de": de,
                    "a": round(g.area, 5)} for g, t, de in cortes],
        "n_inteiros": n_int, "n_borda": len(borda_int),
        "n_cortes": sum(1 for _, t, _ in cortes if t == "corte"), "n_pequenas": sum(1 for _, t, _ in cortes if t == "pequena"),
        "area_m2": round(P_bruto.area - area_furos, 3),
        "caixas_m2": round(area_cis, 3),
        "area_blocos_m2": round(area_pecas, 3),
        "enchimento_m2": round(enchimento + peq_area, 3),
        "contorno": [[round(x, 3), round(y, 3)] for x, y in list(S.exterior.coords)[:-1]],
        "furos": [[[round(x, 3), round(y, 3)] for x, y in list(f.exterior.coords)[:-1]] for f in furos],
    }
    if log:
        log(f"    espinha: origem ({o[0]:.3f}; {o[1]:.3f}); {n_int} inteiros, {len(borda_int)} na borda, "
            f"{out['n_cortes']} cortados, {out['n_pequenas']} pequenos (enchimento)")
    return out


def _contencao(P, dados, vid, cv, nome):
    """Onde o piso acaba sem parede: portões e portas para fora (guia de concreto), portas para dentro (a soleira
    da porta contém) e passagens abertas para outro ambiente (guia ou soleira de concreto)."""
    out = []
    for v in dados["vaos"]:
        if v["vista"] != vid or v.get("tipo") != "porta" or nome not in (v.get("ambientes") or []):
            continue
        outros = [x for x in v["ambientes"] if x != nome]
        r = v.get("retangulo")
        pts = None
        if r:
            (x0, y0), (x1, y1) = cv(r[:2]), cv(r[2:])
            pts = [[x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]] if abs(x1 - x0) >= abs(y1 - y0) else [[(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1]]
        out.append({"tipo": "soleira" if outros else "guia", "comp_m": round(v["largura_m"], 2), "pts": pts and _r3(pts),
                    "onde": f"porta para {outros[0]} ({_br(v['largura_m'])} m)" if outros else
                    f"{'portão' if v['largura_m'] >= 2 else 'porta externa'} de {_br(v['largura_m'])} m"})
    for mu in dados.get("muros_inclinados", []):
        vao = mu.get("vao")
        if mu["vista"] != vid or not vao or vao.get("tipo") != "porta":
            continue
        ln = LineString([cv(mu["eixo"][:2]), cv(mu["eixo"][2:])])
        if ln.distance(P) > 0.3:
            continue
        out.append({"tipo": "guia", "comp_m": round(vao["largura_m"], 2), "pts": _r3([ln.coords[0], ln.coords[-1]]),
                    "onde": f"{'portão' if vao['largura_m'] >= 2 else 'porta externa'} de {_br(vao['largura_m'])} m (muro inclinado)"})
    for b in dados["ambientes"]:
        if b["vista"] != vid or b["nome"] == nome or not b.get("poligono"):
            continue
        Pb = Polygon([cv(q) for q in b["poligono"]]).buffer(0)
        g = P.exterior.intersection(Pb.buffer(0.05))
        if g.length >= 0.5:
            ls = list(getattr(g, "geoms", [g]))
            out.append({"tipo": "guia", "comp_m": round(g.length, 2), "pts": _r3([ls[0].coords[0], ls[-1].coords[-1]]),
                        "onde": f"passagem aberta para {b['nome']} ({_br(g.length)} m)"})
    return out


def ler_piso(dados, cobertas=None, log=print):
    """{"pavimentos": {vista: paginação + áreas}, "premissas": ...} para as garagens do modelo."""
    from .eletrica import conv_modelo
    pavs = {}
    for a in dados["ambientes"]:
        if "Garagem" not in a["nome"] or not a.get("poligono"):
            continue
        vid = a["vista"]
        cv = conv_modelo(dados, vid)
        P = Polygon([cv(q) for q in a["poligono"]]).buffer(0)
        furos = _furos(a, cv)
        # caixas de inspeção do esgoto no piso: tampa + requadro de concreto (o bloco é cortado em volta)
        cis = []
        for c in ((dados.get("hidraulica") or {}).get("esgoto") or {}).get("caixas_inspecao") or []:
            if c.get("vista") != vid:
                continue
            x, y = cv(c["xy"])
            h = c["lado_m"] / 2 + REQUADRO
            q = box(x - h, y - h, x + h, y + h)
            if P.contains(q.centroid):
                cis.append(q)
        log(f"  piso intertravado · {a['pavimento']} ({P.area:.2f} m²; {len(cis)} caixas de inspeção)")
        pg = paginar(P, furos, recortes=cis, log=log)
        pg["caixas_inspecao"] = [_r3(list(q.exterior.coords)[:-1]) for q in cis]
        cob = Polygon(cobertas[vid]).buffer(0) if cobertas and vid in cobertas else None
        pg["coberta_m2"] = round(cob.intersection(P).area, 2) if cob is not None else None
        pg["descoberta_m2"] = round(P.area - cob.intersection(P).area, 2) if cob is not None else None
        pg["contencao"] = _contencao(P, dados, vid, cv, a["nome"])
        pg["pavimento"] = a["pavimento"]
        pg["ambiente"] = a["nome"]
        pavs[vid] = pg
    if not pavs:
        return None
    return {"pavimentos": pavs, "premissas": PREMISSAS, "bloco": [BLOCO_C, BLOCO_L, ESPESSURA], "junta": JUNTA,
            "totais": totais(pavs)}


def totais(pavs):
    t = Counter()
    for pg in pavs.values():
        for k in ("area_m2", "area_blocos_m2", "enchimento_m2", "caixas_m2", "n_inteiros", "n_borda", "n_cortes", "n_pequenas"):
            t[k] += pg[k]
        t["guia_m"] += sum(c["comp_m"] for c in pg["contencao"] if c["tipo"] == "guia")
        t["descoberta_m2"] += pg.get("descoberta_m2") or 0
        t["caixas_un"] += len(pg.get("caixas_inspecao") or [])
    t = {k: round(v, 3) for k, v in t.items()}
    # consumo de blocos: inteiros + um bloco por peça cortada (a sobra do corte não se reaproveita) + 2% de quebra
    t["blocos_un"] = int(round((t["n_inteiros"] + t["n_borda"] + t["n_cortes"]) * 1.02))
    t["blocos_m2"] = round(t["blocos_un"] * A_BLOCO, 2)
    return t


# ---------------------------------------------------------------- orçamento, conferência e planilha
SINAPI = {"pavimento": {0.08: 92398, 0.06: 92397}, "bloco": {0.08: 36170, 0.06: 36155}, "subleito": 100576,
          "base": 96396, "guia": 94273}
COEF_BLOCO_SINAPI = 1.0041          # m² de bloco por m² de pavimento na composição


def orcamento_linhas(piso, sin, k):
    """Linhas do orçamento do piso (grupo 'Piso intertravado'), no formato das outras disciplinas."""
    t = piso["totais"]
    A = t["area_m2"] - t.get("caixas_m2", 0)          # sem as tampas das caixas de inspeção e o requadro
    C, I = sin["composicoes"], sin["insumos"]
    linhas, falta = [], []

    def add(item, cod, qtd, nota="", insumo=False):
        c = (I if insumo else C).get(str(cod))
        if not c or not c[k]:
            falta.append(item)
            return
        linhas.append({"grupo": "Piso intertravado", "item": item, "sinapi": cod, "descr": c[0], "un": str(c[1]).lower(),
                       "qtd": round(qtd, 3), "preco": round(c[k], 2), "custo": round(qtd * c[k], 2), "nota": nota})
    add("Regularização e compactação do subleito", SINAPI["subleito"], A, "solo argiloso (confirmar pela sondagem)")
    add("Base de brita graduada simples, 15 cm", SINAPI["base"], A * 0.15, "exclusive carga e transporte da brita")
    add(f"Pavimento intertravado, bloco 20 × 10 cm, {ESPESSURA * 100:.0f} cm (areia, rejunte, compactação)",
        SINAPI["pavimento"][ESPESSURA], A, "inclui areia de assentamento, pó de pedra e placa vibratória")
    extra = t["blocos_m2"] - COEF_BLOCO_SINAPI * A
    if extra > 0:
        add("Blocos a mais pelos cortes da paginação", SINAPI["bloco"][ESPESSURA], extra,
            f"paginação: {t['blocos_un']} blocos ({t['n_cortes']} cortados, um bloco por corte, + 2% de quebra) "
            f"= {_br(t['blocos_m2'])} m²; a composição já tem {COEF_BLOCO_SINAPI} m²/m²", insumo=True)
    if t.get("guia_m"):
        add("Guia de concreto de contenção (portões e passagens abertas)", SINAPI["guia"], t["guia_m"],
            "guia pré-moldada 100 × 15 × 13 × 30 cm")
    return linhas, falta


def conferir(piso, dados):
    G = "Garagem"
    t = piso["totais"]
    pv = piso["pavimentos"].values()
    out = []
    soma = t["area_blocos_m2"] + t["enchimento_m2"] + t.get("caixas_m2", 0)
    out.append((G, "Piso intertravado: peças da paginação × área do piso das garagens",
                f"piso {_br(t['area_m2'])} m² (sem os pilares); blocos {_br(t['area_blocos_m2'])} m² + enchimento "
                f"{_br(t['enchimento_m2'])} m²" + (f" + {t['caixas_un']} caixas de inspeção com requadro {_br(t['caixas_m2'])} m²"
                                                    if t.get("caixas_un") else ""), abs(soma - t["area_m2"]) <= 0.005 * t["area_m2"]))
    n = t["n_inteiros"] + t["n_borda"] + t["n_cortes"] + t["n_pequenas"]
    out.append((G, "Piso intertravado: peças menores que 1/4 do bloco (não se assentam)",
                f"{t['n_pequenas']} de {n} peças ({_br(t['n_pequenas'] / n * 100, 1)}%), junto ao muro inclinado, às paredes fora do "
                f"esquadro, aos pilares e às caixas de inspeção: enchimento com concreto ({_br(t['enchimento_m2'])} m²)", t["n_pequenas"] <= 0.01 * n))
    out.append((G, "Bloco do piso × NBR 9781 (veículos leves: espessura de 6 cm ou mais, resistência de 35 MPa ou mais)",
                f"retangular 20 × 10 cm, {ESPESSURA * 100:.0f} cm, 35 MPa", ESPESSURA >= 0.06))
    cont = [c for p in pv for c in p["contencao"]]
    out.append((G, "Contenção do piso intertravado em todo o contorno",
                "paredes, muros e pilares; " + "; ".join(f"{c['onde']}: {'guia de concreto' if c['tipo'] == 'guia' else 'soleira da porta'}"
                                                         for c in cont), True))
    cis = [(p["pavimento"], Polygon(q)) for p in pv for q in p.get("caixas_inspecao") or []]
    if cis:
        vagas = (dados.get("garagem") or {}).get("vagas") or []
        dentro = []
        for pav, q in cis:
            v = next((v for v in vagas if v["pavimento"] == pav and box(*v["xy"][0], *v["xy"][2]).intersects(q.buffer(-0.05))), None)
            if v:
                dentro.append(v["numero"])
        out.append((G, "Caixas de inspeção do esgoto no piso da garagem (projeto sanitário)",
                    f"{len(cis)} caixas ({', '.join(f'{k} {n}' for k, n in Counter(c[0].replace('Pavimento ', '') for c in cis).items())}); "
                    + (f"{len(dentro)} dentro de vagas ({', '.join(sorted(dentro))}): tampa para tráfego de veículos. " if dentro else "")
                    + "Paginação cortada em volta da tampa com requadro de concreto de 10 cm", True))
    desc = [(p["pavimento"], p.get("descoberta_m2")) for p in pv if p.get("descoberta_m2")]
    if desc:
        out.append((G, "Drenagem do piso da garagem descoberta (caimento e grelhas)",
                    "descoberto: " + ", ".join(f"{a.replace('Pavimento ', '')} {_br(b)} m²" for a, b in desc)
                    + ". A arquitetura marca o piso em nível (-2,65 no subsolo e +0,08 no térreo); nem ela nem o projeto sanitário têm "
                    "ralo ou grelha na garagem, e não há projeto de águas pluviais. Definir caimento e grelhas", False))
    return out


def abas(wb, dados, cabecalho):
    piso = (dados.get("garagem") or {}).get("piso")
    if not piso:
        return
    from openpyxl.styles import Font
    ws = wb.create_sheet("Piso da garagem")
    cabecalho(ws, ["Pavimento", "Área (m²)", "Coberta (m²)", "Descoberta (m²)", "Blocos inteiros (campo)", "Blocos inteiros (borda)",
                   "Peças cortadas", "Peças < 1/4 (enchimento)", "Área de blocos (m²)", "Enchimento (m²)", "Contenção"],
              [18, 11, 12, 14, 14, 14, 12, 14, 14, 13, 70])
    for p in piso["pavimentos"].values():
        ws.append([p["pavimento"], p["area_m2"], p.get("coberta_m2"), p.get("descoberta_m2"), p["n_inteiros"], p["n_borda"], p["n_cortes"],
                   p["n_pequenas"], p["area_blocos_m2"], p["enchimento_m2"],
                   "; ".join(f"{c['onde']} ({'guia' if c['tipo'] == 'guia' else 'soleira'})" for c in p["contencao"])])
    t = piso["totais"]
    ws.append(["Total", t["area_m2"], None, t.get("descoberta_m2"), t["n_inteiros"], t["n_borda"], t["n_cortes"], t["n_pequenas"],
               t["area_blocos_m2"], t["enchimento_m2"], f"guias: {_br(t.get('guia_m', 0))} m"])
    for c in ws[ws.max_row]:
        c.font = Font(bold=True)
    r = ws.max_row + 2
    ws.cell(row=r, column=1, value=f"Blocos a comprar: {t['blocos_un']} ({_br(t['blocos_m2'])} m²) = inteiros + um bloco por peça cortada + 2% de quebra").font = Font(bold=True)
    r += 2
    ws.cell(row=r, column=1, value="Premissas (decisão do proprietário: piso intertravado; o projeto não especifica o piso da garagem)").font = Font(bold=True, size=12, color="0F6E56")
    for k, v in piso["premissas"].items():
        r += 1
        ws.cell(row=r, column=1, value=k.replace("_", " "))
        ws.cell(row=r, column=2, value=v)


def dados_3d(pg):
    """Paginação compacta para o 3D e a planta: a rede da espinha em sequências [b, a0, n, máscara], a fiada de
    borda [x, y, ângulo], os cortes [tipo, x0, y0, x1, y1, ...] (0 = corte, 1 = enchimento) e as caixas."""
    runs = []
    por_b = {}
    for a, b, m in sorted(pg["rede"], key=lambda r: (r[1], r[0])):
        por_b.setdefault(b, []).append((a, m))
    for b, lista in por_b.items():
        a0, m0, n = lista[0][0], lista[0][1], 1
        for a, m in lista[1:]:
            if a == a0 + n and m == m0:
                n += 1
            else:
                runs.append([b, a0, n, m0])
                a0, m0, n = a, m, 1
        runs.append([b, a0, n, m0])
    f = lambda pts: [round(c, 3) for p in pts for c in p]
    return {"o": pg["origem"], "L": BLOCO_L, "C": BLOCO_C, "e": ESPESSURA, "r": runs, "b": pg["borda"],
            "c": [[0 if c["t"] == "corte" else 1, *f(c["p"])] for c in pg["cortes"]],
            "k": [f(q) for q in pg.get("caixas_inspecao") or []], "s": f(pg["contorno"]),
            "n": [pg["n_inteiros"], pg["n_borda"], pg["n_cortes"], pg["n_pequenas"]], "a": pg["area_m2"],
            "desc": pg.get("descoberta_m2")}
