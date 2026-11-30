set -e
n=$1; title=$2
ffmpeg -loglevel error -y -i $n/narracion_raw.wav -af "highpass=f=70,lowpass=f=9500,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=200,aecho=0.8:0.85:35:0.05,loudnorm=I=-16:TP=-1.5" -ar 44100 $n/voz.wav
ffmpeg -loglevel error -y -i $n/video_mudo.mp4 -i $n/voz.wav -i $n/musica.wav -filter_complex "[1:a]aformat=channel_layouts=stereo,asplit=2[v][sc];[2:a]aformat=channel_layouts=stereo,volume=0.30[m];[m][sc]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=800[md];[v][md]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest ../relatos-out/$title-sin-subtitulos.mp4
ffmpeg -loglevel error -y -i ../relatos-out/$title-sin-subtitulos.mp4 -vf "ass=$n/subs.ass:fontsdir=fonts" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a copy ../relatos-out/$title-con-subtitulos.mp4
cp $n/subs.srt ../relatos-out/$title-subtitulos.srt
echo listo $title
