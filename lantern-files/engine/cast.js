'use strict';
// Series cast. Wren is drawn once here and reused in every episode.
const WREN={coat:'#22a79c',coatD:'#167a74',coatL:'#45c9bb',inner:'#0f5654',skin:'#efbd95',skinD:'#d99a74',hair:'#4a2c22',boot:'#f0b544',bootD:'#c98d2a',leg:'#2d3453',hood:true};
const HARU={coat:'#e08a3c',coatD:'#b86724',coatL:'#f2aa62',inner:'#8f4d18',skin:'#e9b189',skinD:'#cf9068',hair:'#1f1c2a',boot:'#7c3f35',bootD:'#5b2b25',leg:'#3a4468',hood:false};

function eyes(c,x,y,o){const sp=o.sp??20,e=o.eye||'open',k='#231a26';for(const s of[-1,1]){const X=x+s*sp*(1-.18*Math.abs(o.turn||0)*(s*(o.turn||0)>0?1:0));
  if(e==='closed'||(o.blink||0)>.6){c.beginPath();c.arc(X,y-3,9,.15*Math.PI,.85*Math.PI);c.strokeStyle=k;c.lineWidth=4.5;c.lineCap='round';c.stroke()}
  else if(e==='squeeze'){line(c,[[X-9*s,y-7],[X+5*s,y],[X-9*s,y+7]],k,4.5)}
  else{const big=e==='wide'?1.28:1;if(e==='wide')el(c,X,y,12.5,14.5,'#fff');el(c,X+(o.gx||0)*4,y+(o.gy||0)*4,7.2*(e==='wide'?.95:1),10.4*(e==='wide'?.86:1),k);el(c,X+(o.gx||0)*4+2.6,y+(o.gy||0)*4-3.8,2.9,3.4,'#fff')}
  if(o.brow!=null){const b=o.brow;line(c,[[X-10,y-22-b*5*s],[X+10,y-22+b*5*s]],o.hair||k,5)}}}

// head only, origin = neck pivot, turn -1..1
function kidHead(c,S,o={}){const tn=o.turn??.8,fx=17*tn;c.save();c.rotate(o.tilt||0);
  if(S.hood){
    path(c,'M-64 -2C-104 -38 -100 -112 -60 -140C-46 -152 -40 -162 -48 -176C4 -170 74 -138 82 -62C86 -20 62 8 30 12C-4 18 -42 16 -64 -2Z',S.coat);
    path(c,'M-64 -2C-104 -38 -100 -112 -60 -140C-78 -92 -74 -36 -30 13C-44 12 -54 8 -64 -2Z',S.coatD);
    path(c,'M-46 -160C0 -154 54 -128 70 -74',null,S.coatL,5);if(!o.back){
    el(c,fx+2,-56,63,61,S.inner);
    el(c,fx+3,-53,55,53,S.skin);
    c.save();el(c,fx+3,-53,55,53);c.clip();
    path(c,`M${fx-60} -52C${fx-50} -70 ${fx-30} -76 ${fx-14} -82C${fx-6} -76 ${fx-8} -70 ${fx-2} -66C${fx+4} -78 ${fx+14} -82 ${fx+22} -84C${fx+24} -76 ${fx+30} -72 ${fx+36} -70C${fx+48} -64 ${fx+56} -56 ${fx+64} -44L${fx+70} -130L${fx-70} -130Z`,S.hair);
    el(c,fx-46,-18,34,26,rgba(S.skinD,.45));c.restore()}
  }else{
    el(c,0,-62,62,62,S.hair);
    if(o.back)el(c,0,-58,58,60,S.hair);else{
    el(c,-46+fx*.6,-50,11,14,S.skinD);el(c,46+fx*.35,-50,tn>.5?0:11,14,S.skinD);
    el(c,fx+1,-52,52,51,S.skin);c.save();el(c,fx+1,-52,54,53);c.clip();
    path(c,`M${fx-70} -46L${fx-46} -72L${fx-30} -64L${fx-14} -76L${fx+4} -66L${fx+20} -76L${fx+36} -66L${fx+50} -70L${fx+70} -46L${fx+70} -140L${fx-70} -140Z`,S.hair);c.restore();
    path(c,'M-20 -120L-6 -138L4 -121L20 -134L22 -114Z',S.hair)}
  }
  if(!o.back){const ex=fx*1.55+1,ey=-46;eyes(c,ex,ey,{...o,hair:S.hair});
    c.globalAlpha=.5;el(c,ex-31,ey+21,9.5,6,'#f08a7c');el(c,ex+31,ey+21,9.5,6,'#f08a7c');c.globalAlpha=1;
    const m=o.mouth||'smile',mx=ex+1,my=ey+25;const k='#6b2f2f';
    if(m==='smile')path(c,`M${mx-9} ${my}Q${mx} ${my+9} ${mx+9} ${my}`,null,k,4);
    else if(m==='flat')line(c,[[mx-8,my+3],[mx+8,my+2]],k,4);
    else if(m==='worry')path(c,`M${mx-9} ${my+6}Q${mx} ${my-3} ${mx+9} ${my+6}`,null,k,4);
    else if(m==='o'){el(c,mx,my+4,6.5,8,k)}
    else if(m==='talk'){el(c,mx,my+3,9,4+5*(o.open??.5),k)}
    else if(m==='yawn'){const q=o.open??1;el(c,mx,my+5,8+7*q,5+15*q,'#5b2329');c.save();el(c,mx,my+5,8+7*q,5+15*q);c.clip();el(c,mx,my+5+13*q,9,8,'#d9645f');c.restore()}}
  c.restore()}

