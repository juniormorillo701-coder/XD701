set -e
page=$1; d=$2; N=$(python3 -c "import json,math;print(math.ceil(json.load(open('$d/timeline.json'))['total']*30))")
mkdir -p $d/seg; per=$(( (N+2)/3 ))
for k in 0 1 2; do s=$((k*per)); e=$(( (k+1)*per )); [ $e -gt $N ] && e=$N; node renderseg2.js $page.html $s $e $d/seg/s$k.mp4 $d & done; wait
printf "file 's0.mp4'\nfile 's1.mp4'\nfile 's2.mp4'\n" > $d/seg/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i $d/seg/list.txt -c copy $d/video_mudo.mp4; echo FIN $d $N
