# Análise — PexARQ (pexarq.com)

> **O que é:** SaaS de estudo de viabilidade de terrenos para incorporadores, construtores e arquitetos. Você desenha o lote e ele devolve implantação, planta, 3D, vagas, custo de obra, VGV e um laudo pela lei do município.
>
> **Como foi levantado (02/12/2026):** página de vendas (`fundadorespexarq.com`), página do app (`pexarq.com`) e os **módulos JavaScript públicos** que qualquer navegador baixa ao abrir o app (272 módulos; 198 de produto lidos). Não entrei na área logada nem chamei as APIs deles. Tudo aqui é o que um visitante recebe.

Status: análise concluída · serve de base para [`plano-viabilidade-campinas.md`](plano-viabilidade-campinas.md)

---

## 1. Resumo

| | |
|---|---|
| **Promessa** | "O terreno entra, o empreendimento sai." Estudo completo em ~4 minutos, contra ~60 dias e R$ 1–5 mil no processo tradicional |
| **Tipologias** | Prédio residencial, MCMV/econômico, casas geminadas/sobrados, loteamento, condomínio, prédio comercial (salas e lojas), strip mall, unifamiliar, locação (inclusive short stay) |
| **Preço** | Plano Pro: R$ 597/mês (preço de fundador, 50 vagas, restavam 39) ou 12× R$ 397 no anual. Depois, R$ 1.997/mês. 3 dias grátis |
| **Cobertura** | 348 cidades configuradas, a maioria em SC, PR, RS e SP. Campinas está entre elas |
| **Idade** | Domínio com ~3 meses em jul/2026 (registro por volta de abr/2026). Produto novo, em evolução rápida |
| **Diferencial real** | Não é o 3D. É a **base de legislação estruturada por zona**, com a fonte legal de cada número, ligada a um motor geométrico determinístico |
| **IA** | Assistente "Oscar" com o Claude (Sonnet 5.5 / Opus 5.5) e cerca de 40 ferramentas que operam o estúdio. Também lê matrícula, IPTU, consulta prévia e pranchas, e emite laudo de conformidade |

---

## 2. O produto

### 2.1 Fluxo em quatro passos (da página de vendas)

1. **Desenhe o terreno.** Selecione o lote no mapa (camada de lotes da prefeitura; dá para somar lotes vizinhos), importe um arquivo com os dados do lote ou clique os vértices. Aceita polígono irregular.
2. **Defina o programa.** Pavimentos, garagem e lazer em sliders. Prédio ou geminado/sobrado.
3. **O PexARQ gera tudo.** Planta 2D, 3D, vagas e custo de obra, com recuos e zoneamento aplicados.
4. **Itere pelos sliders.** Mudou um parâmetro, custo e VGV recalculam na hora.

### 2.2 Capacidades anunciadas

| Capacidade | O que diz |
|---|---|
| Conexão com prefeituras | Zoneamento, lotes e mais, "puxados direto das bases municipais" |
| Polígono irregular | Recuos por face e rotação ótima da lâmina |
| Volumetria 3D real | Massa edificável navegável |
| Desenho automático de vagas | Bin-packing com rampa, circulação e cota PCD |
| Desenho automático de manchas | Implantação e silhueta dentro dos recuos |
| Render por IA | Imagens ajustadas por linguagem natural |
| Custo de obra + VGV ao vivo | Recalculam a cada ajuste |
| DWG, IFC e DXF | Importa o levantamento e exporta para CAD/BIM sem marca |
| IA com zoneamento | Aplica CA, gabarito, TO e recuos do município no lote |

### 2.3 O que o relatório traz (lista da página + títulos do módulo de exportação)

Terreno e croqui (frentes, recuos, área não edificável) · Documento do imóvel · Programa e empilhamento (pavimentos, torres, altura, pé-direito) · Recuos e afastamentos · Extensão encostada nas divisas · Implantação · Cômodos da unidade representativa · Vagas por tipo (PCD e idoso) · Prova da eficiência · Áreas computadas por pavimento e área equivalente · Movimento de terra · Orçamento de obra (bases, indiretas, breakdown) · Conformidade MCMV e financiamento do comprador · VGV e margem · Análise de sensibilidade (±10% em custo e preço) · Retorno e prazo do dinheiro · Cronograma · Fluxo de caixa mês a mês e por ano · Posição de caixa com e sem capital · Cenários de velocidade de vendas · Sócios da SPE · Negociação do lote e permuta · Cenários de retorno pelo preço do terreno · Potencial construtivo e outorga onerosa · Legal/urbanístico: parâmetros aplicados, instrumentos e contrapartidas · **Laudo pela lei** · Comparáveis de mercado e anúncios · Quem mora no raio · Hospedagens e aeroporto mais próximo · Fontes. Exporta PDF, e o modelo em DWG, IFC e DXF.

