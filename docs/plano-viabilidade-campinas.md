# Plano — Viabilidade de terrenos em Campinas (uso interno AGEO)

> **Objetivo:** uma ferramenta interna, só nossa, que faça para Campinas o que a PexARQ faz para 348 cidades. Recebe o lote (clique no mapa, desenho, DXF ou matrícula) e responde o que dá para construir: tipologia permitida, quantas unidades, quantos pavimentos, recuos, testada, vagas, áreas, custo, VGV e retorno. Cada número traz a lei ou a norma de onde saiu. No fim, o resultado abre o simulador F&F (`index.html`) já preenchido.
>
> Base: [`analise-pexarq.md`](analise-pexarq.md). Reaproveita o Leitor de projetos (branch `claude/personal-projects-reader-program-p92yw5`: `cub.py`, `sinapi.py`, `vagas.py`, three.js, `obra.html`).
>
> **Produto: só HMV (habitação multifamiliar vertical, o prédio), padrão econômico.** HMH (geminados e sobrados) está fora do escopo. Os três pilares: **base de leis**, **envelope 3D** e **bombeiros**. Cada terreno é calculado no **regime de mercado (LC 208)** e nos **regimes da Cohab (LC 312/2021)**, lado a lado.
>
> A pergunta que a ferramenta responde: **achei o terreno; o que consigo construir nele?** Recuos (e como reduzi-los, inclusive em esquina), altura, CA, densidade, **quantas vagas cabem** e, daí, **quantos apartamentos**.
>
> O mapa das regras, zona por zona, está em [`parametros-campinas.md`](parametros-campinas.md). A reanálise da lei (Código de Obras, PLC 98/2026, EIV, incentivos), a análise da OSPA place, as prioridades e o plano de testes estão em [`reanalise-legislacao-e-ospa.md`](reanalise-legislacao-e-ospa.md).

Status: rascunho de planejamento · revisão 2 (só HMV) · 02/12/2026

---

## 1. Escopo: o que a PexARQ faz × o que vamos fazer

| PexARQ | Nossa versão | Fase |
|---|---|---|
| Base de lei estruturada por zona, com fonte por campo | **Campinas a fundo, todas as zonas, só o que vale para HMV** (LC 189/2018, LC 208/2018 e alterações, Código de Obras, roteiro de análise HMV da Prefeitura), revisada campo a campo por você | 1 |
| Regimes de interesse social | **EHIS (LC 208, art. 117), EHIS-Cohab Tipos A e B e EHMP-Cohab (LC 312/2021)**: CA +1, densidade 1.500 UH/ha, afastamentos de 3 m, vagas opcionais, contrapartida de 2% das unidades | 1 |
| Acompanhar mudança de lei | **Radar da lei** (§5.5): PLC 42/2026, revisão do Código de Obras, alterações da LC 208, ITs dos bombeiros | 1 |
| Clicar no lote no mapa | Mapa com as camadas WMS oficiais de Campinas (zoneamento, macrozona, sobrezoneamento, APA, Viracopos, lotes). **Se o mapa não responder, a zona e o CA básico são digitados da Ficha Informativa** | 2 |
| Terreno de esquina | Qual rua vira frente (5 m) e qual vira lateral (2 m), fundo como lateral, curva de concordância, acesso a 6 m da esquina, e as alavancas para reduzir recuo (`parametros-campinas.md`, §6) | 3 |
| Desenhar ou importar o terreno | Desenho, DXF do topógrafo e **matrícula → polígono** (rumos e distâncias, com conferência do fechamento) | 2 / 6 |
| **Envelope 3D** | Volume máximo do lote: embasamento até 10 m, torre com afastamentos que crescem com a altura, teto da zona e de Viracopos (§6.2) | **3** |
| Prédio (torre/lâmina, núcleo, garagem) | **HMV, prioridade 1**: torre dentro do envelope, núcleo dimensionado pelos bombeiros, garagem com rampa | **4** |
| **Bombeiros** | Decreto 69.118/2024 + ITs do CBPMESP + NBR 9077: escadas, saídas, hidrantes, reserva de incêndio, central de gás, acesso de viatura (§6.4) | 1 / 4 |
| Geminado/sobrado (HMH) | **Fora do escopo** | — |
| Loteamento e condomínio | Fora do escopo por ora | — |
| **Vagas: exigidas × que cabem** | Quantas a lei exige (por regime) e quantas cabem no térreo e nos subsolos, com rampa; o nº de apartamentos sai do menor entre CA, densidade, envelope e vagas. Reaproveita `vagas.py` do Leitor | 4 |
| Custo (NBR 12721 × CUB) | Reaproveita `cub.py` e `sinapi.py` | 5 |
| VGV, margem, fluxo, sensibilidade | Mesmo modelo, ligado ao simulador F&F | 5 |
| Laudo pela lei (IA) | Mesmo desenho: código decide, Claude cita e confere vigência | 6 |
| Ler matrícula, IPTU, consulta prévia | Claude lê o PDF e devolve JSON com página de origem | 6 |
| Entorno, Censo, emprego | OSM + Censo 2022 + CAGED | 7 |
| 3D navegável | three.js (já temos cena, materiais e luz do Tour 3D) | 3 |
| Render por IA | **Fora do escopo.** O render do three.js já resolve para uso interno | — |
| DWG/DXF/IFC | DXF (`ezdxf`) na fase 6; IFC opcional | 6 |
| Assistente "Oscar" | **O próprio Claude Code** operando nossos scripts. Um servidor MCP só se fizer falta | — |
| 348 cidades | Campinas primeiro. Cidades da RMC uma a uma, se valer a pena | 7+ |

---

## 2. Princípios (os mesmos do Leitor, mais três)

1. **O código mede e calcula, a IA lê e explica.** Nenhum número sai da IA.
2. **Todo número tem fonte:** lei + artigo + trecho literal + página, ou norma + item, ou premissa aprovada por você.
3. **Nada é suposto em silêncio.** Lei omissa vira **lacuna**. Você decide e a decisão fica registrada, com data e motivo.
4. **A lei tem versão.** Cada estudo guarda a versão da base legal com que foi calculado. Quando a base muda, o estudo antigo avisa o que mudou.
5. **A consulta do lote prevalece.** Certidão de uso do solo ou consulta prévia do lote > texto geral da lei > nossa interpretação.
6. **Começar pequeno:** uma tipologia (HMV), primeiro nas zonas onde atuamos (ZM2 e ZM4, depois ZM1, ZC2, ZC4), conferida contra 3 a 5 lotes reais com certidão.

---

## 3. Arquitetura

