'use strict';
// Places and props for episode 1. Later episodes can reuse any of these.
function ridge(c,x0,x1,y,amp,col,seed,f=.0022,foot=900){c.beginPath();c.moveTo(x0,y+foot);for(let x=x0;x<=x1;x+=14)c.lineTo(x,y-amp*(.55*n1(x*f,seed)+.28*n1(x*f*2.3,seed+1)+.12*n1(x*f*6,seed+2)+.05*n1(x*f*19,seed+3)));c.lineTo(x1,y+foot);c.closePath();c.fillStyle=col;c.fill()}
function cedar(c,x,y,h,col,seed=1){const r=rng(seed*77+5);c.fillStyle=col;c.fillRect(x-h*.018,y-h*.3,h*.036,h*.3);const n=8;for(let i=0;i<n;i++){const u=i/n,yy=y-h*.1-u*h*.8,w=h*.19*(1-u*.86);c.beginPath();c.moveTo(x,yy-h*.21);c.quadraticCurveTo(x+w*.35,yy-h*.04,x+w*(.9+r()*.25),yy+h*.02);c.lineTo(x+w*.45,yy-h*.004);c.lineTo(x+w*.2,yy+h*.028);c.lineTo(x-w*.2,yy);c.lineTo(x-w*.5,yy+h*.024);c.lineTo(x-w*(.9+r()*.25),yy+h*.01);c.quadraticCurveTo(x-w*.35,yy-h*.04,x,yy-h*.21);c.fill()}}
function leaf(c,x,y,len,an,col){c.save();c.translate(x,y);c.rotate(an);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.3,-len*.12,len,0);c.quadraticCurveTo(len*.3,len*.1,0,0);c.fillStyle=col;c.fill();c.restore()}
function bambooArt(key,w,h,o){return art(key,w,h,c=>{const r=rng(o.seed||3);const st=[];for(let i=0;i<o.n;i++)st.push({x:(i+.15+r()*.7)/o.n*w,w:lerp(o.w0,o.w1,r()),l:(r()-.5)*70,k:r()});
  for(const s of st){const col=mix(o.a,o.b,s.k),dk=mix(col,'#0a1420',.42),lt=mix(col,'#eaffd8',.24);const X=y=>s.x+s.l*(1-y/h)**1.3;
    c.beginPath();c.moveTo(X(0)-s.w*.42,0);for(let y=0;y<=h;y+=60)c.lineTo(X(y)-s.w*.5,y);for(let y=h;y>=0;y-=60)c.lineTo(X(y)+s.w*.5,y);c.closePath();c.fillStyle=col;c.fill();
    c.beginPath();for(let y=0;y<=h;y+=60)c.lineTo(X(y)-s.w*.2,y);c.strokeStyle=lt;c.lineWidth=s.w*.16;c.stroke();c.beginPath();for(let y=0;y<=h;y+=60)c.lineTo(X(y)+s.w*.36,y);c.strokeStyle=dk;c.lineWidth=s.w*.26;c.stroke();
    const g=s.w*(4.4+s.k*2);for(let y=r()*g;y<h;y+=g*(.92+r()*.16)){line(c,[[X(y)-s.w*.56,y],[X(y)+s.w*.56,y]],dk,s.w*.12);line(c,[[X(y)-s.w*.5,y-s.w*.13],[X(y)+s.w*.4,y-s.w*.13]],lt,s.w*.06)}
    const nl=o.leaves??16;for(let i=0;i<nl;i++){const y=r()*h*(o.leafTo??.62),d=r()<.5?-1:1;const bx=X(y)+d*s.w*.4,ln=(o.leaf||60)*(.7+r()*.7),ex=bx+d*ln*1.2,ey=y-ln*.2+r()*ln*.6;line(c,[[bx,y],[ex,ey]],dk,Math.max(1.5,s.w*.06));for(let q=0;q<3;q++)leaf(c,lerp(bx,ex,.5+q*.25),lerp(y,ey,.5+q*.25),ln*(.9+r()*.5),(d>0?0:Math.PI)+(r()*.9+.1)*d*(q-.2)*.8+.35*d,mix(o.lf||col,'#0a1420',r()*.35))}}
  })}
