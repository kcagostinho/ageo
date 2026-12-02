# Parâmetros de Campinas para HMV — o que dá para construir no terreno

> Mapa das regras que decidem **o que cabe num terreno** em Campinas para prédio residencial (HMV), no regime de mercado e nos regimes de interesse social da Cohab. É a especificação da base legal da ferramenta (`plano-viabilidade-campinas.md`, §5). Cada linha diz de onde saiu.
>
> Status: rascunho · 02/12/2026 · **nada aqui substitui a Ficha Informativa do lote nem o projeto do arquiteto.**
>
> **Atualização (reanálise de 02/12/2026):** Código de Obras (faixa A e espaço I), áreas não computáveis da LC 465, PLC 98/2026 (outorga e densidades), EIV e contribuição social, incentivos fiscais e remembramento estão em [`reanalise-legislacao-e-ospa.md`](reanalise-legislacao-e-ospa.md). As linhas abaixo marcadas com → apontam para lá.

**Fontes usadas e o que falta**

| Fonte | Situação |
|---|---|
| LC 208/2018 (uso e ocupação do solo) | texto original de 2018 (cópia de maio/2025). **Já alterada** ao menos pela LC 465/2024 (subsolo nos recuos, vagas). Falta o texto consolidado |
| LC 208, Anexo V (tabelas de vagas, acesso, acumulação, desaceleração) e tabela do CA básico (art. 67) | **faltam**: no original são imagens publicadas em suplemento do Diário Oficial |
| LC 312/2021 (EHIS-Cohab e EHMP-Cohab) | texto oficial (PDF da Prefeitura, no site da Cohab), lido inteiro |
| Roteiro de análise HMV da Prefeitura (Departamento de Uso e Ocupação do Solo) | lido inteiro. É a lista que o analista confere no projeto, com os artigos. Confirma vários números abaixo |
| Roteiro técnico EHIS-Cohab V04 (Cohab, rev. dez/2023) | lido nas partes de benefícios, faixas, contrapartida e fluxo |
| Código de Obras (LC 9/2003), arts. 50–96; Lei 13.580/2009 e LC 558/2025; LC 560/2025 e LC 595/2026; LC 465/2024; PLC 98/2026 e PLC 80/2026 | **lidos** na reanálise → `reanalise-legislacao-e-ospa.md` |
| Decreto 22.237/2022 (regulamenta a LC 312), LC 295/2020 (APA), LC 550/2025 (PIDS) | **faltam** |

---

## 1. Onde HMV é permitida (todas as zonas)

| Zona | HMV? | Observação | Fonte |
|---|---|---|---|
| **ZR** — Residencial | **não** | só HU e HMH (CSEI/HCSEI em vias arteriais e coletoras) | LC 208, art. 71, I |
| **ZM1** — Mista 1 | sim | baixa densidade | art. 71, II |
| **ZM2** — Mista 2 | sim | média densidade | art. 71, III |
| **ZM4** — Mista 4 | sim | alta densidade; não permite HU nem HMH | art. 71, IV |
| **ZC2** — Centralidade 2 (eixos de transporte) | sim | lote novo ≥ 400 m² | art. 71, V |
| **ZC4** — Centralidade 4 (cruzamentos de eixos) | sim | lote novo ≥ 400 m²; fruição pública obrigatória | art. 71, VI; arts. 111–116 |
| **ZAE A / ZAE B** — Atividade Econômica | **não** | só CSEI | art. 71, VII e VIII |
| **ZR-A-BG, ZR-B-BG** (Barão Geraldo) | **não** | só HU e HMH | art. 140 |
| **ZM1-A-BG, ZM1-B-BG** | **não** | HU, HMH, CSEI/HCSEI pequeno porte | art. 140 |
| **ZM1-C-BG** | sim (**HMV-BG**) | regras próprias de Barão Geraldo (§2.2) | art. 140, V |
| **ZAE A-BG, ZAE C-BG-H** | **não** | só CSEI | art. 140 |
| **APA de Campinas** (LC 295/2020) | restrito | no máx. 2 pavimentos (EHIS 3), 10 m, sem subsolo (§2.2) | Roteiro HMV, "Parâmetros APA" |
| **PIDS** (LC 550/2025) | a levantar | zona do polo de inovação | — |
| **Quarteirões com restrição** (Chácara Primavera, Fazenda Taquaral, Parque Alto do Taquaral, Parque Taquaral, Vila Brandina, Vila Virgínia…) | **não** | só horizontal | LC 208, art. 74 ("bairros protegidos" no roteiro) |

