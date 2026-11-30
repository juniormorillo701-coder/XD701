import numpy as np, wave, json, sys
D=sys.argv[2] if len(sys.argv)>2 else sys.argv[1]; name=sys.argv[1]; SR=44100; total=json.load(open(f'{D}/timeline.json'))['total']+0.5
n=int(SR*total); out=np.zeros(n+SR*6)
def f(m): return 440*2**((m-69)/12)
def piano(m, dur, vel):
    t=np.arange(int(SR*dur))/SR; fr=f(m)
    s=sum(a*np.sin(2*np.pi*fr*k*t*(1+0.0004*k))*np.exp(-t*(1.2+0.9*k)) for k,a in [(1,1),(2,.45),(3,.2),(4,.1),(5,.05)])
    return vel*s*np.minimum(1,t/0.004)
# Am  F  C  G (sad), 4 beats each, 64 bpm
seed=7 if name=='ramon' else 11; r=np.random.default_rng(seed)
chords=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]] if name=='ramon' else [[52,55,59,64],[48,52,55,60],[55,59,62,67],[50,54,57,62]]
bass=[45,41,48,43] if name=='ramon' else [40,36,43,38]
beat=60/64; t=0.4; i=0
mel=[76,74,72,71,72,69,67,69] if name=='ramon' else [71,72,74,71,69,67,66,67]
while t<total-2:
    c=chords[i%4]; s=int(t*SR); x=piano(bass[i%4],5,0.5); out[s:s+len(x)]+=x
    for k,m in enumerate([c[0],c[1],c[2],c[3],c[2],c[1],c[2],c[3]]):
        ss=int((t+k*beat/2)*SR); x=piano(m+12,3,0.22+0.05*r.random()); out[ss:ss+len(x)]+=x
    if i>=2:
        ss=int((t+beat*0.02)*SR); x=piano(mel[i%8],4,0.32); out[ss:ss+len(x)]+=x
    t+=4*beat; i+=1
out=out[:n]; tt=np.arange(n)/SR
# simple reverb
dry=out.copy()
for d,a in [(0.031,.4),(0.047,.35),(0.071,.3),(0.113,.25),(0.17,.2),(0.26,.15),(0.39,.1),(0.6,.07),(0.9,.04)]:
    k=int(d*SR); out[k:]+=a*dry[:n-k]
out*=np.minimum(1,tt/1.5)*np.minimum(1,(total-tt)/2.5); out/=np.abs(out).max(); out*=0.6
w=wave.open(f'{D}/musica.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close(); print('ok',name)