function tile(c,img,y,camx,z,off=0){const w=img.width,h=W/2/z+40;let i=Math.floor((camx-h-off)/w);for(;i*w+off<camx+h;i++)c.drawImage(img,i*w+off,y)}
function groundArt(key,o){return art(key,2400,900,c=>{const r=rng(o.seed||9);
  c.beginPath();c.moveTo(0,900);for(let x=0;x<=2400;x+=20)c.lineTo(x,64+10*Math.sin(x/2400*TAU*3)+5*Math.sin(x/2400*TAU*11));c.lineTo(2400,900);c.fillStyle=o.bank;c.fill();
  c.beginPath();c.moveTo(0,900);for(let x=0;x<=2400;x+=20)c.lineTo(x,120+7*Math.sin(x/2400*TAU*4+1));c.lineTo(2400,900);c.fillStyle=o.path;c.fill();
  for(let i=0;i<150;i++){const x=r()*2400,y=140+r()*140;el(c,x,y,6+r()*22,2+r()*5,r()<.5?o.pathD:o.pathL)}
  c.beginPath();c.moveTo(0,900);for(let x=0;x<=2400;x+=20)c.lineTo(x,300+12*Math.sin(x/2400*TAU*3+2)+5*Math.sin(x/2400*TAU*13));c.lineTo(2400,900);c.fillStyle=o.front;c.fill();
  for(let i=0;i<170;i++){const x=r()*2400,back=r()<.45,y=back?72+r()*20:306+r()*26,l=back?34+r()*46:50+r()*90;for(let q=0;q<4;q++)leaf(c,x+q*5,y,l*(.7+r()*.5),-Math.PI/2+(q-1.5)*.36+(r()-.5)*.3,mix(back?o.bank:o.front,o.grass,.35+r()*.5))}})}
const NG={bank:'#40705f',path:'#8d8672',pathD:'#766f60',pathL:'#a39b84',front:'#2c5148',grass:'#7fae7a',seed:9};

