// python3 test/run_js.py test/reach.js : is there a way on foot to each landmark? (it feels its way toward the goal; "NOT REACHED" with fewer than 90000 cells means there is no way at all)
(()=>{ ALRGAR.set({hour:15}); ALRGAR.frame(0.3,2); const out=[]; const cs=0.4;
 const reach=(name,a,b,max=60)=>{ if(!a||!b||a.some(v=>!isFinite(v))||b.some(v=>!isFinite(v))) { out.push(name+': no coordinates'); return; } let lo=1e9; const key=(i,j,l)=>i+','+j+','+l, start=[0,0,a[2]!==undefined?a[2]:groundHeight(a[0],a[1])], B=[], put=(q,d)=>{const h=Math.floor(d/cs);(B[h]=B[h]||[]).push(q);if(h<lo)lo=h;}, S=new Set([key(0,0,Math.round(start[2]))]); let n=0,best=1e9,bp=null; const v=new THREE.Vector3(); put(start,Math.hypot(a[0]-b[0],a[1]-b[1])); while(n<90000){ while(lo<B.length&&!(B[lo]&&B[lo].length))lo++; if(lo>=B.length)break; const [i,j,y]=B[lo].pop(); n++;   /* always the open cell nearest the goal */
  const x=a[0]+i*cs,z=a[1]+j*cs,d=Math.hypot(x-b[0],z-b[1]); if(d<best){best=d;bp=[x,z,y];} if(d<0.7&&(b[2]===undefined||Math.abs(y-b[2])<1.2)){ out.push(name+': reached, y '+y.toFixed(2)+' after '+n+' cells'); return; } for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=a[0]+(i+di)*cs,Z=a[1]+(j+dj)*cs; if(Math.hypot(X-a[0],Z-a[1])>max) continue; v.set(X,y+1.65,Z); collide(v); if(Math.hypot(v.x-X,v.z-Z)>0.22) continue; const g=groundHeight(X,Z,y), drop=y-g; if(drop>1.25||(drop>0.45&&g<WORLD.waterLevel+0.15)||g<WORLD.waterLevel-0.3) continue; const k=key(i+di,j+dj,Math.round(g)); if(S.has(k)) continue; S.add(k); put([i+di,j+dj,g],Math.hypot(X-b[0],Z-b[1])); } } out.push(name+': NOT REACHED, nearest '+best.toFixed(1)+' m at '+(bp||[]).map(q=>q.toFixed(1))+' ('+n+' cells)'); };
 const P=(F,x,z)=>{const p=F.P(x,0,z);return [p.x,p.z];};
 reach('diner counter',P(DINER.F,2,12),P(DINER.F,-4,-1.6));
 reach('motel office',P(MOTEL.F,-10,-15),P(MOTEL.F,-19.2,-29.0),80);
 reach('room 9',P(MOTEL.F,-10,-15),P(MOTEL.R9.F,0.5,-2),110);
 reach('mill floor',(()=>{const r=nearestRoad(150,MILL.pos.z); let best=null; for(const q of ROADS.find(r=>r.spec.id==='front').S) if(!best||Math.abs(q.z-MILL.pos.z)<Math.abs(best.z-MILL.pos.z)) best=q; return [best.x,best.z];})(),[MILL.pos.x+2,MILL.pos.z],90);
 reach('burner',[MILL.pos.x+2,MILL.pos.z,MILL.inside.y],[MILL.burner.x,MILL.burner.z+9.6],90);
 reach('cannery deck end',[205,-22],[290,-8],110);
 reach('pier end',[160,118],[274,118],130);
 reach('tomb door',P(CEMETERY.F,0,30),P(CEMETERY.F,0,-13.6));
 reach('Molly',P(CEMETERY.F,0,20),P(CEMETERY.F,4.1,-10.6));
 reach('ferry apron',[206,-500],[228,-534],70);
 const SP=(t)=>{const S=ROADS.find(r=>r.spec.id==='gus').S,q=S.find(o=>o.s>=t)||S[S.length-1];return [q.x,q.z];};
 reach('spur gate',SP(3),SP(40),60); reach('past the fallen fir',SP(78),SP(112),60); for (const [a,b] of [[112,150],[150,192],[192,236]]) reach('spur '+a+' to '+b+' m',SP(a),SP(b),60);
 reach('cabin stove',SP(236),P(CABIN.F,0.4,1.6),60); reach('cabin sink',P(CABIN.F,0.4,1.6),P(CABIN.F,0.6,-3.4),20); reach('outhouse',SP(236),P(CABIN.F,9.0,2.0),60);
 return out.join('\n'); })()
