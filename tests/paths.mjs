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
  const L = await p.evaluate(() => charges("cafe").map((l) => l.t + " " + l.amt)); ok("invoice without the extra: " + L.join(", "), !L.some((x) => x.includes("Booking"))); ok("phases carry on", await p.evaluate(() => project("cafe").phases.every((f) => f.status === "done")));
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
run("another project", "request", async ({ p, click, has, ok }) => {
  await click(".x-side " + A("go", "projects")); await click(A("dialog", "project")); await click(".x-dialog [type=submit]"); ok("needs a name", await has("Give the project a name")); await p.fill("#dg-name", "Shop"); await p.fill("#dg-client", "Lumen"); await click(A("dgpriv", "1")); await click(".x-dialog [type=submit]"); ok("stays private", await has("Private"));
  await click(A("newreq")); ok("asks for the agreement first", await has("First, what’s already included?")); ok("cursor is ready", await p.evaluate(() => document.activeElement.id === "a-h")); await p.selectOption("#r-p", "brand"); ok("follows the project", (await p.inputValue("#a-h")) === "60"); await p.locator(".x-sheet").screenshot({ path: new URL("shots/p-included.png", import.meta.url).pathname }); await p.selectOption("#r-p", { label: "Shop" }); await p.fill("#a-h", "10"); await click(A("agreesave")); ok("carries on in the panel", (await has("ask for?")) && (await p.evaluate(() => document.activeElement.id === "r-text"))); await p.locator(".x-sheet").screenshot({ path: new URL("shots/p-carry.png", import.meta.url).pathname }); await click(".ta-sheet " + A("close")); ok("own agreement", await has("10h, $500")); await click(A("clientpage")); ok("own client", await has("Share with Lumen")); await click(".ta-sheet " + A("close"));
  for (const x of ["timer", "reports", "clients", "tasks", "invoices", "expenses", "extra", "members"]) await click(".x-side " + A("go", x)); await click(A("steps")); ok("step list", await has("not an official Toggl product")); await p.keyboard.press("Escape"); await click(A("side")); ok("menu hides", !(await p.locator(".x-side").isVisible()));
  await p.evaluate(() => navigator.clipboard && 0); await click(A("jump", "4")); 
})]);
console.log("errors:", errs.length ? errs : "none"); await b.close();
