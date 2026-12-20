// इस्तेमाल: node render.js  → ../ में PNG बनाता है
const { chromium } = require('playwright'); const path=require('path');
const jobs=[['mark',1024,1024,true,'rhythmnest-logo.png'],['profile',1080,1080,false,'rhythmnest-profile.png'],
 ['cover',1640,624,false,'rhythmnest-facebook-cover.png'],['yt',2560,1440,false,'rhythmnest-youtube-banner.png'],
 ['post',1080,1080,false,'rhythmnest-intro-post.png']];
(async()=>{const b=await chromium.launch();
 for(const [a,w,h,t,out] of jobs){const p=await b.newPage({viewport:{width:w,height:h}});
  await p.goto('file://'+path.join(__dirname,'brand.html')+`?a=${a}&w=${w}&h=${h}`);
  await p.waitForSelector('body[data-ready]');await p.waitForTimeout(300);
  await p.screenshot({path:path.join(__dirname,'..',out),omitBackground:t});console.log(out);await p.close();}
 await b.close();})();
