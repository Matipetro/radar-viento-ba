# Radar de Viento BA

Demo creada por **Matias Petroccello**. [Abrir el tablero](https://observatorio-meteo-bonaerense.pebblylute3.chatgpt.site/).

Compara las mediciones publicadas por la [red provincial MAPBA](https://apps.ambiente.gba.gob.ar/estaciones-meteorologicas/) en un mapa, un ranking y una tabla descargable. En el mapa, cada flecha apunta hacia donde sopla el viento y muestra la velocidad en km/h. La ficha de la estación indica de dónde viene el viento y la hora del dato. No hay una capa de pronóstico.

## Probar o publicar

- Para ver la interfaz con un corte de respaldo, servir `dist/` por HTTP (por ejemplo, `python3 -m http.server --directory dist 8000`). El modo estático no consulta la Provincia en vivo.
- Para una instalación con datos en vivo, ejecutar `node build.mjs` desde la raíz (Node.js 22 o superior, sin dependencias de npm). El archivo `build/worker.mjs` es un Worker ES module listo para desplegar como entrada en un entorno compatible con Cloudflare Workers. Publica los archivos del tablero y `/api/stations` en el mismo origen. No requiere claves para consultar la fuente pública.
- La consulta se actualiza cada cinco minutos mientras el tablero está abierto. Si falla la fuente, se muestra explícitamente un corte anterior. La hora de consulta es distinta de la hora de medición. Este prototipo no emite alertas operativas.

## Fuentes y licencias

Código propio bajo licencia [MIT](LICENSE). La licencia no se extiende a datos de la Provincia ni a cartografía del [IGN](https://www.ign.gob.ar/). Leaflet tiene su propia [licencia](dist/LEAFLET-LICENSE.txt).
