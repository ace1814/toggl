// The prototype's data and rules. No drawing happens here.
// "phases" holds a project's milestones and main tasks. One entry can be both: "ms" marks a milestone (date, rounds of
// changes, amount) and "task" marks the task that tracks its hours. "tasks" inside an entry are subtasks.
// Story: Sam (freelancer) builds a café website for Maya (client). All names and numbers are made up.

const KEY = "extra-work-4";
let S;

/* ---------- small helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const day = (d) => new Date(d.slice(0, 10) + "T12:00:00");
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = day(d); x.setDate(x.getDate() + n); return iso(x); };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dShort = (d) => `${day(d).getDate()} ${MO[day(d).getMonth()]}`;
const dFull = (d) => `${WD[day(d).getDay()]}, ${dShort(d)}`;
const weekday = (d) => WDL[day(d).getDay()];
const today = () => S.now.slice(0, 10);
const nowHour = () => +S.now.slice(11, 13) + +S.now.slice(14, 16) / 60;
const monday = (d) => addDays(d, -((day(d).getDay() + 6) % 7));
const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const num = (v) => { const n = parseFloat(String(v).replace(/[^\d.]/g, "")); return isFinite(n) ? n : 0; };
const round2 = (n) => Math.round(n * 100) / 100;
const money = (n) => (n < 0 ? "−" : "") + "$" + Math.abs(round2(n)).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const cash = (n) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hm = (h) => {
  const m = Math.floor(h * 60 + 1e-6);
  if (h > 0 && m < 1) return Math.max(1, Math.round(h * 3600)) + "s";
  return (m >= 60 || !m ? Math.floor(m / 60) + "h" : "") + (m % 60 ? (m >= 60 ? " " : "") + (m % 60) + "m" : "");
};
const hours = (n) => `${round2(n)} hour${round2(n) === 1 ? "" : "s"}`;
const clock = (h) => { const m = Math.round(h * 60), H = Math.floor(m / 60) % 24; return `${H % 12 || 12}:${String(m % 60).padStart(2, "0")} ${H < 12 ? "AM" : "PM"}`; };
const ordinal = (n) => ["first", "second", "third", "fourth", "fifth"][n - 1] || n + "th";
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const listOf = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
const uid = () => "x" + S.seq++;

/* ---------- lookups ---------- */
const project = (id) => S.projects.find((p) => p.id === id);
const clientOf = (p) => S.clients.find((c) => c.id === p.client);
const contact = (p) => clientOf(p)?.contact || clientOf(p)?.name || "Your client";
const pageLink = (p) => "pages.example/" + (clientOf(p)?.name || p.name).normalize("NFD").replace(/[^\w ]/g, "").trim().toLowerCase().replace(/ +/g, "-");
const logged = (p, ph) => S.entries.filter((e) => e.p === p && (ph === undefined || e.ph === ph)).reduce((a, e) => a + e.h, 0);
const requests = (p) => S.requests.filter((r) => r.p === p);
const extras = (p) => requests(p).filter((r) => r.status === "sent").flatMap((r) => r.items.filter((i) => i.kind === "extra").map((i) => ({ ...i, r })));
const findItem = (id) => { for (const r of S.requests) for (const i of r.items) if (i.id === id) return { r, i, p: project(r.p) }; return {}; };
const full = (i) => round2(num(i.hours) * num(i.rate));
const off = (i) => round2((full(i) * Math.min(100, num(i.disc))) / 100);
const total = (i) => round2(full(i) - off(i));
const milestones = (p) => p.phases.filter((f) => f.ms);
// Each milestone gets its own colour, used everywhere it appears.
const HUES = ["teal", "orange", "blue", "pink", "green", "purple", "gold", "red", "olive", "indigo"];
const freeHue = (p, also = []) => { const used = [...p.phases.map((f) => f.color), ...also].filter(Boolean); return HUES.find((h) => !used.includes(h)) || HUES[used.length % HUES.length]; };
const estOf = (f) => Math.max(num(f.hours), sumOf(f.tasks, "hours"));
const taskTime = (p, f, t) => S.entries.filter((e) => e.p === p && e.ph === f.id && e.t === t.t).reduce((a, e) => a + e.h, 0);
const currentPhase = (p, L = p.phases) => L.find((f) => f.status === "doing") || L.find((f) => f.status === "todo") || L[L.length - 1];
const hasFee = (p) => p.billing === "fee" && p.fee > 0;
const sumOf = (l, k) => round2(l.reduce((a, x) => a + (k ? num(x[k]) : x), 0));
// A request belongs to one milestone. Its rounds decide what counts as included.
const msOf = (r) => { const p = project(r.p), L = milestones(p); return L.find((f) => f.id === r.ms) || currentPhase(p, L.filter((f) => !f.extra)); };
const roundOf = (f) => ({ next: f.used + 1, left: f.rounds - f.used });
const phaseName = (p, id) => p.phases.find((f) => f.id === id)?.name || findItem(id).i?.t || "";
const agreedHours = (p) => S.entries.filter((e) => e.p === p.id && !findItem(e.ph).i).reduce((a, e) => a + e.h, 0);
// Three free hours each working day, today included. In the real product this comes from the calendar.
const freeBefore = (due) => { let n = 0; for (let d = today(); d <= due; d = addDays(d, 1)) if (day(d).getDay() % 6) n += 3; return n; };

// What waits for the freelancer: requests to sort and questions to answer.
const asked = (i) => (i.status === "waiting" || i.how === "added") && i.msgs?.length > 0 && i.msgs[i.msgs.length - 1].who === "client";
const needsYou = (pid) => S.projects.filter((p) => !pid || p.id === pid).flatMap((p) => [...requests(p.id).filter((r) => r.status === "draft"), ...extras(p.id).filter(asked)]);

