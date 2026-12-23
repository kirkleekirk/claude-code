'use strict';
// Episode 1: Okuri-inu. Shots are anchored to spoken lines, so a new voice track re-times everything.
const L=(a,i)=>TL.find(q=>q.act===a&&q.i===i);
const GOLD='#ffd23f',PALE='#cfe6c4';
const STEP=.62;                                   // seconds between Wren's footfalls
// footfalls: every ripple on screen and every step sound comes from this list
const ST=[];const steps=(who,t0,t1,gap,v=1,tag='',off=0)=>{let k=0;for(let t=t0+off;t<t1-.01;t+=gap)ST.push({who,t:+t.toFixed(3),v,tag,k:k++})};
const lastSteps=(tag,who)=>ST.filter(s=>s.tag===tag&&(!who||s.who===who));
const T={hook:L('HOOK',0).s,hookB:L('HOOK',1).s-.1,card:L('CARD',0).s-.45,map:L('ARRIVAL',0).s-.3,house:L('ARRIVAL',0).s+2.75,hall:L('ARRIVAL',1).s-.15,sandal:L('ARRIVAL',2).s-.12,bowl:L('ARRIVAL',3).s-.12,cord:L('ARRIVAL',4).s-.12,
  leg:L('LEGEND',0).s-.3,shrine:L('NIGHT',0).s-.3,down:L('NIGHT',2).s-.15,feet:L('NIGHT',3).s-.1,stop:L('NIGHT',6).s-.1,face:L('NIGHT',8).s-.1,pov:L('SIGHTING',0).s-.15,count:L('SIGHTING',2).s-.15,root:L('FALL',0).s-.15,ground:L('FALL',1).s+.05,yawn:L('FALL',5).s-.15,waitD:L('FALL',7).s-.1,waitW:L('FALL',8).s-.1,unfold:L('FALL',9).s-.15,notme:L('FALL',10).s-.1,leap:L('FALL',11).s-.1,hide:L('HOME',0).s-.2,four:L('HOME',2).s-.15,gate:L('HOME',3).s-.15,bow:L('HOME',5).s-.1,gift:L('HOME',7).s-.15,morn:L('MORNING',0).s-.4,nail:L('MORNING',2).s-.15,turn:L('MORNING',3).s-.15,gface:L('MORNING',4).s-.15,win:L('LOOP',0).s-.3,road:L('LOOP',2).s-.35};
const BLACK=DUR-.5;
steps('dog',.25,T.hookB,STEP,.75,'hook');
steps('dog',T.card+2.3,T.card+4.0,STEP,.35,'card');
steps('dog',L('LEGEND',2).s,L('LEGEND',4).s-.2,STEP,.4,'ink');
steps('dog',L('NIGHT',3).s-.05,L('NIGHT',6).s+.05,STEP,.8,'feet');
steps('dog',T.count+.35,T.root-.1,STEP/2*2,.7,'six');steps('dog',T.count+.35,T.root-.1,STEP,.55,'six',.16);
steps('tall',L('SIGHTING',3).s+.2,T.root-.1,.79,.75,'six');
steps('dog',T.root,L('FALL',1).s-.05,STEP,.8,'root');
steps('dog',L('HOME',2).s-.7,L('HOME',2).e+.3,.62,.8,'four');steps('dog',L('HOME',2).s-.7,L('HOME',2).e+.3,.62,.6,'four',.2);
steps('tall',L('LOOP',1).s+.2,BLACK-1.4,.92,.7,'loop');
ST.push({who:'dog',t:BLACK-.42,v:1,tag:'third',k:0});
const TOK=[];for(let t=L('FALL',9).s+.3;t<L('FALL',9).e+.4;t+=.42)TOK.push(t);

const S=[];const shot=(a,fn)=>S.push({a,fn});

// ---------- HOOK
shot(0,(c,t,lt,u)=>{const z=1.0+.13*lt/6.5,ph=lt*.5/STEP,v=.40+.012*lt;const W0=RD(v),D=RD(.105+.004*lt);W0.x-=96;D.x+=34;let P;
  road(c,t,{z,y:985+18*lt/6,x:Math.sin(lt*.3)*8,at:[[.10,c=>{}]],draw:c=>{
    lay(c,()=>{c.globalAlpha=.9;dog(c,{x:D.x,y:D.y+6,s:.27,phase:ph,noeye:true,col:{b:'#2b1f3d',d:'#231932',l:'#33264a',m:'#33264a'},flip:false})});
    el(c,W0.x,W0.y+4,46,9,'rgba(30,14,40,.45)');P=kid(c,WREN,{x:W0.x,y:W0.y,s:.76,phase:ph,stride:26,lantern:true,t,head:{turn:.25,mouth:'flat',gx:-.4,brow:.3}});
    for(const s of lastSteps('hook'))ripple(c,D.x+(s.k%2?14:-14),D.y+8,t-s.t,GOLD,.42,.9)}});
  lights(c,[[0,'#d8c8e4'],[.5,'#ffe6d2'],[1,'#8a7096']],[P&&{x:P[0],y:P[1],r:430,i:.8,col:'#ffbf7d'}]);
  lay(c,()=>{view(c,540+Math.sin(lt*.3)*8,985+18*lt/6,z);if(P)glow(c,W0.x+58,W0.y-100,150,'#ff8a4a',.75);const bl=(lt%3.1)>2.95?.1:1;eyePair(c,D.x+47,D.y-68,.56,bl)})});
shot(T.hookB,(c,t,lt,u,d)=>{const z=1.55+.10*u;let P;const pinch=sm(.5,1.0,lt);
  road(c,t,{z,y:1035,x:-40+20*u,draw:c=>{lay(c,()=>{const s=1-.30*pinch;P=kid(c,WREN,{x:395,y:1330,s:1.02,pose:pinch>.5?'sit':null,drop:72*pinch,feet:pinch>.5?[[112,0],[124,-5]]:null,lantern:true,hand:[lerp(62,78,pinch),-190],t,swing:Math.sin(lt*5)*.2*Math.exp(-lt),head:{turn:.1,mouth:lt>1.6?'smile':'talk',open:.5+.5*Math.sin(t*17),brow:.1,blink:(lt>.9&&lt<1.02)?1:0}})})}});
  lights(c,[[0,'#b8a4cc'],[.5,'#e8c4c4'],[1,'#7a6490']],[P&&{x:P[0],y:P[1],r:620,i:.9,col:'#ffbf7d'}]);
  if(P)glow(c,P[0],P[1],210,'#ff8a4a',.6);
  lay(c,()=>{view(c,500+20*u,1035,z);const k=lt<1.3?0:1;const D=RD(k?.14:.09);eyePair(c,D.x+(k?52:34),D.y-(k?70:50),k?.62:.42,(lt>1.12&&lt<1.35)?0:1,{gy:k?1:0})})});

// ---------- FILE CARD
function cardArt(){return art('card',900,1230,(c)=>{const r=rng(12);path(c,'M8 14L892 4L896 1222L4 1226Z','#efe2c4');for(let i=0;i<900;i++)el(c,r()*900,r()*1230,1+r()*2,1+r()*1.5,`rgba(120,86,50,${r()*.18})`);for(let i=0;i<7;i++)el(c,r()*900,r()*1230,60+r()*120,50+r()*90,'rgba(166,120,70,.06)');
  c.strokeStyle='#3b2c33';c.lineWidth=5;c.strokeRect(36,38,828,1152);c.lineWidth=2;c.strokeRect(48,50,804,1128);
  c.fillStyle='#3b2c33';c.fillRect(36,38,828,84);c.font='46px Fira';c.fillStyle='#efe2c4';c.textBaseline='middle';c.fillText('THE LANTERN FILES',66,82);c.textAlign='right';c.fillStyle='#ffb35a';c.fillText('FILE #1',836,82);
  c.save();c.beginPath();c.rect(72,150,560,560);c.clip();c.fillStyle='#d9c49b';c.fillRect(72,150,560,560);el(c,410,360,150,150,'#c8483c');ridge(c,72,640,560,120,'#a08a68',4,.006,300);ridge(c,72,640,610,70,'#7c6a54',9,.008,300);c.fillStyle='#54473f';c.fillRect(72,650,560,80);
  dog(c,{x:340,y:668,s:1.02,phase:.12,col:{b:'#2a2230',d:'#1b1520',l:'#4a3e4c',m:'#4a3e4c'},t:0});for(let i=0;i<26;i++)for(let k=0;k<3;k++)leaf(c,80+i*22+k*5,712,40+r()*40,-Math.PI/2+(k-1)*.4,'#2f2630');c.restore();c.strokeStyle='#3b2c33';c.lineWidth=4;c.strokeRect(72,150,560,560);
  c.fillStyle='#2a1f28';c.font='150px Yuji';c.textAlign='center';['送','り','犬'].forEach((k,i)=>c.fillText(k,745,245+i*165));c.fillStyle='#c8483c';c.fillRect(705,646,80,64);c.font='46px Yuji';c.fillStyle='#efe2c4';c.fillText('一',745,680);
  c.textAlign='left';c.fillStyle='#2a1f28';c.font='116px Fira';c.fillText('OKURI-INU',70,790);c.font='50px Fira';c.fillStyle='#6b4a48';c.fillText('The Escorting Dog',74,872);
  c.font='34px Fira';c.fillStyle='#8a6f5e';c.fillText('SEEN',74,938);c.fillText('DANGER',74,1008);c.fillStyle='#2a1f28';c.font='42px Fira';c.fillText('Japan, mountain roads',230,938);
  c.setLineDash([10,9]);c.strokeStyle='#a98d6c';c.lineWidth=3;line2(c,72,1056,828,1056);c.setLineDash([])})}
