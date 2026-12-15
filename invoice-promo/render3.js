const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.argv[2],{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
console.log(await p.evaluate(()=>{const b=document.querySelector('.body');return {scroll:b.scrollHeight,client:b.clientHeight,legalBottom:document.querySelector('.legal').getBoundingClientRect().bottom,promoTop:document.querySelector('.promo').getBoundingClientRect().top}}));
await p.pdf({path:process.argv[3],preferCSSPageSize:true,printBackground:true});await b.close();})();