function lantern(c,x,y,sw=0,o={}){c.save();c.translate(x,y);c.rotate(sw+(o.rot||0));const lit=o.lit??1,s=o.s||1;c.scale(s,s);
  line(c,[[0,0],[0,16]],'#2b2030',4);path(c,'M-15 24Q0 6 15 24',null,'#2b2030',4);
  el(c,0,62,33,39,lit?'#e8353f':'#7d2229');
  if(lit){const g=c.createRadialGradient(0,68,2,0,62,36);g.addColorStop(0,'rgba(255,236,170,.98)');g.addColorStop(.45,'rgba(255,150,80,.75)');g.addColorStop(1,'rgba(232,53,63,0)');el(c,0,62,33,39,g)}
  for(const k of[-22,-8,8,22]){c.beginPath();const w=33*Math.sqrt(1-(k/39)**2);c.ellipse(0,62+k,w,5,0,0,Math.PI);c.strokeStyle='rgba(110,16,30,.45)';c.lineWidth=2.6;c.stroke()}
  path(c,'M-18 24H18V32H-18Z','#2b2030');path(c,'M-16 95H16V102H-16Z','#2b2030');line(c,[[0,102],[0,118]],'#c93a3f',4);
  const p=scr(c,0,62);c.restore();return p}

// full kid puppet. origin = ground under hips. returns lantern screen position
function kid(c,S,o){c.save();c.translate(o.x,o.y);const s=o.s||1;c.scale(s*(o.flip?-1:1),s);let L=null;
  const ph=o.phase,st=o.stride??44,walk=ph!=null,sit=o.pose==='sit';
  const foot=k=>{if(o.feet)return o.feet[k];if(!walk)return[k?20:-18,0];const f=((ph+(k?.5:0))%1+1)%1;return f<.5?[st*(1-4*f),0]:[st*(-1+4*(f-.5)),-Math.sin((f-.5)*TAU)*26]};
  const bob=walk?-Math.abs(Math.sin(ph*TAU))*7:Math.sin((o.t||0)*2)*1.5;const drop=o.drop??(sit?72:0);
  c.translate(0,bob+drop);if(o.lean){c.rotate(o.lean)}
  const boot=(p,far)=>{c.save();c.translate(p[0],p[1]-bob-drop);c.rotate(sit?-1.25:(walk&&p[1]<-4?.25:0));path(c,'M-15 -46H15V-20C26 -18 34 -10 34 0H-16Z',far?S.bootD:S.boot);path(c,'M-16 -5H34V1H-16Z','#3a2a33');c.restore()};
  const leg=k=>{const f=foot(k),hip=[k?12:-10,-100];const ft=[f[0]+(sit?-34:0),f[1]-bob-drop-(sit?2:36)];const kn=ik(hip,ft,40,44,sit?-1:-1);if(o.lean){}limb(c,hip,kn,28,24,k?S.leg:mix(S.leg,'#000018',.25));limb(c,kn,ft,24,20,k?S.leg:mix(S.leg,'#000018',.25));boot(f,!k)};
  const arm=(sh,h,col,far)=>{const e=ik(sh,h,54,52,o.bend??1);limb(c,sh,e,34,30,col);limb(c,e,h,30,27,col);el(c,h[0]+ (h[0]-e[0])*.14,h[1]+(h[1]-e[1])*.14,13,13,far?S.skinD:S.skin)};
  const sw=walk?Math.sin(ph*TAU):0;
  const h2=o.hand2||[-24-sw*26,-138];
  if(!o.hand2front)arm([-26,-218],h2,S.coatD,true);
  if(!sit){leg(0);leg(1)}
  path(c,'M-34 -250C-58 -205 -84 -140 -86 -92Q0 -66 86 -92C82 -150 56 -210 34 -250Z',S.coat);
  c.save();c.clip(new Path2D('M-34 -250C-58 -205 -84 -140 -86 -92Q0 -66 86 -92C82 -150 56 -210 34 -250Z'));
  path(c,'M-90 -260L-34 -260C-50 -200 -54 -130 -40 -60L-100 -60Z',S.coatD);path(c,'M-90 -106Q0 -80 90 -106',null,S.coatL,5);
  if(S.hood){line(c,[[24,-240],[30,-80]],S.coatD,4);for(const y of[-205,-165,-125])el(c,20,y,6,6,'#f6e7c6')}else{for(const y of[-190,-150])path(c,`M-90 ${y}H90`,null,'rgba(255,240,210,.55)',12)}c.restore();
  if(sit){leg(0);leg(1)}
  c.save();c.translate(0,-246);kidHead(c,S,{turn:.8,...(o.head||{})});c.restore();
  if(S.hood)path(c,'M-46 -240Q0 -218 44 -240Q30 -262 0 -260Q-30 -262 -46 -240Z',S.coatD);
  if(o.hand2front)arm([-26,-218],h2,S.coatD,true);
  const h=o.hand||[62+sw*10,-190];
  if(o.lantern)L=lantern(c,h[0]+4,h[1]+6,(o.swing??Math.sin((o.t||0)*2.6)*.10)-(o.lean||0),{lit:o.lit});
  arm([16,-220],h,mix(S.coat,S.coatD,.25));
  if(o.hold)o.hold(c,h);
  c.restore();return L}

