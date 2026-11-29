# Video 01: ¿Qué pasaría si las nubes fueran sólidas?

Todo el video se genera con código:

| Archivo | Qué hace |
| --- | --- |
| `narracion.json` | Texto de la narración, dividido por escena y por frase |
| `voz.py` | Genera la voz con Piper (voz `es_MX-claude-high`, ritmo lento) y escribe `timeline.json` con los tiempos de cada frase |
| `musica.py` | Sintetiza la música ambiental de fondo |
| `video.html` | Las 8 escenas 3D (Three.js), con subtítulos y textos en pantalla, sincronizadas con `timeline.json` |
| `renderseg.js` | Renderiza un rango de cuadros con Chromium sin interfaz y lo codifica con ffmpeg |

Video final: 1280×720, 24 fps, 3:52, voz + música que baja de volumen cuando habla la narradora.

## Versión Short (vertical)
- `short/narracion.json`: guion corto, de 46 segundos.
- `short/timeline_short.json`: tiempos del Short.
- `short/renderseg_v.js`: renderiza en vertical 1080×1920 a 30 fps.
- Las escenas son las mismas (`video.html?w=720&h=1280&pr=1.5&tl=timeline_short.json`). No lleva subtítulos.
