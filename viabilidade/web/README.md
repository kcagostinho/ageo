# Estudo de terreno (primeira versão)

Responde: **"achei o terreno; o que consigo construir nele?"** para prédio (HMV) em Campinas, nos regimes Mercado, EHIS, Cohab B, Cohab A e EHMP, com a lei vigente ou com o cenário do PLC 98/2026.

## Como abrir

É uma página estática, sem servidor e sem instalação.

- **No computador:** abra `viabilidade/web/estudo.html` no navegador (duplo clique serve).
- **Pelo GitHub Pages:** depois de juntar este ramo ao `main`, o endereço fica `…/viabilidade/web/estudo.html`.

O mapa de ruas e a foto aérea vêm da Esri e precisam de internet. O OpenStreetMap e o CARTO recusam páginas abertas direto do computador (respondem "Access blocked" e "API key required"); o OpenStreetMap aparece como opção só quando a página é aberta por um site, como o GitHub Pages. As camadas da Prefeitura (zoneamento e lotes) só abrem de internet no Brasil. Sem mapa, o estudo funciona igual pelo retângulo, pela planta e pelo 3D.

## Como usar

1. **Lote:** digite frente e profundidade (com esquina e rua nos fundos) ou **desenhe no mapa**, tocando nos cantos a partir dos dois da frente. Os vértices podem ser arrastados e o tipo de cada lado pode ser trocado.
2. **Zona:** escolha a zona e o CA básico da **Ficha Informativa** ou do Zoneamento On-Line e diga de onde veio. Com o código cartográfico, aparece o link para o Zoneamento On-Line.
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

A busca de endereço manda o texto digitado para o Nominatim e, se ele não responder, para o Photon (os dois usam dados do OpenStreetMap).

## Arquivos

| Arquivo | O que faz |
|---|---|
| `regras.js` | a lei em dados, cada número com a fonte |
| `motor.js` | o cálculo (envelope, quem manda, vagas, outorga, contribuição social, dinheiro), sem tela |
| `estudo.html`, `estudo.js` | a tela: formulário, abas, mapa (Leaflet), planta, armazenamento, impressão |
| `volume3d.js` | a vista 3D (three.js) |
| `vendor/` | Leaflet, polygon-clipping e three.js, com as licenças |

## Testes

```
node --test viabilidade/testes/motor.test.js
```

## Limites desta versão

- A zona não é lida do mapa da Prefeitura: ela é digitada da Ficha.
- A torre é ilustrativa: uma lâmina colada no recuo de frente.
- As vagas são uma conta de bolso (27 m² por vaga, com a rampa descontada).
- As leituras da lei em dúvida aparecem como lacunas e usam a leitura conservadora até alguém confirmar.