function gran(c,o){c.save();c.translate(o.x,o.y);const s=o.s||1;c.scale(s*(o.flip?-1:1),s);const t=o.t||0,b=Math.sin(t*1.7)*2;const R='#6b5590',RD='#4d3c6d',AP='#e9dcc3',SK='#e6b592';
  const arm=(sh,h,col)=>{const e=ik(sh,h,56,54,1);limb(c,sh,e,44,40,col);limb(c,e,h,40,46,col);el(c,h[0]+(h[0]-e[0])*.2,h[1]+(h[1]-e[1])*.2,13,13,SK)};
  if(o.bow){c.rotate(0)}
  el(c,-22,-4,26,9,'#8a5a3a');el(c,30,-4,26,9,'#8a5a3a');
  c.translate(0,b*.5);
  arm([-30,-205],o.hand2||[-30,-120],RD);
  path(c,'M-46 -232C-78 -170 -78 -70 -66 -12H70C78 -80 70 -170 46 -226Z',R);path(c,'M-46 -232C-78 -170 -78 -70 -66 -12H-30C-46 -90 -40 -170 -18 -236Z',RD);
  path(c,'M-14 -128H66C70 -90 70 -60 66 -30H-8C-16 -60 -18 -96 -14 -128Z',AP);path(c,'M-70 -142H62V-120H-72Z','#c9524d');
  path(c,'M-8 -238L18 -196L44 -234L36 -240L18 -214L2 -244Z','#f3ead6');
  c.save();c.translate(16,-236);c.rotate((o.tilt||0)+.06);
  el(c,-46,-84,24,22,'#d9d6de');el(c,-6,-54,56,56,'#ece9ee');line(c,[[-70,-96],[-26,-70]],'#c9524d',6);
  el(c,8,-48,47,46,SK);c.save();el(c,8,-48,47,46);c.clip();path(c,'M-50 -52C-30 -86 20 -92 60 -66V-120H-60Z','#ece9ee');c.restore();
  if(o.eye==='open'){eyes(c,18,-46,{sp:17,hair:'#b9b5c2',brow:o.brow??0,gx:o.gx,gy:o.gy})}else{for(const x of[2,35]){c.beginPath();c.arc(x,-42,8,1.15*Math.PI,1.85*Math.PI);c.strokeStyle='#3a2a33';c.lineWidth=4;c.lineCap='round';c.stroke()}line(c,[[-6,-60],[8,-63]],'#b9b5c2',4.5);line(c,[[28,-63],[42,-60]],'#b9b5c2',4.5)}
  line(c,[[-13,-34],[-20,-28]],'#c98f6e',3);line(c,[[50,-34],[56,-28]],'#c98f6e',3);c.globalAlpha=.45;el(c,-6,-28,10,6,'#ef8a7a');el(c,43,-28,9,6,'#ef8a7a');c.globalAlpha=1;
  if(o.mouth==='talk')el(c,19,-21,7,3+4*(o.open??.5),'#6b2f2f');else if(o.mouth==='flat')line(c,[[12,-21],[27,-21]],'#6b2f2f',4);else path(c,'M10 -23Q19 -14 28 -23',null,'#6b2f2f',4);
  c.restore();
  if(!o.noarm)arm([24,-205],o.hand||[70,-140],mix(R,RD,.3));
  if(o.hold)o.hold(c,o.hand||[70,-140]);
  c.restore()}

