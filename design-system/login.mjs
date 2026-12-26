import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',headless:true});const g=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await g.route(/cookiebot/,r=>r.abort());await g.goto('https://accounts.toggl.com/focus/login/',{waitUntil:'domcontentloaded'});await g.waitForTimeout(3000);
console.log(await g.evaluate(()=>[...document.querySelectorAll('form input, form label, main input, main label')].filter(e=>e.offsetWidth).slice(0,6).map(e=>{const s=getComputedStyle(e);return [e.tagName,e.type||e.textContent.slice(0,20),e.offsetWidth+'x'+e.offsetHeight,s.fontSize,s.fontWeight,s.color,s.borderColor,s.borderRadius,s.padding].join(' | ')}).join('\n')));await b.close();
