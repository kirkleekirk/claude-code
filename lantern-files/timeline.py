"""Builds engine/timeline.js from script.json. Uses audio/voice/<ACT>_<n>.wav lengths when they exist, else 145 words a minute."""
import json,os,re,wave
R=os.path.dirname(os.path.abspath(__file__)); S=json.load(open(R+'/script.json')); t=0.95; out=[]
for a in S:
    for i,l in enumerate(a['lines']):
        w=l['text'].split(); f=f"{R}/audio/voice/{a['act']}_{i}.wav"
        if os.path.exists(f):
            with wave.open(f) as h: d=h.getnframes()/h.getframerate()
        else: d=max(.55,len(w)/145*60)
        keys=[re.sub(r"[^\w'-]",'',k).lower() for k in l['key'].split()]
        c=[len(x)+2.2+(3 if x[-1] in ',.' else 0) for x in w]; tot=sum(c); words=[]; q=t
        for x,k in zip(w,c):
            words.append({'w':x,'s':round(q,3),'k':re.sub(r"[^\w'-]",'',x).lower() in keys}); q+=d*k/tot
        ch=[];j=0
        for part in l['cap'].split(' / '):
            n=len(part.split()); ch.append(words[j:j+n]); j+=n
        out.append({'act':a['act'],'i':i,'s':round(t,3),'e':round(t+d,3),'text':l['text'],'chunks':ch}); t+=d+l['after']
json.dump(out,open(R+'/audio/timeline.json','w')); open(R+'/engine/timeline.js','w').write('const TL='+json.dumps(out,ensure_ascii=False)+';const DUR='+str(round(t,3))+';\n')
print('duration',round(t,2)); 
for a in S:
    x=[o for o in out if o['act']==a['act']]; print(a['act'],x[0]['s'],x[-1]['e'])
