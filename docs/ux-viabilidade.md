# UX: estudo de terreno da AGEO

> Como a ferramenta vai ser por fora: telas, caminhos e visual.
>
> - **Referência de telas:** OSPA place. As telas foram vistas no vídeo de demonstração e nas imagens do site oficial (ospa.com.br/place).
> - **Visual:** design system da AGEO, o mesmo do Leitor de projetos (`obra.html`, "guia visual"). Cores, fonte, cantos, celular primeiro.
> - **Protótipo clicável, com números fictícios:** [`viabilidade/ux/prototipo.html`](../viabilidade/ux/prototipo.html).
>
> Complementa o plano ([`plano-viabilidade-campinas.md`](plano-viabilidade-campinas.md), §8 Interface) e a reanálise ([`reanalise-legislacao-e-ospa.md`](reanalise-legislacao-e-ospa.md)).
>
> Status: planejamento · 02/12/2026.

---

## 0. A ideia em uma frase

**O mapa é a tela.** Você toca no lote e a resposta aparece por cima: **"cabem 60 apartamentos, limitado pelas vagas"**. A mesma conta aparece no regime de mercado e no da Cohab, lado a lado, e cada número abre a lei de onde saiu.

A OSPA responde primeiro "quanto dá de lucro". Nós respondemos primeiro **"quantos apartamentos cabem e o que está segurando"**. O dinheiro vem logo depois, na mesma tela.

---

## 1. O que as telas da OSPA ensinam

O que se vê no vídeo de demonstração e nas imagens públicas da OSPA place, e o que fazemos com cada coisa:

| Na OSPA | O que faz | No nosso |
|---|---|---|
| **Trilho de ícones** à esquerda: Novo, Estudo do lote, Painel de estudos, Camadas, Filtros, Parceiros | navegação fixa, sempre visível, ícone + nome curto | **igual**, na cor da marca AGEO: Novo, Estudo, Estudos, Camadas, Leis. Filtros fica para depois. No celular vira **abas embaixo**, como no Leitor |
| **Cidade + endereço** no topo | seletor de cidade e busca | **só Campinas**. Busca por endereço, **código cartográfico** (o da Ficha Informativa) ou coordenadas, e o botão **"Estou no terreno"** (GPS) |
| **"Clicar" / desenhar** no canto | modo de escolha do lote | **Clicar lote · Desenhar · Juntar lotes · Importar** (DXF/KML) |
| **Mapa 3D cinza**, com o lote escolhido em cor chapada | contexto do entorno | **igual**: prédios em cinza claro; o lote com **contorno laranja** (o "selecionado" da AGEO); o volume em **azul translúcido** |
| **Painel do estudo** (gaveta à esquerda): miniatura, nome, salvar, compartilhar; seções Informações, Legislação, Viabilidade volumétrica | o estudo em sanfona | **gaveta com abas**: Resumo, Lote, Regras, Envelope, Prédio, Vagas, Dinheiro, Conferência. Mais fácil de achar do que uma sanfona longa |
| **Desenho explicativo** dos recuos (frente, lateral, fundo, alturas h1/h2/h3) + botão **"Gerar envelope"** | ensina a regra antes do número | **igual**, desenhado com os números do lote |
| **"Restrições volumétricas"**: altura máxima alcançada, nº de pavimentos, com olho para mostrar/esconder no 3D | o teto | **igual**, com a **regra que manda** em cada face |
| **"Potencial volumétrico estimado"**: slider de pavimentos → área por andar, área total, taxa de ocupação | brincar com a altura | **igual**, mas o slider também mexe em **unidades e vagas** |
| **Cartão flutuante "Indicadores viabilidade"**: ROI, VGV, margem, lucro | o resultado sempre à vista | **barra de resultado**: **apartamentos · andares · vagas · VGV · margem**, com "limitado por" |
| **Camadas** com legenda, cor da geometria e "desativar tudo" (bens tombados, envoltórias CONDEPHAAT/CONPRESP/IPHAN, ocorrência arqueológica) | o que pesa sobre o lote | **igual**: zoneamento, lotes, córregos e APP, diretriz viária, patrimônio, Viracopos, perímetros (Habita Centro, APA), lançamentos |
| **Lançamentos** como círculos no mapa | a concorrência e o preço por m² | **igual**, com a **faixa do MCMV** de cada lançamento |
| **Controles do mapa**: mapa base, 2D/3D, bússola, zoom, régua | o básico | **igual** |
| "O que achou desta funcionalidade?" | coleta opinião | **"Achei um erro nesta regra"**: anota a divergência para corrigir a base legal |
| Painel de **dashboards** (empresas, ônibus, gráficos) | entorno socioeconômico | **depois** (fase 3). O que importa já: escola, creche e transporte, porque pesam no EIV e na venda |

