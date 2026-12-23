// node still.js outdir t1 t2 ...   ("mid" = the middle of every shot)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const [out,...a]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.text()));
await p.goto('file://'+path.join(__dirname,'engine/index.html'));await p.evaluate(()=>window.READY);
const L=a[0]==='mid'?await p.evaluate(f=>S.map(s=>s.a+(s.b-s.a)*f),+(a[1]||.5)):a.map(Number);
for(const t of L){const r=await p.evaluate(t=>{const n=performance.now();try{render(t)}catch(e){return 'ERR '+e.stack.slice(0,300)}const d=CV.toDataURL('image/jpeg',.93);return[d,performance.now()-n]},t);if(typeof r==='string'){console.log(t,r);continue}fs.writeFileSync(`${out}/${t.toFixed(2).padStart(6,'0')}.jpg`,Buffer.from(r[0].split(',')[1],'base64'));process.stdout.write(`${t.toFixed(1)}:${r[1].toFixed(0)}ms `)}console.log();await b.close()})()
