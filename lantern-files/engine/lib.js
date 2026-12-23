'use strict';
// The Lantern Files - shared drawing helpers. Everything is a pure function of time.
const W=1080,H=1920,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const eo=t=>1-Math.pow(1-clamp(t),3);
const ei=t=>Math.pow(clamp(t),3);
const back=t=>{t=clamp(t);const k=1.70158;return 1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2)};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h1=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const n1=(x,s=0)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(h1(i+s*57),h1(i+1+s*57),u)*2-1};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],clamp(t))).toString(16).padStart(2,'0')).join('')};
const rgba=(h,a)=>{const v=hex(h);return`rgba(${v[0]},${v[1]},${v[2]},${a})`};

function mk(w,h){const k=document.createElement('canvas');k.width=w;k.height=h;return k}
const cache={};
function art(key,w,h,fn){if(!cache[key]){const k=mk(w,h);fn(k.getContext('2d'),w,h);cache[key]=k}return cache[key]}

function vgrad(c,y0,y1,stops){const g=c.createLinearGradient(0,y0,0,y1);stops.forEach(([p,k])=>g.addColorStop(p,k));return g}
function fillAll(c,style){c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=style;c.fillRect(0,0,W,H);c.restore()}
function poly(c,p,fill){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();if(fill){c.fillStyle=fill;c.fill()}}
function el(c,x,y,rx,ry,fill,rot=0){c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.abs(ry),rot,0,TAU);if(fill){c.fillStyle=fill;c.fill()}}
function path(c,d,fill,stroke,lw){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||4;c.lineCap='round';c.lineJoin='round';c.stroke(p)}return p}
function line(c,pts,col,lw){c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.stroke()}
// tapered limb segment
function limb(c,a,b,w1,w2,col){const an=Math.atan2(b[1]-a[1],b[0]-a[0]);c.fillStyle=col;c.beginPath();
  c.arc(a[0],a[1],w1/2,an+Math.PI/2,an-Math.PI/2);c.arc(b[0],b[1],w2/2,an-Math.PI/2,an+Math.PI/2);c.closePath();c.fill()}
function ik(a,b,l1,l2,bend){let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-3;const D=clamp(d,Math.abs(l1-l2)+.5,l1+l2-.5);
  const k=Math.acos(clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1)),an=Math.atan2(dy,dx)+k*bend;return[a[0]+Math.cos(an)*l1,a[1]+Math.sin(an)*l1]}
function glow(c,x,y,r,col,a=1,mode='lighter'){if(a<=0||r<=0)return;c.save();c.globalCompositeOperation=mode;c.globalAlpha=clamp(a);const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,rgba(col,1));g.addColorStop(.25,rgba(col,.5));g.addColorStop(.6,rgba(col,.13));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
const scr=(c,x,y)=>{const m=c.getTransform();return[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f,Math.hypot(m.a,m.b)]};
// place a layer: camera looks at (x,y) in layer space with zoom z
function view(c,x,y,z=1,rot=0){c.translate(W/2,H/2);c.rotate(rot);c.scale(z,z);c.translate(-x,-y)}
function lay(c,fn){c.save();fn();c.restore()}

// multiply light map: ambient colour plus soft lamps, in screen space
const LM=mk(270,480),LC=LM.getContext('2d');
function lights(c,ambient,list){LC.globalCompositeOperation='source-over';LC.globalAlpha=1;
  if(Array.isArray(ambient)){const g=LC.createLinearGradient(0,0,0,480);ambient.forEach(([p,k])=>g.addColorStop(p,k));LC.fillStyle=g}else LC.fillStyle=ambient;
  LC.fillRect(0,0,270,480);LC.globalCompositeOperation='lighter';
  for(const l of list){if(!l||l.i<=0)continue;const x=l.x/4,y=l.y/4,r=l.r/4;const g=LC.createRadialGradient(x,y,0,x,y,r);const k=l.col||'#ffc27a';
    g.addColorStop(0,rgba(k,clamp(l.i)));g.addColorStop(.3,rgba(k,clamp(l.i)*.62));g.addColorStop(.65,rgba(k,clamp(l.i)*.18));g.addColorStop(1,rgba(k,0));LC.fillStyle=g;LC.fillRect(x-r,y-r,2*r,2*r)}
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(LM,0,0,W,H);c.restore()}

const GR=[];function grainInit(){for(let k=0;k<6;k++){const g=mk(540,960),x=g.getContext('2d'),d=x.createImageData(540,960),r=rng(k+91);for(let i=0;i<d.data.length;i+=4){const v=128+(r()+r()-1)*90;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);GR.push(g)}}
function post(c,t,o={}){c.save();c.setTransform(1,0,0,1,0,0);
  const v=o.vig??.55;if(v>0){const g=c.createRadialGradient(W/2,H*.46,H*.30,W/2,H*.5,H*.66);g.addColorStop(0,'rgba(5,6,20,0)');g.addColorStop(1,`rgba(5,6,20,${v})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
  c.globalCompositeOperation='overlay';c.globalAlpha=o.grain??.13;c.drawImage(GR[Math.floor(t*12)%6],0,0,W,H);c.restore()}

// ripples that show where a step landed. pts = seconds since the step
function ripple(c,x,y,age,col,s=1,a=1){if(age<0||age>1.5)return;c.save();for(let k=0;k<3;k++){const u=(age-k*.13)/1.15;if(u<=0||u>=1)continue;c.globalAlpha=a*(1-u)*(1-u)*(1-k*.25);c.strokeStyle=col;c.lineWidth=(7-5*u)*s;c.beginPath();c.ellipse(x,y,(20+eo(u)*120)*s,(6+eo(u)*34)*s,0,0,TAU);c.stroke()}c.restore()}
function mist(c,t,y,h,col,a,seed=0,sp=20){c.save();for(let i=0;i<7;i++){const x=((h1(i+seed*9)*1700+t*sp*(.6+h1(i+3+seed)))%1900)-400,yy=y+(h1(i*3.1+seed)-.5)*h;const rx=380+h1(i*7+seed)*260,ry=h*(.35+.3*h1(i*5+seed));
  c.save();c.translate(x,yy);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(-rx,-rx,2*rx,2*rx);c.restore()}c.restore()}
