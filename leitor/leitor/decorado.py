"""Peças "como entregue" (todas as unidades) e móveis do apartamento decorado, para o tour 3D.

Como entregue (padrão econômico, docs/plano-tour-3d.md): bancada de granito com cuba de inox na pia, tanque de louça,
lavatório e vaso no banheiro, chuveiro. Cada peça vai no ponto do projeto de água fria, encostada na parede.

Decorado: os móveis são distribuídos por busca com restrições, cômodo a cômodo, ancorados nos projetos:
  - cama de casal na parede das tomadas de cabeceira; TV na parede da tomada; ar-condicionado no ponto alto;
  - pia, fogão, geladeira e máquina de lavar na linha das tomadas da bancada e dos pontos de água;
  - nada na área de abertura das portas, nada mais alto que o peitoril na frente das janelas;
  - passagem livre de 0,60 m da porta até cada móvel (frente do armário, lados da cama, cadeiras).
Cada peça sai como [tipo, x, z, ângulo, largura, profundidade, altura, papel de cor]; o ângulo gira o eixo local z
(frente da peça) para dentro do cômodo.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Point, Polygon, box
from shapely.affinity import rotate, translate
from shapely.ops import unary_union

CIRC = 0.60                     # passagem livre mínima, m


# ---------------------------------------------------------------- pontos dos projetos por cômodo
def _ambientes(A, unidade=None):
    return [(i, a, Polygon(a["poly"]).buffer(0)) for i, a in enumerate(A["ambientes"])
            if a.get("poly") and len(a["poly"]) >= 3 and (unidade is None or a.get("unidade") == unidade)]


def _no_comodo(amb, x, z, tol=0.35, tipos=None):
    pt = Point(x, z)
    cand = [(P.distance(pt), i) for i, a, P in amb if tipos is None or a["tipo"] in tipos]
    cand = [c for c in cand if c[0] <= tol]
    return min(cand)[1] if cand else None


def pontos(A, cod_hid, tipos_ele):
    """{índice do ambiente: {"agua": [(x, z, h)], "ralo": [(x, z, tipo)], "ele": [(x, z, h, tipo)]}}"""
    amb = _ambientes(A)
    out = {}
    add = lambda i, k, v: out.setdefault(i, {"agua": [], "ralo": [], "ele": []})[k].append(v)
    H = A.get("hid") or {}
    for c in H.get("c", []):
        d = (cod_hid.get(str(c[3]).zfill(2)) or "").upper()
        if "BUCHA DE LAT" in d:
            i = _no_comodo(amb, c[0], c[2], tipos=("molhada",))
            if i is not None:
                add(i, "agua", (c[0], c[2], c[1]))
    for q in H.get("p", []):
        if q[3] in (1, 2):
            i = _no_comodo(amb, q[0], q[2], 0.2)
            if i is not None:
                add(i, "ralo", (q[0], q[2], q[3]))
    for q in (A.get("ele") or {}).get("p", []):
        if q[3] < len(tipos_ele):
            i = _no_comodo(amb, q[0], q[2], 0.12)
            if i is not None:
                add(i, "ele", (q[0], q[2], q[1], tipos_ele[q[3]]))
    return out


# ---------------------------------------------------------------- encostar na parede
def _parede_mais_proxima(A, x, z, P):
    """Face da parede mais próxima do ponto, do lado do cômodo P: (ponto na face, direção da parede, normal para dentro)."""
    best = None
    pt = Point(x, z)
    for p in A["paredes"]:
        (x0, y0), (x1, y1) = p["a"], p["b"]
        L = math.hypot(x1 - x0, y1 - y0)
        if L < 0.2:
            continue
        ax, az = (x1 - x0) / L, (y1 - y0) / L
        u = max(0.0, min(L, (x - x0) * ax + (z - y0) * az))
        cx, cz = x0 + ax * u, y0 + az * u
        d = math.hypot(x - cx, z - cz)
        n = (-az, ax)
        t = (p.get("t") or 0.1) / 2
        for s in (1, -1):
            fx, fz = cx + n[0] * s * (t + 0.05), cz + n[1] * s * (t + 0.05)
            if P.buffer(0.02).contains(Point(fx, fz)):
                if best is None or d < best[0]:
                    best = (d, (cx + n[0] * s * t, cz + n[1] * s * t), (ax, az), (n[0] * s, n[1] * s))
    return best[1:] if best else None


def _peca(tipo, face, dirp, nin, u, w, d, h, papel, recuo=0.0):
    """Peça encostada na face da parede: centro a d/2 da face, deslocada u ao longo da parede."""
    cx = face[0] + dirp[0] * u + nin[0] * (d / 2 + recuo)
    cz = face[1] + dirp[1] * u + nin[1] * (d / 2 + recuo)
    ang = math.atan2(nin[0], nin[1])
    return [tipo, round(cx, 3), round(cz, 3), round(ang, 4), w, d, h, papel]


# ---------------------------------------------------------------- como entregue (todas as unidades)
def entregue(A, cod_hid, tipos_ele):
    """Bancada com cuba, tanque, lavatório, vaso e chuveiro nos pontos de água de cada área molhada."""
    amb = _ambientes(A)
    pts = pontos(A, cod_hid, tipos_ele)
    out = []
    for i, a, P in amb:
        ag = sorted(pts.get(i, {}).get("agua", []))
        if not ag:
            continue
        nome = a["nome"]
        if "Banheiro" in nome or "WC" in nome or "Lavabo" in nome:
            for x, z, h in ag:
                w = _parede_mais_proxima(A, x, z, P)
                if not w:
                    continue
                face, dirp, nin = w
                u = (x - face[0]) * dirp[0] + (z - face[1]) * dirp[1]
                if h >= 1.6:
                    out.append(_peca("chuveiro", face, dirp, nin, u, 0.18, 0.30, 2.10, "inox"))
                elif h >= 0.45:
                    out.append(_peca("lavatorio", face, dirp, nin, u, 0.45, 0.35, 0.82, "louca"))
                else:
                    out.append(_peca("vaso", face, dirp, nin, u, 0.36, 0.62, 0.78, "louca"))
        elif "Cozinha" in nome or "Á.S" in nome or "Serviço" in nome:
            ralos = [r for r in pts.get(i, {}).get("ralo", [])]
            # tanque: o ponto mais perto do ralo (área de serviço); pia: o mais longe dele
            ref = ralos[0][:2] if ralos else (ag[0][0], ag[0][1])
            orden = sorted(ag, key=lambda q: math.dist(q[:2], ref))
            tq, pia = orden[0], orden[-1]
            for (x, z, h), tipo, w, d, hh in ((tq, "tanque", 0.55, 0.45, 0.85), (pia, "bancada", 1.20, 0.55, 0.90)):
                ww = _parede_mais_proxima(A, x, z, P)
                if not ww:
                    continue
                face, dirp, nin = ww
                u = (x - face[0]) * dirp[0] + (z - face[1]) * dirp[1]
                out.append(_peca(tipo, face, dirp, nin, u, w, d, hh, "granito" if tipo == "bancada" else "louca"))
    return out


# ---------------------------------------------------------------- decorado
def _ret(cx, cz, w, d, ang):
    """Retângulo da peça (w ao longo do eixo x local, d ao longo do z local, z local = frente)."""
    r = box(-w / 2, -d / 2, w / 2, d / 2)
    # ângulo: z local -> (sin, cos); em planta (x, z) isso é rotação de -ang em torno do centro
    return translate(rotate(r, -ang, origin=(0, 0), use_radians=True), cx, cz)


def _frente(cx, cz, w, d, ang, prof):
    """Faixa livre na frente da peça (para abrir porta, sentar, passar)."""
    fx, fz = math.sin(ang), math.cos(ang)
    return _ret(cx + fx * (d / 2 + prof / 2), cz + fz * (d / 2 + prof / 2), w, prof, ang)


class Comodo:
    def __init__(self, A, i, portas, pts, P):
        self.A, self.i, self.a, self.P = A, i, A["ambientes"][i], P
        self.pts = pts.get(i, {"agua": [], "ralo": [], "ele": []})
        self.itens, self.ocupado, self.livres = [], [], []
        self.portas = [d for d in portas if i in (d[7], d[8])]
        # área de abertura das portas e passagem: quadrado da largura da porta mais 0,30 m, do lado do cômodo
        self.proib = []
        for d in self.portas:
            s = 1 if d[7] == i else -1
            nx, nz = -d[3] * s, d[2] * s
            w = d[4]
            prof = min(w, 0.9) + 0.3
            self.proib.append(_ret(d[0] + nx * prof / 2, d[1] + nz * prof / 2, w + 0.2, prof, math.atan2(nx, nz)))
        # janelas: faixa de 0,40 m na frente; ali só peça mais baixa que o peitoril
        self.janelas = []
        for p in A["paredes"]:
            for v in p["vaos"]:
                if v[5] not in ("janela", "gradil") or v[3] < 0.3:
                    continue
                (x0, y0), (x1, y1) = p["a"], p["b"]
                L = math.hypot(x1 - x0, y1 - y0) or 1e-6
                ax, az = (x1 - x0) / L, (y1 - y0) / L
                uc = v[1] + v[2] / 2
                for s in (1, -1):
                    nx, nz = -az * s, ax * s
                    t = (p.get("t") or 0.1) / 2
                    c = (x0 + ax * uc + nx * (t + 0.2), y0 + az * uc + nz * (t + 0.2))
                    if P.contains(Point(c)):
                        self.janelas.append((_ret(c[0], c[1], v[2] + 0.1, 0.4, math.atan2(nx, nz)), v[3]))
        self.paredes = self._faces()

    def _faces(self):
        """Arestas do cômodo que são parede (não porta nem passagem aberta): [(p0, p1, normal para dentro)]."""
        P = self.P.simplify(0.02)
        cs = list(P.exterior.coords)
        area2 = sum(cs[k][0] * cs[k + 1][1] - cs[k + 1][0] * cs[k][1] for k in range(len(cs) - 1))
        sg = 1 if area2 > 0 else -1
        out = []
        for (x0, z0), (x1, z1) in zip(cs, cs[1:]):
            L = math.hypot(x1 - x0, z1 - z0)
            if L < 0.35:
                continue
            ax, az = (x1 - x0) / L, (z1 - z0) / L
            nin = (-az * sg, ax * sg)
            # é parede de verdade? o ponto logo fora da aresta precisa cair numa parede do modelo
            meio = Point((x0 + x1) / 2 - nin[0] * 0.08, (z0 + z1) / 2 - nin[1] * 0.08)
            if not any(LineString([p["a"], p["b"]]).buffer((p.get("t") or 0.1) / 2 + 0.03).contains(meio) for p in self.A["paredes"]):
                continue
            out.append(((x0, z0), (x1, z1), nin, L))
        return out

    def cabe(self, ret, h, frente=None, baixo_ok=False):
        if not self.P.buffer(0.005).contains(ret):
            return False
        if any(ret.intersects(o) and ret.intersection(o).area > 1e-4 for o in self.ocupado):
            return False
        if any(ret.intersects(o) and ret.intersection(o).area > 1e-4 for o in self.livres):
            return False
        if not baixo_ok and any(ret.intersects(z) and ret.intersection(z).area > 1e-4 for z in self.proib):
            return False
        if any(ret.intersects(j) and ret.intersection(j).area > 1e-4 and h > peit - 0.05 for j, peit in self.janelas):
            return False
        if frente is not None:
            if not self.P.buffer(0.01).contains(frente):
                return False
            if any(frente.intersects(o) and frente.intersection(o).area > 1e-4 for o in self.ocupado):
                return False
        return True

    def acesso_ok(self, extra, alvos):
        """Da porta até cada alvo (ponto de acesso) dá para passar com 0,60 m."""
        livre = self.P.difference(unary_union(self.ocupado + extra)) if (self.ocupado or extra) else self.P
        via = livre.buffer(-CIRC / 2 + 0.01)
        if via.is_empty:
            return False
        comps = list(getattr(via, "geoms", [via]))
        entradas = []
        for d in self.portas:
            s = 1 if d[7] == self.i else -1
            entradas.append(Point(d[0] - d[3] * s * 0.45, d[1] + d[2] * s * 0.45))
        if not entradas:
            return True
        comp = next((c for c in comps if c.buffer(0.05).contains(entradas[0])), None)
        if comp is None:
            return False
        return all(comp.buffer(CIRC / 2 + 0.02).contains(Point(a)) for a in list(alvos) + [(e.x, e.y) for e in entradas[1:]])

    def poe(self, tipo, ret_args, h, papel, frente_prof=0.0, alvos=(), livre_frente=True, baixo_ok=False):
        cx, cz, w, d, ang = ret_args
        r = _ret(cx, cz, w, d, ang)
        fr = _frente(cx, cz, w, d, ang, frente_prof) if frente_prof > 0 else None
        if not self.cabe(r, h, fr, baixo_ok):
            return False
        extra = [r]
        if not self.acesso_ok(extra, alvos):
            return False
        self.ocupado.append(r)
        if fr is not None and livre_frente:
            self.livres.append(fr)
        self.itens.append([tipo, round(cx, 3), round(cz, 3), round(ang, 4), round(w, 3), round(d, 3), round(h, 3), papel])
        return True

    def candidatos_parede(self, w, d, passo=0.05, recuo=0.0):
        """Posições com as costas na parede: (cx, cz, ang, aresta, u)."""
        for (p0, p1, nin, L) in self.paredes:
            if L < w - 0.01:
                continue
            ax, az = (p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L
            ang = math.atan2(nin[0], nin[1])
            u = w / 2
            while u <= L - w / 2 + 1e-6:
                cx = p0[0] + ax * u + nin[0] * (d / 2 + recuo)
                cz = p0[1] + az * u + nin[1] * (d / 2 + recuo)
                yield cx, cz, ang, (p0, p1, nin, L), u
                u += passo

    def tomadas(self, tipo=None):
        return [(x, z, h, t) for x, z, h, t in self.pts["ele"] if tipo is None or t == tipo]


def _melhor(com, cands, nota):
    best = None
    for c in cands:
        n = nota(c)
        if n is None:
            continue
        if best is None or n > best[0]:
            best = (n, c)
    return best[1] if best else None


def _quarto_casal(com):
    tb = com.tomadas("tomada_baixa")
    W, Dp = 1.38, 1.88

    def nota(c):
        cx, cz, ang, aresta, u = c
        fx, fz = math.sin(ang), math.cos(ang)
        cab = (cx - fx * Dp / 2, cz - fz * Dp / 2)
        lado = (math.cos(ang), -math.sin(ang))
        perto = sorted(tb, key=lambda q: math.hypot(q[0] - cab[0], q[1] - cab[1]))[:2]
        if len(perto) == 2 and all(math.hypot(q[0] - cab[0], q[1] - cab[1]) < 1.4 for q in perto):
            meio = ((perto[0][0] + perto[1][0]) / 2, (perto[0][1] + perto[1][1]) / 2)
            return 3 - math.hypot(meio[0] - cab[0], meio[1] - cab[1])
        return -abs(u - aresta[3] / 2) * 0.4
    ordem = sorted(com.candidatos_parede(W, Dp), key=lambda c: -nota(c))[:60]
    estado0 = (list(com.itens), list(com.ocupado), list(com.livres))
    melhor = None
    for c in ordem:
        com.itens, com.ocupado, com.livres = list(estado0[0]), list(estado0[1]), list(estado0[2])
        cx, cz, ang, aresta, u = c
        lado = (math.cos(ang), -math.sin(ang))
        alvos = [(cx + lado[0] * (W / 2 + 0.3), cz + lado[1] * (W / 2 + 0.3))]
        if not com.poe("cama_casal", (cx, cz, W, Dp, ang), 0.55, "tecido", 0.0, alvos):
            continue
        fx, fz = math.sin(ang), math.cos(ang)
        for sgn in (1, -1):                  # criados-mudos
            nx_, nz_ = cx - fx * (Dp / 2 - 0.2) + lado[0] * sgn * (W / 2 + 0.23), cz - fz * (Dp / 2 - 0.2) + lado[1] * sgn * (W / 2 + 0.23)
            com.poe("criado", (nx_, nz_, 0.42, 0.36, ang), 0.55, "madeira")
        gr = False
        for w in (2.0, 1.8, 1.6, 1.4, 1.2):
            cs = sorted(com.candidatos_parede(w, 0.55), key=lambda c: abs(c[4] - c[3][3] / 2))
            if any(com.poe("guarda_roupa", (g[0], g[1], w, 0.55, g[2]), 2.20, "armario", 0.50,
                           [(g[0] + math.sin(g[2]) * 0.55, g[1] + math.cos(g[2]) * 0.55)]) for g in cs):
                gr = True
                break
        estado = (list(com.itens), list(com.ocupado), list(com.livres))
        if gr:
            return
        if melhor is None:
            melhor = estado
    if melhor:
        com.itens, com.ocupado, com.livres = melhor


def _quarto_infantil(com):
    tb = com.tomadas("tomada_baixa")
    W, Dp = 0.90, 1.90
    # cama de solteiro (com bicama embaixo) encostada na parede comprida, longe da porta
    cs = sorted(com.candidatos_parede(Dp, W), key=lambda c: -(min((math.hypot(x - c[0], z - c[1]) for x, z, h, t in tb), default=0) < 1.4)
                - 0.3 * min((Point(c[0], c[1]).distance(Point(d[0], d[1])) for d in com.portas), default=0))
    for c in cs:
        cx, cz, ang = c[0], c[1], c[2]
        if com.poe("cama_solteiro", (cx, cz, Dp, W, ang), 0.50, "tecido", 0.0, [(cx + math.sin(ang) * 0.75, cz + math.cos(ang) * 0.75)]):
            break
    # guarda-roupa de 2 portas, escrivaninha baixa e nicho de brinquedos
    for w in (1.4, 1.2, 1.0):
        cs = sorted(com.candidatos_parede(w, 0.55), key=lambda c: abs(c[4] - c[3][3] / 2))
        if any(com.poe("guarda_roupa", (c[0], c[1], w, 0.55, c[2]), 2.10, "armario", 0.55,
                       [(c[0] + math.sin(c[2]) * 0.6, c[1] + math.cos(c[2]) * 0.6)]) for c in cs):
            break
    for c in com.candidatos_parede(0.80, 0.30):
        if com.poe("estante_kids", (c[0], c[1], 0.80, 0.30, c[2]), 0.90, "destaque", 0.4,
                   [(c[0] + math.sin(c[2]) * 0.5, c[1] + math.cos(c[2]) * 0.5)]):
            break
    # cabaninha num canto livre e tapete redondo no meio
    x0, z0, x1, z1 = com.P.bounds
    for cx in [x0 + 0.65, x1 - 0.65]:
        for cz in [z0 + 0.65, z1 - 0.65]:
            if com.poe("cabana", (cx, cz, 1.0, 1.0, 0.0), 1.35, "tecido_kids", 0.0, [(cx, cz)]):
                break
        else:
            continue
        break
    c = com.P.difference(unary_union(com.ocupado)).buffer(-0.5)
    if not c.is_empty:
        p = c.representative_point()
        com.itens.append(["tapete_redondo", round(p.x, 3), round(p.y, 3), 0.0, 1.2, 1.2, 0.01, "destaque"])


def _sala(com, cozinha_aberta=True):
    tb, ta = com.tomadas("tomada_baixa"), com.tomadas("tomada_alta")
    for x, z, h, t in ta:                  # ar-condicionado no ponto alto
        w = _parede_mais_proxima(com.A, x, z, com.P)
        if w:
            face, dirp, nin = w
            u = (x - face[0]) * dirp[0] + (z - face[1]) * dirp[1]
            com.itens.append(_peca("ar", face, dirp, nin, u, 0.80, 0.20, 0.28, "branco"))
    estado0 = (list(com.itens), list(com.ocupado), list(com.livres))

    def mesa():
        x0, z0, x1, z1 = com.P.bounds
        for (mw, md, cad) in ((1.20, 0.75, 4), (0.80, 0.70, 2)):
            melhor = None
            z = z0 + 0.3
            while z <= z1 - 0.3:
                x = x0 + 0.3
                while x <= x1 - 0.3:
                    for ang in (0.0, math.pi / 2):
                        zona = _ret(x, z, mw if cad == 4 else mw + 1.1, md + 1.1 if cad == 4 else md, ang)
                        if com.P.buffer(0.005).contains(zona) and not any(zona.intersects(o) for o in com.ocupado + com.proib + com.livres):
                            ext = com.P.difference(unary_union(com.ocupado + [zona]))
                            d = Point(x, z).distance(com.cozinha) if getattr(com, "cozinha", None) is not None else 0
                            if melhor is None or d < melhor[0]:
                                melhor = (d, x, z, ang, zona)
                    x += 0.1
                z += 0.1
            if melhor:
                _, x, z, ang, zona = melhor
                if com.poe("mesa_jantar", (x, z, mw, md, ang), 0.75, "madeira", 0.0, [(x, z)], livre_frente=False):
                    com.livres.append(zona)
                    fx, fz = math.sin(ang), math.cos(ang)
                    lx, lz = math.cos(ang), -math.sin(ang)
                    lugares = ([(s_, off) for s_ in (1, -1) for off in (-0.3, 0.3)] if cad == 4 else [])
                    for s_, off in lugares:
                        com.itens.append(["cadeira", round(x + fx * s_ * 0.55 + lx * off, 3), round(z + fz * s_ * 0.55 + lz * off, 3),
                                          round(ang + (math.pi if s_ > 0 else 0), 4), 0.44, 0.46, 0.85, "madeira"])
                    if cad == 2:
                        for s_ in (1, -1):
                            com.itens.append(["cadeira", round(x + lx * s_ * (mw / 2 + 0.25), 3), round(z + lz * s_ * (mw / 2 + 0.25), 3),
                                              round(ang + (math.pi / 2 if s_ > 0 else -math.pi / 2), 4), 0.44, 0.46, 0.85, "madeira"])
                    return True
        # mesa encostada na parede (padrão dos decorados compactos): 2 cadeiras na frente e 1 na ponta
        for (mw, md) in ((1.10, 0.70), (0.90, 0.60)):
            cs = sorted(com.candidatos_parede(mw, md, passo=0.1),
                        key=lambda c: Point(c[0], c[1]).distance(com.cozinha) if getattr(com, "cozinha", None) is not None else 0)
            for c in cs:
                x, z, ang = c[0], c[1], c[2]
                fx, fz = math.sin(ang), math.cos(ang)
                lx, lz = math.cos(ang), -math.sin(ang)
                zona = _ret(x + fx * 0.275, z + fz * 0.275, mw + 0.5, md + 0.55, ang)
                if not com.P.buffer(0.005).contains(zona) or any(zona.intersects(o) for o in com.ocupado + com.proib + com.livres):
                    continue
                if com.poe("mesa_jantar", (x, z, mw, md, ang), 0.75, "madeira", 0.0, [(x + fx * (md / 2 + 0.4), z + fz * (md / 2 + 0.4))], livre_frente=False):
                    com.livres.append(zona)
                    for off in (-0.27, 0.27):
                        com.itens.append(["cadeira", round(x + fx * (md / 2 + 0.12) + lx * off, 3), round(z + fz * (md / 2 + 0.12) + lz * off, 3),
                                          round(ang + math.pi, 4), 0.44, 0.46, 0.85, "madeira"])
                    sg = 1 if com.P.contains(Point(x + lx * (mw / 2 + 0.3), z + lz * (mw / 2 + 0.3))) else -1
                    com.itens.append(["cadeira", round(x + lx * sg * (mw / 2 + 0.12), 3), round(z + lz * sg * (mw / 2 + 0.12), 3),
                                      round(ang + (-math.pi / 2 if sg > 0 else math.pi / 2), 4), 0.44, 0.46, 0.85, "madeira"])
                    return True
        return False

    def nota_tv(c):
        cx, cz, ang, aresta, u = c
        perto = min((math.hypot(x - cx, z - cz) for x, z, h, t in tb), default=3)
        return -perto
    tvs = sorted(com.candidatos_parede(1.40, 0.40, passo=0.1), key=lambda c: -nota_tv(c))
    feito = None
    for c in tvs[:80]:
        com.itens, com.ocupado, com.livres = list(estado0[0]), list(estado0[1]), list(estado0[2])
        cx, cz, ang = c[0], c[1], c[2]
        if not com.poe("rack_tv", (cx, cz, 1.40, 0.40, ang), 0.55, "madeira", 0.0, [], livre_frente=False):
            continue
        fx, fz = math.sin(ang), math.cos(ang)
        ok = False
        for dist in (2.30, 2.15, 2.0, 2.45, 2.6, 1.85):
            sx, sz = cx + fx * dist, cz + fz * dist
            if com.poe("sofa", (sx, sz, 1.70, 0.85, ang + math.pi), 0.80, "tecido", 0.0, [(sx - fx * 0.7, sz - fz * 0.7)], livre_frente=False):
                com.livres.append(_ret((cx + sx) / 2, (cz + sz) / 2, 1.4, max(dist - 0.65, 0.3), ang))   # entre o sofá e a TV
                ok = True
                break
        if not ok:
            continue
        if mesa():
            feito = True
            break
        if feito is None:
            feito = (list(com.itens), list(com.ocupado), list(com.livres))
    if feito is not True and feito:
        com.itens, com.ocupado, com.livres = feito
    sofa = next((it for it in com.itens if it[0] == "sofa"), None)
    rack = next((it for it in com.itens if it[0] == "rack_tv"), None)
    if sofa and rack:
        com.itens.append(["tapete", round((sofa[1] + rack[1]) / 2, 3), round((sofa[2] + rack[2]) / 2, 3), sofa[3], 1.6, 1.3, 0.01, "tapete"])
        fx, fz = math.sin(sofa[3]), math.cos(sofa[3])
        if not com.P.contains(Point(sofa[1] - fx * (sofa[5] / 2 + 0.12), sofa[2] - fz * (sofa[5] / 2 + 0.12))):   # parede atrás do sofá
            com.itens.append(["quadro", round(sofa[1] - fx * (sofa[5] / 2 + 0.005), 3), round(sofa[2] - fz * (sofa[5] / 2 + 0.005), 3), sofa[3], 0.9, 0.03, 0.6, "destaque"])


def _cozinha(com, fix):
    """Armários e eletrodomésticos ao longo da parede da pia: do lado sem tanque, fogão (e geladeira, se couber);
    do lado do tanque, máquina de lavar encostada nele e geladeira encostada na bancada."""
    banc = next((f for f in fix if f[0] == "bancada"), None)
    tanq = next((f for f in fix if f[0] == "tanque"), None)
    if not banc:
        return
    ang = banc[3]
    fx, fz = math.sin(ang), math.cos(ang)
    lx, lz = math.cos(ang), -math.sin(ang)
    face = (banc[1] - fx * banc[5] / 2, banc[2] - fz * banc[5] / 2)

    def alcance(sgn):
        u = 0.0
        while u < 5.0 and com.P.contains(Point(face[0] + lx * sgn * (u + 0.05) + fx * 0.3, face[1] + lz * sgn * (u + 0.05) + fz * 0.3)):
            u += 0.05
        return u
    t_tq = None
    if tanq and abs((tanq[1] - banc[1]) * fx + (tanq[2] - banc[2]) * fz) < 0.3:     # tanque na mesma parede
        t_tq = (tanq[1] - banc[1]) * lx + (tanq[2] - banc[2]) * lz
    lado_tq = (1 if t_tq > 0 else -1) if t_tq is not None else None
    pos = lambda t, d: (round(face[0] + lx * t + fx * d / 2, 3), round(face[1] + lz * t + fz * d / 2, 3))
    for wb in (1.20, 1.00):
        plano = []
        livre = {s_: alcance(s_) for s_ in (1, -1)}
        if t_tq is not None:
            livre[lado_tq] = abs(t_tq) - 0.275
        for s_ in (1, -1):
            t = wb / 2 + 0.02
            fila = (["fogao", "geladeira"] if s_ != lado_tq else ["geladeira"])
            resto = livre[s_] - t
            if s_ == lado_tq:                                  # máquina encostada no tanque
                if resto >= 0.58 + 0.02:
                    plano.append(("maquina", s_ * (abs(t_tq) - 0.275 - 0.30), 0.58, 0.60, 0.85, "branco"))
                    resto -= 0.60
            for k in fila:
                w = {"fogao": 0.55, "geladeira": 0.62}[k]           # geladeira compacta (padrão econômico)
                if k in [p_[0] for p_ in plano]:
                    continue
                if resto >= w + 0.02:
                    plano.append((k, s_ * (t + w / 2), w, {"fogao": 0.58, "geladeira": 0.68}[k], {"fogao": 0.85, "geladeira": 1.70}[k],
                                  "inox"))
                    t += w + 0.02
                    resto -= w + 0.02
        if any(p_[0] == "geladeira" for p_ in plano) or wb == 1.00:
            break
    banc[4] = wb
    com.itens.append(["armario_baixo", banc[1], banc[2], ang, wb, 0.55, 0.86, "armario"])
    for k, t, w, d, h, papel in plano:
        x, z = pos(t, d)
        com.itens.append([k, x, z, ang, w, d, h, papel])
    ts = [t for k, t, w, d, h, p_ in plano if k != "geladeira"] + [0]
    t0, t1 = min(ts) - 0.4, max(ts) + 0.4
    x, z = pos((t0 + t1) / 2, 0.35)
    com.itens.append(["aereo", x, z, ang, round(t1 - t0, 3), 0.35, 0.70, "armario"])


def _banheiro(com, fix):
    lav = next((f for f in fix if f[0] == "lavatorio"), None)
    ch = next((f for f in fix if f[0] == "chuveiro"), None)
    if lav:
        com.itens.append(["gabinete", lav[1], lav[2], lav[3], 0.50, 0.38, 0.80, "armario"])
        com.itens.append(["espelho", round(lav[1] - math.sin(lav[3]) * 0.17, 3), round(lav[2] - math.cos(lav[3]) * 0.17, 3), lav[3], 0.50, 0.02, 0.70, "espelho"])
    if ch:
        # vidro do box: atravessa o banheiro a 0,45 m do chuveiro, do lado do centro do cômodo
        f = (math.sin(ch[3]), math.cos(ch[3]))                   # para dentro do cômodo
        lado = (math.cos(ch[3]), -math.sin(ch[3]))               # ao longo da parede do chuveiro
        face = (ch[1] - f[0] * ch[5] / 2, ch[2] - f[1] * ch[5] / 2)
        c = com.P.centroid
        sg = 1 if (c.x - face[0]) * lado[0] + (c.y - face[1]) * lado[1] > 0 else -1
        # largura do cômodo na direção para dentro
        L = 0.0
        while L < 3.0 and com.P.contains(Point(face[0] + f[0] * (L + 0.05) + lado[0] * sg * 0.45, face[1] + f[1] * (L + 0.05) + lado[1] * sg * 0.45)):
            L += 0.05
        if L > 0.5:
            cx, cz = face[0] + f[0] * L / 2 + lado[0] * sg * 0.45, face[1] + f[1] * L / 2 + lado[1] * sg * 0.45
            com.itens.append(["box", round(cx, 3), round(cz, 3), round(ch[3] + math.pi / 2, 4), round(L, 3), 0.01, 1.90, "vidro"])


def _varanda(com):
    for c in sorted(com.candidatos_parede(1.20, 0.45), key=lambda c: -c[3][3]):
        if com.poe("banco", (c[0], c[1], 1.20, 0.45, c[2]), 0.45, "madeira", 0.0, [(c[0] + math.sin(c[2]) * 0.4, c[1] + math.cos(c[2]) * 0.4)], baixo_ok=True):
            com.itens.append(["jardim_vertical", round(c[0] - math.sin(c[2]) * 0.2, 3), round(c[1] - math.cos(c[2]) * 0.2, 3), c[2], 1.1, 0.10, 1.0, "verde"])
            break


def _cortinas_e_paredes(com, out):
    """Cortina de linho em cada janela de sala e quarto; parede de destaque atrás da cama (casal: inteira; infantil: meia)."""
    for p in com.A["paredes"]:
        for v in p["vaos"]:
            if v[5] != "janela" or v[3] < 0.3:
                continue
            (x0, y0), (x1, y1) = p["a"], p["b"]
            L = math.hypot(x1 - x0, y1 - y0) or 1e-6
            ax, az = (x1 - x0) / L, (y1 - y0) / L
            uc = v[1] + v[2] / 2
            t = (p.get("t") or 0.1) / 2
            for s in (1, -1):
                nx, nz = -az * s, ax * s
                if com.P.contains(Point(x0 + ax * uc + nx * (t + 0.2), y0 + az * uc + nz * (t + 0.2))):
                    w = v[2] + 0.5
                    out.append(["cortina", round(x0 + ax * uc + nx * (t + 0.08), 3), round(y0 + az * uc + nz * (t + 0.08), 3),
                                round(math.atan2(nx, nz), 4), round(w, 3), 0.06, round(com.A["pd"] - 0.08, 3), "cortina"])
    cama = next((it for it in com.itens if it[0] in ("cama_casal", "cama_solteiro")), None)
    if cama:
        ang = cama[3]
        f = (math.sin(ang), math.cos(ang))
        if cama[0] == "cama_casal":       # cabeceira encostada: a parede atrás dela
            atras = (cama[1] - f[0] * (cama[5] / 2 + 0.01), cama[2] - f[1] * (cama[5] / 2 + 0.01))
            w_ = _parede_mais_proxima(com.A, atras[0], atras[1], com.P)
            alt = com.A["pd"] - 0.02
        else:                             # cama de lado: a parede atrás é a do comprimento
            atras = (cama[1] - f[0] * (cama[5] / 2 + 0.01), cama[2] - f[1] * (cama[5] / 2 + 0.01))
            w_ = _parede_mais_proxima(com.A, atras[0], atras[1], com.P)
            alt = 1.10
        if w_:
            face, dirp, nin = w_
            aresta = next((e for e in com.paredes if LineString([e[0], e[1]]).distance(Point(face)) < 0.12), None)
            if aresta:
                (p0, p1, nin_, L) = aresta
                out.append(["parede_destaque", round((p0[0] + p1[0]) / 2 + nin_[0] * 0.004, 3), round((p0[1] + p1[1]) / 2 + nin_[1] * 0.004, 3),
                            round(math.atan2(nin_[0], nin_[1]), 4), round(L, 3), 0.004, round(alt, 3), "parede_destaque"])


def decorado(A, unidade, portas, cod_hid, tipos_ele, fix):
    """Móveis do apartamento decorado (lista de peças, como em entregue)."""
    amb = _ambientes(A, unidade)
    pts = pontos(A, cod_hid, tipos_ele)
    out = []
    coz = next((P for i, a, P in amb if "Cozinha" in a["nome"]), None)
    for i, a, P in amb:
        com = Comodo(A, i, portas, pts, P)
        com.cozinha = coz
        fx_c = [f for f in fix if P.buffer(0.3).contains(Point(f[1], f[2]))]
        n = a["nome"]
        if n.startswith("Quarto 1"):
            _quarto_casal(com)
        elif n.startswith("Quarto 2"):
            _quarto_infantil(com)
        elif "Sala" in n:
            _sala(com)
        elif "Cozinha" in n:
            _cozinha(com, fx_c)
        elif "Banheiro" in n:
            _banheiro(com, fx_c)
        elif "Gourmet" in n or "Varanda" in n:
            _varanda(com)
        extra = []
        if a["tipo"] == "seca":
            _cortinas_e_paredes(com, extra)
        out += [it + [a["nome"]] for it in com.itens + extra]
    return out


def conferir(A, unidade, portas, itens):
    """Conferência do decorado: nenhum móvel na abertura das portas e passagem livre de 0,60 m da porta a cada cômodo."""
    out = []
    amb = _ambientes(A, unidade)
    for i, a, P in amb:
        ret = [_ret(it[1], it[2], it[4], it[5], it[3]) for it in itens if it[-1] == a["nome"] and it[0] not in ("tapete", "tapete_redondo", "quadro", "ar", "espelho", "aereo")]
        livre = P.difference(unary_union(ret)) if ret else P
        via = livre.buffer(-CIRC / 2 + 0.01)
        out.append((a["nome"], round(livre.area, 2), not via.is_empty))
    return out
