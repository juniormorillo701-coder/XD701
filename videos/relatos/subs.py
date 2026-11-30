import json, sys
name = sys.argv[1]; tl = json.load(open(f'{name}/timeline.json')); W = tl['words']
chunks = []; i = 0
while i < len(W):
    c = [W[i]]
    if len(W[i]['w'].strip('.,:…')) <= 3 and i + 1 < len(W) and W[i + 1]['line'] == W[i]['line'] and W[i]['w'][-1] not in '.,:…':
        c.append(W[i + 1]); i += 1
    chunks.append(c); i += 1
def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f'{h}:{m:02d}:{s:05.2f}'
ev = []
for k, c in enumerate(chunks):
    s = c[0]['s']; e = c[-1]['e'] + 0.25
    if k + 1 < len(chunks) and chunks[k + 1][0]['s'] - c[-1]['e'] < 0.6:
        e = chunks[k + 1][0]['s']
    txt = ' '.join(w['w'] for w in c).replace('…', '...')
    ev.append(f'Dialogue: 0,{ts(s)},{ts(e)},W,,0,0,0,,{{\\pos(540,1180)\\fscx85\\fscy85\\t(0,100,\\fscx100\\fscy100)}}{txt}')
hdr = '''[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Nunito Black,120,&H00FFFFFF,&H00FFFFFF,&H00201A1A,&H90000000,0,0,0,0,100,100,0,0,1,8,4,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
open(f'{name}/subs.ass', 'w').write(hdr + '\n'.join(ev) + '\n')
# plain SRT too (for CapCut)
def st(t): return f'{int(t//3600):02d}:{int(t%3600//60):02d}:{int(t%60):02d},{int(t%1*1000):03d}'
open(f'{name}/subs.srt', 'w').write('\n'.join(f"{k+1}\n{st(c[0]['s'])} --> {st(c[-1]['e']+0.2)}\n{' '.join(w['w'] for w in c)}\n" for k, c in enumerate(chunks)))
print(name, len(ev), 'chunks')