// side-on bamboo road. o.draw(c) returns lights, o.em(c) paints glowing things on top
const GY=1290;
function grove(c,t,o){const z=o.z||1,y=o.y??960,x=o.x;const s=o.shake||0;
  fillAll(c,vgrad(c,0,H,[[0,'#35508f'],[.45,'#5b8fae'],[.75,'#6fa5a5'],[1,'#33574f']]));
  lay(c,()=>{view(c,540+x*.05,960+(y-960)*.15,1+(z-1)*.2);if(o.moon!==false){el(c,770,420,88,88,'#f4f1d8');glow(c,770,420,420,'#cfe4ff',.5)}});
  const F=bambooArt('bfar',2400,1500,{n:46,w0:12,w1:22,a:'#5f8f98',b:'#4a7a88',lf:'#5a8a90',seed:3,leaf:46,leaves:10}),M=bambooArt('bmid',2400,1700,{n:24,w0:26,w1:44,a:'#5d9a72',b:'#3f7a62',lf:'#4f8f6b',seed:8,leaf:74,leaves:12});
  const sw=k=>Math.sin(t*.7+k)*5+s*Math.sin(t*23+k*2)*26;
  lay(c,()=>{view(c,x*.35+sw(1)*.4,960+(y-960)*.5,1+(z-1)*.5);tile(c,F,-130,x*.35,1+(z-1)*.5)});
  mist(c,t,1130,340,'#a9d4dc',.20,2,14);
  lay(c,()=>{view(c,x*.7+sw(2)*.7,960+(y-960)*.8,1+(z-1)*.8);tile(c,M,-330,x*.7,1+(z-1)*.8)});
  let Ls=[];
  lay(c,()=>{view(c,x,y,z,o.rot||0);if(o.behind)o.behind(c);tile(c,groundArt('gnight',NG),GY-150,x,z);Ls=o.draw(c)||[]});
  mist(c,t,1250,220,'#9fc8d2',.10,5,26);
  if(o.near!==false)lay(c,()=>{const p=o.nearP||1.7;view(c,x*p+sw(3)*1.6,960+(y-960)*1.3,z*1.05);tile(c,bambooArt('bnear',3000,2300,{n:o.nearN||5,w0:70,w1:104,a:'#234a40',b:'#1a3a38',lf:'#1d4038',seed:21,leaf:150,leaves:9,leafTo:.4}),-180,x*p,z*1.05,o.nearOff||0)});
  lights(c,o.amb||[[0,'#32468c'],[.5,'#4164a2'],[1,'#26386c']],Ls);
  for(const l of Ls)if(l&&l.g)glow(c,l.x,l.y,l.r*.42,l.gc||'#ff9a4a',l.g*l.i);
  lay(c,()=>{view(c,x,y,z,o.rot||0);if(o.em)o.em(c)});
}
const lamp=(p,r=640,i=1)=>p&&({x:p[0],y:p[1],r:r*p[2],i,g:.5,col:'#ffbf7d'});
function eyePair(c,x,y,s,op=1,o={}){if(op<=.02)return;for(const q of[-1,1]){glow(c,x+q*17*s,y,46*s,'#ffcf3a',.5*op*(o.a??1));c.save();c.globalAlpha=o.a??1;c.translate(x+q*17*s,y+(o.dy||0));c.scale(q*s,s*op);path(c,'M-9 4Q0 -11 13 -4Q6 9 -9 4Z','#ffe06a');el(c,2+(o.gx||0)*q*3,-1+(o.gy||0)*3,2.2,5.5,'#3a2606');c.restore()}}

