"""Every sound in the episode is synthesised here (numpy only, no samples, no licences needed). Writes audio/fx.wav."""
import json,os,wave,numpy as np
R=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(R+'/audio/cues.json')); SR=48000; B=D['beds']; N=int(B['DUR']*SR)
rs=np.random.default_rng(7); dry=np.zeros((N+SR*4,2)); wet=np.zeros((N+SR*4,2))
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,soft=.25):
    f=np.fft.rfftfreq(len(x),1/SR)+1e-6; g=1/(1+(lo/f)**4)/(1+(f/hi)**4); return np.fft.irfft(np.fft.rfft(x)*g,len(x))
nz=lambda d:rs.standard_normal(int(d*SR))
def norm(x,p=1.): return x/(np.abs(x).max()+1e-9)*p
def env(t,a,d): return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def put(x,t,v=1,p=0,send=.25):
    i=int(max(0,t)*SR); x=x[:max(0,len(dry)-i)]; l,r=np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4); s=np.stack([x*l,x*r],1)*v*1.2; dry[i:i+len(x)]+=s; wet[i:i+len(x)]+=s*send
def pat(k=0):
    t=T(.3); f=92+8*(k%2); x=np.sin(2*np.pi*(f*t+14*(1-np.exp(-t/.02))*.12))*env(t,.004,.05)+.55*norm(bp(nz(.3),180,1300))*env(t,.006,.028); t2=np.maximum(0,t-.05); return norm(x+.25*norm(bp(nz(.3),900,3200))*(t>.05)*np.exp(-t2/.012),.8)
def tok(k=0):
    t=T(.4); b=590*(1.07 if k%2 else 1); x=sum(a*np.sin(2*np.pi*b*m*t+m)*np.exp(-t/d) for m,a,d in[(1,1,.055),(2.41,.6,.032),(3.93,.35,.02),(.5,.35,.07)]); return norm(x*np.minimum(1,t/.0008)+.5*norm(bp(nz(.4),1800,7000))*np.exp(-t/.005),.75)
def pluck(f,d=2.6,b=.5):
    n=int(SR/f); y=np.zeros(int(d*SR)); y[:n]=bp(rs.standard_normal(max(n,64)),60,5200)[:n]
    for i in range(n,len(y),n): 
        s=y[i-n:i]; q=y[i:i+n]; m=.996*(.5*s+.5*np.roll(s,1)); q[:]=m[:len(q)]
    return norm(y*np.exp(-T(d)/(d*.4)),.6)
def drone(d,a,b):
    t=T(d); x=sum(np.sin(2*np.pi*f*t+p)*g for f,p,g in[(55,0,1),(58.3,1,.8),(82.5,2,.35),(110.8,.5,.22),(165.9,2,.08)]); return norm(x)*np.linspace(a,b,len(t))**1.4
def swell(d,lo,hi,sh=1.2):
    t=T(d); return norm(bp(nz(d),lo,hi))*np.sin(np.pi*np.clip(t/d,0,1))**sh
def growl(d):
    t=T(d); f=62+8*np.interp(t,np.linspace(0,d,12),rs.standard_normal(12)); ph=np.cumsum(f)/SR; s=((ph%1)*2-1)*(.6+.4*np.sin(2*np.pi*27*t+3*np.sin(t*5))); x=norm(bp(s,90,620))+.35*norm(bp(nz(d),200,1100))*(.6+.4*np.sin(2*np.pi*27*t)); e=np.minimum(1,t/.18)*np.minimum(1,(d-t)/.05)*(.65+.35*np.abs(np.sin(2*np.pi*.7*t+1))); return norm(x*e,.8)
def creak(d):
    t=T(d); f=np.interp(t,[0,d*.3,d*.6,d],[95,160,120,235])*(1+.05*np.interp(t,np.linspace(0,d,30),rs.standard_normal(30))); ph=np.cumsum(f)/SR; x=np.where((ph%1)<.12,1.,-.13); return norm(bp(x,350,2600)*np.interp(t,np.linspace(0,d,16),rs.random(16)**1.4)*np.minimum(1,t/.2)*np.minimum(1,(d-t)/.1),.6)
