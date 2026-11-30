import json, sys, os, subprocess, difflib, unicodedata, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel
story=sys.argv[1]; OUT=sys.argv[5] if len(sys.argv)>5 else story; SPEED=float(sys.argv[2]) if len(sys.argv)>2 else 0.92; VOICE=sys.argv[3] if len(sys.argv)>3 else 'em_alex'
here=os.path.dirname(os.path.abspath(__file__)); kd=os.path.join(os.path.dirname(here),'kokoro')
K=Kokoro(f'{kd}/kokoro-v1.0.onnx',f'{kd}/voices-v1.0.bin'); M=WhisperModel('small',device='cpu',compute_type='int8')
data=json.load(open(f'{here}/{story}.json')); SR=24000
os.makedirs(f'{here}/{OUT}',exist_ok=True)
if '+' in VOICE:
    VOICE=sum(K.get_voice_style(p.split(':')[0])*float(p.split(':')[1]) for p in VOICE.split('+')).astype(np.float32)
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if c.isalnum() and unicodedata.category(c)!='Mn')
NUM={'8':'ocho','9':'nueve','10':'diez','3':'tres','2':'dos'}
LEAD=0.6; GAP=float(sys.argv[4]) if len(sys.argv)>4 else 0.45; t=LEAD; out=np.zeros(int(SR*80),np.float32); lines=[]; words=[]
for li,L in enumerate(data['lines']):
    a,_=K.create(L['text'].replace('…','...'),voice=VOICE,speed=SPEED,lang='es',sentence_pause=0.4,clause_pause=0.12)
    d=len(a)/SR; s=int(t*SR); out[s:s+len(a)]+=a
    a16=np.interp(np.arange(0,d,1/16000),np.arange(len(a))/SR,a).astype(np.float32)
    segs,_=M.transcribe(a16,language='es',word_timestamps=True,initial_prompt=L['text'])
    ww=[w for sg in segs for w in sg.words]
    # whisper char stream with times
    wc='';wt=[]
    for w in ww:
        tok=norm(NUM.get(w.word.strip(' .,'),w.word))
        for k,ch in enumerate(tok): wc+=ch; wt.append(w.start+(w.end-w.start)*k/max(1,len(tok)))
    sw=L['text'].split(); sc='';starts=[]
    for w in sw: starts.append(len(sc)); sc+=norm(w)
    sm=difflib.SequenceMatcher(None,sc,wc,autojunk=False); mp={}
    for bl in sm.get_matching_blocks():
        for k in range(bl.size): mp[bl.a+k]=wt[bl.b+k]
    def tat(ci):
        ks=sorted(mp); 
        if not ks: return d*ci/max(1,len(sc))
        lo=max([k for k in ks if k<=ci],default=None); hi=min([k for k in ks if k>=ci],default=None)
        if lo is None: return mp[hi]
        if hi is None or hi==lo: return mp[lo]
        return mp[lo]+(mp[hi]-mp[lo])*(ci-lo)/(hi-lo)
    for k,w in enumerate(sw):
        ws=tat(starts[k]); we=tat(starts[k]+len(norm(w))-1)+0.12
        words.append({'w':w,'s':round(t+ws,3),'e':round(t+we,3),'line':li})
    lines.append({'scene':L['scene'],'text':L['text'],'s':round(t,3),'e':round(t+d,3)})
    t+=d+GAP
total=round(t-GAP+1.8,3)
sf.write(f'{here}/{OUT}/narracion_raw.wav',out[:int(total*SR)],SR)
json.dump({'total':total,'lines':lines,'words':words},open(f'{here}/{OUT}/timeline.json','w'),ensure_ascii=False,indent=1)
print(story,'total',total)
