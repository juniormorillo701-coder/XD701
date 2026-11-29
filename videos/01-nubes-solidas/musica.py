import numpy as np, wave, json
SR=44100; total=json.load(open('timeline.json'))['total']+1
n=int(SR*total); t=np.arange(n)/SR
def note(m): return 440*2**((m-69)/12)
prog=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,62]]  # Cmaj7 Am7 Fmaj7 G6
L=8.0; out=np.zeros(n)
for i in range(int(total/L)+1):
    s=int(i*L*SR); e=min(n,int((i*L+L+3)*SR))
    if s>=n: break
    tt=np.arange(e-s)/SR
    env=np.minimum(1,tt/2.5)*np.clip((L+3-tt)/3.0,0,1)
    for k,m in enumerate(prog[i%4]):
        f=note(m)
        out[s:e]+=env*(0.5*np.sin(2*np.pi*f*tt)+0.18*np.sin(2*np.pi*2*f*tt+0.3)+0.07*np.sin(2*np.pi*3*f*tt))*(0.9 if k else 1.1)*(1+0.004*np.sin(2*np.pi*0.3*tt+k))
    # soft high bell on each chord
    f=note(prog[i%4][3]+12); bt=tt; out[s:e]+=0.15*np.sin(2*np.pi*f*bt)*np.exp(-bt*1.2)
fade=np.minimum(1,t/4)*np.minimum(1,(total-t)/5)
out*=fade; out/=np.abs(out).max(); out*=0.5
w=wave.open('musica_raw.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
