# Projeto de incêndio no modelo (Reserva Paulicéia)

> **Objetivo:** levar o projeto de segurança contra incêndio (pranchas 06 e 07) para o mesmo modelo dos outros projetos:
> - cada peça no 3D, na parede, no teto ou no piso, na altura das notas;
> - quantitativo conferido com a legenda;
> - regras das notas conferidas no modelo;
> - preço SINAPI.

Atualizado em 28/11/2026.

## 1. O que o PDF tem

| Folha | Conteúdo |
|---|---|
| 06 (1/2) | Plantas do subsolo, térreo e pavimento-tipo (5×) a 1:75; cobertura; corte da escada; planta de situação; legenda com a quantidade de cada item; notas (extintores, saídas, sinalização, iluminação); quadros (medidas, classificação, carga de incêndio, áreas, saídas, observações); detalhes da sinalização das portas corta-fogo, da placa M1 e da sinalização de piso |
| 07 (2/2) | Locação e cobertura; corte da escada; 4 fachadas (janela da escada e guarda-corpo das varandas em vermelho); detalhes da iluminação de emergência (tomada ao lado, a 2,50 m), dos extintores (alça até 1,60 m, placa a 1,80 m) e dos corrimãos (0,80 a 0,92 m) |

É um **Projeto Técnico de medidas básicas**: extintores, saídas de emergência, iluminação de emergência, sinalização de emergência (e segurança estrutural "conforme NBR e IT"). Não há hidrantes, alarme nem reserva de incêndio.

**Como o desenho é feito:** tudo do incêndio é vermelho (traço 0,27 pt ou preenchimento); a arquitetura de fundo é preta (0,15 pt). A descrição da legenda das linhas do extintor e da luminária está em curvas, não em texto.

## 2. Método

1. **Regiões das plantas** pelo título ("Sub-Solo", "Pavimento Térreo", "Pavimento-Tipo (5x)"). O subsolo e o térreo ficam encostados na folha: a região de cada um é cortada no meio do caminho entre os dois títulos.
2. **Registro sobre a arquitetura.**
   - A escala sai da planta-tipo (mais linhas de parede): 1,5004 × a arquitetura (1:75 sobre 1:50).
   - A translação sai do núcleo (elevador, hall e escada), que é igual em todos os andares.
   - O núcleo é simétrico (hall e escada com 2,4 m): a votação pode casar a face de baixo de uma parede com a de cima de outra. Entre as translações mais votadas, fica a que dá sentido às peças: placas S19 na porta hall × escada, P4 junto à porta do elevador, luminárias e extintores dentro de um ambiente. No subsolo isso trocou a translação em +2,55 m (de 12 para 28 pontos de coerência).
   - Erro do registro: 2,3 mm no térreo e 3,1 mm no tipo.
3. **Peças**, cada uma ancorada no rótulo que o projetista escreve junto do símbolo:
   - extintor: triângulo vermelho logo acima de "Pó ABC 2A:20B:C - 6kg"; "EXTINTOR EM ABRIGO METÁLICO" ao lado = abrigo;
   - luminária de emergência: retângulo cheio com bolinha, acima de "70 LUMENS / h=2,60m";
   - placas: círculo com o código (S2, S3, S8, S12, S17, S19, P4, E5, E12, M1) e o tamanho embaixo.
4. **Rotas de fuga:** traços cheios de 3,1 × 2,0 pt em fila (6,1 × 4,1 pt na saída final), ligados através das divisas. O sentido sai da forma da divisa: a ponta é estreita, as costas são largas. A saída final do subsolo, sem divisa legível, aponta para fora do prédio.
5. **Legenda** (quantidade de cada item), **notas** (alturas e distâncias, com o trecho de origem guardado), **quadros** (classificação, carga, área, altura, dimensionamento das saídas, observações) e **escada** (L, e, p das plantas).

## 3. Peças no modelo