// The deadline warning: private, 3 days before, or earlier when the hours no longer fit.
function risk(p) {
  const f = p.phases.find((x) => x.status === "doing" && x.due);
  if (!f || p.completed || p.quiet === f.id + f.due || p.move?.id === f.id) return null;
  const left = Math.max(0, estOf(f) - logged(p.id, f.id)), free = freeBefore(f.due), days = gap(today(), f.due);
  if (left <= free && days > 3) return null;
  return { f, left, free, days, tight: left > free };
}
// Sam is told once when a date is at risk, and once more when it has passed. The client is never told.
function lateNotes(p) {
  const r = p && risk(p); if (!r || !(r.tight || r.days < 0)) return;
  const key = r.f.id + r.f.due + (r.days < 0 ? "late" : "soon"); if (p.told?.includes(key)) return;
  (p.told ||= []).push(key);
  const t = r.days < 0 ? `${r.f.name} was due ${dFull(r.f.due)} and isn’t finished.` : `${r.f.name} may not be ready by ${dFull(r.f.due)}.`;
  log(p, "dates", t, { sub: `${hours(r.left)} of work left, ${hours(r.free)} free before then`, who: "Toggl" });
  notify({ kind: "late", p: p.id, t });
}

/* ---------- the project log ----------
   Every decision, date and amount, with who and when. Nothing in it can be edited.
   share: the client may see it. out: it is on the client's page already.
   now: "always" shows at once (the client was part of it), "auto" shows at once only in Automatic mode. */
function log(p, kind, t, { sub = "", who = "Sam", at = S.now, share = false, now = "" } = {}) {
  p.log.push({ id: uid(), at, kind, who, t, sub, share, out: share && !!p.page.live && (now === "always" || (now === "auto" && p.page.mode === "auto")) });
}
const LOG = { all: "Everything", dates: "Dates", extra: "Extra work", money: "Money", note: "Notes" };
const logOf = (p, kind = "all") => p.log.map((e, n) => [e, n]).sort(([a, x], [b, y]) => (a.at === b.at ? y - x : a.at < b.at ? 1 : -1)).map(([e]) => e).filter((e) => kind === "all" || e.kind === kind);

/* ---------- progress ----------
   Finished tasks out of all tasks. A task with no subtasks counts as one. Hours are never used, because
   90% of the hours can be gone when half the work is done. */
const partsOf = (f) => (f.tasks.length ? [f.status === "done" ? f.tasks.length : f.tasks.filter((t) => t.done).length, f.tasks.length] : [f.status === "done" ? 1 : 0, 1]);
const share100 = (L) => { const [a, b] = L.map(partsOf).reduce((s, x) => [s[0] + x[0], s[1] + x[1]], [0, 0]); return b ? Math.round((a / b) * 100) : 0; };

/* ---------- the client's page ----------
   The client sees a saved copy, never the live project. Status changes go out by themselves in
   "Automatic" mode. Dates always wait until the freelancer sends them. */
const pageCopy = (p) => ({ phases: p.phases.map(({ id, name, status, due, extra, rounds, used, open, amount, tasks, ms }) => ({ id, name, status, due, extra, rounds, used, open, amount, ms, tasks: tasks.map((t) => ({ t: t.t, done: t.done })) })), note: p.page.note, waiting: p.page.waiting, tasks: p.page.tasks, pct: p.page.pct, hist: p.page.hist, price: [p.billing, p.fee, p.rate, p.est], completed: p.completed });
function sendPage(p) {
  const L = p.page.live, w = p.page.waiting.trim();
  if (!L) log(p, "note", "Client page shared", { sub: pageLink(p) });
  if (w !== (L?.waiting || "").trim()) { if (w) { p.page.since = S.now; log(p, "note", `Waiting for ${contact(p)}: ${w}`, { share: true }); } else if (L) gotIt(p, true); }
  p.page.live = pageCopy(p); p.page.updated = S.now;
  p.log.forEach((e) => { if (e.share) e.out = true; });
}
function gotIt(p, sent) {
  const L = p.page.live, d = gap(p.page.since || today(), today());
  log(p, "note", `${contact(p)} sent what was needed: ${L.waiting.trim()}`, { sub: d ? `After ${d} day${d > 1 ? "s" : ""}` : "", share: true, now: "always" });
  L.waiting = p.page.waiting = ""; p.page.since = null; if (!sent) p.page.updated = S.now;
}
function statusChanged(p) {
  if (!p.page.live || p.page.mode !== "auto") return;
  const old = Object.fromEntries(p.page.live.phases.map((f) => [f.id, f.due])), c = pageCopy(p), L = p.page.live;
  c.phases.forEach((f) => { if (f.id in old) f.due = old[f.id]; });
  for (const k of ["note", "waiting", "tasks", "pct", "hist"]) c[k] = L[k];
  p.page.live = c; p.page.updated = S.now;
}
const STATUS = { todo: "Not started", doing: "In progress", done: "Done" };
function pending(p) {
  const L = p.page.live, out = [];
  if (!L) return ["The page has not been shared yet"];
  p.phases.filter((f) => f.ms || f.extra || p.page.tasks).forEach((f) => {
    const o = L.phases.find((x) => x.id === f.id);
    if (!o) return out.push(`New ${f.ms ? "milestone" : "task"}: ${f.name}`);
    if (o.status !== f.status) out.push(`${f.name}: ${STATUS[f.status].toLowerCase()}`);
    if (o.due !== f.due) out.push(`${f.name} moves to ${dFull(f.due)}`);
    if (o.rounds !== f.rounds || o.used !== f.used || o.open !== f.open) out.push(`${f.name}: rounds of changes`);
    if (o.amount !== f.amount) out.push(`${f.name}: amount`);
  });
  L.phases.forEach((o) => { if ((o.ms || o.extra) && !p.phases.some((f) => f.id === o.id)) out.push(`Removed: ${o.name}`); });
  const a = share100(L.phases), b = share100(p.phases);
  if (!out.length && p.page.pct && L.pct && a !== b) out.push(`Progress: ${a}% to ${b}%`);
  if (JSON.stringify(L.price) !== JSON.stringify([p.billing, p.fee, p.rate, p.est])) out.push("Price");
  if (!!L.completed !== !!p.completed) out.push(p.completed ? "Project completed" : "Project open again");
  if (L.note !== p.page.note) out.push(p.page.note ? "Your note" : "Note removed");
  if (L.waiting !== p.page.waiting) out.push("What you need from them");
  for (const [k, t] of [["pct", "Progress"], ["tasks", "Tasks"], ["hist", "History"]]) if (L[k] !== p.page[k]) out.push(`${t} ${p.page[k] ? "shown" : "hidden"}`);
  return out;
}