A zona vem do **clique no mapa** (camada oficial da SEPLAN) ou, se o mapa não responder, é **digitada da Ficha Informativa** do lote. A Ficha Informativa (ou a certidão) é sempre a palavra final, e é dela que vem o **CA básico** (§2.1).

---

## 2. Parâmetros por zona

### 2.1 Regime geral (LC 208)

| | ZM1 | ZM2 | ZM4 | ZC2 | ZC4 |
|---|---|---|---|---|---|
| Lote mín.–máx. (m²) | 1.000–32.400 | 1.000–32.400 | 500–32.400 | 500–32.400 | 500–32.400 |
| Testada mínima | 16 m | 16 m | 16 m | 16 m | 16 m |
| Densidade mín.–máx. (UH/ha) | 10–220 | 20–440 | 100–880 | 100–500 | 200–1.000 (CA bás. 5: 500–1.250) |
| CA mínimo | 0,25 | 0,5 | 1 | 0,5 | 1 |
| CA máximo | 1 | 2 | 4 | 2 | 4 |
| CA básico (sem outorga) | **da Ficha Informativa**: herdado do zoneamento de 1988 (Lei 6.031); onde não houver, 1 | ← | ← | ← | ← |
| Altura máxima | **23 m** | **37 m** | sem teto na LC 208 | sem teto | sem teto |
| Taxa de permeabilidade | 10% até 5.000 m²; 20% na parte acima | idem | idem (dispensada ≤ 250 m²) | 10% (lote > 400 m²) | 10% (lote > 400 m²) |
| Vagas | 1 por unidade | 1 por unidade | 1 por unidade | 1 por unidade | **dispensadas** |

Fontes: LC 208 arts. 65 (CA por zona), 67–69 (CA básico), 84 (comuns: altura), 85 (HMV: testada, lote, densidade), 107 (permeabilidade); vagas pelo Roteiro HMV ("1 vaga por unidade (dispensado ZC4)").

**Lote anterior a dez/2018** (LC 208, art. 73, §1º): pode receber HMV **independentemente das dimensões** (lote e testada), se HMV for permitida na zona. Abre lotes de ZM1/ZM2 com menos de 1.000 m² ou testada menor que 16 m.

**Gleba** (terreno não loteado): acima de 5.000 m², CA, densidade e área de construção caem para 0,6 do valor do lote, e a permeabilidade sobe 1,5× (art. 91, "redutor de gleba").

### 2.2 Casos especiais

| | HMV-BG (ZM1-C-BG) | APA |
|---|---|---|
| Taxa de ocupação | 0,5 | — |
| CA | máx. 1,5 (térreo e subsolo de garagem não contam) | básico 0,65, máx. 1 |
| Pavimentos | subsolo (garagem) + térreo + 3 andares | 2 (EHIS: 3); altura máx. 10 m; subsolo proibido |
| Recuos | frente e fundos 6 m; lateral 4 m | — |
| Afastamentos | laterais e entre blocos 3 m | — |
| Permeabilidade | 20% | 20%, 100% solo natural |
| Densidade | máx. 220 UH/ha | — |
| Outros | — | EIV obrigatório |

Fonte: Roteiro HMV ("Parâmetros BG" e "Parâmetros APA"); LC 208, cap. VI (Barão Geraldo).

---

## 3. Regras comuns de HMV (todas as zonas, regime geral)