| Peça | Onde | Altura |
|---|---|---|
| Extintor | face de parede mais próxima (até 1,2 m) | alça a 1,60 m (nota), corpo de 0,50 m: fundo a 1,05 m |
| Abrigo metálico | atrás do extintor, na mesma face | 0,40 × 0,75 × 0,25 m |
| Sinalização de piso E12 | 1 × 1 m no piso, em frente ao extintor | — |
| Placa E5 | acima do extintor | base a 1,80 m (nota) |
| Placa de saída (S3, S12) | acima da porta da rota de fuga (só portas de áreas comuns) | base 5 cm acima da verga (nota: até 10 cm) |
| Placa S19 | na folha da porta corta-fogo, do lado onde está o símbolo | base a 1,80 m (nota) |
| Placas S2, S8, S17, P4, M1 | face de parede mais próxima | base a 1,80 m (nota) |
| Luminária | no teto quando está no meio do ambiente; na parede quando encostada (até 45 cm) | teto; parede: rótulo h=2,60 m (limitado ao pé-direito) |
| Porta corta-fogo | a porta da arquitetura entre hall e escada, onde estão as S19 | 0,80 × 2,10 m |
| Rota de fuga | seta no piso | — |

As faces de parede não incluem os vãos de porta (uma placa nunca cai na abertura).

## 4. Resultado

| Item | Legenda | Plantas | Subsolo | Térreo | Tipo (× 5) |
|---|---|---|---|---|---|
| Extintor pó ABC 6 kg | 10 | 10 | 2 (1 em abrigo) | 3 (1 em abrigo) | 1 |
| Luminária 70 lm | 47 | 47 | 11 | 21 | 3 |
| S2 / S3 / S8 / S12 / S17 / S19 | 8 / 7 / 6 / 4 / 7 / 14 | iguais | 2 / 0 / 0 / 2 / 1 / 2 | 1 / 2 / 1 / 2 / 1 / 2 | 1 / 1 / 1 / 0 / 1 / 2 |
| P4 / E5 / E12 / M1 | 7 / 10 / 10 / 2 | iguais | 1 / 2 / 2 / 1 | 1 / 3 / 3 / 1 | 1 / 1 / 1 / 0 |
| Porta corta-fogo | — | 7 | 1 | 1 | 1 |
| Trechos de rota | — | 49 | 8 | 6 | 7 |

A legenda bate item a item com as plantas (pavimento-tipo vezes 5).

## 5. Conferência (36 verificações; 30 ok)

**Ok:**
- extintor em todos os pavimentos, fora da escada, na parede, com alça a 1,60 m e fundo acima de 0,20 m;
- distância percorrida até um extintor (grade de 10 cm sobre as áreas comuns, desviando das paredes): subsolo 14,0 m, térreo 13,6 m, tipo 3,0 m (nota: 15 m);
- extintor a 1,45 m da porta de entrada do hall (nota: até 5 m);
- luminária em cada área de circulação e reunião; maior distância até a luminária vizinha 4,0 m (nota: 15 m);
- E5 e E12 em cada extintor; S19 nas duas faces da porta corta-fogo nos 7 pavimentos; P4 junto ao elevador e S17 na escada em todos os pavimentos;
- distância percorrida até uma placa de saída/orientação: térreo 13,4 m, tipo 3,1 m; subsolo 15,1 m (no limite: cabe na incerteza da posição das placas, ±0,3 m);
- largura da escada (1,20 m); corrimãos dos dois lados; porta corta-fogo de 0,80 m; da porta do apartamento à escada até 2,3 m (quadro: 40 m);
- altura da edificação: projeto 13,84 m × modelo 13,95 m.

