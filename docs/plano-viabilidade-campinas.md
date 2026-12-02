# Plano — Viabilidade de terrenos em Campinas (uso interno AGEO)

> **Objetivo:** uma ferramenta interna, só nossa, que faça para Campinas o que a PexARQ faz para 348 cidades. Recebe o lote (clique no mapa, desenho, DXF ou matrícula) e responde o que dá para construir: tipologia permitida, quantas unidades, quantos pavimentos, recuos, testada, vagas, áreas, custo, VGV e retorno. Cada número traz a lei ou a norma de onde saiu. No fim, o resultado abre o simulador F&F (`index.html`) já preenchido.
>
> Base: [`analise-pexarq.md`](analise-pexarq.md). Reaproveita o Leitor de projetos (branch `claude/personal-projects-reader-program-p92yw5`: `cub.py`, `sinapi.py`, `vagas.py`, three.js, `obra.html`).

Status: rascunho de planejamento · 02/12/2026

---

## 1. Escopo: o que a PexARQ faz × o que vamos fazer

| PexARQ | Nossa versão | Fase |
|---|---|---|
| Base de lei estruturada por zona, com fonte por campo | **Campinas a fundo** (LC 189/2018, LC 208/2018 e alterações, Código de Obras), revisada campo a campo por você | 1 |
| Clicar no lote no mapa | Mapa com as camadas WMS oficiais de Campinas (zoneamento, macrozona, sobrezoneamento, APA, Viracopos, lotes) | 2 |
| Desenhar ou importar o terreno | Desenho, DXF do topógrafo e **matrícula → polígono** (rumos e distâncias, com conferência do fechamento) | 2 / 5 |
| Envelope legal, recuos por face | O mesmo: recuos por face, esquina, gabarito, TO, permeabilidade | 3 |
| Geminado/sobrado | **Prioridade 1** (HMH): é o nosso produto | 3 |
| Prédio (lâmina, núcleo, garagem) | HMV: depois do HMH | 6 |
| Loteamento e condomínio | Depois | 7 |
| Vagas com rampa e cota PCD | Reaproveita `vagas.py` do Leitor + regras do Anexo V da LC 208 | 3 / 6 |
| Custo (NBR 12721 × CUB) | Reaproveita `cub.py` e `sinapi.py` | 4 |
| VGV, margem, fluxo, sensibilidade | Mesmo modelo, ligado ao simulador F&F | 4 |
| Laudo pela lei (IA) | Mesmo desenho: código decide, Claude cita e confere vigência | 5 |
| Ler matrícula, IPTU, consulta prévia | Claude lê o PDF e devolve JSON com página de origem | 5 |
| Entorno, Censo, emprego | OSM + Censo 2022 + CAGED | 7 |
| 3D navegável | three.js (já temos cena, materiais e luz do Tour 3D) | 3 |
| Render por IA | **Fora do escopo.** O render do three.js já resolve para uso interno | — |
| DWG/DXF/IFC | DXF (`ezdxf`) na fase 5; IFC opcional | 5 |
| Assistente "Oscar" | **O próprio Claude Code** operando nossos scripts. Um servidor MCP só se fizer falta | — |
| 348 cidades | Campinas primeiro. Cidades da RMC uma a uma, se valer a pena | 7+ |

---

## 2. Princípios (os mesmos do Leitor, mais três)

1. **O código mede e calcula, a IA lê e explica.** Nenhum número sai da IA.
2. **Todo número tem fonte:** lei + artigo + trecho literal + página, ou norma + item, ou premissa aprovada por você.
3. **Nada é suposto em silêncio.** Lei omissa vira **lacuna**. Você decide e a decisão fica registrada, com data e motivo.
4. **A lei tem versão.** Cada estudo guarda a versão da base legal com que foi calculado. Quando a base muda, o estudo antigo avisa o que mudou.
5. **A consulta do lote prevalece.** Certidão de uso do solo ou consulta prévia do lote > texto geral da lei > nossa interpretação.
6. **Começar pequeno:** uma zona, uma tipologia (HMH em ZM1/ZM2), conferida contra 3 a 5 lotes reais com certidão.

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
  ┌───────▼────────┐   recuos por face, gabarito, TO, TP, densidade, CA
  │ 3. Envelope    │   (código)
  └───────┬────────┘
  ┌───────▼────────┐   HMH: casas/sobrados, acessos, vagas
  │ 4. Produto     │   HMV: lâmina, núcleo, garagem   (código, otimizador)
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