**Recuos** (distância às ruas, "alinhamentos"):
- Frente e fundo: **5 m** até 100 m de altura; acima, `5 + (h − 100)/2,6 × 0,35` (art. 84, III, a). O recuo de fundo só existe se houver rua atrás.
- Lateral: **2 m** até 80 m; acima, `2 + (h − 80)/2,6 × 0,35` (art. 84, III, b). Recuo lateral é o das **outras ruas**, ou seja, só existe em **lote de esquina** (art. 2º, XLIII, d).
- ZC2 e ZC4: recuo **facultativo até 10 m de altura** nos alinhamentos com fruição pública de alargamento (art. 84, III, c).
- O recuo frontal é área comum do condomínio (art. 85, V). Portaria de até 10 m² pode ficar nele (art. 84, V).

**Afastamentos** (distância às divisas com vizinhos), **só para a parte acima de 10 m de altura** (art. 84, II; art. 2º, IV):
- Laterais: **3 m** até 37 m; acima, `3 + (h − 37)/2,6 × 0,35`.
- Fundo: **6 m** até 58 m; acima, `6 + (h − 58)/2,6 × 0,35`. **Em lote de esquina o fundo vira lateral (3 m)** (art. 2º, I, f).
- Até 10 m o prédio pode encostar na divisa, **mas janelas exigem 1,50 m** (Roteiro HMV: "afastamentos p/ todas as divisas se tiver aberturas – 1,50 m até 10 m"). Os 10 m são medidos a partir do perfil natural do terreno.
- Entre prédios do mesmo lote: **6 m** (subsolos fora) (art. 84, II, c).
- APG Centro: laterais dispensados.

**Altura** (art. 2º, IV): do nível mais baixo do térreo ao topo da laje de cobertura do último andar. Caixa d'água, casa de máquinas e barrilete não contam como andar. Viracopos pode limitar mais (aprovação SRPV/DECEA, item do roteiro).

**CA** (art. 2º, XV, com a LC 465/2024): não contam garagem (em qualquer pavimento, para HMV), caixa d'água/casa de máquinas/barrilete, **escadas, elevadores e antecâmaras**, **corredores comuns dos andares com unidades**, **depósitos privativos de até 2,5 m²** nos andares de garagem, e até **5% da área construída total** em lazer comum, equipamentos e funcionários. A área computável fica em ~1,08 × a privativa (→ reanálise, §2.2). Art. 200: ampliação do térreo para segurança, salubridade e lazer pode não contar (conferir).

**Código de Obras** (LC 9/2003, arts. 62–72): **faixa de arejamento A = 3 + 0,35 (Vt − 14)** em volta do volume superior e **espaço de insolação I = 3 + 0,70 (Vt − 8)** na frente das janelas de quartos e sala, sem passar da divisa (Vt ≈ nº de andares). Canto chanfrado de 3,50 m na esquina (art. 52). → reanálise, §2.1.

**Subsolo:** pode ocupar recuos e afastamentos se a laje do 1º subsolo ficar até **0,50 m** acima do passeio e sem aberturas para a rua (art. 84, IV, alterado pela LC 465/2024: conferir a redação nova). Precisa ficar ≥ 2 m acima do lençol freático (laudo de sondagem; dispensado até 500 m² construídos).

**Outros:** unidade mínima de 20 m² (art. 80) · via de pedestres até as unidades ≥ 1,20 m · fechamento da frente com 2/3 de permeabilidade visual (art. 110) · complementação da área permeável por piso drenante ou poço de recarga até 30% do total (art. 109; Res. SEPLURB 01/2019) · pergolado até 80% vazado (Código de Obras, art. 50) · pé-direito pelo Código de Obras (arts. 91–94).

---

## 4. Regimes de interesse social (padrão econômico)

Há **três camadas** que podem valer para o mesmo terreno. O motor calcula o terreno em cada uma, lado a lado.

### 4.1 EHIS pela própria LC 208 (art. 117)