def bell(f,d,a=1): 
    t=T(d); return norm(sum(g*np.sin(2*np.pi*f*m*t)*np.exp(-t/(d*k)) for m,g,k in[(1,1,.3),(2.76,.4,.14),(5.4,.2,.07)])*np.minimum(1,t/.002),a)
def one(c,i):
    s,v,p,d=c['s'],c['v'],c['p'],c['d']; t=c['t']
    if s=='pat': put(pat(i),t,v*.85,p,.30)
    elif s=='tok': put(tok(i),t,v*.62,p,.55)
    elif s=='light': put(swell(.22,500,3000,.7)*.25+0,t,v,p); put(bell(880*[1,1.122,1.335,1.5][i%4],.9,.16),t+.03,v,p,.6)
    elif s=='slam': x=T(.6); put(norm(np.sin(2*np.pi*70*x)*np.exp(-x/.09)+.5*norm(bp(nz(.6),300,4000))*np.exp(-x/.03),.9),t,v,p,.2)
    elif s=='ink': put(swell(.9,1500,5200)*.10,t,v,p)
    elif s=='paper': put(norm(bp(nz(.5),1200,7000))*np.abs(np.interp(T(.5),np.linspace(0,.5,14),rs.random(14)**2))*.3,t,v,p)
    elif s=='pop': put(bell(660,.5,.35),t,v,p,.4)
    elif s=='tick': x=T(.12); put(norm(bp(nz(.12),500,3500)*np.exp(-x/.02),.5),t,v,p)
    elif s in('clunk','tock'): x=T(.35); f=310 if s=='clunk' else 520; put(norm((np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.3*x))*np.exp(-x/.045)+.3*norm(bp(nz(.35),400,3000))*np.exp(-x/.012),.6),t,v,p,.25)
    elif s=='fizz': x=T(1.8); put(norm(bp(nz(1.8)*(rs.random(len(x))>.985),1500,9000))*.35*np.minimum(1,x/.1)*np.minimum(1,(1.8-x)/.5),t,v,p)
    elif s=='scroll': put(swell(.7,250,2600)*.5,t,v,p); put(bell(196,2.2,.35),t+.35,v,p,.6)
    elif s=='drum': x=T(1.4); put(norm(np.sin(2*np.pi*(62*x+3*(1-np.exp(-x/.03))))*np.exp(-x/.28)+.3*norm(bp(nz(1.4),80,700))*np.exp(-x/.04),.95),t,v,p,.5)
    elif s=='splash': put(swell(.5,600,5000,.6)*.4,t,v,p,.4)
    elif s=='trip': x=T(.25); put(norm(bp(nz(.25),120,1500)*np.exp(-x/.04),.8),t,v,p)
    elif s=='thud': x=T(.7); put(norm(np.sin(2*np.pi*(52*x+2*(1-np.exp(-x/.02))))*np.exp(-x/.12)+.5*norm(bp(nz(.7),100,1800))*np.exp(-x/.05),1.),t,v,p,.15)
    elif s=='breath': x=T(.95); put(norm(bp(nz(.95),260,1500))*np.sin(np.pi*x/.95)**1.6*.55,t,v,p,.05)
    elif s=='cloth': put(swell(.8,900,4200)*.3,t,v,p)
    elif s=='beat':
        for o,g in((0,1),(.17,.7)): x=T(.3); put(norm(np.sin(2*np.pi*48*x)*np.exp(-x/.07)),t+o,v*g*.9,p,.05)
    elif s=='creak': put(creak(d),t,v,p,.4)
    elif s=='whoosh': put(swell(1.1,160,1900,2)*.95,t,v,p,.3)
    elif s=='growl': put(growl(d),t,v*.75,p,.35)
    elif s=='rustle': x=T(d); put(norm(bp(nz(d),1400,7500))*np.interp(x,np.linspace(0,d,int(d*9)+2),rs.random(int(d*9)+2)**1.5)*np.minimum(1,(d-x)/.05)*.6,t,v,p,.2)
    elif s=='swing': put(swell(.55,300,1500,2)*.35,t,v,p)
    elif s=='drip': x=T(.18); f=900+500*rs.random(); put(norm(np.sin(2*np.pi*(f*x+900*x*x))*np.exp(-x/.035),.4),t,v,p,.4)
    elif s=='eerie': x=T(3); put(norm(np.sin(2*np.pi*554*x+2*np.sin(x*4))+np.sin(2*np.pi*587*x)+.5*np.sin(2*np.pi*277*x))*np.sin(np.pi*x/3)**1.5*.22,t,v,p,.8)
    elif s=='scrape': put(swell(.6,1800,6500)*.28,t,v,p)
