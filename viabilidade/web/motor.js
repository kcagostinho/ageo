// Motor de viabilidade HMV — Campinas.
// Recebe o terreno (polígono em metros, tipo de cada lado), a zona, o regime e o programa;
// devolve parâmetros com fonte, verificações, envelope por faixa de altura e capacidade.
// O código decide; nenhum número vem de IA.
(function (root) {
  "use strict";
  const emNode = typeof module !== "undefined" && module.exports;
  const R = emNode ? require("./regras.js") : root.REGRAS;
  const PC = emNode ? require("./vendor/polygon-clipping.umd.min.js") : root.polygonClipping;

  const TIPOS = ["frente", "rua_lateral", "rua_fundo", "divisa_lateral", "divisa_fundo"];
  const NOME_TIPO = {
    frente: "Frente (rua)", rua_lateral: "Rua lateral (esquina)", rua_fundo: "Rua de fundo",
    divisa_lateral: "Divisa lateral", divisa_fundo: "Divisa de fundo",
  };
  const EPS = 1e-6;

  // ---------- geometria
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

  // Garante sentido anti-horário; remapeia o tipo de cada lado se inverter.
  function normalizar(pts, tipos) {
    const n = pts.length;
    if (areaAssinada(pts) >= 0) return { pts: pts.map(p => [p[0], p[1]]), tipos: tipos.slice() };
    const q = pts.slice().reverse().map(p => [p[0], p[1]]);
    const t = q.map((_, k) => tipos[(n - 2 - k + 2 * n) % n]);
    return { pts: q, tipos: t };
  }

  // Classificação inicial: lado 0 = frente; o lado mais "oposto" à frente = divisa de fundo; os outros, divisas laterais.
  function classificar(pts) {
    const n = pts.length, dir = i => { const a = pts[i], b = pts[(i + 1) % n], L = comp(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
    const d0 = dir(0);
    let fundo = -1, melhor = 2;
    for (let i = 1; i < n; i++) { const d = dir(i), c = d[0] * d0[0] + d[1] * d0[1]; if (c < melhor) { melhor = c; fundo = i; } }
    return pts.map((_, i) => i === 0 ? "frente" : (i === fundo && melhor < -0.5 ? "divisa_fundo" : "divisa_lateral"));
  }

  // Faixa recuada de um lado (largura d para dentro), estendida nos cantos para seguir
  // a regra das "linhas paralelas aos alinhamentos" (LC 208, art. 2º, I, a e XLIII, a).
  function faixaDoLado(pts, i, d) {
    const n = pts.length;
    const a = pts[i], b = pts[(i + 1) % n];
    const L = comp(a, b); if (L < EPS) return null;
    const tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, nx = -ty, ny = tx; // normal para dentro (anti-horário)
    const giro = (j) => { // ângulo de giro no vértice j (entre o lado j-1 e o lado j)
      const p = pts[(j - 1 + n) % n], v = pts[j], w = pts[(j + 1) % n];
      const ux = v[0] - p[0], uy = v[1] - p[1], wx = w[0] - v[0], wy = w[1] - v[1];
      return Math.atan2(ux * wy - uy * wx, ux * wx + uy * wy);
    };
    const ext = (tau) => {
      if (tau < 0) return d;                      // vértice reentrante: canto quadrado
      if (tau >= Math.PI / 2 - 1e-9) return 0;    // canto agudo ou reto: nada a estender
      return Math.min(2 * d, d / Math.tan(tau));  // canto obtuso: até a linha paralela encontrar o vizinho
    };
    const ea = ext(giro(i)), eb = ext(giro((i + 1) % n));
    const a2 = [a[0] - tx * ea, a[1] - ty * ea], b2 = [b[0] + tx * eb, b[1] + ty * eb];
    const o = 0.01; // pequena folga para fora, evita lascas numéricas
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

  // ---------- regras de distância por faixa de altura
  const formula = (base, limite, H) => base + Math.max(0, H - limite) / R.comuns.passo * R.comuns.acrescimo;

  function distLado(tipo, fx, c) {
    const { H, zona, reg, op, esquina } = c;
    const ate10 = fx.ate <= 10 + EPS;
    const efp = op.efp && zona.efp && ate10;
    const janela = op.janelasNaDivisa ? R.comuns.janelaDivisa.v : 0;
    let t = tipo;
    if (zona.especial === "BG") {
      const r = zona.recuos;
      if (t === "frente" || t === "rua_fundo") return r.frente;
      if (t === "rua_lateral") return r.ruaLateral;
      if (t === "divisa_lateral") return r.divisaLateral;
      return esquina ? r.divisaLateral : r.divisaFundo;
    }
    if (t === "frente" || t === "rua_fundo") {
      if (reg.dispensaRecuoFrente && op.usarDispensaA && t === "frente") return 0;
      if (efp) return 0;
      return fx.de >= 100 - EPS ? formula(5, 100, H) : 5;
    }
    if (t === "rua_lateral") {
      if (reg.dispensaRecuoFrente && op.usarDispensaA) return 0;
      if (efp) return 0;
      return fx.de >= 80 - EPS ? formula(2, 80, H) : 2;
    }
    if (reg.cohab) {
      if (op.c1SoAcima10 && ate10) return janela;
      return reg.afast;
    }
    if (t === "divisa_fundo" && esquina) t = "divisa_lateral";
    if (ate10) return janela;
    if (t === "divisa_lateral") return fx.de >= 37 - EPS ? formula(3, 37, H) : 3;
    return fx.de >= 58 - EPS ? formula(6, 58, H) : 6; // divisa_fundo
  }

  function envelope(pts, tipos, c) {
    const H = c.H;
    const cortes = [0, 10, 37, 58, 80, 100].filter(v => v < H - EPS).concat([H]);
    let faixas = [];
    for (let k = 0; k < cortes.length - 1; k++) {
      const fx = { de: cortes[k], ate: cortes[k + 1] };
      fx.dist = tipos.map(t => Math.round(distLado(t, fx, c) * 100) / 100);
      faixas.push(fx);
    }
    // junta faixas vizinhas com as mesmas distâncias
    faixas = faixas.reduce((acc, fx) => {
      const ult = acc[acc.length - 1];
      if (ult && ult.dist.every((d, i) => Math.abs(d - fx.dist[i]) < 1e-9)) ult.ate = fx.ate; else acc.push(fx);
      return acc;
    }, []);
    faixas.forEach(fx => { fx.mp = recortar(pts, fx.dist); fx.area = areaMulti(fx.mp); });
    return faixas;
  }
  const faixaNaAltura = (faixas, h) => faixas.find(f => h > f.de + EPS && h <= f.ate + EPS) || faixas[faixas.length - 1];

  // ---------- análise
  const PADRAO_OP = {
    pePiso: 2.88, alturaAlvo: null, tetoViracopos: null, caBas: 1,
    efp: false, janelasNaDivisa: false, loteAntigo: false, gleba: false, bairroProtegido: false,
    c1SoAcima10: false, c2SemTetoZona: false, usarDispensaA: false, rotativaObrigatoria: true,
    terreoSemApto: true,
  };
  const PADRAO_PROG = { areaPriv: 45, fatorComp: 1.25, vagasPorUH: null, m2PorVaga: 27, subsolos: 1, vagasTerreo: true, plantaTipo: null };

  function analisar(ent) {
    const op = Object.assign({}, PADRAO_OP, ent.opcoes || {});
    const prog = Object.assign({}, PADRAO_PROG, ent.programa || {});
    const zona = R.zonas[ent.zona];
    const reg = R.regimes[ent.regime || "mercado"];
    const out = { zona: ent.zona, regime: ent.regime || "mercado", verificacoes: [], parametros: [], avisos: [], lacunas: [] };
    const chk = (ok, texto, fonte) => out.verificacoes.push({ ok, texto, fonte });
    const par = (nome, valor, fonte, obs) => out.parametros.push({ nome, valor, fonte, obs: obs || "" });
    const lac = (id) => { if (!out.lacunas.includes(id)) out.lacunas.push(id); };

    if (!ent.pts || ent.pts.length < 3) { out.erro = "Desenhe o terreno (pelo menos 3 vértices)."; return out; }
    if (!zona) { out.erro = "Escolha a zona."; return out; }
    const { pts, tipos } = normalizar(ent.pts, ent.tipos || classificar(ent.pts));
    out.pts = pts; out.tipos = tipos;
    const A = areaMulti([[pts.concat([pts[0]])]]);
    const testada = pts.reduce((s, p, i) => s + (tipos[i] === "frente" ? comp(p, pts[(i + 1) % pts.length]) : 0), 0);
    const esquina = tipos.includes("frente") && tipos.includes("rua_lateral");
    out.area = A; out.testada = testada; out.esquina = esquina;

    // 1. HMV permitida?
    if (zona.hmv === false) { chk(false, `HMV não é permitida na ${ent.zona} (${zona.motivo}).`, zona.fonteHmv); out.permitido = false; return out; }
    if (zona.hmv === null) { chk(null, `${zona.nome}: ${zona.motivo}.`, zona.fonteHmv); out.permitido = false; return out; }
    if (op.bairroProtegido) { chk(false, "Quarteirão com restrição: só edificação horizontal (Taquaral, Chácara Primavera e outros).", { lei: "LC 208/2018", art: "art. 74" }); out.permitido = false; return out; }
    chk(true, `HMV permitida na ${ent.zona}.`, zona.fonteHmv);
    out.permitido = true;
    if (reg.cohab) chk(null, `Regime ${reg.nome}: pelo menos 80% das unidades para famílias com renda de ${reg.renda}.`, reg.fonte);

    // 2. Lote e testada
    const gleba = op.gleba && A > R.comuns.gleba.acima;
    if (zona.lote) {
      const okMin = A >= zona.lote[0] - EPS, okMax = A <= zona.lote[1] + EPS;
      if (okMin && okMax) chk(true, `Área do lote ${fmt(A, 0)} m² entre ${fmt(zona.lote[0], 0)} e ${fmt(zona.lote[1], 0)} m².`, zona.fonteLote);
      else if (!okMin && op.loteAntigo) chk(true, `Lote de ${fmt(A, 0)} m² abaixo do mínimo (${fmt(zona.lote[0], 0)} m²), mas é lote anterior a 2018: HMV permitida.`, R.comuns.loteAntigo);
      else chk(false, `Área do lote ${fmt(A, 0)} m² fora da faixa ${fmt(zona.lote[0], 0)}–${fmt(zona.lote[1], 0)} m².` + (!okMin ? " Se o lote existia antes de dez/2018, marque \"lote antigo\"." : ""), zona.fonteLote);
    } else chk(null, "Área mínima do lote nesta zona ainda não levantada.", zona.fonteLote);
    if (!zona.especial) {
      if (testada >= R.comuns.testadaMin.v - EPS) chk(true, `Testada ${fmt(testada, 1)} m ≥ 16 m.`, R.comuns.testadaMin.fonte);
      else if (op.loteAntigo) chk(true, `Testada ${fmt(testada, 1)} m < 16 m, mas é lote anterior a 2018.`, R.comuns.loteAntigo);
      else chk(false, `Testada ${fmt(testada, 1)} m < 16 m.`, R.comuns.testadaMin.fonte);
    }
    if (!tipos.includes("frente")) chk(false, "Marque qual lado é a frente (rua do acesso principal de pedestres).", { lei: "LC 208/2018", art: "art. 2º, LII, a" });
    if (esquina) chk(null, "Lote de esquina: a rua lateral leva recuo de 2 m (não 5 m), o fundo vira lateral, e o acesso de carros fica a ≥ 6 m da esquina.", R.comuns.esquinaFundoComoLateral);

    // 3. Potencial (CA), densidade, permeabilidade
    const fatorGleba = gleba ? R.comuns.gleba.fator : 1;
    if (gleba) chk(null, "Gleba acima de 5.000 m²: CA e densidade × 0,6; permeabilidade × 1,5.", R.comuns.gleba.fonte);
    const caBas = zona.caBas != null ? zona.caBas : op.caBas;
    const caMax = (zona.caMax + (reg.caExtra || 0)) * fatorGleba;
    const computavelMax = caMax * A;
    par("CA máximo", fmt(caMax, 2) + (reg.caExtra ? ` (zona ${fmt(zona.caMax, 2)} + 1)` : ""), reg.caExtra ? R.cohab.caExtra : zona.fonteCa);
    par("Área computável máxima", fmt(computavelMax, 0) + " m²", reg.caExtra ? R.cohab.caExtra : zona.fonteCa, "garagem não conta; lazer/varandas até 5% da área construída");
    par("CA básico (sem outorga)", fmt(caBas, 2), zona.caBas != null ? zona.fonteCa : { lei: "Ficha Informativa", art: "do lote", nota: "herdado da Lei 6.031/1988; senão 1" });
    if (zona.caMin) par("CA mínimo (subutilização)", fmt(zona.caMin, 2), zona.fonteCa);

    let densMax = null, densMin = zona.dens ? zona.dens[0] : null, fonteDens = zona.fonteDens;
    const dz = (ent.zona === "ZC4" && caBas >= 5 && zona.densCaBas5) ? zona.densCaBas5 : zona.dens;
    if (reg.dens) { densMax = reg.dens; fonteDens = R.cohab.dens; }
    else if (reg.densEHIS) { densMax = (ent.zona === "ZC4" && caBas >= 5) ? zona.densEHISCaBas5 : zona.densEHIS; fonteDens = zona.fonteDensEHIS; }
    else densMax = dz ? dz[1] : null;
    if (ent.regime === "ehmp") lac("C3");
    const uhDens = densMax ? Math.floor(densMax * A / 10000 * fatorGleba + 1e-9) : Infinity;
    const uhDensMin = densMin ? Math.ceil(densMin * A / 10000 - 1e-9) : 0;
    if (densMax) par("Densidade máxima", `${fmt(densMax, 0)} UH/ha → ${uhDens} unidades`, fonteDens);
    if (densMin) par("Densidade mínima", `${fmt(densMin, 0)} UH/ha → ${uhDensMin} unidades`, zona.fonteDens);
    lac("L02");

    let tpArea;
    if (reg.cohab) tpArea = reg.tp * A;
    else {
      const t = zona.tp;
      if (t.dispensaAte && A <= t.dispensaAte) tpArea = 0;
      else if (t.tipo === "faixa") tpArea = A <= t.ate ? t.v1 * A : t.v1 * t.ate + t.v2 * (A - t.ate);
      else tpArea = (t.acimaDe && A <= t.acimaDe) ? 0 : t.v * A;
    }
    if (gleba) tpArea *= R.comuns.gleba.fatorTP;
    par("Área permeável mínima", `${fmt(tpArea, 0)} m² (${fmt(tpArea / A * 100, 1)}%)`, reg.cohab ? R.cohab.tp : zona.tp.fonte);

    // 4. Altura e pavimentos
    const pe = op.pePiso;
    let teto = null, fonteTeto = null;
    const tetoZona = (reg.cohab && op.c2SemTetoZona) ? null : zona.alturaMax;
    if (reg.cohab && zona.alturaMax && !op.c2SemTetoZona) lac("C2");
    if (tetoZona) { teto = tetoZona; fonteTeto = zona.fonteAltura; }
    if (op.tetoViracopos && (!teto || op.tetoViracopos < teto)) { teto = op.tetoViracopos; fonteTeto = { lei: "COMAER/DECEA", art: "zona de proteção de Viracopos", nota: "valor informado" }; }
    let pavMax = zona.pavMax || null;
    if (zona.pavMaxEHIS && reg !== R.regimes.mercado) pavMax = zona.pavMaxEHIS;
    let nMax = teto ? Math.floor(teto / pe + 1e-9) : 60;
    if (pavMax) nMax = Math.min(nMax, pavMax);
    if (op.alturaAlvo) nMax = Math.min(nMax, Math.floor(op.alturaAlvo / pe + 1e-9));
    nMax = Math.max(1, nMax);
    par("Altura máxima", teto ? `${fmt(teto, 1)} m` : "sem teto na lei de zoneamento (limite: Viracopos)", fonteTeto || zona.fonteAltura, `medida do térreo ao topo da laje do último andar (${R.comuns.altura.art})`);
    if (pavMax) par("Pavimentos máximos", String(pavMax), zona.fontePav || zona.fonteAltura);

    // 5. Envelope e capacidade
    const ctx = { zona, reg, op, esquina };
    const acUH = prog.areaPriv * prog.fatorComp; // área computável por unidade
    if (reg.uh) {
      if (prog.areaPriv < reg.uh[0] || prog.areaPriv > reg.uh[1]) chk(false, `Unidade de ${fmt(prog.areaPriv, 0)} m² fora da faixa ${reg.uh[0]}–${reg.uh[1]} m² do regime Cohab.`, R.cohab.uh);
      else chk(true, `Unidade de ${fmt(prog.areaPriv, 0)} m² dentro da faixa ${reg.uh[0]}–${reg.uh[1]} m².`, R.cohab.uh);
    } else if (prog.areaPriv < R.comuns.uhMin.v) chk(false, "Unidade menor que 20 m².", R.comuns.uhMin.fonte);

    const capEnvelope = (n) => {
      const H = n * pe, fx = envelope(pts, tipos, Object.assign({ H }, ctx));
      let soma = 0; const andares = [];
      for (let k = 1; k <= n; k++) {
        const f = faixaNaAltura(fx, k * pe);
        const a = prog.plantaTipo ? Math.min(prog.plantaTipo, f.area) : f.area;
        andares.push(f.area);
        if (!(op.terreoSemApto && k === 1)) soma += a;
      }
      return { H, faixas: fx, soma, andares };
    };

    const uhCA = Math.floor(computavelMax / acUH + 1e-9);

    // vagas exigidas
    const ratio = prog.vagasPorUH != null ? prog.vagasPorUH
      : reg.cohab ? reg.vagaSemEstudo : zona.vagaPorUH;
    const rotativa = !reg.cohab && op.rotativaObrigatoria && ratio > 0;
    if (rotativa) lac("V1");
    const vagasExig = (uh) => Math.ceil(uh * ratio - 1e-9) + (rotativa ? Math.ceil(uh / R.vagas.rotativa.cada - 1e-9) : 0);

    // vagas que cabem (estimativa: m² por vaga com circulação)
    const envBase = capEnvelope(Math.min(nMax, 2));
    const projTorre = prog.plantaTipo ? Math.min(prog.plantaTipo, envBase.andares[Math.min(1, envBase.andares.length - 1)]) : envBase.andares[Math.min(1, envBase.andares.length - 1)];
    const faixaFrontal = reg.cohab ? 0 : testada * (zona.especial === "BG" ? zona.recuos.frente : 5);
    const livreTerreo = Math.max(0, A - projTorre - tpArea - faixaFrontal - 0.10 * A);
    const vagasTerreo = prog.vagasTerreo ? Math.floor(livreTerreo / prog.m2PorVaga) : 0;
    const subsolos = zona.semSubsolo ? 0 : prog.subsolos;
    const rampa = (larg) => larg * (3.0 / R.vagas.rampa.max + 2);
    let porNivel = Math.floor(Math.max(0, A - rampa(3.5)) / prog.m2PorVaga);
    if (porNivel * subsolos + vagasTerreo > 60) porNivel = Math.floor(Math.max(0, A - rampa(5.5)) / prog.m2PorVaga);
    const vagasCabem = vagasTerreo + subsolos * porNivel;
    let uhVagas = Infinity;
    if (ratio > 0 || rotativa) { uhVagas = 0; while (uhVagas < 5000 && vagasExig(uhVagas + 1) <= vagasCabem) uhVagas++; }

    // envelope: com teto, usa o teto; sem teto, sobe até caber o potencial
    let env, nUsado;
    const uhSemEnv = Math.min(uhCA, uhDens, uhVagas);
    if (teto || pavMax || op.alturaAlvo) { env = capEnvelope(nMax); nUsado = nMax; }
    else {
      nUsado = 2; env = capEnvelope(2);
      while (nUsado < nMax && env.soma < uhSemEnv * acUH) { nUsado++; env = capEnvelope(nUsado); }
    }
    const uhEnv = Math.floor(env.soma / acUH + 1e-9);

    const limites = [
      { id: "CA", nome: "potencial (CA)", uh: uhCA },
      { id: "densidade", nome: "densidade", uh: uhDens },
      { id: "envelope", nome: "envelope (recuos, afastamentos e altura)", uh: uhEnv },
      { id: "vagas", nome: "vagas que cabem", uh: uhVagas },
    ];
    const uh = Math.max(0, Math.min(...limites.map(l => l.uh)));
    const manda = limites.filter(l => l.uh === uh).map(l => l.nome);

    // andares realmente necessários para esse nº de unidades
    const compUsado = uh * acUH;
    let nNec = 1, acum = 0;
    for (let k = 1; k <= env.andares.length; k++) {
      if (!(op.terreoSemApto && k === 1)) acum += prog.plantaTipo ? Math.min(prog.plantaTipo, env.andares[k - 1]) : env.andares[k - 1];
      nNec = k; if (acum >= compUsado - EPS) break;
    }
    const envFinal = capEnvelope(nNec);

    out.envelope = { faixas: env.faixas, H: env.H, n: nUsado, porAndar: env.andares };
    out.envelopeProjeto = { faixas: envFinal.faixas, H: envFinal.H, n: nNec };
    if (out.envelope.faixas.length > 1 && out.envelope.faixas.some(f => f.de >= 37 - EPS)) lac("L01");
    if (reg.cohab && !op.c1SoAcima10) lac("C1");
    if (zona.especial === "BG") lac("B1");

    const vagasProj = (ratio > 0 || rotativa) ? vagasExig(uh) : 0;
    out.capacidade = {
      uh, manda, limites, acUH, computavelMax, compUsado,
      andares: nNec, altura: nNec * pe, andaresMax: nUsado, alturaMax: nUsado * pe,
      ratio, rotativa, vagasExig: vagasProj, vagasCabem, vagasTerreo, porNivel, subsolos,
      motos: reg.cohab ? 0 : Math.ceil(uh / R.vagas.moto.cada - 1e-9),
      pcd: Math.ceil(vagasProj * R.vagas.pcd.pct - 1e-9),
      outorgaM2: Math.max(0, compUsado - caBas * A),
      contrapartida: reg.contrapartida ? Math.ceil(uh * reg.contrapartida - 1e-9) : 0,
      tpArea,
    };
    if (reg.contrapartida) lac("C7");
    if (out.capacidade.outorgaM2 > 0) lac("C4");

    if (uh < uhDensMin) chk(false, `${uh} unidades ficam abaixo da densidade mínima (${uhDensMin}).`, zona.fonteDens);
    if (zona.caMin && compUsado < zona.caMin * A) chk(null, `Área computável abaixo do CA mínimo (${fmt(zona.caMin, 2)}): imóvel pode ser considerado subutilizado.`, zona.fonteCa);
    if (reg.cohab && uh > 200) chk(null, "Acima de 200 unidades: EIV obrigatório e contrapartida mitigatória.", R.cohab.mitigatoria);
    else if (reg.cohab) chk(true, "Até 200 unidades: EIV dispensado (com infraestrutura).", R.cohab.eiv);
    if (zona.efpObrigatoria) chk(null, "ZC4: fruição pública de alargamento obrigatória.", { lei: "LC 208/2018", art: "arts. 111–116" });

    // Bombeiros: altura do piso do último pavimento acima do térreo (régua do decreto, a conferir)
    const hB = Math.max(0, (nNec - 1) * pe);
    const faixaB = hB <= 6 ? "até 6 m" : hB <= 12 ? "6 a 12 m" : hB <= 23 ? "12 a 23 m" : hB <= 30 ? "23 a 30 m" : "acima de 30 m";
    out.bombeiros = { altura: hB, faixa: faixaB };

    // distâncias da torre para mostrar
    const fxTorre = faixaNaAltura(out.envelope.faixas, Math.min(out.envelope.H, 2 * pe + 10));
    out.distancias = tipos.map((t, i) => ({ tipo: t, nome: NOME_TIPO[t], comp: comp(pts[i], pts[(i + 1) % pts.length]),
      porFaixa: out.envelope.faixas.map(f => f.dist[i]), torre: fxTorre ? fxTorre.dist[i] : null }));
    return out;
  }

  function fmt(v, d) {
    if (v == null || !isFinite(v)) return "—";
    return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  const Motor = { analisar, envelope, normalizar, classificar, areaAssinada, areaMulti, recortar, TIPOS, NOME_TIPO, fmt, PADRAO_OP, PADRAO_PROG };
  if (emNode) module.exports = Motor; else root.Motor = Motor;
})(typeof globalThis !== "undefined" ? globalThis : this);
