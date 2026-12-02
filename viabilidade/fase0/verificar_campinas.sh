#!/usr/bin/env bash
# Fase 0 — verifica as fontes de dados de Campinas para a ferramenta de viabilidade.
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
UA='viabilidade-interna/0.1 (consulta pontual)'

# Caixa de ~110 m em volta do ponto. WMS 1.3.0 em EPSG:4326 usa lat,lon; WFS 1.0.0 usa lon,lat.
D=0.0005
BBOX_LATLON=$(awk -v a="$LAT" -v o="$LON" -v d="$D" 'BEGIN{printf "%.6f,%.6f,%.6f,%.6f", a-d, o-d, a+d, o+d}')
BBOX_LONLAT=$(awk -v a="$LAT" -v o="$LON" -v d="$D" 'BEGIN{printf "%.6f,%.6f,%.6f,%.6f", o-d, a-d, o+d, a+d}')

{
  echo "Fase 0 — $(date '+%Y-%m-%d %H:%M')"
  echo "ponto: lat $LAT, lon $LON   código cartográfico: ${COD:-(não informado)}"
  echo
} > "$OUT/resumo.txt"

# baixa <arquivo> <url>: salva a resposta e anota código HTTP e tamanho no resumo
baixa() {
  local arq="$1" url="$2" code bytes
  code=$(curl -sS -L -A "$UA" --max-time 60 -w '%{http_code}' -o "$OUT/$arq" "$url" 2>>"$OUT/erros.txt")
  case "$code" in ""|000) code="sem conexão (ver erros.txt)" ;; esac
  bytes=0
  [ -f "$OUT/$arq" ] && bytes=$(wc -c < "$OUT/$arq" | tr -d ' ')
  printf '%-40s %8s bytes   HTTP %s\n' "$arq" "$bytes" "$code" | tee -a "$OUT/resumo.txt"
  sleep 1   # educação com o servidor público
}

# info <camada> <sufixo> <formato>: GetFeatureInfo no ponto
info() {
  baixa "info_$1.$2" "$W&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=$1&QUERY_LAYERS=$1&STYLES=&CRS=EPSG:4326&BBOX=$BBOX_LATLON&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=$3&FEATURE_COUNT=5"
}

echo "== 1. Quais camadas e formatos existem" | tee -a "$OUT/resumo.txt"
baixa wms_capabilities.xml "$W&SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0"
baixa wfs_capabilities.xml "$W&SERVICE=WFS&REQUEST=GetCapabilities"
grep -o '<Name>[^<]*</Name>' "$OUT/wms_capabilities.xml" 2>/dev/null | sed 's/<[^>]*>//g' > "$OUT/camadas_wms.txt"
echo "camadas WMS encontradas: $(wc -l < "$OUT/camadas_wms.txt" | tr -d ' ') (lista em camadas_wms.txt)" | tee -a "$OUT/resumo.txt"

echo "== 2. O que o mapa diz no ponto" | tee -a "$OUT/resumo.txt"
for camada in lpous2018_zoneamento_pids_lc_550 propriedades mzdo2018_sobrezoneamento \
              pd2018_macrozoneamento restricoes_aeroportuarias apa2020_zoneamento; do
  info "$camada" txt text/plain
done
info lpous2018_zoneamento_pids_lc_550 gml application/vnd.ogc.gml
info propriedades gml application/vnd.ogc.gml

echo "== 3. Geometria (WFS), se o servidor oferecer" | tee -a "$OUT/resumo.txt"
baixa wfs_zoneamento.gml "$W&SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=lpous2018_zoneamento_pids_lc_550&BBOX=$BBOX_LONLAT&MAXFEATURES=5"
baixa wfs_propriedades.gml "$W&SERVICE=WFS&VERSION=1.0.0&REQUEST=GetFeature&TYPENAME=propriedades&BBOX=$BBOX_LONLAT&MAXFEATURES=20"

echo "== 4. Imagem do mapa no ponto" | tee -a "$OUT/resumo.txt"
baixa mapa_zoneamento.png "$W&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=lpous2018_zoneamento_pids_lc_550,propriedades&STYLES=,&CRS=EPSG:4326&BBOX=$BBOX_LATLON&WIDTH=600&HEIGHT=600&FORMAT=image/png"

echo "== 5. Portais da prefeitura" | tee -a "$OUT/resumo.txt"
baixa zoneamento_online.html "https://zoneamento.campinas.sp.gov.br/"
if [ -n "$COD" ]; then
  baixa "lote_$COD.html" "https://zoneamento.campinas.sp.gov.br/novo_zoneamento/zoneamento_novo_detalhe.php?cod_cartografico=$COD"
fi
baixa bibjuri.html "https://bibjuri.campinas.sp.gov.br/"

echo
echo "Pronto. Arquivos em: $OUT"
echo "Anexe no chat o resumo.txt e os arquivos que vieram com mais de 0 bytes."