// Okuri-inu, side view facing right. shoulder ~230 units. eyes returned in screen space
const DOG={b:'#535d98',d:'#363e70',l:'#8790c2',m:'#8088b3'};
function tufts(c,pts,len,col,seed=1){const r=rng(seed);c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],an=Math.atan2(b[1]-a[1],b[0]-a[0]),n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/20));for(let k=0;k<n;k++){const u=(k+.75)/n,v=(k+1)/n,l=len*(.6+r()*.7);c.lineTo(lerp(a[0],b[0],u-.55/n)+Math.sin(an)*l*1-Math.cos(an)*l*.55,lerp(a[1],b[1],u-.55/n)-Math.cos(an)*l-Math.sin(an)*l*.55);c.lineTo(lerp(a[0],b[0],v),lerp(a[1],b[1],v))}}c.closePath();c.fill()}
function dog(c,o){c.save();c.translate(o.x,o.y);const s=o.s||1;c.scale(s*(o.flip?-1:1),s);if(o.rot)c.rotate(o.rot);const K=o.col||DOG,ph=o.phase,wk=ph!=null,lp=o.leap;
  const bob=wk?Math.sin(ph*TAU*2)*4:Math.sin((o.t||0)*1.8)*2;const st=52;
  const fp=(base,off,k)=>{if(lp)return k<2?[base+60+lp*46+(k?18:0),-150+(k?10:0)]:[base-60-lp*50-(k-2?20:0),-96+(k-2?8:0)];if(o.sit&&k>1)return[base+58+(k-2)*18,0];if(!wk)return[base+(k%2?18:-6),0];const f=((ph+off)%1+1)%1;return f<.6?[base+st*(1-f/.3),0]:[base+st*(-1+(f-.6)/.2),-Math.sin((f-.6)/.4*Math.PI)*30]};
  c.translate(0,bob);const hipY=o.sit?-92:-172;
  const fl=(k,off,col)=>{const p=fp(92,off,k),a=[88+(k?8:-4),-168],b=[p[0],p[1]-bob-10],e=ik(a,b,82,84,1);limb(c,a,e,58,34,col);limb(c,e,b,32,23,col);el(c,b[0]+9,b[1]+1,24,12,col);if(!lp)for(const q of[4,13,22])line(c,[[b[0]+q,b[1]+5],[b[0]+q+3,b[1]+10]],K.d,2.5)};
  const hl=(k,off,col)=>{const p=fp(-112,off,k),a=[-104+(k-2?8:-4),hipY],b=[p[0],p[1]-bob-10],e=ik(a,b,92,86,o.sit?-1:(lp?1:-1));limb(c,a,e,78,36,col);const h=[lerp(e[0],b[0],.45)-(o.sit?0:20),lerp(e[1],b[1],.45)];limb(c,e,h,36,25,col);limb(c,h,b,25,21,col);el(c,b[0]+9,b[1]+1,24,12,col)};
  // tail
  const tw=Math.sin((o.t||0)*1.3)*8;const T0=o.sit?[-140,-70]:[-140,-196];
  const tail=o.sit?[[-150,-60],[-196,-42],[-236,-18+tw]]:[[-142,-204],[-196,-196+tw*.4],[-246,-150+tw],[-268,-96+tw]];if(lp){tail[2]=[-256,-216];tail[3]=[-306,-226]}
  hl(2,.5,K.d);fl(0,.75,K.d);
  for(let i=0;i<tail.length-1;i++)limb(c,tail[i],tail[i+1],[44,58,44][i],[58,44,12][i],K.b);
  tufts(c,tail.map(p=>[p[0],p[1]-14]).reverse(),20,K.b,4);tufts(c,tail.map(p=>[p[0]+4,p[1]+16]),18,K.b,5);
  const sy=o.sit?62:0;
  // body
  path(c,o.sit?'M96 -246C40 -240 -60 -190 -128 -120C-168 -70 -166 -20 -120 -8L-30 -10C20 -40 60 -96 128 -118C160 -160 150 -230 96 -246Z':'M92 -240C40 -226 -40 -222 -104 -226C-150 -226 -168 -196 -156 -160C-148 -128 -112 -116 -84 -124C-30 -136 10 -110 62 -106C118 -104 152 -140 150 -186C148 -220 126 -246 92 -240Z',K.b);
  path(c,o.sit?'M-126 -14L-30 -10C10 -36 50 -88 120 -112C70 -110 0 -90 -60 -40Z':'M-120 -136C-90 -116 -60 -134 -30 -134C10 -118 60 -98 110 -118C70 -140 10 -150 -40 -150Z',K.d);
  if(!o.sit)tufts(c,[[-150,-206],[-104,-222],[-20,-220],[60,-226],[98,-240]],15,K.b,2);else tufts(c,[[-150,-100],[-90,-160],[0,-212],[90,-246]],15,K.b,2);
  hl(3,0,K.b);fl(1,.25,K.b);
  // neck + ruff
  const hx=o.hx??176,hy=(o.hy??-262)+(wk?Math.sin(ph*TAU*2+1)*4:0);limb(c,[98,-190],[hx-26,hy+8],116,78,K.b);
  tufts(c,[[46,-232],[90,-262],[hx-40,hy-32]],20,K.b,7);tufts(c,[[hx-4,hy+38],[150,-190],[126,-138],[92,-112]],30,K.l,8);
  // head
  c.save();c.translate(hx,hy);c.rotate(o.head||0);
  path(c,'M-30 -26L-34 -78L2 -38Z',K.d);path(c,'M-8 -30L4 -88L34 -30Z',K.b);path(c,'M2 -40L7 -70L22 -36Z',K.d);
  path(c,'M-42 14C-50 -22 -20 -46 16 -40C34 -36 44 -26 54 -16L104 -4C114 0 114 12 106 17L60 30C30 44 -30 46 -42 14Z',K.b);
  path(c,'M-36 26C-10 30 20 16 48 10L104 13C100 22 80 26 60 31C30 46 -22 46 -36 26Z',K.l);
  const jaw=o.jaw||0;if(jaw>0){path(c,`M36 24L98 ${18+jaw*10}L92 ${26+jaw*16}L30 40Z`,K.d)}
  el(c,106,1,9,7,'#12142a');line(c,[[50,18],[98,14]],K.d,3);
  const E=[scr(c,32,-12)];
  if(!o.noeye){path(c,'M20 -10Q32 -24 46 -10Q32 -4 20 -10Z',o.eye||'#ffd23f');el(c,33,-12,3,6,'#1a1530')}
  c.restore();c.restore();return E}
