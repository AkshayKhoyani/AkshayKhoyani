const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.cwd()+'/overlay.html',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
const h=await p.evaluate(()=>document.querySelector('.wrap').getBoundingClientRect().bottom);console.log('bottom px',h);
await p.pdf({path:'overlay.pdf',width:'210mm',height:'297mm',printBackground:true,omitBackground:true,pageRanges:'1'});await b.close();})();