**O que a OSPA não tem e é o nosso forte** (fica visível desde a primeira tela):
1. **"Quem manda"**: CA, densidade, envelope e vagas em quatro barras. A menor manda e fica destacada.
2. **Regimes lado a lado:** Mercado (LC 208), Cohab Tipo B, Cohab Tipo A, EHMP.
3. **Cenário de lei:** lei vigente × PLC 98/2026, uma chave global.
4. **Lacunas à vista:** selo laranja "a confirmar" com a leitura conservadora usada.
5. **Vagas** calculadas (exigidas × cabem), não só área.
6. **Conferência** pelo roteiro do analista da Prefeitura.

---

## 2. Para quem e onde

| Quem | Onde | O que precisa |
|---|---|---|
| **Você, no terreno** | celular, em pé na calçada | resposta em **30 segundos**: zona, pode prédio?, quantos apartamentos (mercado e Cohab), altura, recuos. Salvar para ver depois |
| **Você e os sócios, no escritório** | computador | o estudo inteiro: conferir o lote, mexer nas premissas, ver o 3D, vagas, dinheiro, comparar terrenos, exportar |
| **O arquiteto** | PDF ou link só de leitura | as regras com os artigos, o envelope com cotas, as premissas e as lacunas que ele precisa confirmar |

---

## 3. Caminhos principais

**J1 · No terreno (celular)**
1. Abre o app: o mapa já centraliza onde você está. **"Estou no terreno"** marca o ponto.
2. Toca no lote → o lote acende (contorno laranja) e sobe um **cartão** com zona, área e **"até 60 aptos (mercado) · 92 (Cohab B)"**.
3. Puxa o cartão para cima → **ficha rápida**: quem manda, altura, recuos, vagas, alertas.
4. **Salvar** (com nome e foto opcional). Fim.

**J2 · No escritório (computador)**
1. Abre o estudo salvo.
2. **Lote**: confere medidas, escolhe a **frente** (na esquina, a ferramenta sugere a que dá mais) e corrige com a Ficha Informativa (zona, CA básico, código).
3. Escolhe o **regime** e o **cenário de lei** no topo.
4. **Premissas**: área do apartamento, aptos por andar, subsolos, preço por m². Os padrões já vêm preenchidos.
5. Passa pelas abas **Envelope → Prédio → Vagas → Dinheiro**, mexendo no slider de andares e de subsolos.
6. **Conferência**: o que está OK, o que ajustar, o que confirmar.
7. **Exportar PDF** ou **Abrir no simulador F&F**.

**J3 · Comparar terrenos.** A lista de estudos funciona como tabela, uma linha por terreno: zona, área, apartamentos (mercado/Cohab), quem manda, VGV, margem e **R$ de terreno por apartamento**. Ordena por qualquer coluna e marca os favoritos.

**J4 · Juntar lotes.**
1. Modo "Juntar lotes": você toca dois ou mais lotes vizinhos.
2. Aparece o lote somado e o **antes × depois**: apartamentos, testada, envelope. Também o que **se perde**: a tolerância de lote antigo e os degraus de EIV e gleba.
3. "Usar este lote" cria o estudo.

