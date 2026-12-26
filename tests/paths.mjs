// The other answers: question, reply, new price, later, skip, call, private, manual updates, typed code.
import { createRequire } from "module";
const { chromium } = createRequire(new URL("../design-system/package.json", import.meta.url))("playwright-core");
const url = process.env.SITE || "file://" + new URL("..", import.meta.url).pathname + "prototype/index.html";
const b = await chromium.launch({ executablePath: "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", headless: true });
const A = (a, v) => `[data-a="${a}"]` + (v === undefined ? "" : `[data-v="${v}"]`), errs = [];
const run = async (name, step, fn) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage(); p.setDefaultTimeout(3000); p.setDefaultNavigationTimeout(20000); p.on("pageerror", (e) => errs.push(name + ": " + e.message));
  const t = { p, click: (q) => p.locator(q).first().click(), has: async (x) => (await p.locator("body").innerText()).includes(x), ok: (n, v) => console.log(`${v ? "ok  " : "FAIL"} ${name}: ${n}`) };
  try { await p.goto(url + "#" + step); await p.waitForTimeout(200); await fn(t); } catch (e) { console.log(`FAIL ${name} stopped: ${e.message.split("\n")[0]} ${e.message.match(/waiting for .*/)?.[0] || ""}`); }
  await c.close();
};
const item = (p) => p.evaluate(() => mainItem().id);
await Promise.all([
run("question", "decide", async ({ p, click, has, ok }) => {
  const id = await item(p); await click(A("cl", id + "|ask")); await p.fill("#cl-q", "Can we drop <b>Mondays</b>?"); await click(".c-form [type=submit]");
  await click(A("view", "you")); ok("Sam is told", await has("asked about")); ok("typed code stays text", await has("<b>Mondays</b>"));
  await click(".x-toast " + A("note")); await p.fill("#d-reply", "Yes, 3 hours then"); await click(A("reply")); ok("reply saved", await has("Yes, 3 hours then"));
  await click(A("editprice")); await p.fill("#e-h", "3"); ok("sum 135", await has("$135")); await p.screenshot({ path: new URL("shots/p-reprice.png", import.meta.url).pathname }); await click(A("reprice")); await click(".ta-sheet " + A("close")); await click(A("view", "maya"));
  ok("new price shown", (await has("The price changed")) && (await has("Approve $135"))); await p.screenshot({ path: new URL("shots/p-maya.png", import.meta.url).pathname });
  await click(A("cl", id + "|approve")); await p.fill("#cl-name", "Maya"); await p.keyboard.press("Enter"); await click(A("jump", "5")); ok("toast 135", await has("approved $135"));
  await click(A("plan")); ok("plan dialog", await has("Move Booking form")); await click(".x-dialog " + A("close")); await click(A("jump", "6")); await click(A("jump", "7")); ok("total 2,135", (await p.evaluate(() => charges("cafe").reduce((a, l) => a + l.amt, 0))) === 2135);
}),
run("later", "decide", async ({ p, click, has, ok }) => {
  const id = await item(p); await click(A("cl-later", id)); ok("no charge", await has("Nothing is charged")); await click(A("jump", "5")); ok("Sam is told", await has("Do it later")); await p.screenshot({ path: new URL("shots/p-later.png", import.meta.url).pathname });
  await click(".x-toast " + A("note")); await click(A("call", id)); ok("call approves", await has("on a call")); await click(A("startitem")); ok("starts", await has("Booking form"));
}),
run("skip", "decide", async ({ p, click, has, ok }) => {
  await click(A("cl-skip", await item(p))); await click(A("jump", "5")); await click(A("jump", "6")); await click(A("jump", "7"));
  const L = await p.evaluate(() => charges("cafe").map((l) => l.t + " " + l.amt)); ok("invoice without the extra: " + L.join(", "), !L.some((x) => x.includes("Booking"))); ok("milestones carry on", await p.evaluate(() => milestones(project("cafe")).every((f) => f.status === "done")));
}),
run("private", "request", async ({ p, click, has, ok }) => {
  await click(A("newreq")); await p.fill("#r-text", "- Fix the footer\n- New <img src=x onerror=alert(1)> icon"); await click(A("split")); const ids = await p.evaluate(() => S.requests[0].items.map((i) => i.id));
  for (const i of ids) { await click(A("kind", i + "|extra")); await click(A("out", i + "|private")); await p.fill("#h-" + i, "1.5"); } await p.screenshot({ path: new URL("shots/p-private.png", import.meta.url).pathname }); await click(A("saveprivate")); ok("saved", await has("Only you"));
  await click(A("view", "maya")); ok("Maya never sees it", !(await has("footer"))); ok("no code ran", (await p.locator("img").count()) === 0);
}),
run("manual", "work", async ({ p, click, has, ok }) => {
  await click(".x-side " + A("go", "projects")); await click(A("open", "cafe")); await click(A("clientpage")); await click(A("mode", "manual")); await p.fill("#pg-note", "Test it on Thursday"); ok("waits", await has("1 change not sent")); ok("typing kept", (await p.inputValue("#pg-note")) === "Test it on Thursday");
  await click(".ta-sheet " + A("close")); await click(A("tab", "tasks")); await click(A("menu", "st-build")); await click(A("status", "build|done") + "[role]"); await click(A("clientpage")); ok("2 waiting", await has("2 changes not sent")); await p.screenshot({ path: new URL("shots/p-manual.png", import.meta.url).pathname });
  await click(A("view", "maya")); ok("Maya sees the old state", (await has("Build is in progress")) && !(await has("Thursday"))); await click(A("view", "you")); await click(A("clientpage")); await click(A("updatepage")); await click(A("view", "maya")); ok("then the new", await has("Thursday"));
  await p.reload(); await p.waitForTimeout(200); ok("survives reload", await has("Thursday"));
}),
run("changed terms", "work", async ({ p, click, has, ok }) => {
  await click(".x-side " + A("go", "projects")); await click(A("open", "cafe")); await click(A("tab", "settings")); ok("confirmed at first", await has("Maya confirmed this")); await click(A("msedit", "launch")); await p.fill("#m-due", "2027-02-15"); await click(A("mssave")); ok("a new date keeps the yes", await has("Maya confirmed this"));
  await click(A("msedit", "launch")); await p.fill("#m-rounds", "1"); await click(A("mssave")); ok("new rounds need a new yes", await has("Maya hasn’t confirmed this yet")); await click(A("view", "maya")); ok("Maya is asked", await has("1 round of changes included")); await p.screenshot({ path: new URL("shots/p-terms.png", import.meta.url).pathname }); await click(A("cl-right")); ok("confirmed again", await has("You confirmed this"));
}),
run("another project", "request", async ({ p, click, has, ok }) => {
  await click(".x-side " + A("go", "projects")); await click(A("dialog", "project")); await click(".x-dialog [type=submit]"); ok("needs a name", await has("Give the project a name")); await p.fill("#dg-name", "Shop"); await p.fill("#dg-client", "Lumen"); await click(A("dgpriv", "1")); await click(".x-dialog [type=submit]"); ok("stays private", await has("Private"));
  await click(A("newreq")); ok("no form in the way", (await has("ask for?")) && (await p.evaluate(() => document.activeElement.id === "r-text"))); await p.fill("#r-text", "New sign"); await click(A("split")); ok("says there are no milestones", await has("has no milestones")); await click(".ta-sheet " + A("close"));
  await click(A("msadd")); ok("cursor is ready", await p.evaluate(() => document.activeElement.id === "m-name")); ok("needs a name", await p.locator(A("mssave")).isDisabled()); ok("rounds are explained", await has("After 2 rounds, more changes count as extra work")); await p.fill("#m-rounds", "0"); ok("no rounds explained", await has("With no rounds, every change counts as extra work")); await p.fill("#m-rounds", "2"); ok("no empty note", (await p.locator(".x-msnote").count()) === 0); await p.fill("#m-name", "First <b>draft</b>"); ok("no amount when hourly", (await p.locator("#m-amount").count()) === 0); await p.fill("#m-rounds", "1"); await click(A("mssave")); ok("milestone added", (await has("First <b>draft</b>")) && (await has("0 of 1 used")));
  await click(A("billedit")); await click(A("billkind", "fee")); await p.fill("#b-fee", "500"); await click(A("billsave")); ok("fee not on a milestone yet", await has("$500 of the $500 fee isn’t on a milestone yet")); await click(A("msedit")); await p.fill("#m-amount", "700"); ok("warns over the fee", await has("$200 more than the $500 fee")); await p.locator(".x-mspanel").screenshot({ path: new URL("shots/p-milestone.png", import.meta.url).pathname }); await p.fill("#m-amount", "300"); await click(A("mssave")); ok("amount saved", await has("$200 of the $500 fee"));
  await click(A("newinvoice")); ok("unfinished starts unticked", (await p.locator('.x-feecard [aria-checked="true"]').count()) === 0); await click(A("tick")); await click(A("invstep", "3")); await click(A("invmake")); ok("one milestone invoiced", await p.evaluate(() => S.invoices[0].total === 300 && feeLeft(S.projects[0]) === 200)); await click(".x-side " + A("go", "projects")); await click(A("open", await p.evaluate(() => S.projects[0].id)));
  await click(A("clientpage")); ok("own client", await has("Share with Lumen")); await click(".ta-sheet " + A("close")); await click(A("newreq")); 
  await p.fill("#r-text", "Bigger logo\nNew footer"); await click(A("split")); ok("picks the milestone", (await p.locator("#r-ms").count()) === 1 && (await has("This would be round 1"))); for (const i of await p.evaluate(() => S.requests[0].items.map((x) => x.id))) await click(A("kind", i + "|inc")); await click(A("tomsg")); await click(A("send")); ok("round opens", await has("Round 1 of 1")); await click(A("round")); ok("round used", await has("1 of 1 used")); await click(A("newreq")); await p.fill("#r-text", "Again"); await click(A("split")); ok("rounds run out", await has("is used, so new changes are extra")); await click(".ta-sheet " + A("close"));
  for (const x of ["timer", "reports", "clients", "tasks", "invoices", "expenses", "extra", "members"]) await click(".x-side " + A("go", x)); await click(A("steps")); ok("step list", await has("not an official Toggl product")); await p.keyboard.press("Escape"); await click(A("side")); ok("menu hides", !(await p.locator(".x-side").isVisible()));
  await p.evaluate(() => navigator.clipboard && 0); await click(A("jump", "4")); 
})]);
console.log("errors:", errs.length ? errs : "none"); await b.close();