**Onde roda:** motor em Python (Shapely, reuso do Leitor, fácil de testar e de o Claude Code operar), servido por um servidor local pequeno (FastAPI). A interface é um HTML estático, sem build, no estilo do `obra.html`, que chama o servidor a cada slider (~100 ms por recálculo). Depois, se quiser, vai para uma VPS **no Brasil** com senha: isso também resolve o bloqueio de IP estrangeiro dos servidores da prefeitura (§4.4).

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
  viabilidade/
    lote.py  zona.py  regras.py  envelope.py  areas.py
    produto/hmh.py  produto/hmv.py
    economia.py  involutivo.py  mercado.py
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
| Lei 6.031/1988 e Lei 9.199/1996 (Barão Geraldo) | herança do CA básico pela LC 208 | CA básico |
| Exceções por loteamento (Taquaral, Sítios Alto da Nova Campinas, Gramado, Ciatec…) | só horizontal, só HU, anuência do gestor… | `excecoes.yaml` |

**Estadual (SP):** Decreto 69.118/2024 e Instruções Técnicas do Corpo de Bombeiros (IT-11: saídas de emergência) · Graprohab (loteamentos e condomínios) · CETESB · SP Águas (antigo DAEE: travessias e APP) · Código Sanitário (Dec. 12.342/1978; conferir o que ainda se aplica).

**Federal:** Estatuto da Cidade (Lei 10.257/2001) · Lei 6.766/1979 (parcelamento; faixa não edificável) · Lei 13.465/2017 (condomínio de lotes, direito de laje) · Lei 4.591/1964 (incorporação) · Lei 10.931/2004 (patrimônio de afetação e RET) · **LC 214/2025 (IBS/CBS)**, cuja transição mexe no RET a partir de 2027 · Código Florestal (Lei 12.651/2012) e Lei 14.285/2021 (APP urbana) · MCMV (Lei 14.620/2023 e portarias do MCID) · Decreto 9.451/2018 (unidades adaptáveis) · LBI (Lei 13.146/2015) e Estatuto do Idoso (vagas) · DECEA/COMAER (plano de zona de proteção de Viracopos) · Lei 12.378/2010 (atribuição do arquiteto).

**Normas técnicas (ABNT):**

| NBR | Para quê |
|---|---|
| 9050 | acessibilidade: vagas PCD, rampas, rotas |
| 9077 | saídas de emergência (com a IT-11 de SP) |
| 5665 | tráfego de elevadores (HMV) |
| 12721 | áreas reais e equivalentes, base do custo pelo CUB |
| 15575 | desempenho (parede de geminação: parte 4) |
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
  ZM1:
    nome: Zona Mista 1
    ca_min: {valor: 0.25, fonte: {norma: LC 208/2018, dispositivo: "art. __, II, a",
             trecho: "o CA min será equivalente a 0,25", pagina: 27}}
    ca_max: {valor: 1.0, fonte: {...}}
    tipologias: {valor: [HU, HMH, HMV, CSEI, HCSEI], fonte: {...}}
    HMH:
      lote_area_m2: {min: 200, max: 32400, fonte: {...}}
      testada_min_m: {valor: 8, fonte: {...}}
      densidade_uh_ha:              # faixas por área do lote
        faixas:
          - {ate_m2: 3000, min: 20, max: 100}
          - {ate_m2: 5000, min: 20, max: 80}
          - {acima_m2: 5000, min: 20, max: 50}
        fonte: {...}
      unidade_sobreposta: {valor: "1, se lote ≤ 5.000 m² e respeitado o nº máx. de pavimentos", fonte: {...}}
      afastamentos: {...}           # por faixa de área do lote
lacunas:
  - id: L01
    pergunta: "Densidade dá número fracionário de UH: arredonda para baixo?"
    decisao: "para baixo (conservador) até confirmar com a SEPLURB"
    data: 2026-12-xx
