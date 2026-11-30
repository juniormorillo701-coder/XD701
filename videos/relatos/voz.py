import json, subprocess, wave, os, sys, re
story=sys.argv[1]; sp=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base=os.path.join(os.path.dirname(os.path.abspath(__file__)),story); os.makedirs(base+'/frases',exist_ok=True)
data=json.load(open(base+'.json'))
LS=float(sys.argv[2]) if len(sys.argv)>2 else 1.1
LEAD=0.6; PAUSE={',':0.16,':':0.3,'.':0.42,'…':0.6}; LINEGAP=0.35
def dur(p):
    with wave.open(p) as w: return w.getnframes()/w.getframerate()
t=LEAD; lines=[]; words=[]; parts=[]; k=0
for li,L in enumerate(data['lines']):
    phrases=[m.group(0).strip() for m in re.finditer(r'[^,.:…]+[,.:…]*',L['text']) if m.group(0).strip()]
    ls=t
    for ph in phrases:
        out=f'{base}/frases/{k:03d}.wav'; k+=1
        subprocess.run([sp+'/tts/bin/piper','-m',sp+'/voices/es_MX-claude-high.onnx','--length-scale',str(LS),'-f',out],input=ph.encode(),stderr=subprocess.DEVNULL,check=True)
        d=dur(out); parts.append((t,out))
        ws=ph.split(); tot=sum(len(w)+2 for w in ws); a=t+0.08; span=d-0.2
        for w in ws:
            wd=span*(len(w)+2)/tot; words.append({'w':w,'s':round(a,3),'e':round(a+wd,3),'line':li}); a+=wd
        punct=ph[-1] if ph[-1] in PAUSE else '.'
        t+=d+PAUSE[punct]
    lines.append({'scene':L['scene'],'text':L['text'],'s':round(ls,3),'e':round(t,3)})
    t+=LINEGAP
total=round(t+1.6,3)
json.dump({'total':total,'lines':lines,'words':words},open(base+'/timeline.json','w'),ensure_ascii=False,indent=1)
inputs=[];flt=[]
for i,(st,p) in enumerate(parts):
    inputs+=['-i',p]; flt.append(f'[{i}]adelay={int(st*1000)}|{int(st*1000)}[a{i}]')
mix=''.join(f'[a{i}]' for i in range(len(parts)))+f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={total}[m]'
subprocess.run(['ffmpeg','-loglevel','error','-y',*inputs,'-filter_complex',';'.join(flt)+';'+mix,'-map','[m]','-ar','44100',base+'/narracion_raw.wav'],check=True)
print(story,'total',total)
