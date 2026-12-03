// Motor de viabilidade HMV — Campinas.
// Recebe o terreno (polígono em metros e o tipo de cada lado), a zona, o regime, o cenário de lei,
// o programa e as premissas de dinheiro. Devolve, com fonte: parâmetros, verificações, os quatro
// limites ("quem manda"), envelope andar a andar, prédio ilustrativo, vagas, outorga, contribuição
// social e a conta de dinheiro. O código decide; nenhum número vem de IA.
(function (root) {
  "use strict";
  const emNode = typeof module !== "undefined" && module.exports;
  const R = emNode ? require("./regras.js") : root.REGRAS;
  const PC = emNode ? require("./vendor/polygon-clipping.umd.min.js") : root.polygonClipping;

  const TIPOS = ["frente", "rua_lateral", "rua_fundo", "divisa_lateral", "divisa_fundo", "chanfro"];
  const NOME_TIPO = {
    frente: "Frente (rua)", rua_lateral: "Rua lateral (esquina)", rua_fundo: "Rua de fundo",
    divisa_lateral: "Divisa lateral", divisa_fundo: "Divisa de fundo", chanfro: "Chanfro de esquina",
  };
  const RUA = new Set(["frente", "rua_lateral", "rua_fundo"]);
  const EPS = 1e-6;

  // ---------------------------------------------------------------- geometria
  function areaAssinada(pts) {
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      s += x1 * y2 - x2 * y1;
    }
    return s / 2;
  }
  function areaMulti(mp) {
    let s = 0;
    for (const poly of mp) poly.forEach((ring, k) => { const a = Math.abs(areaAssinada(ring)); s += k === 0 ? a : -a; });
    return s;
  }
  const comp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // Sentido anti-horário; remapeia o tipo de cada lado se inverter.
  function normalizar(pts, tipos) {
    let p = pts.map(q => [+q[0], +q[1]]), t = tipos.slice();
    // tira vértices repetidos
    for (let i = p.length - 1; i >= 0 && p.length > 3; i--) {
      if (comp(p[i], p[(i + 1) % p.length]) < 1e-4) { p.splice(i, 1); t.splice(i, 1); }
    }
    if (areaAssinada(p) >= 0) return { pts: p, tipos: t };
    const m = p.length;
    const q = p.slice().reverse();
    // lado k do invertido vai de q[k] a q[k+1] = p[m-1-k] a p[m-2-k] → é o lado (m-2-k) do original
    const tt = q.map((_, k) => t[((m - 2 - k) % m + m) % m]);
    return { pts: q, tipos: tt };
  }

  // Classificação inicial: lado 0 = frente; o lado mais oposto à frente = divisa de fundo; os outros, divisas laterais.
  function classificar(pts) {
    const n = pts.length, dir = i => { const a = pts[i], b = pts[(i + 1) % n], L = comp(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
    const d0 = dir(0);
    let fundo = -1, melhor = 2;
    for (let i = 1; i < n; i++) { const d = dir(i), c = d[0] * d0[0] + d[1] * d0[1]; if (c < melhor) { melhor = c; fundo = i; } }
    return pts.map((_, i) => i === 0 ? "frente" : (i === fundo && melhor < -0.5 ? "divisa_fundo" : "divisa_lateral"));
  }

  // Tipos dos lados a partir do que existe do lado de fora de cada um: fora[i] = "rua" (nenhum lote)
  // ou outra coisa (lote vizinho). Usado com o lote que vem do cadastro da Prefeitura.
  // Frente: lado de rua com divisa do lado oposto; entre esses, o mais curto que não seja pedaço de
  // curva (a testada costuma ser o lado curto). Rua ligada à frente pela esquina (direto ou pela
  // curva) é rua lateral, mesmo em esquina aguda; rua de fundo só depois de passar por uma lateral.
  function tiposPorVizinhos(pts, fora) {
    const n = pts.length, md = (i) => ((i % n) + n) % n;
    const L = (i) => comp(pts[md(i)], pts[md(i + 1)]);
    const dir = (i) => { const a = pts[md(i)], b = pts[md(i + 1)], l = L(i) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const dot = (i, j) => { const a = dir(i), b = dir(j); return a[0] * b[0] + a[1] * b[1]; };
    const rua = (i) => fora[md(i)] === "rua";
    const ruas = pts.map((_, i) => i).filter(rua);
    if (!ruas.length) return null;
    // pedaço de curva: lado curto entre dois lados de rua, virando pouco nas duas pontas
    const curva = (i) => L(i) < 10 && rua(i - 1) && rua(i + 1) && dot(i - 1, i) > 0.7 && dot(i, i + 1) > 0.7;
    let cand = ruas.filter(i => L(i) >= 5 && !curva(i));
    if (!cand.length) cand = ruas;
    const comFundo = cand.filter(i => pts.some((_, j) => !rua(j) && dot(i, j) < -0.5));
    if (comFundo.length) cand = comFundo;
    const f = cand.reduce((a, i) => L(i) < L(a) ? i : a);
    const tipo = new Array(n).fill(null);
    tipo[f] = "frente";
    for (const passo of [1, -1]) {
      let passouLateral = false;
      for (let k = 1; k < n && rua(f + passo * k); k++) {
        const i = md(f + passo * k);
        if (tipo[i]) break;
        const c = dot(i, f);
        tipo[i] = c < -0.5 && passouLateral ? "rua_fundo" : "rua_lateral";
        if (L(i) >= 5 && Math.abs(c) <= 0.5) passouLateral = true;
      }
    }
    return tipo.map((t, i) => t || (rua(i) ? (dot(i, f) < -0.5 ? "rua_fundo" : "rua_lateral") : (dot(i, f) < -0.5 ? "divisa_fundo" : "divisa_lateral")));
  }

  // Lote retangular: lado 0 = frente (eixo x), lado 1 = direita, 2 = fundo, 3 = esquerda.
  function retangulo(frente, prof, o) {
    o = o || {};
    const F = +frente, P = +prof;
    const pts = [[0, 0], [F, 0], [F, P], [0, P]];
    const tipos = ["frente",
      o.esquina === "direita" ? "rua_lateral" : "divisa_lateral",
      o.ruaFundo ? "rua_fundo" : "divisa_fundo",
      o.esquina === "esquerda" ? "rua_lateral" : "divisa_lateral"];
    return { pts, tipos };
  }

  // Canto chanfrado de 3,50 m (Código de Obras, art. 52) em todo vértice entre dois lados de rua.
  // Cantos de 135° ou mais já são abertos (curva ou chanfro que vem no desenho do cadastro): ficam como estão.
  function chanfrar(pts, tipos, c) {
    c = c == null ? R.codigoObras.chanfro.v : c;
    const n = pts.length, outP = [], outT = [];
    let feitos = 0;
    for (let i = 0; i < n; i++) {
      const ant = (i - 1 + n) % n, v = pts[i];
      if (RUA.has(tipos[ant]) && RUA.has(tipos[i])) {
        const p = pts[ant], w = pts[(i + 1) % n];
        const L1 = comp(v, p), L2 = comp(v, w);
        const u1 = [(p[0] - v[0]) / L1, (p[1] - v[1]) / L1], u2 = [(w[0] - v[0]) / L2, (w[1] - v[1]) / L2];
        const th = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
        const s = Math.sin(th / 2);
        const t = s > 0.05 ? c / (2 * s) : 0;
        if (t > 0.01 && th < Math.PI * 0.75 - 1e-6 && t < L1 * 0.45 && t < L2 * 0.45) {
          outP.push([v[0] + u1[0] * t, v[1] + u1[1] * t]); outT.push("chanfro");
          outP.push([v[0] + u2[0] * t, v[1] + u2[1] * t]); outT.push(tipos[i]);
          feitos++;
          continue;
        }
      }
      outP.push([v[0], v[1]]); outT.push(tipos[i]);
    }
    return { pts: outP, tipos: outT, chanfros: feitos };
  }

  // Faixa recuada de um lado (largura d para dentro), estendida nos cantos para seguir
  // as "linhas paralelas aos alinhamentos" (LC 208, art. 2º, I, a e XLIII, a).
  function faixaDoLado(pts, i, d) {
    const n = pts.length;
    const a = pts[i], b = pts[(i + 1) % n];
    const L = comp(a, b); if (L < EPS) return null;
    const tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, nx = -ty, ny = tx; // normal para dentro (anti-horário)
    const giro = (j) => {
      const p = pts[(j - 1 + n) % n], v = pts[j], w = pts[(j + 1) % n];
      const ux = v[0] - p[0], uy = v[1] - p[1], wx = w[0] - v[0], wy = w[1] - v[1];
      return Math.atan2(ux * wy - uy * wx, ux * wx + uy * wy);
    };
    const ext = (tau) => {
      if (tau < 0) return d;                      // vértice reentrante: canto quadrado
      if (tau >= Math.PI / 2 - 1e-9) return 0;    // canto agudo ou reto
      return Math.min(2 * d, d / Math.tan(tau));  // canto obtuso: até a paralela encontrar o vizinho
    };
    const ea = ext(giro(i)), eb = ext(giro((i + 1) % n));
    const a2 = [a[0] - tx * ea, a[1] - ty * ea], b2 = [b[0] + tx * eb, b[1] + ty * eb];
    const o = 0.01;
    const ring = [
      [a2[0] - nx * o, a2[1] - ny * o], [b2[0] - nx * o, b2[1] - ny * o],
      [b2[0] + nx * d, b2[1] + ny * d], [a2[0] + nx * d, a2[1] + ny * d],
    ];
    ring.push(ring[0]);
    return [ring];
  }

  function recortar(pts, dists) {
    const lote = [[...pts.map(p => [p[0], p[1]]), [pts[0][0], pts[0][1]]]];
    const faixas = [];
    dists.forEach((d, i) => { if (d > EPS) { const f = faixaDoLado(pts, i, d); if (f) faixas.push(f); } });
    if (!faixas.length) return [lote];
    try { return PC.difference(lote, ...faixas); } catch (e) { return []; }
  }

  // Referencial da frente: u ao longo da frente, v para dentro do lote.
  function referencial(pts, tipos) {
    let i = tipos.indexOf("frente"); if (i < 0) i = 0;
    const a = pts[i], b = pts[(i + 1) % pts.length], L = comp(a, b) || 1;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [-t[1], t[0]];
    return {
      a, t, n: nrm,
      paraUV: p => [(p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1], (p[0] - a[0]) * nrm[0] + (p[1] - a[1]) * nrm[1]],
      paraXY: (u, v) => [a[0] + t[0] * u + nrm[0] * v, a[1] + t[1] * u + nrm[1] * v],
    };
  }

  // ---------------------------------------------------------------- regras de distância
  const formula = (base, limite, H) => base + Math.max(0, H - limite) / R.comuns.passo * R.comuns.acrescimo;
  const faixaA = (k) => Math.max(R.codigoObras.faixaA.base, R.codigoObras.faixaA.base + R.codigoObras.faixaA.k * (k - R.codigoObras.faixaA.desde));
  const espacoI = (k) => Math.max(R.codigoObras.espacoI.base, R.codigoObras.espacoI.base + R.codigoObras.espacoI.k * (k - R.codigoObras.espacoI.desde));

  // Distância exigida de um lado no andar k (topo do andar a h = k × piso a piso), com o prédio de altura H.
  function distLado(tipo, k, H, c) {
    const { zona, reg, op, esquina } = c;
    const h = k * op.pePiso;
    const ate10 = h <= 10 + EPS;
    const efp = op.efp && zona.efp && ate10;
    const janela = op.janelasNaDivisa ? R.comuns.janelaDivisa.v : 0;
    let t = tipo;
    if (t === "chanfro") return 0;
    let d;
    if (zona.especial === "BG") {
      const r = zona.recuos;
      if (t === "frente" || t === "rua_fundo") d = r.frente;
      else if (t === "rua_lateral") d = r.ruaLateral;
      else if (t === "divisa_lateral") d = r.divisaLateral;
      else d = esquina ? r.divisaLateral : r.divisaFundo;
    } else if (t === "frente" || t === "rua_fundo") {
      if (reg.dispensaRecuoFrente && op.usarDispensaA && t === "frente") d = 0;
      else if (efp) d = 0;
      else d = h > 100 + EPS ? formula(5, 100, H) : 5;
    } else if (t === "rua_lateral") {
      if (reg.dispensaRecuoFrente && op.usarDispensaA) d = 0;
      else if (efp) d = 0;
      else d = h > 80 + EPS ? formula(2, 80, H) : 2;
    } else if (reg.cohab) {
      d = (op.c1SoAcima10 && ate10) ? janela : reg.afast;
    } else {
      if (t === "divisa_fundo" && esquina) t = "divisa_lateral";
      if (ate10) d = janela;
      else if (t === "divisa_lateral") d = h > 37 + EPS ? formula(3, 37, H) : 3;
      else d = h > 58 + EPS ? formula(6, 58, H) : 6;
    }
    // Faixa de arejamento A (Código de Obras) em volta do volume superior, sem passar da divisa (lacuna CO1: limite)
    if (op.faixaA && !RUA.has(tipo) && k >= R.codigoObras.faixaA.aPartirDoAndar) d = Math.max(d, faixaA(k));
    return Math.round(d * 100) / 100;
  }

  // Andares do envelope para um prédio de n andares: distâncias e planta permitida de cada andar.
  function andaresEnvelope(pts, tipos, c, n, cache) {
    const H = n * c.op.pePiso, lista = [];
    for (let k = 1; k <= n; k++) {
      const dist = tipos.map(t => distLado(t, k, H, c));
      const chave = dist.join("|");
      let g = cache.get(chave);
      if (!g) { const mp = recortar(pts, dist); g = { mp, area: areaMulti(mp) }; cache.set(chave, g); }
      lista.push({ k, de: (k - 1) * c.op.pePiso, ate: k * c.op.pePiso, dist, mp: g.mp, area: g.area });
    }
    return lista;
  }
  // Junta andares vizinhos com a mesma planta em faixas (para o 3D e o corte).
  function faixasDe(andares) {
    const out = [];
    for (const a of andares) {
      const u = out[out.length - 1];
      if (u && u.dist.join("|") === a.dist.join("|")) { u.ate = a.ate; u.k1 = a.k; }
      else out.push({ de: a.de, ate: a.ate, k0: a.k, k1: a.k, dist: a.dist, mp: a.mp, area: a.area });
    }
    return out;
  }

  // ---------------------------------------------------------------- padrões
  const PADRAO_OP = {
    pePiso: 2.88, alturaAlvo: null, tetoViracopos: null, caBas: 1,
    efp: false, janelasNaDivisa: false, loteAntigo: false, gleba: false, bairroProtegido: false,
    c1SoAcima10: false, c2SemTetoZona: false, usarDispensaA: false,
    terreoSemApto: "auto", faixaA: true, chanfro: true, maxAndaresSemTeto: 40,
  };
  const PADRAO_PROG = {
    areaPriv: 45, fatorComp: 1.08, eficiencia: 0.78, aptosPorAndar: 8, torres: 1,
    vagasPorUH: null, vagasPorUHCohab: 0.5, m2PorVaga: 27, subsolos: 1, vagasTerreo: true,
  };
  // Premissas de dinheiro: valores ILUSTRATIVOS até o usuário trocar.
  const PADRAO_ECON = {
    precoM2: { mercado: 7000, ehis208: 5000, cohabB: 5800, cohabA: 5000, ehmp: 6500 },
    tetoUnidade: { mercado: 0, ehis208: 0, cohabB: 0, cohabA: 0, ehmp: 0 },
    custoObraM2: 2100, fatorGaragem: 0.6, terreno: 0, vmt: 500, fp: 1, escalonamento: 0.40, fpAPG: null,
    cubR8N: 2100, cubR16N: 2200,
    projetos: 0.02, marketing: 0.02, corretagem: 0.06, impostos: 0.04, margemAlvo: 0.15,
  };

  // ---------------------------------------------------------------- análise
  function analisar(ent) {
    const op = Object.assign({}, PADRAO_OP, ent.opcoes || {});
    const prog = Object.assign({}, PADRAO_PROG, ent.programa || {});
    const ecIn = ent.economia || {};
    const ec = Object.assign({}, PADRAO_ECON, ecIn,
      { precoM2: Object.assign({}, PADRAO_ECON.precoM2, ecIn.precoM2 || {}), tetoUnidade: Object.assign({}, PADRAO_ECON.tetoUnidade, ecIn.tetoUnidade || {}) });
    const zona = R.zonas[ent.zona];
    const regId = ent.regime || "mercado", reg = R.regimes[regId];
    const cenId = ent.cenario === "plc98" ? "plc98" : "vigente", cen = R.cenarios[cenId];
    const out = {
      zona: ent.zona, regime: regId, cenario: cenId, versao: R.versao,
      verificacoes: [], parametros: [], alertas: [], lacunas: [], premissas: { op, prog, ec },
    };
    const chk = (status, texto, fonte, det) => out.verificacoes.push({ status, texto, fonte, det: det || "" });
    const par = (id, nome, valor, fonte, obs) => out.parametros.push({ id, nome, valor, fonte, obs: obs || "" });
    const lac = (id) => { if (id && !out.lacunas.includes(id)) out.lacunas.push(id); };
    const alerta = (nivel, texto, det, lacuna, fonte) => { out.alertas.push({ nivel, texto, det: det || "", lacuna: lacuna || null, fonte: fonte || null }); lac(lacuna); };

    if (!ent.pts || ent.pts.length < 3) { out.erro = "Desenhe o terreno (pelo menos 3 vértices) ou informe frente e profundidade."; return out; }
    if (!zona) { out.erro = "Escolha a zona (do mapa ou da Ficha Informativa)."; return out; }
    if (!reg) { out.erro = "Regime desconhecido."; return out; }

    // ---- lote
    let { pts, tipos } = normalizar(ent.pts, ent.tipos && ent.tipos.length === ent.pts.length ? ent.tipos : classificar(ent.pts));
    let chanfros = 0;
    if (op.chanfro) { const ch = chanfrar(pts, tipos); pts = ch.pts; tipos = ch.tipos; chanfros = ch.chanfros; }
    // Área do desenho (recuos, vagas) × área legal (CA, densidade, permeabilidade, outorga): a lei usa a
    // área do lote registrada; o desenho do cadastro ou o feito no mapa sai um pouco diferente.
    const Ageo = areaAssinada(pts);
    const A = op.areaLegal > 0 ? +op.areaLegal : Ageo;
    const testada = pts.reduce((s, p, i) => s + (tipos[i] === "frente" ? comp(p, pts[(i + 1) % pts.length]) : 0), 0);
    const esquina = tipos.includes("frente") && tipos.includes("rua_lateral");
    out.lote = {
      pts, tipos, area: Ageo, areaLegal: A, areaDaMatricula: op.areaLegal > 0, testada, esquina, chanfros,
      lados: pts.map((p, i) => ({ i, tipo: tipos[i], nome: NOME_TIPO[tipos[i]], comp: comp(p, pts[(i + 1) % pts.length]) })),
    };
    if (op.areaLegal > 0) chk(Math.abs(Ageo - A) / A > 0.05 ? "conferir" : "ok", `CA, densidade e permeabilidade com a área da matrícula (${fmt(A, 0)} m²); recuos e vagas com o desenho (${fmt(Ageo, 0)} m²).`, { lei: "Matrícula", art: "área do lote", nota: "" });
    if (chanfros) chk("ok", "Canto chanfrado de 3,50 m na esquina (área do lote já descontada).", R.codigoObras.chanfro.fonte);

    // ---- HMV permitida?
    if (zona.hmv === false) { chk("ajustar", `Prédio (HMV) não é permitido na ${ent.zona}: ${zona.motivo}.`, zona.fonteHmv); out.permitido = false; out.motivo = `${zona.nome}: ${zona.motivo}`; return out; }
    if (zona.hmv === null) { chk("conferir", `${zona.nome}: ${zona.motivo}.`, zona.fonteHmv); out.permitido = false; out.motivo = `${zona.nome}: ${zona.motivo}`; return out; }
    if (op.bairroProtegido) { chk("ajustar", "Quarteirão com restrição: só edificação horizontal (Taquaral, Chácara Primavera e outros).", { lei: "LC 208/2018", art: "art. 74" }); out.permitido = false; out.motivo = "Bairro protegido (LC 208, art. 74)"; return out; }
    out.permitido = true;
    chk("ok", `Prédio (HMV) permitido na ${ent.zona}.`, zona.fonteHmv);
    if (reg.cohab || regId === "ehis208") chk("conferir", `${reg.nome}: pelo menos 80% das unidades para famílias com renda de ${reg.renda}.`, reg.fonte);

    // ---- lote: área e testada
    const gleba = op.gleba && A > R.comuns.gleba.acima;
    if (zona.lote) {
      const okMin = A >= zona.lote[0] - EPS, okMax = A <= zona.lote[1] + EPS;
      if (okMin && okMax) chk("ok", `Área do lote ${fmt(A, 0)} m², entre ${fmt(zona.lote[0], 0)} e ${fmt(zona.lote[1], 0)} m².`, zona.fonteLote);
      else if (!okMin && op.loteAntigo) chk("ok", `Lote de ${fmt(A, 0)} m², abaixo do mínimo de ${fmt(zona.lote[0], 0)} m², mas anterior a dez/2018: prédio permitido.`, R.comuns.loteAntigo);
      else { chk("ajustar", `Área do lote ${fmt(A, 0)} m² fora da faixa de ${fmt(zona.lote[0], 0)} a ${fmt(zona.lote[1], 0)} m².` + (!okMin ? " Se o lote existe desde antes de dez/2018, marque \"lote antigo\"." : ""), zona.fonteLote);
        alerta("ajustar", `Lote com ${fmt(A, 0)} m²: a zona pede de ${fmt(zona.lote[0], 0)} a ${fmt(zona.lote[1], 0)} m² para prédio.`, !okMin ? "Lote anterior a dez/2018 não tem essa exigência (LC 208, art. 73, §1º)." : "", null, zona.fonteLote); }
    } else chk("conferir", "Área mínima do lote nesta zona ainda não levantada.", zona.fonteLote);
    if (!zona.especial) {
      if (testada >= R.comuns.testadaMin.v - EPS) chk("ok", `Testada de ${fmt(testada, 1)} m (mínimo 16 m).`, R.comuns.testadaMin.fonte);
      else if (op.loteAntigo) chk("ok", `Testada de ${fmt(testada, 1)} m, menor que 16 m, mas o lote é anterior a 2018.`, R.comuns.loteAntigo);
      else { chk("ajustar", `Testada de ${fmt(testada, 1)} m, menor que 16 m.`, R.comuns.testadaMin.fonte); alerta("ajustar", `Testada de ${fmt(testada, 1)} m: a lei pede 16 m.`, "Lote anterior a dez/2018 não tem essa exigência.", null, R.comuns.testadaMin.fonte); }
    }
    if (!tipos.includes("frente")) chk("ajustar", "Marque qual lado é a frente (rua do acesso principal de pedestres).", { lei: "LC 208/2018", art: "art. 2º, LII, a" });
    if (esquina) chk("conferir", "Lote de esquina: rua lateral com recuo de 2 m, o fundo vira lateral e o acesso de carros fica a 6 m ou mais da esquina.", R.comuns.acessoEsquina.fonte);

    // ---- CA, densidade, permeabilidade
    const fatorGleba = gleba ? R.comuns.gleba.fator : 1;
    if (gleba) chk("conferir", "Gleba acima de 5.000 m²: CA e densidade × 0,6; permeabilidade × 1,5.", R.comuns.gleba.fonte);
    const caBasFicha = zona.caBas != null ? zona.caBas : (+op.caBas || 1);
    const caBas = (cenId === "plc98" && !zona.caBas) ? cen.caBas : caBasFicha;
    const fonteCaBas = (cenId === "plc98" && !zona.caBas) ? cen.fonteCaBas : (zona.caBas != null ? zona.fonteCa : { lei: "Ficha Informativa", art: "do lote", nota: "herdado do zoneamento de 1988 (Lei 6.031); onde não houver, 1" });
    if (cenId === "plc98" && caBasFicha > 1 && !zona.caBas) alerta("ajustar", `O PLC 98 baixa o CA básico deste lote de ${fmt(caBasFicha, 2)} para 1.`, "A outorga passa a ser cobrada sobre tudo o que passar de 1.", null, cen.fonteCaBas);
    const caMax = (zona.caMax + (reg.caExtra || 0)) * fatorGleba;
    const computavelMax = caMax * A;
    par("caMax", "CA máximo", fmt(caMax, 2) + (reg.caExtra ? ` (zona ${fmt(zona.caMax, 2)} + 1)` : ""), reg.caExtra ? R.cohab.caExtra : zona.fonteCa);
    par("compMax", "Área computável máxima", fmt(computavelMax, 0) + " m²", reg.caExtra ? R.cohab.caExtra : zona.fonteCa, "garagem, circulação, antecâmaras e lazer até 5% não contam");
    par("caBas", "CA básico (sem outorga)", fmt(caBas, 2), fonteCaBas);
    if (zona.caMin) par("caMin", "CA mínimo (subutilização)", fmt(zona.caMin, 2), zona.fonteCa);

    let densMax = null, fonteDens = zona.fonteDens;
    const densMin = zona.dens ? zona.dens[0] : null;
    const ca5 = ent.zona === "ZC4" && caBas >= 5;
    if (reg.dens) { densMax = reg.dens; fonteDens = R.cohab.dens; }
    else if (reg.densEHIS) {
      if (cenId === "plc98" && zona.densEHISPLC98) { densMax = ca5 && zona.densEHISPLC98CaBas5 ? zona.densEHISPLC98CaBas5 : zona.densEHISPLC98; fonteDens = cen.fonteDensEHIS; }
      else { densMax = ca5 && zona.densEHISCaBas5 ? zona.densEHISCaBas5 : zona.densEHIS; fonteDens = zona.fonteDensEHIS; }
    } else if (cenId === "plc98" && zona.densPLC98) { densMax = ca5 && zona.densPLC98CaBas5 ? zona.densPLC98CaBas5 : zona.densPLC98; fonteDens = cen.fonteDens; }
    else { const dz = ca5 && zona.densCaBas5 ? zona.densCaBas5 : zona.dens; densMax = dz ? dz[1] : null; }
    if (regId === "ehmp") { lac("C3"); alerta("conferir", "EHMP: usei a densidade da zona, não a de 1.500 UH/ha.", "A LC 312 cita 1.500 UH/ha só para EHIS-Cohab.", "C3", R.cohab.dens); }
    const uhDensBruto = densMax ? densMax * A / 10000 * fatorGleba : Infinity;
    const uhDens = densMax ? Math.floor(uhDensBruto + 1e-9) : Infinity;
    const uhDensMin = densMin ? Math.ceil(densMin * A / 10000 - 1e-9) : 0;
    if (densMax) { par("dens", "Densidade máxima", `${fmt(densMax, 0)} UH/ha → ${uhDens} unidades`, fonteDens); lac("L02"); }
    if (densMin) par("densMin", "Densidade mínima", `${fmt(densMin, 0)} UH/ha → ${uhDensMin} unidades`, zona.fonteDens);

    let tpArea;
    if (reg.cohab) tpArea = reg.tp * A;
    else {
      const t = zona.tp;
      if (t.dispensaAte && A <= t.dispensaAte) tpArea = 0;
      else if (t.tipo === "faixa") tpArea = A <= t.ate ? t.v1 * A : t.v1 * t.ate + t.v2 * (A - t.ate);
      else tpArea = (t.acimaDe && A <= t.acimaDe) ? 0 : t.v * A;
    }
    if (gleba) tpArea *= R.comuns.gleba.fatorTP;
    par("tp", "Área permeável mínima", `${fmt(tpArea, 0)} m² (${fmt(tpArea / A * 100, 1)}%)`, reg.cohab ? R.cohab.tp : zona.tp.fonte);

    // ---- altura
    const pe = op.pePiso;
    let teto = null, fonteTeto = null;
    const tetoZona = (reg.cohab && op.c2SemTetoZona) ? null : zona.alturaMax;
    if (reg.cohab && zona.alturaMax && !op.c2SemTetoZona) { alerta("conferir", `Teto de ${fmt(zona.alturaMax, 0)} m da zona mantido no regime Cohab até a Cohab confirmar.`, "A LC 312, art. 31, VIII, sugere que não vale (\"independentemente das limitações do zoneamento\"). Viracopos limita de qualquer jeito.", "C2", R.cohab.caExtra); }
    if (tetoZona) { teto = tetoZona; fonteTeto = zona.fonteAltura; }
    if (op.tetoViracopos && (!teto || op.tetoViracopos < teto)) { teto = +op.tetoViracopos; fonteTeto = { lei: "COMAER/DECEA", art: "superfície de Viracopos", nota: "valor informado" }; }
    let pavMax = zona.pavMax || null;
    if (zona.pavMaxEHIS && regId !== "mercado") pavMax = zona.pavMaxEHIS;
    let nMax = teto ? Math.floor(teto / pe + 1e-9) : op.maxAndaresSemTeto;
    if (pavMax) nMax = Math.min(nMax, pavMax);
    if (op.alturaAlvo) nMax = Math.min(nMax, Math.floor(op.alturaAlvo / pe + 1e-9));
    nMax = Math.max(1, nMax);
    // prédio baixo (até 4 andares) usa o térreo para apartamentos
    op.terreoSemApto = op.terreoSemApto === "auto" ? nMax > 4 : !!op.terreoSemApto;
    par("altura", "Altura máxima", teto ? `${fmt(teto, 1)} m → ${nMax} andares` : `sem teto na lei de zoneamento (limite: Viracopos; estudo vai até ${nMax} andares)`, fonteTeto || zona.fonteAltura, `do térreo ao topo da laje do último andar; piso a piso de ${fmt(pe, 2)} m`);
    if (!teto) alerta("conferir", "Sem teto de altura na zona: confira a superfície de Viracopos.", "Informe o teto de Viracopos nas opções do lote quando tiver.", null, { lei: "COMAER/DECEA", art: "Viracopos" });
    if (pavMax) par("pavMax", "Pavimentos máximos", String(pavMax), zona.fontePav || zona.fonteAltura);

    // ---- recuos e afastamentos (para mostrar)
    const ctx = { zona, reg, op, esquina };
    if (!zona.especial) {
      par("recuoFrente", "Recuo de frente", reg.dispensaRecuoFrente && op.usarDispensaA ? "dispensado (Tipo A, com drenagem)" : "5 m", reg.cohab ? R.cohab.recuos : R.comuns.recuoFrenteFundo.fonte);
      if (esquina) par("recuoLateral", "Recuo da rua lateral", "2 m", reg.cohab ? R.cohab.recuos : R.comuns.recuoLateral.fonte);
      if (reg.cohab) par("afast", "Afastamento das divisas", op.c1SoAcima10 ? "3 m acima de 10 m" : "3 m desde o térreo", R.cohab.afast, "lacuna C1");
      else {
        par("afastLat", "Afastamento lateral", "3 m acima de 10 m (cresce acima de 37 m)", R.comuns.afastLateral.fonte);
        par("afastFundo", "Afastamento de fundo", esquina ? "vira lateral na esquina: 3 m" : "6 m acima de 10 m (cresce acima de 58 m)", R.comuns.afastFundo.fonte);
      }
      par("faixaA", "Faixa A (Código de Obras)", op.faixaA ? "3 m a partir do 4º andar; cresce acima do 14º" : "não aplicada", R.codigoObras.faixaA.fonte, "lacuna CO1");
    }
    if (reg.cohab && !op.c1SoAcima10) lac("C1");
    if (op.faixaA) lac("CO1");

    // ---- envelope e capacidade por andar
    const cache = new Map();
    const acUH = prog.areaPriv * prog.fatorComp;          // computável por unidade
    const abUH = prog.areaPriv / prog.eficiencia;          // construída por unidade (andar tipo)
    const torres = Math.max(1, Math.round(+prog.torres || 1));
    const capAptos = prog.aptosPorAndar > 0 ? prog.aptosPorAndar * torres : Infinity;
    // lei: quanto a planta permitida comporta; premissa: no máximo "aptos por andar" × torres
    const legalNoAndar = (a) => (op.terreoSemApto && a.k === 1) ? 0 : Math.max(0, Math.floor(a.area * prog.eficiencia / prog.areaPriv + 1e-9));
    const capacidade = (n) => {
      const and = andaresEnvelope(pts, tipos, ctx, n, cache); let s = 0, sp = 0;
      and.forEach(a => { a.uhLegal = legalNoAndar(a); a.uh = Math.min(capAptos, a.uhLegal); s += a.uhLegal; sp += a.uh; });
      return { n, and, soma: s, somaPlanta: sp };
    };
    let melhor = capacidade(1), melhorP = melhor;
    const caps = [melhor];
    for (let n = 2; n <= nMax; n++) { const c = capacidade(n); caps.push(c); if (c.soma > melhor.soma) melhor = c; if (c.somaPlanta > melhorP.somaPlanta) melhorP = c; }
    const uhEnv = melhor.soma;
    const uhPlanta = isFinite(capAptos) ? melhorP.somaPlanta : Infinity;
    const plantaCom = (cap) => Math.max(...caps.map(c => c.and.reduce((s, a) => s + Math.min(cap, a.uhLegal), 0)));

    // unidade
    if (reg.uh) {
      if (prog.areaPriv < reg.uh[0] || prog.areaPriv > reg.uh[1]) { chk("ajustar", `Unidade de ${fmt(prog.areaPriv, 0)} m² fora da faixa de ${reg.uh[0]} a ${reg.uh[1]} m² do regime Cohab.`, R.cohab.uh); alerta("ajustar", `Apartamento de ${fmt(prog.areaPriv, 0)} m² fora da faixa da Cohab (${reg.uh[0]} a ${reg.uh[1]} m²).`, "", null, R.cohab.uh); }
      else chk("ok", `Unidade de ${fmt(prog.areaPriv, 0)} m², dentro da faixa de ${reg.uh[0]} a ${reg.uh[1]} m².`, R.cohab.uh);
    } else if (prog.areaPriv < R.comuns.uhMin.v) chk("ajustar", "Unidade menor que 20 m².", R.comuns.uhMin.fonte);
    else chk("ok", `Unidade de ${fmt(prog.areaPriv, 0)} m² (mínimo 20 m²).`, R.comuns.uhMin.fonte);

    const uhCABruto = computavelMax / acUH;
    const uhCA = Math.floor(uhCABruto + 1e-9);

    // ---- vagas
    const ratio = reg.cohab ? (prog.vagasPorUHCohab != null ? +prog.vagasPorUHCohab : reg.vagaSemEstudo)
      : (prog.vagasPorUH != null ? +prog.vagasPorUH : zona.vagaPorUH);
    const rotativa = !reg.cohab && ratio > 0;
    const vagasExig = (uh) => Math.ceil(uh * ratio - 1e-9) + (rotativa ? Math.ceil(uh / R.vagas.rotativa.cada - 1e-9) : 0);
    const plantaTipo = (() => { const tipoA = (melhorP.and[1] || melhorP.and[0]); const cap = isFinite(capAptos) ? capAptos * abUH : Infinity; return Math.min(tipoA ? tipoA.area : 0, cap); })();
    const faixaFrontal = reg.cohab ? 0 : testada * (zona.especial === "BG" ? zona.recuos.frente : 5);
    const livreTerreo = Math.max(0, Ageo - plantaTipo - tpArea - faixaFrontal - 0.10 * Ageo);
    const vagasTerreo = prog.vagasTerreo ? Math.floor(livreTerreo / prog.m2PorVaga) : 0;
    const subsolos = zona.semSubsolo ? 0 : Math.max(0, Math.round(+prog.subsolos || 0));
    const rampa = (larg) => larg * (3.0 / R.vagas.rampa.max + 2);
    let porNivel = Math.floor(Math.max(0, Ageo - rampa(3.5)) / prog.m2PorVaga);
    if (porNivel * subsolos + vagasTerreo > 60) porNivel = Math.floor(Math.max(0, Ageo - rampa(5.5)) / prog.m2PorVaga);
    const cabemCom = (s) => vagasTerreo + s * porNivel;
    const vagasCabem = cabemCom(subsolos);
    const uhPorVagas = (cabem) => { if (!(ratio > 0 || rotativa)) return Infinity; let u = 0; while (u < 5000 && vagasExig(u + 1) <= cabem) u++; return u; };
    const uhVagas = uhPorVagas(vagasCabem);
    if (zona.semSubsolo && prog.subsolos > 0) alerta("ajustar", "Esta zona não permite subsolo.", "", null, zona.fonteAltura);

    // ---- quem manda
    const limites = [
      { id: "ca", nome: "CA", longo: "potencial construtivo (CA)", uh: uhCA,
        conta: `CA ${fmt(caMax, 2)} × ${fmt(A, 0)} m² = ${fmt(computavelMax, 0)} m² computáveis\nCada apto: ${fmt(prog.areaPriv, 1)} m² × ${fmt(prog.fatorComp, 2)} = ${fmt(acUH, 1)} m²\n${fmt(computavelMax, 0)} ÷ ${fmt(acUH, 1)} = ${fmt(uhCABruto, 1)} → ${uhCA}`,
        fonte: reg.caExtra ? R.cohab.caExtra : zona.fonteCa },
      { id: "dens", nome: "Densidade", longo: "densidade", uh: uhDens,
        conta: densMax ? `${fmt(densMax, 0)} UH/ha × ${fmt(A / 10000, 4)} ha${gleba ? " × 0,6" : ""} = ${fmt(uhDensBruto, 1)} → ${uhDens}` : "sem densidade máxima nesta zona",
        fonte: fonteDens },
      { id: "env", nome: "Altura e recuos", longo: "altura, recuos e afastamentos", uh: uhEnv,
        conta: `Até ${nMax} andares${teto ? ` (${fmt(teto, 1)} m ÷ ${fmt(pe, 2)} m)` : ""}${op.terreoSemApto ? ", térreo sem apartamento" : ""}\n` +
          resumoAndares(melhor.and, "uhLegal") + `\nAptos por andar: planta permitida × ${fmt(prog.eficiencia * 100, 0)}% (aproveitamento) ÷ ${fmt(prog.areaPriv, 1)} m²\nTotal: ${uhEnv}`,
        fonte: fonteTeto || zona.fonteAltura },
      { id: "vagas", nome: "Vagas", longo: "vagas que cabem", uh: uhVagas,
        conta: (ratio > 0 || rotativa) ? `Cabem: térreo ${vagasTerreo} + ${subsolos} subsolo${subsolos === 1 ? "" : "s"} × ${porNivel} = ${vagasCabem}\nExigidas: ${fmt(ratio, 2)} por apto${rotativa ? " + rotativa 1 a cada 20" : ""}\n${uhVagas} aptos → ${vagasExig(uhVagas)} vagas ✓\n${uhVagas + 1} aptos → ${vagasExig(uhVagas + 1)} vagas ✗` : "vagas não obrigatórias neste regime",
        fonte: reg.cohab ? R.cohab.vagas : R.vagas.porUH.fonte },
    ];
    if (isFinite(capAptos)) limites.push({ id: "planta", nome: "Planta-tipo", longo: "planta-tipo (premissa)", uh: uhPlanta, premissa: true,
      conta: `Premissa: ${torres > 1 ? `${torres} torres × ` : ""}${prog.aptosPorAndar} aptos por andar\n` + resumoAndares(melhorP.and, "uh") + `\nTotal: ${uhPlanta}`,
      fonte: { lei: "Premissa", art: "aptos por andar e torres", nota: "mude em Premissas" } });
    const uh = Math.max(0, Math.min(...limites.map(l => l.uh)));
    const ordem = limites.slice().sort((a, b) => a.uh - b.uh);
    const manda = ordem[0].id;
    out.uh = uh; out.manda = manda; out.limites = limites;
    out.potencial = { caMax, computavelMax, caBas, densMax, uhDens, uhCA, teto, nMax };
    out.empate = limites.filter(l => l.uh === uh).map(l => l.id);

    // ---- prédio: andares necessários
    let pred = null;
    for (const c of caps) { if (c.somaPlanta >= uh) { pred = c; break; } }
    if (!pred) pred = melhorP;
    // corta as unidades excedentes do último andar
    let rest = uh;
    pred.and.forEach(a => { a.uhProj = Math.min(a.uh, rest); rest -= a.uhProj; });
    let nNec = pred.n;
    while (nNec > 1 && pred.and[nNec - 1].uhProj === 0 && uh > 0) nNec--;
    if (nNec !== pred.n) pred = Object.assign({}, caps[nNec - 1], { and: pred.and.slice(0, nNec) });
    if (uh === 0) nNec = 0;
    const andProj = pred.and.slice(0, Math.max(1, nNec));
    const altura = nNec * pe;
    const uhPorAndarMax = Math.max(0, ...andProj.map(a => a.uhProj || 0));
    const plate = Math.min(...andProj.filter(a => a.k > 1 || !op.terreoSemApto).map(a => a.area).concat([Infinity]));
    const plateArea = isFinite(plate) ? Math.min(plate, uhPorAndarMax * abUH || plate) : 0;
    const torre = torreIlustrativa(pts, tipos, andProj, plateArea, op);

    // ---- Código de Obras: espaço I por face, com a torre ilustrativa
    const facesI = [];
    if (torre && nNec >= 2) {
      const ref = pts;
      for (let i = 0; i < ref.length; i++) {
        if (tipos[i] === "chanfro") continue;
        const a = ref[i], b = ref[(i + 1) % ref.length], L = comp(a, b); if (L < 0.5) continue;
        const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [-t[1], t[0]];
        const dist = Math.min(...torre.anel.map(p => (p[0] - a[0]) * nrm[0] + (p[1] - a[1]) * nrm[1]));
        const rua = RUA.has(tipos[i]);
        let ate = 1;
        for (let k = 2; k <= nNec; k++) {
          const need = k <= 3 ? (rua ? 0 : R.codigoObras.janela.v) : (rua ? (1 - R.codigoObras.espacoI.avancoRua) * espacoI(k) : espacoI(k));
          if (dist + 1e-6 >= need) ate = k; else break;
        }
        facesI.push({ i, tipo: tipos[i], nome: NOME_TIPO[tipos[i]], dist, ateAndar: ate, todos: ate >= nNec });
      }
      if (facesI.some(f => f.tipo === "frente" && !f.todos) || facesI.some(f => RUA.has(f.tipo))) lac("CO2");
      const ruins = facesI.filter(f => !f.todos && !RUA.has(f.tipo));
      if (ruins.length) {
        const pior = Math.min(...ruins.map(f => f.ateAndar));
        alerta("conferir", pior >= 2 ? `Acima do ${pior}º andar, quarto e sala não podem dar para ${ruins.length > 1 ? "as divisas" : "a " + ruins[0].nome.toLowerCase()}` : `Quarto e sala não podem dar para ${ruins.length > 1 ? "as divisas" : "a " + ruins[0].nome.toLowerCase()}`,
          `Espaço de insolação I = 3 + 0,70 × (andar − 8) não cabe sem passar da divisa. Vire quartos e sala para a frente e o fundo, ou use cozinha e banheiro nessas faces.`, "CO1", R.codigoObras.espacoI.fonte);
      }
    }

    // ---- áreas
    const privTotal = uh * prog.areaPriv;
    const compUsado = uh * acUH;
    const acimaSolo = andProj.reduce((s, a) => s + (a.k === 1 && op.terreoSemApto ? Math.min(a.area, plateArea || a.area) : (a.uhProj || 0) * abUH), 0);
    const garagem = subsolos * Ageo;
    const construida = acimaSolo + garagem;
    out.areas = { privTotal, compUsado, naoComputavel: Math.max(0, acimaSolo - compUsado), acimaSolo, garagem, construida, plate: plateArea };

    // ---- vagas (saída)
    const vagasProj = (ratio > 0 || rotativa) ? vagasExig(uh) : 0;
    const vagasMais1 = uhPorVagas(cabemCom(subsolos + 1));
    out.vagas = {
      ratio, rotativa, exigidas: vagasProj, cabem: vagasCabem, terreo: vagasTerreo, porNivel, subsolos,
      motos: reg.cohab ? 0 : Math.ceil(uh / R.vagas.moto.cada - 1e-9),
      pcd: Math.ceil(vagasProj * R.vagas.pcd.pct - 1e-9), pequenasMax: Math.floor(vagasProj * R.vagas.pequenaMax.pct),
      uhComMaisUmSubsolo: Math.min(uhCA, uhDens, uhEnv, uhPlanta, vagasMais1),
    };
    if (manda === "vagas" && !zona.semSubsolo) {
      const u2 = out.vagas.uhComMaisUmSubsolo, m2 = [["ca", uhCA], ["dens", uhDens], ["env", uhEnv], ["planta", uhPlanta], ["vagas", vagasMais1]].sort((a, b) => a[1] - b[1])[0][0];
      if (u2 > uh) alerta("ajustar", `Com ${subsolos + 1} subsolo${subsolos + 1 === 1 ? "" : "s"}, cabem ${u2} apartamentos`, `O limite passa a ser ${LIMA[m2]}.`, null, null);
    }
    if (manda === "planta") {
      const u2 = Math.min(uhCA, uhDens, uhEnv, uhVagas, plantaCom((prog.aptosPorAndar + 1) * torres));
      if (u2 > uh) alerta("ajustar", `Com ${prog.aptosPorAndar + 1} aptos por andar, cabem ${u2} apartamentos`, "Hoje quem limita é a sua premissa de planta-tipo, não a lei. Mude em Premissas.", null, null);
    }
    if (subsolos > 0) alerta("info", "Subsolo: laudo de sondagem do lençol freático", "Escavação acima de 2 m exige laudo e não pode rebaixar o lençol (LC 465/2024, art. 73, §2º).", null, { lei: "LC 465/2024", art: "art. 73, §2º" });
    if (reg.cohab) lac("C5");

    // ---- outorga
    const excesso = Math.max(0, compUsado - caBas * A);
    const vmt = +ec.vmt || 0;
    let outorga = 0, outorgaVig = 0, outorgaPLC = 0, fpAPG = ec.fpAPG;
    if (fpAPG == null || fpAPG === "") { fpAPG = 0.15; if (cenId === "plc98") lac("P1"); }
    fpAPG = +fpAPG;
    const fpZ = zona.fpZ != null ? zona.fpZ : 0.10;
    outorgaVig = excesso * vmt * (+ec.fp) * (+ec.escalonamento);
    outorgaPLC = Math.max(0, compUsado - (zona.caBas || 1) * A) * vmt * (fpAPG + fpZ);
    const isentoOut = reg.outorga === "isento";
    outorga = isentoOut ? 0 : (cenId === "plc98" ? outorgaPLC : outorgaVig);
    if (!isentoOut && excesso > 0 && cenId === "vigente") lac("O1");
    if (!isentoOut && excesso > 0) lac("O2");
    if (reg.outorga === "confirmar") { lac("O3"); lac("C4"); alerta("conferir", "Tipo B: contei outorga e contribuição social como se pagasse.", "Tipo B fica parte dentro, parte fora da definição de EHIS do Plano Diretor (até a Faixa 2 do MCMV).", "C4", R.outorga.ehisDef); }
    if (regId === "cohabA" || regId === "ehis208") chk("conferir", "Isenção de outorga e de contribuição social: 5% a 30% das unidades na Faixa 1 do MCMV.", R.outorga.ehisDef);
    out.outorga = {
      excessoM2: excesso, caBas, caUsado: compUsado / A, vmt, isento: isentoOut, status: reg.outorga,
      vigente: isentoOut ? 0 : outorgaVig, plc98: isentoOut ? 0 : outorgaPLC, valor: outorga,
      fp: +ec.fp, escalonamento: +ec.escalonamento, fpAPG, fpZ,
      formula: cenId === "plc98" ? R.outorga.plc98.formula : R.outorga.vigente.formula,
      pagamento: cenId === "plc98" ? R.outorga.plc98.pagamento : R.outorga.vigente.pagamento,
      fonte: cenId === "plc98" ? R.outorga.plc98.fonte : R.outorga.vigente.fonte,
    };

    // ---- contribuição social e EIV
    const lim = gleba ? "ateGleba" : "ate";
    const eivAcima = gleba ? R.cs.eivAcima.gleba : R.cs.eivAcima.lote;
    const cub = nNec <= 8 ? +ec.cubR8N : +ec.cubR16N;
    let aliq = 0, eiv = false;
    if (uh > eivAcima) eiv = true;
    else aliq = (R.cs.faixas.find(f => uh <= f[lim]) || R.cs.faixas[R.cs.faixas.length - 1]).aliq;
    const isentoCS = reg.cs === "isento";
    let csValor = 0, mitig = 0;
    if (!isentoCS && !eiv) csValor = construida * cub * aliq;
    if (reg.cohab && eiv) mitig = construida * (+ec.cubR8N) * (reg.mitigatoriaPct || 0);
    out.cs = { aliq, eiv, cub, cubNome: nNec <= 8 ? "R8-N" : "R16-N", base: construida, valor: csValor, isento: isentoCS, mitigatoria: mitig, eivAcima, fonte: R.cs.fonte };
    if (eiv) alerta("ajustar", `Mais de ${eivAcima} apartamentos: EIV obrigatório${reg.cohab ? " e contrapartida mitigatória" : ""}`, `Com ${eivAcima} aptos o EIV não é exigido.`, null, reg.cohab ? R.cohab.mitigatoria : R.cs.fonte);
    else if (!isentoCS && uh > R.cs.faixas[0][lim] && uh <= R.cs.faixas[0][lim] + 6) alerta("info", `Com ${R.cs.faixas[0][lim]} apartamentos a contribuição social cai de 0,8% para 0,5%.`, "", null, R.cs.fonte);
    if (!isentoCS && !eiv) chk("conferir", `Contribuição social de ${fmt(aliq * 100, 1)}% sobre ${fmt(construida, 0)} m² × CUB ${out.cs.cubNome}, paga antes do alvará.`, R.cs.fonte);
    else if (isentoCS) chk("ok", "Contribuição social: EHIS não paga.", R.cs.ehis);
    if (reg.cohab && uh <= 200) chk("ok", "Até 200 unidades: EIV dispensado no regime Cohab.", R.cs.eivCohab);
    else if (!eiv) chk("ok", `EIV não exigido (até ${eivAcima} unidades).`, R.cs.fonte);

    // ---- contrapartida Cohab
    const contrapartida = reg.contrapartida ? Math.ceil(uh * reg.contrapartida - 1e-9) : 0;
    if (reg.contrapartida) { lac("C7"); chk("conferir", `Contrapartida: ${contrapartida} apto${contrapartida === 1 ? "" : "s"} para a Cohab (2%).`, R.cohab.contrapartida); }

    // ---- dinheiro (OSPA + MCMV)
    const preco = +ec.precoM2[regId] || 0, tetoUn = +ec.tetoUnidade[regId] || 0;
    const precoUnid = tetoUn > 0 ? Math.min(prog.areaPriv * preco, tetoUn) : prog.areaPriv * preco;
    const vend = Math.max(0, uh - contrapartida);
    const vgv = vend * precoUnid;
    const obra = (acimaSolo + garagem * (+ec.fatorGaragem)) * (+ec.custoObraM2);
    const pctVGV = (+ec.projetos) + (+ec.marketing) + (+ec.corretagem) + (+ec.impostos);
    const despesas = vgv * ((+ec.projetos) + (+ec.marketing));
    const deducoes = vgv * ((+ec.corretagem) + (+ec.impostos));
    const terreno = +ec.terreno || 0;
    const custos = obra + terreno + outorga + csValor + mitig + despesas;
    const lucro = vgv - deducoes - custos;
    const terrenoMax = vgv * (1 - pctVGV - (+ec.margemAlvo)) - obra - outorga - csValor - mitig;
    out.dinheiro = {
      preco, teto: tetoUn, precoUnid, vend, vgv, obra, despesas, deducoes, terreno, outorga, cs: csValor, mitigatoria: mitig, custos, lucro,
      margem: vgv > 0 ? lucro / vgv : 0, roi: custos > 0 ? lucro / custos : 0,
      terrenoMax, terrenoMaxUH: uh > 0 ? terrenoMax / uh : 0, semTerreno: terreno === 0,
    };
    lac("M1");

    // ---- checklist do roteiro
    if (densMax) chk(uh <= uhDens ? "ok" : "ajustar", `Densidade: ${fmt(uh / (A / 10000), 0)} UH/ha (máximo ${fmt(densMax, 0)}).`, fonteDens);
    if (uhDensMin && uh < uhDensMin) chk("ajustar", `${uh} unidades ficam abaixo da densidade mínima (${uhDensMin}).`, zona.fonteDens);
    chk("ok", `Altura do prédio: ${nNec} andares, ${fmt(altura, 1)} m${teto ? ` (máximo ${fmt(teto, 1)} m)` : ""}.`, fonteTeto || zona.fonteAltura);
    if (vagasProj) chk(vagasProj <= vagasCabem ? "ok" : "ajustar", `Vagas: ${vagasProj} exigidas, ${vagasCabem} cabem (estimativa).`, reg.cohab ? R.cohab.vagas : R.vagas.porUH.fonte);
    else chk("na", "Vagas de carro não obrigatórias.", reg.cohab ? R.cohab.vagas : R.vagas.porUH.fonte);
    if (vagasProj) {
      chk("conferir", `PCD: ${out.vagas.pcd} vaga${out.vagas.pcd === 1 ? "" : "s"} (2%, incluídas).`, R.vagas.pcd.fonte);
      chk("conferir", `Vagas pequenas (P): no máximo ${out.vagas.pequenasMax} (50%).`, R.vagas.pequenaMax.fonte);
      if (!reg.cohab) chk("conferir", `Moto/bicicleta: ${out.vagas.motos} (1 a cada 20, somadas).`, R.vagas.moto.fonte);
      chk("conferir", "Rampa com até 20% e 2 m planos no início; circulação de 2,75 m por sentido.", R.vagas.rampa.fonte);
    }
    chk("conferir", `Área permeável: ${fmt(tpArea, 0)} m² na implantação (pode completar até 30% com piso drenante ou poço).`, reg.cohab ? R.cohab.tp : zona.tp.fonte);
    if (!reg.cohab) {
      chk("conferir", "Fechamento da frente com 2/3 de permeabilidade visual.", { lei: "LC 208/2018", art: "art. 110" });
      chk("conferir", `Guia rebaixada: no máximo ${fmt(testada * R.comuns.guiaRebaixada.maxPct, 1)} m (50% da testada), trechos até 8 m.`, R.comuns.guiaRebaixada.fonte);
    }
    if (esquina) chk("conferir", "Acesso de carros a 6 m ou mais da esquina.", R.comuns.acessoEsquina.fonte);
    if (subsolos > 0) chk("conferir", "Laje do 1º subsolo até 0,50 m acima do passeio para ocupar recuos.", R.comuns.subsoloNosRecuos);
    chk("conferir", "RIT da EMDEC (Decreto 23.119/2023) quando exigido.", { lei: "Decreto 23.119/2023", art: "art. 11" });
    if (nNec >= 5) { lac("CO3"); chk("conferir", `${nNec} andares: elevador (leitura conservadora a partir de 5 andares).`, { lei: "NBR 9050 / Código de Obras", art: "lacuna CO3" }); }
    if (uh > 0 && compUsado > computavelMax + 1e-6) chk("ajustar", "Área computável acima do CA máximo.", zona.fonteCa);
    if (zona.caMin && compUsado < zona.caMin * A && uh > 0) chk("conferir", `Área computável abaixo do CA mínimo (${fmt(zona.caMin, 2)}): imóvel pode ser considerado subutilizado.`, zona.fonteCa);
    if (zona.efpObrigatoria) chk("conferir", "ZC4: fruição pública obrigatória.", { lei: "LC 208/2018", art: "arts. 111–116" });
    if (cenId === "plc98") alerta("info", "Cenário PLC 98/2026: não é a lei em vigor.", cen.situacao, null, { lei: "PLC 98/2026", art: "" });

    // ---- bombeiros (régua a conferir na IT 11)
    const hB = Math.max(0, (nNec - 1) * pe);
    out.bombeiros = { altura: hB, faixa: hB <= 6 ? "até 6 m" : hB <= 12 ? "6 a 12 m" : hB <= 23 ? "12 a 23 m" : hB <= 30 ? "23 a 30 m" : "acima de 30 m" };

    // ---- envelope (saída)
    out.predio = { andares: nNec, altura, plate: plateArea, torre, porAndar: andProj.map(a => ({ k: a.k, area: a.area, uh: a.uhProj || 0, dist: a.dist })) };
    const cMax = caps[nMax - 1];
    out.envelope = { n: nMax, H: nMax * pe, teto, terreoSemApto: op.terreoSemApto, faixas: faixasDe(cMax.and), andares: cMax.and.map(a => ({ k: a.k, area: a.area, uh: a.uhLegal, dist: a.dist })) };
    out.premissaPlanta = { aptosPorAndar: prog.aptosPorAndar, torres };
    out.espacoI = facesI;
    out.distancias = tipos.map((t, i) => ({
      i, tipo: t, nome: NOME_TIPO[t], comp: comp(pts[i], pts[(i + 1) % pts.length]),
      terreo: distLado(t, 1, nMax * pe, ctx), torre: distLado(t, Math.max(4, Math.ceil(10.01 / pe)), nMax * pe, ctx),
      topo: distLado(t, nMax, nMax * pe, ctx),
    }));
    out.resumo = { uh, manda, andares: nNec, altura, vagasExig: vagasProj, vagasCabem, vgv, margem: out.dinheiro.margem, outorga, contrapartida, A, testada };
    out.contrapartida = contrapartida;
    out.lacunas.sort();
    return out;
  }

  const LIMA = { ca: "o CA", dens: "a densidade", env: "a altura e os recuos", vagas: "as vagas", planta: "a planta-tipo" };

  function resumoAndares(and, campo) {
    const g = [];
    for (const a of and) {
      const u = g[g.length - 1], v = a[campo || "uh"];
      if (u && u.uh === v && Math.abs(u.area - a.area) < 0.5) u.k1 = a.k; else g.push({ k0: a.k, k1: a.k, uh: v, area: a.area });
    }
    return g.map(x => `${x.k0 === x.k1 ? `Andar ${x.k0}` : `Andares ${x.k0}–${x.k1}`}: planta ${fmt(x.area, 0)} m² → ${x.uh} apto${x.uh === 1 ? "" : "s"}${x.k1 > x.k0 ? " cada" : ""}`).join("\n");
  }

  // Maior retângulo dentro de um anel, com os lados nas direções (t, n). Grade de células inteiras
  // dentro do anel + maior retângulo do histograma; depois empurra cada lado até a borda.
  function retanguloInscrito(anel, a, t) {
    const nrm = [-t[1], t[0]];
    const uv = anel.map(p => [(p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1], (p[0] - a[0]) * nrm[0] + (p[1] - a[1]) * nrm[1]]);
    const us = uv.map(p => p[0]), vs = uv.map(p => p[1]);
    const umin = Math.min(...us), vmin = Math.min(...vs), W = Math.max(...us) - umin, H = Math.max(...vs) - vmin;
    const res = Math.max(0.2, Math.max(W, H) / 110);
    const nc = Math.max(1, Math.ceil(W / res)), nl = Math.max(1, Math.ceil(H / res));
    const n = uv.length, tol = 1e-6;
    const dentro = (u, v) => {
      let c = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [x1, y1] = uv[i], [x2, y2] = uv[j];
        if ((y1 > v) !== (y2 > v) && u < (x2 - x1) * (v - y1) / (y2 - y1) + x1) c = !c;
      }
      return c;
    };
    const longe = (u, v, d) => {
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [x1, y1] = uv[j], [x2, y2] = uv[i], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
        const k = L2 > 0 ? Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / L2)) : 0;
        if (Math.hypot(u - x1 - k * dx, v - y1 - k * dy) < d) return false;
      }
      return true;
    };
    const alt = new Array(nc).fill(0);
    let best = null;
    for (let l = 0; l < nl; l++) {
      const v = vmin + (l + 0.5) * res;
      for (let c = 0; c < nc; c++) {
        const u = umin + (c + 0.5) * res;
        alt[c] = dentro(u, v) && longe(u, v, res * 0.7072) ? alt[c] + 1 : 0;
      }
      const pilha = [];
      for (let c = 0; c <= nc; c++) {
        const h = c < nc ? alt[c] : 0;
        while (pilha.length && alt[pilha[pilha.length - 1]] >= h) {
          const top = pilha.pop(), hh = alt[top]; if (!hh) continue;
          const c0 = pilha.length ? pilha[pilha.length - 1] + 1 : 0, area = hh * (c - c0);
          if (!best || area > best.area) best = { area, c0, c1: c, l0: l - hh + 1, l1: l + 1 };
        }
        pilha.push(c);
      }
    }
    if (!best) return null;
    let r = { u0: umin + best.c0 * res, u1: umin + best.c1 * res, v0: vmin + best.l0 * res, v1: vmin + best.l1 * res };
    // empurra cada lado até a borda (passos de 2 cm, testando pontos a cada 10 cm do lado)
    const ladoDentro = (q) => {
      const pts = [];
      const seg = (p0, p1) => { const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), m = Math.max(1, Math.ceil(L / 0.1)); for (let i = 0; i <= m; i++) pts.push([p0[0] + (p1[0] - p0[0]) * i / m, p0[1] + (p1[1] - p0[1]) * i / m]); };
      seg([q.u0, q.v0], [q.u1, q.v0]); seg([q.u1, q.v0], [q.u1, q.v1]); seg([q.u1, q.v1], [q.u0, q.v1]); seg([q.u0, q.v1], [q.u0, q.v0]);
      return pts.every(p => dentro(p[0], p[1]) || !longe(p[0], p[1], tol * 10));
    };
    for (const [k, sgn] of [["u0", -1], ["u1", 1], ["v0", -1], ["v1", 1]]) {
      for (let i = 0; i < Math.ceil(res * 1.5 / 0.02); i++) {
        const q = Object.assign({}, r); q[k] += sgn * 0.02;
        if (!ladoDentro(q)) break;
        r = q;
      }
    }
    r.area = (r.u1 - r.u0) * (r.v1 - r.v0);
    return r;
  }

  // Torre ilustrativa: lâmina retangular colada no recuo de frente, larga como a planta permitida,
  // dentro do envelope. Em lote torto, procura o maior retângulo que cabe, alinhado a um dos lados.
  function torreIlustrativa(pts, tipos, and, P, op) {
    if (!P || P <= 0) return null;
    const tipoAnd = and.filter(a => a.k > 1 || !op.terreoSemApto);
    if (!tipoAnd.length) return null;
    const menor = tipoAnd.reduce((m, a) => a.area < m.area ? a : m, tipoAnd[0]);
    if (!menor.mp.length) return null;
    const ref = referencial(pts, tipos);
    const uv = []; menor.mp.forEach(poly => poly[0].forEach(p => uv.push(ref.paraUV(p))));
    let umin = Math.min(...uv.map(p => p[0])), umax = Math.max(...uv.map(p => p[0]));
    let vmin = Math.min(...uv.map(p => p[1])), vmax = Math.max(...uv.map(p => p[1]));
    let base = ref;
    // planta do envelope não é retângulo alinhado à frente: usa o maior retângulo que cabe
    if ((umax - umin) * (vmax - vmin) > menor.area * 1.02) {
      let anel = null, am = 0;
      menor.mp.forEach(p => { const a = Math.abs(areaAssinada(p[0])); if (a > am) { am = a; anel = p[0].slice(0, -1); } });
      const dirs = [ref.t];
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length], L = comp(p, q); if (L < 4) return;
        const t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
        if (!dirs.some(d => Math.abs(d[0] * t[1] - d[1] * t[0]) < 0.05)) dirs.push(t);
      });
      let melhor = null;
      dirs.forEach((t, i) => {
        const r = retanguloInscrito(anel, ref.a, t);
        if (!r) return;
        const nota = r.area * (i === 0 ? 1.1 : 1); // prefere alinhar à frente
        if (!melhor || nota > melhor.nota) melhor = Object.assign(r, { nota, t });
      });
      if (melhor) {
        const t = melhor.t, nrm = [-t[1], t[0]], a = ref.a;
        base = { a, t, n: nrm, paraXY: (u, v) => [a[0] + t[0] * u + nrm[0] * v, a[1] + t[1] * u + nrm[1] * v] };
        umin = melhor.u0; umax = melhor.u1; vmin = melhor.v0; vmax = melhor.v1;
      }
    }
    const w = umax - umin, d = vmax - vmin;
    let W = w, D = P / w;
    if (D < 12) { D = Math.min(d, 12); W = Math.min(w, P / D); }
    if (D > d) { D = d; W = Math.min(w, P / d); }
    const u0 = (umin + umax) / 2 - W / 2, v0 = vmin;
    const ret = [[u0, v0], [u0 + W, v0], [u0 + W, v0 + D], [u0, v0 + D]].map(q => base.paraXY(q[0], q[1]));
    let mp;
    try { mp = PC.intersection([[...ret, ret[0]]], menor.mp); } catch (e) { mp = [[[...ret, ret[0]]]]; }
    if (!mp.length) return null;
    let maior = mp[0], am = 0;
    mp.forEach(p => { const a = Math.abs(areaAssinada(p[0])); if (a > am) { am = a; maior = p; } });
    const anel = maior[0].slice(0, -1);
    return { anel, area: am, largura: W, profundidade: D };
  }

  // Todos os regimes lado a lado (mesmo lote, mesmo cenário).
  function comparar(ent) {
    return R.ordemRegimes.map(id => {
      const r = analisar(Object.assign({}, ent, { regime: id }));
      return { regime: id, nome: R.regimes[id].nome, curto: R.regimes[id].curto, r };
    });
  }

  function fmt(v, d) {
    if (v == null || !isFinite(v)) return "—";
    return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  const Motor = {
    analisar, comparar, retangulo, chanfrar, normalizar, classificar, tiposPorVizinhos, referencial,
    areaAssinada, areaMulti, recortar, distLado, faixaA, espacoI,
    TIPOS, NOME_TIPO, RUA, fmt, PADRAO_OP, PADRAO_PROG, PADRAO_ECON,
  };
  if (emNode) module.exports = Motor; else root.Motor = Motor;
})(typeof globalThis !== "undefined" ? globalThis : this);