/* ---------- actions ---------- */
function newProject({ name, client, est, id, draft, priv }) {
  let c = S.clients.find((x) => x.name.toLowerCase() === client.trim().toLowerCase());
  if (!c && client.trim()) S.clients.push((c = { id: uid(), name: client.trim(), contact: /^olive café$/i.test(client.trim()) ? "Maya" : "" }));
  const p = { id: id || uid(), name: name.trim(), client: c?.id || null, shared: !priv, draft: !!draft, color: "teal", est: num(est), rate: 50, billing: "hourly", fee: 0, on: today(), desc: id === "cafe" ? "Left out for now: table booking form" : "", completed: null, move: null, log: [], phases: [], page: { mode: "auto", note: "", waiting: "", tasks: false, pct: true, hist: true, live: null, updated: null } };
  S.projects.unshift(p);
  log(p, "note", "Project created");
  return p;
}
const priceText = (p) => (hasFee(p) ? `${money(p.fee)} fixed fee` : `${money(p.rate)} an hour`);
function setBilling(p, { kind, fee, rate }) {
  const was = priceText(p), first = !p.log.some((e) => e.kind === "money");
  p.billing = kind; if (kind === "fee") p.fee = num(fee); else p.rate = num(rate);
  if (priceText(p) !== was || first) log(p, "money", first ? `Price set: ${priceText(p)}` : `Price changed: ${was} to ${priceText(p)}`, { share: true, now: "auto" });
  statusChanged(p);
}

/* Milestones: Toggl's name and due date, plus two new optional fields, rounds and amount.
   Each one is also a group in Tasks, with its tasks inside. */
const TEMPLATE = [
  { name: "Design", part: 0.35, days: 11, rounds: 0, tasks: ["Moodboard", "Homepage", "Menu page"] },
  { name: "Build", part: 0.5, days: 35, rounds: 0, tasks: ["Set up", "Pages", "Phone layout"] },
  { name: "Launch", part: 0.15, days: 39, rounds: 0, tasks: ["Testing", "Domain", "Handover"] },
];
// The story follows the café's first three milestones, whatever they are called.
const msId = (p) => (p.id === "cafe" && ["design", "build", "launch"].find((k) => !p.phases.some((f) => f.id === k))) || uid();
const entry = (x) => ({ hours: 0, color: null, due: "", status: "todo", tasks: [], rounds: 0, used: 0, open: false, amount: 0, ...x });
function addMilestone(p, v) {
  const f = entry({ id: msId(p), ms: true, name: v.name.trim(), due: v.due, rounds: Math.round(num(v.rounds)), amount: num(v.amount), part: v.part, color: v.color || freeHue(p), tasks: (v.tasks || []).map((t) => ({ t, done: false })) });
  p.phases.push(f); p.phases.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  return f;
}
const fillMilestones = (p) => addMilestones(p, TEMPLATE.map((t) => ({ ...t, due: addDays(monday(today()), t.days), amount: hasFee(p) ? round2(p.fee * t.part) : 0 })));
function addMilestones(p, rows) {
  const L = rows.map((v) => addMilestone(p, v)), one = L[0]; shareHours(p);
  if (L.length > 1) log(p, "dates", `${L.length} milestones added`, { sub: L.map((f) => `${f.name}, ${dShort(f.due)}`).join(" · "), share: true, now: "auto" });
  else log(p, "dates", `Milestone added: ${one.name}`, { sub: `Due ${dFull(one.due)}${one.amount ? `, ${money(one.amount)}` : ""}`, share: true, now: "auto" });
  statusChanged(p); return L;
}
function editMilestone(p, f, v) {
  const was = { ...f };
  Object.assign(f, { name: v.name.trim(), due: v.due });
  if (!f.extra) Object.assign(f, { rounds: Math.max(f.used + (f.open ? 1 : 0), Math.round(num(v.rounds))), amount: f.invoiced ? f.amount : num(v.amount) });
  if (was.name !== f.name) log(p, "note", `${was.name} is now called ${f.name}`, { share: true, now: "auto" });
  if (was.due !== f.due) log(p, "dates", `${f.name} moved from ${dShort(was.due)} to ${dShort(f.due)}`, { share: true });
  if (was.amount !== f.amount) log(p, "money", `${f.name} changed from ${money(was.amount)} to ${money(f.amount)}`, { share: true, now: "auto" });
  if (was.rounds !== f.rounds) log(p, "note", `${f.name}: ${f.rounds} round${f.rounds === 1 ? "" : "s"} of changes included`, { share: true, now: "auto" });
  shareHours(p);
  statusChanged(p);
}
// Work inside a removed milestone is never lost: it stays as a normal task.
function dropMilestone(p, f) { const keep = f.tasks.length > 0 || logged(p.id, f.id) > 0; if (keep) Object.assign(f, { ms: false, color: null }); else p.phases = p.phases.filter((x) => x !== f); if (p.move?.id === f.id) p.move = null; shareHours(p); log(p, "dates", `Milestone removed: ${f.name}`, { share: true, now: "auto" }); statusChanged(p); return keep; }

