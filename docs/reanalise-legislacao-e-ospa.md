# Reanálise da lei de Campinas e da Cohab + o que aprender com a OSPA place

> Segunda leitura de toda a base legal, agora com os **textos oficiais** (PDFs da Câmara Municipal), para afunilar o projeto antes dos testes. Diz **o que muda no motor**, **o que acrescentar** (em ordem de prioridade) e **como testar**. Complementa [`parametros-campinas.md`](parametros-campinas.md) (o mapa das regras) e [`plano-viabilidade-campinas.md`](plano-viabilidade-campinas.md) (o plano).
>
> Status: planejamento · 02/12/2026 · nada foi construído a partir deste documento ainda.

---

## 0. Resumo: o que esta releitura mudou

1. **Faltava uma lei inteira no envelope: o Código de Obras.** A LC 9/2003 cria duas distâncias que crescem com o número de andares:
   - a **faixa de arejamento "A"**, em volta do prédio;
   - o **espaço de insolação "I"**, na frente das janelas de quartos e sala.

   Num prédio de 17 andares, "I" chega a **9,3 m**. É mais que os 3 m de afastamento da LC 208 e da Cohab. Isso decide **para onde as janelas podem dar** e pode limitar a torre (§2.1).
2. **A LC 465/2024 tirou do CA quase toda a área comum:** escadas, elevadores, antecâmaras, corredores dos andares, depósitos e lazer até 5%. A área computável fica perto da área privativa. Com isso, **cabem mais apartamentos pelo CA** do que o rascunho do motor calculava (§2.2).
3. **A lei da outorga está mudando agora.** O **PLC 98/2026** foi protocolado em 17/11/2026, depois do veto total ao PLC 42. Ele:
   - fixa o **CA básico em 1** em toda a cidade;
   - troca o fator da outorga por **fator da região + fator da zona** (de 0,075 a 0,25, contra ~0,4 hoje);
   - sobe as **densidades máximas** (ZM2: de 440 para **600 UH/ha**).

   O motor precisa rodar **os dois cenários lado a lado** (§2.3).
4. **EHIS, pela lei, é renda de Faixa 1 e 2 do MCMV.** A isenção de outorga do Plano Diretor pede **5% a 30% das unidades na Faixa 1**. O Tipo B da Cohab (3 a 6 salários mínimos) fica **parte dentro, parte fora** dessa definição. A EHMP-Cohab paga outorga (§2.4).
5. **Há custos e incentivos novos que entram na conta:**
   - **contribuição social** de 0,5% a 0,8% do CUB × área construída, para prédios até 200 unidades (LC 560/2025);
   - **EIV obrigatório acima de 200 unidades** (120 em gleba);
   - **isenções de ISS, ITBI e taxas** para quem vende a famílias de até 6 salários mínimos cadastradas na Cohab ou SEHAB (Lei 13.580/2009) (§2.5–2.6).
6. **A OSPA place calcula o VGV de um jeito simples:**
   - área privativa × preço de venda por m², com o preço tirado de uma camada com **todos os lançamentos da cidade**;
   - custo de obra pelo **CUB regional**;
   - projetos, marketing, corretagem e impostos como **percentuais fixos do VGV**.

   Para o nosso produto econômico, o preço precisa de um **teto: o do programa habitacional** (§1.3).
7. **Montar um lote juntando lotes menores (remembramento)** é viável e barato de fazer no nosso software. Mas o lote resultante vira **lote novo** para a lei: perde a tolerância de "lote anterior a 2018" e passa a cumprir as regras atuais (§2.9).

---

## 1. OSPA place: o que é, o que faz e o que aproveitar

### 1.1 O que é

A **OSPA** é um grupo de Porto Alegre, fundado em 2005 como escritório de arquitetura. Hoje tem quatro frentes: arquitetura, a plataforma **Place**, a OSPA Capital (liga empreendimentos a investidores) e um braço de ensino.

A Place existe em duas formas:

| Forma | Para quem | Cidades (públicas) |
|---|---|---|
| **Sistema de terrenos por assinatura** (app.ospa.place) | incorporadores, corretores, arquitetos | **São Paulo, Porto Alegre e Recife**. Convênio com o CRECI-SP dá 10% de desconto. Teste grátis de 15 dias |
| **"Gêmeo Digital Urbano" das prefeituras** (consulta pública e gratuita) | cidadãos e profissionais | Itajaí 360 (SC, jul/2026), Massayó 360 (Maceió), Xangri-Lá (RS), Rio Verde (GO), Mapa Empreende BH (MG) |

O material de divulgação diz que a Place foi validada por mais de 20 mil usuários, entre eles Gafisa, Tecnisa e Plaenge.

### 1.2 O que se vê nas telas (pelo que está publicado)

Ninguém publicou a tela inteira. O fluxo abaixo foi montado com o convênio do CRECI-SP, o guia de viabilidade que a Place fez com a Sienge e as notícias de Itajaí e Maceió:

1. **Mapa da cidade com camadas:**
   - zoneamento e regras do plano diretor;
   - parcelamento (lotes);
   - sistema viário;
   - **lançamentos imobiliários**, com preço por m², ticket médio e tamanho das unidades;
   - dados socioeconômicos.
