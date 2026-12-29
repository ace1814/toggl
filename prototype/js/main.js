// Clicks, typing and redrawing. Every action changes S (state.js) and then draws again (screens.js).
{
const $ = (q, r = document) => r.querySelector(q);
const app = $("#app"), over = $("#over"), bar = $("#guide"), flashBox = $("#flash");
const cur = () => project(S.route.id), req = () => S.requests.find((r) => r.id === S.ui.sheet?.id);
let lastKey = "", flashTimer;

const PAGES = { timer: timerPage, projects: projectsPage, project: projectPage, tasks: tasksPage, clients: clientsPage, reports: reportsPage, invoices: invoicesPage, newinvoice: newInvoicePage, invoice: invoicePage, timeline: () => stub("Timeline"), members: () => stub("Members"), approvals: () => stub("Approvals"), timeoff: () => stub("Time off"), capacity: () => stub("Capacity"), expenses: expensesPage, extra: extraPage };

const msRow = (p, L = []) => { const last = [...milestones(p), ...L].map((x) => x.due).filter(Boolean).sort().pop() || ""; return { name: "", due: last ? addDays(last > today() ? last : today(), 7) : addDays(today(), 14), rounds: "0", amount: "", color: freeHue(p, L.map((x) => x.color)) }; };
const msDraft = (p, f) => (f ? { id: f.id, rows: [{ name: f.name, due: f.due, rounds: String(f.rounds), amount: String(f.amount || ""), color: f.color }], more: f.rounds > 0 } : { id: null, rows: [msRow(p)], extra: false, how: "ask", agreed: "", hours: "", rate: String(p.rate || 50) });
// The milestone form closes back to the tab it was opened from.
const msClose = () => { const back = S.ui.ms?.back; S.ui.ms = null; if (back) S.route.tab = cur().last = back; else draw.show = ".x-mspanel"; };

function draw() {
  const a = document.activeElement, mark = a && a !== document.body ? (a.id ? "#" + CSS.escape(a.id) : a.dataset?.a ? `[data-a="${a.dataset.a}"]` + (a.dataset.v !== undefined ? `[data-v="${CSS.escape(a.dataset.v)}"]` : "") : "") : "";
  let sel = null; try { sel = [a.selectionStart, a.selectionEnd]; } catch {}
  const key = [S.view, S.step, S.route.page, S.route.id, S.route.tab, S.ui.sheet?.kind, S.ui.sheet?.id, S.ui.sheet?.page, S.ui.inv?.step].join();
  const tops = key === lastKey ? [".x-main", ".x-sheet .ta-sheet__body", ".c-wrap"].map((q) => [q, $(q)?.scrollTop]) : [];
  if (S.route.page === "project" && !cur()) S.route = { page: "projects" };
  document.body.classList.toggle("marks", S.marks);
  app.innerHTML = S.view === "maya" ? mayaView() : `<div class="x-app ${S.hide ? "is-hidden" : ""}">${sidebar()}<main class="x-main" tabindex="-1">${PAGES[S.route.page]()}</main></div>`;
  const o = S.view === "you" ? sheet() + dialog() : "";
  over.innerHTML = o + (o ? "" : toast());
  app.inert = !!o;
  bar.innerHTML = guide();
  if (key !== lastKey) { const n = $(".x-side__list [aria-current]"), l = n?.parentElement; if (n && n.offsetTop + n.offsetHeight > l.offsetTop + l.clientHeight) l.scrollTop = n.offsetTop; }
  tops.forEach(([q, y]) => { if (y && $(q)) $(q).scrollTop = y; });
  const opened = key + !!S.ui.dialog !== lastKey + draw.dlg;
  if (o && opened) ($(".x-dialog input,.x-dialog textarea", over) || $(".x-sheet [data-focus]", over) || $(".x-sheet input:not(.x-name),.x-sheet button", over))?.focus({ preventScroll: true });
  else if (mark) { const e = $(mark); if (e) { e.focus({ preventScroll: true }); try { if (sel?.[0] != null) e.setSelectionRange(...sel); } catch {} } }
  if (key !== lastKey) { const t = $(".x-tabs"), c = t?.querySelector("[aria-current]"); if (c && t.scrollWidth > t.clientWidth) t.scrollLeft = c.offsetLeft - t.offsetLeft - 40; }
  const form = S.ui.ms ? "ms" + S.ui.ms.id : S.ui.bill ? "bill" : "";
  if (form && form !== draw.form && !o) { const e = $(S.ui.ms ? ".x-msform" : ".x-money"); e?.closest("section").scrollIntoView({ block: "nearest" }); e?.querySelector("input")?.focus({ preventScroll: true }); }
  draw.form = form;
  if (draw.focus) { $(draw.focus)?.focus(); draw.focus = null; }
  if (draw.show) { $(draw.show)?.scrollIntoView({ block: "nearest" }); draw.show = null; }
  lastKey = key; draw.dlg = !!S.ui.dialog;
  tick(); save();
  if (location.hash !== "#" + STEPS[S.step].id && (S.step || location.hash)) location.hash = STEPS[S.step].id;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const tick = () => { const s = S.timer ? Math.floor((Date.now() - S.timer.at) / 1000) : 0, t = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; document.querySelectorAll("[data-clock]").forEach((e) => (e.textContent = t)); };
setInterval(() => S?.timer && tick(), 250);
const flash = (t) => { flashBox.textContent = t; flashBox.classList.add("is-on"); clearTimeout(flashTimer); flashTimer = setTimeout(() => flashBox.classList.remove("is-on"), 4200); };
const hush = () => flashBox.classList.remove("is-on");
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); flash(ok); } catch { flash("Shared. Your browser blocked copying, so select the text to copy it."); } };
const go = (page, id, tab) => { S.route = { page, id, tab }; S.ui = {}; };
const closeSheet = () => { if (S.ui.dialog) return (S.ui.dialog = null); const r = req(); if (r?.status === "draft" && !r.items.length && !r.text.trim()) S.requests = S.requests.filter((x) => x !== r); S.ui.sheet = null; };