**J5 · A lei mudou.** Uma faixa no topo do estudo avisa: "calculado com a base de 02/12/2026; desde então mudou: densidade da ZM2". Um botão recalcula, e o resultado antigo fica guardado para comparar.

**J6 · Achei um erro.** Em qualquer número, **"Achei um erro"** abre um campo com o que você esperava e de onde vem (Ficha, arquiteto, analista). Vai para a lista de revisão da base legal, nunca muda a regra sozinho.

---

## 4. Mapa de telas

```
Mapa (início)
├── Escolher lote: Clicar · Desenhar · Juntar lotes · Importar
├── Cartão do lote (celular) / Ficha rápida
│   └── Estudo (gaveta com abas)
│       ├── Resumo        número grande, quem manda, regimes lado a lado, alertas
│       ├── Lote          medidas, frente, esquina, restrições, remembramento
│       ├── Regras        parâmetro → valor → artigo (mercado e Cohab; cenário de lei)
│       ├── Envelope      3D, cortes, recuos por face, faixa A e espaço I
│       ├── Prédio        planta-tipo, andares, áreas, núcleo, bombeiros
│       ├── Vagas         exigidas × cabem, por nível; subsolos
│       ├── Dinheiro      VGV com teto MCMV, custos, outorga, CS, margem, terreno máximo
│       └── Conferência   roteiro do analista (OK / ajustar / não se aplica) + lacunas
├── Estudos (lista e comparação)
├── Camadas
└── Leis (base em vigor, versões, radar, lacunas)

Em qualquer tela: "Por que?" (explicação de um número) · Premissas · Exportar
```

---

## 5. As telas

### 5.1 Mapa (início)
- **Topo, à esquerda:** busca única ("endereço, código cartográfico ou coordenada") + botão **"Estou no terreno"**.
- **Topo, à direita:** modo de escolha (**Clicar lote** ativo, Desenhar, Juntar, Importar) e, quando há estudo aberto, as chaves globais **Regime** e **Cenário de lei**.
- **Embaixo, à direita:** mapa base (ruas / foto aérea), **2D/3D**, bússola, zoom, régua.
- **Sem lote escolhido:** uma dica discreta: "Toque num lote para ver o que cabe".
- **Primeiro uso:** o mapa abre em Campinas com o zoneamento ligado.

### 5.2 Escolher e confirmar o lote
- **Clicar:** pega o lote do mapa da Prefeitura. Se o mapa da Prefeitura não responder (ele só abre do Brasil), aparece **"Não achei o lote no mapa. Desenhe ou digite da Ficha Informativa."**
- **Desenhar:** toques nos vértices, medidas aparecendo em cada lado, fecha no primeiro ponto.
- **Juntar:** toques em lotes vizinhos. Lotes que não encostam ficam cinza.
- **Importar:** DXF, KML ou lista de coordenadas.
- **Confirmação:**
  - área, testada e lados;
  - **qual rua é a frente** (na esquina, as duas opções com o número de apartamentos de cada uma);
  - zona (do mapa ou digitada) e CA básico da Ficha.
  - Botão **"Estudar este lote"**.

### 5.3 Ficha rápida (o cartão que sobe)
- **Linha 1:** apelido do lote · zona · área.
- **Número grande:** **"até 60 apartamentos"** + selo **"limitado pelas vagas"**.
- **Regimes em fila:** Mercado 60 · Cohab B 92 · Cohab A 92 · EHMP 66 (toque troca o regime; no EHMP manda a densidade da zona, pela leitura conservadora da lacuna C3).
- **Quatro barras de "quem manda":** CA, densidade, envelope, vagas. A menor em azul cheio, as outras em cinza.
- **Altura** (andares e metros), **recuos** (frente, laterais, fundo) e **vagas** (exigidas e que cabem).
- **Alertas** (no máximo 3), cada um com selo laranja. Exemplos: "zona permite só 37 m"; "acima de 8 andares, quartos não podem dar para a divisa lateral"; "201 apartamentos exigem EIV".
- **Botões:** **Abrir estudo** (principal) e **Salvar**.