2. **Filtros para achar terreno:** área do lote, área construída existente, usos permitidos, se cabe outorga onerosa e outros parâmetros. É a **prospecção ao contrário**: em vez de "o que cabe neste lote", "quais lotes servem para o meu produto".
3. **Clique no lote** → regras aplicáveis e **potencial construtivo** (área computável máxima, altura, recuos).
4. **Estudo de massas em tempo real:** as volumetrias possíveis em 3D, pelas alturas máximas e pelos recuos.
5. **Viabilidade financeira "em um clique":** VGV, custo de obra, outorga, despesas, ROI e margem (§1.3).
6. Nas versões das prefeituras: **chat com IA treinado na legislação** e **exportação do estudo em PDF**.

**Montar um lote com vários lotes:** não achei nada público que confirme. Se você viu a tela, **o print é o que falta**: quero ver como ela escolhe os lotes, se avisa das regras do lote novo e o que faz quando os lotes estão em zonas diferentes.

### 1.3 Como a Place calcula o VGV e o resultado

O método está no guia que a própria Place escreveu com a Sienge. Ela mesma o apresenta como o cálculo da plataforma:

| Item | Como calcula |
|---|---|
| **Área privativa** | área construída × **eficiência** (privativa ÷ total). "Boa eficiência" fica acima de 60% |
| **Preço por m²** | camada de **lançamentos da cidade** (valor de venda, ticket médio e tamanho das unidades), em empreendimentos do mesmo padrão e tipologia na região |
| **VGV** | **área privativa × preço de venda por m²** |
| **Custo de obra** | área construída × custo por m². O custo vem de um algoritmo feito com uma empresa de orçamentos (PRO Engenharia), a partir do **CUB da região** e do **padrão** |
| Projetos e aprovações | **2% do VGV** |
| Marketing e estande | **2% do VGV** |
| Corretagem | **6% do VGV** (abatimento de receita) |
| Impostos | % do VGV por cidade (o guia cita 4% em São Paulo e 6,7% em Porto Alegre) |
| Terreno | em dinheiro = custo; em **permuta = abatimento de receita**, "até 50% mais caro" que em dinheiro |
| Outorga onerosa | custo, pela tabela da prefeitura |
| **Indicadores** | lucro = receita líquida − custos; **ROI = lucro ÷ custo**; **margem = lucro ÷ VGV**. O guia diz que, no baixo padrão, um ROI "na casa de 30% já pode ser atrativo" |

**Leitura crítica:**
- É uma conta de **primeira triagem**: percentuais fixos, sem fluxo de caixa nem prazo. O nosso plano já prevê mais: fluxo mensal, TIR, exposição e involutivo (plano, §6.5).
- **No econômico, o preço por m² do lançamento vizinho não basta.** Se o produto é MCMV ou Cohab, o preço da unidade tem **teto**:
  - o valor máximo do imóvel em cada faixa do programa;
  - e, na Cohab, a renda da família compradora (80% das unidades para a faixa do tipo).

  O nosso VGV tem que ser **o menor entre o preço de mercado e o teto da faixa**, unidade a unidade.
- **O que a Place não mostra publicamente:** vagas como limite do número de apartamentos, Código de Obras, bombeiros, regimes de interesse social. Para HMV econômico em Campinas, é aí que o nosso software ganha.

### 1.4 O que vamos aproveitar da OSPA (e o que não)

| Ideia da OSPA | Aproveitar? | Como fica no nosso |
|---|---|---|
| Camada de lançamentos com R$/m² | **sim** | uma tabela nossa de comparáveis de Campinas (lançamentos econômicos, com preço, área, bairro e faixa do MCMV), mantida à mão no começo |
| VGV = privativa × R$/m² | **sim, com teto** | VGV por unidade = **mín.(área × R$/m², teto da faixa)** |
| Custos por % do VGV | **sim, como padrão editável** | 2% projetos, 2% marketing, 6% corretagem, RET, com os nossos valores reais quando houver |
| Estudo de massas em tempo real | **sim** | já é o nosso envelope 3D. Mostrar **duas ou três implantações** (torre única, duas torres, lâmina), não só o volume máximo |
| Filtros para achar terreno | **depois** | depende de uma base de lotes da cidade (Fase 0). É a etapa 2 |
| Remembramento | **sim** | §2.9 |
| Chat com IA sobre a lei | **sim, simples** | a base de leis já está em texto. A resposta sempre cita o artigo e nunca substitui o cálculo |
| Exportar em PDF | **sim** | ficha do estudo para levar ao arquiteto ou ao sócio |
| Cobrir muitas cidades | **não** | só Campinas, bem feito |

---

## 2. Reanálise da legislação: o que muda no motor

### 2.1 Código de Obras (LC 9/2003): faixa "A" e espaço "I" (crítico)

O Código de Obras de Campinas (arts. 62–72) exige, além dos recuos e afastamentos da LC 208, duas distâncias que dependem da **altura em andares**:

- **Índice "v" de cada andar** (art. 63): v = 1 quando o piso a piso fica entre 2 e 3 m, que é o caso de qualquer prédio residencial (piso a piso de ~2,88 m). Então **Vt ≈ número de andares**.
- **Volume superior** (art. 64): a parte do prédio acima do índice 3, a contar do térreo (do 4º andar para cima, grosso modo).
- **Faixa de arejamento A** (arts. 66–68): contorna o volume superior, **com ou sem janelas**, e não pode passar da divisa do lote.
  - **A = 3 + 0,35 × (Vt − 14)**, mínimo de 3 m.
  - Pode ser **escalonada** (cada andar usa o índice até ele).
  - Entre prédios do mesmo lote, até 5 andares ou 15 m, a distância pode ser de 3 m.