function line2(c,a,b,d,e){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
function deskArt(){return art('desk',1300,2200,c=>{c.fillStyle='#5a3a34';c.fillRect(0,0,1300,2200);const r=rng(6);for(let i=0;i<8;i++){c.fillStyle=mix('#6a453a','#4a2f2e',r());c.fillRect(i*165,0,160,2200);for(let k=0;k<16;k++){c.beginPath();const x=i*165+r()*160,y=r()*2200;c.moveTo(x,y);c.bezierCurveTo(x+14,y+100,x-14,y+200,x+6,y+340);c.strokeStyle='rgba(30,16,20,.25)';c.lineWidth=3;c.stroke()}}})}
shot(T.card,(c,t,lt,u,d)=>{fillAll(c,'#3a2626');const z=1+.035*u;const drop=back(lt/.38),q=1-drop;
  lay(c,()=>{view(c,540,960,z);c.drawImage(deskArt(),-110,-140);
    c.save();c.translate(510,800);c.rotate(-.022+q*.35);const s=(1.0+.7*Math.max(0,q))*.98;c.scale(s,s);c.fillStyle='rgba(10,4,14,.45)';c.fillRect(-436+16+q*60,-600+26+q*90,890,1216);c.drawImage(cardArt(),-450,-615);
      for(let i=0;i<5;i++){const on=lt>.95+i*.2&&i<4;const pop=i<4?1+.35*Math.exp(-Math.max(0,lt-.95-i*.2)*9)*(on?1:0):1;c.save();c.translate(-198+i*88,362);c.scale(.72*pop,.72*pop);lantern(c,0,0,0,{lit:on?1:0});c.restore()}
      const ru=clamp((lt-2.0)/1.0);if(ru>0){c.save();c.beginPath();c.rect(-420,440,860*ru,160);c.clip();c.font='54px Fira';c.fillStyle='#c62232';c.textAlign='center';c.textBaseline='middle';c.fillText('IF YOU FALL,',0,482);c.fillText('YOU ARE ONLY RESTING.',0,540);c.restore()}
    c.restore();});
  const lx=800+Math.sin(t*1.1)*40,ly=250;lights(c,'#77607c',[{x:lx-120,y:ly+350,r:1500,i:1,col:'#ffdcae'}]);
  lay(c,()=>{view(c,510,960,z);for(let i=0;i<4;i++)if(lt>.95+i*.2)glow(c,510-198+i*88+8,800+362+40,95,'#ff8a3a',.55)})});

// ---------- ARRIVAL
const mp=(lo,la)=>[(lo-138.2)*118,-(la-36.25)*146];
const mapArt=()=>art('map',2600,2600,c=>{c.fillStyle='#4f8f9c';c.fillRect(0,0,2600,2600);const r=rng(3);for(let i=0;i<120;i++){const x=r()*2600,y=r()*2600;path(c,`M${x} ${y}q14 -12 28 0t28 0`,null,'rgba(210,240,235,.35)',4)}
  c.translate(1300,1300);for(const[k,rs]of Object.entries(MAP)){const jp=k==='Japan';for(const p of rs){const pts=p.map(q=>mp(q[0],q[1]));if(jp){c.save();c.translate(8,14);poly(c,pts,'rgba(20,50,60,.35)');c.restore()}poly(c,pts,jp?'#f0dcae':'#7fae9f');c.strokeStyle=jp?'#a9794a':'#6a9a8c';c.lineWidth=jp?5:3;c.stroke()}}
  const mt=rng(8);for(const[lo,la]of[[137.6,36.6],[137.9,36.0],[138.4,36.45],[138.0,35.5],[138.9,36.8],[139.3,37.3],[137.0,35.9],[140.2,38.6],[140.7,39.8],[136.4,35.4],[135.7,34.1],[134.4,35.2],[133.2,33.7],[131.1,32.8],[142.8,43.4],[132.8,34.9],[139.0,35.9]]){const[x,y]=mp(lo,la),s=26+mt()*14;path(c,`M${x-s} ${y+s*.6}L${x} ${y-s}L${x+s} ${y+s*.6}Z`,'#8d9a6a');path(c,`M${x-s*.3} ${y-s*.5}L${x} ${y-s}L${x+s*.3} ${y-s*.5}L${x} ${y-s*.25}Z`,'#fff6df')}
  for(let i=1;i<4;i++){c.fillStyle='rgba(20,30,40,.10)';c.fillRect(-1300+i*650-3,-1300,6,2600);c.fillStyle='rgba(255,255,255,.08)';c.fillRect(-1300+i*650+3,-1300,60,2600);c.fillStyle='rgba(20,30,40,.08)';c.fillRect(-1300,-1300+i*650,2600,6)}});
shot(T.map,(c,t,lt,u,d)=>{const e=sm(.1,2.4,lt),z=lerp(.88,1.75,e);const G=mp(138.25,36.4);
  lay(c,()=>{view(c,lerp(60,G[0],e),lerp(-150,G[1]+130,e),z,-.03+.03*e);c.drawImage(mapArt(),-1300,-1300);
    const k=1/z;c.save();c.font=`${100*k}px Fira`;c.textAlign='center';c.lineWidth=16*k;c.lineJoin='round';c.strokeStyle='#5a3528';c.fillStyle='#fff3d6';c.globalAlpha=1-sm(1.0,1.5,lt);c.strokeText('JAPAN',-170,-330);c.fillText('JAPAN',-170,-330);c.restore();
    const a=[G[0]-430,G[1]+330];c.setLineDash([22*k,16*k]);c.strokeStyle='#d8343f';c.lineWidth=11*k;c.lineCap='round';c.beginPath();const n=clamp((lt-.25)/1.35);for(let i=0;i<=30*n;i++){const q=i/30,x=lerp(a[0],G[0],q),y=lerp(a[1],G[1],q)-Math.sin(q*Math.PI)*90;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.setLineDash([]);
    const p=back((lt-1.45)/.35);if(lt>1.45){el(c,G[0],G[1]+4,30*k*p,11*k*p,'rgba(60,20,30,.4)');c.save();c.translate(G[0],G[1]-118*k*1.15*p);c.scale(k*1.15*p,k*1.15*p);lantern(c,0,0,Math.sin(t*3)*.08);c.restore();
      const w=sm(1.7,2.0,lt);c.globalAlpha=w;c.font=`${58*k}px Fira`;c.textAlign='center';c.lineWidth=13*k;c.strokeStyle='#5a3528';c.fillStyle='#fff3d6';c.strokeText('NAGANO MOUNTAINS',G[0],G[1]+92*k);c.fillText('NAGANO MOUNTAINS',G[0],G[1]+92*k);c.globalAlpha=1}});
  lights(c,'#c9a8a0',[{x:540,y:800,r:1300,i:.6,col:'#ffe0b0'}])});
shot(T.house,(c,t,lt,u,d)=>{const y=lerp(1010,900,sm(0,1,u)),z=1.02+.06*u;fillAll(c,vgrad(c,0,H,[[0,'#4a3a7c'],[.3,'#c96a80'],[.5,'#ffb070'],[1,'#a86a64']]));
  lay(c,()=>{view(c,540,960+(y-960)*.4,1);el(c,250,470,80,80,'#ffe9b8');glow(c,250,470,420,'#ffc070',.5);ridge(c,-200,1300,560,420,'#a8607c',12,.0019)});
  mist(c,t,720,200,'#ffd0a0',.3,3);
  lay(c,()=>{view(c,540,y,z);path(c,'M-300 1500C-100 900 200 500 640 330C900 420 1200 700 1500 1400Z','#5d4470');for(let i=0;i<46;i++){const a=h1(i*3),x=-100+a*1350,yy=1080-Math.sin(clamp((x+100)/1300)*Math.PI*.9)*560*(.25+.75*h1(i+9));cedar(c,x,yy+60,150+120*h1(i+4),mix('#4a3a64','#2f2a50',h1(i+2)),i)}
    path(c,'M380 1330C560 1180 700 1090 600 980C520 900 640 830 690 760C720 700 680 640 700 590L716 590C704 650 760 700 730 770C700 850 600 900 690 980C800 1090 700 1200 640 1330Z','#e2a884');
    for(let i=0;i<8;i++){const u2=i/7;cedar(c,800+i*52,1000-u2*150,330-u2*60,'#2c2748',i+20)}
    c.fillStyle='#5a4a5c';c.beginPath();c.moveTo(-300,1290);for(let x=-300;x<1500;x+=30)c.lineTo(x,1256+Math.sin(x*.008)*14);c.lineTo(1500,2400);c.lineTo(-300,2400);c.fill();path(c,'M-300 1330C200 1290 700 1300 1500 1340V1440C800 1400 200 1400 -300 1450Z','#d9a182');
    house(c,745,1262,.92);smoke(c,850,900,t,1.1,.3);
    for(let i=0;i<26;i++)for(let k=0;k<4;k++)leaf(c,-100+i*52+k*6,1500+20*h1(i),70+70*h1(i+k),-Math.PI/2+(k-1.5)*.35,mix('#4a3e58','#7a5f70',h1(i*k)));
    const x0=150+lt*74,ph=lt*.86;el(c,x0,1392,80,12,'rgba(50,20,40,.35)');el(c,x0-190,1384,76,12,'rgba(50,20,40,.35)');kid(c,HARU,{x:x0,y:1390,s:.86,phase:ph,t,hand:[70,-205+Math.sin(t*9)*0],head:{turn:.8,mouth:'smile'}});kid(c,WREN,{x:x0-190,y:1382,s:.88,phase:ph+.3,lantern:true,t,head:{turn:.9,mouth:'smile',gy:-.8}})});
  lights(c,[[0,'#d8c4dc'],[.5,'#ffe2cc'],[1,'#b08a98']],[]);lay(c,()=>{view(c,540,y,z);glow(c,820,1180,300,'#ffb050',.45);glow(c,640,1180,240,'#ffb050',.35)})});
const trio=(c,t,s=1,y=1118)=>{c.fillStyle='#4e2e22';c.fillRect(300,y,20,95);c.fillRect(712,y,20,95);c.fillStyle='#7c4a30';c.fillRect(270,y-16,494,22);c.fillStyle='#a06a42';c.fillRect(270,y-18,494,9);sandal(c,356,y-32,.50);bowl(c,510,y-42,.50,{steam:t});return cord(c,652,y-26,.50,t)};
shot(T.hall,(c,t,lt,u,d)=>{hall(c,t,{x:lerp(500,530,u),y:lerp(985,1010,u),z:1.0+.14*sm(0,1,u),draw:c=>{gran(c,{x:868,y:1128,s:1.28,flip:true,t,hand:[90,-150+Math.sin(t*2)*4],mouth:'talk',open:.5+.5*Math.sin(t*14)});trio(c,t);const p=kid(c,WREN,{x:140,y:1322,s:1.12,t,lantern:true,head:{turn:1,mouth:'o',gy:.4,gx:.6}});return[lamp(p,360,.6)]}})});
function shelf(c,t,lt,cx,fn,z=1){fillAll(c,'#7a4a38');lay(c,()=>{view(c,cx,960,z);const g=c.createRadialGradient(cx,760,60,cx,760,900);g.addColorStop(0,'#e0a468');g.addColorStop(1,'#6a3c34');c.fillStyle=g;c.fillRect(cx-900,-200,1800,1500);for(let i=0;i<6;i++){c.fillStyle='rgba(60,30,30,.22)';c.fillRect(-300+i*560,-200,34,1400)}
    c.fillStyle='#8c5636';c.fillRect(-900,1060,4000,1200);c.fillStyle='#b97a4a';c.fillRect(-900,1046,4000,26);for(let i=0;i<60;i++)el(c,h1(i)*3200-600,1100+h1(i+9)*600,80+h1(i+3)*140,3,'rgba(70,36,24,.35)');fn(c)})}
shot(T.sandal,(c,t,lt,u)=>{shelf(c,t,lt,540+18*u,c=>{el(c,520,1085,350,34,'rgba(40,16,16,.45)');sandal(c,520,1010,2.75,{rot:-.05})},1+.06*u);lights(c,'#6f5068',[{x:500,y:820,r:1150,i:1,col:'#ffe0b0'}])});
shot(T.bowl,(c,t,lt,u)=>{shelf(c,t,lt,540+18*u,c=>{el(c,520,1090,300,34,'rgba(40,16,16,.45)');bowl(c,520,965,2.55,{steam:t})},1+.06*u);lights(c,'#6f5068',[{x:560,y:820,r:1150,i:1,col:'#ffe0b0'}])});
shot(T.cord,(c,t,lt,u)=>{let p;shelf(c,t,lt,540+22*u,c=>{el(c,500,1080,330,38,'rgba(40,16,16,.45)');p=cord(c,470,1030,2.35,t)},1+.07*u);lights(c,'#5c4260',[{x:520,y:860,r:1000,i:.85,col:'#ffd8a8'}]);glow(c,p[0],p[1],190+20*n1(t*6),'#ff8a30',.9)});

// ---------- LEGEND: ink scroll
const INK={b:'#231f22',d:'#131113',l:'#4b464a',m:'#4b464a'};
const IK=mk(W,H),IX=IK.getContext('2d');
document.getElementById('defs').innerHTML=[0,1,2,3].map(i=>`<filter id="ink${i}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${i+3}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="15" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('');
const paperArt=()=>art('paper',1440,1920,(c,w,h)=>{c.fillStyle='#eadcbd';c.fillRect(0,0,w,h);const r=rng(31);for(let i=0;i<14;i++){const x=r()*w,y=r()*h,q=160+r()*300;const g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,'rgba(190,150,96,.18)');g.addColorStop(1,'rgba(190,150,96,0)');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}for(let i=0;i<1400;i++){const x=r()*w,y=r()*h,a=r()*3,l=6+r()*26;line(c,[[x,y],[x+Math.cos(a)*l,y+Math.sin(a)*l]],`rgba(110,80,46,${.05+r()*.13})`,1.3)}
  c.fillStyle='#7c3b3a';c.fillRect(0,0,w,118);c.fillRect(0,1700,w,220);for(let i=0;i<24;i++){for(const y of[59,1750,1830]){path(c,`M${i*60+30} ${y-22}l22 22l-22 22l-22 -22Z`,null,'#c98a4e',4)}}c.fillStyle='#d9a75a';c.fillRect(0,112,w,8);c.fillRect(0,1698,w,8)});
function trav(k,o){k.save();k.translate(o.x,o.y);const s=o.s||1;k.scale(s*(o.flip?-1:1),s);if(o.rot)k.rotate(o.rot);const I='#231f22',ph=o.phase;const drop=o.sit?80:0;
  const f=q=>{if(o.sit)return[q?128:110,-6];if(ph==null)return[q?22:-20,0];const f=((ph+q*.5)%1+1)%1;return f<.5?[46*(1-4*f),0]:[46*(-1+4*(f-.5)),-Math.sin((f-.5)*TAU)*24]};
  k.translate(0,drop);for(const q of[0,1]){const p=f(q),b=[p[0],p[1]-drop-6];const e=ik([q?10:-8,-110],b,56,56,-1);limb(k,[q?10:-8,-110],e,24,18,I);limb(k,e,b,18,12,I);el(k,b[0]+8,b[1]+2,16,7,I)}
  path(k,'M-30 -270C-60 -220 -84 -150 -78 -96L-52 -112L-34 -88L-10 -108L14 -88L36 -110L66 -92C72 -150 54 -220 28 -270Z','#4b464a');for(let i=0;i<9;i++)path(k,`M${-22+i*6} -262Q${-50+i*12} -180 ${-60+i*15} -108`,null,'rgba(20,18,20,.55)',4);
  if(!o.sit&&!o.nostaff){limb(k,[20,-215],[72,-190],22,16,I);line(k,[[80,-300],[70,-drop]],I,8)}else if(o.sit){limb(k,[20,-215],[70,-168],22,16,I);limb(k,[70,-168],[46,-250],16,14,I)}
  k.save();k.translate(6,-276);k.rotate(o.head||0);el(k,4,-12,26,28,'#eadcbd');k.lineWidth=5;k.strokeStyle=I;k.beginPath();k.ellipse(4,-12,26,28,0,0,TAU);k.stroke();if(o.calm){line(k,[[6,-6],[14,-4]],I,4);line(k,[[20,-4],[27,-6]],I,4)}path(k,'M-92 -14C-50 -46 -20 -78 4 -98C28 -78 60 -46 100 -14C50 -4 -40 -4 -92 -14Z',I);for(let i=0;i<7;i++)line(k,[[4,-92],[-70+i*24,-18]],'rgba(234,220,189,.35)',3);k.restore();k.restore()}
function pine(k,x,y,s,seed){const r=rng(seed);const p=[[x,y],[x-30*s,y-160*s],[x+30*s,y-330*s],[x-10*s,y-500*s]];for(let i=0;i<3;i++)limb(k,p[i],p[i+1],(46-i*13)*s,(33-i*11)*s,'#2a2528');for(let i=0;i<7;i++){const q=.35+.65*i/6,X=x+(i%2?1:-1)*(70+r()*110)*s*(1.2-q*.6),Y=y-500*s*q-20*s;line(k,[[lerp(x,X,.2),Y+40*s],[X,Y+6]],'#2a2528',8*s);for(let j=0;j<16;j++)leaf(k,X+(r()-.5)*150*s,Y+(r()-.5)*22*s,(40+r()*36)*s,-Math.PI*r(),`rgba(35,31,34,${.4+r()*.5})`)}}
const strokeText=(k,s,x,y,z,a=1)=>{k.save();k.globalAlpha=a;k.font=`${z}px Yuji`;k.fillStyle='#1b1719';k.textAlign='center';k.textBaseline='middle';k.fillText(s,x,y);k.restore()};
const LX=[0,1,2,2,3,4,5];const lgX=t=>{let x=0;for(let i=1;i<7;i++){const s=L('LEGEND',i).s;x+=(LX[i]-LX[i-1])*1080*sm(s-.62,s+.16,t)}return x+(t-T.leg)*5.5};
const pan=(k,i,cam,fn)=>{const x=i*1080-cam;if(x<-1300||x>1300)return;k.save();k.translate(x,0);fn(k);k.restore()};
shot(T.leg,(c,t,lt,u,d)=>{const cam=lgX(t);lay(c,()=>{c.translate(-(cam%1440),0);c.drawImage(paperArt(),0,0);c.drawImage(paperArt(),1440,0)});
  const k=IX,li=i=>L('LEGEND',i).s;k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,W,H);
  k.save();k.translate(-cam*.45,0);k.globalAlpha=.22;ridge(k,-200,4600,700,420,'#3a3438',41,.0021,420);k.globalAlpha=.30;ridge(k,-200,4600,860,260,'#3a3438',47,.003,330);k.restore();
  k.save();k.globalCompositeOperation='destination-out';for(let i=0;i<9;i++){const x=((i*620-cam*.6)%4000+4000)%4000-500;el(k,x,1010+30*h1(i),420,70,'rgba(0,0,0,.55)')}k.restore();
  k.save();k.translate(-cam,0);k.beginPath();for(let x=-100;x<6700;x+=20)k.lineTo(x,1250+22*Math.sin(x*.0042)+9*n1(x*.02,3));k.strokeStyle='#2a2528';k.lineWidth=12;k.stroke();k.globalAlpha=.25;for(let i=0;i<120;i++){const x=i*56;line(k,[[x,1290+h1(i)*120],[x+60+h1(i+3)*120,1292+h1(i)*120]],'#2a2528',5+h1(i)*8)}k.restore();
  const g=x=>1250+22*Math.sin(x*.0042);
  pan(k,0,cam,k=>{pine(k,140,g(140)+8,1.25,4);const x=420+lt*42,ph=lt*.8;trav(k,{x,y:g(x),s:1.12,phase:ph});const a=sm(li(0)+2.3,li(0)+3.3,t);k.globalAlpha=a;dog(k,{x:x-330+40*a,y:g(x-300),s:.98,phase:ph,col:INK,eye:'#c8322b',t})});
  pan(k,1,cam,k=>{const a=sm(li(1)-.1,li(1)+.35,t),b=sm(li(1)+.75,li(1)+1.15,t);k.save();k.translate(330,740);k.globalAlpha=a;dogFront(k,{x:60,y:60,s:1.72+.1*b,col:INK,eye:'#c8322b',t});k.restore();strokeText(k,'犬',850,420,250,a*(1-b*.72));strokeText(k,'狼',862,740,lerp(330,250,b),b)});
  pan(k,2,cam,k=>{const q=t-li(2)+.4,x=600+q*36,ph=q*.5/STEP;pine(k,1010,g(1010)+6,.9,9);trav(k,{x,y:g(x),s:1.1,phase:ph});dog(k,{x:x-360,y:g(x-360),s:1.05,phase:ph,col:INK,eye:'#c8322b',t})});
  pan(k,3,cam,k=>{const q=t-li(4),f=sm(-.05,.32,q);k.save();k.globalAlpha=sm(.25,1.15,q);const y=lerp(330,560,eo((q-.25)/1.3));dogFront(k,{x:540,y,s:3.3,col:INK,eye:'#c8322b',t});k.restore();trav(k,{x:530,y:g(3770)-4-30*f,s:.92,rot:1.42*f,nostaff:true});if(q>.2)for(let i=0;i<26;i++){const a=h1(i)*TAU,r=eo((q-.2)*1.5)*(130+h1(i+7)*330);el(k,540+Math.cos(a)*r,1190+Math.sin(a)*r*.34,4+h1(i+2)*15,3+h1(i+5)*9,'#1b1719')}});
  pan(k,4,cam,k=>{pine(k,930,g(5250)+6,1.2,14);trav(k,{x:600,y:g(4920),s:1.12,sit:true,calm:true,head:.05*Math.sin(t*1.5)});dog(k,{x:270,y:g(4590),s:1.0,sit:true,col:INK,eye:'#c8322b',t,head:.06*Math.sin(t)})});
  pan(k,5,cam,k=>{const q=t-li(6);k.save();k.translate(780,g(6180));path(k,'M-250 -330C-120 -380 60 -470 90 -480C130 -466 260 -390 380 -330Z','#2a2528');for(const x of[-170,-20,150,300])k.fillRect(x,-330,20,330);line(k,[[-170,-190],[320,-190]],'#2a2528',9);line(k,[[-170,-10],[320,-10]],'#2a2528',12);k.restore();const b=sm(.6,1.1,q)*(1-sm(1.9,2.3,q));trav(k,{x:640,y:g(6040),s:1.05,flip:true,nostaff:true,rot:.34*b,calm:true});const w=sm(2.3,2.6,q);dog(k,{x:300-w*(q-2.3)*200,y:g(5700),s:.95,flip:w>.5,phase:w>.3?q*1.1:null,sit:w<=.3,col:INK,eye:'#c8322b',t});if(q>1.35){sandal(k,470,g(5870)-10,.42);bowl(k,540,g(5940)-22,.42)}});
  const fi=Math.floor(t*6)%4;c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.42;c.filter='blur(16px)';c.drawImage(IK,6,8);c.globalAlpha=.95;c.filter=`url(#ink${fi})`;c.drawImage(IK,0,0);c.filter='none';c.restore();
  // red ink accents
  lay(c,()=>{c.translate(-cam,0);c.globalCompositeOperation='multiply';c.globalAlpha=.8;el(c,860,430,120,120,'#cf4334');c.globalAlpha=1;
    for(const s of lastSteps('ink')){const q=s.t-li(2)+.4,x=2160+600+q*36;ripple(c,x-300+(s.k%2?40:-60),g(x-300)+16,t-s.t,'#cf4334',.8,.9);ripple(c,x+20,g(x)+16,t-s.t,'#3a3438',.7,.6)}
    c.font='58px Yuji';c.textAlign='center';c.globalCompositeOperation='source-over';for(const i of[0,2,4,5]){c.fillStyle='#c23a30';c.fillRect(i*1080+930,1560,84,84);c.fillStyle='#eadcbd';c.fillText('灯',i*1080+972,1622)}});
  const wipe=sm(0,.45,lt);if(wipe<1){const x=W*wipe;c.fillStyle='#2a1620';c.fillRect(x,0,W-x,H);const gr=c.createLinearGradient(x-60,0,x+60,0);gr.addColorStop(0,'#6b3b2c');gr.addColorStop(.4,'#c98a5a');gr.addColorStop(1,'#4a2620');c.fillStyle=gr;c.fillRect(x-60,0,120,H);el(c,x,40,64,40,'#d9a75a');el(c,x,1880,64,40,'#d9a75a')}});

// ---------- NIGHT
function torii(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);const R='#d8453a',D='#9c2b30';path(c,'M-190 0L-168 -520H-128L-140 0Z',R);path(c,'M190 0L168 -520H128L140 0Z',R);path(c,'M-190 0L-168 -520H-154L-172 0Z',D);path(c,'M140 0L128 -520H140L154 0Z',D);c.fillStyle=R;c.fillRect(-220,-430,440,34);c.fillStyle=D;c.fillRect(-220,-404,440,8);path(c,'M-290 -590Q0 -540 290 -590L276 -520Q0 -490 -276 -520Z',R);path(c,'M-300 -606Q0 -556 300 -606L290 -580Q0 -534 -290 -580Z','#2b2136');c.fillStyle='#2b2136';c.fillRect(-26,-526,52,98);c.fillStyle='#e8c878';c.fillRect(-17,-516,34,78);path(c,'M-150 -396Q0 -350 150 -396',null,'#d9c08a',15);for(const q of[-80,0,80])path(c,`M${q-12} ${-372-Math.abs(q)*.1}l24 0l-6 22l10 20l-16 26l-4 -24l-10 -18Z`,'#fff6e6');c.fillStyle='#3a3040';c.fillRect(-196,-26,62,30);c.fillRect(134,-26,62,30);c.restore()}
const coat=(c,x,y,s,sw=0)=>{c.save();c.translate(x,y);c.rotate(sw);c.scale(s,s);path(c,'M-46 0C-90 20 -104 90 -96 150L-60 156L-56 90L-58 220H58L56 90L60 156L96 150C104 90 90 20 46 0Q0 24 -46 0Z','#c94f3f');path(c,'M-46 0C-90 20 -104 90 -96 150L-60 156L-56 90L-58 220H-20C-30 120 -30 60 -20 8Z','#9e3833');line(c,[[0,14],[0,218]],'#7c2a2a',5);for(const q of[60,110,160])el(c,0,q,6,6,'#f3d9a0');c.restore()};
shot(T.shrine,(c,t,lt,u,d)=>{const z=1.0+.10*u;const got=sm(1.9,2.3,lt);grove(c,t,{x:560,y:985,z,near:true,nearN:4,nearOff:240,moon:true,draw:c=>{torii(c,600,GY-10,1.22);
    path(c,`M860 ${GY}V${GY-250}H876V${GY}Z`,'#5a4436');line(c,[[820,GY-236],[916,GY-236]],'#5a4436',14);if(got<.5)coat(c,868,GY-232,.72,Math.sin(t*1.4)*.05);
    const hx=lerp(330,735,sm(.2,1.8,lt)),wx=lerp(90,390,sm(.2,1.9,lt)),m=lt<1.8;el(c,wx,GY+40,90,12,'rgba(10,20,40,.4)');el(c,hx,GY+34,90,12,'rgba(10,20,40,.4)');
    kid(c,HARU,{x:hx,y:GY+34,s:1.0,phase:m?lt*1.15:null,t,hand:m?null:[92,-210],head:{turn:.9,mouth:'smile'},hold:got>.5?(c,h)=>coat(c,h[0]+4,h[1]-6,.52,.1):null});
    const p=kid(c,WREN,{x:wx,y:GY+42,s:1.04,phase:m?lt*1.05+.2:null,stride:36,t,lantern:true,head:{turn:.9,mouth:'flat',gy:-.3}});return[lamp(p,760,1)]}})});
shot(T.down,(c,t,lt,u,d)=>{const x=lt*150;grove(c,t,{x:540+x,y:965,z:1.04,nearOff:500,draw:c=>{const wx=430+x,hx=720+x+Math.pow(lt,1.6)*190;el(c,hx,GY+34,90,12,'rgba(10,20,40,.4)');kid(c,HARU,{x:hx,y:GY+34,s:1.0,phase:lt*2.1,stride:58,lean:.12,t,head:{turn:.9,mouth:'smile'},hold:(c,h)=>coat(c,h[0],h[1]-6,.5,-.35)});el(c,wx,GY+42,90,12,'rgba(10,20,40,.4)');const p=kid(c,WREN,{x:wx,y:GY+42,s:1.04,phase:lt*.95,stride:42,t,lantern:true,hand2:[-60,-250],head:{turn:.9,mouth:'o',brow:.2}});return[lamp(p,760,1)]}})});
// low on the path: boots in front, unseen paws behind
const SPD=150;
shot(T.feet,(c,t,lt,u,d)=>{const a=lastSteps('feet','dog')[0].t,ph=(t-a)*.5/STEP,x=(t-a)*SPD,z=lerp(1.75,1.25,sm(L('NIGHT',4).e-T.feet,L('NIGHT',5).e-T.feet,lt));grove(c,t,{x:lerp(500,470,sm(2,4,lt))+x,y:lerp(1130,1010,sm(2,4,lt)),z,near:false,draw:c=>{const wx=640+x;el(c,wx,GY+42,90,12,'rgba(10,20,40,.4)');const p=kid(c,WREN,{x:wx,y:GY+42,s:1.04,phase:ph,stride:SPD*STEP/2/1.04,t,lantern:true,head:{turn:.8,mouth:'worry',gx:-1,brow:.5}});return[lamp(p,620,1)]},
    em:c=>{for(const s of lastSteps('feet')){const X=640+(s.t-a)*SPD;ripple(c,X-420+(s.k%2?26:-20),GY+44,t-s.t,GOLD,1,1)}}})});
shot(T.stop,(c,t,lt,u,d)=>{const s2=L('NIGHT',7).s-T.stop;const z=1.12+.05*u;grove(c,t,{x:480,y:985,z,nearN:4,nearOff:1500,draw:c=>{el(c,690,GY+42,90,12,'rgba(10,20,40,.4)');const lk=sm(s2-.1,s2+.15,lt);const p=kid(c,WREN,{x:690,y:GY+42,s:1.06,t,lantern:true,swing:Math.sin(lt*6)*.28*Math.exp(-lt*1.4),head:{turn:lerp(.8,-.15,lk),eye:lk>.5?'wide':'open',gx:lk>.5?-1:-.6,mouth:lk>.5?'o':'flat',brow:.4}});return[lamp(p,560,1)]},
    em:c=>{const X=300;ripple(c,X,GY+44,lt-.12,GOLD,1,1);ripple(c,X+46,GY+44,lt-s2-.25,GOLD,.9,.8)}})});
shot(T.face,(c,t,lt,u,d)=>{const s2=L('NIGHT',9).s-T.face,z=1.16+.10*u;fillAll(c,vgrad(c,0,H,[[0,'#22366e'],[.6,'#3f7288'],[1,'#22404c']]));
  lay(c,()=>{view(c,540,960,1.0+.05*u);c.filter='blur(7px)';c.save();c.scale(1,1.25);tile(c,bambooArt('bmid',2400,1700,{}),-60,900,1);c.restore();c.filter='none'});mist(c,t,1000,500,'#9fd0d8',.18,4);
  lay(c,()=>{view(c,540,930,z);c.save();c.translate(600,1640);c.scale(3.0,3.0);path(c,'M-60 -250C-110 -205 -160 -120 -200 140H200C170 -120 96 -210 60 -250Z',WREN.coat);path(c,'M-60 -250C-110 -205 -160 -120 -200 140H-104C-92 -90 -70 -200 -30 -252Z',WREN.coatD);c.translate(0,-250+Math.sin(t*2)*1.5);kidHead(c,WREN,{turn:lerp(.35,.1,sm(0,1.2,lt)),tilt:-.03,gx:-1.1,gy:.1,brow:.55,mouth:lt>s2?'smile':'flat',blink:(lt>.75&&lt<.88)||(lt>s2+.3&&lt<s2+.42)?1:0});path(c,'M-66 6Q0 40 66 6Q40 -8 0 -5Q-40 -8 -66 6Z',WREN.coatD);c.restore()});
  lights(c,[[0,'#3a4f94'],[1,'#33456e']],[{x:760,y:1500,r:1250,i:1,col:'#ffb877'}]);glow(c,860,1700,700,'#ff9a4a',.35);
  const o=sm(.35,.55,lt)*(lt>s2&&lt<s2+.14?0:1);eyePair(c,205,905,1.5,o,{gx:.6,a:.95})});

// ---------- SIGHTING
shot(T.pov,(c,t,lt,u,d)=>{const s1=L('SIGHTING',1).s-T.pov,z=lerp(1,1.42,sm(0,1,u)),lk=sm(s1+2.5,s1+3.0,lt);
  fillAll(c,vgrad(c,0,H,[[0,'#35559a'],[.5,'#69a0ba'],[1,'#3a6a68']]));lay(c,()=>{view(c,1000,960,1+.10*u);c.save();c.scale(1,1.3);tile(c,bambooArt('bfar',2400,1500,{}),-60,1000,1);c.restore()});mist(c,t,1100,700,'#a9d4dc',.34,6);
  lay(c,()=>{view(c,540,lerp(960,930,u),z);    c.save();c.translate(540,830);path(c,'M-150 40C-250 190 -262 420 -240 1100H240C262 420 250 190 150 40Z',DOG.d);for(const q of[-1,1])limb(c,[q*92,380],[q*84,760],120,84,DOG.b);tufts(c,[[-226,560],[-232,300],[-150,60]],46,DOG.d,61);tufts(c,[[150,60],[232,300],[226,560]],46,DOG.d,62);tufts(c,[[96,330],[0,430],[-96,330]],50,DOG.b,63);path(c,'M-130 120C-130 260 -80 340 0 350C80 340 130 260 130 120Z',DOG.b);c.restore();
    dogFront(c,{x:540,y:830,s:1.02,open:0,rot:.03*Math.sin(t*.8)})});
  lay(c,()=>{view(c,540,lerp(960,930,u),z);for(let i=0;i<70;i++)for(let k=0;k<4;k++)leaf(c,-80+i*18+k*5,1560+30*h1(i),150+190*h1(i+k),-Math.PI/2+(k-1.5)*.24,mix('#2f5f56','#6fa27c',h1(i*3+k)*.7));c.fillStyle='#2f5f56';c.fillRect(-300,1545,1700,900)});mist(c,t,1330,420,'#a9d4dc',.34,7,30);
  lay(c,()=>{const k=sm(0,1.6,lt);view(c,540,960,z*1.04);const M=bambooArt('bpov',1200,2300,{n:8,w0:74,w1:112,a:'#4f8f6b',b:'#35705c',lf:'#3f7a5c',seed:52,leaf:140,leaves:8,leafTo:.4});c.drawImage(M,0,0,600,2300,-210-190*k,-180,600,2300);c.drawImage(M,600,0,600,2300,690+190*k,-180,600,2300)});
  lights(c,[[0,'#2f4486'],[.5,'#3f5f9c'],[1,'#22356a']],[{x:150,y:1760,r:1000,i:.8,col:'#ffb877'}]);
  const op=sm(s1-.5,s1-.1,lt)*((lt>s1+1.5&&lt<s1+1.62)?.05:1);lay(c,()=>{view(c,540,lerp(960,930,u),z);c.save();c.translate(540,830);c.scale(1.02,1.02);c.rotate(.03*Math.sin(t*.8));for(const q of[-1,1]){glow(c,q*58,0,150,'#ffcf3a',.55*op);c.save();c.translate(q*56,0);c.scale(q,1);path(c,`M-26 ${8*op}Q-2 ${-26*op} 30 ${-10*op}Q14 ${18*op} -26 ${8*op}Z`,'#ffe06a');if(op>.3)el(c,1,-2+lk*8*op,5,11*op,'#2a1a10');c.restore()}c.restore();
    const g=sm(s1+.95,s1+1.35,lt)*(1-lk);if(g>0){c.globalAlpha=g*.9;c.setLineDash([16,14]);line(c,[[250,830],[440,830]],'#ffe9a8',5);line(c,[[640,830],[830,830]],'#ffe9a8',5);c.setLineDash([])}})});
shot(T.count,(c,t,lt,u,d)=>{const a=lastSteps('six','dog')[0].t,ph=(t-a)*.5/STEP,x=(t-a)*SPD;const s3=L('SIGHTING',3).s-T.count,s4=L('SIGHTING',4).s-T.count,pv=sm(s3+.6,s4+.4,lt);
  const tl=lastSteps('six','tall'),TX=s=>-20+(s.t-a)*SPD;const tp=(t-tl[0].t)/(.79*2);
  grove(c,t,{x:lerp(540,415,pv)+x,y:lerp(1000,1030,pv),z:lerp(1.10,.94,pv),near:false,amb:[[0,'#2f4186'],[.5,'#3c5c98'],[1,'#22335f']],
    draw:c=>{if(t>tl[0].t-1)tall(c,{x:x-70,y:GY+14,s:1.0,phase:tp,t,legsOnly:true,col:{a:'#d3e3bb',b:'#a4b98f',d:'#53624f',n:'#eceadb'}});dog(c,{x:372+x,y:GY+40,s:.98,phase:ph,t,hy:-226,head:.18,noeye:true});el(c,790+x,GY+42,90,12,'rgba(10,20,40,.4)');const p=kid(c,WREN,{x:790+x,y:GY+42,s:1.0,phase:ph,stride:SPD*STEP/2,t,lantern:true,head:{turn:.85,mouth:lt>s4?'o':'worry',eye:lt>s4+.4?'wide':'open',gx:-1,brow:.5}});return[lamp(p,640,1),{x:p[0]-560,y:p[1]+60,r:560,i:.30,col:'#9fc0ff'},{x:scr(c,x-70,GY)[0],y:scr(c,x-70,GY-260)[1],r:700,i:.62*sm(s3+.8,s4+.3,lt),col:'#c9e6b4'}]},
    em:c=>{const y=GY+40-226*.98-10;glow(c,372+x+200,y-3,62,'#ffcf3a',.7);path(c,`M${372+x+188} ${y}q14 -15 28 1q-14 8 -28 -1Z`,'#ffe06a');for(const s of lastSteps('six')){if(s.who==='dog'){const sx=372+(s.t-a)*SPD+(s.k%2?120:-100);ripple(c,sx,GY+44,t-s.t,GOLD,.8,1)}else ripple(c,TX(s)+(s.k%2?70:-10),GY+22,t-s.t,PALE,1.25,1)}}});
  // the count: four gold, then two pale
  const n4=[0,1,2,3].map(i=>s3+.25+i*.3),n2=[s4+.35,s4+.75];lay(c,()=>{const bx=510;for(let i=0;i<6;i++){const at=i<4?n4[i]:n2[i-4];if(lt<at)continue;const p=back((lt-at)/.25),X=bx-250+i*100;c.save();c.translate(X,330);c.scale(p,p);c.fillStyle=i<4?GOLD:PALE;c.strokeStyle='#12182f';c.lineWidth=12;if(i<4){c.beginPath();c.ellipse(0,16,25,21,0,0,TAU);c.stroke();c.fill();for(const q of[[-26,-8],[-9,-22],[9,-22],[26,-8]]){c.beginPath();c.ellipse(q[0],q[1],9,12,0,0,TAU);c.stroke();c.fill()}el(c,0,16,25,21,GOLD)}else{for(const q of[-1,0,1]){c.beginPath();c.moveTo(0,30);c.lineTo(q*24,-34);c.lineWidth=20;c.strokeStyle='#12182f';c.lineCap='round';c.stroke()}for(const q of[-1,0,1]){c.beginPath();c.moveTo(0,30);c.lineTo(q*24,-34);c.lineWidth=10;c.strokeStyle=PALE;c.stroke()}}c.restore()}})});

// ---------- FALL
shot(T.root,(c,t,lt,u,d)=>{const hit=.62,k=sm(hit,hit+.5,lt),q=Math.min(lt,hit);const x=q*170;grove(c,t,{x:560+x*.6+k*50,y:1190,z:1.95,near:false,moon:false,rot:.05*k,draw:c=>{path(c,`M650 ${GY+60}C690 ${GY-30} 760 ${GY-34} 810 ${GY+20}C850 ${GY+52} 900 ${GY+30} 940 ${GY+62}L900 ${GY+78}C850 ${GY+60} 800 ${GY+70} 770 ${GY+22}C740 ${GY+4} 710 ${GY+30} 690 ${GY+76}Z`,'#7a5a42');path(c,`M664 ${GY+50}C700 ${GY-20} 760 ${GY-22} 800 ${GY+18}`,null,'#a98260',8);
    const p=kid(c,WREN,{x:560+x+k*70,y:GY+46-k*8,s:1.04,phase:q*.95+.05,stride:50,t,lean:k*.62,lantern:true,swing:k*.9,head:{turn:.8,eye:k>.2?'wide':'open',mouth:'o',brow:.6}});return[lamp(p,620,1)]},
    em:c=>{if(lt>hit)for(let i=0;i<9;i++){const g=lt-hit;el(c,770+Math.cos(-.4-i*.28)*g*300*h1(i+2),GY+20+Math.sin(-.4-i*.28)*g*340*h1(i+5)+g*g*500,5,5,'#c9b48a')}}})});
function lowGround(c,t,o){fillAll(c,vgrad(c,0,H,[[0,'#2a4180'],[.5,'#4a7f9c'],[1,'#2c4c50']]));lay(c,()=>{view(c,700+(o.x||0)*.4,820,1.35);c.filter='blur(5px)';tile(c,bambooArt('bmid',2400,1700,{}),-420,700+(o.x||0)*.4,1.35);c.filter='none'});mist(c,t,1100,360,'#a9d4dc',.26,3);
  lay(c,()=>{view(c,540+(o.x||0),o.y??960,o.z||1,o.rot||0);o.back&&o.back(c);c.fillStyle='#8d8672';c.beginPath();c.moveTo(-400,1290);for(let x=-400;x<1600;x+=24)c.lineTo(x,1284+7*n1(x*.02,4));c.lineTo(1600,2400);c.lineTo(-400,2400);c.fill();for(let i=0;i<60;i++)el(c,h1(i)*1800-300,1310+h1(i+20)*420,10+h1(i+4)*40,4+h1(i+6)*9,i%2?'#766f60':'#a39b84');o.draw(c)})}
shot(T.ground,(c,t,lt,u,d)=>{const s2=L('FALL',2).s-T.ground,s3=L('FALL',3).s-T.ground,s4=L('FALL',4).s-T.ground;const thud=Math.exp(-lt*5)*18*Math.sin(lt*50);let hp;
  lowGround(c,t,{x:lerp(0,-26,u),y:975+thud,z:1.03+.06*u,draw:c=>{const wk=clamp((lt-s2+1.3)/1.7),lo=sm(s3-.5,s3+.4,lt);if(wk>0)dog(c,{x:lerp(-1420,-255,1-Math.pow(1-wk,1.6)),y:1338,s:3.0,phase:wk<1?wk*1.25:null,t,hx:lerp(180,190,lo),hy:lerp(-262,-196,lo),head:lerp(.12,.30,lo),jaw:.12*lo});
      // Wren lying down, cheek on the path
      path(c,'M770 1330C840 1130 1010 1060 1300 1070V1400H780Z',WREN.coat);path(c,'M770 1330C840 1130 1010 1060 1300 1070V1130C1040 1130 900 1190 830 1350Z',WREN.coatL);
      c.save();c.translate(850,1240);c.scale(2.05,2.05);c.rotate(-1.32+Math.exp(-lt*6)*.12*Math.sin(lt*30));kidHead(c,WREN,{turn:.25,eye:lt<.35?'squeeze':(lt>s4?'open':'wide'),gx:lt>s2?.25:0,gy:lt>s2?-1.1:0,mouth:lt>s4?'flat':'worry',brow:.7});c.restore();
      limb(c,[900,1360],[700,1392],74,60,mix(WREN.coat,WREN.coatD,.25));el(c,682,1394,30,24,WREN.skin);
      c.save();c.translate(470,1385);hp=lantern(c,0,0,0,{rot:-1.72,s:1.35});c.restore()}});
  const fl=.85+.15*n1(t*7);lights(c,[[0,'#2f4388'],[.6,'#3b5690'],[1,'#2c3a62']],[{x:hp[0],y:hp[1],r:900,i:fl,col:'#ffb877'},{x:760,y:1120,r:620,i:.5,col:'#ffc89a'}]);glow(c,hp[0],hp[1],330,'#ff8a3a',.5*fl);
  // warm breath
  const b=lt-s3;if(b>0)for(let j=0;j<2;j++){const g=b-j*1.15;if(g>0&&g<1.5)for(let i=0;i<9;i++){const k=g/1.5;c.globalAlpha=.36*(1-k)*Math.min(1,g*6);el(c,640+k*230*(.7+h1(i)*.5),930+j*8+(h1(i+3)-.5)*110*(k+.2)+k*150,46+k*90*h1(i+6),34+k*60,'#f3efe8');c.globalAlpha=1}}});
const sitPose=(o={})=>({pose:'sit',feet:[[118,0],[130,-6]],...o});
// Wren sits; dog on the left; the grove on the right holds two stalks that are not bamboo
shot(T.yawn,(c,t,lt,u,d)=>{const s6=L('FALL',6).s-T.yawn,up=sm(.2,1.0,lt)*(1-sm(s6+.1,s6+.7,lt)),y=sm(1.0,1.6,lt)*(1-sm(s6-.3,s6,lt));grove(c,t,{x:lerp(520,560,u),y:lerp(1040,1020,u),z:1.22+.08*u,near:false,behind:c=>tall(c,{x:1015,y:GY+10,s:1.35,u:0,col:{a:'#cfe0b4',b:'#9db286',d:'#4f5e4b',n:'#f0eede'}}),draw:c=>{dog(c,{x:190,y:GY+40,s:1.12,t,hy:-250,head:.20+.03*Math.sin(t*1.4)});el(c,650,GY+50,130,14,'rgba(10,20,40,.4)');
    const p0=scr(c,846,GY+10);kid(c,WREN,{x:610,y:GY+46,s:1.12,t,...sitPose(),hand:[lerp(60,96,up),lerp(-150,-372,up)],hand2:[lerp(-60,-104,up),lerp(-140,-356,up)],bend:-1,head:{turn:.35,tilt:-.14*up,eye:y>.3?'closed':'open',gx:lt>s6?-.9:0,mouth:lt>s6?'talk':(y>.05?'yawn':'flat'),open:lt>s6?.5+.5*Math.sin(t*16):y,brow:.4}});const p=lantern(c,850,GY-62,0,{s:1.1});return[lamp(p,740,1)]},em:c=>{const X=190+(176+32)*1.12,Y=GY+40-262*1.12+2;glow(c,X-2,Y+12,60,'#ffcf3a',.5)}})});
shot(T.waitD,(c,t,lt,u)=>{fillAll(c,'#1a2550');lay(c,()=>{view(c,540,960,1.0+.06*u);c.filter='blur(6px)';c.save();c.scale(1,1.25);tile(c,bambooArt('bmid',2400,1700,{}),-100,600,1);c.restore();c.filter='none';dogFront(c,{x:540,y:760,s:2.7,open:lt>.55&&lt<.68?.05:.9,gy:.5})});lights(c,'#425796',[{x:800,y:1500,r:1000,i:.8,col:'#ffb877'}]);lay(c,()=>{view(c,540,960,1.0+.06*u);for(const q of[-1,1])glow(c,540+q*151,760,260,'#ffc93a',.4)})});
shot(T.waitW,(c,t,lt,u,d)=>{fillAll(c,'#20406a');lay(c,()=>{view(c,540,960,1.0+.07*u);c.filter='blur(6px)';c.save();c.scale(1,1.25);tile(c,bambooArt('bmid',2400,1700,{}),-60,1500,1);c.restore();c.filter='none';c.save();c.translate(520,1600);c.scale(3.1,3.1);path(c,'M-60 -250C-110 -205 -160 -120 -200 140H200C170 -120 96 -210 60 -250Z',WREN.coat);path(c,'M-60 -250C-110 -205 -160 -120 -200 140H-104C-92 -90 -70 -200 -30 -252Z',WREN.coatD);c.translate(0,-250);const pk=sm(.45,.6,lt);kidHead(c,WREN,{turn:-.1,tilt:.02,eye:pk>.5?'open':'closed',gx:-1.2,mouth:'smile',brow:.35});path(c,'M-66 6Q0 40 66 6Q40 -8 0 -5Q-40 -8 -66 6Z',WREN.coatD);c.restore();
    // one thing in the background is not a tree
    });lights(c,[[0,'#3a4f94'],[1,'#3a4a78']],[{x:900,y:1550,r:1250,i:1,col:'#ffb877'}]);glow(c,980,1650,600,'#ff9a4a',.35)});
const duo=(c,t,o={})=>{el(c,560,GY+50,130,14,'rgba(10,20,40,.4)');kid(c,WREN,{x:520,y:GY+46,s:.92,t,...sitPose(),hand:o.hand||[70,-120],hand2:[-60,-120],head:o.head||{turn:0,eye:'wide',gx:-.6,mouth:'flat',brow:.5}});return lantern(c,712,GY-46,o.sw||0,{s:.92})};
shot(T.unfold,(c,t,lt,u,d)=>{const s=L('FALL',9),k=sm(.55,(s.e-T.unfold)+.25,lt);grove(c,t,{x:560,y:lerp(1010,820,sm(.3,1,u)),z:lerp(1.12,.92,sm(.2,1,u)),near:false,amb:[[0,'#33488c'],[.5,'#3d5c96'],[1,'#22335f']],behind:c=>tall(c,{x:900,y:GY+16,s:1.18,u:k,t,flip:true,headA:.42,col:{a:'#cfe0b4',b:'#9db286',d:'#4f5e4b',n:'#f0eede'}}),draw:c=>{dog(c,{x:150,y:GY+40,s:.98,t,hy:lerp(-240,-276,k),head:lerp(.2,-.22,k)});const p=duo(c,t);return[lamp(p,760,1),{x:scr(c,820,GY-700)[0],y:scr(c,820,GY-700)[1],r:900,i:.85*k,col:'#cfe6b8'}]}})});
shot(T.notme,(c,t,lt,u,d)=>{fillAll(c,'#1a2550');const s=sm(.35,.75,lt);lay(c,()=>{view(c,540,960,1.0+.08*u);c.filter='blur(6px)';c.save();c.scale(1,1.25);tile(c,bambooArt('bmid',2400,1700,{}),-100,600,1);c.restore();c.filter='none';const h=dogFront(c,{x:520,y:770,s:2.5,rot:.10*s,open:1,gx:0,gy:-s*1.0});
    // reflection of the tall thing in each eye
    c.save();c.translate(520,770);c.scale(2.5,2.5);c.rotate(.10*s);c.globalAlpha=s*.95;for(const q of[-1,1]){line(c,[[q*56+7,7],[q*56+7,-7]],'#3f4d3f',2.4);line(c,[[q*56+11,6],[q*56+11,-5]],'#3f4d3f',2);el(c,q*56+9,-9,2.8,3.6,'#3f4d3f')}c.restore();
    });lights(c,'#425796',[{x:760,y:1500,r:1100,i:.85,col:'#ffb877'}]);lay(c,()=>{view(c,540,960,1.0+.08*u);for(const q of[-1,1])glow(c,520+q*140,770,240,'#ffc93a',.38)})});
shot(T.leap,(c,t,lt,u,d)=>{const q=clamp((lt-.12)/1.75),k=q<.5?q*1.15:.575+(q-.5)*.85,X=lerp(-240,1300,k),Y=GY-90-Math.sin(clamp(k)*Math.PI)*620;const dk=Math.max(0,1-Math.abs(X-620)/300);grove(c,t,{x:540,y:lerp(960,930,u),z:.98+.05*u,near:false,shake:.4*q,amb:[[0,'#33488c'],[.5,'#3d5c96'],[1,'#22335f']],behind:c=>tall(c,{x:930,y:GY+16,s:1.15,u:1-.25*sm(.7,1,q),t,flip:true,col:{a:'#cfe0b4',b:'#9db286',d:'#4f5e4b',n:'#f0eede'},headA:.5-.6*sm(.5,.9,q),hands:[[lerp(300,120,q),lerp(-420,-900,q)],[lerp(330,160,q),lerp(-380,-820,q)]]}),draw:c=>{el(c,X-40,GY+58,250-80*Math.sin(k*Math.PI),26,'rgba(6,10,30,.55)');const p=duo(c,t,{sw:.3*Math.sin(lt*9)*dk,hand:[80,-300],head:{turn:.2,eye:'wide',gy:-1,mouth:'o',brow:.7,tilt:-.1}});dog(c,{x:X,y:Y+210,s:1.12,leap:1,rot:lerp(-.42,.42,k),t,hx:190,hy:-250,jaw:.6});return[lamp(p,760*(1-.4*dk),1-.75*dk),{x:scr(c,820,GY-760)[0],y:scr(c,820,GY-760)[1],r:950,i:.8,col:'#cfe6b8'}]},
    em:c=>{const g=lerp(-.42,.42,k);const a=(222*Math.cos(g)+262*Math.sin(g))*1.12,b=(222*Math.sin(g)-262*Math.cos(g))*1.12;glow(c,X+a,Y+210+b,90,'#ffcf3a',.8)}})});

// ---------- HOME
shot(T.hide,(c,t,lt,u,d)=>{const s1=L('HOME',1).s-T.hide,qt=L('HOME',1).e-T.hide-.55,sh=(1-sm(qt-.1,qt+.15,lt));grove(c,t,{x:540+Math.sin(t*31)*7*sh,y:1040+Math.sin(t*27)*6*sh,z:1.32+.10*u,shake:1.2*sh,near:false,draw:c=>{el(c,540,GY+50,130,14,'rgba(10,20,40,.4)');const fl=1-.35*sh*Math.abs(n1(t*13));
    kid(c,WREN,{x:500,y:GY+46,s:1.12,t,...sitPose({feet:[[96,0],[108,-6]]}),hand2front:true,hand:[62,-312],hand2:[-26,-318],bend:-1,head:{turn:.3,tilt:.12,eye:lt>qt+.55?'open':'squeeze',mouth:'worry',brow:.6}});const p=lantern(c,724,GY-52,.12*Math.sin(t*17)*sh);return[lamp(p,640,fl)]},
    em:c=>{for(let i=0;i<34;i++){const f=((t*.42+h1(i))%1);const a=sh*.9;if(a<=0.02)continue;c.globalAlpha=a;leaf(c,h1(i+3)*1200-60+Math.sin(t*3+i)*40+f*160,300+f*1050,34,t*5+i,'#8fc39a');c.globalAlpha=1}}})});
shot(T.four,(c,t,lt,u,d)=>{const f=lastSteps('four');grove(c,t,{x:500,y:1060,z:1.22+.05*u,near:false,draw:c=>{el(c,790,GY+50,120,14,'rgba(10,20,40,.4)');const k=sm(1.5,2.1,lt);kid(c,WREN,{x:760,y:GY+46,s:1.06,flip:true,t,...sitPose({feet:[[96,0],[108,-6]]}),hand:[70,-140],hand2:[-60,-130],head:{turn:.8,eye:'open',gy:.7*(1-k),mouth:k>.5?'smile':'flat',brow:.4}});const p=lantern(c,560,GY-52,0);return[lamp(p,640,1)]},em:c=>{f.forEach((s,i)=>{const n=s.k*2+(s.who==='dog'&&h1(i)>2?1:0);const X=lerp(-60,390,clamp((s.t-T.four+.6)/2.4));ripple(c,X+(s.v>.7?0:58),GY+44,t-s.t,GOLD,.95,1)});const o=sm(1.3,1.8,lt);eyePair(c,300,GY-196,1.05,o,{gx:.4})}})});
function gateSet(c,t,o){grove(c,t,{...o,moon:true,near:false,amb:[[0,'#35488e'],[.5,'#55669e'],[1,'#454672']],draw:c=>{house(c,1090,GY-2,1.35);c.fillStyle='#5a4034';c.fillRect(640,GY-430,30,450);c.fillRect(930,GY-430,30,450);path(c,`M590 ${GY-420}C700 ${GY-470} 900 ${GY-470} 1010 ${GY-420}L1000 ${GY-392}H600Z`,'#3d2c34');for(let i=0;i<9;i++){c.fillStyle=i%2?'#5a4a3c':'#4c3e36';c.fillRect(-900+i*165,GY-150,150,160)}return o.draw(c)}})}
const swingCord=(t,cx,cy,r)=>{const a=t*5.2;return[cx+Math.cos(a)*r*.95,cy+Math.sin(a)*r]};
shot(T.gate,(c,t,lt,u,d)=>{const s4=L('HOME',4).s-T.gate,mv=sm(0,s4+.5,lt);const cx=740,cy=GY-440;gateSet(c,t,{x:lerp(620,500,sm(1.6,s4+.3,lt)),y:985,z:1.05+.03*u,draw:c=>{const X=lerp(-170,120,mv),wx=lerp(180,470,sm(0,2.3,lt)),wk=lt<2.3;
      dog(c,{x:X,y:GY+40,s:1.0,phase:lt<s4+.4?lt*.8:null,t,hy:-250,head:.05});el(c,wx,GY+44,90,12,'rgba(10,20,40,.4)');const p=kid(c,WREN,{x:wx,y:GY+42,s:1.0,phase:wk?lt*.95:null,t,lantern:true,head:{turn:wk?.9:-.6,mouth:wk?'o':'smile',brow:.3}});gran(c,{x:800,y:GY+26,s:1.14,flip:true,t,hand:[52,-330],tilt:-.05});const g=scr(c,760,GY-90);return[lamp(p,600,1),{x:g[0]+150,y:g[1],r:900,i:.9,col:'#ffc27a'}]},
    em:c=>{for(let i=26;i>=0;i--){const q=swingCord(t-i*.022,cx,cy,120);el(c,q[0],q[1],9-i*.25,9-i*.25,`rgba(255,${190-i*4},${90-i*2},${.8*(1-i/27)})`)}const q=swingCord(t,cx,cy,120);line(c,[[cx,cy+48],[q[0],q[1]]],'#a9835a',9);glow(c,q[0],q[1],150,'#ff8a30',.95);for(let i=0;i<9;i++){const g=i*.1,p=swingCord(t-g,cx,cy,120);c.globalAlpha=.22*(1-i/9);el(c,p[0]+g*30,p[1]-g*110,14+i*7,12+i*6,'#e8e0e8');c.globalAlpha=1}}})});
shot(T.bow,(c,t,lt,u,d)=>{const s5=.55,b=sm(1.15,1.6,lt)*(1-sm(d-.55,d-.15,lt));gateSet(c,t,{x:455,y:1050,z:1.12+.06*u,draw:c=>{dog(c,{x:8,y:GY+40,s:1.0,t,sit:lt>1.7,hy:lt>1.7?-262:-250,head:.05});c.save();c.translate(800,GY+52);path(c,'M-86 -54L-72 10H72L86 -54Z','#a8764a');el(c,0,-54,86,20,'#8a5c38');el(c,0,-52,76,15,'#8fc7d6');path(c,'M-82 -34H82M-77 -10H77',null,'#5b3d2c',6);c.restore();for(let i=0;i<5;i++){const g=lt*1.6+i*.2;if(lt<.7)el(c,800-40+i*20,GY-20-Math.sin((g%1)*Math.PI)*50,6,8,'#cdeaf2')}
      el(c,628,GY+48,90,12,'rgba(10,20,40,.4)');const p=lantern(c,470,GY-60,0);kid(c,WREN,{x:lerp(640,625,sm(.6,1,lt)),y:GY+46,s:1.1,flip:true,t,lean:.52*b,hand:[30,-150],hand2:[6,-146],hand2front:true,head:{turn:.85,tilt:.18*b,eye:b>.5?'closed':'open',mouth:b>.5?'talk':'smile',open:.5+.5*Math.sin(t*15)}});const g=scr(c,900,GY-160);return[lamp(p,640,1),{x:g[0],y:g[1],r:800,i:.75,col:'#ffc27a'}]}})});
const hand=(c,x,y,s,rot,sk,sl,slD,cl=0)=>{c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);path(c,'M-300 -70H-60C-40 -60 -40 60 -60 70H-300Z',sl);path(c,'M-300 30H-56C-50 50 -54 66 -60 70H-300Z',slD);limb(c,[-60,0],[10,0],76,84,sk);for(let i=0;i<4;i++){const y0=-32+i*21,l=78-Math.abs(i-1.3)*11-cl*30;limb(c,[24,y0],[24+l*.6,y0+cl*10],22,20,sk);limb(c,[24+l*.6,y0+cl*10],[24+l,y0+cl*26],20,17,sk)}limb(c,[-14,34],[42,64-cl*20],26,20,sk);c.restore()};
shot(T.gift,(c,t,lt,u,d)=>{const a=eo(lt/.7),b=eo((lt-1.0)/.6),w=sm(1.7,2.3,lt);lowGround(c,t,{x:0,y:965,z:1.0+.05*u,draw:c=>{dog(c,{x:120,y:1318,s:2.15,t,sit:true,hx:178,hy:lerp(-262,-238,w),head:lerp(.12,.42,w)});
      const bx=lerp(1080,600,a);el(c,bx,1340,170,20,'rgba(20,20,40,.4)');bowl(c,bx,1272,1.32,{steam:t});const sx=lerp(1320,850,b);el(c,sx,1392,190,20,'rgba(20,20,40,.4)');sandal(c,sx,1364,1.2);
      const ha=lt<.95?0:ei((lt-.95)/.5);hand(c,bx+205+ha*560,1266,1.25,Math.PI-.08,WREN.skin,WREN.coat,WREN.coatD,.5);const hb=ei((lt-1.7)/.6);hand(c,sx+185+hb*600,1340,1.25,Math.PI-.06,WREN.skin,WREN.coat,WREN.coatD,.5);}});
  lights(c,[[0,'#3a4b88'],[.5,'#5a6496'],[1,'#4a4668']],[{x:900,y:900,r:1200,i:.95,col:'#ffc27a'}]);
  });