```
 entrada: clique no mapa · desenho · DXF · matrícula/IPTU/certidão (PDF)
          │
  ┌───────▼────────┐   código cartográfico, polígono, frentes, esquina
  │ 1. Lote        │   (WMS/WFS Campinas, ezdxf, Shapely; IA só lê o PDF)
  └───────┬────────┘
  ┌───────▼────────┐   zona, macrozona, sobrezoneamento, APA, Viracopos,
  │ 2. Zona        │   hierarquia da via  →  regras aplicáveis + fontes
  └───────┬────────┘          ▲
          │            base_legal/campinas/*.yaml  (versionada, revisada)
  ┌───────▼────────┐   recuos por face, embasamento ≤ 10 m, afastamentos
  │ 3. Envelope 3D │   que crescem com a altura, teto da zona e Viracopos,
  └───────┬────────┘   TP, densidade, CA  (código)
  ┌───────▼────────┐   HMV: torre/lâmina, núcleo (escadas e elevadores
  │ 4. Prédio      │   pelos bombeiros), garagem, lazer  (código, otimizador)
  └───────┬────────┘
  ┌───────▼────────┐   áreas NBR 12721, CUB/SINAPI, VGV, fluxo, TIR,
  │ 5. Economia    │   involutivo (NBR 14653-2)  → link para index.html
  └───────┬────────┘
          ▼
     estudo.json  ◄── fonte única da verdade (tudo com "fonte")
          │
  ┌───────▼────────┐   laudo: Claude narra o resumo determinístico,
  │ 6. Laudo + saída│  confere vigência na web; relatório HTML/PDF, DXF
  └────────────────┘
```

**Onde roda:** motor em Python (Shapely, reuso do Leitor, fácil de testar e de o Claude Code operar), servido por um servidor local pequeno (FastAPI). A interface é um HTML estático, sem build, no estilo do `obra.html`, que chama o servidor a cada slider (~100 ms por recálculo). Depois, se quiser, vai para uma VPS **no Brasil** com senha: isso também resolve o bloqueio de IP estrangeiro dos servidores da prefeitura (§4.5).

Pastas propostas:

```
viabilidade/
  base_legal/campinas/
    leis/            PDFs e textos (.md) das leis, com data de download
    zonas.yaml       parâmetros por zona × tipologia, cada um com fonte
    vagas.yaml       Anexo V (vagas, acesso, acumulação, desaceleração)
    outorga.yaml     fórmula vigente + regime proposto (PLC 42/2026)
    excecoes.yaml    quarteirões/loteamentos com regra própria
    decisoes.yaml    lacunas decididas por você (data, motivo)
    camadas.yaml     endpoints WMS/WFS e nomes das camadas
    radar.yaml       o que vigiar, onde, e o último estado visto
  base_legal/sp/
    bombeiros.yaml   Dec. 69.118/2024: classificação A-2, exigências por altura,
                     tabelas das ITs que mexem na geometria (escada, saídas, RTI)
  viabilidade/
    lote.py  zona.py  regras.py  envelope.py  areas.py
    predio.py  nucleo.py  bombeiros.py  garagem.py
    economia.py  involutivo.py  mercado.py  radar.py
    ia/extrair_lei.py  ia/extrair_documento.py  ia/laudo.py
    servidor.py  relatorio.py  dxf.py
  web/estudo.html  web/mapa.js  web/cena3d.js (do Leitor)
  estudos/<nome>/estudo.json        (documentos pessoais fora do git)
  testes/lotes_reais/               certidões de referência → resultado esperado
```

---

## 4. Fontes de dados de Campinas

### 4.1 Geográficas (oficiais)

MapServer da SEPLAN: `https://cache-wms2.campinas.sp.gov.br/cgi-bin/mapserv/?map=/srv/www/sistemas-seplan/wms2.campinas.sp.gov.br/html/map_files/wms_zoneamento.map`

| Dado | Camada / serviço | Uso no motor |
|---|---|---|
| Zoneamento LC 208/18 + PIDS LC 550/25 | WMS `lpous2018_zoneamento_pids_lc_550` | zona do lote |
| Sobrezoneamento S1–S6 (LC 207/18) | WMS `mzdo2018_sobrezoneamento` | regras sobrepostas |
| APA | WMS `apa2020_zoneamento` | restrição ambiental |
| Macrozoneamento (PD 2018) | WMS `pd2018_macrozoneamento` | instrumentos do Plano Diretor |
| Restrições aeroportuárias (Viracopos) | WMS `restricoes_aeroportuarias` | teto de altura |
| Lotes | WMS `propriedades` | geometria e código cartográfico |
| Consulta oficial por lote | Zoneamento On-Line 2.0: `zoneamento.campinas.sp.gov.br/novo_zoneamento/zoneamento_novo_detalhe.php?cod_cartografico=<12 dígitos>` | zona e macrozona "oficiais" do lote, croqui, foto aérea |
| Código cartográfico | serviço "Busca do código cartográfico" (portal da prefeitura) | chave do lote (IPTU) |
| Diário Oficial | `portal-adm.campinas.sp.gov.br` / `portal-api.campinas.sp.gov.br` (PDFs) | alterações de lei, decretos |
| Biblioteca Jurídica | `bibjuri.campinas.sp.gov.br` | texto das leis |

**Zoneamento On-Line × WMS:** o `zoneamento.campinas.sp.gov.br` é o portal oficial de consulta por lote (dá zona, macrozona e croqui). O mapa dele e o WMS que a PexARQ consome são, muito provavelmente, a mesma base da SEPLAN servida pelo mesmo MapServer. Não deu para confirmar daqui por causa do bloqueio de IP (§4.5). O script da Fase 0 confirma. Na prática: **o WMS serve para o mapa e o clique; o Zoneamento On-Line (ou a certidão) é a palavra final do lote**, inclusive para o **CA básico**, que depende do zoneamento antigo (Lei 6.031/1988) e não aparece na zona atual.

A obter ou confirmar na Fase 0: **hierarquia viária** (decide permissões na ZR e acessos), **hidrografia/APP**, **ortofoto**, **curvas de nível/MDT**. Se o WMS não devolver atributos ou geometria, pedir o **shapefile** do zoneamento e dos lotes à SEPLURB (e-SIC/LAI). Um TCC da PUC-Campinas e um artigo da região Noroeste usaram shapefile oficial obtido da prefeitura, então ele existe.

### 4.2 Legislação: municipal, estadual, federal e normas

**Municipal (o núcleo):**