Mantém as regras da zona e **aumenta a densidade máxima em 20%**: ZM1 264 · ZM2 528 · ZM4 1.056 · ZC2 600 · ZC4 1.200 (CA básico 5: 1.500) UH/ha. Unidade de até 50 m² privativos tem os incentivos da Lei 13.580/2009 e da Lei 13.083/2007 (art. 119).

### 4.2 EHIS-Cohab e EHMP-Cohab (LC 312/2021)

**Quem é quem** (LC 312, Anexo I): pelo menos **80% das unidades** para a faixa de renda bruta familiar do tipo:

| Tipo | Renda (salários mínimos) | Benefícios fiscais |
|---|---|---|
| EHIS-Cohab **Tipo A** | até 3 | sim (art. 35) + regras exclusivas do Tipo A |
| EHIS-Cohab **Tipo B** | de 3 a 6 | sim (art. 35) |
| **EHMP-Cohab** (Mercado Popular) | de 6 a 10 | **não** (art. 33) |
| EHIS-Cohab Tipo C | multirrenda, só em imóvel da União ≥ 10.000 m² | fora do nosso caso |

Os 20% restantes podem ser de outras faixas. A venda das unidades a famílias da faixa é averbada na matrícula (Declaração de Tipologia, Decreto 22.237/2022).

**O que muda para o prédio** (LC 312, art. 31, que **se sobrepõe à LC 208 em qualquer zona**, art. 39):

| Parâmetro | Regime geral (LC 208) | EHIS-Cohab A/B e EHMP-Cohab (LC 312) |
|---|---|---|
| **CA máximo** | o da zona (ZM1 1 · ZM2 2 · ZM4/ZC4 4 · ZC2 2) | **o da zona + 1,0**, "independentemente das limitações do zoneamento", respeitado Viracopos (art. 31, VIII) |
| **Densidade** | ZM1 220 · ZM2 440 · ZM4 880 · ZC2 500 · ZC4 1.000 | **1.500 UH/ha** (art. 5º; o texto cita só EHIS-Cohab: lacuna C3) |
| **Altura** | ZM1 23 m, ZM2 37 m | a lei só fala em Viracopos (lacuna C2) |
| Unidade | mínimo 20 m² | **20 a 80 m²** de área construída |
| Recuo frente e fundo / lateral de esquina | 5 m / 2 m | 5 m / 2 m (igual). **Tipo A: frente e laterais dispensáveis** com projeto de drenagem |
| **Afastamento lateral** | 0 até 10 m; 3 m acima de 10 m; cresce acima de 37 m | **3 m**, sem regra de altura (lacuna C1) |
| **Afastamento de fundo** | 0 até 10 m; **6 m** acima de 10 m; cresce acima de 58 m | **3 m** (lacuna C1) |
| Entre prédios | 6 m | **4 m** |
| Subsolo | pode ocupar recuos (laje ≤ 0,50 m) | pode ocupar **o terreno todo**, mesmas condições |
| Permeabilidade | 10% (20% acima de 5.000 m²) | **10%** |
| Comércio | (vira HCSEI) | até **15%** da área habitacional, em qualquer andar, **fora do CA** |
| **Vagas** | 1 por unidade (ZC4 dispensa) | **não obrigatórias** (§5.2) |
| EIV (estudo de vizinhança) | conforme porte | **dispensado até 200 unidades** com infraestrutura (art. 12) |
| Prazo de aprovação | normal | **90 dias**, tramitação prioritária (art. 4º) |

**O que custa** (LC 312, Anexo II):
- **Contrapartida social: 2% das unidades** doadas à Cohab, para Tipo A, Tipo B e EHMP, "independentemente da utilização do CA +1".
- **Contrapartida mitigatória** (só acima de 200 unidades, com EIV): obras equivalentes a 3% (Tipo A), 3,5% (Tipo B) ou 4% (EHMP) do custo da obra, calculado pelo **CUB R8-N** desonerado × área total.
- Garantia das obras do TAC (dinheiro, hipoteca, seguro ou fiança) antes do alvará.