/* Moving a date. "tell" updates the client's page, "ask" waits for their yes, "me" keeps it private for now. */
function moveDate(p, f, { due, how, why }) {
  const from = f.due, sub = (why || "").trim(), t = `${f.name} moved from ${dShort(from)} to ${dShort(due)}`;
  if (how === "ask") { p.move = { id: f.id, name: f.name, from, to: due, why: sub, at: S.now }; return log(p, "dates", `Asked ${contact(p)} to move ${f.name} from ${dShort(from)} to ${dShort(due)}`, { sub, share: true, now: "always" }); }
  f.due = due; if (p.move?.id === f.id) p.move = null;
  log(p, "dates", t, { sub, share: f.ms || !!f.extra });
  if (how === "tell") sendPage(p);
}
function answerMove(p, yes, who) {
  const m = p.move, f = p.phases.find((x) => x.id === m.id), sam = who === "Sam"; p.move = null;
  if (yes && f) { f.due = m.to; const o = p.page.live?.phases.find((x) => x.id === f.id); if (o) o.due = m.to; }
  log(p, "dates", yes ? `${contact(p)} approved the new date: ${m.name}, ${dShort(m.to)}` : `${contact(p)} kept the date: ${m.name}, ${dShort(m.from)}`, { who, sub: sam ? "Agreed elsewhere, saved by Sam" : "Answered on the page", share: true, now: "always" });
  if (!sam) notify({ kind: "move", p: p.id, t: yes ? `${who} approved ${dShort(m.to)} for ${m.name}.` : `${who} wants to keep ${dShort(m.from)} for ${m.name}.` });
}
function takeBackMove(p) { log(p, "dates", `Took back the new date for ${p.move.name}`, { share: true, now: "always" }); p.move = null; }

/* Completing is always done by hand. Toggl only points out what is still open. */
function openEnds(p) {
  const left = p.phases.reduce((n, f) => { const [a, b] = partsOf(f); return n + b - a; }, 0);
  return { left, wait: extras(p.id).filter((i) => i.status === "waiting").length + requests(p.id).filter((r) => r.status === "draft").length, bill: round2(charges(p.id, true).reduce((a, l) => a + l.amt, 0)) };
}
function complete(p) {
  const { left } = openEnds(p); p.completed = S.now;
  log(p, "note", "Project completed", { sub: left ? `${left} task${left > 1 ? "s" : ""} left open` : "Everything is finished", share: true, now: "auto" }); statusChanged(p);
}
function reopen(p) { p.completed = null; log(p, "note", "Project opened again", { share: true, now: "auto" }); statusChanged(p); }
const allDone = (p) => p.phases.length > 0 && p.phases.every((f) => f.status === "done");

// The project estimate is shared between the milestones by amount, or evenly when they have none.
function shareHours(p) {
  const L = milestones(p).filter((f) => !f.extra), w = L.every((f) => f.amount) ? "amount" : L.every((f) => f.part) ? "part" : null, all = w ? sumOf(L, w) : L.length;
  L.forEach((f) => (f.hours = Math.round(((num(p.est) * (w ? f[w] : 1)) / all) * 2) / 2));
}
// Brings a story saved before milestones and tasks were joined up to date.
function tidy() {
  S.projects.forEach((p) => { p.phases.forEach((f) => { delete f.task; if (f.ms && !f.color) f.color = freeHue(p); }); shareHours(p); });
  if (S.ui.ms && !S.ui.ms.rows) S.ui.ms = null;
}
function setStatus(p, f, s, at = S.now) {
  const was = f.status; f.status = s; if (s === "done") f.tasks.forEach((t) => (t.done = true));
  if (was !== s) log(p, "dates", s === "done" ? `${f.name} finished` : was === "done" ? `${f.name} opened again` : s === "doing" ? `${f.name} started` : `${f.name} set back to not started`, { sub: s === "done" && f.due && at.slice(0, 10) !== f.due ? (gap(at, f.due) > 0 ? `${gap(at, f.due)} day${gap(at, f.due) > 1 ? "s" : ""} early` : "") : "", at, share: f.ms || !!f.extra, now: "auto" });
  statusChanged(p);
}
function roundDone(p, f) { f.used++; f.open = false; log(p, "note", `Round ${f.used} of ${f.rounds} finished on ${f.name}`, { share: true, now: "auto" }); statusChanged(p); }