| Norma | O que regula | O que o motor usa |
|---|---|---|
| **LC 189/2018** — Plano Diretor Estratégico | macrozonas, OODC, TDC, EIV, EHIS (arts. 58–62) | macrozona, instrumentos |
| **LC 208/2018** — Parcelamento, Ocupação e Uso do Solo | zonas (ZR, ZM1, ZM2, ZM4, ZC2, ZC4, ZAE-A/B, variantes BG de Barão Geraldo); CA mín/básico/máx; **tipologias HU, HMH, HMV, CSEI, HCSEI permitidas por zona** (na ZR, também pela hierarquia da via); lote mín/máx e testada; **densidade (UH/ha) por faixa de área do lote**; recuos e afastamentos; uso misto (25–75% residencial); UH mínima de 20 m²; subsolo ≥ 2 m acima do lençol; Anexo V (vagas, acesso, acumulação, desaceleração); EHIS; outorga e fator de planejamento | **tudo** |
| LC 550/2025 — PIDS | Polo de Inovação e Desenvolvimento Sustentável | zona própria |
| LC 207/2018 | sobrezoneamento S1–S6 | sobreposição |
| Lei da APA de Campinas | zoneamento ambiental | restrição |
| **PLC 42/2026** (+ substitutivo de 17/11/2026) | CA básico = 1, nova fórmula de outorga (fim da progressão), descontos (HCSEI + UH ≤ 60 m² + fruição + térreo comercial = 50%; ≥ 20% de fruição = 10%) | **regime "proposto"**, ativável por cenário até a publicação |
| **LC 9/2003** — Código de Projetos e Execução de Obras e Edificações (em revisão desde jul/2026) | compartimentos mínimos, pé-direito, iluminação/ventilação, escadas, rampas, garagem, elevador | regras de produto |
| Lei 6.031/1988 e Lei 9.199/1996 (Barão Geraldo) | herança do CA básico pela LC 208 (fora desses casos, CA básico = 1) | CA básico |
| Exceções por loteamento (Chácara Primavera, Fazenda Taquaral, Parque Taquaral, Vila Brandina…; Sítios Alto da Nova Campinas, Gramado, Ciatec…) | só horizontal, só HU, anuência do gestor… **Para nós: HMV proibido nesses quarteirões** | `excecoes.yaml` |

**Estadual (SP):** **Decreto 69.118/2024** (Regulamento de Segurança contra Incêndio) e as **Instruções Técnicas do CBPMESP** (§6.4) · Código Sanitário (Dec. 12.342/1978; conferir o que ainda se aplica) · CETESB · SP Águas (antigo DAEE: travessias e APP).

**Federal:** Estatuto da Cidade (Lei 10.257/2001) · **Código Civil, art. 1.301** (janela a menos de 1,5 m da divisa: pega o embasamento colado na divisa) · Lei 4.591/1964 (incorporação) · Lei 10.931/2004 (patrimônio de afetação e RET) · **LC 214/2025 (IBS/CBS)**, cuja transição mexe no RET a partir de 2027 · Código Florestal (Lei 12.651/2012) e Lei 14.285/2021 (APP urbana) · MCMV (Lei 14.620/2023 e portarias do MCID) · Decreto 9.451/2018 (unidades adaptáveis) · LBI (Lei 13.146/2015) e Estatuto do Idoso (vagas) · DECEA/COMAER (plano de zona de proteção de Viracopos) · Lei 12.378/2010 (atribuição do arquiteto).

**Normas técnicas (ABNT):**

| NBR | Para quê |
|---|---|
| 9050 | acessibilidade: vagas PCD, rampas, rotas |
| 9077 | saídas de emergência (com a IT-11 de SP) |
| 5665 | tráfego de elevadores (HMV) |
| 12721 | áreas reais e equivalentes, base do custo pelo CUB |
| 15575 | desempenho (acústica entre unidades e pisos, partes 3 e 4) |
| 16416 | pisos permeáveis na taxa de permeabilidade |
| 16537 | piso tátil |
| 14653-2 | avaliação de imóveis urbanos: **método involutivo** (quanto pagar pelo terreno) |
| 13531 / 13532 | etapas do projeto (estudo de viabilidade e estudo preliminar) |
| 16868, 5410, 5626, 8160 | já usadas no Leitor (alvenaria, elétrica, água, esgoto) |

### 4.3 Mercado, custo e entorno

| Dado | Fonte | Observação |
|---|---|---|
| CUB | Sinduscon-SP | `cub.py` do Leitor (host já liberado no ambiente) |
| SINAPI | Caixa | `sinapi.py` do Leitor |
| Preço de venda | comparáveis coletados por nós (corretores, anúncios, lançamentos) + índice FipeZAP de Campinas | os portais proíbem raspagem: coleta manual ou assistida |
| Quem mora perto | Censo 2022 (IBGE) por setor censitário; geometrias com `geobr` | renda, domicílios, idade |
| Emprego | Novo CAGED (via Base dos Dados) | tendência da cidade |
| Entorno a pé | OpenStreetMap (Overpass / `osmnx`) | escolas, saúde, mercado, parques, ônibus |
| Relevo | Copernicus DEM 30 m / SRTM; levantamento planialtimétrico quando houver | terraplenagem |
| Infraestrutura | Sanasa (viabilidade de água e esgoto), CPFL, EMDEC (polo gerador de tráfego) | checklist, não automatizável |

### 4.4 OpenStreetMap: o que dá e o que não dá

- **Dá:** mapa base, ruas com nome e classe (`highway=`), edificações vizinhas (com altura, às vezes), pontos de interesse, rios e córregos, geocodificação (Nominatim, 1 req/s com identificação).
- **Não dá:** zoneamento, lotes oficiais, código cartográfico, hierarquia viária legal. Isso vem da prefeitura.
- **Para mapa base**, OSM ou OpenFreeMap. **Para foto aérea**, a ortofoto da prefeitura (se o WMS tiver) ou Esri World Imagery.

### 4.5 Status da verificação (02/12/2026, deste container na nuvem)

| Host | Resultado |
|---|---|
| `www.campinas.sp.gov.br`, `nominatim.openstreetmap.org` | ✅ acessíveis |
| `zoneamento.campinas.sp.gov.br`, `bibjuri.campinas.sp.gov.br`, `overpass-api.de` | ❌ conexão derrubada no TLS: bloqueio de IP estrangeiro |
| `cache-wms2.campinas.sp.gov.br` | não testado (provavelmente o mesmo bloqueio) |

**Consequência:** a coleta de dados de Campinas tem de rodar **da sua máquina ou de um servidor no Brasil** (Fase 0).

---

## 5. A base legal estruturada (o coração)

### 5.1 Formato

Cada valor guarda a fonte com trecho literal, que é conferido por código contra o texto da lei:

