# Piso intertravado das garagens (Reserva Paulicéia)

> **Decisão do proprietário (28/11/2026):** o piso das garagens do subsolo e do térreo é de bloco intertravado de concreto, com a paginação padrão desse tipo de bloco.
>
> **Objetivo:**
> - paginação bloco a bloco, no 3D e em planta;
> - quantitativo de blocos, cortes e camadas;
> - conferência;
> - preço SINAPI.

Atualizado em 28/11/2026.

## 1. O que o projeto tem

| Fonte | O que diz da garagem |
|---|---|
| Arquitetura (prancha 01) | Contorno, pilares, vagas, portões, níveis: subsolo -2,65 e térreo +0,08, todo em nível. Rampa de 2,22% (1,35 m) no portão do térreo. Projeção do pavimento-tipo: a parte coberta. **Não especifica o piso, o caimento nem a drenagem.** |
| Sanitário (prancha 24) | Coletores de esgoto sob o piso das duas garagens, com **4 caixas de inspeção em cada uma**. Sem ralo nem grelha na garagem. |
| Águas pluviais | Não recebido. |

As duas garagens ficam sobre o solo: o subsolo em corte e o térreo do outro lado do núcleo. Nenhuma das duas fica sobre laje.

## 2. Especificação (premissas do modelo, editáveis)

| Item | Premissa | Por quê |
|---|---|---|
| Bloco | Retangular 20 × 10 cm, **8 cm**, 35 MPa, cor natural | NBR 9781 pede 6 cm e 35 MPa para veículos leves. Os 8 cm aguentam melhor o giro das rodas parado nas manobras. Com 6 cm o piso sai cerca de R$ 7 mil mais barato. |
| Paginação | **Espinha de peixe a 90°**, alinhada às paredes e às vagas | É o padrão de maior travamento para veículos: o bloco trava nas duas direções. |
| Borda | Fiada de borda em soldado (20 cm) em todo o contorno, inclusive no muro inclinado | Contenção e acabamento. Os cortes ficam entre a borda e o campo, não encostados na parede. |
| Assentamento | Areia média com 4 cm depois de compactada; rejunte de pó de pedra; placa vibratória antes e depois do rejunte | Composição SINAPI 92398 |
| Base | Brita graduada simples (BGS), 15 cm | Veículos leves sobre solo. Confirmar pela sondagem. |
| Subleito | Regularizado e compactado (solo argiloso) | O solo de Campinas costuma ser argiloso. Confirmar pela sondagem. |
| Contenção | Paredes, muros e pilares. Nos vãos sem parede: guia de concreto nos portões e na passagem aberta para o hall do subsolo; soleira na porta do hall do térreo. | Sem contenção, o piso abre. |
| Corte mínimo | Peça com menos de 1/4 do bloco não se assenta: enchimento com concreto | Peça pequena quebra na compactação. |
| Caixas de inspeção | Tampa com requadro de concreto de 10 cm; o bloco é cortado em volta | 4 das 8 caixas ficam dentro de vagas: a tampa precisa ser para tráfego de veículos. |
| Demarcação | Pintura de faixa de 10 cm sobre o piso (SINAPI 102500) | Alternativa: fiada de blocos amarelos. Exige cortar a espinha em cada linha. |

## 3. Como a paginação é feita (`leitor/piso_garagem.py`)

1. **Contorno.** O polígono do ambiente "Área Coberta da Garagem" é a garagem inteira, coberta e descoberta. Os pilares soltos são furos nesse polígono.
2. **Contorno reto.** Degraus de até 15 cm são alinhados (face de pilar que avança ou recua 5 cm, recuo do portão no muro inclinado). Assim a fiada de borda passa reta:
   - onde o pilar avança, os blocos são cortados;
   - onde a parede recua, entra enchimento de concreto.
3. **Fiada de borda.** É uma tira de 20 cm ao longo de cada aresta. As arestas mais compridas passam direto nos cantos e as outras encostam nelas. A tira é fatiada de 10 em 10 cm a partir do canto. Uma sobra menor que meio bloco é dividida entre as duas pontas.
4. **Campo em espinha de peixe.** Os blocos seguem a rede de vetores (20; 20) e (10; -10) cm: um bloco deitado e um em pé por nó. Entre cerca de 140 origens, fica a que dá menos peças pequenas e menos cortes:
   - 100 posições dentro do período da rede;
   - as posições alinhadas às arestas retas mais compridas.
5. **Classificação.** Bloco inteiro dentro do campo; peça cortada (a partir de 1/4 do bloco); enchimento (menor que 1/4).
6. **Caixas de inspeção.** São lidas do projeto sanitário: quadrado hachurado de cerca de 40 cm, registrado sobre a arquitetura. Entram como recorte, com o requadro.