// road seen head-on, used for the first and the last shot so the loop matches
const RD=v=>({y:880+1040*Math.pow(v,1.05),w:26+760*Math.pow(v,1.45),x:540+Math.sin(v*5.2+.5)*150*(1-v)*Math.min(1,v*5),s:.10+1.35*v});
function road(c,t,o){const N=o.night,z=o.z||1;const P=N?{sky:[[0,'#20306a'],[.3,'#3a5c96'],[.5,'#7fa6c0'],[1,'#4c7a80']],m:['#6484ae','#4c6c98','#3a5a80'],t0:'#5b84a0',t1:'#264a52',path:'#9aa2a4',pd:'#7f8a90',gr:'#3f6a60',gl:'#6d9a7c'}:{sky:[[0,'#2c2a66'],[.2,'#6a3f7f'],[.36,'#c75f78'],[.47,'#f59a62'],[.52,'#ffcf8a'],[1,'#8a5a5a']],m:['#b0637f','#7f4a78','#553a6c'],t0:'#87506f',t1:'#2a2348',path:'#d29a80',pd:'#a87468',gr:'#4b3a5e',gl:'#6f5476'};
  fillAll(c,vgrad(c,0,H,P.sky));
  lay(c,()=>{view(c,540+(o.x||0)*.3,960+((o.y??960)-960)*.3,1+(z-1)*.3);if(N){el(c,300,330,70,70,'#f4f1d8');glow(c,300,330,380,'#cfe4ff',.45)}else{el(c,560,800,120,120,'#ffe9b0');glow(c,560,800,620,'#ffb060',.55)}
    for(let i=0;i<5;i++){c.globalAlpha=N?.10:.32;el(c,((h1(i)*1500+t*7)%1700)-300,250+i*95,260+h1(i+4)*200,12+h1(i+9)*12,N?'#cfe4ff':'#ffd2a0');c.globalAlpha=1}
    ridge(c,-400,1500,830,330,P.m[0],5,.0016);ridge(c,-400,1500,880,210,P.m[1],15,.0024)});
  mist(c,t,880,190,N?'#bcd8e8':'#ffc890',.28,1,10);
  lay(c,()=>{view(c,540+(o.x||0),o.y??960,z);
    ridge(c,-500,1600,905,60,P.m[2],31,.004);c.fillStyle=vgrad(c,880,1920,[[0,mix(P.gr,P.m[2],.5)],[1,P.gr]]);c.fillRect(-500,900,2100,1700);
    c.beginPath();for(let i=0;i<=40;i++){const r=RD(i/40*1.15);i?c.lineTo(r.x-r.w/2,r.y):c.moveTo(r.x-r.w/2,r.y)}for(let i=40;i>=0;i--){const r=RD(i/40*1.15);c.lineTo(r.x+r.w/2,r.y)}c.closePath();c.fillStyle=vgrad(c,880,1920,[[0,mix(P.path,P.sky[2][1],.35)],[1,P.path]]);c.fill();
    const g=rng(44);for(let i=0;i<70;i++){const v=.08+g()*.95,r=RD(v);el(c,r.x+(g()-.5)*r.w*.8,r.y,(4+g()*20)*r.s,(1.5+g()*5)*r.s,P.pd)}
    const T=[];const q=rng(7);for(let i=0;i<34;i++){const v=.03+.62*i/34;for(const d of[-1,1]){const r=RD(v);T.push([v,r.x+d*(r.w*.5+(60+q()*420)*(.25+v)+10),r.y,d,i+(d+1)*50])}}
    let k=0;for(const a of T){const u=clamp(a[0]/.65),col=mix(P.t0,P.t1,Math.pow(u,.6));if(q()<.5)cedar(c,a[1],a[2]+6,220+1500*a[0],col,a[4]);else for(let j=0;j<4;j++){const x=a[1]+a[3]*j*(18+60*a[0]),w=(5+26*a[0]);c.fillStyle=mix(col,N?'#7fb08a':'#8a6a78',.16+.1*(j%2));c.fillRect(x,a[2]-2400*a[0]-240,w,2400*a[0]+250);c.fillStyle=mix(col,'#05060f',.3);for(let y=0;y<8;y++)c.fillRect(x-1,a[2]-y*(70+190*a[0])-40,w+2,2+3*a[0])}
      if(a[0]>.12)for(let m=0;m<5;m++)el(c,a[1]+a[3]*(m*52-10)*(.3+a[0]*1.3),a[2]+(10+6*h1(m+a[4]))*(.4+a[0]),62*(.3+a[0]*1.3),(20+16*h1(m*2+a[4]))*(.3+a[0]*1.3),mix(P.gr,col,.45));
      if(a[0]>.3)for(let m=0;m<9;m++)leaf(c,a[1]+a[3]*(m-1)*(14+34*a[0])*.8,a[2]+14,(60+90*h1(m+a[4]))*(.5+a[0]),-Math.PI/2+(m%3-1)*.4,mix(P.gr,P.gl,.15+.4*h1(m*3+a[4])));
      if(o.at&&k<o.at.length&&a[0]>=o.at[k][0]){o.at[k][1](c);k++}}
    while(o.at&&k<o.at.length)o.at[k++][1](c);
    for(let i=0;i<60;i++){const v=.25+.75*h1(i*3),r=RD(v),d=i%2?1:-1;for(let m=0;m<4;m++)leaf(c,r.x+d*(r.w*.5+h1(i)*260*v)+m*6,r.y+8,(30+80*h1(i+6))*(.4+v),-Math.PI/2+(m-1.5)*.34,mix(P.gr,P.gl,.3+.6*h1(i+m)))}
    if(o.draw)o.draw(c)});
  mist(c,t,1080,260,N?'#bcd8e8':'#ffb98a',.10,8,18);
  lay(c,()=>{view(c,540+(o.x||0)*1.8,960+((o.y??960)-960)*1.5,z*1.12);const A=bambooArt(N?'rnN':'rnD',1400,2300,{n:9,w0:54,w1:92,a:N?'#1c3c40':'#2b2142',b:N?'#152e38':'#221a38',lf:N?'#1a3a3c':'#2a2040',seed:33,leaf:150,leaves:10,leafTo:.45});c.drawImage(A,0,0,330,2300,-230,-190,330,2300);c.drawImage(A,900,0,330,2300,985,-190,330,2300)});
}