- **Espaço de insolação I** (arts. 69–72): obrigatório na frente das janelas de **quartos e sala** acima do volume inferior. São os compartimentos do "Grupo A", art. 91, §2º.
  - Medida: semicírculo de raio **I = 3 + 0,70 × (Vt − 8)**, mínimo de 3 m.
  - Também pode ser escalonado, contando do andar mais baixo insolado.
  - **Não pode passar da divisa do lote.** Pode avançar só 20% do raio sobre a rua, até 1/3 da largura dela.

| Andares (Vt) | 8 | 10 | 12 | 14 | 15 | 17 | 20 |
|---|---|---|---|---|---|---|---|
| **Faixa A** (m) | 3,0 | 3,0 | 3,0 | 3,0 | 3,35 | **4,05** | 5,10 |
| **Espaço I** (m) | 3,0 | 4,4 | 5,8 | 7,2 | 7,9 | **9,3** | 11,4 |
| Afastamento lateral, LC 208 (m) | 3,0 | 3,0 | 3,0 | 3,45 | 3,8 | **4,6** | 5,8 |
| Afastamento, Cohab (m) | 3,0 | 3,0 | 3,0 | 3,0 | 3,0 | **3,0** | 3,0 |

O afastamento da LC 208 vale acima de 10 m de altura e foi calculado com piso a piso de 2,88 m. Acima de 37 m, a fórmula é 3 + (h − 37)/2,6 × 0,35. **No regime de mercado, o afastamento da LC 208 sempre fica maior que a faixa A**; a faixa A só passa a mandar no regime Cohab.

**O que isso significa na prática:**
- **No regime Cohab**, o afastamento é de 3 m fixos. A partir de **15 andares**, a faixa A passa a mandar: a torre encolhe ~1 m de cada lado no 17º andar.
- **Janela de quarto ou sala virada para a divisa lateral** a 3 m só funciona **até o 8º andar**. Acima disso, o espaço I não cabe sem passar da divisa. A planta precisa:
  - virar os quartos para a frente e para o fundo; ou
  - afastar mais a torre da divisa; ou
  - usar cozinha, serviço e banheiro na face lateral. Esses cômodos se arejam pela faixa A (art. 93, §3º).
- Isso muda o **formato da planta-tipo**: torre em "H" ou lâmina com os apartamentos virados para frente e fundo. A largura útil da torre cai e, com ela, o número de unidades por andar.

**Ponto a confirmar antes de programar:**
- O roteiro de análise HMV da Prefeitura **não lista** os arts. 66–72; cita só os arts. 50, 53, 54 e 91–94. Em Campinas, o projeto entregue é o "simplificado", e o arranjo interno pode ficar **sob responsabilidade do autor**.
- A regra vale, mas é preciso saber **como ela é cobrada**. Isso define se o motor a trata como **limite** ou como **alerta** (lacuna CO1).
- **O teste com um prédio já aprovado (§4, T3) responde isso.**

**Outras regras do Código de Obras que entram no motor:**

| Regra | Artigo | Onde entra |
|---|---|---|
| **Canto chanfrado de 3,50 m** nos cruzamentos, normal à bissetriz | art. 52 | lote de esquina: recorta o lote antes dos recuos |
| Varanda em balanço, floreira e saliência até 0,40 m; beiral e marquise até 1,50 m (0,50 m da divisa), dentro de recuos e afastamentos | art. 53 | ganho de varanda sem custo de envelope |
| Pérgola, guarita de 5–7 m², abrigo de gás e lixo nos recuos, até a **porcentagem "P"** da área livre e 60% da faixa de recuo | art. 54 | implantação do térreo |
| Nenhuma janela a menos de **1,50 m** da divisa (Código Civil) | art. 55 | embasamento colado na divisa |
| Cobertura de vagas nos afastamentos, a ≥ 3 m do prédio | art. 61 | vagas descobertas/cobertas no térreo |
| **Faixa não edificável:** galeria (1,5 × largura, mín. 1,50 m do eixo); córrego sem faixa de preservação (3 m); fundo de vale (2 m); lago ou represa (15 m) | art. 80 | camada de restrições |
| Quarto ≥ 8 m² (um de 6 m², um terceiro de 5 m²), pé-direito ≥ 2,50 m; cozinha 2,50 m; banheiro 2,30 m | arts. 91–94 | checagem da planta-tipo |
| **Pé-direito de 2,40 m** para habitação popular de interesse social: nenhum cômodo > 12 m²; até 30, 45 e 60 m² úteis para 1, 2 e 3 quartos; **sem elevador** | art. 96 | prédio sem elevador (até 4–5 andares): piso a piso menor, altura menor |

**Elevador:** o Código de Obras não diz a partir de quantos andares o elevador é obrigatório. A régua vem de acessibilidade (NBR 9050), do bombeiro e do mercado. **Lacuna CO3.**

### 2.2 Áreas que não entram no CA (LC 465/2024): recalibrar a conta

