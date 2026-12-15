const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.argv[2],{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
const r=await p.evaluate(()=>{const m=document.querySelector('.body');const s=document.querySelector('.strip').getBoundingClientRect().bottom;const f=document.querySelector('.ftr').getBoundingClientRect().top;return {stripBottom:s,footerTop:f}});console.log(r);
await p.pdf({path:process.argv[3],preferCSSPageSize:true,printBackground:true});await b.close();})();