```yaml
cidade: campinas-sp
base: "LC 208/2018 consolidada até 2026-11-30"     # versão
regime_outorga: vigente                            # ou "plc-42-2026"
zonas:
  ZM2:
    nome: Zona Mista 2
    ca_min: {valor: 0.5, fonte: {...}}
    ca_max: {valor: 2.0, fonte: {...}}
    ca_bas: {valor: null, origem: "consulta do lote (herança da Lei 6.031/1988; senão 1)"}
    tipologias: {valor: [HU, HMH, HMV, CSEI, HCSEI], fonte: {...}}
    HMV:
      testada_min_m: {valor: 16, fonte: {norma: LC 208/2018, dispositivo: "HMV, I",
                      trecho: "testada mínima de 16,00m", pagina: 35}}
      lote_area_m2: {min: 1000, max: 32400, fonte: {...}}
      densidade_uh_ha: {min: 20, max: 440, fonte: {...}}
      altura_max_m: {valor: 37, fonte: {...}}           # comum HMV/CSEI/HCSEI
      tp: {faixas: [{ate_m2: 5000, valor: 0.1}, {parte_acima_m2: 5000, valor: 0.2}], fonte: {...}}
comum_HMV:                          # vale para todas as zonas onde HMV é permitida
  recuo_frente_fundo_m: {ate_h: 100, valor: 5, acima: "5 + ((h-100)/2.6)*0.35", fonte: {...}}
  recuo_lateral_m:      {ate_h: 80,  valor: 2, acima: "2 + ((h-80)/2.6)*0.35",  fonte: {...}}
  afast_fundo_m:   {a_partir_h: 10, ate_h: 58, valor: 6, acima: "6 + ((h-58)/2.6)*0.35", fonte: {...}}
  afast_lateral_m: {a_partir_h: 10, ate_h: 37, valor: 3, acima: "3 + ((h-37)/2.6)*0.35", fonte: {...}}
  entre_edificacoes_m: {valor: 6, exceto: subsolos, fonte: {...}}
lacunas:
  - id: L01
    pergunta: "Nas fórmulas acima de 37/58 m, 'h' é a altura do prédio inteiro ou de cada trecho (escalonado)?"
    decisao: "prédio inteiro (conservador) até confirmar com a SEPLURB/arquiteto"
    data: 2026-12-xx
```

Os números acima são do **texto original da LC 208/2018** (cópia de maio/2025). Entram na base só depois de conferidos com o texto consolidado e as alterações. Os números de artigo também.

### 5.2 Como preencher (uma vez por versão da lei)

1. **Baixar** os textos oficiais (PDF) e converter para texto com página (PyMuPDF).
2. **Extrair com o Claude** (`claude-opus-5-5`, saída estruturada num schema estrito), zona por zona e tipologia por tipologia. Cada campo volta com `dispositivo`, `trecho` e `pagina`. Texto da lei em cache, então a 2ª chamada em diante paga ~5% do preço da entrada.
3. **Conferência por código:** o `trecho` tem de existir no texto (normalizado). Se não existir, o campo é recusado. Os validadores conferem coerência: CA mín ≤ básico ≤ máx, faixas em ordem, e a faixa padrão é a mais restritiva.
4. **Revisão por você**, numa tela que mostra campo, valor e trecho lado a lado. Só o que você aprova entra na base.
5. **Testes com lotes reais:** 3 a 5 certidões ou consultas reais (inclusive o terreno do Reserva Paulicéia) viram casos de teste com resultado esperado.

### 5.3 O que a LC 208 diz para HMV (texto original; a conferir)

Resumo. O mapa completo (todas as zonas, Barão Geraldo, APA, regimes da Cohab, vagas e esquina) está em [`parametros-campinas.md`](parametros-campinas.md).

| Parâmetro | ZM1 | ZM2 | ZM4 | ZC2 | ZC4 |
|---|---|---|---|---|---|
| HMV permitida | sim | sim | sim | sim | sim (na ZR, não) |
| Lote mín–máx (m²) | 1.000–32.400 | 1.000–32.400 | 500–32.400 | 500–32.400 | 500–32.400 |
| Testada mínima | 16 m | 16 m | 16 m | 16 m | 16 m |
| Densidade (UH/ha) | 10–220 | 20–440 | 100–880 | 100–500 | 200–1.000 (CA bás. 5: 500–1.250) |
| Densidade EHIS (máx.) | 264 | 528 | 1.056 | 600 | 1.200 (1.500) |
| CA mín / máx | 0,25 / 1 | 0,5 / 2 | 1 / 4 | 0,5 / 2 | 1 / 4 |
| Altura máxima | 23 m | 37 m | sem teto na LC 208 (manda Viracopos e o envelope) | idem | idem |
| TP | 0,1 até 5.000 m²; 0,2 na parte acima | idem | idem (dispensada ≤ 250 m²) | 0,1 (lote > 400 m²) | 0,1 (lote > 400 m²) |

Regras comuns de HMV (todas as zonas):

- **Recuos** (das ruas): frente e fundo 5 m até 100 m de altura; lateral de esquina 2 m até 80 m. Acima disso, `+0,35 m a cada 2,6 m`. Na ZC2/ZC4, recuo facultativo até 10 m de altura quando houver fruição pública de alargamento (obrigatória na ZC4 e na APG Centro).
- **Afastamentos** (das divisas com vizinhos), **só para a parte acima de 10 m**: fundo 6 m (até 58 m), laterais 3 m (até 37 m); acima disso, `+0,35 m a cada 2,6 m`. Lote de esquina: o fundo vira lateral. APG Centro: laterais dispensados.
- **Entre prédios do mesmo lote:** 6 m (subsolos fora).
- **Altura** é medida do nível mais baixo do térreo até o topo da laje de cobertura do último andar. Caixa d'água, casa de máquinas e barrilete não contam como andar.
- **CA não computa:** garagem (em qualquer pavimento, para HMV), caixa d'água/casa de máquinas, e até **5% da área construída total** em lazer comum, varandas, terraços, equipamentos e funcionários.
- **Subsolo** pode ocupar recuos e afastamentos se a laje do 1º subsolo ficar até 0,50 m acima do passeio e sem aberturas para a rua. Subsolo a ≥ 2 m do lençol freático (laudo de sondagem).
- **Portaria** até 10 m² pode ficar no recuo. **Recuo frontal** é de uso comum do condomínio. **Fechamento da frente** com 2/3 de permeabilidade visual. Via de pedestres até as unidades ≥ 1,20 m. UH mínima de 20 m².
- **Lote antigo (anterior a dez/2018):** pode receber HMV **independentemente das dimensões** (lote e testada), se HMV for permitida na zona. Isso abre lotes de ZM1/ZM2 com menos de 1.000 m² ou testada < 16 m. Vale conferir caso a caso na certidão.
- **Loja no térreo** muda a tipologia para HCSEI (mista), com outras faixas de densidade e, no PLC 42/2026, desconto na outorga. Não é o foco, mas o motor avisa quando compensa.

### 5.4 Exemplo do que o motor faz (HMV, ZM2, lote 30 × 50 m, meio de quadra)