// ---------- MORNING
function porch(c,t,o){fillAll(c,vgrad(c,0,H,[[0,'#dbe7ea'],[.4,'#f4e6d4'],[1,'#c9cfc8']]));lay(c,()=>{view(c,540+(o.x||0)*.4,o.y*.4+576,1);ridge(c,-300,1400,720,260,'#b9ced0',61,.002);ridge(c,-300,1400,850,170,'#9dbab8',64,.003);for(let i=0;i<16;i++)cedar(c,-100+i*88,1010+h1(i)*30,240+160*h1(i+2),mix('#8fb0aa','#779c94',h1(i+5)),i+2)});mist(c,t,900,320,'#ffffff',.4,9,10);
  lay(c,()=>{view(c,540+(o.x||0),o.y,o.z||1);c.fillStyle='#a9b5ab';c.fillRect(-800,1000,2800,60);for(let i=0;i<7;i++){const y=1040+i*i*9+i*52;c.fillStyle=mix('#b49a86','#9c8474',(i%2)*.6+.1);c.fillRect(-900,y,3000,400);c.fillStyle='rgba(70,50,54,.45)';c.fillRect(-900,y,3000,5+i)}for(let i=0;i<44;i++)el(c,h1(i)*2200-500,1080+h1(i+8)*700,60+h1(i+3)*120,2.5,'rgba(90,66,62,.28)');o.draw(c)})}