### 5.4 Estudo (a gaveta)
**Barra de resultado**, presa no topo da gaveta (no computador, também flutua no mapa, como os indicadores da OSPA): **apartamentos · andares · vagas · VGV · margem**. Ela muda na hora, quando se mexe em qualquer coisa.

| Aba | O que mostra | Como se mexe |
|---|---|---|
| **Resumo** | o número grande e o "limitado por"; as quatro barras; **tabela de regimes** (mercado, Cohab A, Cohab B, EHMP: apartamentos, andares, vagas exigidas, outorga, contrapartida, quem manda); alertas | trocar regime; ligar "comparar cenários de lei", que mostra a coluna PLC 98 ao lado |
| **Lote** | desenho com medidas, frente escolhida, **chanfro de 3,50 m** na esquina, camadas que tocam o lote (córrego, diretriz viária, patrimônio, Viracopos), lote antigo ou novo | trocar a frente; editar vértices; juntar com o vizinho |
| **Regras** | lista **parâmetro → valor → fonte (artigo)**: CA mín/básico/máx, densidade, altura, recuos, afastamentos, permeabilidade, vagas, área mínima da unidade. Na Cohab, o que muda fica marcado "LC 312" | nada (é a lei); "Achei um erro" em cada linha |
| **Envelope** | o 3D do volume máximo com cotas; **desenho explicativo** dos recuos e afastamentos, à moda da OSPA, com os números do lote; **cortes**; faixa A e espaço I por face (até que andar cada face aceita quarto ou sala) | olho para mostrar/esconder camadas do volume; girar; cortar |
| **Prédio** | implantação (torre única, duas torres, lâmina); planta-tipo (aptos por andar, área privativa); **slider de andares** (como o "potencial volumétrico" da OSPA); quadro de áreas (privativa, computável, total); escada, elevador, bombeiros | slider de andares; aptos por andar; área do apartamento |
| **Vagas** | **exigidas × cabem**, por nível (térreo, subsolo 1, 2…); regras aplicadas (P ≤ 50%, PCD 2%, rotativa 1/20, gaveta na Cohab); desenho do subsolo | **slider de subsolos**; vagas por apartamento (Cohab); usar ou não o térreo |
| **Dinheiro** | **VGV** (preço por m² × área, com **teto da faixa do MCMV** por unidade); custos (obra pelo CUB, terreno, **outorga** nos dois cenários, **contribuição social**, projetos, marketing, corretagem, RET; isenções no regime Cohab); lucro, margem, ROI; **quanto dá para pagar pelo terreno** com a margem desejada | preço por m², custo por m², terreno (dinheiro ou permuta), margem-alvo; botão **"Abrir no simulador F&F"** |
| **Conferência** | o **roteiro do analista** da Prefeitura, item a item (OK / ajustar / não se aplica) com o artigo; as **lacunas** que tocam este lote, com a leitura usada e quem responde | marcar como conferido; anexar nota |

### 5.5 "Por que?"
Toque em qualquer número abre uma folha pequena com:
- **a conta**, com os valores (ex.: "3.000 m² computáveis ÷ 48,6 m² por apto = 61");
- **a regra**, com o trecho da lei e o link do PDF oficial;
- **a lacuna**, se houver (selo laranja + leitura conservadora);
- **"Achei um erro"**.

### 5.6 Premissas
Uma folha só, com os padrões já preenchidos e um "voltar ao padrão" em cada campo:
- área privativa do apartamento;
- aptos por andar;
- fator computável (1,08);
- piso a piso (2,88 m);
- subsolos;
- vagas por apartamento (Cohab);
- m² por vaga;
- preço por m²;
- teto da faixa do MCMV;
- CUB;
- valor do m² de terreno para a outorga (Mapa de Valores);
- terreno (preço, dinheiro ou permuta).

Quando uma premissa foge do padrão, o estudo mostra um ponto laranja em "Premissas".

