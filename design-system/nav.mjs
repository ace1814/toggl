import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',headless:true});
const c=await b.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1});
await c.route(/cookiebot|googletagmanager|posthog|rudder|hubspot|facebook|linkedin|vector\.co|reddit/,r=>r.abort());
const g=await c.newPage();await g.goto('https://toggl.com/',{waitUntil:'domcontentloaded'});await g.waitForTimeout(2500);
for(const [i,t] of ['Product','Solutions','Resources'].entries()){const l=g.locator('.c-nav_link-inner',{hasText:t}).first();await l.hover();await l.click().catch(()=>{});await g.waitForTimeout(700);await g.screenshot({path:`shots/c/menu-${i}.png`,clip:{x:0,y:0,width:1600,height:760}});
 if(i===0)console.log(await g.evaluate(()=>{const o=[];const P=['display','gap','padding','backgroundColor','color','border','borderRadius','boxShadow','fontFamily','fontSize','fontWeight'];document.querySelectorAll('.c-nav_viewport,.c-nav_row-pane,.c-nav_row,.c-nav_pane-link_wrap,.c-nav_pane-link,.c-nav_pane-link_icon-wrap,.c-nav_pane-link_text-wrapper,.c-nav_card').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&o.length<14){const s=getComputedStyle(e);o.push(e.className.slice(0,40)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' '+P.map(p=>s[p]).join(' | ')+' "'+e.textContent.trim().slice(0,40)+'"')}});return o.join('\n')}));
 await g.mouse.move(800,900);await g.keyboard.press('Escape');await g.waitForTimeout(400)}
const s=g.locator('.n-problem_slider-item').first();console.log(await s.evaluate(e=>{const s=getComputedStyle(e);return [s.padding,s.gap,s.backgroundColor,s.color,s.borderRadius,e.offsetHeight,e.innerText].join('|')}));
await b.close();
