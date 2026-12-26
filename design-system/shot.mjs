import { chromium } from 'playwright-core';
export const BRAVE='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const [,, w='1440', ...pages]=process.argv;
const b=await chromium.launch({executablePath:BRAVE,headless:true});
const c=await b.newContext({viewport:{width:+w,height:900}});
await c.route(/cookiebot|googletagmanager|posthog|rudder|hubspot|hs-|facebook|linkedin|vector\.co|reddit|demandbase|vimeo/,r=>r.abort());
for(const p of pages){const g=await c.newPage();
 try{await g.goto('https://toggl.com/'+(p==='home'?'':p),{waitUntil:'domcontentloaded',timeout:45000});await g.waitForTimeout(2500);
 const h=await g.evaluate(()=>document.documentElement.scrollHeight);
 for(let y=0;y<h;y+=500){await g.evaluate(y=>scrollTo(0,y),y);await g.waitForTimeout(140)}
 const n=p.replace(/\//g,'_');let i=0;
 for(let y=0;y<h;y+=900){await g.evaluate(y=>scrollTo(0,y),y);await g.waitForTimeout(350);await g.screenshot({path:`shots/${n}-${w}-${String(i++).padStart(2,'0')}.png`})}
 console.log(n,h,i)}catch(e){console.log(p,'ERR',e.message.slice(0,150))} await g.close()}
await b.close();