Com a LC 465/2024, deixam de contar no CA (art. 2º, XV):
- **a)** caixa d'água, casa de máquinas, barrilete, equipamentos em área comum e **circulação vertical** (escadas, elevadores), **inclusive antecâmaras**;
- **b)** garagens (já não contavam);
- **c)** lazer comum, equipamentos em área privativa e instalações de funcionários, **até 5% da área construída total**;
- **d)** **depósitos privativos de até 2,5 m² por unidade** nos andares de garagem;
- **e)** **circulação horizontal comum** nos andares com unidades.

**Efeito:** a área computável por apartamento fica em ~**1,05 a 1,10 × a área privativa**, só paredes e shafts. No rascunho do motor estava 1,25. O motor deve usar **1,08** até calibrarmos com um projeto real.

| Lote 30 × 50 m, ZM2, CA 2 (3.000 m² computáveis) | Fator 1,25 (antes) | Fator 1,08 (LC 465) |
|---|---|---|
| Apartamento de 45 m² privativos | 53 unidades | **61 unidades** |
| Apartamento de 38 m² privativos | 63 unidades | **73 unidades** (passa a esbarrar na densidade de hoje: 66) |

### 2.3 Outorga onerosa e densidade: lei de hoje × PLC 98/2026

| | **Lei vigente** | **PLC 98/2026** (em tramitação desde 17/11/2026) |
|---|---|---|
| CA básico (CAb) | da **Ficha Informativa**: herdado do zoneamento de 1988 (art. 67) ou 1 | **1 em toda a cidade**. Exceções: APA (fica a LC 295/2020) e grandes empreendimentos com TAC (art. 4º) |
| Fórmula | C = (CAu − CAb) × AT × Vmt × **Fp** (art. 182) | C = (CAu − CAb) × AT × Vmt × **(FpAPG + FpZ)** |
| Fator | Fp de 0 a 1 (0 para EHIS; 0,5 e 0,9 em casos de desconto). Sobre isso, a **cobrança escalonada** do Plano Diretor (LC 298/2021): isento até 2022 e 10% ao ano a partir do 6º ano, **≈ 40% em 2026** (a confirmar) | **FpAPG** (região): 0,05 (Garcia, São Bernardo, Nova Europa, Santa Lúcia, Centro, Campo Grande, Brandina); 0,10 (Nova Aparecida, Amarais, Taquaral, Ouro Verde, São José); 0,15 (Barão Geraldo, Proença, São Domingos, Imperador, APA). **FpZ** (zona): ZR e ZM1 0,10 · ZM2 e ZC2 0,05 · ZM4 e ZC4 0,025 |
| Vmt | valor do m² de terreno no **Mapa de Valores** | igual; se o lote pega duas faixas, vale a da **maior parte** do lote |
| Pagamento | até 24 vezes, quitado até o alvará | **até 40 mil UFIC: à vista até o alvará**; acima: até 24 vezes, quitado até o **Habite-se** |
| Isenção e desconto | EHIS isento (Fp 0); 50% para HCSEI com unidades ≤ 60 m², fruição e térreo misto; 10% com 20% de fruição | iguais na essência (arts. 184–186) |
| Transição | — | protocolos em andamento podem optar pela regra nova em até 180 dias |
| **Densidade máxima, HMV** (UH/ha) | ZM1 220 · ZM2 440 · ZM4 880 · ZC2 500 · ZC4 1.000 | ZM1 **300** · ZM2 **600** · ZM4 **800** · ZC2 **750** · ZC4 **1.500** (CA 5: 1.750) |
| **Densidade máxima, EHIS da LC 208** (art. 117) | +20% sobre a da zona | ZM1 **400** · ZM2 **700** · ZM4 **1.000** · ZC2 **900** · ZC4 **1.750** (1.900 com CA 5). **O texto novo manda respeitar os limites de altura da zona** (não mexe na LC 312) |
| ZC2 que era Z10/Z13 | — | CA máximo até **50% acima** do da ZC2 |

**Exemplo** (lote de 1.500 m², do CA 1 ao CA 2, Vmt hipotético de R$ 500/m²):
- **Hoje:** 1 × 1.500 × 500 × 1 × 40% ≈ **R$ 300 mil**.
- **PLC 98, ZM2 em Campo Grande** (0,05 + 0,05): **R$ 75 mil**.
- **PLC 98, ZM2 no Taquaral** (0,10 + 0,05): **R$ 112 mil**.

**Duas consequências para o nosso produto:**
- Se o PLC 98 passar, **a outorga fica barata**. A densidade de 600 UH/ha na ZM2 deixa de limitar quem faz apartamento pequeno, e **o CA passa a mandar**. O motor tem que mostrar **qual regra manda em cada cenário**.
- Lote com **CA básico maior que 1 na Ficha Informativa** (zoneamento de 1988) **perde** esse benefício com o PLC 98. Isso tem que aparecer como alerta.

### 2.4 Quem é EHIS e quem paga outorga

