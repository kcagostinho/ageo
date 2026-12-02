// Base legal de Campinas para HMV (prédio residencial).
// Cada número traz a fonte. Rascunho: texto original da LC 208/2018 (cópia de maio/2025),
// LC 312/2021 (PDF oficial) e Roteiro de análise HMV da Prefeitura. Ver docs/parametros-campinas.md.
(function (root) {
  "use strict";
  const L208 = "LC 208/2018", L312 = "LC 312/2021", ROT = "Roteiro HMV (Prefeitura)";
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
      alturaMax: 23, fonteAltura: f(L208, "art. 84, I, a"),
      tp: TP_FAIXA_5000, vagaPorUH: 1,
    },
    ZM2: {
      nome: "Zona Mista 2", hmv: true, fonteHmv: f(L208, "art. 71, III"),
      caMin: 0.5, caMax: 2, fonteCa: f(L208, "art. 65, III"),
      lote: [1000, 32400], fonteLote: f(L208, "art. 85, II, a"),
      dens: [20, 440], fonteDens: f(L208, "art. 85, III, b"),
      densEHIS: 528, fonteDensEHIS: f(L208, "art. 117, I, b"),
      alturaMax: 37, fonteAltura: f(L208, "art. 84, I, b"),
      tp: TP_FAIXA_5000, vagaPorUH: 1,
    },
    ZM4: {
      nome: "Zona Mista 4", hmv: true, fonteHmv: f(L208, "art. 71, IV"),
      caMin: 1, caMax: 4, fonteCa: f(L208, "art. 65, IV"),
      lote: [500, 32400], fonteLote: f(L208, "art. 85, II, b"),
      dens: [100, 880], fonteDens: f(L208, "art. 85, III, c"),
      densEHIS: 1056, fonteDensEHIS: f(L208, "art. 117, I, c"),
      alturaMax: null, fonteAltura: f(L208, "art. 84, I", "sem teto para ZM4 na LC 208"),
      tp: { ...TP_FAIXA_5000, dispensaAte: 250, fonte: f(L208, "art. 107, IV") }, vagaPorUH: 1,
    },
    ZC2: {
      nome: "Zona de Centralidade 2", hmv: true, fonteHmv: f(L208, "art. 71, V"),
      caMin: 0.5, caMax: 2, fonteCa: f(L208, "art. 65, V"),
      lote: [500, 32400], fonteLote: f(L208, "art. 85, II, b"),
      dens: [100, 500], fonteDens: f(L208, "art. 85, III, d"),
      densEHIS: 600, fonteDensEHIS: f(L208, "art. 117, I, d"),
      alturaMax: null, fonteAltura: f(L208, "art. 84, I", "sem teto para ZC2 na LC 208"),
      tp: TP_ZC, vagaPorUH: 1, efp: true,
    },
    ZC4: {
      nome: "Zona de Centralidade 4", hmv: true, fonteHmv: f(L208, "art. 71, VI"),
      caMin: 1, caMax: 4, fonteCa: f(L208, "art. 65, VI"),
      lote: [500, 32400], fonteLote: f(L208, "art. 85, II, b"),
      dens: [200, 1000], densCaBas5: [500, 1250], fonteDens: f(L208, "art. 85, III, e e parágrafo único"),
      densEHIS: 1200, densEHISCaBas5: 1500, fonteDensEHIS: f(L208, "art. 117, I, e"),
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
      densEHIS: 264, fonteDensEHIS: f(L208, "art. 117, I, a"),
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
      nome: "Mercado", sub: "LC 208", ordem: 1,
      fonte: f(L208, "regime geral"),
    },
    ehis208: {
      nome: "EHIS", sub: "LC 208, art. 117", ordem: 2, densEHIS: true,
      fonte: f(L208, "art. 117", "densidade máxima 20% maior; demais parâmetros da zona"),
    },
    ehmp: {
      nome: "EHMP-Cohab", sub: "renda 6 a 10 SM", ordem: 3, cohab: true, renda: "6 a 10 salários mínimos",
      caExtra: 1, afast: 3, entre: 4, tp: 0.1, uh: [20, 80], vagaMin: 0, vagaSemEstudo: 0.5,
      contrapartida: 0.02, fiscal: false,
      fonte: f(L312, "arts. 6º, 31 e 33; Anexo I, Quadro II"),
    },
    cohabB: {
      nome: "EHIS-Cohab B", sub: "renda 3 a 6 SM", ordem: 4, cohab: true, renda: "3 a 6 salários mínimos",
      caExtra: 1, dens: 1500, afast: 3, entre: 4, tp: 0.1, uh: [20, 80], vagaMin: 0, vagaSemEstudo: 0.5,
      contrapartida: 0.02, fiscal: true,
      fonte: f(L312, "arts. 5º, 6º, 31 e 35; Anexo I, Quadro I, II"),
    },
    cohabA: {
      nome: "EHIS-Cohab A", sub: "renda até 3 SM", ordem: 5, cohab: true, renda: "até 3 salários mínimos",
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
    rotativa: { cada: 20, fonte: f(ROT, "vagas", "rotativa/visitantes 1 para cada 20 unidades (facultativa pela LC 465/2024: a conferir)") },
    pcd: { pct: 0.02, fonte: f(ROT, "vagas", "PCD 2% do total, incluídas no mínimo") },
    pequenaMax: { pct: 0.5, fonte: f(L208, "art. 97, §3º") },
    presa: f(L208, "art. 104", "vaga presa entre unidades diferentes exige manobrista"),
    rampa: { max: 0.2, fonte: f(L208, "art. 106, I") },
    circulacao: { v: 2.75, fonte: f(L208, "art. 102") },
    dims: { P: [2.2, 4.0], M: [2.5, 4.5], G: [2.5, 5.0], fonte: f(L312, "art. 6º, §1º", "no regime geral, tabela do art. 97 (a conferir)") },
  };

  const lacunas = {
    L01: "Nas fórmulas acima de 37/58/80/100 m, 'h' é tomado como a altura do prédio inteiro (leitura conservadora).",
    L02: "Densidade com número fracionário: arredondado para baixo.",
    C1: "Regime Cohab: os 3 m de afastamento são aplicados desde o térreo (leitura conservadora).",
    C2: "Regime Cohab: o teto de altura da zona (ZM1 23 m, ZM2 37 m) continua valendo (leitura conservadora).",
    C3: "EHMP-Cohab: usa a densidade da zona, não os 1.500 UH/ha (leitura conservadora).",
    C4: "Outorga: EHIS isento e EHMP pagante (a confirmar na LC 189 e com a Cohab).",
    C7: "Contrapartida de 2%: arredondada para cima.",
    V1: "Vaga rotativa (1 a cada 20) contada como obrigatória (leitura conservadora).",
    B1: "Barão Geraldo: afastamento de fundo tomado como 6 m (o roteiro só fala em 'recuos frontal e fundos').",
  };

  const REGRAS = {
    versao: "Rascunho 02/12/2026 — LC 208/2018 (texto original), LC 312/2021, Roteiro HMV. A conferir com o texto consolidado.",
    zonas, comuns, regimes, cohab, vagas, lacunas,
    ordemZonas: ["ZM1", "ZM2", "ZM4", "ZC2", "ZC4", "ZM1-C-BG", "APA", "ZR", "ZAE A", "ZAE B",
      "ZR-A-BG", "ZR-B-BG", "ZM1-A-BG", "ZM1-B-BG", "ZAE A-BG", "ZAE C-BG-H", "PIDS"],
  };
  if (typeof module !== "undefined" && module.exports) module.exports = REGRAS;
  else root.REGRAS = REGRAS;
})(typeof globalThis !== "undefined" ? globalThis : this);