---

## 3. Como funciona por dentro

### 3.1 Stack

| Camada | Tecnologia |
|---|---|
| Front-end | SPA em React (Vite), instalável (PWA), roda quase tudo no navegador |
| Mapa | Google Maps JS (desenho, geometria, places) + camadas WMS/ArcGIS das prefeituras + tiles OpenFreeMap |
| 3D | three.js |
| Cálculo pesado | Web Workers (ex.: empacotamento de vagas) e um "solver remoto" |
| Back-end | Supabase (login, Postgres, Edge Functions): `city-data` (parâmetros por zona), `anthropic-proxy` (IA), `geo-proxy` (contorna CORS das prefeituras), `predios-regiao`, `analise-projeto-leitura`, `landing-chat` |
| IA | Claude via proxy: Sonnet 5.5 (padrão), Opus 5.5 (equipe), Sonnet 4.6 (quando força ferramenta). Servidor MCP para usar no Claude Desktop/Code |
| Relevo | Copernicus DEM 30 m e NASA SRTM (tiles públicos) |
| Entorno | Overpass API (OpenStreetMap) |

### 3.2 Base de cidades e camadas

Cada cidade tem centro, limites e uma lista de camadas: **948 WMS, 349 ArcGIS MapServer, 68 GeoJSON próprios, 40 imagens sobrepostas e 2 MVT**. A maior parte vem de GeoServer/ArcGIS das prefeituras ou de fornecedores de geoprocessamento municipal (Geomais, Geopixel, CTM Geo, Geo360…).

Quando a prefeitura não publica o zoneamento em GIS, eles **vetorizam o mapa do anexo da lei** e servem um GeoJSON próprio (ex.: eixos de centralidade de Valinhos, corredores de Sumaré, área de outorga de Holambra).

### 3.3 Motor de legislação: o coração

Cada zona de cada cidade vira um registro estruturado com **cerca de 60 campos**, e **cada campo carrega a fonte legal** (lei, artigo, anexo). Os grupos:

| Grupo | Campos (exemplos) |
|---|---|
| Potencial | CA básico, CA máximo, acréscimo por outorga, acréscimo por TDC, CA livre por lei, configurações do que não computa (sacada, rooftop, garagem) |
| Ocupação | TO, TO do embasamento, TO do subsolo, taxa permeável mínima, quota de terreno por UH, densidade |
| Altura | gabarito em pavimentos e em metros, altura livre por lei, altura do embasamento, altura e pavimentos na divisa, pavimentos extras por TDC, cumeeira |
| Recuos | frontal/lateral/fundos, do embasamento, com aberturas, por faixas de altura, fórmulas do tipo H/x com mínimo, base e degraus, regra entre blocos, sacada máxima |
| Vagas | por unidade, por m² privativo, por área da UH, por tipologia, por dormitório, conjunto habitacional, comercial por m², dispensas da cidade |
| Unidades | área mínima da UH, UH máximas por laje, HIS |
| Outorga | fórmula estruturada (R$/m², fator, fator social, % do CUB, valor do terreno), lote e testada mínimos para outorgar, excedentes cobrados em % do CUB |

Mecanismos que fazem a diferença:

