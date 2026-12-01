const {chromium}=require('playwright');
(async()=>{const [,,html,out,w,h,hash,fps,dur]=process.argv;const b=await chromium.launch();
const p=await b.newPage({viewport:{width:+w,height:+h}});await p.goto('file://'+html+(hash||''));
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
await p.evaluate(()=>document.getAnimations().forEach(a=>a.pause()));
const n=Math.round(+fps*+dur);for(let i=0;i<n;i++){const t=i*1000/+fps;
await p.evaluate(t=>document.getAnimations().forEach(a=>{a.currentTime=t}),t);
await p.screenshot({path:`${out}/f${String(i).padStart(4,'0')}.png`});}
await b.close();})();