**Benefícios fiscais** (só Tipos A e B): art. 3º da Lei 13.580/2009, conferido no texto oficial. Para compradores de até 6 salários mínimos cadastrados na SEHAB ou na Cohab: isenção de **taxas e emolumentos** (diretrizes, análise, aprovação e Habite-se), de **ITBI na primeira venda** e de **ISS da obra** (do protocolo ao Habite-se). IPTU isento para MCMV até 3 salários mínimos (LC 558/2025). → reanálise, §2.6.

**Outorga onerosa:** a LC 312 não fala. O Plano Diretor (arts. 60 e 62) define EHIS como unidades para as Faixas 1 e 2 do MCMV e dá isenção de outorga se 5% a 30% das unidades forem da Faixa 1; a LC 208 (art. 184, I) isenta EHIS. O PLC 42/2026 foi vetado; o PLC 98/2026 mantém a isenção. Tipo A: isento; EHMP: paga; **Tipo B: a confirmar** (lacuna C4, → reanálise, §2.4).

**Como se aprova** (Roteiro EHIS-Cohab; Decreto 22.237/2022; fluxo de set/2026):
1. **Certidão Informativa da Cohab**: grátis, pedida por e-mail com carta de intenções, KMZ do terreno e procuração; sai em até 15 dias úteis e vale 6 meses. Traz diretrizes e restrições da área.
2. **Contrato de Adesão de Parceria** com a Cohab (SPE ou outra forma); a aprovação sai em nome da SPE ou da Cohab.
3. **Anuência prévia da Cohab** antes da análise da Secretaria de Urbanismo (fluxo novo, set/2026).
4. EIV (se > 200 unidades) → Parecer de Viabilidade (válido 4 anos) → TAC → alvará de execução.
5. Unidades da contrapartida transferidas à Cohab até 60 dias após o Habite-se (CCO).

**Caso real para conferir o motor:** TAC do EIV 2024.19.0008 (publicado pela Cohab em fev/2026): **HMV-EHIS-Cohab Tipo B**, terreno de **2.974,75 m²**, **torre única de 17 pavimentos**, **108 unidades** de 2 dormitórios, **6.624,20 m²** de área total construída (Jardim Nova Conceição). Se esse terreno estiver em ZM2, os 17 pavimentos mostram que o teto de 37 m não vale no regime Cohab (fecha a lacuna C2).

---

## 5. Vagas: quantas a lei exige e quantas cabem

As vagas costumam decidir o número de apartamentos. O motor calcula as duas coisas e mostra quem manda:
- **vagas exigidas** = f(nº de unidades, regime, zona);
- **vagas que cabem** = f(geometria do lote, envelope, térreo, nº de subsolos, rampa).

E devolve: **nº máximo de unidades = menor entre CA, densidade, envelope e vagas (pela proporção que você escolher)**.

### 5.1 Regime geral (LC 208, Anexo V e arts. 92–106; Roteiro HMV)

