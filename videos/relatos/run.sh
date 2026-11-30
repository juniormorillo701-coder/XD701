set -e
name=$1; N=$(python3 -c "import json,math;print(math.ceil(json.load(open('$name/timeline.json'))['total']*30))")
mkdir -p $name/seg; per=$(( (N+2)/3 ))
for k in 0 1 2; do s=$((k*per)); e=$(( (k+1)*per )); [ $e -gt $N ] && e=$N; node renderseg.js $name.html $s $e $name/seg/s$k.mp4 & done; wait
printf "file 's0.mp4'\nfile 's1.mp4'\nfile 's2.mp4'\n" > $name/seg/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i $name/seg/list.txt -c copy $name/video_mudo.mp4; echo FIN $name $N