- **Faixas por porte do lote** (`porAreaDoLote`): o parâmetro muda pela área, testada ou profundidade do lote. A primeira faixa tem de ser a mais restritiva.
- **Regras por via** (`porVia`): o parâmetro depende da largura ou da hierarquia da rua de frente, e o usuário escolhe a via de frente.
- **Validadores rígidos**: por exemplo, básico + outorga + TDC tem de fechar o CA máximo, ou o registro é recusado. Faixa sem fonte também é recusada.
- **Decisões do dono** (`vaziosPorDecisao`): onde a lei é omissa, a decisão é registrada com data e motivo (ex.: "decisão 3 do dono (13/11/2026): vaga proibida no afastamento frontal").
- **Correções de lei**: quando uma regra é corrigida depois que um estudo foi calculado, o estudo mostra uma faixa ⚖ com a frase, a data e o artigo.
- **Instrumentos e incentivos**: catálogo do que libera potencial (fruição pública, fachada ativa, quota ambiental de SP…) e do que falta cumprir para ter direito. Eles separam **compra de potencial** (outorga, TDC) de **incentivo**.

As tabelas ficam no servidor (função `city-data`, atrás de login). O app só baixa a cidade do estudo aberto.

### 3.4 Geração do produto

Os nomes dos módulos mostram as etapas do motor:

- **Lote:** contorno, frente da rua, esquina, cadastro pelo traço, conferência do contorno (auto-interseção, lados curtos).
- **Envelope e mancha:** recuos por face, rotação ótima da lâmina, "pente de fundo", "miolos cegos", ocupação do pódio, otimizador de lote pequeno.
- **Planta:** grade modular, mix de tipologias, planta do bloco, ambientes com raio mínimo (régua de "dá para viver aqui?" baseada na NBR 15575), validação do layout, qualidade dos cômodos.
- **Núcleo:** escada e elevadores dimensionados pela norma, com um botão "⚖ por quê?" que explica cada decisão com o item da norma.
- **Garagem:** empacotamento de vagas (*island packer*), rampa, circulação, vagas presas, cota PCD/idoso, piso da garagem.
- **Lazer e térreo:** lazer no embasamento, lojas no térreo (fachada ativa), catálogo de strip mall.
- **Horizontal:** catálogo de geminados e unifamiliares, loteamento, condomínio.
- **"Melhor resultado":** testa cenários (pavimentos, torres, garagem, mix) e aplica o vencedor.

### 3.5 Normas técnicas aplicadas

| Norma | Uso no motor |
|---|---|
| NBR 9077 + IT-11/2025 (CBPMESP) + Dec. Estadual SP 69.118/2024 | Tipo e largura de escada, 2ª escada acima de certa altura, antecâmara, duas saídas por área do andar |
| IN 009 CBMSC | O mesmo para Santa Catarina (a regra muda por UF) |
| NBR 5665 | Tráfego de elevadores: moradores, população a transportar em 5 minutos, capacidade da cabine |
| NBR 9050 + Dec. federal 9.451/2018 + Estatuto do Idoso | Vagas PCD (≥ 2%) e idoso (≥ 5%), rampas até 8,33%, piso tátil |
| NBR 12721 | Área equivalente (privativa, comum e garagem com coeficientes) × CUB |
| NBR 15575 | Raio mínimo dos cômodos; parede de geminação acústica (parte 4) |
| NBR 16416 | Pisos permeáveis na taxa de permeabilidade |
| NBR 16537 | Piso tátil (na análise de projeto) |
| COMAER/DECEA | Teto aeronáutico: superfícies de proteção dos aeroportos em volta do lote |
| Portaria MCID 725/2023 | Especificações do MCMV |
| LC 214/2025 (IBS/CBS) | Já aparece nas premissas tributárias (reforma tributária) |

### 3.6 Custo, VGV e financeiro

- **Obra** = área equivalente (NBR 12721) × CUB do padrão escolhido (o do Sinduscon do mês é tratado como **suposição**, e o usuário pode digitar o vigente) + piscina, deck, paisagismo, muros, terraplenagem pelo relevo, projetos, taxas, INSS da obra e contingência.
- **Indiretas** (padrões da tela de exemplo): verba comercial 6%, marketing 1%, impostos 4% (RET), lote ou permuta.
- **Receita**: VGV = área privativa × preço por m², com tabela de vendas e mix por tipologia.
- **Indicadores**: margem sobre VGV, custo por m², sensibilidade ±10%, fluxo de caixa mensal, TIR/prazo, posição de caixa com e sem capital, cenários de velocidade de vendas, sócios da SPE, vender × alugar.
- Exemplo da tela: custo R$ 108,9 mi, VGV R$ 162,0 mi (12.591 m² privativos × R$ 12.000/m²), margem 32,8%, lote em permuta = 22,3% do custo.

