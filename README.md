# Radar de Viento BA

Tablero independiente que reúne 23 estaciones de la red MAPBA, con mapa de viento, ranking por variable, buscador y exportación CSV.

[Ver demo pública](https://observatorio-meteo-bonaerense.pebblylute3.chatgpt.site/)

## Ejecutar en local

Con Python 3, desde la raíz:

```sh
python3 -m http.server 8000 --directory dist
```

Abrí http://localhost:8000. No requiere claves, base de datos ni instalación de paquetes. La cartografía se carga desde el IGN; la tabla y los filtros funcionan aunque no haya cartografía.

## Fuente y alcance

La demo contiene un corte fijo del **14/12/2026 a las 19:55 ART** de la [Red de Estaciones Meteorológicas Automáticas MAPBA](https://apps.ambiente.gba.gob.ar/estaciones-meteorologicas/), del Ministerio de Ambiente de la Provincia de Buenos Aires. Incluye sólo las estaciones publicadas en ese visor. No es un pronóstico, no se actualiza en vivo y no emite alertas. La precipitación se muestra como la publica la fuente, sin asumir un período de acumulación.

Para reproducir la extracción, guardá el HTML público de la fuente y pasalo a `python3 extract.py archivo.html`. El script produce JSON y verifica que el corte tenga las 23 estaciones esperadas, con identidad y coordenadas inequívocas.

Cartografía: [IGN Argentina](https://www.ign.gob.ar/). Biblioteca: Leaflet 1.9.4, licencia BSD de dos cláusulas en `dist/LEAFLET-LICENSE.txt`. Los datos de origen conservan sus condiciones aplicables.

## Licencia

El código y la documentación propios de Radar de Viento BA se ofrecen bajo la [licencia MIT](LICENSE). Esta licencia no se extiende a las observaciones publicadas en `dist/stations.json`, a la cartografía del IGN ni a la biblioteca Leaflet, que conserva su licencia en `dist/LEAFLET-LICENSE.txt`.