| Passo | Resultado | Fonte |
|---|---|---|
| Zona do lote | ZM2 | WMS `lpous2018_…` ou Zoneamento On-Line |
| HMV é permitida? | sim | LC 208, permissões de ocupação |
| Lote ≥ 1.000 m² e testada ≥ 16 m? | 1.500 m² e 30 m: ok | LC 208, parâmetros da HMV, I e II |
| Densidade | 0,15 ha × 20–440 → **mín. 3, máx. 66 UH** | LC 208, HMV, III, b |
| Potencial | CA máx 2 → **3.000 m² computáveis**. CA básico vem da certidão: se for 1, os 1.500 m² acima dele pagam outorga | LC 208, ZM2 + consulta do lote |
| Envelope, embasamento (0–10 m) | só o recuo frontal de 5 m → **30 × 45 = 1.350 m²** por pavimento, colado nas divisas (janelas a ≥ 1,5 m: Código Civil) | LC 208, comuns HMV, III |
| Envelope, torre (10–37 m) | + 3 m nas laterais e 6 m no fundo → **24 × 39 = 936 m²** por andar | LC 208, comuns HMV, II |
| Teto | **37 m** (ZM2) e Viracopos, o que for menor | LC 208 + COMAER |
| TP | 0,1 × 1.500 = **150 m²** permeáveis | LC 208, TP, III, b |
| **Quem manda** | o envelope comporta ~12.000 m²; o CA, 3.000 m². **Manda o CA.** A densidade só manda com unidades pequenas: 3.000 m² ÷ 66 ≈ 45 m² computáveis por UH, ou seja, uns 36 m² privativos | motor |
| Produto (ordem de grandeza) | torre de ~300 m² por andar (4 aptos de ~60 m²) × 10 andares ≈ 3.000 m² → ~40 UH, ~31 m de altura, garagem no subsolo (não computa) | motor |
| Bombeiros | ocupação A-2 (residencial multifamiliar). Altura **~29 m na régua dos bombeiros**, que mede diferente da LC 208 (do piso de saída ao piso do último pavimento) → faixa "23 a 30 m" (a conferir no decreto) → tabela de exigências: tipo e número de escadas, hidrantes, alarme, reserva de incêndio, central de gás | Dec. 69.118/2024 + ITs |
| Vagas | Anexo V + 2% PCD + 5% idoso | LC 208, Anexo V; NBR 9050 |

### 5.5 Radar da lei

A lei de Campinas está mudando agora, então a base precisa saber **o que vigiar, onde olhar e o que fazer quando mudar**.

| O que vigiar | Situação conhecida (02/12/2026) | Onde olhar | O que muda para nós |
|---|---|---|---|
| **PLC 98/2026** (outorga e densidades; substitui o PLC 42/2026, vetado em 16/11/2026) | protocolado na Câmara em 17/11/2026 | Câmara Municipal (SAPL), Diário Oficial | CA básico = 1; outorga = (CAu − CAb) × AT × Vmt × (FpAPG + FpZ); densidades maiores (ZM2: 600 UH/ha): custo do terreno e nº de unidades |
| **Código de Obras** (LC 9/2003) | em revisão desde jul/2026 | Prefeitura (SEPLURB), audiências públicas, Diário Oficial | pé-direito, compartimentos, garagem, elevador: o produto |
| **LC 208/2018** e alterações | texto de 2018 + alterações (a consolidar) | Biblioteca Jurídica, Diário Oficial | qualquer parâmetro do §5.3 |
| **Plano Diretor** (LC 189/2018) | revisão prevista no ciclo do Estatuto da Cidade | Prefeitura, Câmara | macrozonas, instrumentos |
| **Bombeiros** (Dec. 69.118/2024 e ITs) | ITs revisadas em 2025 | site do CBPMESP | escadas, saídas, reserva de incêndio: o núcleo |
| **Viracopos** (plano de zona de proteção) | vigente | DECEA/COMAER | teto de altura |
| **IBS/CBS** (LC 214/2025) e RET | transição a partir de 2027 | Receita Federal | tributos no fluxo |
| **LC 312/2021** (EHIS-Cohab) e Decreto 22.237/2022 | em vigor; fluxo novo com anuência prévia da Cohab (set/2026) | site da Cohab, Diário Oficial | todo o regime de interesse social |
| **Habita Centro** (PLC 80/2026) | na Câmara | Câmara Municipal (SAPL) | CA 5 sem outorga (até 7,5), sem densidade, vagas, recuos e afastamentos; COHAB-Centro ≤ 50 m² |
| **EIV e contribuição social** (LC 560/2025, LC 595/2026) | em vigor | Câmara Municipal (SAPL), Diário Oficial | CS de 0,5% a 0,8% do CUB × área construída até 200 unidades; EIV acima de 200 |
| **Incentivos MCMV** (Lei 13.580/2009, LC 558/2025) | em vigor | Câmara Municipal (SAPL) | isenção de ISS da obra, ITBI e taxas no regime Cohab |
| **Resoluções e ordens de serviço da SEPLURB** (vagas, área permeável) | Res. 01/2019, Res. 02/2020, O.S. 04/2019, O.S. 01/2021 | Diário Oficial | vagas e permeabilidade |

Como funciona:

1. **`radar.yaml`** guarda cada item, o endereço onde olhar e o último estado visto (data, nº do projeto, fase da tramitação, hash do PDF).
2. **`radar.py`**, uma vez por semana, olha cada endereço e compara. Os portais de Campinas só respondem do Brasil, então ele roda na sua máquina ou na VPS. Notícias e andamento também podem vir de uma busca na web feita por uma tarefa agendada do Claude aqui na nuvem, que não depende de IP brasileiro.
3. **Mudou algo:** o Claude lê o texto novo e lista **quais campos da base mudam** (com trecho e página). Isso vira uma proposta de nova versão da base para você revisar, nunca uma alteração automática.
4. **Nova versão aprovada:** cada estudo antigo mostra "calculado com a base de AAAA-MM-DD; desde então mudou: CA básico, fórmula da outorga".
5. **Projeto de lei em tramitação** entra como **cenário** ("regime proposto"), que você liga e desliga no estudo para ver o efeito antes de a lei sair.

---

## 6. Motor de cálculo

### 6.1 Lote

- Polígono em metros (projeção UTM 23S, SIRGAS 2000), arestas marcadas como **frente**, **lateral** ou **fundo**. Em esquina, duas frentes e a concordância dos recuos (`rR = rA − (R1 + R2)/2`, LC 208).
- Medidas: área, testada (por frente e somada), profundidade média, ângulos.
- **Matrícula → polígono:** o Claude lê o memorial (rumos/azimutes e distâncias, confrontantes) e o código fecha o polígono. Erro de fechamento acima da tolerância vira lacuna. Área calculada × área da matrícula, como no Leitor (área medida × rótulo).

### 6.2 Envelope 3D (o volume máximo que a lei deixa construir)

O envelope é calculado **em fatias de altura**, porque a LC 208 muda as distâncias conforme o prédio sobe:

```
 altura        o que vale (HMV)                                planta da fatia
 ─────────────────────────────────────────────────────────────────────────────
 acima de 37 m lateral cresce 0,35 m a cada 2,6 m              encolhe a cada andar
 (58/80/100 m: idem para fundo, recuo lateral e frontal)
 10 a 37 m    + afastamento 3 m das laterais, 6 m do fundo     "torre"
 0 a 10 m     só os recuos das ruas (frente 5 m)               "embasamento", colado
                                                               nas divisas
 subsolo      pode ocupar recuos (laje ≤ 0,50 m acima do passeio)
 ─────────────────────────────────────────────────────────────────────────────
 teto = menor entre: altura máx. da zona (ZM1 23 m, ZM2 37 m), Viracopos, e o
 que o usuário pedir
```

- **Cada face com sua distância:** cada aresta do lote vira um semiplano deslocado para dentro pela distância que vale para ela naquela altura (frente = recuo; divisa = afastamento; esquina = concordância `rR = rA − (R1 + R2)/2`). Fatia = lote ∩ semiplanos (Shapely). Funciona em lote irregular.
- **Fatias:** o motor calcula a planta permitida em 0–10 m, 10–37 m e, se houver, nos degraus acima. Empilhadas, viram o sólido 3D do three.js, transparente, com o prédio proposto dentro.
- **Teto de Viracopos:** superfície da zona de proteção do aeródromo (camada `restricoes_aeroportuarias`) convertida em altura máxima sobre o terreno.
- **Lacunas já conhecidas:** o "h" das fórmulas (prédio inteiro ou cada trecho, L01); a altura dos bombeiros e a da LC 208 são medidas diferentes (o motor calcula as duas e mostra as duas).
- **Quem manda:** CA, densidade, TP e o envelope fecham o volume e o número de unidades. O resultado é o **menor dos limites**, e o relatório diz qual deles manda (no exemplo do §5.4, o CA).

### 6.3 O prédio (HMV)

- **Regime:** o mesmo terreno é calculado em mercado (LC 208), EHIS (LC 208, art. 117), EHMP-Cohab e EHIS-Cohab B e A (LC 312), lado a lado, com o que cada um dá e custa (outorga, contrapartida de 2%, faixa de renda dos compradores).
- **Torre ou lâmina** dentro da fatia da torre, com rotação e posição otimizadas (testar a cada 5°, colar na frente ou no fundo, uma torre ou duas com 6 m entre elas).
- **Pavimento tipo:** área-alvo por apartamento, nº de aptos por andar, área comum (circulação, núcleo). O nº de andares sai de `mín(teto, CA, densidade)`.
- **Núcleo** dimensionado pelos bombeiros e pelas normas (§6.4): escadas (tipo, nº, largura), antecâmara ou pressurização, elevadores (NBR 5665 e Código de Obras), shafts. É o núcleo que define quanto do andar vira área vendável.
- **Embasamento:** térreo (portaria, lazer, acesso), garagem no térreo ou em subsolo com rampa (`vagas.py`), área permeável de 10% ou 20%.
- **Outorga:** potencial acima do CA básico × fórmula vigente, ou a do PLC 42/2026 como cenário.
- **Saída:** implantação 2D (SVG), corte esquemático, 3D (three.js) com o envelope, quadro de áreas (computável, não computável, privativa, comum, garagem).

### 6.4 Bombeiros e regras transversais

**Bombeiros (Decreto Estadual 69.118/2024 + Instruções Técnicas do CBPMESP).** O prédio residencial é ocupação **A-2**. A altura, medida do jeito dos bombeiros, cai numa faixa do decreto. Ocupação + altura + área dão a **tabela de exigências**. O motor transforma em geometria e área o que mexe no projeto:

| O que | Norma | Efeito no estudo |
|---|---|---|
| Tipo de escada (comum, enclausurada, à prova de fumaça) e antecâmara/pressurização | IT-11 (saídas de emergência), NBR 9077, IT de pressurização | área do núcleo por andar |
| Nº de escadas, largura (pela população), distância máxima a percorrer | IT-11 | 1 ou 2 núcleos; comprimento do corredor |
| Hidrantes e reserva técnica de incêndio | IT de hidrantes e mangotinhos | volume da caixa d'água, casa de bombas |
| Central de GLP | IT de GLP | posição no térreo, distância das divisas |
| Acesso de viatura | IT de acesso de viatura | faixa livre no térreo, portão |
| Compartimentação vertical (fachada, shafts) | IT de compartimentação | peitoril/aba entre andares |
| Detecção, alarme, iluminação, sinalização, extintores, brigada | ITs respectivas | custo, não geometria |

A Fase 1 digita, da edição vigente, a tabela de exigências de A-2 por altura e as tabelas da IT-11 que o motor usa (`bombeiros.yaml`, cada número com item da IT). O motor **não** faz o projeto de incêndio: ele garante que o estudo já reserva o espaço que o projeto vai exigir.

**Outras:**
- **Vagas:** Anexo V da LC 208 (quantidade, acesso, acumulação antes da guarita, faixa de desaceleração) + Código de Obras (dimensões) + NBR 9050 (PCD 2%) + idoso (5%).
- **Acessibilidade:** Decreto 9.451/2018 (unidades adaptáveis) e NBR 9050 (rotas, rampas).
- **Código Civil, art. 1.301:** janela a menos de 1,5 m da divisa é proibida. Pega o embasamento colado na divisa.
- **"⚖ por quê?":** cada número pode ser clicado e mostra a regra, o artigo e o trecho.

### 6.5 Economia

- **Áreas** pela NBR 12721: privativa, comum e garagem, com coeficientes de equivalência.
- **Custo:** área equivalente × CUB (`cub.py`, padrão escolhido) e/ou SINAPI (`sinapi.py`), + terraplenagem pelo relevo, projetos, taxas, ligações (Sanasa/CPFL) e contingência.
- **Receita:** VGV por comparáveis (R$/m² privativo por tipologia), com faixa mínima/média/máxima.
- **Indiretas e tributos:** corretagem, marketing e RET 4%, com o cenário da transição IBS/CBS (LC 214/2025) a partir de 2027.
- **Indicadores:** margem sobre VGV, lucro, fluxo mensal, TIR, exposição máxima de caixa, sensibilidade ±10% (custo × preço) e velocidade de vendas.
- **Involutivo (NBR 14653-2):** quanto se pode pagar pelo terreno para atingir a margem alvo. Dá a régua da negociação, inclusive em permuta.
- **Ponte com o simulador F&F:** botão que abre `index.html#terreno=…&unidades=…&preco=…&obra=…` com os valores do estudo (o simulador já lê esses parâmetros do endereço).

---

## 7. IA: onde entra e onde não entra