| Regra | Valor | Fonte |
|---|---|---|
| Vagas de carro | **1 por unidade** (ZC4: dispensado) | Roteiro HMV; Anexo V, Tab. 1 |
| Moto/bicicleta | 1 a cada 20 unidades, **somadas** ao mínimo | Roteiro HMV; LC 465/2024 |
| Rotativa/visitantes | 1 a cada 20 unidades, **obrigatória** (a dispensa da LC 465/2024, art. 98, §4º, vale só para uso não residencial) | Roteiro HMV; LC 465/2024 |
| PCD | 2% do total, **incluídas** no mínimo | Roteiro HMV; Res. 02/2020 |
| Idoso | Lei Municipal 14.990/2015, incluídas no mínimo (percentual a confirmar) | art. 97, §6º |
| Vaga pequena ("P") | no máximo **50%** das vagas | art. 97, §3º |
| Vaga presa (gaveta) | só até 2 carros para liberar um 3º; **entre unidades diferentes exige manobrista** | art. 104 |
| Dimensões | tabela do art. 97 (provavelmente P 2,20 × 4,00 · M 2,50 × 4,50 · G 2,50 × 5,00, como na LC 312: **conferir**); vaga paralela +1,00 m no comprimento e +0,25 m na largura | art. 97 |
| Circulação | 2,75 m por sentido, altura livre 2,10 m; mão única permitida até 60 carros; largura de manobra pelo ângulo da vaga (tabela do art. 103) | arts. 102–103 |
| Rampa | declividade máx. **20%**; trecho plano de 2 m no início da rampa (conferir redação) | art. 106; Roteiro HMV |
| Vias internas | declividade máx. 12% | art. 106 |
| Acesso | simples ≥ 3,50 m; duplo ≥ 7,00 m; separado do acesso de pedestres | arts. 92, 95 |
| **Acesso em esquina** | a **≥ 6 m** do ponto de interseção das guias | art. 95, I |
| Guia rebaixada | até 8 m por trecho, mín. 3,50 m; soma ≤ **50% da testada** (testada ≥ 16 m); 5 m de guia alta entre trechos | art. 96 |
| Acumulação e desaceleração | Anexo V, Tabelas 3, 4 e 5, entre o alinhamento e a guarita | arts. 93–94 |
| Vagas no recuo | regra a confirmar no texto consolidado (LC 465/2024 tratou de vagas nos recuos) | — |

### 5.2 EHIS-Cohab e EHMP-Cohab (LC 312, art. 6º)

- **Podem não ter vagas.** Num empreendimento de baixo impacto (até 200 unidades), não prever vagas depende de estudo ou aval da Emdec, **exceto** se houver **≥ 0,5 vaga por unidade** (Tipos A e B) ou se for na ZC4.
- **Vagas em gaveta permitidas** (sem a exigência de manobrista do regime geral).
- **Vagas descobertas podem ficar nos recuos e afastamentos.**
- Mistura livre de tamanhos: pequeno 2,20 × 4,00 · médio 2,50 × 4,50 · grande/idoso 2,50 × 5,00 · moto 1,00 × 2,00 (altura livre 2,30 m). Não diz se o limite de 50% de vagas pequenas vale (lacuna C5).
- Vagas de PCD e idoso continuam obrigatórias, mesmo sem estacionamento.

### 5.3 Como o motor conta as vagas que cabem

1. **Térreo descoberto** (Cohab: inclusive nos recuos e afastamentos) e **térreo coberto** sob o embasamento, descontados portaria, lazer, área permeável, acesso e acumulação.
2. **Subsolos**: retângulo útil = lote (ou lote inteiro, no regime Cohab) menos rampa; fileiras de vagas a 90° com circulação; testa também 45°/60° quando o lote é estreito.
3. **Rampa**: comprimento = desnível ÷ 20% + trechos planos; consome área em todos os níveis por onde passa.
4. Resultado por nível e total, com a regra que manda (P ≤ 50%, PCD 2%, gaveta permitida ou não).
5. Referência rápida, até o motor existir: **25 a 30 m² por vaga** com circulação num subsolo bem desenhado.

---

## 6. Terreno de esquina: o que vale e como reduzir recuo

**O que a lei manda (regime geral):**
- **Escolher qual rua é a "frente":** testada é o alinhamento do **acesso principal de pedestres** (art. 2º, LII, a). A frente leva **5 m**. A outra rua é **recuo lateral: só 2 m**. Escolher bem a frente muda o envelope.
- **Fundo vira lateral:** em esquina, o afastamento de fundo é o lateral (**3 m em vez de 6 m**, acima de 10 m) (art. 2º, I, f).
- **Curva de concordância** entre os recuos das duas ruas: raio `rR = rA − (R1 + R2)/2` (art. 2º, XLIII, e). Quanto maiores os recuos, menor a curva: o canto perde pouco.
- **Testada medida** do ponto de interseção das tangentes da curva da guia até a outra divisa (art. 2º, LII, b).
- **Acesso de carros a ≥ 6 m da esquina** (art. 95). Se o raio da guia passar de 30 m, não é considerada esquina.

