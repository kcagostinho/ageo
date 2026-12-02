// Base legal de Campinas para HMV (prédio residencial).
// Cada número traz a fonte. Rascunho: texto original da LC 208/2018 (cópia de maio/2025),
// LC 312/2021 (PDF oficial) e Roteiro de análise HMV da Prefeitura. Ver docs/parametros-campinas.md.
(function (root) {
  "use strict";
  const L208 = "LC 208/2018", L312 = "LC 312/2021", ROT = "Roteiro HMV (Prefeitura)";
  const CO = "Código de Obras (LC 9/2003)", PLC98 = "PLC 98/2026", L560 = "LC 560/2025", PD = "LC 189/2018 (Plano Diretor)";
  const f = (lei, art, nota) => ({ lei, art, nota: nota || "" });

  // Faixas de permeabilidade (LC 208, art. 107)
  const TP_FAIXA_5000 = { tipo: "faixa", ate: 5000, v1: 0.1, v2: 0.2, fonte: f(L208, "art. 107") };
  const TP_ZC = { tipo: "fixa", v: 0.1, acimaDe: 400, fonte: f(L208, "art. 107, V e VI") };

  const zonas = {
    ZM1: {
      nome: "Zona Mista 1", hmv: true, fonteHmv: f(L208, "art. 71, II"),
      caMin: 0.25, caMax: 1, fonteCa: f(L208, "art. 65, II"),
      lote: [1000, 32400], fonteLote: f(L208, "art. 85, II, a"),
      dens: [10, 220], fonteDens: f(L208, "art. 85, III, a"),
      densEHIS: 264, fonteDensEHIS: f(L208, "art. 117, I, a"),
      densPLC98: 300, densEHISPLC98: 400, fpZ: 0.10,
      alturaMax: 23, fonteAltura: f(L208, "art. 84, I, a"),
      tp: TP_FAIXA_5000, vagaPorUH: 1,
    },
    ZM2: {
      nome: "Zona Mista 2", hmv: true, fonteHmv: f(L208, "art. 71, III"),
      caMin: 0.5, caMax: 2, fonteCa: f(L208, "art. 65, III"),
      lote: [1000, 32400], fonteLote: f(L208, "art. 85, II, a"),
      dens: [20, 440], fonteDens: f(L208, "art. 85, III, b"),
      densEHIS: 528, fonteDensEHIS: f(L208, "art. 117, I, b"),
      densPLC98: 600, densEHISPLC98: 700, fpZ: 0.05,
      alturaMax: 37, fonteAltura: f(L208, "art. 84, I, b"),
      tp: TP_FAIXA_5000, vagaPorUH: 1,
    },
    ZM4: {
      nome: "Zona Mista 4", hmv: true, fonteHmv: f(L208, "art. 71, IV"),
      caMin: 1, caMax: 4, fonteCa: f(L208, "art. 65, IV"),
      lote: [500, 32400], fonteLote: f(L208, "art. 85, II, b"),
      dens: [100, 880], fonteDens: f(L208, "art. 85, III, c"),
      densEHIS: 1056, fonteDensEHIS: f(L208, "art. 117, I, c"),
      densPLC98: 800, densEHISPLC98: 1000, fpZ: 0.025,
      alturaMax: null, fonteAltura: f(L208, "art. 84, I", "sem teto para ZM4 na LC 208"),
      tp: { ...TP_FAIXA_5000, dispensaAte: 250, fonte: f(L208, "art. 107, IV") }, vagaPorUH: 1,
    },
    ZC2: {
      nome: "Zona de Centralidade 2", hmv: true, fonteHmv: f(L208, "art. 71, V"),
      caMin: 0.5, caMax: 2, fonteCa: f(L208, "art. 65, V"),
      lote: [500, 32400], fonteLote: f(L208, "art. 85, II, b"),
      dens: [100, 500], fonteDens: f(L208, "art. 85, III, d"),
      densEHIS: 600, fonteDensEHIS: f(L208, "art. 117, I, d"),
      densPLC98: 750, densEHISPLC98: 900, fpZ: 0.05,
      alturaMax: null, fonteAltura: f(L208, "art. 84, I", "sem teto para ZC2 na LC 208"),
      tp: TP_ZC, vagaPorUH: 1, efp: true,
    },
    ZC4: {
      nome: "Zona de Centralidade 4", hmv: true, fonteHmv: f(L208, "art. 71, VI"),
      caMin: 1, caMax: 4, fonteCa: f(L208, "art. 65, VI"),
      lote: [500, 32400], fonteLote: f(L208, "art. 85, II, b"),
      dens: [200, 1000], densCaBas5: [500, 1250], fonteDens: f(L208, "art. 85, III, e e parágrafo único"),
      densEHIS: 1200, densEHISCaBas5: 1500, fonteDensEHIS: f(L208, "art. 117, I, e"),
      densPLC98: 1500, densPLC98CaBas5: 1750, densEHISPLC98: 1750, densEHISPLC98CaBas5: 1900, fpZ: 0.025,
      alturaMax: null, fonteAltura: f(L208, "art. 84, I", "sem teto para ZC4 na LC 208"),
      tp: TP_ZC, vagaPorUH: 0, fonteVaga: f(ROT, "vagas", "1 vaga por unidade (dispensado ZC4)"),
      efp: true, efpObrigatoria: true,
    },
    "ZM1-C-BG": {
      nome: "Zona Mista 1 C — Barão Geraldo (HMV-BG)", hmv: true, fonteHmv: f(L208, "art. 140, V"),
      especial: "BG",
      caMin: 0.375, caMax: 1.5, fonteCa: f(ROT, "Parâmetros BG", "CA máx. 1,5, não computados térreo e subsolo de garagens"),
      lote: null, fonteLote: f(L208, "cap. VI", "área mínima do lote a levantar"),
      dens: [null, 220], fonteDens: f(L208, "cap. VI", "densidade máxima 220 UH/ha na ZM1-C-BG"),
      densEHIS: 264, fonteDensEHIS: f(L208, "art. 117, I, a"), fpZ: 0.10,
      alturaMax: null, pavMax: 4, fontePav: f(ROT, "Parâmetros BG", "subsolo (garagem), térreo e 3 andares"),
      to: 0.5,
      tp: { tipo: "fixa", v: 0.2, fonte: f(ROT, "Parâmetros BG") }, vagaPorUH: 1,
      recuos: { frente: 6, ruaLateral: 4, divisaLateral: 3, divisaFundo: 6, entre: 3,
        fonte: f(ROT, "Parâmetros BG", "recuos frontal e fundos 6 m, lateral 4 m, afastamentos laterais e entre blocos 3 m") },
    },
    APA: {
      nome: "APA de Campinas (LC 295/2020)", hmv: true, fonteHmv: f(ROT, "Parâmetros APA"),
      especial: "APA",
      caMin: null, caMax: 1, caBas: 0.65, fonteCa: f(ROT, "Parâmetros APA", "CA básico 0,65, máximo 1"),
      lote: null, fonteLote: f("LC 295/2020", "—", "a levantar"),
      dens: [null, null], fonteDens: f("LC 295/2020", "—", "a levantar"),
      alturaMax: 10, pavMax: 2, pavMaxEHIS: 3, fonteAltura: f(ROT, "Parâmetros APA", "2 pavimentos (EHIS 3), altura máxima 10 m"),
      semSubsolo: true,
      tp: { tipo: "fixa", v: 0.2, fonte: f(ROT, "Parâmetros APA", "20%, 100% solo natural") }, vagaPorUH: 1,
    },
    ZR: { nome: "Zona Residencial", hmv: false, motivo: "só HU e HMH", fonteHmv: f(L208, "art. 71, I") },
    "ZAE A": { nome: "Zona de Atividade Econômica A", hmv: false, motivo: "só CSEI", fonteHmv: f(L208, "art. 71, VII") },
    "ZAE B": { nome: "Zona de Atividade Econômica B", hmv: false, motivo: "só CSEI", fonteHmv: f(L208, "art. 71, VIII") },
    "ZR-A-BG": { nome: "Zona Residencial A — Barão Geraldo", hmv: false, motivo: "só HU e HMH", fonteHmv: f(L208, "art. 140, I") },
    "ZR-B-BG": { nome: "Zona Residencial B — Barão Geraldo", hmv: false, motivo: "só HU e HMH", fonteHmv: f(L208, "art. 140, II") },
    "ZM1-A-BG": { nome: "Zona Mista 1 A — Barão Geraldo", hmv: false, motivo: "HU, HMH e CSEI/HCSEI pequenos", fonteHmv: f(L208, "art. 140, III") },
    "ZM1-B-BG": { nome: "Zona Mista 1 B — Barão Geraldo", hmv: false, motivo: "HU, HMH e CSEI/HCSEI pequenos", fonteHmv: f(L208, "art. 140, IV") },
    "ZAE A-BG": { nome: "Zona de Atividade Econômica A — Barão Geraldo", hmv: false, motivo: "só CSEI", fonteHmv: f(L208, "art. 140, VI") },
    "ZAE C-BG-H": { nome: "Zona de Atividade Econômica C — Barão Geraldo", hmv: false, motivo: "só CSEI", fonteHmv: f(L208, "art. 140, VII") },
    PIDS: { nome: "Polo de Inovação (LC 550/2025)", hmv: null, motivo: "parâmetros ainda não levantados", fonteHmv: f("LC 550/2025", "—") },
  };

  // Regras comuns de HMV no regime geral (LC 208, art. 84)
  const comuns = {
    recuoFrenteFundo: { v: 5, ate: 100, fonte: f(L208, "art. 84, III, a") },
    recuoLateral: { v: 2, ate: 80, fonte: f(L208, "art. 84, III, b") },
    afastLateral: { de: 10, v: 3, ate: 37, fonte: f(L208, "art. 84, II, b") },
    afastFundo: { de: 10, v: 6, ate: 58, fonte: f(L208, "art. 84, II, a") },
    passo: 2.6, acrescimo: 0.35,
    janelaDivisa: { v: 1.5, fonte: f(ROT, "afastamentos", "1,50 m de todas as divisas se houver aberturas, até 10 m de altura") },
    entreEdificacoes: { v: 6, fonte: f(L208, "art. 84, II, c") },
    esquinaFundoComoLateral: f(L208, "art. 2º, I, f"),
    concordancia: f(L208, "art. 2º, XLIII, e"),
    testadaMin: { v: 16, fonte: f(L208, "art. 85, I") },
    loteAntigo: f(L208, "art. 73, §1º", "lote anterior à lei pode receber HMV independentemente das dimensões"),
    gleba: { fator: 0.6, fatorTP: 1.5, acima: 5000, fonte: f(L208, "art. 91") },
    efpRecuoFacultativoAte: { v: 10, fonte: f(L208, "art. 84, III, c") },
    uhMin: { v: 20, fonte: f(L208, "art. 80") },
    subsoloNosRecuos: f(L208, "art. 84, IV", "laje do 1º subsolo até 0,50 m acima do passeio (redação alterada pela LC 465/2024)"),
    acessoEsquina: { v: 6, fonte: f(L208, "art. 95, I") },
    guiaRebaixada: { maxPct: 0.5, maxTrecho: 8, fonte: f(L208, "art. 96") },
    altura: f(L208, "art. 2º, IV", "do nível mais baixo do térreo ao topo da laje de cobertura do último andar"),
    caExclusoes: f(L208, "art. 2º, XV", "garagem não computa; lazer, varandas e terraços até 5% da área construída total"),
  };

  // Regimes: o mesmo terreno calculado em cada um
  const regimes = {
    mercado: {
      nome: "Mercado", curto: "Mercado", sub: "LC 208", ordem: 1, outorga: "paga", cs: "paga",
      fonte: f(L208, "regime geral"),
    },
    ehis208: {
      nome: "EHIS (LC 208)", curto: "EHIS", sub: "LC 208, art. 117", ordem: 2, densEHIS: true, outorga: "isento", cs: "isento",
      renda: "Faixas 1 e 2 do MCMV (5% a 30% das unidades na Faixa 1)",
      fonte: f(L208, "art. 117", "densidade máxima 20% maior; demais parâmetros da zona"),
    },
    ehmp: {
      nome: "EHMP-Cohab", curto: "EHMP", sub: "renda 6 a 10 SM", ordem: 5, cohab: true, renda: "6 a 10 salários mínimos",
      outorga: "paga", cs: "paga", mitigatoriaPct: 0.04,
      caExtra: 1, afast: 3, entre: 4, tp: 0.1, uh: [20, 80], vagaMin: 0, vagaSemEstudo: 0.5,
      contrapartida: 0.02, fiscal: false,
      fonte: f(L312, "arts. 6º, 31 e 33; Anexo I, Quadro II"),
    },
    cohabB: {
      nome: "EHIS-Cohab B", curto: "Cohab B", sub: "renda 3 a 6 SM", ordem: 3, cohab: true, renda: "3 a 6 salários mínimos",
      outorga: "confirmar", cs: "confirmar", mitigatoriaPct: 0.035,
      caExtra: 1, dens: 1500, afast: 3, entre: 4, tp: 0.1, uh: [20, 80], vagaMin: 0, vagaSemEstudo: 0.5,
      contrapartida: 0.02, fiscal: true,
      fonte: f(L312, "arts. 5º, 6º, 31 e 35; Anexo I, Quadro I, II"),
    },
    cohabA: {
      nome: "EHIS-Cohab A", curto: "Cohab A", sub: "renda até 3 SM", ordem: 4, cohab: true, renda: "até 3 salários mínimos",
      outorga: "isento", cs: "isento", mitigatoriaPct: 0.03,
      caExtra: 1, dens: 1500, afast: 3, entre: 4, tp: 0.1, uh: [20, 80], vagaMin: 0, vagaSemEstudo: 0.5,
      contrapartida: 0.02, fiscal: true, dispensaRecuoFrente: true,
      fonte: f(L312, "arts. 5º, 6º, 31 e 35; Anexo I, Quadro I, I"),
    },
  };
  const cohab = {
    caExtra: f(L312, "art. 31, VIII", "CA da HMV na zona + 1,0, independentemente das limitações do zoneamento, respeitado Viracopos"),
    dens: f(L312, "art. 5º", "1.500 UH/ha"),
    afast: f(L312, "art. 31, IV, a", "3 m laterais e de fundo"),
    entre: f(L312, "art. 31, IV, b", "4 m entre edificações"),
    recuos: f(L312, "art. 31, III", "frente e fundo 5 m; lateral 2 m"),
    dispensaA: f(L312, "art. 31, VI", "Tipo A: recuos de frente e laterais dispensáveis com projeto de drenagem"),
    tp: f(L312, "art. 31, VII", "10%"),
    uh: f(L312, "art. 31, I", "20 a 80 m² de área construída"),
    subsolo: f(L312, "art. 31, V", "subsolo pode ocupar a totalidade do terreno"),
    vagas: f(L312, "art. 6º", "vagas não obrigatórias; ≥ 0,5 por unidade dispensa estudo da Emdec; gaveta permitida; descobertas nos recuos"),
    eiv: f(L312, "art. 12", "dispensado até 200 unidades com infraestrutura"),
    contrapartida: f(L312, "Anexo II, Quadro II", "2% das unidades para a Cohab"),
    mitigatoria: f(L312, "Anexo II, Quadro I", "acima de 200 UH: 3% (A), 3,5% (B), 4% (EHMP) do custo da obra (CUB R8-N)"),
    prazo: f(L312, "art. 4º", "aprovação em até 90 dias"),
  };

  const vagas = {
    porUH: { v: 1, fonte: f(ROT, "vagas", "1 vaga por unidade (dispensado ZC4)") },
    moto: { cada: 20, fonte: f(ROT, "vagas", "moto/bicicleta 1 para cada 20 unidades") },
    rotativa: { cada: 20, fonte: f(ROT, "vagas", "rotativa/visitantes 1 para cada 20 unidades, obrigatória (a dispensa da LC 465/2024, art. 98, §4º, vale só para uso não residencial)") },
    pcd: { pct: 0.02, fonte: f(ROT, "vagas", "PCD 2% do total, incluídas no mínimo") },
    pequenaMax: { pct: 0.5, fonte: f(L208, "art. 97, §3º") },
    presa: f(L208, "art. 104", "vaga presa entre unidades diferentes exige manobrista"),
    rampa: { max: 0.2, fonte: f(L208, "art. 106, I") },
    circulacao: { v: 2.75, fonte: f(L208, "art. 102") },
    dims: { P: [2.2, 4.0], M: [2.5, 4.5], G: [2.5, 5.0], fonte: f(L312, "art. 6º, §1º", "no regime geral, tabela do art. 97 (a conferir)") },
  };

  // Cenários de lei: o que está em vigor e o projeto em tramitação
  const cenarios = {
    vigente: { nome: "Lei vigente", curto: "Vigente", fonte: f(L208, "texto original + LC 465/2024") },
    plc98: {
      nome: "PLC 98/2026", curto: "PLC 98/2026", situacao: "em tramitação desde 17/11/2026 (não é lei)",
      caBas: 1, fonteCaBas: f(PLC98, "art. 67", "CA básico 1 em toda a cidade; exceções: APA (LC 295/2020) e TAC"),
      fonteDens: f(PLC98, "art. 85, III"), fonteDensEHIS: f(PLC98, "art. 117", "respeitados os limites de altura da zona"),
    },
  };

  // Outorga onerosa do direito de construir
  const outorga = {
    vigente: {
      formula: "C = (CAu − CAb) × AT × Vmt × Fp × escalonamento",
      fp: 1, escalonamento: 0.40,
      fonte: f(L208, "art. 182"),
      fonteEsc: f("LC 298/2021", "cobrança escalonada", "≈ 40% em 2026, a confirmar (lacuna O1)"),
      pagamento: "até 24 vezes, quitado até o alvará",
    },
    plc98: {
      formula: "C = (CAu − CAb) × AT × Vmt × (FpAPG + FpZ)",
      apg: [
        { v: 0.05, regioes: "Garcia, São Bernardo, Nova Europa, Santa Lúcia, Centro, Campo Grande, Brandina" },
        { v: 0.10, regioes: "Nova Aparecida, Amarais, Taquaral, Ouro Verde, São José" },
        { v: 0.15, regioes: "Barão Geraldo, Proença, São Domingos, Imperador, APA" },
      ],
      fonte: f(PLC98, "art. 182"),
      pagamento: "até 40 mil UFIC à vista até o alvará; acima, até 24 vezes, quitado até o Habite-se",
    },
    isencaoEHIS: f(L208, "art. 184, I", "EHIS isento"),
    ehisDef: f(PD, "arts. 60 e 62", "EHIS = Faixas 1 e 2 do MCMV; incentivos se 5% a 30% das unidades forem da Faixa 1"),
    vmt: f("Mapa de Valores (Prefeitura)", "Vmt", "valor do m² de terreno; digitado pelo usuário (lacuna O2)"),
  };

  // Contribuição social e EIV (LC 560/2025, alterada pela LC 595/2026)
  const cs = {
    faixas: [{ ate: 50, ateGleba: 30, aliq: 0.005 }, { ate: 200, ateGleba: 120, aliq: 0.008 }],
    eivAcima: { lote: 200, gleba: 120 },
    fonte: f(L560, "art. 5º", "área construída total × CUB × alíquota; paga antes do alvará; alterada pela LC 595/2026"),
    ehis: f(L560, "art. 5º, §2º", "não se aplica a EHIS"),
    cub: "CUB Sinduscon-SP sem desoneração: R8-N até 8 andares, R16-N acima",
    eivCohab: f(L312, "art. 12", "EHIS-Cohab: EIV dispensado até 200 unidades"),
  };

  // Código de Obras: distâncias que dependem do número de andares
  const codigoObras = {
    faixaA: { base: 3, k: 0.35, desde: 14, aPartirDoAndar: 4, fonte: f(CO, "arts. 64–68", "faixa de arejamento A = 3 + 0,35 × (Vt − 14), mín. 3 m, em volta do volume superior, sem passar da divisa") },
    espacoI: { base: 3, k: 0.70, desde: 8, avancoRua: 0.2, fonte: f(CO, "arts. 69–72", "espaço de insolação I = 3 + 0,70 × (Vt − 8), mín. 3 m, na frente de janelas de quartos e sala; não passa da divisa; pode avançar 20% sobre a rua") },
    chanfro: { v: 3.5, fonte: f(CO, "art. 52", "canto chanfrado de 3,50 m nos cruzamentos, normal à bissetriz") },
    janela: { v: 1.5, fonte: f(CO, "art. 55; Código Civil, art. 1.301", "nenhuma janela a menos de 1,50 m da divisa") },
    naoComputavel: f("LC 465/2024", "art. 2º, XV", "não contam no CA: circulação vertical e horizontal comum, antecâmaras, caixa d'água, barrilete, garagem, depósitos até 2,5 m², lazer até 5% da área construída"),
  };

  const lacunas = {
    L01: "Nas fórmulas acima de 37/58/80/100 m, 'h' é tomado como a altura do prédio inteiro (leitura conservadora).",
    L02: "Densidade com número fracionário: arredondado para baixo.",
    C1: "Regime Cohab: os 3 m de afastamento são aplicados desde o térreo (leitura conservadora).",
    C2: "Regime Cohab: o teto de altura da zona (ZM1 23 m, ZM2 37 m) continua valendo (leitura conservadora).",
    C3: "EHMP-Cohab: usa a densidade da zona, não os 1.500 UH/ha (leitura conservadora).",
    C4: "Outorga: EHIS isento e EHMP pagante (a confirmar na LC 189 e com a Cohab).",
    C7: "Contrapartida de 2%: arredondada para cima.",
    C5: "Regime Cohab: vale o limite de 50% de vagas pequenas (leitura conservadora).",
    CO1: "Faixa A do Código de Obras aplicada como limite do envelope; espaço I tratado como alerta na planta (até o arquiteto confirmar como a Prefeitura confere).",
    CO2: "Espaço I virado para a rua: conta o recuo frontal mais 20% de I sobre a rua (supõe rua com largura de pelo menos 3 × 20% de I).",
    CO3: "Elevador obrigatório a partir de 5 andares (leitura conservadora).",
    O1: "Outorga na lei vigente: Fp = 1 e cobrança escalonada de 40% em 2026 (a confirmar na SEPLURB).",
    O2: "Vmt (Mapa de Valores) digitado pelo usuário.",
    O3: "EHIS-Cohab B: paga outorga e contribuição social sobre o que passa do CA básico (leitura conservadora).",
    P1: "PLC 98/2026: região (APG) não informada; usado o fator mais alto, 0,15.",
    M1: "Preço por m² e teto do MCMV digitados pelo usuário; faixas do MCMV a conferir na portaria.",
    B1: "Barão Geraldo: afastamento de fundo tomado como 6 m (o roteiro só fala em 'recuos frontal e fundos').",
  };

  const REGRAS = {
    versao: "Base 02/12/2026 — LC 208/2018 (texto original + LC 465/2024), LC 312/2021, Código de Obras, LC 560/2025, PLC 98/2026 (cenário), Roteiro HMV. A conferir com o texto consolidado.",
    zonas, comuns, regimes, cohab, vagas, lacunas, cenarios, outorga, cs, codigoObras,
    ordemRegimes: ["mercado", "ehis208", "cohabB", "cohabA", "ehmp"],
    ordemZonas: ["ZM1", "ZM2", "ZM4", "ZC2", "ZC4", "ZM1-C-BG", "APA", "ZR", "ZAE A", "ZAE B",
      "ZR-A-BG", "ZR-B-BG", "ZM1-A-BG", "ZM1-B-BG", "ZAE A-BG", "ZAE C-BG-H", "PIDS"],
  };
  if (typeof module !== "undefined" && module.exports) module.exports = REGRAS;
  else root.REGRAS = REGRAS;
})(typeof globalThis !== "undefined" ? globalThis : this);
