# Reserva Paulicéia — pontos para conferir com o arquiteto

Divergências encontradas pelo leitor entre o desenho, as cotas e os rótulos do projeto arquitetônico (PDF 01 a 05). É a base do futuro relatório de lacunas.

Atualizado em 28/11/2026.

## 0. Alterações de projeto já aplicadas no modelo (incorporar no desenho)

**Cozinha aberta para a sala** (decisão do proprietário, 27/11/2026).
- Em todos os apartamentos (4 por andar, 1º ao 5º) sai a parede de 1,55 m entre a Cozinha/Á.S. e a Sala Estar/Jantar, com a porta de 0,80 × 2,10.
- A parede de 2,80 m entre os dois ambientes continua e passa a terminar em ponta livre.
- O piso da faixa onde estava a parede vai metade para cada ambiente: cozinha 5,53 → 5,63 m² e sala 15,95 → 16,05 m².
- **Pedido ao arquiteto:**
  - atualizar as plantas dos pavimentos tipo;
  - atualizar os rótulos de área;
  - tirar as 20 portas do quadro de esquadrias.
- O leitor aplica a alteração pelo arquivo `obras/reserva-pauliceia/alteracoes.json` (fora do git, com o PDF). Conteúdo, para recriar se preciso:

```json
{"remover_paredes": [{"descricao": "Parede com porta entre a Cozinha/Á.S. e a Sala Estar/Jantar removida: acesso aberto, sem porta (a parede de 2,80 m entre os dois ambientes continua)",
  "entre": ["Cozinha/Á.S.", "Sala Estar/Jantar"], "com_porta": true, "comprimento_max_m": 2.0,
  "data": "2026-11-27", "origem": "decisão do proprietário"}]}
```

**Piso das garagens em bloco intertravado** (decisão do proprietário, 28/11/2026).
- Bloco retangular 20 × 10 × 8 cm em espinha de peixe a 90°, com fiada de borda, sobre areia e base de brita graduada de 15 cm. Detalhes em `plano-piso-intertravado.md`.
- O projeto não especifica o piso da garagem. **Pedido ao arquiteto:**
  - indicar o piso nas plantas do subsolo e do térreo;
  - indicar o caimento e as grelhas (ver o item abaixo).
- **Drenagem.** As duas garagens têm 248,5 m² descobertos: subsolo 126,8 m² e térreo 121,7 m².
  - A planta marca o piso em nível: -2,65 e +0,08.
  - Nem a arquitetura nem o projeto sanitário têm ralo ou grelha na garagem.
  - Não há projeto de águas pluviais.
  - No subsolo, a água não sai para a rua por gravidade.
- **Caixas de inspeção do esgoto no piso.** São 8, quatro em cada garagem. Quatro ficam dentro de vagas (02, 04, 10 e 17): a tampa precisa ser para tráfego de veículos.

## 1. Pavimentos tipo (1º ao 5º): sem divergência no projeto

- Os 5 pavimentos são o mesmo desenho:
  - as 362 linhas de parede de cada um coincidem com as do 1º com folga de 0,1 pt (menos de 2 mm na obra);
  - os 27 rótulos de área são iguais nos 5.
- A diferença de área que aparecia entre andares era da leitura, não do projeto:
  - cada vista era calibrada pelas próprias cotas, que são arredondadas ao centímetro (o 1º pavimento saía 0,02% maior);
  - o PDF arredonda as coordenadas de cada andar de forma diferente (±0,5 mm).
- O que foi corrigido:
  - o leitor usa uma escala única para o documento: 1:50,8, porque o PDF saiu 1,6% menor que 1:50;
  - lê os andares repetidos sobre as coordenadas do primeiro.
- Agora os 5 andares dão exatamente:
  - 192,04 m² de piso;
  - 102 paredes;
  - a mesma paginação.
- A medida fica 0,03% a 0,07% abaixo do rótulo em quase todos os ambientes. Na V.Gourmet fica 0,3% abaixo (2,413 contra 2,42 m²). Isso está dentro do arredondamento.

### Corrimão das varandas fora de posição entre andares

- O corrimão (3 linhas, em cima da mureta) está desenhado em posições que variam até 5 cm de um andar para outro:
  - varandas da direita: 1º diferente dos demais;
  - varandas da esquerda: 1º e 2º diferentes do 3º ao 5º.
- A mureta é a mesma em todos. Na obra não muda nada, mas o desenho deveria ser igual nos 5 andares.
- Isso fazia a leitura contar varanda em dobro em dois andares (5 no 2º, 6 no 4º). Já está corrigido: retângulos de varanda que se sobrepõem contam como uma só.

## 2. Térreo: rótulos não descontam pilares

No térreo, pilares de concreto e um trecho de parede mais grossa avançam cerca de 5 cm para dentro de alguns ambientes. Os rótulos usam o retângulo cheio, com os mesmos números dos pavimentos tipo, onde esses pilares não existem.