**Alavancas para reduzir recuo ou ganhar área:**

| Alavanca | Ganho | Onde vale |
|---|---|---|
| Escolher a frente pela rua mais curta (ou pela que deixa a torre mais eficiente) | 5 m numa rua e 2 m na outra, em vez de 5 + 5 | qualquer esquina |
| Fundo da esquina como lateral | 3 m em vez de 6 m acima de 10 m | qualquer esquina |
| Embasamento até 10 m colado nas divisas | 0 m de afastamento (janelas a 1,50 m) | regime geral |
| Fruição pública de alargamento | recuo facultativo até 10 m de altura | ZC2, ZC4 (obrigatória na ZC4 e APG Centro) |
| Subsolo nos recuos (laje ≤ 0,50 m acima do passeio) | garagem ocupa o lote inteiro | todas |
| Portaria ≤ 10 m² no recuo | portaria sem gastar área útil | todas |
| **EHIS-Cohab Tipo A** | **recuo de frente e laterais dispensável** (com projeto de drenagem) | regime Cohab |
| EHIS-Cohab | vagas descobertas nos recuos e afastamentos | regime Cohab |
| Lote anterior a 2018 | HMV mesmo abaixo da testada/área mínimas | lotes antigos |

---

## 7. Exemplo: o mesmo lote nos dois regimes

Lote de 30 × 50 m (1.500 m²) em ZM2, meio de quadra, CA básico 1. Ordem de grandeza: os números finais saem do motor.

| | Mercado (LC 208) | EHIS-Cohab Tipo B (LC 312) |
|---|---|---|
| CA máximo | 2 → **3.000 m²** computáveis | 3 → **4.500 m²** |
| Densidade | 440/ha → **66 UH** | 1.500/ha → **225 UH** |
| Unidade | livre (≥ 20 m²) | 20 a 80 m² |
| Altura | 37 m | só Viracopos (lacuna C2) |
| Torre (planta por andar) | 24 × 39 m = **936 m²** (3 m laterais, 6 m fundo) | 24 × 42 m = **1.008 m²** (3 m laterais, 3 m fundo) |
| Embasamento até 10 m | 30 × 45 m, colado nas divisas | 24 × 42 m se os 3 m valerem desde o chão (lacuna C1) |
| Unidades (com ~50 m² computáveis cada, ~40 m² privativos) | ~**60** | ~**90** |
| Vagas exigidas | ~60 + 3 motos | **≥ 45** (0,5 por unidade) para dispensar o estudo da Emdec; menos que isso com estudo |
| Vagas que cabem | ~50 por subsolo de 1.500 m² → 1 subsolo + térreo | 45 em 1 subsolo |
| Custo extra | outorga sobre 1.500 m² (CA 1 → 2) | 2% das unidades para a Cohab (~2 aptos); sem outorga (a confirmar) |
| Quem compra | livre | 80% para renda de 3 a 6 salários mínimos |

---

## 8. Lacunas (o motor usa a leitura conservadora até alguém confirmar)