### 3.7 Mercado e entorno

| Bloco | Fonte provável |
|---|---|
| Entorno a pé (escola, saúde, mercado, praça, transporte) | OpenStreetMap via Overpass |
| Quem mora no raio | Censo 2022 do IBGE por setor censitário |
| Emprego da cidade | Novo CAGED (MTE) |
| Hotéis e aeroporto | Cadastros públicos (meios de hospedagem, voos regulares) |
| Comparáveis e anúncios | **Base estática por cidade**, coletada antes e embutida no app (um arquivo por cidade) |
| Prédios da região | Função própria no servidor |

### 3.8 IA ("Oscar")

**Ferramentas de extração (leem documentos):**

- `extract_property_data`: matrícula, IPTU, escritura, certidão de inteiro teor, contrato, planta topográfica, croqui.
- `extract_consulta_previa`: certidão de diretrizes / consulta prévia do lote.
- `extract_zone_params`: parâmetros da zona a partir do "relatório urbanístico" (o texto da lei da cidade).
- `extract_floor_plan`: contorno do pavimento-tipo, das unidades e dos ambientes a partir de uma prancha.

**Ferramentas que operam o estúdio:** `set_params`, `set_terrain_polygon`, `set_garage_floors`, `aplicar_cenario_melhor_resultado`, `escolher_via_de_frente`, `dimensionar_rampa`, `otimizar_escada_para_programa`, `ver_dispensas_de_vagas`, `mostrar_teto_aeronautico`, `entorno_do_terreno`, `mercado_da_cidade`, `correcoes_de_lei`, `get_conceito`, `buscar_tutorial`, `registrar_melhoria`…

**Laudo de conformidade:** as regras do prompt são um bom modelo do que fazer:

1. Os números do estudo vêm **só** do resumo determinístico, copiados literalmente. A IA nunca recalcula.
2. Os vereditos determinísticos são a base. A IA só acrescenta a fonte legal.
3. A consulta prévia do lote **prevalece** sobre o texto geral da lei.
4. Busca na web (no máximo 5) só para vigência e alterações recentes, sempre com a URL.
5. Busca e relatório divergem: status "atenção", as duas versões, e **a IA não decide qual vale**.
6. Classificação: conforme · atenção · fragilidade · não verificável.
7. Incentivo nunca vira "conforme" antes da contrapartida entregue.

**Análise de projeto:** lê o projeto protocolado e confere contra o checklist da prefeitura (piso tátil, materiais do passeio, hidrossanitário, cotas…), no tom de "a analista vai cobrar isso".

### 3.9 Outras peças

Compartilhamento por link, **parecer verificável** (página que confere a autenticidade por hash), equipes e atividade, pastas de estudos, central de tutoriais, pedidos de cidade nova, programa de parceiros e CRM interno (fora do nosso escopo).

---

## 4. Campinas dentro da PexARQ

A configuração de Campinas usa o **WMS público da prefeitura** (MapServer da SEPLAN em `cache-wms2.campinas.sp.gov.br`, mapa `wms_zoneamento.map`), mais um GeoJSON próprio de zoneamento:

| Camada | Nome no WMS | Base legal indicada |
|---|---|---|
| Zoneamento (padrão) | `lpous2018_zoneamento_pids_lc_550` | LC 208/2018 + PIDS LC 550/2025 |
| Sobrezoneamento S1–S6 | `mzdo2018_sobrezoneamento` | LC 207/2018 |
| Zoneamento da APA | `apa2020_zoneamento` | LC 295/2020 (conferir número) |
| Macrozoneamento | `pd2018_macrozoneamento` | Plano Diretor 2018 (LC 189/2018) |
| Restrições aeroportuárias | `restricoes_aeroportuarias` | Viracopos |
| Lotes (propriedades) | `propriedades` | Cadastro |

Não dá para saber, sem entrar, quão completa é a tabela de parâmetros de Campinas deles. O ponto central é que **as fontes geográficas que eles usam são públicas**. Dá para ir direto nelas.

---

## 5. O que vale copiar (a ideia, não o código)