const newItem = (t, p) => ({ id: uid(), t, kind: null, out: "charge", hours: "", rate: String(p.rate || 50), disc: "", why: "asked", status: null, msgs: [], prev: null });
function gmailDraft(p) {
  log(p, "extra", "Maya asked for 3 things", { sub: "Email, saved from Gmail" });
  const r = { id: "mail", p: p.id, how: "ask", source: "Gmail", status: "draft", at: S.now, items: ["Menu on one page", "Brighter top photo", "Booking form"].map((t) => newItem(t, p)),
    text: "Hey! Showed the site to my sister last night, she loves it. Few things though. Can the menu be on one page instead of three? And the big photo at the top feels a bit dark. Also, could people book a table from the site? Even something simple.\n\nIs that all part of what we agreed, or does it cost extra? Trying to keep an eye on the budget before we open." };
  S.requests.unshift(r);
  return r;
}
// The message is written from the choices, and the freelancer can edit it before copying.
function compose(r) {
  const p = project(r.p), who = contact(p), L = [], inc = r.items.filter((i) => i.kind === "inc"), ex = r.items.filter((i) => i.kind === "extra");
  const f = msOf(r), n = f && roundOf(f);
  if (inc.length) L.push(`${n?.left > 0 ? `Part of your ${ordinal(n.next)} round of changes on ${f.name}` : "Part of what we agreed"}, so no extra cost: ${listOf(inc.map((i) => low(i.t)))}.`);
  const pay = ex.filter((i) => i.out === "charge"), gift = ex.filter((i) => i.out === "gift");
  pay.forEach((i) => L.push(`On top of what we agreed: ${low(i.t)}. It’s about ${hours(num(i.hours))}, so ${money(full(i))}.${off(i) ? ` I’ve taken ${num(i.disc)}% off, which makes it ${money(total(i))}.` : ""}`));
  if (gift.length) L.push(`On me, no charge: ${listOf(gift.map((i) => low(i.t)))}.`);
  return `Hi ${who},\n\n${L.join("\n\n")}\n\n${pay.length && r.how !== "add" ? "It’s all on your page. You can say yes, do it later or skip it" : "You can see it on your page"}: ${pageLink(p)}`;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function sendRequest(r) {
  const p = project(r.p);
  r.status = "sent"; r.sentAt = S.now;
  const inc = r.items.filter((i) => i.kind === "inc"), m = msOf(r), f = m || currentPhase(p);
  r.ms = m?.id || null;
  if (inc.length && f) {
    const n = m && roundOf(m);
    if (n?.left > 0) { m.open = true; r.round = n.next; }
    if (f.status === "done" && !f.invoiced) f.status = "doing";
    inc.forEach((i) => f.tasks.push({ t: i.t, done: false, tag: r.round ? `Round ${r.round}` : "Included" }));
  }
  if (inc.length) log(p, "extra", `Included at no charge: ${listOf(inc.map((i) => low(i.t)))}`, { sub: f ? `In ${f.name}` : "", share: true, now: "always" });
  r.items.filter((i) => i.kind === "extra").forEach((i) => {
    i.status = i.out === "charge" ? "waiting" : i.out;
    if (i.out === "charge" && r.how === "add") approve(i.id, "", "added", (r.agreed || "").trim());
    else if (i.out === "charge") log(p, "extra", `Asked ${contact(p)} to approve ${i.t}, ${money(total(i))}`, { sub: `${hours(num(i.hours))}${off(i) ? `, ${num(i.disc)}% off` : ""}`, share: true, now: "always" });
    else if (i.out === "gift") log(p, "extra", `Gift: ${i.t}`, { sub: `Worth ${money(full(i))}, no charge`, share: true, now: "always" });
    else log(p, "extra", `Kept private: ${i.t}`, { sub: `${hours(num(i.hours))}, no charge` });
    if (i.kind === "extra" && i.out === "gift" && f) f.tasks.push({ t: i.t, done: false, tag: "Gift", extra: i.id });
  });
  statusChanged(p);
}
// how: "page" (they pressed Approve), "call" (they said yes elsewhere) or "added" (no approval was needed).
function approve(id, name, how, agreed) {
  const { i, p } = findItem(id);
  i.status = "approved"; i.by = name; i.at = S.now; i.how = how || "page"; i.price = total(i); i.agreed = agreed || "";
  log(p, "extra", how === "added" ? `Extra work added: ${i.t}, ${money(i.price)}` : `${name} approved ${i.t}, ${money(i.price)}`, { who: how === "page" || !how ? name : "Sam", sub: how === "added" ? (i.agreed ? `Agreed: ${i.agreed}` : "No approval asked") : how === "call" ? "Agreed elsewhere, saved by Sam" : "Typed their name on the page", share: true, now: "always" });
  // It becomes a milestone, with a task to track its time. A project without milestones only gets the task.
  const hasMs = milestones(p).some((x) => !x.extra);
  const f = entry({ id: i.id, ms: hasMs, color: hasMs ? freeHue(p) : null, name: i.t, hours: num(i.hours), due: i.due || addDays(today(), 6), amount: i.price, extra: i.id, tasks: /booking form/i.test(i.t) ? ["Form layout", "Send bookings to email", "Test a booking"].map((t) => ({ t, done: false })) : [] });
  const last = p.phases[p.phases.length - 1];
  if (hasMs && last?.status === "todo" && !i.due) { if (last.due < f.due) f.due = last.due; p.phases.splice(p.phases.length - 1, 0, f); } else p.phases.push(f);
  statusChanged(p);
  // A new milestone the client just paid for shows at once, in both update modes.
  if (p.page.live && !p.page.live.phases.some((x) => x.id === f.id)) p.page.live.phases.splice(Math.max(0, p.phases.indexOf(f)), 0, { ...f, due: i.due || null, tasks: f.tasks.map((t) => ({ ...t })) });
  if (how !== "call" && how !== "added") notify({ kind: "approved", item: id, t: `${name} approved ${money(i.price)} for “${i.t}”.` });
}
function decide(id, status) {
  const { i, p } = findItem(id);
  i.status = status; i.at = S.now;
  log(p, "extra", `${contact(p)} chose ${status === "later" ? "Do it later" : "Skip it"}: ${i.t}`, { who: contact(p), sub: "Nothing is charged", share: true, now: "always" });
  notify({ kind: status, item: id, t: `${contact(p)} chose ${status === "later" ? "“Do it later”" : "“Skip it”"} for “${i.t}”. Nothing is charged.` });
}
function ask(id, who, t) {
  const { i, p } = findItem(id);
  i.msgs.push({ who, t, at: S.now });
  log(p, "extra", who === "client" ? `${contact(p)} asked about ${i.t}` : `Sam replied about ${i.t}`, { who: who === "client" ? contact(p) : "Sam", sub: t, share: true, now: "always" });
  if (who === "client") notify({ kind: "question", item: id, t: `${contact(p)} asked about “${i.t}”: ${t}` });
}
function reprice(id, v) {
  const { i, p } = findItem(id), was = total(i);
  if (i.status === "waiting" || i.status === "later" || i.status === "skipped") i.prev = { hours: i.hours, total: total(i) };
  Object.assign(i, { hours: v.hours, rate: v.rate, disc: v.disc, status: "waiting" });
  log(p, "extra", `New price for ${i.t}: ${money(was)} to ${money(total(i))}`, { sub: `${contact(p)} has to approve again`, share: true, now: "always" });
}
function notify(n) { S.notes.unshift({ id: uid(), at: S.now, read: false, ...n }); S.pop = S.notes[0].id; }

function startTimer(t, p, ph) {
  if (S.timer) stopTimer();
  S.timer = { t, p, ph, at: Date.now() };
  const pr = project(p), f = pr?.phases.find((x) => x.id === ph);
  if (f && f.status === "todo") setStatus(pr, f, "doing");
}
function stopTimer() {
  const x = S.timer; if (!x) return;
  S.entries.push({ id: uid(), p: x.p, ph: x.ph, t: x.t, d: today(), s: nowHour(), h: Math.max(1 / 3600, (Date.now() - x.at) / 36e5) });
  S.timer = null;
}

/* ---------- invoice ---------- */
const feeBilled = (p) => sumOf(S.invoices.filter((v) => v.p === p.id).flatMap((v) => v.lines.filter((l) => l.fee)), "amt");
const feeLeft = (p) => (hasFee(p) ? Math.max(0, round2(p.fee - feeBilled(p))) : 0);
// A fixed fee is billed milestone by milestone. Finished ones are ready; the rest can be ticked early.
// Like Toggl today, the total never goes over what is left of the fee.
function feeLines(p) {
  let left = feeLeft(p); const out = [], L = milestones(p).filter((f) => !f.extra);
  const put = (l) => { const amt = Math.min(l.amt, left); if (amt > 0) { left = round2(left - amt); out.push({ ...l, amt, fee: true }); } };
  L.filter((f) => f.amount && !f.invoiced).forEach((f) => put({ id: f.id, t: f.name, sub: f.status === "done" ? "Milestone done" : `Milestone, due ${dShort(f.due)}`, amt: f.amount, ready: f.status === "done" }));
  put({ id: "rest", t: L.some((f) => f.amount) ? "Rest of the fee" : "Fixed fee", sub: L.length ? "Not on a milestone" : "", amt: left, ready: L.length ? L.every((f) => f.status === "done") : !!p.completed || allDone(p) });
  return out;
}
const okText = (i) => (i.how === "added" ? `Added ${dShort(i.at)}${i.agreed ? `. Agreed: ${i.agreed}` : ""}` : `Approved by ${i.by}, ${dShort(i.at)}${i.how === "call" ? " (agreed elsewhere)" : ""}`);
// What can go on an invoice. "all" adds milestones that aren't finished yet.
function charges(pid, all) {
  const p = project(pid), out = [];
  if (!p) return out;
  if (hasFee(p)) out.push(...feeLines(p).filter((l) => all || l.ready));
  else {
    const h = Math.round((agreedHours(p) - (p.billed || 0)) * 4) / 4;
    if (h > 0) out.push({ id: "time", t: p.name, sub: "Tracked time on the agreed work", h, rate: p.rate, amt: h * p.rate });
  }
  extras(pid).filter((i) => !i.invoiced).reverse().forEach((i) => {
    if (i.status === "approved") {
      out.push({ id: i.id, t: i.t, sub: okText(i), h: num(i.hours), rate: num(i.rate), amt: full(i), extra: true });
      if (off(i)) out.push({ id: i.id + "-d", of: i.id, t: `Discount, ${num(i.disc)}% on ${low(i.t)}`, sub: "", amt: -off(i), extra: true });
    }
    if (i.status === "gift") out.push({ id: i.id, t: i.t, sub: `Gift, worth ${money(full(i))}`, h: num(i.hours), rate: null, amt: 0, extra: true, gift: true });
  });
  return out;
}
function makeInvoice(pid, skip) {
  const p = project(pid), lines = charges(pid, true).filter((l) => !skip.includes(l.of || l.id));
  const inv = { id: "INV-" + String(S.invNo++).padStart(3, "0"), p: pid, client: p.client, on: today(), due: addDays(today(), 14), status: "Draft", lines, total: lines.reduce((a, l) => a + l.amt, 0) };
  lines.forEach((l) => { if (l.id === "time") p.billed = (p.billed || 0) + l.h; else if (l.fee) { const f = p.phases.find((x) => x.id === l.id); if (f) f.invoiced = inv.id; } else if (!l.of) findItem(l.id).i.invoiced = inv.id; });
  S.invoices.unshift(inv);
  log(p, "money", `Invoice ${inv.id} drafted, ${money(inv.total)}`, { sub: lines.filter((l) => !l.of).map((l) => l.t).join(", ") });
  return inv;
}

function setInvoice(v, s) { v.status = s; const p = project(v.p); if (p) log(p, "money", s === "Paid" ? `Invoice ${v.id} paid, ${money(v.total)}` : `Invoice ${v.id} is final, ${money(v.total)}`, { share: true, now: "auto" }); }

/* ---------- time passing between steps ----------
   Work that Sam would have done off screen. It only adds what the choices so far allow. */
const SCRIPT = [
  ["design", "Moodboard", "2027-01-05", 9, 3], ["design", "Homepage", "2027-01-06", 10, 3], ["design", "Homepage", "2027-01-07", 9, 2], ["design", "Menu page", "2027-01-11", 9, 3], ["design", "Menu page", "2027-01-13", 13, 3],
  ["build", "Set up", "2027-01-20", 9, 2], ["build", "Pages", "2027-01-25", 9, 3], ["build", "Pages", "2027-01-27", 14, 2], ["build", "Pages", "2027-02-02", 9.5, 2], ["build", "Phone layout", "2027-02-03", 13, 2],
  ["build", "Phone layout", "2027-02-05", 13, 3], ["build", "Changes Maya asked for", "2027-02-08", 9, 3], ["build", "Changes Maya asked for", "2027-02-09", 9, 3],
  ["launch", "Testing", "2027-02-11", 12, 2], ["launch", "Domain and handover", "2027-02-12", 9, 4],
];
function passTime(to) {
  const p = project("cafe"), before = (d, h) => `${d}T${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}` <= to;
  if (S.timer) stopTimer();
  S.now = to;
  const put = (key, ph, t, d, s, h) => { if (!S.done[key] && before(d, s + h)) { S.done[key] = 1; S.entries.push({ id: uid(), p: "cafe", ph, t, d, s, h }); } };
  SCRIPT.forEach(([ph, t, d, s, h], n) => put("s" + n, ph, t, d, s, h));
  extras("cafe").forEach((i) => {
    const h = num(i.hours);
    if (i.status === "approved") { if (h > 2) put(i.id + "a", i.id, i.t, "2027-02-10", 9, h - 2); put(i.id + "b", i.id, i.t, "2027-02-11", 9, Math.min(2, h)); }
    if (i.status === "gift") put(i.id + "g", i.id, i.t, "2027-02-11", 19, h);
  });
  OTHER.forEach(([pid, t, d, s, h], n) => { if (!S.done["o" + n] && before(d, s + h)) { S.done["o" + n] = 1; S.entries.push({ id: uid(), p: pid, ph: null, t, d, s, h }); } });
  const st = (id, s, at) => { const f = p?.phases.find((x) => x.id === id); if (f && f.status !== "done" && f.status !== s) setStatus(p, f, s, at); };
  if (to >= "2027-01-14") st("design", "done", "2027-01-14T16:00");
  if (to >= "2027-01-20") st("build", "doing", "2027-01-20T09:00");
  // By February, the first two parts of Build are finished.
  if (to >= "2027-02-04") p?.phases.find((f) => f.id === "build")?.tasks.slice(0, 2).forEach((t) => (t.done = true));
  const used = (id) => { const f = p?.phases.find((x) => x.id === id); if (f && f.rounds && !f.used) f.used = 1; };
  if (to >= "2027-01-14") used("design");
  if (to >= "2027-01-30") used("build");
  if (to >= "2027-02-10") { st("build", "done", "2027-02-10T12:00"); st("launch", "doing", "2027-02-11T09:00"); p?.phases.forEach((f) => { if (f.open) roundDone(p, f); }); }
  extras("cafe").forEach((i) => {
    if (i.status === "approved" && to >= "2027-02-11T12") { st(i.id, "doing", "2027-02-10T13:00"); st(i.id, "done", "2027-02-11T11:00"); }
    if (i.status === "gift" && to >= "2027-02-12") p.phases.forEach((f) => f.tasks.forEach((t) => { if (t.extra === i.id) t.done = true; }));
  });
  if (to >= "2027-02-12T13") st("launch", "done", "2027-02-12T13:00");
  if (p) statusChanged(p);
  S.projects.forEach(lateNotes);
}
const OTHER = [
  ["brand", "Logo sketches", "2027-01-08", 10, 2.5], ["brand", "Type tests", "2027-01-15", 10, 3], ["brand", "Colour system", "2027-02-01", 9, 3], [null, "Email", "2027-02-01", 13, 0.5],
  ["brand", "Brand guide", "2027-02-04", 10, 3], [null, "Email", "2027-02-04", 14, 0.5], ["brand", "Brand guide", "2027-02-05", 9, 1.5], ["brand", "Client review", "2027-02-09", 14, 1], [null, "Email", "2027-02-11", 11, 0.5],
];

/* ---------- the eight steps of the story ---------- */
const mainItem = () => S.requests.find((r) => r.id === "mail")?.items.find((i) => i.kind === "extra");
const STEPS = [
  { id: "agree", done: "The fee and milestones are saved, and they show in Tasks too. Next, Maya gets her link.", title: "Set the price and milestones", now: "2027-01-04T09:30",
    route: { page: "projects" },
    goal: () => { const p = project("cafe"); return !!(p && milestones(p).length); },
    hint: () => { const p = project("cafe"); return !p ? "Maya has signed the contract. Press New and create her project." : !hasFee(p) && !milestones(p).length ? "In Settings, edit Billable and choose a fixed fee of $2,000." : "Press Add milestone. Add as many as you need, or use the template."; },
    script: () => { const p = project("cafe") || newProject({ id: "cafe", name: "Café website", client: "Olive Café", est: 40 }); if (!milestones(p).length) { if (!hasFee(p)) setBilling(p, { kind: "fee", fee: 2000 }); fillMilestones(p); } } },
  { id: "share", done: "Maya has her link. She can open it any time, and has nothing to sign.", title: "Send the client one link", now: "2027-01-04T10:00",
    route: { page: "project", id: "cafe", tab: "settings" },
    goal: () => !!project("cafe")?.page.live,
    hint: () => (S.ui.sheet ? "Check what Maya will see, then share it." : "Press Client page, beside Invite."),
    script: () => sendPage(project("cafe")) },
  { id: "work", done: "Sorted, and saved in the log under Timeline.", title: "Track the work", now: "2027-02-05T11:00",
    route: { page: "timer" },
    goal: () => !risk(project("cafe")),
    hint: () => (S.route.page !== "project" ? "A month later, Toggl warns you that Build may be late. Only you are told. Open it from the notice." : "Build no longer fits before Monday. Move the date, then choose: just update it, or ask Maya to approve."),
    script: () => { const p = project("cafe"), f = p.phases.find((x) => x.id === "build"); if (f) moveDate(p, f, { due: "2027-02-10", how: "tell", why: "" }); S.pop = null; } },
  { id: "request", done: "Sent. Next, see it the way Maya does.", title: "Sort what Maya asked for", now: "2027-02-05T11:20",
    arrive: () => { if (!S.requests.some((r) => r.id === "mail")) gmailDraft(project("cafe")); },
    route: { page: "extra" },
    goal: () => S.requests.find((r) => r.id === "mail")?.status === "sent",
    hint: () => (S.ui.sheet ? "Mark each thing as included or extra, price the booking form (5 hours, 10% off), then choose if Maya must approve." : "Maya emailed three requests. The Gmail button saved them under Bill, Extra work. Open the draft."),
    script: () => { const r = S.requests.find((x) => x.id === "mail"); r.items.forEach((i, n) => { if (!i.kind) i.kind = n < 2 ? "inc" : "extra"; if (i.kind === "extra" && !num(i.hours)) Object.assign(i, { hours: "5", disc: "10" }); }); r.msg = r.msg || compose(r); sendRequest(r); } },
  { id: "decide", done: "Maya has answered. Next, see what Sam gets.", title: "Maya decides", now: "2027-02-05T14:10", view: "maya",
    route: { page: "extra" },
    goal: () => (!mainItem() || mainItem().status !== "waiting") && !project("cafe").move,
    hint: () => (S.view === "maya" ? "You are Maya, on the same link, with no account. Her answer is saved with her name and the date." : "Switch to Maya to answer."),
    script: () => { const p = project("cafe"); if (p.move) answerMove(p, true, "Maya"); if (mainItem()?.status === "waiting") approve(mainItem().id, "Maya"); } },
  { id: "start", done: "The extra work is running, with its own milestone and task. Six days pass.", title: "Start the extra work", now: "2027-02-05T14:20", view: "you",
    route: { page: "timer" },
    goal: () => { const i = mainItem(); return i?.status !== "approved" || project("cafe").phases.find((f) => f.id === i.id)?.status !== "todo"; },
    hint: () => (mainItem()?.status === "approved" ? "The yes is in your notifications. Choose “Start now” to begin tracking." : "Maya didn’t say yes, so nothing is charged and the project carries on."),
    script: () => { const i = mainItem(), p = project("cafe"), f = p.phases.find((x) => x.id === i.id); if (f) setStatus(p, f, "doing"); S.pop = null; S.notes.forEach((n) => (n.read = true)); } },
  { id: "favour", done: "The gift is on Maya’s page with what it was worth.", title: "Do a small favour", now: "2027-02-11T14:30",
    route: { page: "extra" },
    goal: () => extras("cafe").some((i) => i.out === "gift"),
    hint: () => (S.ui.sheet ? "Mark it as extra work, choose Gift, and enter 2 hours." : "Six days later, Maya asks on WhatsApp: can you swap two dish photos? Press New extra work."),
    script: () => { const p = project("cafe"), r = { id: uid(), p: p.id, source: "Added by you", status: "draft", at: S.now, text: "Swap two dish photos", items: [Object.assign(newItem("Photo swap", p), { kind: "extra", out: "gift", hours: "2" })] }; S.requests.unshift(r); sendRequest(r); } },
  { id: "invoice", done: "The project is complete, and every line on the invoice is one Maya has already seen.", title: "Complete it and get paid", now: "2027-02-12T17:00",
    route: { page: "project", id: "cafe", tab: "tasks" },
    goal: () => !!project("cafe").completed && S.invoices.some((v) => v.p === "cafe"),
    hint: () => (!project("cafe").completed ? "The work is done. Press Complete project. Toggl suggests it, but never does it for you." : "Now create the invoice. Everything billable is ready."),
    script: () => { const p = project("cafe"); if (!p.completed) complete(p); if (charges("cafe").length) makeInvoice("cafe", []); } },
];

const PAGE = { mode: "auto", note: "", waiting: "", tasks: false, pct: true, hist: true, live: null, updated: null };
const base = () => {
  S = {
    v: 4, seq: 1, step: 0, now: STEPS[0].now, view: "you", route: { page: "projects" }, ui: {}, marks: false,
    clients: [{ id: "north", name: "Northpath Studio", contact: "Ines" }, { id: "olive", name: "Olive Café", contact: "Maya" }, { id: "books", name: "Bell Street Books", contact: "Tom" }],
    projects: [{ id: "brand", name: "Brand refresh", client: "north", color: "magenta", est: 60, rate: 60, billing: "hourly", fee: 0, billed: 16, on: "2026-12-14", desc: "", completed: null, move: null, log: [], phases: [], page: { ...PAGE } }],
    entries: [["2026-12-14", "Kick-off and research"], ["2026-12-16", "Mood and direction"]].map(([d, t], n) => ({ id: "b" + n, p: "brand", ph: null, t, d, s: 9, h: 8 })), requests: [], notes: [], pop: null, invoices: [{ id: "INV-011", p: "brand", client: "north", on: "2026-12-18", due: "2027-01-01", status: "Paid", total: 960, lines: [{ id: "time", t: "Brand refresh", sub: "Tracked time", h: 16, rate: 60, amt: 960 }] }], invNo: 12, timer: null, done: {},
  };
  smallJob();
  return S;
};
// The other way of working: a small job with no milestones. Extra work is a task tagged Extra, added without asking.
function smallJob() {
  const end = S.now, p = { id: "flyer", name: "Spring sale flyer", client: "books", color: "teal", est: 6, rate: 50, billing: "hourly", fee: 0, on: "2026-12-28", desc: "One flyer, print and web", completed: null, move: null, log: [], phases: [], page: { ...PAGE } };
  S.projects.push(p); S.now = "2026-12-28T10:00"; log(p, "note", "Project created"); setBilling(p, { kind: "fee", fee: 300 });
  p.phases.push(entry({ id: "fl-design", name: "Flyer design", hours: 4, due: "2027-02-19", tasks: ["Sketch", "Colours", "Final layout"].map((t) => ({ t, done: false })) }), entry({ id: "fl-print", name: "Print files", hours: 2, due: "2027-02-24", tasks: ["Print version", "Web version"].map((t) => ({ t, done: false })) }));
  S.now = "2026-12-28T10:20"; sendPage(p); S.now = "2026-12-29T09:00"; setStatus(p, p.phases[0], "doing"); p.phases[0].tasks[0].done = p.phases[0].tasks[1].done = true;
  S.entries.push({ id: "f0", p: "flyer", ph: "fl-design", t: "Sketch and colours", d: "2026-12-29", s: 9, h: 2 });
  S.now = "2026-12-30T15:00"; p.page.waiting = "Final sale prices"; sendPage(p);
  S.now = "2026-12-31T11:00"; const r = { id: uid(), p: p.id, how: "add", agreed: "WhatsApp, 31 Dec", source: "Added by you", status: "draft", at: S.now, text: "Story-size version", items: [Object.assign(newItem("Story-size version", p), { kind: "extra", hours: "1", due: "2027-02-24" })] };
  S.requests.unshift(r); sendRequest(r); S.now = end;
}

function enter(n) {
  const s = STEPS[n];
  S.step = n; S.ui = {}; S.cp = "cafe";
  if (s.now > S.now) passTime(s.now);
  s.arrive?.();
  S.view = s.view || "you";
  S.route = { ...s.route };
}
// Forward keeps every choice made so far and fills in only what was skipped. Back starts the story again up to that step.
function goStep(n) {
  if (n <= S.step) { const m = S.marks; base(); S.marks = m; enter(0); }
  while (S.step < n) { if (!STEPS[S.step].goal()) STEPS[S.step].script(); enter(S.step + 1); }
}