### 5.7 Estudos (lista e comparação)
Tabela no computador, cartões no celular:
- foto ou miniatura;
- nome, zona e área;
- **apartamentos (mercado / Cohab)** e quem manda;
- VGV, margem e **R$ de terreno por apartamento**;
- data e versão da base legal; selo **"a lei mudou"** quando for o caso.

Selecionar dois ou três estudos abre **Comparar**, com colunas lado a lado.

### 5.8 Camadas
Grupos com liga/desliga, legenda e "desativar tudo", como na OSPA:
- **Lei:** zoneamento, macrozonas, perímetros (Habita Centro, APA, bairros protegidos).
- **Restrições:** córregos e APP, diretriz viária, patrimônio, Viracopos e Amarais, áreas contaminadas.
- **Mercado:** lançamentos econômicos (preço por m², faixa do MCMV).
- **Base:** lotes, prédios existentes, curvas de nível.
- No fim da lista: "Sentiu falta de uma camada? Anote aqui."

### 5.9 Leis
- A **base em vigor** (data, versão), cada regra com o artigo.
- **Versões anteriores** e o que mudou.
- **Radar:** o que está tramitando (PLC 98/2026, PLC 80/2026) e onde olhar.
- **Lacunas abertas**, com quem responde.

### 5.10 PDF
O PDF segue a ordem do relatório do plano (§9): Terreno → Legal → Produto → Áreas → Custo → Receita → Retorno → Conferência → Lacunas → Fontes. Visual AGEO, com o logo azul e a data da base legal no rodapé.

---

## 6. O design system da AGEO aplicado

A base é o **guia visual do Leitor** (`obra.html`), com as mesmas cores, fontes e componentes. Assim, as ferramentas da AGEO ficam com cara de família.

**Cores da marca**

| Uso | Cor |
|---|---|
| **Azul AGEO** (Shark Blue): marca, navegação, ações, item ativo, botão principal, barra que manda | `#1C48A4` (escuro `#163A85`, claro `#EDF1FA`, borda `#D6DFF2`) |
| **Laranja AGEO** (Lava Orange), **pouco**: lote selecionado, marcador do item ativo, pendências, lacunas "a confirmar" | `#EB6D4E` (texto `#C4502F`) |
| Conferido / OK | `#3E7A55` |
| Fundo, superfície, linha, texto, texto secundário | `#FAFAF8`, `#FFFFFF`, `#E4E2DD`, `#1D1C1A`, `#67655F` |

**Cores no mapa e no 3D**
- **Prédios existentes:** cinza claro, como na OSPA. O entorno não compete com o lote.
- **Lote escolhido:** contorno **laranja** de 2 px e preenchimento laranja bem claro.
- **Envelope (volume máximo):** **azul translúcido** com arestas azuis.
- **Prédio proposto:** azul cheio por dentro do envelope.
- **Recuos e afastamentos:** faixas tracejadas em cinza escuro, com a cota.
- **Zonas:** tons apagados, um por família (residencial, mista, centralidade, atividade econômica). A cor forte fica só para o lote e o volume.
- **Restrições:** hachura (córrego e APP em verde-água, patrimônio em ocre, Viracopos em contorno roxo).
- **Lançamentos:** círculos neutros; o tamanho é o preço por m², o anel é a faixa do MCMV.

**Tipografia e forma**
- **IBM Plex Sans**; números com algarismos alinhados (tabulares); **IBM Plex Mono** para códigos (código cartográfico, artigo).
- Cantos de **4 px**, **linhas finas** no lugar de sombra. Sombra só em cartões que flutuam sobre o mapa.
- Texto de 13 px no computador e 14 px no celular; títulos de seção em 11–12 px, cinza.

**Componentes reaproveitados do Leitor**