1. **Lei como dado estruturado, com fonte por campo.** É o que dá confiança ao número.
2. **Motor determinístico + IA só para ler documentos e narrar.** O mesmo princípio do nosso Leitor de projetos.
3. **Faixas por porte do lote e regras por via** como estruturas de primeira classe. Em Campinas isso é decisivo (densidade por faixa de área do lote na HMH, permissões por hierarquia viária na ZR).
4. **Decisões registradas** onde a lei é omissa, com data e motivo.
5. **Validadores** que recusam tabela incoerente.
6. **"⚖ por quê?"** em cada número: explica pela norma e pelo artigo.
7. **Laudo com quatro status** e a regra "consulta do lote prevalece; divergência não se resolve sozinha".
8. **Correção de lei com aviso nos estudos antigos** (versão da lei por estudo).
9. **Relatório único** juntando arquitetura, urbanismo e finanças.

## 6. Pontos fracos e de atenção

- **Largura × profundidade.** 348 cidades com um time pequeno: a profundidade varia muito. Para Campinas, uma base nossa, revisada campo a campo, tende a ser melhor.
- **Muita "decisão do dono"** onde a lei é omissa. Funciona, mas é opinião, não lei.
- **CUB "suposto"** e comparáveis estáticos: os números de custo e VGV são tão bons quanto as premissas.
- **Legislação em mudança.** Em Campinas, o PLC 42/2026 (CA básico = 1 e nova fórmula de outorga) foi aprovado e depois substituído por um novo projeto em 17/11/2026. O Código de Obras (LC 9/2003) está em revisão. Qualquer base precisa de versão e vigência.
- **Não substitui** consulta prévia, certidão de uso do solo, Sanasa, CPFL e bombeiros. Também não substitui o arquiteto: estudo de massa é atribuição profissional (Lei 12.378/2010).
- **Dependência de terceiros:** Google Maps, Supabase, proxy de IA e WMS das prefeituras, que mudam sem aviso.

---

## Apêndice — módulos por área (nomes públicos dos arquivos)

| Área | Módulos |
|---|---|
| Lei e zona | `cities`, `cityBoundaries`, `activeCityPolicy`, `structuredZoneParams`, `zonaTabela`, `faixasPorPorte`, `compliance`, `cuiabaZona`, `CidadePropriaPage` |
| Lote | `MapTerrain`, `MapaPage`, `contorno`, `frenteDaRua`, `registroPeloTraco`, `latLngToMeters`, `projection`, `conferirMatricula` |
| Implantação | `implantacao`, `encaixe`, `penteDeFundo`, `miolosCegos`, `podiumOcupacao`, `smallLotOptimizer`, `minDimension` |
| Planta | `moduleGridLayout`, `plantaDoBloco`, `floorPlanTemplate`, `mix`, `programaExato`, `privativaColocada`, `ambientes`, `roomQualityMetrics`, `validateLayout` |
| Núcleo | `escada`, `prumadaDoPatio`, `redeCirculacao`, `pavimentosPorTorre`, `nucleoCaixaDoEstudo` |
| Garagem | `vagasWorkerClient`, `islandPacker`, `reservedSpots`, `reservedFinalize`, `fixasNoPisoDaLinha` |
| Térreo e lazer | `lazerEmbasamento`, `lazerEmbFilter`, `groundCommercial`, `stripMallCatalog`, `shopFilters` |
| Horizontal | `geminadoCatalog`, `unifamiliarCatalog`, `aneis` |
| Economia | `budget`, `tabelaVendas`, `rentFlow`, `studyScenarios`, `CenariosPanel`, `cenariosComparacao`, `pricingOptions` |
| Mercado | `comparables`, `prediosRegiao`, `PrediosPage`, `regiao` |
| CAD/BIM | `dxfImporter`, `dxfPlanImporter`, `dxfPlantaLeitor`, `pavimentoTipoDxf`, `arquivoCad`, `importarPavimentoPdf`, `importedFloorPlan` |
| IA | `AiChat`, `aiChatService`, `anthropicProxy`, `arquimedesTools`, `ferramentasDoClaude`, `floorPlanAiExtractor`, `renderizar`, `aiRenderHistoryService`, `McpFerramentasHost`, `ConectarClaude`, `oscarConceitos` |
| Saída | `reportExport`, `ExportMenu`, `htmlParaCompartilhar`, `CompartilhadoPage`, `VerificarParecerPage`, `pareceresService`, `AnaliseProjetoPage` |