- **Plano Diretor, art. 60:** EHIS é o empreendimento com unidades para famílias da **Faixa 1 até a Faixa 2 do MCMV**.
- **Art. 62:** os incentivos (incluída a isenção de outorga) valem **se 5% a 30% das unidades forem da Faixa 1**.
- **LC 208, art. 184, I:** EHIS isento de outorga.
- **Faixas do MCMV em 2026** (renda familiar mensal bruta, área urbana; Portaria MCID 333/2026, a conferir antes de usar): F1 até R$ 3.200 · F2 até R$ 5.000 · F3 até R$ 9.600 · F4 até R$ 13.000. Valor máximo do imóvel: F3 R$ 400 mil e F4 R$ 600 mil; F1 e F2 por município.

| Regime | Renda (LC 312) | Cabe na definição de EHIS do Plano Diretor? | Outorga (leitura conservadora) |
|---|---|---|---|
| EHIS-Cohab Tipo A | até 3 salários mínimos | sim (F1/F2) | **isento**, se 5–30% das unidades forem da F1 |
| EHIS-Cohab Tipo B | 3 a 6 salários mínimos | **parte**: acima de R$ 5.000 já é F3 | **a confirmar com a Cohab** (lacuna C4) |
| EHMP-Cohab | 6 a 10 salários mínimos | não (F3/F4) | **paga** |
| Mercado econômico MCMV F3/F4 | — | não | paga |

**Contribuição social** (LC 560, art. 5º, §2º): **não se aplica a EHIS**. A mesma dúvida sobre o Tipo B vale aqui.

### 2.5 EIV e contribuição social (LC 560/2025, alterada pela LC 595/2026)

| Unidades (HMV em lote) | Unidades (HMV em gleba) | O que paga |
|---|---|---|
| até 50 | até 30 | **CS = área construída total × CUB × 0,50%** |
| 51 a 200 | 31 a 120 | **CS = área construída total × CUB × 0,80%** |
| mais de 200 | mais de 120 | **EIV/RIV**, com obras de mitigação no TAC (no caso real do §4, só a parte de educação somou ~49 mil UFIC) |

- **CUB** (Sinduscon-SP, padrão normal, **sem desoneração**, o mais recente): **R8-N** para prédios de até 8 andares, **R16-N** acima de 8.
- A CS é paga **antes do alvará**. EHIS não paga CS.
- **EHIS-Cohab entrega o EIV à Cohab** (art. 15, §4º). A LC 312 dispensa EIV até 200 unidades.
- **Degraus que o motor tem que mostrar:** 50 → 51 unidades (a alíquota sobe de 0,5% para 0,8%) e **200 → 201** (entra o EIV). Às vezes vale cortar unidades para ficar abaixo do degrau.
- O caso real da Cohab (108 unidades em gleba) teve EIV porque foi protocolado em 2024, **antes da LC 560**.

### 2.6 Incentivos fiscais (Lei 13.580/2009, alterada pela LC 558/2025)

Para empreendimentos voltados a famílias de **até 6 salários mínimos cadastradas na SEHAB ou na Cohab**:

| Incentivo | Detalhe |
|---|---|
| Taxas e emolumentos | isenção nas diretrizes, análises, aprovações e Habite-se |
| **ITBI** | isenção na **primeira venda** ao comprador cadastrado |
| **ISS da obra** | isenção do protocolo ao Habite-se; demais serviços ligados ao programa: ISS de 2% |
| IPTU do comprador | isento para **MCMV até 3 salários mínimos** cadastrado (LC 558/2025, na Lei 11.111/2001) |

Isso **entra no fluxo financeiro** do regime Cohab (o ISS da obra pesa) e é uma vantagem de venda.

### 2.7 Habita Centro (PLC 80/2026): cenário opcional

Projeto em tramitação: incentivos para o Centro, num perímetro definido no mapa do Anexo, junto ao Viaduto Miguel Vicente Cury.

**O que o programa dá:**
- **CA 5 sem outorga**, e até **7,5** com compra de potencial de bens tombados;
- **dispensa de densidade, de vagas mínimas, de recuos e de afastamentos**. O afastamento só é dispensado se a face não tiver janelas; com janela, vale o art. 84 da LC 208.

**O que o programa exige:**
- passeio de **4 m** (5 m em arterial) por fruição pública no térreo;
- **lote de no máximo 50% da quadra**;
- fachada ativa ou permeabilidade visual em 2/3 da testada;
- reservatório de 27,8 L por m² de terreno.

No **COHAB-Centro**, as unidades têm no máximo **50 m²**.

Vale como **terceiro cenário** quando o lote estiver no perímetro.

### 2.8 Cohab (LC 312/2021): o que a releitura confirmou

- **Art. 31, VIII:** o CA +1 vale **"independentemente das limitações do zoneamento, respeitando-se as restrições aeroportuárias"**. Isso apoia a leitura de que **o teto de 23 m (ZM1) e 37 m (ZM2) não vale no regime Cohab**; o limite passa a ser Viracopos.
- **O caso real** (Tipo B, 17 andares, 108 unidades, 2.974,75 m² de terreno, 6.624,20 m² construídos) mostra que a Prefeitura aprovou uma torre de ~49 m.
  - **Se o lote for ZM2**, a lacuna C2 fecha.
  - Conta do caso: ~363 UH/ha; área construída total de ~2,2 × o terreno; ~61 m² construídos por unidade (com garagem e áreas comuns).
  - **É o nosso primeiro caso de calibração.**