// Okuri-inu head seen from the front. origin = between eyes
function dogFront(c,o){c.save();c.translate(o.x,o.y);const s=o.s||1;c.scale(s,s);c.rotate(o.rot||0);const K=o.col||DOG;const a=o.bodyA??1;c.globalAlpha=a;
  if(o.body){path(c,'M-150 60C-210 180 -190 420 -150 520H150C190 420 210 180 150 60Z',K.d);for(const q of[-1,1]){limb(c,[q*84,240],[q*76,o.legs||620],96,58,K.d);el(c,q*76,(o.legs||620)+6,46,22,K.d)}}
  for(const q of[-1,1]){c.save();c.scale(q,1);tufts(c,[[70,170],[128,90],[134,0],[100,-60]].reverse(),44,K.d,11);path(c,'M28 -70L84 -190L118 -40Z',K.b);path(c,'M50 -74L84 -158L102 -52Z',K.d);c.restore()}
  tufts(c,[[-128,60],[-60,170],[0,214],[60,170],[128,60]].reverse(),46,K.d,12);
  path(c,'M0 -92C70 -96 126 -50 124 14C122 60 84 84 60 128C44 162 20 176 0 176C-20 176 -44 162 -60 128C-84 84 -122 60 -124 14C-126 -50 -70 -96 0 -92Z',K.b);
  path(c,'M0 -20C22 20 48 60 50 112C44 156 20 174 0 174C-20 174 -44 156 -50 112C-48 60 -22 20 0 -20Z',K.l);
  path(c,'M-26 96C-20 84 20 84 26 96C24 114 8 122 0 122C-8 122 -24 114 -26 96Z','#12142a');line(c,[[0,122],[0,140]],'#12142a',5);path(c,'M-30 148Q-14 152 0 140Q14 152 30 148',null,'#12142a',5);
  c.globalAlpha=1;const op=o.open??1;const E=[];for(const q of[-1,1]){c.save();c.translate(q*56,0);c.scale(q,1);path(c,`M-26 ${8*op}Q-2 ${-26*op} 30 ${-10*op}Q14 ${18*op} -26 ${8*op}Z`,o.eye||'#ffd23f');if(op>.3)el(c,1+(o.gx||0)*6*q,-2+(o.gy||0)*5,5,11*op,'#1a1530');E.push(scr(c,0,-2));c.restore()}
  c.restore();return E}

