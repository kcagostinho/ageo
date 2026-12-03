#!/usr/bin/env bash
# Fase 0 — verifica as fontes de dados de Campinas para a ferramenta de viabilidade.
# Pergunta principal: dá para deixar os lotes "clicáveis" (clicar no mapa e trazer o desenho do
# lote, o código cartográfico e a zona)? A seção 6 testa as consultas que fazem isso.
#
# Precisa rodar NO BRASIL: os servidores da prefeitura derrubam conexões de fora.
# No Windows: abra o Git Bash na pasta do repositório e rode
#
#   bash viabilidade/fase0/verificar_campinas.sh                 # ponto padrão (centro)
#   bash viabilidade/fase0/verificar_campinas.sh -22.90 -47.06   # lat lon do terreno
#   bash viabilidade/fase0/verificar_campinas.sh -22.90 -47.06 123456789012
#                                                 # + código cartográfico (12 dígitos, IPTU)
#
# Gera a pasta viabilidade/fase0/saida_<data>/ com o que cada servidor respondeu.
# Essa pasta não vai para o git (o repositório é público). Anexe os arquivos no chat.

set -u

LAT="${1:--22.9056}"
LON="${2:--47.0608}"
COD="${3:-}"

DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$DIR/saida_$(date +%Y%m%d_%H%M)"
mkdir -p "$OUT"

W='https://cache-wms2.campinas.sp.gov.br/cgi-bin/mapserv/?map=/srv/www/sistemas-seplan/wms2.campinas.sp.gov.br/html/map_files/wms_zoneamento.map'
Z='https://zoneamento.campinas.sp.gov.br'
UA='viabilidade-interna/0.1 (consulta pontual)'

# Caixa de ~110 m em volta do ponto. WMS 1.3.0 em EPSG:4326 usa lat,lon; WFS 1.0.0 usa lon,lat.
D=0.0005
BBOX_LATLON=$(awk -v a="$LAT" -v o="$LON" -v d="$D" 'BEGIN{printf "%.6f,%.6f,%.6f,%.6f", a-d, o-d, a+d, o+d}')
BBOX_LONLAT=$(awk -v a="$LAT" -v o="$LON" -v d="$D" 'BEGIN{printf "%.6f,%.6f,%.6f,%.6f", o-d, a-d, o+d, a+d}')

{
  echo "Fase 0 — $(date '+%Y-%m-%d %H:%M')"
  echo "ponto: lat $LAT, lon $LON   código cartográfico: ${COD:-(não informado)}"
  echo "CORS = se o servidor deixa uma página no navegador ler a resposta (cabeçalho Access-Control-Allow-Origin)."
  echo
} > "$OUT/resumo.txt"

# baixa <arquivo> <url>: salva a resposta e o cabeçalho; anota código HTTP, tamanho e CORS no resumo.
# Manda "Origin: null", que é o que o navegador manda quando a página é aberta do computador.
baixa() {
  local arq="$1" url="$2" code bytes cors
  code=$(curl -sS -L -A "$UA" -H 'Origin: null' --max-time 60 -D "$OUT/$arq.cabecalho" \
         -w '%{http_code}' -o "$OUT/$arq" "$url" 2>>"$OUT/erros.txt")
  case "$code" in ""|000) code="sem conexão (ver erros.txt)" ;; esac
  bytes=0
  [ -f "$OUT/$arq" ] && bytes=$(wc -c < "$OUT/$arq" | tr -d ' ')
  cors=$(grep -i '^access-control-allow-origin:' "$OUT/$arq.cabecalho" 2>/dev/null | tail -1 | tr -d '\r' | cut -d' ' -f2-)
  printf '%-44s %8s bytes   HTTP %-4s CORS: %s\n' "$arq" "$bytes" "$code" "${cors:-não}" | tee -a "$OUT/resumo.txt"
  # respostas curtas de texto vão inteiras para o resumo (é onde aparecem "nenhum resultado" e mensagens de erro)
  case "$arq" in *.png|*.js) ;; *)
    if [ "$bytes" -gt 0 ] && [ "$bytes" -le 2000 ]; then
      printf '      ↳ %s\n' "$(head -c 1500 "$OUT/$arq" | tr '\r\n\t' '   ' | tr -s ' ')" >> "$OUT/resumo.txt"
    fi ;;
  esac
  sleep 1   # educação com o servidor público
}

# info <camada> <sufixo> <formato>: GetFeatureInfo no ponto
info() {
  baixa "info_$1.$2" "$W&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=$1&QUERY_LAYERS=$1&STYLES=&CRS=EPSG:4326&BBOX=$BBOX_LATLON&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=$3&FEATURE_COUNT=5"
}