const dayLight=(c,k=1)=>lights(c,[[0,'#f2f4ff'],[.55,'#f4ecec'],[1,'#a9aec4']],[]);
shot(T.morn,(c,t,lt,u,d)=>{const s1=L('MORNING',1).s-T.morn;porch(c,t,{x:lerp(-30,110,sm(s1-.5,s1+.5,lt)),y:1000,z:1.05+.10*u,draw:c=>{el(c,400,1312,215,26,'rgba(50,40,60,.32)');bowl(c,400,1225,1.75,{full:false});
    // where the sandal was: a clean print and a few straws
    c.globalAlpha=.4;path(c,'M610 1300C602 1268 650 1254 716 1256C790 1258 850 1262 856 1296C858 1322 800 1330 730 1328C670 1330 614 1326 610 1300Z','#6f5a56');c.globalAlpha=1;for(let i=0;i<6;i++)line(c,[[640+i*36,1306-h1(i)*26],[672+i*36,1300-h1(i+4)*30]],'#e0b566',5)}});dayLight(c)});
shot(T.nail,(c,t,lt,u,d)=>{porch(c,t,{x:lerp(-60,60,u),y:1050,z:1.15+.16*sm(0,1,u),draw:c=>nail(c,535,1215,1.22,-.10)});dayLight(c);const g=clamp((lt-1.6)/.8);if(g>0&&g<1){c.save();c.globalAlpha=Math.sin(g*Math.PI)*.8;glow(c,lerp(300,800,g),1090,130,'#ffffff',.8);c.restore()}});
shot(T.turn,(c,t,lt,u,d)=>{const f=clamp((lt-.45)/.75),fl=Math.cos(f*Math.PI);porch(c,t,{x:0,y:1050,z:1.14+.05*u,draw:c=>{nail(c,560,1200-Math.sin(f*Math.PI)*120,1.12,-.10-Math.sin(f*Math.PI)*.12,{fl:Math.abs(fl)<.08?.08:fl,under:fl<0});hand(c,lerp(40,250,eo(lt/.45)),1225-Math.sin(f*Math.PI)*120,1.5,.05-.35*Math.sin(f*Math.PI),'#e6b592','#6b5590','#4d3c6d',.7)}});dayLight(c)});
shot(T.gface,(c,t,lt,u,d)=>{porch(c,t,{x:0,y:1000,z:1.0+.05*u,draw:c=>{kid(c,WREN,{x:270,y:1330,s:1.55,t,head:{turn:.9,eye:lt>1?'wide':'open',gx:.8,mouth:lt>1.1?'o':'flat',brow:.6},hand:[56,-140]});gran(c,{x:760,y:1340,s:1.85,flip:true,t,eye:'open',gx:-.4,gy:lt>1.5?0:.8,brow:.2,mouth:lt<1.35?'talk':'flat',open:.5+.5*Math.sin(t*15),hand:[96,-150],hold:(c,h)=>{nail(c,h[0]+30,h[1]-22,.27,-.35)}})}});dayLight(c)});

