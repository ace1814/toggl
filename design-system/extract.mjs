import { chromium } from 'playwright-core'; import fs from 'fs';
const BRAVE='/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const [,,page,...sels]=process.argv; // sel format name=css[@index]
const b=await chromium.launch({executablePath:BRAVE,headless:true});
const c=await b.newContext({viewport:{width:1600,height:1000}});
await c.route(/cookiebot|googletagmanager|posthog|rudder|hubspot|hs-|facebook|linkedin|vector\.co|reddit|demandbase|vimeo/,r=>r.abort());
const g=await c.newPage(); await g.goto(page.startsWith('http')?page:'https://toggl.com/'+(page==='home'?'':page),{waitUntil:'domcontentloaded'}); await g.waitForTimeout(2500);
const h=await g.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<h;y+=600){await g.evaluate(y=>scrollTo(0,y),y);await g.waitForTimeout(80)}
const dump=(root)=>{const K={d:'display',fd:'flexDirection',ai:'alignItems',jc:'justifyContent',gap:'gap',p:'padding',m:'margin',bg:'backgroundColor',bi:'backgroundImage',c:'color',b:'border',r:'borderRadius',sh:'boxShadow',f:'fontFamily',fs:'fontSize',fw:'fontWeight',lh:'lineHeight',ls:'letterSpacing',tt:'textTransform',op:'opacity',tf:'transform',bf:'backdropFilter',tr:'transition'};
 const skip={d:['block','inline'],fd:['row'],ai:['normal'],jc:['normal'],gap:['normal'],p:['0px'],m:['0px'],bg:['rgba(0, 0, 0, 0)'],bi:['none'],r:['0px'],sh:['none'],ls:['normal'],tt:['none'],op:['1'],tf:['none'],bf:['none'],tr:['all','all 0s ease 0s','all']};
 const out=[];const walk=(e,d,par)=>{if(d>6||out.length>34)return;const s=getComputedStyle(e);if(s.display==='none')return;const r=e.getBoundingClientRect();const o=[];
 for(const k in K){const v=s[K[k]];if(k==='b'){if(/^0px|none/.test(v))continue}if((skip[k]||[]).includes(v))continue;if(['c','f','fs','fw','lh','ls'].includes(k)&&par&&par[K[k]]===v)continue;o.push(k+':'+String(v).replace(/, Arial, sans-serif/,'').slice(0,90))}
 const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').slice(0,60);
 out.push(' '.repeat(d)+e.tagName.toLowerCase()+'.'+[...e.classList].filter(c=>!c.startsWith('w-var')).slice(0,2).join('.')+` ${Math.round(r.width)}x${Math.round(r.height)} `+o.join('; ')+(t?` "${t}"`:''));
 if(e.tagName==='svg')return;[...e.children].forEach(k=>walk(k,d+1,s))};walk(root,0,null);return out.join('\n')};
let txt='';
for(const s of sels){const i=s.indexOf('=');const name=s.slice(0,i);let [css,ix]=s.slice(i+1).split('@');const l=g.locator(css).nth(+(ix||0));
 try{await l.scrollIntoViewIfNeeded({timeout:1200});await g.waitForTimeout(300);
 txt+=`\n### ${name}  (${css})\n`+await l.evaluate(dump);
 await l.screenshot({path:`shots/c/${name}.png`,timeout:5000}).catch(()=>{});
 if(/btn|link|tab|card/.test(name)){await l.hover({timeout:2000,force:true}).catch(()=>{});await g.waitForTimeout(450);const hv=await l.evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.color,s.borderColor,s.boxShadow,s.transform].join(' | ')});txt+='\nHOVER '+hv;await g.mouse.move(2,500)}
 }catch(e){txt+=`\n### ${name} FAIL ${e.message.slice(0,80)}`}}
fs.writeFileSync(`specs/${process.env.OUT||'x'}.txt`,txt);console.log(page,txt.length); await b.close();