| Componente | No Leitor | Aqui |
|---|---|---|
| `kpis` | indicadores da obra | barra de resultado |
| `seg` | escolha de vista | regime e cenário de lei |
| `tgl` | liga/desliga | camadas do volume |
| `list .it` com `status` (OK / atenção / neutro) | conferência | conferência e alertas |
| `peek` | cartão do elemento no celular | cartão do lote |
| `sheet` | folha por baixo | ficha rápida, "Por que?", premissas |
| `tabbar` | abas do celular | abas do celular |
| `badge` | pendências | lacunas |
| `insp` | ficha do elemento | gaveta do estudo |

**Layout**
- **Computador:** trilho de ícones azul (72 px, com o logo branco no topo), **gaveta do estudo de 400 px**, mapa no resto.
  - **Diferença consciente em relação ao Leitor:** a barra lateral de 248 px vira trilho, porque o mapa precisa de largura. É o mesmo arranjo da OSPA.
- **Celular:**
  - barra do topo azul com o logo;
  - mapa em tela cheia;
  - abas embaixo: **Mapa · Estudo · Estudos · Camadas · Mais**;
  - o lote sobe como cartão, e o estudo abre como folha que cobre 85% da tela.

---

## 7. Estados e textos

| Situação | O que aparece |
|---|---|
| Fora de Campinas | "Este ponto está fora de Campinas." |
| Zona sem prédio (ZR, ZAE, bairro protegido) | cartão com **"Prédio não é permitido nesta zona"** + o que é permitido + o artigo. Mesmo assim mostra o regime Cohab, se couber (lacuna C6) |
| Lote menor que o mínimo | "Lote novo precisaria de 1.000 m². Se o lote existe desde antes de dez/2018, a regra não se aplica." + pergunta: "O lote é antigo?" |
| Mapa da Prefeitura fora do ar | "Não consegui falar com o mapa da Prefeitura." + **Desenhar** / **Digitar da Ficha** |
| Lacuna | selo laranja **"a confirmar"** + "usei a leitura mais segura: …" |
| Cenário PLC 98 ligado | faixa fina no topo: "Cenário: PLC 98/2026 (em tramitação). Não é a lei em vigor." |
| Calculando | barra de resultado com traços no lugar dos números (nunca número velho piscando) |

**Regras de texto**
- Português simples, com verbos: "cabem", "falta", "confirme". Nada de "parâmetro urbanístico incidente".
- Todo número com unidade. Todo resultado com o **"limitado por"**.
- Alerta diz **o que fazer**: "use 2 subsolos para chegar a 61 apartamentos".

---

## 8. Fora por enquanto
- **Filtros de prospecção** ("quais lotes cabem 100 apartamentos"): depende da base de lotes da Fase 0.
- **Dashboards** do entorno, **chat** sobre a lei, **parceiros**, outras cidades.
- **Aplicativo instalável** (offline): o mesmo caminho do Leitor, depois.

---

## 9. Decisões que são suas
1. **Celular ou computador primeiro?** Proposta: os dois desde o início. No celular, mapa + ficha rápida completos; as abas do estudo também funcionam, mas o estudo longo é feito no computador.
2. **Quem mais usa?** Sócios, arquiteto, corretor de terreno? Isso muda o "compartilhar" e o PDF.
3. **O primeiro número que você olha.** Proposta: apartamentos e quem manda; depois margem e **R$ de terreno por apartamento**. Se for outro, ele sobe para o topo.
4. **Nome da ferramenta.** Sugestão: **AGEO Terrenos**.

---

## 10. O protótipo

[`viabilidade/ux/prototipo.html`](../viabilidade/ux/prototipo.html) abre no navegador, sem instalar nada. Mostra:
- **computador**: o mapa 3D, a gaveta do estudo com as abas e a barra de resultado. As chaves **Regime** e **Cenário de lei** mudam números, barras e o volume;
- **celular**: o cartão do lote, a ficha rápida e o "Por que?".

**Os números são de um lote fictício** (30 × 50 m em ZM2, meio de quadra) e as contas seguem a reanálise. Preço, CUB e custos são **ilustrativos**. Nada ali é cálculo do motor.