// the second creature. limbs jointed like bamboo so it can hide in the grove. u = 0 hidden .. 1 unfolded
const TALL={a:'#8fa07a',b:'#66785a',d:'#3f4d3f',n:'#b9bda9'};
function stalk(c,a,b,w,col,dk,segs=3){limb(c,a,b,w,w*.86,col);const an=Math.atan2(b[1]-a[1],b[0]-a[0]);for(let i=0;i<=segs;i++){const u=i/segs,x=lerp(a[0],b[0],u),y=lerp(a[1],b[1],u);const nx=-Math.sin(an),ny=Math.cos(an),k=w*.62;line(c,[[x+nx*k,y+ny*k],[x-nx*k,y-ny*k]],dk,w*.16)}}
function tall(c,o){c.save();c.translate(o.x,o.y);const s=o.s||1;c.scale(s*(o.flip?-1:1),s);const K=o.col||TALL,u=o.u??1,t=o.t||0;
  const hipY=-560,ph=o.phase;const F=k=>{if(ph==null)return[k?46:-50,0];const f=((ph+(k?.5:0))%1+1)%1;return f<.6?[lerp(90,-90,f/.6),0]:[lerp(-90,90,(f-.6)/.4),-Math.sin((f-.6)/.4*Math.PI)*60]};
  if(o.legsOnly){for(const k of[0,1]){const f=F(k);stalk(c,[f[0]*.25+(k?70:-70),-1500],[f[0]+(k?20:-20),f[1]],36,k?K.a:K.b,K.d,9)}c.restore();return}
  const hip=[0,hipY];
  const legs=[0,1].map(k=>{const f=F(k);const kn=ik([k?14:-14,hipY],f,310,300,k?1:-1);const st=k?50:-54;return[[lerp(st,k?14:-14,u),hipY],[lerp(st,kn[0],u),lerp(-280,kn[1],u)],[lerp(st,f[0],u),f[1]]]});
  const up=u;const sh=[lerp(0,70,up),lerp(-600,-900,sm(0,.8,up))],nk=[sh[0]+lerp(0,66,sm(.3,1,up)),sh[1]-lerp(0,30,up)+Math.sin(t*1.1)*5];
  if(u>.02){for(const k of[0,1]){const a0=[sh[0]+(k?18:-18),sh[1]+14];const H=o.hands?o.hands[k]:[sh[0]+(k?170:70)*sm(.25,1,up)+Math.sin(t*.9+k)*10,lerp(sh[1]+200,-330+k*60,sm(.2,1,up))];const e=ik(a0,H,270,290,k?-1:-1);if(k===0||1){stalk(c,a0,e,26,k?K.a:K.b,K.d,2);stalk(c,e,H,22,k?K.a:K.b,K.d,3);const an=Math.atan2(H[1]-e[1],H[0]-e[0]);for(let q=0;q<4;q++){const aa=an+(q-1.5)*.24,m=[H[0]+Math.cos(aa)*44,H[1]+Math.sin(aa)*44],n=[m[0]+Math.cos(aa*1.0+.12)*78,m[1]+Math.sin(aa+.12)*78];limb(c,H,m,11,8,k?K.a:K.b);limb(c,m,n,9,2,K.n)}}}
    stalk(c,hip,sh,44,K.b,K.d,4)}
  stalk(c,legs[0][0],legs[0][1],34,K.b,K.d,3);stalk(c,legs[0][1],legs[0][2],30,K.b,K.d,3);
  stalk(c,legs[1][0],legs[1][1],34,K.a,K.d,3);stalk(c,legs[1][1],legs[1][2],30,K.a,K.d,3);
  if(u>.35){c.save();c.translate(nk[0],nk[1]);c.rotate(lerp(-1.2,o.headA??.25,sm(.4,1,u)));stalk(c,[-60,24],[0,0],24,K.b,K.d,1);path(c,'M-34 -78C-10 -92 40 -90 58 -72L46 62C30 76 -14 76 -28 62Z',K.a);path(c,'M-34 -78C-20 -40 -20 20 -28 62L-8 70C-6 20 -10 -50 -14 -86Z',K.b);el(c,14,-6,24,46,'#0b0d16',-.06);el(c,14,-6,24,46,'rgba(0,0,0,0)');line(c,[[-34,-78],[58,-72]],K.d,7);c.restore()}
  c.restore()}
