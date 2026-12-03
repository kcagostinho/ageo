# Estudo de terreno (primeira versão)

Responde: **"achei o terreno; o que consigo construir nele?"** para prédio (HMV) em Campinas, nos regimes Mercado, EHIS, Cohab B, Cohab A e EHMP, com a lei vigente ou com o cenário do PLC 98/2026.

## Como abrir

É uma página estática, sem servidor e sem instalação.

- **No computador:** abra `viabilidade/web/estudo.html` no navegador (duplo clique serve).
- **Pelo GitHub Pages:** depois de juntar este ramo ao `main`, o endereço fica `…/viabilidade/web/estudo.html`.
- **Com os lotes clicáveis:** dê dois cliques em `abrir_terrenos.bat` (Windows) ou rode `python servidor_local.py`. Veja abaixo.

O mapa de ruas e a foto aérea vêm da Esri e precisam de internet. O OpenStreetMap e o CARTO recusam páginas abertas direto do computador (respondem "Access blocked" e "API key required"); o OpenStreetMap aparece como opção só quando a página é aberta por um site, como o GitHub Pages. As camadas da Prefeitura (zoneamento e lotes) só abrem de internet no Brasil. Sem mapa, o estudo funciona igual pelo retângulo, pela planta e pelo 3D.

## Lotes clicáveis (servidor local)

O Zoneamento On-Line da Prefeitura tem duas consultas que o próprio mapa dele usa ao clicar:

- `calc_cartografico.php`: o desenho do lote, o código cartográfico, o quarteirão, a quadra e o lote;
- `calc_zona.php`: a zona, o CA básico, a macrozona e a rua.

O site não deixa outra página ler essas respostas no navegador (não manda o cabeçalho de CORS). Por isso existe o `servidor_local.py`. Ele abre o app em `http://localhost:8765` e repassa à Prefeitura só estas consultas: lote no ponto, zona no ponto e posição pelo código.

Como usar:

1. Precisa do Python 3 (python.org; na instalação marque "Add python.exe to PATH") e de internet do Brasil.
2. Dê dois cliques em `abrir_terrenos.bat`, ou rode `python servidor_local.py`. O navegador abre sozinho. Deixe a janela preta aberta enquanto usa.
3. No mapa aparece **Lotes clicáveis**, e a camada Lotes da Prefeitura fica ligada. Toque num lote: aparecem a zona, o código e o CA básico. Depois toque em **Usar este lote**.
4. O app copia o desenho e descobre quais lados dão para a rua. A curva de esquina que vem no cadastro conta como rua (tem recuo) e não ganha outro chanfro. Para isso, pergunta à Prefeitura se existe lote 4 m para fora de cada lado: sem lote é rua, com outro lote é divisa. A frente escolhida é o lado de rua que tem divisa do lado oposto; entre esses, o mais curto. **Confira na aba Lote**, porque praça e área verde também aparecem como rua.
5. Na busca, um código cartográfico de 12 dígitos leva direto ao lote.
6. Informe a **área da matrícula** na aba Lote. O desenho do cadastro costuma sair alguns metros quadrados diferente. CA, densidade, permeabilidade e outorga passam a usar a matrícula; recuos e vagas continuam pelo desenho.

Para só testar a conexão, sem abrir o navegador:

```
python servidor_local.py --testar -22.9056 -47.0608 --codigo 123456789012
```

O programa escuta só no próprio computador (127.0.0.1), não guarda nada em disco e recusa pontos fora de Campinas. Aberto direto do arquivo (`file://`) ou pelo GitHub Pages, o app funciona como antes, sem os lotes clicáveis.

## Como usar

1. **Lote:** digite frente e profundidade (com esquina e rua nos fundos) ou **desenhe no mapa**, tocando nos cantos a partir dos dois da frente. Os vértices podem ser arrastados e o tipo de cada lado pode ser trocado.
2. **Zona:** com os lotes clicáveis, ela vem da Prefeitura. Sem eles, escolha a zona e o CA básico da **Ficha Informativa** ou do Zoneamento On-Line e diga de onde veio. Com o código cartográfico, aparece o link para o Zoneamento On-Line.
3. **Resumo:** mostra o número de apartamentos e **quem manda** entre CA, densidade, altura e recuos, vagas e a sua planta-tipo. Toque num limite para ver a conta e o artigo. A tabela compara os cinco regimes, e um interruptor mostra também o outro cenário de lei.
4. **Regras, Envelope, Vagas, Dinheiro, Conferir:**
   - **Regras:** parâmetros com fonte, distâncias por lado e as leituras da lei que você pode ligar.
   - **Envelope:** corte, andar a andar, espaço I, quadro de áreas e bombeiros.
   - **Vagas:** subsolos de 0 a 4.
   - **Dinheiro:** VGV, custos, outorga nos dois cenários, contribuição social, quanto dá para pagar pelo terreno e o link para o simulador F&F.
   - **Conferir:** o roteiro do analista e as lacunas.
5. **Premissas:** área do apartamento, aptos por andar, preço, custo, Vmt etc. O ponto laranja marca o que está fora do padrão. Os valores de dinheiro padrão são **ilustrativos**.
6. **Guardar:**
   - **Salvar** guarda o estudo neste navegador.
   - **Estudos** lista os salvos e exporta ou importa JSON.
   - **PDF** imprime o relatório.

## Privacidade

Os dados do lote ficam **só no navegador** (localStorage) ou no JSON que você exportar. Não suba esses JSON para o repositório: ele é público. A pasta `viabilidade/estudos/` já está no `.gitignore` para isso.

A busca de endereço manda o texto digitado para o Nominatim e, se ele não responder, para o Photon (os dois usam dados do OpenStreetMap). Com o servidor local, o ponto tocado no mapa e o código buscado vão para o Zoneamento On-Line da Prefeitura.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `regras.js` | a lei em dados, cada número com a fonte |
| `motor.js` | o cálculo (envelope, quem manda, vagas, outorga, contribuição social, dinheiro), sem tela |
| `estudo.html`, `estudo.js` | a tela: formulário, abas, mapa (Leaflet), planta, armazenamento, impressão |
| `volume3d.js` | a vista 3D (three.js) |
| `servidor_local.py`, `abrir_terrenos.bat` | abrem o app em localhost e repassam as consultas de lote ao Zoneamento On-Line |
| `vendor/` | Leaflet, polygon-clipping e three.js, com as licenças |

## Testes

```
node --test viabilidade/testes/motor.test.js
```

## Limites desta versão

- A zona só vem da Prefeitura com o servidor local. Zonas com nome fora da base do app (APA detalhada, PIDS) precisam ser escolhidas à mão.
- As consultas de lote foram testadas contra uma imitação do servidor da Prefeitura. Falta a primeira rodada contra o servidor real.
- A torre é ilustrativa: uma lâmina retangular colada no recuo de frente. Em lote torto, é o maior retângulo que cabe no envelope, alinhado a um dos lados. O número de apartamentos pela planta usa a área do envelope inteiro, não só a do retângulo.
- As vagas são uma conta de bolso (27 m² por vaga, com a rampa descontada).
- As leituras da lei em dúvida aparecem como lacunas e usam a leitura conservadora até alguém confirmar.