# descobrir <html> <url da página> <prefixo>: baixa os scripts da página e lista as consultas que ela faz
descobrir() {
  local html="$1" pagina="$2" pre="$3" base raiz n=0 u
  [ -s "$OUT/$html" ] || return 0
  raiz=$(printf '%s' "$pagina" | sed -E 's#^(https?://[^/]+).*#\1#')
  base=$(printf '%s' "$pagina" | sed -E 's#[^/]*$##')
  grep -oiE '(src|href|action)="[^"]+"' "$OUT/$html" | sed -E 's/^[A-Za-z]+="//; s/"$//' | sort -u > "$OUT/${pre}_links.txt"
  while read -r u; do
    case "$u" in
      http*://*campinas.sp.gov.br*) ;;
      http*|//*) continue ;;
      /*) u="$raiz$u" ;;
      *) u="$base$u" ;;
    esac
    n=$((n + 1)); [ "$n" -gt 20 ] && break
    baixa "${pre}_script_$n.js" "$u"
  done < <(grep -iE '\.js($|\?)' "$OUT/${pre}_links.txt")
  # endereços que parecem consultas: .php, mapserv, wms, wfs, json
  cat "$OUT/$html" "$OUT/${pre}"_script_*.js 2>/dev/null \
    | grep -oiE "[A-Za-z0-9_:/.?=&%-]*(\.php|mapserv|wms|wfs|json)[A-Za-z0-9_:/.?=&%-]*" \
    | sort -u > "$OUT/${pre}_consultas.txt"
  echo "  consultas encontradas em $html e nos scripts: $(wc -l < "$OUT/${pre}_consultas.txt" | tr -d ' ') (em ${pre}_consultas.txt)" | tee -a "$OUT/resumo.txt"
}

echo "== 1. Quais camadas e formatos existem" | tee -a "$OUT/resumo.txt"
baixa wms_capabilities.xml "$W&SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0"
baixa wfs_capabilities.xml "$W&SERVICE=WFS&REQUEST=GetCapabilities"
grep -o '<Name>[^<]*</Name>' "$OUT/wms_capabilities.xml" 2>/dev/null | sed 's/<[^>]*>//g' > "$OUT/camadas_wms.txt"
grep -o '<Name>[^<]*</Name>' "$OUT/wfs_capabilities.xml" 2>/dev/null | sed 's/<[^>]*>//g' > "$OUT/camadas_wfs.txt"
awk '/<GetFeatureInfo>/,/<\/GetFeatureInfo>/' "$OUT/wms_capabilities.xml" 2>/dev/null | grep -o '<Format>[^<]*' | sed 's/<Format>//' > "$OUT/formatos_info.txt"
echo "camadas WMS: $(wc -l < "$OUT/camadas_wms.txt" | tr -d ' ') · camadas WFS: $(wc -l < "$OUT/camadas_wfs.txt" | tr -d ' ') · formatos do clique: $(tr '\n' ' ' < "$OUT/formatos_info.txt")" | tee -a "$OUT/resumo.txt"

echo "== 2. O que o mapa diz no ponto (clique)" | tee -a "$OUT/resumo.txt"
for camada in lpous2018_zoneamento_pids_lc_550 propriedades mzdo2018_sobrezoneamento \
              pd2018_macrozoneamento restricoes_aeroportuarias apa2020_zoneamento; do
  info "$camada" txt text/plain
done
info lpous2018_zoneamento_pids_lc_550 gml application/vnd.ogc.gml
info propriedades gml application/vnd.ogc.gml
info propriedades json application/json
info propriedades geojson application/geo+json
# o mesmo clique em WMS 1.1.1 (ordem lon,lat), para descartar confusão de eixos
baixa info_propriedades_111.txt "$W&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&LAYERS=propriedades&QUERY_LAYERS=propriedades&STYLES=&SRS=EPSG:4326&BBOX=$BBOX_LONLAT&WIDTH=101&HEIGHT=101&X=50&Y=50&INFO_FORMAT=text/plain&FEATURE_COUNT=5"
baixa info_zoneamento_111.txt "$W&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&LAYERS=lpous2018_zoneamento_pids_lc_550&QUERY_LAYERS=lpous2018_zoneamento_pids_lc_550&STYLES=&SRS=EPSG:4326&BBOX=$BBOX_LONLAT&WIDTH=101&HEIGHT=101&X=50&Y=50&INFO_FORMAT=text/plain&FEATURE_COUNT=5"

echo "== 3. Desenho do lote (WFS), se o servidor oferecer" | tee -a "$OUT/resumo.txt"
baixa wfs_zoneamento.gml "$W&SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=lpous2018_zoneamento_pids_lc_550&BBOX=$BBOX_LONLAT&MAXFEATURES=5"
baixa wfs_propriedades.gml "$W&SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=propriedades&BBOX=$BBOX_LONLAT&MAXFEATURES=20"
baixa wfs_propriedades.json "$W&SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=propriedades&BBOX=$BBOX_LONLAT&MAXFEATURES=20&OUTPUTFORMAT=geojson"
baixa wfs_propriedades_campos.xml "$W&SERVICE=WFS&VERSION=1.0.0&REQUEST=DescribeFeatureType&TYPENAME=propriedades"
# WFS 1.1.0 com a caixa em EPSG:4326 declarada (no 1.0.0 a caixa vale no sistema do próprio servidor, em geral UTM)
baixa wfs_propriedades_11.gml "$W&SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=propriedades&BBOX=$BBOX_LATLON,EPSG:4326&SRSNAME=EPSG:4326&MAXFEATURES=20"
baixa wfs_zoneamento_11.gml "$W&SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=lpous2018_zoneamento_pids_lc_550&BBOX=$BBOX_LATLON,EPSG:4326&SRSNAME=EPSG:4326&MAXFEATURES=5"
grep -o '<SRS>[^<]*</SRS>' "$OUT/wfs_capabilities.xml" 2>/dev/null | sort | uniq -c > "$OUT/wfs_sistemas.txt"
echo "sistemas de coordenadas do WFS: $(tr -s ' ' < "$OUT/wfs_sistemas.txt" | tr '\n' ' ')" | tee -a "$OUT/resumo.txt"
baixa wfs_propriedades_2.json "$W&SERVICE=WFS&VERSION=1.1.0&REQUEST=GetFeature&TYPENAME=propriedades&BBOX=$BBOX_LATLON,EPSG:4326&SRSNAME=EPSG:4326&MAXFEATURES=20&OUTPUTFORMAT=application/json"

echo "== 4. Imagem do mapa no ponto" | tee -a "$OUT/resumo.txt"
baixa mapa_zoneamento.png "$W&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=lpous2018_zoneamento_pids_lc_550,propriedades&STYLES=,&CRS=EPSG:4326&BBOX=$BBOX_LATLON&WIDTH=600&HEIGHT=600&FORMAT=image/png"

echo "== 5. Zoneamento On-Line: páginas e as consultas que o mapa dele faz" | tee -a "$OUT/resumo.txt"
baixa zoneamento_online.html "$Z/"
descobrir zoneamento_online.html "$Z/" zon
baixa novo_zoneamento.html "$Z/novo_zoneamento/"
descobrir novo_zoneamento.html "$Z/novo_zoneamento/" novo
if [ -n "$COD" ]; then
  baixa "lote_$COD.html" "$Z/novo_zoneamento/zoneamento_novo_detalhe.php?cod_cartografico=$COD"
  descobrir "lote_$COD.html" "$Z/novo_zoneamento/zoneamento_novo_detalhe.php" lote
fi
baixa bibjuri.html "https://bibjuri.campinas.sp.gov.br/"

echo "== 6. Consultas do Zoneamento On-Line que deixam o lote clicável" | tee -a "$OUT/resumo.txt"
# Achadas no zoneamento.js do site: calc_cartografico.php (desenho e código do lote) e
# calc_zona.php (zona e CA básico). Testa o ponto e mais quatro em volta (~15 m), porque
# um ponto na rua não cai em lote nenhum.
n=0
for d in "0 0" "0.00013 0" "-0.00013 0" "0 0.00014" "0 -0.00014"; do
  set -- $d
  la=$(awk -v a="$LAT" -v x="$1" 'BEGIN{printf "%.7f", a+x}')
  lo=$(awk -v o="$LON" -v x="$2" 'BEGIN{printf "%.7f", o+x}')
  baixa "pmc_lote_$n.json" "$Z/novo_zoneamento/calc_cartografico.php?X=$lo&Y=$la&srid=4326"
  [ "$n" = 0 ] && baixa pmc_zona.json "$Z/novo_zoneamento/calc_zona.php?X=$lo&Y=$la"
  n=$((n+1))
done
if [ -n "$COD" ]; then
  baixa pmc_codigo.json "$Z/novo_zoneamento/posicao_cartografico_financas.php?cod_cartografico=$COD"
fi
for py in py python3 python; do
  if command -v "$py" >/dev/null 2>&1 && "$py" -c "import sys; assert sys.version_info >= (3, 7)" >/dev/null 2>&1; then
    echo "Python para o servidor_local.py: $py ($("$py" --version 2>&1))" | tee -a "$OUT/resumo.txt"; break
  fi
done

echo
echo "Pronto. Arquivos em: $OUT"
echo "Compacte essa pasta (botão direito > Enviar para > Pasta compactada) e anexe o .zip no chat."
