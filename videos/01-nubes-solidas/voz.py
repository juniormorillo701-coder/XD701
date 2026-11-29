import json, subprocess, wave, os, sys
base=os.path.dirname(os.path.abspath(__file__)); sp=os.path.dirname(base)
data=json.load(open(os.path.join(base,'narracion.json')))
os.makedirs(os.path.join(base,'lineas'),exist_ok=True)
SR=22050; LEAD=1.2; GAP=0.45; BEATGAP=1.3
t=LEAD; timeline=[]; parts=[]
def dur(p):
    with wave.open(p) as w: return w.getnframes()/w.getframerate()
k=0
for bi,b in enumerate(data):
    bstart=t; caps=[]
    for li,line in enumerate(b['lines']):
        out=os.path.join(base,'lineas',f'{k:03d}.wav'); k+=1
        subprocess.run([os.path.join(sp,'tts/bin/piper'),'-m',os.path.join(sp,'voices/es_MX-claude-high.onnx'),'--length-scale','1.12','--sentence-silence','0.35','-f',out],input=line.encode(),stderr=subprocess.DEVNULL,check=True)
        d=dur(out); caps.append({'text':line,'start':round(t,3),'end':round(t+d,3)}); parts.append((t,out)); t+=d+GAP
    t+=BEATGAP-GAP
    timeline.append({'scene':b['scene'],'start':round(bstart-(LEAD if bi==0 else BEATGAP/2),3),'end':round(t-BEATGAP/2,3),'captions':caps})
total=t+1.8
timeline[-1]['end']=round(total,3)
json.dump({'total':round(total,3),'beats':timeline},open(os.path.join(base,'timeline.json'),'w'),ensure_ascii=False,indent=1)
# build one narration track with exact offsets
inputs=[];flt=[]
for i,(st,p) in enumerate(parts):
    inputs+=['-i',p]; flt.append(f'[{i}]adelay={int(st*1000)}|{int(st*1000)}[a{i}]')
mix=''.join(f'[a{i}]' for i in range(len(parts)))+f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={total}[m]'
subprocess.run(['ffmpeg','-loglevel','error','-y',*inputs,'-filter_complex',';'.join(flt)+';'+mix,'-map','[m]','-ar','44100',os.path.join(base,'narracion_raw.wav')],check=True)
print('total',round(total,1),'s')