const acts = {
  noop() {}, go: (v) => go(v), side() { if (innerWidth > 940) S.hide = !S.hide; else S.ui.side = !S.ui.side; },
  tab(v) { S.route.tab = v; S.ui = {}; if (S.route.page === "project") cur().last = v; }, open: (v) => go("project", v, project(v).last || "settings"), opentasks: (v) => go("project", v, "tasks"),
  menu(v) { S.ui.menu = S.ui.menu === v ? null : v; },
  noask() { S.noask = true; }, clientpage() { S.ui.sheet = { kind: "page", id: S.route.id }; }, draftp() { cur().draft = !cur().draft; },
  xopen: (v) => go("extra", v), xfilter(v) { S.route.id = v || null; S.ui.menu = null; }, xgroup(v) { S.xby = v; S.ui.menu = null; },
  dgflip(v) { S.ui.dialog.v[v] = !S.ui.dialog.v[v]; }, dgpriv(v) { S.ui.dialog.v.priv = v === "1"; },
  outside(v) { flash(`${v}: works as it does in Toggl today, so it isn’t in this prototype.`); return false; },
  week(v) { S.ui.week = v || null; }, tview(v) { S.ui.tview = v; },
  pick(v) { const [p, ph] = v.split("|"), k = { p: p || null, ph: ph || null }; if (S.timer) Object.assign(S.timer, k); else S.ui.pick = { ...S.ui.pick, ...k }; S.ui.menu = null; },
  timer() { if (S.timer) { const h = (Date.now() - S.timer.at) / 36e5; stopTimer(); flash(`Logged ${hm(h)}`); } else { const k = S.ui.pick || {}; startTimer(k.t || (k.ph ? phaseName(project(k.p), k.ph) : ""), k.p || null, k.ph || null); S.ui.pick = null; } },
  track(v) { const [id, k] = v.split("|"), f = cur().phases.find((x) => x.id === id); startTimer(k ? f.tasks[+k].t : f.name, S.route.id, id); go("timer"); },
  startitem(v) { const { i, p } = findItem(v); startTimer(i.t, p.id, i.id); S.pop = null; S.notes.forEach((n) => (n.read = n.item === v || n.read)); go("timer"); },
  plan(v) { const { p } = findItem(v); S.pop = null; go("project", p.id, "tasks"); openDialog("move|" + v); },
  task(v) { const [id, k] = v.split("|"), f = cur().phases.find((x) => x.id === id), t = f.tasks[+k]; t.done = !t.done; if (t.done && f.status === "todo") setStatus(cur(), f, "doing"); if (!t.done && f.status === "done") setStatus(cur(), f, "doing"); statusChanged(cur()); },
  status(v) { const [id, s] = v.split("|"), p = cur(); setStatus(p, p.phases.find((f) => f.id === id), s); S.ui.menu = null; if (p.page.live && p.phases.find((f) => f.id === id).ms) flash(p.page.mode === "auto" ? `${contact(p)}’s page is updated too` : `${contact(p)} sees this when you update the page`); },
  round(v) { const p = cur(), f = p.phases.find((x) => x.id === v); roundDone(p, f); flash(`${f.used} of ${f.rounds} rounds used on ${f.name}`); },
  quiet(v) { cur().quiet = v; },
  msadd() { S.ui.ms = msDraft(cur()); }, msedit(v) { S.ui.ms = msDraft(cur(), cur().phases.find((f) => f.id === v)); }, mscancel() { msClose(); },
  msfill(v) { fillMilestones(project(v)); msClose(); }, msdrop(v) { const p = cur(); const kept = dropMilestone(p, p.phases.find((f) => f.id === v)); S.ui.ms = null; flash(kept ? "Milestone removed. Its work is still in Tasks." : "Milestone removed"); },
  mssave() {
    const e = S.ui.ms, p = cur(), L = e.rows.filter((r) => r.name.trim()), one = L[0];
    if (L.some((r) => !r.due)) { flash("Pick a due date first."); return false; }
    if (e.extra) {
      const r = { id: uid(), p: p.id, how: e.how, agreed: e.agreed, source: "Added by you", status: "draft", at: S.now, text: one.name, items: [Object.assign(newItem(cap(one.name.trim()), p), { kind: "extra", hours: e.hours, rate: e.rate, due: one.due })] };
      S.requests.unshift(r); if (e.how === "ask" && !p.page.live) sendPage(p); sendRequest(r); msClose();
      return void (e.how === "ask" ? copy(compose(r), `Copied. Paste it to ${contact(p)}. It becomes a milestone when they approve.`) : flash("Extra work added, on top of the price"));
    }
    if (e.id) editMilestone(p, p.phases.find((f) => f.id === e.id), one); else addMilestones(p, L);
    msClose(); if (p.page.live) flash(pending(p).length ? `Saved. ${contact(p)} sees the change when you update the page.` : "Saved");
  },
  msrow() { const L = S.ui.ms.rows; L.push(msRow(cur(), L)); draw.focus = `#m-name-${L.length - 1}`; }, msunrow(v) { S.ui.ms.rows.splice(+v, 1); draw.focus = `#m-name${v > 1 ? `-${v - 1}` : ""}`; },
  msnew() { const p = cur(); S.route.tab = p.last = "settings"; S.ui = { ms: { ...msDraft(p), back: "tasks" } }; },
  fold(v) { const f = cur().phases.find((x) => x.id === v); f.shown = !isOpen(f); if (!f.shown && S.ui.add?.id === v) S.ui.add = null; },
  addtask(v) { cur().phases.find((x) => x.id === v).shown = true; S.ui.add = { id: v, t: "", h: "" }; draw.focus = "#t-name"; }, adddone() { S.ui.add = null; },
  rmtask(v) { const [id, k] = v.split("|"), p = cur(); p.phases.find((x) => x.id === id).tasks.splice(+k, 1); statusChanged(p); },
  msmore() { S.ui.ms.more = !S.ui.ms.more; }, msextra() { S.ui.ms.extra = !S.ui.ms.extra; }, mshow(v) { S.ui.ms.how = v; },
  msinvoice(v) { const p = cur(); go("newinvoice"); S.ui.inv = { step: 2, p: p.id, skip: charges(p.id, true).filter((l) => l.id !== v && !l.of).map((l) => l.id) }; },
  billedit() { const p = cur(); S.ui.bill = { kind: hasFee(p) || p.id === "cafe" ? "fee" : p.billing, fee: String(p.fee || (p.id === "cafe" ? 2000 : "")), rate: String(p.rate) }; }, billkind(v) { S.ui.bill.kind = v; }, billcancel() { S.ui.bill = null; },
  billsave() { setBilling(cur(), S.ui.bill); S.ui.bill = null; },
  dialog: (v) => openDialog(v), close: closeSheet, dghow(v) { S.ui.dialog.v.how = v; },
  small() { S.view = "you"; go("project", "flyer", "tasks"); }, tl(v) { S.tl = v; }, logkind(v) { S.ui.lk = v; }, copylog() { const p = cur(); copy(logOf(p).map((e) => `${dFull(e.at)} ${clock(+e.at.slice(11, 13) + e.at.slice(14, 16) / 60)}  ${e.t}${e.sub ? ` (${e.sub})` : ""}. ${e.who}`).join("\n"), "Log copied"); return false; },
  moveok() { const p = cur(); answerMove(p, true, "Sam"); flash("Saved in the log as agreed elsewhere"); }, moveback() { takeBackMove(cur()); flash("Taken back. The date stays as it was."); },
  gotit() { const p = cur(); gotIt(p); flash("Saved in the log"); }, reopen() { reopen(cur()); }, showpct() { cur().page.pct = !cur().page.pct; }, showhist() { cur().page.hist = !cur().page.hist; },
  newreq(v) { const r = { id: uid(), p: v || (S.projects.find((p) => milestones(p).length) || S.projects[0]).id, how: "ask", source: "Added by you", status: "draft", at: S.now, items: [], text: S.step === 6 && !STEPS[6].goal() ? "so sorry, last one I promise!! we changed two dishes, can you swap those photos? we open saturday" : "" }; S.requests.unshift(r); S.ui.sheet = { kind: "sort", id: r.id, page: "list" }; },
  sort(v) { S.ui.sheet = { kind: "sort", id: v, page: "list" }; },
  split(v) { const r = req(), p = project(r.p); let L = r.text.split(/\n+/).map((t) => t.replace(/^[\s•*–-]+/, "").trim()).filter(Boolean); if (L.length === 1) { const m = [...L[0].matchAll(/\b(?:can|could|would) (?:you|we) (?:please |also )?([^?.!]+)/gi)].map((x) => x[1].trim()); if (m.length) L = m; } if (!L.length) { flash("Type or paste what they asked for first."); return false; } r.items = L.slice(0, 12).map((t) => newItem(cap(t).slice(0, 80), p)); },
  additem() { const r = req(); r.items.push(newItem("New request", project(r.p))); },
  drop(v) { const r = req(); r.items = r.items.filter((i) => i.id !== v); },
  kind(v) { const [id, k] = v.split("|"); findItem(id).i.kind = k; }, out(v) { const [id, k] = v.split("|"); findItem(id).i.out = k; }, why(v) { const [id, k] = v.split("|"); findItem(id).i.why = k; },
  how(v) { const r = req(); r.how = v; r.msg = compose(r); },
  additem2() { const r = req(), p = project(r.p); sendRequest(r); S.ui.sheet = null; flash(p.page.live ? `Added. ${contact(p)} can see it on the page.` : "Added to the project"); },
  tomsg() { const r = req(); r.msg = compose(r); S.ui.sheet.page = "message"; }, sheetpage(v) { S.ui.sheet.page = v; },
  saveprivate() { sendRequest(req()); S.ui.sheet = null; flash("Saved. Only you can see it."); },
  send() { const r = req(), p = project(r.p); if (!p.page.live) sendPage(p); sendRequest(r); S.ui.sheet = null; copy(r.msg, `Copied. Paste it to ${contact(p)}. The page shows it now.`); },
  detail(v) { S.ui.sheet = { kind: "detail", id: v }; },
  reply(v) { const t = (S.ui.sheet.reply || "").trim(); if (!t) return false; ask(v, "you", t); S.ui.sheet.reply = ""; flash("Your reply is on the page"); },
  editprice(v) { const { i } = findItem(v); S.ui.sheet.edit = { hours: i.hours, rate: i.rate, disc: i.disc }; },
  reprice(v) { const { p } = findItem(v); reprice(v, S.ui.sheet.edit); S.ui.sheet = { kind: "detail", id: v }; flash(`The new price is on ${contact(p)}’s page`); },
  call(v) { const { p } = findItem(v); approve(v, contact(p), "call"); flash("Saved as agreed elsewhere, with today’s date"); },
  view(v) { if (v === "maya") { const p = S.route.page === "project" ? cur() : null; if (p) S.cp = p.id; const q = project(S.cp); if (q?.page.live && !q.page.seen) { q.page.seen = true; log(q, "note", `${contact(q)} opened the page`, { who: contact(q) }); } } S.view = v; S.ui = {}; hush(); }, copylink() { copy("https://" + pageLink(cur()), "Link copied"); return false; },
  updatepage() { sendPage(cur()); flash(`${contact(cur())}’s page is up to date`); }, mode(v) { cur().page.mode = v; }, showtasks() { cur().page.tasks = !cur().page.tasks; },
  newinvoice(v) { go("newinvoice"); S.ui.inv = { step: v ? 2 : 1, p: v || (charges("cafe").length ? "cafe" : null) }; S.ui.inv.skip = notReady(S.ui.inv.p); }, invp(v) { S.ui.inv.p = v; S.ui.inv.skip = notReady(v); }, invstep(v) { S.ui.inv.step = +v; },
  tick(v) { const k = S.ui.inv.skip, n = k.indexOf(v); n < 0 ? k.push(v) : k.splice(n, 1); },
  invmake() { const { p, skip } = S.ui.inv, v = makeInvoice(p, skip); go("invoice", v.id); }, invoice: (v) => go("invoice", v),
  final(v) { setInvoice(S.invoices.find((x) => x.id === v), "Final"); }, paid(v) { setInvoice(S.invoices.find((x) => x.id === v), "Paid"); },
  note(v) { const n = S.notes.find((x) => x.id === v); n.read = true; S.pop = null; if (n.p) return go("project", n.p, "tasks"); go("extra"); S.ui.sheet = { kind: "detail", id: n.item }; },
  pop() { const n = S.notes.find((x) => x.id === S.pop); if (n) n.read = true; S.pop = null; },
  steps() { S.ui.steps = !S.ui.steps; }, marks() { S.marks = !S.marks; }, jump(v) { hush(); goStep(+v); },
  cl(v) { const [id, mode] = v.split("|"); S.ui.cl = mode ? { id, mode, name: "", q: "" } : null; },
  "cl-later": (v) => decide(v, "later"), "cl-skip": (v) => decide(v, "skipped"), "cl-again"(v) { findItem(v).i.status = "waiting"; },
  "cl-move"(v) { const p = project(S.cp); answerMove(p, v === "yes", contact(p)); }, "cl-log"() { S.ui.clall = !S.ui.clall; },
};
// Milestones that aren’t finished start unticked.
function notReady(p) { return p ? charges(p, true).filter((l) => l.fee && !l.ready).map((l) => l.id) : []; }
function openDialog(name) {
  const [k, id] = name.split("|"), p = cur();
  const v = k === "project" ? (project("cafe") || id === "north" ? { name: "", client: S.clients.find((c) => c.id === id)?.name || "", est: "" } : { name: "Café website", client: "Olive Café", est: "40" }) : k === "phase" ? { name: "", hours: "", due: addDays(today(), 7) } : k === "move" ? { due: p.phases.find((f) => f.id === id).due, how: "tell", why: "" } : k === "complete" ? {} : k === "note" ? { note: "", how: "me" } : { msg: `Hi ${contact(p)},\n\nHere’s the page for our project. You can check progress here any time: ${pageLink(p)}` };
  S.ui.dialog = { name, v };
}
const bad = (err, msg) => { Object.assign(S.ui.dialog, { err, msg }); };
const submits = {
  createproject() { const v = S.ui.dialog.v; if (!v.name.trim()) return bad("name", "Give the project a name."); const p = newProject({ ...v, id: project("cafe") || /^northpath/i.test(v.client.trim()) ? null : "cafe" }); go("project", p.id, "settings"); },
  createphase() { const v = S.ui.dialog.v, p = cur(); if (!v.name.trim()) return bad("name", "Give the task a name."); if (!v.due) return bad("due", "Pick a date."); p.phases.push(entry({ id: uid(), name: v.name.trim(), hours: num(v.hours), due: v.due })); S.ui.dialog = null; },
  addtask(id) {
    const { t, h } = S.ui.add, p = cur(), f = p.phases.find((x) => x.id === id); draw.focus = "#t-name"; if (!t.trim()) return;
    f.tasks.push({ t: t.trim(), done: false, hours: num(h) }); statusChanged(p); S.ui.add = { id, t: "", h: "" };
  },
  savemove(id) {
    const { due, how, why } = S.ui.dialog.v, p = cur(), f = p.phases.find((x) => x.id === id), was = f.due, seen = p.page.live && (f.ms || f.extra);
    if (!due) return bad("due", "Pick a date.");
    S.ui.dialog = null; if (S.pop && S.notes.find((n) => n.id === S.pop)?.kind === "late") S.pop = null;
    if (due === was) return flash("Date kept");
    moveDate(p, f, { due, how: seen ? how : "me", why });
    flash(!seen ? "Moved" : how === "ask" ? `Asked. The date stays ${dShort(was)} until ${contact(p)} approves.` : how === "tell" ? `Moved, and ${contact(p)}’s page is updated` : `Moved. ${contact(p)} sees it when you update the page.`);
  },
  completeproject() { const p = cur(); complete(p); S.ui.dialog = null; flash("Project completed"); },
  addnote() { const { note, how } = S.ui.dialog.v, p = cur(); if (!note.trim()) return bad("note", "Write something first."); log(p, "note", note.trim(), { share: how === "both", now: "always" }); S.ui.dialog = null; },
  sharepage() { const p = cur(), m = S.ui.dialog.v.msg; sendPage(p); S.ui.dialog = null; copy(m, `Copied. Paste it to ${contact(p)}. The page is live.`); },
  "cl-approve"(id) { const n = (S.ui.cl.name || "").trim(); if (!n) { S.ui.cl.err = 1; return; } approve(id, n); S.ui.cl = null; },
  "cl-ask"(id) { const q = (S.ui.cl.q || "").trim(); if (!q) return; ask(id, "client", q); S.ui.cl = null; flash("Sam gets your question"); },
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]"), inside = e.target.closest(".ta-menu,.ta-picker,.x-bellmenu,.g-list");
  if (!b || b.disabled) { if ((S.ui.menu || S.ui.steps || (S.ui.side && !e.target.closest(".x-side"))) && !inside) { S.ui.menu = S.ui.steps = S.ui.side = null; draw(); } return; }
  if (b.tagName === "A") e.preventDefault();
  const a = b.dataset.a; if (a !== "menu" && !inside) S.ui.menu = null; if (a !== "steps") S.ui.steps = null;
  if (acts[a](b.dataset.v) !== false) draw();
});
document.addEventListener("submit", (e) => { e.preventDefault(); const [k, id] = (e.target.dataset.submit || "").split("|"); if (submits[k]) { submits[k](id); draw(); } });
document.addEventListener("input", (e) => {
  const m = e.target.dataset?.m; if (!m) return;
  const path = m.split("."), root = path.shift(); let o = { req: req(), proj: cur(), ui: S.ui }[root]; const k = path.pop();
  if (root === "ui" && path[0] === "pick" && S.timer) o = S.timer; else for (const x of path) o = o[x] ??= {};
  o[k] = e.target.value; if (m === "proj.est") shareHours(o);
  if (o.err) { o.err = null; return draw(); }
  // Redraw while typing only where a total, a button or a preview depends on it.
  if (/\.(hours|rate|disc|rounds|fee|amount)$|^proj\.|dialog\.v\.due|ui\.ms\.rows\.\d+\.name|^req\.(p|ms)$/.test(m)) draw(); else save();
});
document.addEventListener("keydown", (e) => {
  // Enter in a milestone's name moves to the next one, so a list can be typed in one go.
  if (e.key === "Enter" && /^m-name/.test(e.target.id) && !S.ui.ms.id && !S.ui.ms.extra) {
    e.preventDefault(); const L = S.ui.ms.rows, k = +(e.target.id.split("-")[2] || 0); if (!L[k].name.trim()) return;
    if (L[k + 1]) draw.focus = `#m-name-${k + 1}`; else acts.msrow(); return draw();
  }
  if (e.key === "Escape" && S.ui.add && !S.ui.dialog && !S.ui.sheet) { S.ui.add = null; return draw(); }
  if (e.key === "Escape") { if (S.ui.dialog || S.ui.sheet) closeSheet(); else if (S.ui.menu || S.ui.steps || S.ui.side) S.ui.menu = S.ui.steps = S.ui.side = null; else return; draw(); }
});
addEventListener("hashchange", () => { const n = STEPS.findIndex((s) => "#" + s.id === location.hash); if (n >= 0 && n !== S.step) { goStep(n); draw(); } });

const root = document.documentElement, dark = matchMedia("(prefers-color-scheme: dark)");
const theme = () => { const t = root.dataset.theme || (dark.matches ? "dark" : "light"); document.querySelectorAll(".ta").forEach((e) => (e.dataset.theme = t)); };
new ResizeObserver(() => root.style.setProperty("--bar", bar.offsetHeight + "px")).observe(bar);
new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] }); dark.addEventListener("change", theme); theme();

const start = (d) => {
  let old = d && d.v === 4 ? d : null;
  if (!old) try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 4) old = s; } catch {}
  S = old || base(); tidy();
  const n = STEPS.findIndex((s) => "#" + s.id === location.hash);
  if (n >= 0 && n !== S.step) goStep(n);
  draw();
};
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