- Afastamento de 3 m fixo + faixa A e espaço I do Código de Obras (§2.1): **é aqui que o Código de Obras mais pesa**.

### 2.9 Remembramento: montar um lote com vários

**O que a lei diz:**
- **Lote novo** (LC 465/2024, que acrescentou o §4º ao art. 73 da LC 208): só conta como "lote existente antes de 2018" o remembramento **protocolado antes de dez/2018**. Remembramento novo gera **lote novo**, que tem de cumprir:
  - área e testada mínimas da zona (ZM1/ZM2: 1.000 m² e 16 m; ZM4, ZC2 e ZC4: 500 m²);
  - **área máxima de 32.400 m²**.
- **Perde a tolerância** do art. 73, §1º (HMV em lote antigo de qualquer tamanho). Juntar só faz sentido se o lote final ficar dentro das regras.

**Quando os lotes têm regras diferentes:**
- **CA básico** com lotes de origens diferentes: hoje, vale o da zona antiga com **maior parte** do lote (art. 67, parágrafo único). Com o PLC 98, é 1 para todos.
- **Vmt** com duas faixas: vale a da **maior parte** do lote (PLC 98, art. 182, §2º).

**Degraus que mudam ao passar de tamanho:**
- **acima de 5.000 m²**, a permeabilidade sobe para 20% na parte excedente;
- **gleba** (terreno não loteado) tem redutor de 0,6 no CA e na densidade (art. 91);
- EIV a partir de 120 unidades.

**No nosso software:**
1. Selecionar vários lotes no mapa (ou desenhar) e somar os polígonos. A biblioteca de geometria já está no projeto.
2. Conferir se os lotes são vizinhos (encostam entre si).
3. Verificar as regras de lote novo e mostrar o que **ganha** (testada, envelope, escala de vagas) e o que **perde** (tolerância de lote antigo, degraus de EIV e gleba).
4. Se os lotes estiverem em **zonas diferentes**, avisar e calcular a parte de cada zona (lacuna R1).
5. Lembrar do custo e do prazo da unificação (cartório e Prefeitura) no cronograma.

### 2.10 Camadas de restrição que faltam

| Camada | Por quê | Fonte provável |
|---|---|---|
| Córregos, nascentes e APP | Código Florestal + faixa não edificável do Código de Obras (art. 80) | mapa da Prefeitura, OSM (aproximado) |
| **Diretrizes viárias** (alargamento e doação) | o roteiro pede "protocolo de doação de diretriz viária": perde-se área do lote | Ficha Informativa, SEPLURB |
| Patrimônio (CONDEPACC, CONDEPHAAT, IPHAN) e envoltória | aprovação extra, altura limitada | listas dos órgãos |
| **Viracopos e Amarais** (superfícies de proteção e ruído) | teto de altura real, sobretudo no regime Cohab sem teto de zona; aprovação SRPV/DECEA | DECEA, plano de zona de ruído |
| Áreas contaminadas | investigação ambiental antes do alvará | CETESB |
| **Lençol freático** | escavação > 2 m exige laudo de sondagem; não pode rebaixar o lençol (LC 465, art. 73, §2º) | sondagem; alerta quando houver subsolo |
| Faixa de servidão da SANASA | termo de anuência ou cancelamento | SANASA |
| Bairros protegidos (art. 74), APA, Barão Geraldo | HMV proibido ou limitado | já no mapa de parâmetros |

### 2.11 Itens do roteiro HMV da Prefeitura que viram checagens

O roteiro do analista é uma lista pronta de testes. O que ainda não está no motor:
- altura de **10 m medida do perfil natural** do terreno para o embasamento;
- **afloramento do subsolo de até 0,50 m**;
- portaria de até 10 m² no recuo;
- **permeabilidade visual em 2/3 da testada**;
- guia rebaixada de até 50% da testada, com 5 m de guia alta entre trechos;
- **acesso de carro a ≥ 6 m da esquina**;
- faixa de **desaceleração e de acumulação** (Anexo V, tabelas 3 e 4);
- vagas P ≤ 50%, PCD 2%, moto/bicicleta 1 a cada 20, rotativa 1 a cada 20;
- rampa 20% com 2 m planos no início, circulação de 2,75 m por sentido;
- complementação da área permeável até 30%;
- 6 m entre prédios;
- **RIT da EMDEC** (Decreto 23.119/2023, art. 11) e contribuição social.

Cada item vira uma linha **OK / ajustar / não se aplica** no estudo, com o artigo.

### 2.12 Bombeiros

Nada novo foi conferido. As alturas que mudam o tipo de escada, a pressurização e o hidrante continuam **sem conferência na IT 11** (Decreto estadual 69.118/2024).

Duas ligações com o que achamos:
- **antecâmaras não contam no CA** (LC 465), o que barateia a escada à prova de fumaça em termos de área;
- o **prédio sem elevador** do art. 96 (pé-direito de 2,40 m) costuma ficar abaixo das alturas que exigem escada enclausurada. **A conferir.**

---

## 3. Lacunas, atualizadas

As que já estavam em [`parametros-campinas.md`](parametros-campinas.md), §8:

| ID | Situação nova |
|---|---|
| L01, L02 | sem mudança |
| C1 (afastamento Cohab desde o térreo?) | sem mudança. **A faixa A do Código de Obras só começa no volume superior**, o que reforça que, até o 3º andar, a regra pode ser outra |
| **C2** (teto de altura da zona vale na Cohab?) | **tende a "não vale"**: LC 312, art. 31, VIII + caso real de 17 andares. Falta confirmar a zona do caso real |
| C3, C5, C6, C7 | sem mudança |
| **C4** (Cohab paga outorga?) | **refinada**: Tipo A isento (com 5–30% na Faixa 1); EHMP paga; **Tipo B a confirmar** (§2.4) |
| **V1** (rotativa obrigatória?) | **resolvida: obrigatória**. A dispensa da LC 465 (art. 98, §4º) vale só para uso não residencial |
| V2 | sem mudança |

Novas:

| ID | Pergunta | Leitura conservadora | Quem responde |
|---|---|---|---|
| **CO1** | Faixa A e espaço I (Código de Obras) são conferidos na aprovação ou ficam com o autor do projeto simplificado? | tratar como **limite** no envelope e como **alerta** na planta | arquiteto que aprova em Campinas; teste T3 |
| CO2 | Espaço I virado para a rua: conta o recuo frontal inteiro mais os 20% sobre a rua? (art. 70, parágrafo único; art. 72) | só recuo + 20% de I | arquiteto / SEPLURB |
| CO3 | A partir de quantos andares o elevador é obrigatório? | 5 andares ou mais | NBR 9050, bombeiro, arquiteto |
| **O1** | Fp padrão da lei vigente (fora dos descontos) e percentual da cobrança escalonada em 2026 | Fp = 1; 40% | SEPLURB / Finanças |
| O2 | Onde consultar o **Vmt** (Mapa de Valores) de um lote | valor digitado pelo usuário | Prefeitura |
| O3 | O CA +1 da Cohab paga outorga no Tipo B? | paga a parte acima do CA básico | Cohab |
| E1 | Lote resultante de remembramento conta como "lote" ou "gleba" para EIV e CS? | lote | SEPLURB |
| R1 | Lote em duas zonas: cada parte segue a sua zona? | sim, e avisa | SEPLURB |
| M1 | Valor máximo do imóvel nas Faixas 1 e 2 do MCMV em Campinas (2026) | o menor publicado | Caixa / Ministério das Cidades |
| A1 | Anexo V da LC 208 (vagas, acumulação, desaceleração) e tabela do CA básico (art. 67) | tabelas da LC 312 | texto consolidado; **a do CA básico perde importância se o PLC 98 passar** |

---

## 4. O que acrescentar (em ordem) e como testar

### 4.1 Prioridades

**P0: antes do primeiro teste**

| # | O quê | Onde mexe |
|---|---|---|
| 1 | **Faixa A** no envelope (volume superior, escalonada) e **checagem do espaço I** por face da torre: até que andar cada face aceita quarto ou sala | motor: envelope e planta-tipo |
| 2 | **Fator computável 1,08** (LC 465) e áreas não computáveis listadas no estudo | motor: capacidade |
| 3 | **Dois cenários legais lado a lado:** lei vigente × PLC 98 (CA básico, densidades, EHIS, outorga) | regras + motor |
| 4 | **Outorga em R$:** Vmt digitado, Fp, escalonamento, fatores do PLC 98, regra de pagamento | motor: custos |
| 5 | **Contribuição social e degraus de 50 e 200 unidades** (EIV) | motor: custos e alertas |
| 6 | **Canto chanfrado de 3,50 m** e concordância de recuos na esquina | motor: lote |
| 7 | **Checklist do roteiro HMV** (§2.11) com OK / ajustar / não se aplica | motor: verificações |

**P1: logo depois dos primeiros testes**

| # | O quê |
|---|---|
| 8 | **Remembramento** (§2.9) |
| 9 | **Conta financeira simples à moda da OSPA, com teto do MCMV:** VGV = Σ mín.(área × R$/m², teto da faixa); custo de obra pelo CUB R8-N/R16-N; outorga; CS; 2% projetos; 2% marketing; 6% corretagem; RET; isenções da Lei 13.580 no regime Cohab; terreno em dinheiro ou permuta. Resultado: lucro, margem, ROI, e **quanto se pode pagar pelo terreno** |
| 10 | Tabela de **comparáveis de Campinas** (lançamentos econômicos: R$/m², área, bairro, faixa) |
| 11 | Camadas de restrição (§2.10), começando por diretriz viária, córregos e Viracopos |
| 12 | Cenário **Habita Centro** |

**P2: depois da interface**
- filtros de prospecção (exigem base de lotes da Fase 0);
- chat sobre a base de leis;
- exportação em PDF;
- radar automático.

### 4.2 Plano de testes

Os estudos de lotes reais ficam em `viabilidade/estudos/`, que **não vai para o GitHub**. Só as regras e o motor vão para o repositório.

