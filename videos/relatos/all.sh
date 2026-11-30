set -e
export HF_HUB_DISABLE_XET=1
while pgrep -f "final.sh lucia|renderseg.js lucia" >/dev/null; do sleep 10; done
O=../relatos-out/final
bash final2.sh ramon $O/los-domingos-de-don-ramon/voz1-alex
bash final2.sh lucia $O/el-dibujo-de-lucia/voz1-alex
for n in ramon lucia; do
  G=1.05; [ $n = lucia ] && G=1.3
  ../tts/bin/python voz2.py $n 0.82 em_santa $G ${n}_v2
  ../tts/bin/python voz2.py $n 0.82 em_alex:0.55+am_onyx:0.45 $G ${n}_v3
done
for n in ramon lucia; do for v in v2 v3; do d=${n}_$v; python3 musica.py $n $d; python3 subs.py $d; done; done
for n in ramon lucia; do
  T=los-domingos-de-don-ramon; [ $n = lucia ] && T=el-dibujo-de-lucia
  bash run2.sh $n ${n}_v2 > ${n}_v2/render.log 2>&1; bash final2.sh ${n}_v2 $O/$T/voz2-santa
  bash run2.sh $n ${n}_v3 > ${n}_v3/render.log 2>&1; bash final2.sh ${n}_v3 $O/$T/voz3-grave
done
echo TODO_LISTO