// props
function sandal(c,x,y,s=1,o={}){c.save();c.translate(x,y);c.scale(s,s);c.rotate(o.rot??-.06);
  path(c,'M-118 8C-126 -26 -84 -44 -20 -40C40 -38 112 -36 120 0C124 30 60 40 0 36C-60 38 -112 36 -118 8Z','#a9793c');path(c,'M-118 0C-126 -32 -84 -52 -20 -48C40 -46 112 -44 120 -8C124 20 60 30 0 26C-60 28 -112 28 -118 0Z','#e0b566');
  c.save();c.clip(new Path2D('M-118 0C-126 -32 -84 -52 -20 -48C40 -46 112 -44 120 -8C124 20 60 30 0 26C-60 28 -112 28 -118 0Z'));for(let i=-12;i<13;i++){path(c,`M${i*10} -60Q${i*10+9} -12 ${i*10} 40`,null,i%2?'#c79848':'#f0cd86',4)}c.restore();
  path(c,'M-70 -20C-60 -70 -20 -78 26 -14',null,'#8a5a28',13);path(c,'M-70 -20C-60 -70 -20 -78 26 -14',null,'#d9a653',7);path(c,'M-66 12C-40 -56 0 -66 26 -14',null,'#8a5a28',13);path(c,'M-66 12C-40 -56 0 -66 26 -14',null,'#e9bd6c',7);path(c,'M26 -14L62 -12',null,'#8a5a28',10);path(c,'M-104 -8C-124 -40 -96 -54 -74 -22',null,'#c79848',7);c.restore()}
function bowl(c,x,y,s=1,o={}){c.save();c.translate(x,y);c.scale(s,s);
  path(c,'M-40 34H40L32 52H-32Z','#1a1218');path(c,'M-112 -40C-108 14 -62 40 0 40C62 40 108 14 112 -40Z','#2b1a22');path(c,'M-112 -40C-108 14 -62 40 0 40C-50 20 -78 -10 -82 -40Z','#46242e');path(c,'M-104 -14Q0 22 104 -14',null,'#d8a548',4);
  el(c,0,-40,112,26,'#7a1f28');el(c,0,-38,100,20,'#a92c33');
  if(o.full!==false){path(c,'M-98 -40C-92 -84 -44 -112 0 -112C48 -112 94 -82 98 -40C60 -22 -60 -22 -98 -40Z','#d9837c');path(c,'M-98 -40C-92 -84 -44 -112 0 -112C-34 -96 -58 -66 -60 -30C-80 -32 -92 -36 -98 -40Z','#c26c69');const r=rng(5);for(let i=0;i<64;i++){const a=r()*TAU,q=Math.sqrt(r()),X=Math.cos(a)*84*q,Y=-68+Math.sin(a)*34*q;el(c,X,Y,6,3.4,r()<.6?'#eda59b':'#f3bcb0',r()*3)}for(let i=0;i<13;i++){const a=r()*TAU,q=Math.sqrt(r());el(c,Math.cos(a)*76*q,-70+Math.sin(a)*30*q,8.5,6,'#6e1f2b',r()*3)}
    if(o.steam!=null)for(let i=0;i<3;i++){const u=(o.steam*.3+i*.33)%1;c.globalAlpha=.28*Math.sin(u*Math.PI);path(c,`M${-36+i*36} ${-120-u*70}q${18*Math.sin(o.steam+i)} -30 0 -56t0 -50`,null,'#fff4e6',12);c.globalAlpha=1}}
  else for(let i=0;i<5;i++)el(c,-40+i*19,-34+(i%2)*6,5,3,'#eda59b',i);c.restore()}