def fade(x,a=.35,b=.35):
    n=len(x); A,Z=min(n//2,int(a*SR)),min(n//2,int(b*SR)); x[:A]*=np.linspace(0,1,A); x[n-Z:]*=np.linspace(1,0,Z); return x
def wind(d,lo,hi,g): t=T(d); m=.55+.45*np.interp(t,np.linspace(0,d,int(d*.6)+3),rs.random(int(d*.6)+3)); return norm(bp(nz(d),lo,hi))*m*g
def crickets(d,g):
    t=T(d); x=np.zeros(len(t))
    for f,r,o in((4180,2.1,0),(4620,1.63,.4),(3890,1.37,.9)): x+=np.sin(2*np.pi*f*t)*(np.sin(2*np.pi*31*t)>0)*(((t*r+o)%1)<.34)*(.6+.4*np.sin(t*.8+o))
    return bp(x,3000,6000)*g
def bed(x,a,p=0,send=0): put(x,a,1,p,send)
for k,(a,b) in [(k,s[:2]) for k in('dusk','card','room','night','morning','loop','ink') for s in B[k]]:
    d=max(.3,b-a)
    if k in('dusk','loop'): bed(fade(wind(d,120,700,.10)),a); bed(fade(crickets(d,.012)),a,.4)
    if k=='night': bed(fade(wind(d,140,900,.13)),a,-.2); bed(fade(crickets(d,.011)),a,.5); bed(fade(wind(d,2200,6500,.022)),a,.3)
    if k in('room','card'): bed(fade(wind(d,60,320,.07)),a); y=rs.standard_normal(int(d*SR))*(rs.random(int(d*SR))>.99985); bed(fade(norm(bp(y,700,5000))*.12),a,-.4)
    if k=='morning':
        bed(fade(wind(d,150,800,.07)),a)
        for q in np.arange(a+.4,b-.6,1.35):
            for j in range(rs.integers(2,5)): x=T(.12); f=2900+900*rs.random(); put(np.sin(2*np.pi*(f*x+5200*x*x*(1 if j%2 else -1)))*np.sin(np.pi*x/.12)**2*.05,q+j*.15,1,rs.uniform(-.8,.8),.6)
    if k=='ink':
        bed(fade(wind(d,80,400,.05)),a); sc=[146.8,155.6,196,220,261.6,293.7]; seq=[0,3,2,5,4,3,1,0,3,4,2,1,0,2,3,1,0]
        for i,q in enumerate(np.arange(a+.9,b-1,1.62)): put(pluck(sc[seq[i%len(seq)]]),q,.20,-.25+.5*(i%2),.7)
for a,b,g0,g1 in B['drone']: bed(fade(drone(b-a,g0,g1)*.20,1.2,.06),a)
for i,c in enumerate(D['cues']):
    if c['s']!='cut': one(c,i)
n=int(1.5*SR); ir=np.stack([norm(bp(rs.standard_normal(n),180,4200))*np.exp(-np.arange(n)/SR/.34) for _ in(0,1)],1); L=1<<int(np.ceil(np.log2(len(wet)+n)))
for ch in(0,1): dry[:,ch]+=np.fft.irfft(np.fft.rfft(wet[:,ch],L)*np.fft.rfft(ir[:,ch]/np.sqrt((ir[:,ch]**2).sum()),L),L)[:len(dry)]*.55
# sudden silences are part of the story
g=np.ones(len(dry)); 
def duck(a,b,to,r=.04):
    i,j=int(a*SR),int(b*SR); q=int(r*SR); g[i:j]*=to; g[i-q:i]*=np.linspace(1,to,q)
cut=int(B['BLACK']*SR); g[cut:]=0; dry*=g[:,None]
x=dry[:N]; x=np.tanh(x*1.1)/np.tanh(1.1); pk=np.abs(x).max(); x=x/max(1,pk/.95)
with wave.open(R+'/audio/fx.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
print('fx.wav',round(len(x)/SR,2),'s peak',round(float(np.abs(x).max()),2))
