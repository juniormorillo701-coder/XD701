const {chromium}=require('playwright');
const [,,page,out,...times]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:720,height:1280}}); p.on('pageerror',e=>console.log('err:',e.message)); p.on('console',m=>{if(m.type()==='error')console.log('console:',m.text())});
await p.goto(`http://127.0.0.1:8765/relatos/${page}?w=720&h=1280&pr=1`,{timeout:180000}); await p.waitForFunction('window.__ready',null,{timeout:300000});
for(const [i,t] of times.entries()){ const t0=Date.now(); await p.evaluate(t=>renderAt(t),+t); await p.screenshot({path:`${out}_${i}.png`}); console.log(t, Date.now()-t0,'ms'); }
await b.close();})();