function smoke(c,x,y,t,s=1,a=.4){c.save();for(let i=0;i<9;i++){const u=((t*.28+i/9)%1);const X=x+Math.sin(t*1.3+u*7)*26*u*s+Math.sin(u*11+i)*8*s,Y=y-u*230*s;c.globalAlpha=a*(1-u)*Math.min(1,u*6);el(c,X,Y,(8+u*34)*s,(8+u*30)*s,'#d8d2dc')}c.restore()}
function rope(c,pts,w){line(c,pts,'#5b4030',w+5);line(c,pts,'#a9835a',w);let d=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),an=Math.atan2(b[1]-a[1],b[0]-a[0]);for(let q=(w*.8-d%(w*.8));q<l;q+=w*.8){const x=lerp(a[0],b[0],q/l),y=lerp(a[1],b[1],q/l);line(c,[[x+Math.cos(an+1)*w*.42,y+Math.sin(an+1)*w*.42],[x-Math.cos(an+1)*w*.42,y-Math.sin(an+1)*w*.42]],'#6b4a32',2.5)}d+=l}}
function cord(c,x,y,s,t){c.save();c.translate(x,y);c.scale(s,s);for(let k=2;k>=0;k--){const p=[];const R=112-k*24;for(let i=0;i<=40;i++){const a=i/40*TAU;p.push([Math.cos(a)*R,-10-k*20+Math.sin(a)*R*.34])}rope(c,p,20)}
  const e=[];for(let i=0;i<=16;i++){const u=i/16;e.push([88+u*70-u*u*20,-34-Math.sin(u*2.2)*60+u*50])}rope(c,e,18);const q=e[16];el(c,q[0]+2,q[1]+4,12,11,'#ffb04a');el(c,q[0]+3,q[1]+5,6,6,'#fff0b0');const p=scr(c,q[0],q[1]);smoke(c,q[0],q[1]-6,t,1,.42);c.restore();return p}
function nail(c,x,y,s,rot=0,o={}){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,(o.fl??1)*s);
  const d='M-250 -34C-150 -76 40 -84 180 -34C240 -10 276 24 300 62C250 38 200 26 140 22C20 14 -140 24 -246 40C-262 16 -262 -12 -250 -34Z';c.save();c.translate(10,26);path(c,d,'rgba(10,14,30,.35)');c.restore();
  path(c,d,o.under?'#8d8c85':'#b3b2a9');c.save();c.clip(new Path2D(d));for(let i=0;i<9;i++)path(c,`M-260 ${-30+i*9}C-120 ${-74+i*12} 60 ${-78+i*13} 300 ${60+i*2}`,null,i%2?'#96958c':'#cfcec4',4);path(c,'M-262 -40C-236 -20 -236 20 -256 46L-300 50V-50Z','#5e5850');path(c,'M160 -60C230 -20 280 20 310 70L320 20Z','rgba(60,60,64,.55)');c.restore();path(c,'M-150 -56C-20 -78 80 -66 150 -40',null,'rgba(255,255,255,.55)',7);c.restore()}

function house(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);
  c.fillStyle='#4a2f3a';c.fillRect(-250,-190,500,190);c.fillStyle='#7a4a3a';c.fillRect(-240,-184,480,176);
  for(const X of[-220,-110]){c.fillStyle='#ffd88a';c.fillRect(X,-164,96,120);for(let i=1;i<4;i++){c.fillStyle='#6b3f2c';c.fillRect(X+i*24-2,-164,4,120)}for(let i=1;i<4;i++)c.fillRect(X,-164+i*30-2,96,4)}
  c.fillStyle='#ffc766';c.fillRect(30,-170,110,170);c.fillStyle='#b23a3f';for(let i=0;i<3;i++)c.fillRect(32+i*37,-172,33,58);c.fillStyle='#5a3528';c.fillRect(22,-180,10,180);c.fillRect(140,-180,10,180);c.fillStyle='#e0a860';c.fillRect(170,-140,56,70);
  path(c,'M-330 -168C-250 -230 -190 -330 -150 -390H150C190 -330 250 -230 330 -168C200 -188 -200 -188 -330 -168Z','#6a5148');path(c,'M-330 -168C-250 -230 -190 -330 -150 -390H-60C-110 -320 -150 -240 -170 -184C-230 -182 -290 -176 -330 -168Z','#523c3c');path(c,'M-176 -388H176L160 -418H-160Z','#3e2c30');for(let i=0;i<14;i++)path(c,`M${-140+i*21} -384Q${-190+i*29} -280 ${-280+i*43} -182`,null,'rgba(40,24,30,.25)',3);c.fillStyle='#8a7a78';c.fillRect(-300,0,600,14);c.restore()}