| Tarefa | Quem faz | Como |
|---|---|---|
| Geometria, recuos, contas, vereditos | **código** | — |
| Extrair parâmetros da lei (uma vez por versão) | Claude + conferência literal + sua revisão | `claude-opus-5-5`, pensamento adaptativo, esforço `high`, saída estruturada (`messages.parse` com schema); texto da lei em cache; lote inicial pela Batch API (50% mais barata) |
| Ler matrícula, IPTU, certidão, consulta prévia | Claude | PDF direto na API → JSON com página de origem |
| Laudo de conformidade | Claude narra o resumo determinístico | regras copiadas do bom desenho da PexARQ (§3.8 da análise); busca na web (`web_search`, até 5) só para vigência, com URL |
| Assistente para operar a ferramenta | **Claude Code** (já usamos) | chama os scripts e edita o `estudo.json` |

**Custo estimado** (preços de nov/2026 do Opus 5.5: US$ 4 por milhão de tokens de entrada, US$ 20 de saída, US$ 0,20 em leitura de cache):
- LC 208 inteira (~86 páginas, ~55 mil tokens): **menos de US$ 5** para extrair todas as zonas, uma vez por versão.
- Matrícula ou certidão: ~**US$ 0,10** por documento.
- Laudo: ~**US$ 0,30** + as buscas.

Detalhe técnico: as citações automáticas da API não funcionam junto com saída estruturada. Por isso a fonte vai como campo do schema (`dispositivo`, `trecho`, `pagina`) e é **conferida por código**, o que é até mais seguro.

---

## 8. Interface (`web/estudo.html`)

> A experiência de uso (telas no padrão da OSPA Place, design system da AGEO, jornadas e estados) está em [`ux-viabilidade.md`](ux-viabilidade.md), com um protótipo clicável em [`viabilidade/ux/prototipo.html`](../viabilidade/ux/prototipo.html). Esta seção fica como lista do que a interface precisa ter.
>
> **Primeira versão funcional:** [`viabilidade/web/estudo.html`](../viabilidade/web/estudo.html) (como usar em [`viabilidade/web/README.md`](../viabilidade/web/README.md)). Lote clicável: o `servidor_local.py` repassa ao Zoneamento On-Line as consultas `calc_cartografico.php` (desenho e código) e `calc_zona.php` (zona e CA), achadas na Fase 0. O site não tem CORS, por isso o servidor local. Ainda falta: testar contra o servidor real, juntar lotes vizinhos, importar DXF/KML e as camadas de restrição.

- **Mapa** (Leaflet, que lê WMS nativamente): base OSM, foto aérea, camadas de Campinas com liga/desliga, clique no lote (zona + código cartográfico), soma de lotes vizinhos, desenho de vértices.
- **Painel da zona:** zona, macrozona, sobreposições, tipologias permitidas e parâmetros com o ⚖ de cada um. Lacunas em destaque.
- **Envelope 3D:** o volume máximo do lote, transparente, girável no celular, com o prédio proposto dentro e as cotas de cada recuo e afastamento.
- **Programa (HMV):** nº de unidades ou "máximo", área-alvo por apartamento, aptos por andar, nº de andares ou "máximo", garagem (térreo/subsolo), vagas por unidade.
- **Resultado:** implantação 2D, 3D, quadro de áreas, custo, VGV, margem, involutivo, sensibilidade. Botão "Abrir no simulador F&F".
- **Celular primeiro**, como o `obra.html` e o simulador.

## 9. Saídas

`estudo.json` (fonte da verdade) · relatório HTML/PDF no mesmo visual da AGEO (Terreno → Legal → Produto → Áreas → Custo → Receita → Retorno → Laudo → Lacunas → Fontes) · DXF da implantação para o arquiteto · planilha (.xlsx) com as premissas e o fluxo.

---

## 10. Fases

| Fase | Entrega | Pronto quando | Prazo estimado |
|---|---|---|---|
| **0. Fontes** | script de verificação rodado **no Brasil** (sua máquina); leis baixadas; 3–5 certidões de lotes reais juntadas | sabemos se o WMS devolve zona e geometria por ponto; temos os textos oficiais | 1 semana |
| **1. Base legal HMV + bombeiros + radar** | `zonas.yaml` (**todas as zonas**: onde HMV é permitida e com quais parâmetros, inclusive Barão Geraldo e APA), `regimes.yaml` (EHIS, EHIS-Cohab A/B, EHMP-Cohab), `vagas.yaml`, `outorga.yaml`, `excecoes.yaml`, `bombeiros.yaml` (A-2), `radar.yaml`; tela de revisão | todos os campos com trecho conferido e aprovados por você | 2–3 semanas |
| **2. Lote e zona** | mapa + clique → lote, zona e regras; desenho; DXF | os 3–5 lotes reais dão a mesma zona da certidão | 2 semanas |
| **3. Envelope 3D** | fatias por altura, recuos e afastamentos por face, teto da zona e de Viracopos, "quem manda"; 3D no celular | o envelope de um prédio aprovado em Campinas contém o prédio real, e as cotas batem com o projeto | 2 semanas |
| **4. Prédio HMV** | torre/lâmina, pavimento tipo, núcleo pelos bombeiros, garagem, outorga, quadro de áreas | um prédio aprovado em Campinas reproduzido com ±5% de área computável e o mesmo nº de unidades (candidato público: o EHIS-Cohab Tipo B de 2.974,75 m², 17 pavimentos e 108 unidades do TAC 2024.19.0008) | 3–4 semanas |
| **5. Economia** | custo (CUB/SINAPI), VGV, fluxo, TIR, involutivo, ponte com o simulador | os números de um estudo real batem com a planilha que você usa hoje | 2 semanas |
| **6. Documentos e laudo** | matrícula/certidão → dados e polígono; laudo; relatório PDF; DXF | relatório completo de um lote real em < 10 min | 2 semanas |
| **7. Expansão** | mercado (Censo, OSM, CAGED), cidades da RMC | conforme a necessidade | — |

**Atalho para ver algo cedo:** as Fases 1 a 3 podem começar com **um lote só** (o primeiro que você mandar) e uma zona só. Em ~3 semanas já dá para ver o envelope 3D desse lote no celular, antes de a base estar completa.

Cidades da RMC que valem a pena depois: Valinhos, Vinhedo, Indaiatuba, Paulínia, Sumaré, Hortolândia, Jaguariúna. Cada uma tem lei e GIS próprios. Algumas (Sumaré, por exemplo) publicam lotes em WMS. Outras só têm o mapa da lei em PDF, e aí é preciso vetorizar.

---

## 11. GitHub: o que existe para aproveitar

Da PexARQ não há nada público no GitHub (a busca por "pexarq" volta vazia).

**Referências de produto** (para estudar a ideia; ler a licença antes de reaproveitar qualquer código):