// ---------- LOOP
shot(T.win,(c,t,lt,u,d)=>{road(c,t,{night:true,z:1.0,y:985,draw:c=>{}});lights(c,[[0,'#40589a'],[.5,'#5c7eb4'],[1,'#30457e']],[]);const f=lastSteps('loop');
  lay(c,()=>{view(c,540,985,1);for(const s of f){const q=RD(.05+.02*s.k);ripple(c,q.x+(s.k%2?10:-10),q.y+4,t-s.t,PALE,.42,1)}});
  lay(c,()=>{const z=1.0+.10*u;view(c,540,960,z);const A=art('winf',1500,2500,c=>{c.fillStyle='#1a1430';c.fillRect(0,0,1500,2500);c.clearRect(330,520,840,1010);const w='#33244a';c.fillStyle=w;c.fillRect(300,490,900,34);c.fillRect(300,1510,900,46);c.fillRect(300,490,34,1060);c.fillRect(1166,490,34,1060);c.fillRect(738,520,24,1000);c.fillRect(330,1010,840,20);c.fillStyle='#4a3866';c.fillRect(280,1504,940,16);c.fillStyle='#241a3c';for(let i=0;i<7;i++)c.fillRect(i*230,1700,6,800);c.fillRect(0,1700,1500,10)});c.drawImage(A,-210,-290);
    c.save();c.translate(372,1420);c.scale(1.5,1.5);path(c,'M-60 -60C-110 -10 -130 100 -160 460H160C130 100 110 -10 60 -60Z','#135e5c');c.translate(0,-40);kidHead(c,{...WREN,coat:'#177a76',coatD:'#0f5553',coatL:'#2b9c94'},{back:true,tilt:.04*Math.sin(t)});c.restore();
    glow(c,850,1452,330,'#ff8a3a',.55);lantern(c,840,1372,0,{s:1.15,lit:1})})});