// warm entry hall
function hall(c,t,o){const cx=o.x??540,cy=o.y??960,z=o.z||1;let Ls=[];fillAll(c,'#4a2f2a');
  lay(c,()=>{view(c,cx,cy,z);
    c.fillStyle='#dcae72';c.fillRect(-600,-400,2400,1620);c.fillStyle='rgba(120,70,40,.12)';for(let i=0;i<40;i++)el(c,h1(i)*2400-600,h1(i+60)*1500-300,120*h1(i+5)+30,18,'rgba(130,80,40,.07)');
    // shoji screens
    for(const X of[-420,330]){c.fillStyle='#5b3626';c.fillRect(X-18,330,436,800);c.fillStyle='#fff0cc';c.fillRect(X,350,400,760);const g=c.createRadialGradient(X+200,700,40,X+200,700,520);g.addColorStop(0,'rgba(255,214,130,.8)');g.addColorStop(1,'rgba(226,150,84,.65)');c.fillStyle=g;c.fillRect(X,350,400,760);c.fillStyle='#6b4430';for(let i=1;i<4;i++)c.fillRect(X+i*100-4,350,8,760);for(let i=1;i<7;i++)c.fillRect(X,350+i*108-4,400,8);c.fillStyle='#5b3626';c.fillRect(X,960,400,150);c.fillStyle='#7a4a32';c.fillRect(X+14,974,372,122)}
    c.fillStyle='#4e2e22';c.fillRect(-600,250,2400,64);for(const X of[-56,770,1230])c.fillRect(X,-400,52,1600);c.fillStyle='#6b4230';for(const X of[-56,770,1230])c.fillRect(X,-400,16,1600);c.fillStyle='#3d231c';c.fillRect(-600,90,2400,44);
    // hanging things
    for(let i=0;i<4;i++){line(c,[[830+i*44,314],[830+i*44,400]],'#8a6a44',4);path(c,`M${812+i*44} 400Q${830+i*44} 520 ${848+i*44} 400Z`,i%2?'#d98a3a':'#c4682e')}
    // raised floor, then the packed-earth floor
    c.fillStyle='#8f5a38';c.fillRect(-600,1130,2400,90);c.fillStyle='#b27646';c.fillRect(-600,1112,2400,26);for(let i=0;i<9;i++){c.fillStyle='rgba(60,30,20,.35)';c.fillRect(-560+i*270,1138,4,82)}c.fillStyle='#75503c';c.fillRect(-600,1220,2400,1000);for(let i=0;i<60;i++)el(c,h1(i*2)*2400-600,1250+h1(i*5)*600,20+h1(i)*60,4+h1(i+2)*6,'rgba(60,34,26,.25)');
    // ceiling lamp
    line(c,[[620,-300],[620,420]],'#3d231c',6);path(c,'M560 470L590 410H650L680 470Z','#3d231c');el(c,620,478,52,16,'#fff3c4');
    Ls=(o.draw&&o.draw(c))||[];Ls.push({...(p=>({x:p[0],y:p[1]}))(scr(c,620,520)),r:1250*z,i:1,col:'#ffd9a0'})});
  lights(c,o.amb||'#8f6070',Ls);lay(c,()=>{view(c,cx,cy,z);glow(c,620,480,360,'#ffc877',.5);if(o.em)o.em(c)})}