| Repositório | O que tem |
|---|---|
| `gustavojdp/PI5-SI-2025-T03` (fork: `nicolaskms/Consulta-ZoneamentoUrbano`) | **Campinas**: CEP → zona (shapefile da prefeitura + Shapely) → trechos da LC 208 (spaCy). Útil para conferir; extração por LLM com schema é bem melhor |
| `mirianniz-debug/LeiComplementar409` | geoportal de zoneamento de **Jaguariúna** (RMC), LC 409/2024 |
| `thaynarapeixoto/arquiteto-senior-br` | skill de pré-estudo de terrenos no Brasil: matriz de evidências lote × programa × lei |
| `lscecilio/skill-urbanismo-conformidade` | skill do Claude de conformidade urbanística (Uberlândia): Lei 6.766, TO/CA, recuos |
| `renatogcruz/potencial_construtivo` | otimização de potencial construtivo de lote urbano |
| `moeiz16/Groundwork-AR` | Toronto: lei → regras citadas, envelope 3D, busca de lotes (Python) |
| `dipakjad1993/ZoningIQ` | endereço → resposta citada (índices, recuos, aprovações) |
| `MisterClean/building-viz`, `ashish200729/bangkok-envelope` | visualizadores de envelope 3D |
| `yubathom/api-geosampa`, `geoinfo-smdu/*` | consumo do GeoSampa (SP), um bom padrão para portal municipal |

**Bibliotecas** (todas no PyPI, conferidas em 02/12/2026):

| Para quê | Biblioteca |
|---|---|
| Geometria, projeções | `shapely`, `geopandas`, `pyproj` |
| WMS/WFS da prefeitura | `owslib` |
| OpenStreetMap | `osmnx`, `overpy` |
| Dados oficiais do IBGE | `geobr` |
| Relevo | `rasterio` |
| Offset de polígonos | `pyclipper` |
| Otimização (vagas, arranjos) | `ortools` |
| PDF das leis e documentos | `pymupdf` |
| DXF / IFC | `ezdxf` / `ifcopenshell` |
| Relatório PDF / planilha | `weasyprint` / `openpyxl` |
| Claude | `anthropic` |
| Web | Leaflet (mapa com WMS), three.js (já usado no Leitor) |

---

## 12. Riscos e cuidados

- **Nada da PexARQ entra no nosso código:** nem código, nem o GeoJSON processado deles, nem as APIs. A análise serviu para entender o produto. Vamos direto às fontes públicas.
- **Uso educado de serviços públicos:** cache local de tudo, poucas requisições, User-Agent identificado; Nominatim a no máximo 1 req/s.
- **Portais de anúncios** proíbem raspagem: comparáveis por coleta manual ou assistida.
- **Lei muda:** versão por estudo, radar semanal e aviso quando a base muda (PLC 42/2026 e revisão do Código de Obras estão em curso agora, §5.5).
- **Interpretação:** onde a lei é ambígua (o "h" das fórmulas, por exemplo), o motor usa a leitura conservadora e registra a lacuna até alguém da prefeitura ou o arquiteto confirmar.
- **Responsabilidade técnica:** é triagem interna. Aprovação exige certidão/consulta prévia e projeto com arquiteto (CAU).
- **Repositório público:** o `kcagostinho/ageo` é público (tem GitHub Pages). Matrículas, IPTU, certidões, estudos de terreno e preços **não entram nele** (`.gitignore` já exclui `viabilidade/estudos/` e as saídas da Fase 0). Se a ferramenta for guardar estudos, melhor um repositório privado. LGPD vale para matrículas e dados de proprietários.
- **Bloqueio de IP estrangeiro:** a coleta roda no Brasil (sua máquina ou VPS).

---

## 13. Passo a passo para começar

**Você (esta semana):**

1. **Rodar o script da Fase 0 no seu computador** (precisa ser no Brasil). No Git Bash, na pasta do repositório:
   ```bash
   bash viabilidade/fase0/verificar_campinas.sh <lat> <lon> <código cartográfico>
   ```
   Ele testa o WMS/WFS da SEPLAN (zona, lote, macrozona, sobrezoneamento, Viracopos, APA), o Zoneamento On-Line e a Biblioteca Jurídica, e grava as respostas em `viabilidade/fase0/saida_<data>/` (fora do git). Anexe o `resumo.txt` e os arquivos com conteúdo no chat.
2. **Mandar 3 a 5 lotes de verdade**: código cartográfico (12 dígitos, no carnê do IPTU) ou lat/lon, e a **Ficha Informativa** (ou o print do Zoneamento On-Line) de cada um. De preferência em zonas diferentes (ZM2, ZM4, ZC), e **o terreno de esquina** que você já viu.
   - Para um deles, pedir à Cohab a **Certidão Informativa** (grátis, por e-mail, até 15 dias úteis): fecha as dúvidas do regime Cohab (lacunas C1–C7 de `parametros-campinas.md`).
3. **Mandar um prédio aprovado em Campinas** que sirva de gabarito (implantação, cortes e quadro de áreas do projeto aprovado). É contra ele que o envelope e o motor do prédio vão ser conferidos.
4. **Baixar os textos oficiais** na Biblioteca Jurídica: LC 208/2018 (consolidada, com as alterações), LC 189/2018, LC 207/2018, LC 550/2025, a lei da APA e a LC 9/2003. Do site do CBPMESP: Decreto 69.118/2024 e as ITs da tabela do §6.4.

**Eu (já posso começar, sem depender do Brasil):**

5. **Motor do envelope 3D** com as regras HMV do texto de 2018 (marcadas "a conferir"): lote → fatias por altura → sólido 3D no celular. Teste com o lote 30 × 50 m do §5.4.
6. **`zonas.yaml` HMV** das cinco zonas, com trecho e página, e a tela de revisão para você aprovar campo a campo. Quando chegar o texto consolidado, troco a fonte e o código aponta o que mudou.
7. **`radar.yaml`** com os itens do §5.5 e, se você quiser, uma tarefa semanal que busca na web o andamento do PLC 42/2026 e do Código de Obras.

**Depois do que você mandar:**

8. `camadas.yaml` e leitor de zona pelo clique no mapa (Fase 2), conferido contra as certidões.
9. `bombeiros.yaml` (A-2) e o núcleo do prédio (Fase 4), conferidos contra o prédio aprovado.

**Para eu rodar comandos no seu computador** (e não depender de você para cada coleta): o Remote Control mostra a pasta "KAIQUE" do computador "Kaique", mas ela não está disponível para sessões na nuvem. O motivo não é certo. As causas comuns são a pasta ficar dentro de uma pasta oculta logo abaixo da pasta do usuário, ou o app Claude do Windows precisar de atualização. Atualizar o app e escolher a pasta do repositório em Configurações → Claude Code → Remote Control pode resolver, mas pode ser que a tela não ofereça como adicionar pastas. Alternativa: uma VPS pequena em São Paulo.

**Se o WMS não devolver atributos:** pedido via e-SIC à SEPLURB do shapefile do zoneamento, dos lotes e da hierarquia viária.