shot(T.road,(c,t,lt,u,d)=>{const z=1.0+.10*u,f=lastSteps('loop').filter(s=>s.t>T.road-1),N=f.length;road(c,t,{night:true,z,y:985,draw:c=>{}});lights(c,[[0,'#40589a'],[.5,'#5c7eb4'],[1,'#30457e']],[]);
  lay(c,()=>{view(c,540,985,z);f.forEach((s,i)=>{const v=lerp(.07,.27,i/Math.max(1,N-1)),q=RD(v);ripple(c,q.x+(i%2?1:-1)*46*v*2.2,q.y,t-s.t,PALE,.35+v*2.0,1)});const th=lastSteps('third')[0],q=RD(.62);ripple(c,q.x,q.y,t-th.t,GOLD,1.9,1)});});

function cues(){const q=[],a=(t,s,v=1,p=0,d=0)=>q.push({t:+t.toFixed(3),s,v,p,d});
  for(const s of ST)a(s.t,s.who==='dog'?'pat':'tok',s.v*(s.tag==='third'?1:s.who==='tall'?.8:1),s.tag==='hook'||s.tag==='loop'||s.tag==='third'?0:s.who==='tall'?-.6:-.35);
  const R=L;for(let i=0;i<4;i++)a(T.card+.95+i*.2,'light',.5+.08*i,-.3+i*.15);a(T.card+.05,'slam',1);a(T.card+2.0,'ink',.5);a(T.map+.1,'paper',.5);a(T.map+1.45,'pop',.6);
  a(T.sandal+.1,'tick',.6);a(T.bowl+.1,'clunk',.5);a(T.cord+.1,'fizz',.6);a(T.leg,'scroll',.8);a(R('LEGEND',1).s+.05,'drum',.6);a(R('LEGEND',4).s+.25,'drum',1);a(R('LEGEND',4).s+.3,'splash',.5);
  a(T.root+.62,'trip',.8,.1);a(T.ground-.02,'thud',1);a(R('FALL',3).s,'breath',.9,-.4);a(R('FALL',3).s+1.15,'breath',.75,-.4);a(R('FALL',5).s+1.1,'cloth',.4);a(T.waitD,'beat',.7);a(T.waitD+.75,'beat',.7);a(T.waitW,'beat',.75);a(T.waitW+.75,'beat',.8);
  TOK.forEach((t,i)=>a(t,'tok',.55+.05*i,.5));a(T.unfold+.5,'creak',.9,.5,2.4);a(T.leap+.1,'whoosh',1);a(T.leap+.2,'growl',.5,.2,1.2);
  const qe=R('HOME',1).e-.55;a(T.hide,'growl',.8,.3,qe-T.hide);a(T.hide,'rustle',.9,.2,qe-T.hide);for(let t=T.gate;t<T.bow;t+=TAU/5.2)a(t,'swing',.4,.4);
  for(let i=0;i<4;i++)a(T.bow+.1+i*.17,'drip',.4,.4);a(T.gift+.55,'clunk',.6);a(T.gift+1.6,'tick',.6,.3);a(T.nail+.3,'eerie',.7,0,2);a(T.turn+.45,'scrape',.6);a(T.turn+1.2,'tock',.6);a(BLACK,'cut',1);return q}
