const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1024,height:1024}});
p.on('console',m=>console.log('console:',m.text())); p.on('pageerror',e=>console.log('err:',e.message));
await p.goto('http://127.0.0.1:8765/'+(process.argv[3]||'index.html')+'',{timeout:180000,waitUntil:'commit'}); await p.waitForFunction('window.__done',null,{timeout:300000});
await p.screenshot({path:process.argv[2]}); await b.close();})();