**Para o projetista conferir:**
1. **Enquadramento.** O projeto traz só as medidas básicas e usa a nomenclatura de Minas Gerais (PSCIP, Bombeiro Militar); a obra é em Campinas/SP. Com 1.446 m² e 13,84 m de altura, em SP a edificação entra na tabela de exigências do Grupo A para área acima de 750 m² ou altura acima de 12 m (Decreto 69.118/2024). Confirmar se faltam medidas: hidrantes/mangotinhos e reserva de incêndio, alarme, brigada, compartimentação vertical. Os reservatórios (4 × 5.000 L) não têm reserva técnica de incêndio. *O texto do decreto não pôde ser aberto daqui (rede do ambiente): a conferência fica com o projetista.*
2. **Tomadas das luminárias.** O detalhe 7 pede uma tomada ao lado de cada luminária (a 2,50 m) e a nota pede eletrodutos exclusivos; o projeto elétrico não tem nenhuma das 47 (nenhuma tomada a menos de 1 m). Fica fora do orçamento.
3. **Altura das luminárias.** As plantas anotam h=2,60 m nas 47; a nota e o detalhe 7 dizem 2,50 m na parede (ou no teto). Todas estão no meio dos ambientes: no modelo vão no teto.
4. **Degrau da escada.** Incêndio: e = 0,17 m, p = 0,29 m (Blondel 63 cm), degraus numerados de 1 a 16. Arquitetura: anota e = 0,16 m e p = 0,28 m, e 18 espelhos em 2,75 m de piso a piso dão 15,3 cm (Blondel 58,6 cm).
5. **Guarda-corpo das varandas.** O incêndio anota 1,30 m (nota: 1,30 m em áreas externas); a fachada da arquitetura mostra mureta de 0,60 m com gradil e corrimão até ~1,10 m.
6. **Quadro de áreas.** Subsolo 124,27 × 127,90 m² medidos (+2,9%); térreo 220,33 × 225,34 m² (+2,3%: o projeto repete no térreo a área do tipo); tipo 220,33 × 220,77 m² (+0,2%); total 1.446,25 × 1.457,08 m².

Também anotado (informação): guarda-corpo de 1,10 m no vão entre os lances (plantas de incêndio) não está no modelo de arquitetura; janela da escada de 1,00 × 0,60 m (0,60 m²) em cada pavimento, destacada nas fachadas — a área de ventilação exigida fica para o projetista confirmar.

## 6. Orçamento SINAPI (10/2026, SP, sem desoneração)

| Grupo | Itens | Custo |
|---|---|---|
| Extintores | 10 extintores (composição do pó BC 6 kg: o SINAPI não tem ABC) + 10 m² de sinalização de piso | R$ 3.498 |
| Iluminação de emergência | 47 luminárias autônomas | R$ 932 |
| Sinalização de emergência | 46 placas 30 × 15, 17 placas 20 × 20 (E5, P4), 2 placas M1 (placa fotoluminescente + 0,10 h de servente) | R$ 3.201 |
| Saídas de emergência | 7 portas corta-fogo (composição 90 × 210; a de 80 × 210 está sem preço em SP), 61,5 m de corrimão e 15,4 m de guarda-corpo de 1,10 m da escada (medidos no modelo) | R$ 26.488 |
| **Total** | | **R$ 34.119** |

Fora do orçamento: 2 abrigos metálicos de extintor (sem item no SINAPI) e o circuito com as 47 tomadas das luminárias (não estão no projeto elétrico).

## 7. Verificação feita

- Peças desenhadas sobre a arquitetura do modelo em cada tipo de andar (subsolo, térreo, tipo) e comparadas com a planta do projeto: rotas saindo das portas dos apartamentos para o hall e a escada, saída final pelos portões, extintores e placas nas paredes certas.
- Nenhum símbolo vermelho de equipamento ficou sem peça (as sobras são marcas de nível, cotas, corrimãos e guarda-corpos).
- 3D: camada "Incêndio" com extintores, iluminação, sinalização, rotas de fuga e portas corta-fogo; ficha de cada peça (ambiente, onde, altura, regra); resumo com legenda × plantas e custo. Testes no computador e no celular.
