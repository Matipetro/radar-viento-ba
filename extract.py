import re,json,html,sys,unicodedata
from pathlib import Path
from datetime import datetime,timezone
strp=lambda s:' '.join(html.unescape(re.sub('<[^>]+>',' ',s)).split())
norm=lambda s:unicodedata.normalize('NFKD',s.casefold()).encode('ascii','ignore').decode()
raw=Path(sys.argv[1]).read_text()
coords={norm(strp(name)):[float(lat),float(lon)] for lat,lon,name in re.findall(r'L\.marker\(\[(-[\d.]+), (-[\d.]+)\].*?\.bindTooltip\("([^"]+)"',raw,re.S)}
assert len(coords)==23,len(coords)
keys={'Temperatura':'temp','Humedad':'hum','Presión':'pressure','Radiación Solar':'solar','Precipitaciones':'rain','Velocidad de Viento':'wind','Dirección de Viento':'dir'}
rows=[]
for s in re.split(r'<div class="station-card weather-station-card', raw)[1:]:
  h=re.search(r'<h5 class="station-title[^"]*">(.*?)</h5>',s,re.S)[1]
  name=strp(h)
  stamp=re.search(r'Última actualización:\s*([\d/]+ [\d:]+)',s)[1]
  href=re.search(r'href="(https://apps\.ambiente\.gba\.gob\.ar/estaciones-meteorologicas/estacion/(\d+))"',s)
  row=dict(name=name,network=re.search(r'title="Red (Omixom|TECMES)"',h)[1],when=stamp,link=href[1],id=href[2],coords=coords[norm(name)])
  for tr in re.findall(r'<tr[^>]*>(.*?)</tr>',s.split('</tbody>')[0],re.S):
    col=[strp(c) for c in re.findall(r'<td[^>]*>(.*?)</td>',tr,re.S)]
    if len(col)==3 and col[0] in keys:
      try: row[keys[col[0]]]=float(col[1].replace('.','').replace(',','.'))
      except ValueError: row[keys[col[0]]]=None
  rows.append(row)
assert len(rows)==23 and len({r['id'] for r in rows})==23
assert all(len(set(keys.values()) & r.keys())==7 for r in rows)
print(json.dumps({'stations':rows},ensure_ascii=False))