## 4. Resultado

| | Subsolo | Térreo | Total |
|---|---|---|---|
| Área do piso (sem pilares) | 222,28 m² | 216,23 m² | 438,51 m² |
| … coberta / descoberta | 96,0 / 126,8 m² | 94,8 / 121,7 m² | 190,8 / 248,5 m² |
| Blocos inteiros no campo | 9.972 | 9.739 | 19.711 |
| Blocos inteiros na fiada de borda | 659 | 581 | 1.240 |
| Peças cortadas | 609 | 560 | 1.169 |
| Enchimento (peças < 1/4) | 96 (0,33 m²) | 50 (0,11 m²) | 146 (0,44 m², 0,7% das peças) |
| Caixas de inspeção | 4 | 4 | 8 (2,77 m² com requadro) |
| Contenção | portão 3,00 m e porta 0,90 m no muro inclinado; passagem aberta para o hall 2,50 m | portão 3,00 m (guia); porta do hall 1,50 m (soleira) | 9,4 m de guia |

**Blocos a comprar:** 22.562 (451,2 m²). A conta é: inteiros + um bloco por peça cortada + 2% de quebra. A composição SINAPI considera 1,0041 m² por m²; a paginação pede 13,7 m² a mais.

As peças pequenas se concentram:
- junto ao muro inclinado;
- na parede sul do subsolo, que tem 33 cm de desvio do esquadro em 17,6 m;
- em volta de pilares e caixas.

## 5. Orçamento SINAPI (10/2026, SP, sem desoneração)

| Item | SINAPI | Quantidade | Custo |
|---|---|---|---|
| Regularização e compactação do subleito | 100576 | 435,74 m² | R$ 1.416 |
| Base de BGS, 15 cm | 96396 | 65,36 m³ | R$ 10.424 |
| Pavimento intertravado 20 × 10 × 8 cm (com areia, rejunte e compactação) | 92398 | 435,74 m² | R$ 50.890 |
| Blocos a mais pelos cortes da paginação | 36170 (insumo) | 13,71 m² | R$ 1.264 |
| Guia de contenção (portões e passagem aberta) | 94273 | 9,40 m | R$ 466 |
| **Piso intertravado** | | | **R$ 64.460** (R$ 148/m²) |
| Demarcação das vagas | 102500 | 121,27 m | R$ 720 |
| **Garagem** | | | **R$ 65.181** |

Fora do orçamento:
- carga e transporte da brita (a composição da base não inclui);
- caimento e grelhas, que não estão em nenhum projeto;
- tampas das caixas de inspeção para tráfego de veículos, que fazem parte do esgoto.

## 6. Conferência (grupo "Garagem")

- Peças da paginação × área do piso: blocos + enchimento + caixas = área (ok).
- Peças menores que 1/4 do bloco: 0,7% (ok; recebem enchimento de concreto).
- Bloco × NBR 9781: 8 cm e 35 MPa (ok).
- Contenção em todo o contorno (ok).
- Caixas de inspeção no piso: 8, sendo 4 dentro das vagas 02, 04, 10 e 17. A tampa precisa ser para tráfego de veículos.
- **Drenagem da garagem descoberta: para conferir.** São 248,5 m² descobertos, com o piso em nível e sem ralo nem grelha. A chuva cai direto no intertravado.

## 7. Pontos para o projetista

1. **Caimento e drenagem.** Definir o caimento do piso (usual: 1% a 2%) e as grelhas ligadas às águas pluviais nas duas garagens. No subsolo a água não sai por gravidade para a rua: pode precisar de poço de recalque.
2. **Sondagem.** A base de 15 cm de BGS e o subleito argiloso são premissas. Dimensionar pelo CBR do solo.
3. **Tampas das caixas de inspeção** nas vagas 02, 04, 10 e 17: tampa para tráfego de veículos, nivelada com o piso.
4. **Espessura do bloco:** 8 cm (premissa) ou 6 cm (mínimo da NBR 9781 para veículos leves).
5. **Demarcação das vagas:** pintura (orçada) ou fiada de blocos coloridos.

## 8. Onde ver

- **3D:** em Arquitetura › Piso intertravado. Bloco a bloco, com:
  - a fiada de borda;
  - os cortes em verde-azulado;
  - o enchimento em cinza;
  - as tampas das caixas.

  Ao clicar no piso abre a ficha com as camadas.
- **Planta:** Documentos › Piso da garagem (`piso.html`). Planta bloco a bloco de cada pavimento, com zoom, as vagas e a projeção coberta.
- **Planilha:** abas "Piso da garagem" e "Garagem (orçamento)".