```

Os números acima são do **texto original da LC 208/2018** (cópia de maio/2025). Entram na base só depois de conferidos com o texto consolidado e as alterações.

### 5.2 Como preencher (uma vez por versão da lei)

1. **Baixar** os textos oficiais (PDF) e converter para texto com página (PyMuPDF).
2. **Extrair com o Claude** (`claude-opus-5-5`, saída estruturada num schema estrito), zona por zona e tipologia por tipologia. Cada campo volta com `dispositivo`, `trecho` e `pagina`. Texto da lei em cache, então a 2ª chamada em diante paga ~5% do preço da entrada.
3. **Conferência por código:** o `trecho` tem de existir no texto (normalizado). Se não existir, o campo é recusado. Os validadores conferem coerência: CA mín ≤ básico ≤ máx, faixas em ordem, e a faixa padrão é a mais restritiva.
4. **Revisão por você**, numa tela que mostra campo, valor e trecho lado a lado. Só o que você aprova entra na base.
5. **Testes com lotes reais:** 3 a 5 certidões ou consultas reais (inclusive o terreno do Reserva Paulicéia) viram casos de teste com resultado esperado.

### 5.3 Exemplo do que o motor faz (HMH, ZM1, lote 10 × 25 m)

| Passo | Resultado | Fonte |
|---|---|---|
| Zona do lote | ZM1 | WMS `lpous2018_…` ou Zoneamento On-Line |
| HMH é permitida? | sim | LC 208, Permissões de Ocupação (ZM1: HU, HMH, HMV, CSEI, HCSEI) |
| Lote ≥ 200 m² e testada ≥ 8 m? | 250 m², 10 m: ok | LC 208, parâmetros da HMH |
| Densidade máx. (lote ≤ 3.000 m²) | 100 UH/ha × 0,025 ha = **2,5 UH** → **lacuna L01** (arredondamento) → 2 UH | LC 208, HMH, III, b, 1 |
| Potencial | CA máx 1,0 → até 250 m² computáveis. Outorga não se aplica | LC 208, ZM1 |
| Unidade sobreposta | admitida 1, se o nº de pavimentos permitir | LC 208, HMH, III, b, 4 |
| Envelope | recuos e afastamentos da HMH pela faixa do lote → polígono edificável | LC 208, HMH, IV |
| Produto | 2 sobrados de até ~125 m² computáveis + vagas (Anexo V) | motor |

---

## 6. Motor de cálculo

### 6.1 Lote

- Polígono em metros (projeção UTM 23S, SIRGAS 2000), arestas marcadas como **frente**, **lateral** ou **fundo**. Em esquina, duas frentes e a concordância dos recuos (`rR = rA − (R1 + R2)/2`, LC 208).
- Medidas: área, testada (por frente e somada), profundidade média, ângulos.
- **Matrícula → polígono:** o Claude lê o memorial (rumos/azimutes e distâncias, confrontantes) e o código fecha o polígono. Erro de fechamento acima da tolerância vira lacuna. Área calculada × área da matrícula, como no Leitor (área medida × rótulo).

### 6.2 Envelope legal

- **Recuo por face = semiplano:** cada aresta é deslocada para dentro pela sua distância. Edificável = lote ∩ todos os semiplanos (Shapely). Funciona em polígono irregular.
- **Altura:** gabarito como definido na LC 208 (do ponto mais alto ao piso mais baixo) e teto de Viracopos. Recuos que crescem com a altura viram um envelope por pavimento.
- **TO, TP, CA, densidade** fecham o volume e o número de unidades. O resultado é o **menor dos limites**, e o relatório diz qual deles manda.

### 6.3 Produtos

**HMH, casas geminadas e sobrados (Fase 3):**
- Arranjos: casas lado a lado na testada, ou em fita perpendicular com acesso lateral (corredor ou viela interna).
- Número de unidades = mín(densidade, geometria, vagas, área mínima desejada).
- Parede de geminação (NBR 15575-4), vagas por unidade, área permeável, lazer opcional.
- Saída: implantação 2D (SVG), 3D (three.js), quadro de áreas.

**HMV, prédio (Fase 6):** lâmina com rotação ótima dentro do envelope, núcleo (escada pela IT-11 e NBR 9077, elevadores pela NBR 5665 e pelo Código de Obras), garagem (térreo/subsolo, rampa, `vagas.py`), pódio e lazer, outorga onerosa pela fórmula vigente ou proposta.

**Loteamento e condomínio (Fase 7):** Lei 6.766, LC 208 (quadras, áreas públicas, vias, Anexo I), Graprohab.

### 6.4 Regras transversais

- **Vagas:** Anexo V da LC 208 (quantidade, acesso, acumulação antes da guarita, faixa de desaceleração) + Código de Obras (dimensões) + NBR 9050 (PCD) + idoso (5%).
- **Incêndio:** IT-11 e Decreto 69.118/2024 para o tipo de escada e as saídas (HMV).
- **Acessibilidade:** Decreto 9.451/2018 (unidades adaptáveis) e NBR 9050.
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

- **Mapa** (Leaflet, que lê WMS nativamente): base OSM, foto aérea, camadas de Campinas com liga/desliga, clique no lote (zona + código cartográfico), soma de lotes vizinhos, desenho de vértices.
- **Painel da zona:** zona, macrozona, sobreposições, tipologias permitidas e parâmetros com o ⚖ de cada um. Lacunas em destaque.
- **Programa:** tipologia (HMH/HMV), nº de unidades ou "máximo", pavimentos, área-alvo por unidade, vagas.
- **Resultado:** implantação 2D, 3D, quadro de áreas, custo, VGV, margem, involutivo, sensibilidade. Botão "Abrir no simulador F&F".
- **Celular primeiro**, como o `obra.html` e o simulador.

## 9. Saídas

`estudo.json` (fonte da verdade) · relatório HTML/PDF no mesmo visual da AGEO (Terreno → Legal → Produto → Áreas → Custo → Receita → Retorno → Laudo → Lacunas → Fontes) · DXF da implantação para o arquiteto · planilha (.xlsx) com as premissas e o fluxo.

---

## 10. Fases

| Fase | Entrega | Pronto quando | Prazo estimado |
|---|---|---|---|
| **0. Fontes** | script de verificação rodado **da sua máquina**; leis baixadas; 3–5 certidões de lotes reais juntadas | sabemos se o WMS devolve zona e geometria por ponto; temos os textos oficiais | 1 semana |
| **1. Base legal** | `zonas.yaml` (ZR, ZM1, ZM2, ZM4, ZC2, ZC4) para HU/HMH/HMV, `vagas.yaml`, `outorga.yaml`, `excecoes.yaml`; tela de revisão | todos os campos com trecho conferido e aprovados por você | 2–3 semanas |
| **2. Lote e zona** | mapa + clique → lote, zona e regras; desenho; DXF | os 3–5 lotes reais dão a mesma zona da certidão | 2 semanas |
| **3. Motor HMH** | envelope + geminados/sobrados + vagas + 2D/3D + áreas | o Reserva Paulicéia e mais 2 lotes conferem com o que o arquiteto aprovou | 3 semanas |
| **4. Economia** | custo (CUB/SINAPI), VGV, fluxo, TIR, involutivo, ponte com o simulador | os números do Reserva Paulicéia batem com a planilha atual | 2 semanas |
| **5. Documentos e laudo** | matrícula/certidão → dados e polígono; laudo; relatório PDF; DXF | relatório completo de um lote real em < 10 min | 2 semanas |
| **6. HMV** | prédio: lâmina, núcleo, garagem, outorga | um prédio aprovado em Campinas reproduzido com ±5% de área | 3–4 semanas |
| **7. Expansão** | mercado (Censo, OSM, CAGED), loteamento/condomínio, cidades da RMC | conforme a necessidade | — |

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
- **Lei muda:** versão por estudo e aviso quando a base muda (PLC 42/2026 e revisão do Código de Obras estão em curso agora).
- **Responsabilidade técnica:** é triagem interna. Aprovação exige certidão/consulta prévia e projeto com arquiteto (CAU).
- **Dados pessoais (LGPD):** matrículas e IPTU ficam em `estudos/<nome>/documentos/`, **fora do git**.
- **Bloqueio de IP estrangeiro:** a coleta roda no Brasil (sua máquina ou VPS).

---

## 13. Próximos passos (Fase 0)

1. **Rodar da sua máquina** (Windows: Git Bash ou PowerShell com `curl`):
   ```bash
   W='https://cache-wms2.campinas.sp.gov.br/cgi-bin/mapserv/?map=/srv/www/sistemas-seplan/wms2.campinas.sp.gov.br/html/map_files/wms_zoneamento.map'
   # 1) Quais camadas e formatos existem
   curl -s "$W&SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0" -o wms_caps.xml
   curl -s "$W&SERVICE=WFS&REQUEST=GetCapabilities" -o wfs_caps.xml
   # 2) Zona num ponto (lat/lon do terreno; WMS 1.3.0 em EPSG:4326 usa lat,lon)
   LAT=-22.9056; LON=-47.0608; D=0.0005
   BBOX=$(awk -v a=$LAT -v o=$LON -v d=$D 'BEGIN{printf "%.6f,%.6f,%.6f,%.6f", a-d, o-d, a+d, o+d}')
   curl -s "$W&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=lpous2018_zoneamento_pids_lc_550&QUERY_LAYERS=lpous2018_zoneamento_pids_lc_550&CRS=EPSG:4326&BBOX=$BBOX&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=text/plain"
   # (testar também INFO_FORMAT=application/vnd.ogc.gml e a camada "propriedades")
   # 3) Consulta oficial de um lote (código cartográfico de 12 dígitos do IPTU)
   curl -s "https://zoneamento.campinas.sp.gov.br/novo_zoneamento/zoneamento_novo_detalhe.php?cod_cartografico=XXXXXXXXXXXX" -o lote.html
   ```
   Mande os arquivos gerados que eu monto o `camadas.yaml` e o leitor de zona.
2. **Baixar as leis** na Biblioteca Jurídica e no Diário Oficial: LC 189/2018, LC 208/2018 (consolidada), LC 207/2018, LC 550/2025, a da APA e a LC 9/2003. Acompanhar o PLC 42/2026.
3. **Juntar 3–5 certidões ou consultas** de lotes que conhecemos, a começar pelo terreno do Reserva Paulicéia.
4. **Decidir onde roda:** sua máquina (mais simples) ou uma VPS em São Paulo (acessível pelo celular e resolve o bloqueio de IP).
5. **Se o WMS não devolver atributos:** pedido via e-SIC à SEPLURB do shapefile do zoneamento, dos lotes e da hierarquia viária.