| ID | Pergunta | Leitura conservadora | Quem responde |
|---|---|---|---|
| L01 | Nas fórmulas acima de 37/58 m, "h" é a altura do prédio inteiro ou de cada trecho? | prédio inteiro | SEPLURB / arquiteto |
| L02 | Densidade com número fracionário: arredonda para baixo? | para baixo | SEPLURB |
| C1 | No regime Cohab, o afastamento de 3 m vale desde o térreo ou só acima de 10 m, como na LC 208? | desde o térreo | Cohab (Certidão Informativa) |
| C2 | No regime Cohab, o teto de altura da ZM1 (23 m) e da ZM2 (37 m) continua valendo? | continua, mas **tende a não valer**: LC 312, art. 31, VIII ("independentemente das limitações do zoneamento") + caso real de 17 andares; falta a zona do caso | Cohab |
| C3 | A densidade de 1.500 UH/ha vale para EHMP-Cohab? | não (usa a da zona) | Cohab |
| C4 | EHIS-Cohab e EHMP-Cohab pagam outorga onerosa sobre o CA acima do básico? | Tipo A isento (com 5–30% na Faixa 1); EHMP paga; **Tipo B a confirmar** | Cohab (LC 189 já lida) |
| C5 | No regime Cohab, vale o limite de 50% de vagas pequenas? | vale | Cohab / Emdec |
| C6 | EHIS-Cohab em zona sem HMV (ZR): permitido? | não | Cohab |
| C7 | Contrapartida de 2%: arredonda para cima? | para cima | Cohab |
| V1 | Vaga rotativa/visitante continua obrigatória depois da LC 465/2024? | **resolvida: obrigatória** (dispensa só para não residencial) | — |
| V2 | Dimensões e larguras de manobra do regime geral (tabelas dos arts. 97 e 103) | as da LC 312 | texto consolidado |

Lacunas novas (Código de Obras, outorga, remembramento, MCMV): CO1–CO3, O1–O3, E1, R1, M1 e A1 em [`reanalise-legislacao-e-ospa.md`](reanalise-legislacao-e-ospa.md), §3.

---

## 9. O que falta para fechar o mapa

1. **Texto consolidado da LC 208** com as alterações (LC 465/2024 e outras), **Anexo V** inteiro e a **tabela do CA básico** (art. 67). A Biblioteca Jurídica de Campinas tem a versão atualizada; ela só abre do Brasil.
2. **Decreto 22.237/2022** (regulamenta a LC 312), **Lei 13.580/2009** (art. 3º), LC 189 (isenção de outorga para HIS), LC 295/2020 (APA), LC 550/2025 (PIDS).
3. **Código de Obras** (LC 9/2003): arts. 50, 53, 54 ("percentagem P"), 91–94 (pé-direito), 131 (manobra).
4. **Resoluções e ordens de serviço da SEPLURB** citadas no roteiro: Res. 01/2019 (área permeável), Res. 02/2020 (vagas), O.S. 04/2019 (dimensões de vagas), O.S. 01/2021.
5. **Ficha Informativa** de 3 a 5 lotes reais e a **Certidão Informativa da Cohab** de pelo menos um, para fechar as lacunas C1–C7 com um caso concreto.

## Fontes

- LC 312/2021 — [PDF oficial (Prefeitura, no site da Cohab)](https://www.cohabcp.com.br/wp-content/uploads/2021/10/lei_complementar_312_de_15_10_2021.pdf)
- Roteiro técnico EHIS-Cohab V04 — [Cohab Campinas](https://www.cohabcp.com.br/wp-content/uploads/2024/08/Roteiro_Tecnico_EHIS-COHAB_V04_2024.pdf)
- TAC EHIS-Cohab Tipo B (caso real) — [Cohab Campinas](https://www.cohabcp.com.br/wp-content/uploads/2026/02/320_Termo_de_Acordo_e_Compromisso.pdf)
- Roteiro de análise HMV — [Prefeitura de Campinas](https://portal-adm.campinas.sp.gov.br/sites/default/files/servicos/Roteiro,%20Checklist%20-%20HMV.pdf)
- Minuta de alteração da LC 208 (2023, base da LC 465/2024) — [Prefeitura de Campinas](https://portal-adm.campinas.sp.gov.br/sites/default/files/secretarias/arquivos-avulsos/3628/2023/08/25-125855/Minuta%20PLC%20alteracao%20208_2018.pdf)
- Novo fluxo de aprovação de EHIS (set/2026) — [AACR](https://www.aacr.org.br/noticias/campinas-define-novo-fluxo-para-aprovacao-de-empreendimentos-habitacio)
- LC 208/2018, texto original — cópia de LeisMunicipais (maio/2025) no repositório `gustavojdp/PI5-SI-2025-T03`