| Teste | O que é | O que precisa | Critério de aprovação |
|---|---|---|---|
| **T1: fórmulas** | casos de mesa: recuo acima de 100 m, afastamento acima de 37/58 m, faixa A, espaço I, outorga nos dois cenários, CS, densidade com arredondamento | nada | bate com a conta à mão, linha a linha |
| **T2: caso Cohab real** | torre de 17 andares, 108 unidades, 2.974,75 m² de terreno, 6.624,20 m² construídos (TAC 2024.19.0008, publicado pela Cohab) | **zona e formato do lote** (endereço público no TAC; clique no mapa da Prefeitura, que só abre do Brasil) | o motor permite 17 andares e ≥ 108 unidades no Tipo B; explica o que limitou |
| **T3: prédio de mercado já aprovado** | um HMV econômico recente em ZM2 ou ZM4, de preferência de esquina | alvará ou planta de implantação + nº de andares, unidades e vagas | o motor chega a ±10% de unidades e área; **cada diferença explicada** por uma regra ou lacuna (responde CO1) |
| **T4: seu lote exemplo** | o lote que você escolher | Ficha Informativa (ou endereço) | você e o arquiteto concordam com a leitura |
| **T5: casos-limite** | 30 × 50 meio de quadra; esquina 40 × 40; lote estreito 16 × 60; lote irregular; gleba de 6.000 m²; remembramento de dois lotes de 600 m² | nada | sem erro; avisos corretos |

**Ordem sugerida:** T1 → T2 → T3 → T4 → T5. A interface (UX) pode ser desenhada em paralelo a partir do T2, quando já soubermos quais números o estudo mostra.

---

## 5. O que preciso de você

1. **Prints da OSPA place:** tela do lote, estudo de massas, viabilidade financeira e, se existir, a de **juntar lotes**.
2. **Um lote exemplo:** de preferência com a **Ficha Informativa** (ou só o endereço, que eu tiro a zona do mapa quando der).
3. **Um prédio econômico já aprovado em Campinas** que você conheça (endereço, andares, unidades, vagas), para o T3.
4. **Uma pergunta ao seu arquiteto:** em Campinas, a faixa A e o espaço I do Código de Obras são conferidos pela Prefeitura ou ficam por conta do autor? (lacuna CO1)

---

## Fontes

**Legislação (textos oficiais na Câmara Municipal de Campinas):**
- PLC 98/2026 (CA básico 1, outorga, densidades) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/materialegislativa/2026/464512/plc_98-26.pdf)
- PLC 80/2026 (Habita Centro) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/materialegislativa/2026/462632/plc_80-26.pdf)
- PLC 42/2026 (vetado) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/materialegislativa/2026/456857/scan_20260507151334.pdf)
- LC 208/2018 (uso e ocupação do solo) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2018/46532/46532_texto_integral.pdf)
- LC 189/2018 (Plano Diretor) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2018/45073/45073_texto_integral.pdf)
- LC 298/2021 (cobrança escalonada da outorga) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2021/49685/49685_texto_integral.pdf)
- LC 312/2021 (EHIS-Cohab) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2021/50696/50696_texto_integral.pdf)
- LC 465/2024 (áreas não computáveis, lençol, lote existente) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2024/54675/lei_complementar_no_465-_22_-04-2024.pdf)
- LC 533/2025 — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2025/56689/lei_complementar_no_533_-_2025.pdf)
- LC 558/2025 (incentivos MCMV e IPTU) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2025/57502/lei_complementar_no_558_-_2025.pdf)
- LC 560/2025 (EIV e contribuição social) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2025/57517/lei_complementar_no_560_-_2025.pdf)
- LC 595/2026 (altera a LC 560) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2026/58338/lei_complementar_no_595_-_2026.pdf)
- Lei 13.580/2009 (incentivos a habitação popular) — [PDF](https://sapl.campinas.sp.leg.br/media/sapl/public/normajuridica/2009/25466/25466_texto_integral.pdf)

**Outros documentos:**
- Código de Obras, LC 9/2003, arts. 50–96: texto da Câmara Municipal ("somente para consulta")
- Roteiro de análise HMV — [Prefeitura de Campinas](https://portal-adm.campinas.sp.gov.br/sites/default/files/servicos/Roteiro,%20Checklist%20-%20HMV.pdf)
- TAC EHIS-Cohab Tipo B (caso real) — [Cohab Campinas](https://www.cohabcp.com.br/wp-content/uploads/2026/02/320_Termo_de_Acordo_e_Compromisso.pdf)
- Faixas do MCMV 2026: Portaria MCID 333/2026, por notícia oficial do governo federal (**conferir a portaria antes de usar**)

**OSPA place:**
- [OSPA place](https://ospa.com.br/place) (site oficial)
- [Convênio CRECI-SP](https://www.crecisp.gov.br/corretor/convenio/https--wwwospaplace-) (lista de funcionalidades)
- [Guia de estudo de viabilidade Place + Sienge](https://sienge.com.br/wp-content/uploads/2025/01/guia-estudo-de-viabilidade.pdf) (método do VGV e dos custos)
- [Itajaí 360](https://jornalrazao.com/economia/agora-da-pra-ver-em-3d-o-que-voce-pode-construir-em-qualquer-terreno-de-itajai) (Jornal Razão, jul/2026)
- [Massayó 360](https://maceio.al.gov.br/noticias/iplam/prefeitura-de-maceio-lanca-massayo-360-plataforma-integrada-de-inteligencia-territorial-para-consultas-urbanisticas) (Prefeitura de Maceió)
- [Reportagem sobre o Grupo OSPA](https://portas.com.br/para-corretores/tecnologia-inovacao/empresa-usa-ia-para-conectar-incorporadoras-e-investidores-e-agilizar/) (Portas)