| Ambiente (térreo) | Rótulo | Medido no desenho | Dimensões | O que falta no rótulo |
|---|---|---|---|---|
| Hall | 5,76 m² | 5,71 m² | 2,40 × 2,40 | Faixa junto à porta de entrada (parede mais grossa) |
| Cozinha | 5,53 m² | 5,51 m² | 3,95 × 1,40 | Pilar de 0,25 × 0,05 + pequena faixa |
| Banheiro 1 | 2,66 m² | 2,64 m² | 1,90 × 1,40 | Pilar de 0,40 × 0,05 |
| Banheiro 2 | 2,66 m² | 2,65 m² | 1,90 × 1,40 | Pilar de 0,25 × 0,05 |
| Salão de Festas | 78,75 m² | 78,59 m² | — | Pilares de 0,25 e 0,40 × 0,05 |

- **Pergunta:** os rótulos do térreo devem descontar os pilares (área útil real)?
- No modelo vale o desenho.

## 3. Garagens: parte coberta e vagas

- O rótulo mede só a parte coberta da garagem, sob a projeção do pavimento tipo.
  - Térreo: rótulo 95,56 m², medido 94,51 m².
  - Subsolo: rótulo 96,06 m², medido 95,49 m².
- A parte coberta foi medida pela linha de projeção da planta. A diferença (0,6% a 1,1%) pode estar no traçado dessa linha.
- **Pergunta:** a linha de projeção da planta é a que define a área coberta?

### Vagas (camada C-PRKG da prancha 01)

- São 20 vagas para 20 apartamentos: 12 no térreo (01 a 12) e 8 no subsolo (13 a 20).
- **Cobertura.** Só 5 vagas ficam sob a projeção do pavimento-tipo: 02, 03, 04, 17 e 18.
  - 10 a 15, 19 e 20 ficam de 35% a 39% sob a projeção.
  - As outras são descobertas.
  - *Correção de 28/11/2026:* a primeira leitura dava as 20 como cobertas, porque usou o polígono da garagem inteira.
- **Medida das vagas 17 a 20 (subsolo).**
  - O rótulo diz 2,50 × 4,50 m.
  - O desenho tem 2,30 × 4,50 m; as linhas da camada e as cotas conferem entre si.
  - No modelo vale o desenho.
  - **Pergunta:** qual é a largura certa?
- **Pilares dentro das vagas.** Em 13 vagas o pilar entra 5 a 15 cm, num trecho de 0,05 a 0,42 m:
  - 15 cm: vagas 02, 06, 10 e 15;
  - 5 cm: vagas 01, 04, 05, 08, 09, 12, 13, 17 e 19.
  - **Pergunta:** a largura útil da vaga considera o pilar?
- **Vagas presas.** Para sair da vaga de trás, a da frente precisa estar livre. São 6 pares: 05 atrás da 01, 06 da 02, 07 da 03, 08 da 04, 19 da 17 e 20 da 18.
  - **Pergunta:** cada par fica com o mesmo apartamento? A pergunta vale também para o incorporador.
- **Corredor de manobra:** de 5,71 m a 14,43 m em frente às 14 vagas com acesso direto.

## 4. Escada enclausurada

- **Espelho incoerente entre planta e corte.**
  - A planta anota e = 0,16 m, com 18 espelhos: 18 × 0,16 = 2,88 m.
  - O corte dá 2,75 m entre pisos nos tipos (2,60 + 0,15) e 2,95 m do térreo ao 1º.
  - Com 18 espelhos, o espelho real é 15,3 cm nos tipos e 16,4 cm do térreo ao 1º.
- **Fórmula de Blondel.**
  - Com piso de 28 cm, 2e + p dá 58,6 cm (com 0,16 m daria 60 cm).
  - A NBR 9077 pede 63 a 64 cm e espelho de 16 a 18 cm.
  - **Pergunta:** confirmar o dimensionamento da escada para a aprovação dos Bombeiros.
- **Projeto de incêndio (28/11/2026) declara outro degrau.**
  - As plantas de incêndio anotam L = 1,20 m, e = 0,17 m e p = 0,29 m (Blondel 63 cm), com os degraus numerados de 1 a 16.
  - A arquitetura anota e = 0,16 m e p = 0,28 m, e os 2,75 m de piso a piso com 18 espelhos dão 15,3 cm.
  - **Pergunta:** qual degrau vale? Os dois projetos precisam fechar o mesmo (espelho × número de espelhos = piso a piso).
- **Guarda-corpo das varandas.** O projeto de incêndio anota h = 1,30 m (e a nota pede 1,30 m em áreas externas); a fachada da arquitetura mostra mureta de 0,60 m com gradil e corrimão até ~1,10 m.
- **Guarda-corpo de 1,10 m no vão entre os lances** da escada (plantas de incêndio): não aparece na arquitetura.
