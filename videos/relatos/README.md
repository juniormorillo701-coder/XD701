# Relatos tristes (Shorts verticales, ~41 s)

Dos historias originales en estilo caricatura 3D (sombreado plano, contornos negros), con voz calmada, piano triste y subtítulos palabra por palabra.

- `ramon.json`: "Los domingos de don Ramón" (guion y escenas)
- `lucia.json`: "El dibujo de Lucía"

Pasos para generar cada video:
1. Voz: `python3 voz.py ramon 1.04` crea `ramon/timeline.json` con el tiempo de cada palabra.
2. Música: `python3 musica.py ramon`
3. Subtítulos: `python3 subs.py ramon` crea `.ass` (quemados) y `.srt` (para CapCut).
4. Video: `bash run.sh ramon` (hace falta Three.js servido en `/node_modules` y un servidor http en el puerto 8765).
5. Unir todo: `bash final.sh ramon nombre` (sale una versión sin subtítulos y otra con subtítulos).

## Voces (v2): Kokoro TTS, licencia Apache 2.0
- Voz 1 "alex": `em_alex` (carpetas `ramon/` y `lucia/`)
- Voz 2 "santa": `em_santa` (carpetas `*_v2/`)
- Voz 3 "grave": mezcla `em_alex:0.55+am_onyx:0.45` (carpetas `*_v3/`)

`voz2.py` narra cada línea completa con Kokoro y saca el tiempo de cada palabra con faster-whisper. `all.sh` genera todas las versiones.
