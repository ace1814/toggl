// Clicks through the story like a person would. Run: node tests/walk.mjs [width] [light|dark]
import { createRequire } from "module";
const { chromium } = createRequire(new URL("../design-system/package.json", import.meta.url))("playwright-core");
const W = +(process.argv[2] || 1440), theme = process.argv[3] || "light", root = new URL("..", import.meta.url).pathname, site = process.env.SITE || "file://" + root + "prototype/index.html";
const b = await chromium.launch({ executablePath: "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", headless: true });
const p = await b.newPage({ viewport: { width: W, height: W < 800 ? 840 : 900 }, colorScheme: theme });
p.setDefaultTimeout(4000); p.setDefaultNavigationTimeout(20000);
const errs = [], out = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
const click = (q) => p.locator(q).first().click(), A = (a, v) => `[data-a="${a}"]` + (v === undefined ? "" : `[data-v="${v}"]`);
const check = (n, ok) => out.push(`${ok ? "ok  " : "FAIL"} ${n}`), has = async (t) => (await p.locator("body").innerText()).includes(t);
const shot = async (n) => {
  await p.waitForTimeout(120); await p.screenshot({ path: `${root}tests/shots/${W}-${theme}-${n}.png` });
  const wide = await p.evaluate(() => [...document.querySelectorAll(".x-main,.c-wrap,.ta-sheet__body,body")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className + " " + e.scrollWidth + ">" + e.clientWidth));
  if (wide.length) out.push(`FAIL sideways scroll on ${n}: ${wide}`);
};
const next = () => click(".g-next");
try {
  await p.goto(site); await p.waitForTimeout(500); await shot("01-projects");
  await click(A("dialog", "project")); await shot("02-new"); await click('.x-dialog [type=submit]'); check("opens on Settings", await has("No extra work yet") && await has("No expenses yet")); check("only Toggl's four tabs", (await p.locator(".x-tabs a").count()) === 4);
  await click(A("billedit")); await shot("03-billing"); await click(A("billsave")); check("fixed fee", (await has("2,000 USD")) && (await has("Fee remaining"))); await click(A("msadd")); await shot("03b-milestone"); await click(A("msfill")); check("milestones split the fee", (await has("The whole $2,000 fee is on a milestone")) && (await has("0 of 2 used"))); await shot("04-saved");
  await click(A("tab", "tasks")); await shot("05a-tasks"); await click(A("mstasks")); await shot("05-tasks"); check("step 1 done", await has("Next step"));
  await next(); await click(A("clientpage")); await shot("06-page"); await click(A("dialog", "share")); await shot("07-share"); await click('.x-dialog [type=submit]');
  await click(A("view", "maya")); await shot("08-maya"); await click(A("cl-right")); check("Maya confirmed", await has("You confirmed this"));
  await next(); await shot("09-timer"); await click(A("tview", "list")); await shot("09b-list"); 
  await p.evaluate(() => 0); if (W < 940) await click(".x-burger"); await click(".x-side " + A("go", "projects")); await shot("10-projects"); await click(A("open", "cafe")); await shot("11-warning");
  check("warning", await has("You have about 9 hours of work left and 6 hours free"));
  await click('[data-v="move|build"]'); await p.fill("#dg-due", "2027-02-10"); await click(A("dgtell")); await shot("12-move"); await click('.x-dialog [type=submit]'); check("warning gone", !(await has("free before then")));
  await click(A("tab", "timeline")); await shot("13-timeline");
  await next(); await shot("14-draft"); check("menu counts it", (await p.locator(".x-side " + A("go", "extra") + " .ta-count").innerText().catch(() => p.evaluate(() => String(needsYou().length)))) === "1"); await click(A("sort", "mail"));
  const it = await p.evaluate(() => [...document.querySelectorAll('[data-a="kind"]')].map((e) => e.dataset.v));
  await click(A("kind", it[0])); await click(A("kind", it[2])); await click(A("kind", it[5]));
  const id = it[5].split("|")[0]; await p.locator("#h-" + id).pressSequentially("5"); await p.locator("#d-" + id).pressSequentially("10"); check("total 225", await has("$225")); await shot("15-sort");
  await click(A("tomsg")); await shot("16-message"); check("rounds text", (await p.locator("#r-msg").inputValue()).includes("your second round of changes on Build")); await click(A("send")); await shot("17-sent");
  await next(); await shot("18-maya-request"); await click(A("cl", id + "|ask")); await p.fill("#cl-q", "Can it email me each booking?"); await click(".c-form [type=submit]"); check("question shown", await has("Can it email me"));
  await click(A("cl", id + "|approve")); await click(".c-form [type=submit]"); check("name needed", await has("Type your name first")); await p.fill("#cl-name", "Maya"); await shot("19-approve"); await click(".c-form [type=submit]"); await shot("20-approved"); check("approved", await has("Approved by Maya"));
  await next(); await shot("21-toast"); check("toast", await has("Maya approved $225")); await click(".x-toast " + A("startitem")); await p.waitForTimeout(1200); await shot("22-running"); check("timer runs", /0:00:0[1-9]/.test(await p.locator(".x-timer time").innerText())); check("step 6 done", await has("Next step"));
  await next(); await shot("23-extra"); await click(A("newreq")); await click(A("split")); await shot("24-split");
  const g = await p.evaluate(() => document.querySelector('[data-a="kind"]').dataset.v.split("|")[0]); await p.fill("#i-" + g, "Photo swap"); await click(A("kind", g + "|extra")); await click(A("out", g + "|gift")); await p.fill("#h-" + g, "2"); await shot("25-gift"); check("gift worth", await has("Worth $100")); await click(A("tomsg")); await click(A("send")); check("step 7 done", await has("Next step"));
  await click(A("view", "maya")); await shot("26-maya-gift");
  await next(); await shot("27-invoices"); await click(A("tab", "open")); await shot("27b-uninvoiced"); check("extras wait in uninvoiced work", (await has("$2,225.00")) && (await has("Photo swap"))); await click(A("menu", "inv")); await click(A("newinvoice")); await shot("28-inv1"); await click(A("invstep", "2")); check("fee and milestones", (await p.locator(".x-feecard dl").count()) === 1 && (await has("Milestone done"))); await shot("29-inv2"); await click(A("invstep", "3")); await shot("30-inv3"); await click(A("invmake")); await shot("31-invoice"); check("invoice total", await has("$2,225.00"));
  if (W < 940) await click(".x-burger"); await click(".x-side " + A("go", "reports")); await shot("32-reports"); if (W < 940) await click(".x-burger"); await click(".x-side " + A("go", "projects")); await shot("32b-projects"); await click(A("open", "cafe")); await click(A("tab", "dash")); await shot("33-dash"); await click(A("tab", "tasks")); await shot("34-tasks"); await click(A("tab", "settings")); check("extra is a milestone, on top of the fee", (await has("+ $225")) && (await has("2 of 2 used"))); await shot("34b-settings"); await click(A("marks")).catch(() => {}); await shot("35-marks"); await click(A("xopen", "cafe")); await shot("36-filtered"); await click(A("menu", "xg")); await click(A("xgroup", "client")); check("extras stay out of the estimate", await p.evaluate(() => Math.round(agreedHours(project("cafe"))) === 40 && logged("cafe") > 46)); check("groups by client", (await p.locator(".x-group").innerText()).replace(/\s+/g, " ").includes("Olive Café (2)")); await shot("37-by-client");
} catch (e) { out.push("FAIL stopped: " + e.message.split("\n").slice(0, 3).join(" ")); await p.screenshot({ path: `${root}tests/shots/${W}-${theme}-stop.png` }); }
// Skipping: every step reachable by the button alone, and from its address.
for (const h of ["", "decide", "invoice"]) { const q = await b.newPage({ viewport: { width: W, height: 900 } }); q.on("pageerror", (e) => errs.push("skip " + h + ": " + e.message)); await q.goto(site + (h ? "#" + h : "")); if (!h) { await q.evaluate(() => { localStorage.clear(); }); await q.reload(); await q.evaluate(() => { S = base(); }); for (let i = 0; i < 7; i++) await q.locator(".g-next").click(); } await q.waitForTimeout(150); out.push("ok   " + (h || "skip all") + " → " + (await q.locator(".g-step").innerText()).replace(/\n/g, " ")); await q.close(); }
console.log(out.join("\n")); console.log("errors:", errs.length ? [...new Set(errs)].slice(0, 6) : "none"); await b.close();
