const {chromium}=require('playwright'); const {spawn}=require('child_process');
const [,,startF,endF,out]=process.argv; const FPS=24;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}}); p.on('pageerror',e=>console.log('err:',e.message));
await p.goto('http://127.0.0.1:8765/video.html',{timeout:180000}); await p.waitForFunction('window.__ready',null,{timeout:300000});
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',out]);
const t0=Date.now();
for(let f=+startF; f<+endF; f++){ await p.evaluate(t=>renderAt(t), f/FPS); const buf=await p.screenshot({type:'jpeg',quality:93});
  if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
  if(f%240===0) console.log(out, f, ((Date.now()-t0)/1000).toFixed(0)+'s'); }
ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); console.log('done',out);})();