const BEDS=()=>({dusk:[[0,T.card],[T.house,T.hall]],card:[[T.card,T.map]],room:[[T.map,T.house],[T.hall,T.leg]],ink:[[T.leg,T.shrine]],night:[[T.shrine,L('FALL',2).s-.1],[T.yawn,L('HOME',1).e-.5],[T.four-.2,T.morn]],morning:[[T.morn,T.win]],loop:[[T.win,BLACK]],drone:[[T.feet,T.root+.5,.25,.9],[T.unfold,T.hide+.6,.5,1],[T.win,BLACK,.2,1]],DUR,BLACK});
S.sort((a,b)=>a.a-b.a);S.forEach((s,i)=>{s.b=i+1<S.length?S[i+1].a:DUR});
const NOCAP={};
function captions(c,t){const o=TL.find(q=>t>=q.s-.06&&t<q.e+.28);if(!o)return;let k=o.chunks.length-1;for(let i=0;i<o.chunks.length;i++){const n=o.chunks[i+1];if(!n||t<n[0].s-.03){k=i;break}}
  const ch=o.chunks[k];c.save();c.setTransform(1,0,0,1,0,0);c.textBaseline='alphabetic';c.lineJoin='round';let fs=76;c.font=`${fs}px Fira`;const sp=c.measureText(' ').width+2;let w=ch.reduce((a,x)=>a+c.measureText(x.w).width,0)+sp*(ch.length-1);if(w>880){fs*=880/w;c.font=`${fs}px Fira`;w=880}
  const pop=.94+.06*back((t-(ch[0].s-.03))/.16);c.translate(510,1500);c.scale(pop,pop);let x=-w/2;for(const q of ch){const on=t>=q.s-.04;c.lineWidth=17;c.strokeStyle='rgba(14,10,28,.96)';c.strokeText(q.w,x,0);c.fillStyle=on?(q.k?'#FC5A72':'#ffffff'):'#a9abb8';c.fillText(q.w,x,0);x+=c.measureText(q.w).width+sp*(fs/76)}c.restore()}
const CV=document.getElementById('cv'),CX=CV.getContext('2d');
function render(t,o={}){t=Math.min(t,DUR-1e-3);CX.setTransform(1,0,0,1,0,0);CX.globalAlpha=1;CX.globalCompositeOperation='source-over';CX.filter='none';
  if(t>=BLACK){CX.fillStyle='#000';CX.fillRect(0,0,W,H);return}
  const s=S.findLast(q=>t>=q.a);CX.save();s.fn(CX,t,t-s.a,(t-s.a)/(s.b-s.a),s.b-s.a);CX.restore();
  const day=s.a>=T.morn&&s.a<T.win,ink=s.a===T.leg;post(CX,t,{vig:ink?.28:day?.25:.5,grain:ink?.10:.13});if(!o.nocap)captions(CX,t)}
window.READY=document.fonts.load('80px Fira').then(()=>document.fonts.load('80px Yuji','送り犬狼灯一')).then(()=>{grainInit();window.OK=1});
