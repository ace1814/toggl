// The prototype's data and rules. No drawing happens here.
// In this file a project's "phases" are its main Toggl tasks, and "tasks" inside them are subtasks.
// Story: Sam (freelancer) builds a café website for Maya (client). All names and numbers are made up.

const KEY = "extra-work-2";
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
const currentPhase = (p) => p.phases.find((f) => f.status === "doing") || p.phases.find((f) => f.status === "todo");
const phaseName = (p, id) => p.phases.find((f) => f.id === id)?.name || findItem(id).i?.t || "";
const agreedHours = (p) => S.entries.filter((e) => e.p === p.id && !findItem(e.ph).i).reduce((a, e) => a + e.h, 0);
// Three free hours each working day, today included. In the real product this comes from the calendar.
const freeBefore = (due) => { let n = 0; for (let d = today(); d <= due; d = addDays(d, 1)) if (day(d).getDay() % 6) n += 3; return n; };

// What waits for the freelancer: requests to sort and questions to answer.
const asked = (i) => i.status === "waiting" && i.msgs?.length > 0 && i.msgs[i.msgs.length - 1].who === "client";
const needsYou = (pid) => S.projects.filter((p) => !pid || p.id === pid).flatMap((p) => [...requests(p.id).filter((r) => r.status === "draft"), ...extras(p.id).filter(asked)]);

// The deadline warning: private, 3 days before, or earlier when the hours no longer fit.
function risk(p) {
  const f = p.phases.find((x) => x.status === "doing" && x.due);
  if (!f || p.quiet === f.id + f.due) return null;
  const left = Math.max(0, f.hours - logged(p.id, f.id)), free = freeBefore(f.due), days = gap(today(), f.due);
  if (left <= free && days > 3) return null;
  return { f, left, free, tight: left > free };
}

/* ---------- the client's page ----------
   The client sees a saved copy, never the live project. Status changes go out by themselves in
   "Automatic" mode. Dates always wait until the freelancer sends them. */
const pageCopy = (p) => ({ phases: p.phases.map(({ id, name, status, due, extra, tasks }) => ({ id, name, status, due, extra, tasks: tasks.map((t) => ({ t: t.t, done: t.done })) })), rounds: { ...p.rounds }, note: p.page.note, waiting: p.page.waiting, tasks: p.page.tasks });
function sendPage(p) { p.page.live = pageCopy(p); p.page.updated = S.now; }
function statusChanged(p) {
  if (!p.agreement || !p.page.live || p.page.mode !== "auto") return;
  const old = Object.fromEntries(p.page.live.phases.map((f) => [f.id, f.due])), c = pageCopy(p);
  c.phases.forEach((f) => { if (f.id in old) f.due = old[f.id]; });
  c.note = p.page.live.note; c.waiting = p.page.live.waiting; c.tasks = p.page.live.tasks;
  p.page.live = c; p.page.updated = S.now;
}
const STATUS = { todo: "Not started", doing: "In progress", done: "Done" };
function pending(p) {
  const L = p.page.live, out = [];
  if (!p.agreement) return out;
  if (!L) return ["The page has not been shared yet"];
  p.phases.forEach((f) => {
    const o = L.phases.find((x) => x.id === f.id);
    if (!o) return out.push(`New task: ${f.name}`);
    if (o.status !== f.status) out.push(`${f.name}: ${STATUS[f.status].toLowerCase()}`);
    if (o.due !== f.due) out.push(`${f.name} moves to ${dFull(f.due)}`);
  });
  if (L.rounds.used !== p.rounds.used || L.rounds.open !== p.rounds.open) out.push("Rounds of changes");
  if (L.note !== p.page.note) out.push(p.page.note ? "Your note" : "Note removed");
  if (L.waiting !== p.page.waiting) out.push("What you need from them");
  if (L.tasks !== p.page.tasks) out.push(p.page.tasks ? "Subtasks shown" : "Subtasks hidden");
  return out;
}

/* ---------- actions ---------- */
function newProject({ name, client, est, id, draft, priv }) {
  let c = S.clients.find((x) => x.name.toLowerCase() === client.trim().toLowerCase());
  if (!c && client.trim()) S.clients.push((c = { id: uid(), name: client.trim(), contact: /^olive café$/i.test(client.trim()) ? "Maya" : "" }));
  const p = { id: id || uid(), name: name.trim(), client: c?.id || null, shared: !priv, draft: !!draft, color: "teal", est: num(est), rate: 50, agreement: null, rounds: { used: 0, open: false }, phases: [], page: { mode: "auto", note: "", waiting: "", tasks: false, live: null, updated: null } };
  S.projects.unshift(p);
  return p;
}
function agree(p, a) {
  p.agreement = { hours: num(a.hours), rounds: num(a.rounds), rate: num(a.rate), left: a.left, contract: a.contract, on: today(), confirmed: p.agreement?.confirmed || null };
  p.est = p.agreement.hours; p.rate = p.agreement.rate;
}
const PHASES = [
  { id: "design", name: "Design", part: 0.35, days: 11, tasks: ["Moodboard", "Homepage", "Menu page"] },
  { id: "build", name: "Build", part: 0.5, days: 35, tasks: ["Set up", "Pages", "Phone layout"] },
  { id: "launch", name: "Launch", part: 0.15, days: 39, tasks: ["Testing", "Domain", "Handover"] },
];
function addPhases(p) {
  p.phases = PHASES.map((f) => ({ id: p.id === "cafe" ? f.id : uid(), name: f.name, hours: Math.round((p.est || 40) * f.part * 2) / 2, due: addDays(monday(today()), f.days), status: "todo", tasks: f.tasks.map((t) => ({ t, done: false })) }));
}
function setStatus(p, f, s) { f.status = s; if (s === "done") f.tasks.forEach((t) => (t.done = true)); statusChanged(p); }
function roundDone(p) { p.rounds.used++; p.rounds.open = false; statusChanged(p); }

const newItem = (t, p) => ({ id: uid(), t, kind: null, out: "charge", hours: "", rate: String(p.agreement?.rate || p.rate || 50), disc: "", why: "asked", status: null, msgs: [], prev: null });
function gmailDraft(p) {
  const r = { id: "mail", p: p.id, source: "Gmail", status: "draft", at: S.now, items: ["Menu on one page", "Brighter top photo", "Booking form"].map((t) => newItem(t, p)),
    text: "Hey! Showed the site to my sister last night, she loves it. Few things though. Can the menu be on one page instead of three? And the big photo at the top feels a bit dark. Also, could people book a table from the site? Even something simple.\n\nIs that all part of what we agreed, or does it cost extra? Trying to keep an eye on the budget before we open." };
  S.requests.unshift(r);
  return r;
}
// The message is written from the choices, and the freelancer can edit it before copying.
function compose(r) {
  const p = project(r.p), who = contact(p), L = [], inc = r.items.filter((i) => i.kind === "inc"), ex = r.items.filter((i) => i.kind === "extra");
  const n = p.rounds.used + 1, within = n <= (p.agreement?.rounds || 0);
  if (inc.length) L.push(`${within ? `Part of your ${ordinal(n)} round` : "Part of what we agreed"}, so no extra cost: ${listOf(inc.map((i) => low(i.t)))}.`);
  const pay = ex.filter((i) => i.out === "charge"), gift = ex.filter((i) => i.out === "gift");
  pay.forEach((i) => L.push(`On top of what we agreed: ${low(i.t)}. It’s about ${hours(num(i.hours))}, so ${money(full(i))}.${off(i) ? ` I’ve taken ${num(i.disc)}% off, which makes it ${money(total(i))}.` : ""}`));
  if (gift.length) L.push(`On me, no charge: ${listOf(gift.map((i) => low(i.t)))}.`);
  return `Hi ${who},\n\n${L.join("\n\n")}\n\n${pay.length ? "It’s all on your page. You can say yes, do it later or skip it" : "You can see it on your page"}: ${pageLink(p)}`;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function sendRequest(r) {
  const p = project(r.p);
  r.status = "sent"; r.sentAt = S.now;
  const inc = r.items.filter((i) => i.kind === "inc"), f = currentPhase(p) || p.phases[p.phases.length - 1];
  if (inc.length && f) {
    const n = p.rounds.used + 1;
    if (n <= (p.agreement?.rounds || 0)) p.rounds.open = true;
    inc.forEach((i) => f.tasks.push({ t: i.t, done: false, tag: p.rounds.open ? `Round ${n}` : "Included" }));
  }
  r.items.filter((i) => i.kind === "extra").forEach((i) => {
    i.status = i.out === "charge" ? "waiting" : i.out;
    if (i.out === "gift" && f) f.tasks.push({ t: i.t, done: false, tag: "Gift", extra: i.id });
  });
  statusChanged(p);
}
function approve(id, name, how) {
  const { i, p } = findItem(id);
  i.status = "approved"; i.by = name; i.at = S.now; i.how = how || "page"; i.price = total(i);
  const f = { id: i.id, name: i.t, hours: num(i.hours), due: addDays(today(), 6), status: "todo", extra: i.id, tasks: /booking form/i.test(i.t) ? ["Form layout", "Send bookings to email", "Test a booking"].map((t) => ({ t, done: false })) : [{ t: i.t, done: false }] };
  const last = p.phases[p.phases.length - 1];
  if (last && last.status === "todo") { if (last.due < f.due) f.due = last.due; p.phases.splice(p.phases.length - 1, 0, f); } else p.phases.push(f);
  statusChanged(p);
  // A new task the client just paid for shows at once, in both update modes.
  if (p.page.live && !p.page.live.phases.some((x) => x.id === f.id)) p.page.live.phases.splice(Math.max(0, p.phases.indexOf(f)), 0, { id: f.id, name: f.name, status: f.status, due: null, extra: f.extra, tasks: [] });
  if (how !== "call") notify({ kind: "approved", item: id, t: `${name} approved ${money(i.price)} for “${i.t}”.` });
}
function decide(id, status) {
  const { i, p } = findItem(id);
  i.status = status; i.at = S.now;
  notify({ kind: status, item: id, t: `${contact(p)} chose ${status === "later" ? "“Do it later”" : "“Skip it”"} for “${i.t}”. Nothing is charged.` });
}
function ask(id, who, t) {
  const { i, p } = findItem(id);
  i.msgs.push({ who, t, at: S.now });
  if (who === "client") notify({ kind: "question", item: id, t: `${contact(p)} asked about “${i.t}”: ${t}` });
}
function reprice(id, v) {
  const { i } = findItem(id);
  if (i.status === "waiting" || i.status === "later" || i.status === "skipped") i.prev = { hours: i.hours, total: total(i) };
  Object.assign(i, { hours: v.hours, rate: v.rate, disc: v.disc, status: "waiting" });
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
function charges(pid) {
  const p = project(pid), out = [];
  if (!p) return out;
  const h = Math.round((agreedHours(p) - (p.billed || 0)) * 4) / 4;
  if (h > 0) out.push({ id: "time", t: p.name, sub: "Tracked time on the agreed work", h, rate: p.rate, amt: h * p.rate });
  extras(pid).filter((i) => !i.invoiced).reverse().forEach((i) => {
    if (i.status === "approved") {
      out.push({ id: i.id, t: i.t, sub: `Approved by ${i.by}, ${dShort(i.at)}${i.how === "call" ? " (on a call)" : ""}`, h: num(i.hours), rate: num(i.rate), amt: full(i), extra: true });
      if (off(i)) out.push({ id: i.id + "-d", of: i.id, t: `Discount, ${num(i.disc)}% on ${low(i.t)}`, sub: "", amt: -off(i), extra: true });
    }
    if (i.status === "gift") out.push({ id: i.id, t: i.t, sub: `Gift, worth ${money(full(i))}`, h: num(i.hours), rate: null, amt: 0, extra: true, gift: true });
  });
  return out;
}
function makeInvoice(pid, skip) {
  const p = project(pid), lines = charges(pid).filter((l) => !skip.includes(l.of || l.id));
  const inv = { id: "INV-" + String(S.invNo++).padStart(3, "0"), p: pid, client: p.client, on: today(), due: addDays(today(), 14), status: "Draft", lines, total: lines.reduce((a, l) => a + l.amt, 0) };
  lines.forEach((l) => { if (l.id === "time") p.billed = (p.billed || 0) + l.h; else if (!l.of) findItem(l.id).i.invoiced = inv.id; });
  S.invoices.unshift(inv);
  return inv;
}

/* ---------- time passing between steps ----------
   Work that Sam would have done off screen. It only adds what the choices so far allow. */
const SCRIPT = [
  ["design", "Moodboard", "2027-01-05", 9, 3], ["design", "Homepage", "2027-01-06", 10, 3], ["design", "Homepage", "2027-01-07", 9, 2], ["design", "Menu page", "2027-01-11", 9, 3], ["design", "Menu page", "2027-01-13", 13, 3],
  ["build", "Set up", "2027-01-20", 9, 2], ["build", "Pages", "2027-01-25", 9, 3], ["build", "Pages", "2027-01-27", 14, 2], ["build", "Pages", "2027-02-02", 9.5, 2], ["build", "Phone layout", "2027-02-03", 13, 2],
  ["build", "Phone layout", "2027-02-05", 13, 3], ["build", "Second round of changes", "2027-02-08", 9, 3], ["build", "Second round of changes", "2027-02-09", 9, 3],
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
  const st = (id, s) => { const f = p?.phases.find((x) => x.id === id); if (f && f.status !== "done") { f.status = s; if (s === "done") f.tasks.forEach((x) => (x.done = true)); } };
  if (to >= "2027-01-14") st("design", "done");
  if (to >= "2027-01-20") st("build", "doing");
  if (p && to >= "2027-01-30" && !p.rounds.used) p.rounds.used = 1;
  if (to >= "2027-02-10") { st("build", "done"); st("launch", "doing"); if (p.rounds.open) { p.rounds.used++; p.rounds.open = false; } }
  extras("cafe").forEach((i) => {
    if (i.status === "approved" && to >= "2027-02-11T12") st(i.id, "done");
    if (i.status === "gift" && to >= "2027-02-12") p.phases.forEach((f) => f.tasks.forEach((t) => { if (t.extra === i.id) t.done = true; }));
  });
  if (to >= "2027-02-12T13") st("launch", "done");
  if (p) statusChanged(p);
}
const OTHER = [
  ["brand", "Logo sketches", "2027-01-08", 10, 2.5], ["brand", "Type tests", "2027-01-15", 10, 3], ["brand", "Colour system", "2027-02-01", 9, 3], [null, "Email", "2027-02-01", 13, 0.5],
  ["brand", "Brand guide", "2027-02-04", 10, 3], [null, "Email", "2027-02-04", 14, 0.5], ["brand", "Brand guide", "2027-02-05", 9, 1.5], ["brand", "Client review", "2027-02-09", 14, 1], [null, "Email", "2027-02-11", 11, 0.5],
];

/* ---------- the eight steps of the story ---------- */
const mainItem = () => S.requests.find((r) => r.id === "mail")?.items.find((i) => i.kind === "extra");
const STEPS = [
  { id: "agree", done: "The agreement and the tasks are saved. Next, Maya gets her link.", title: "Agree what’s included", now: "2027-01-04T09:30",
    route: { page: "projects" },
    goal: () => { const p = project("cafe"); return !!(p?.agreement && p.phases.length); },
    hint: () => { const p = project("cafe"); return !p ? "Maya has signed the contract. Press New and create her project." : !p.agreement ? "In Settings, find “What’s included” under Estimate and press +." : !p.phases.length ? "Open Tasks and split the work. The template is quickest." : "The agreement and the tasks are saved."; },
    script: () => { const p = project("cafe") || newProject({ id: "cafe", name: "Café website", client: "Olive Café", est: 40 }); if (!p.agreement) agree(p, { hours: 40, rounds: 2, rate: 50, left: "Table booking form", contract: "drive.example/olive-cafe-contract" }); if (!p.phases.length) addPhases(p); } },
  { id: "share", done: "Maya confirmed it. You both have the same record now.", title: "Send the client one link", now: "2027-01-04T10:00",
    route: { page: "project", id: "cafe", tab: "settings" },
    goal: () => !!project("cafe")?.agreement?.confirmed,
    hint: () => (!project("cafe").page.live ? (S.ui.sheet ? "Check what Maya will see, then share it." : "Press Client page, beside Invite.") : S.view === "you" ? "Now open the page as Maya." : "You are Maya. Read it, then press “Looks right”."),
    script: () => { const p = project("cafe"); if (!p.page.live) sendPage(p); p.agreement.confirmed = { by: "Maya", at: S.now }; } },
  { id: "work", done: "Sorted. Maya only hears about it if you update her page.", title: "Track the work", now: "2027-02-05T11:00",
    route: { page: "timer" },
    goal: () => !risk(project("cafe")),
    hint: () => (S.route.page !== "project" ? "A month later. Your time is tracked as usual. Open the café project to see a private warning." : "Build no longer fits before Monday. Move the deadline, or hide the warning."),
    script: () => { const p = project("cafe"), f = p.phases.find((x) => x.id === "build"); f.due = "2027-02-10"; sendPage(p); } },
  { id: "request", done: "Sent. Next, see it the way Maya does.", title: "Sort what Maya asked for", now: "2027-02-05T11:20",
    arrive: () => { if (!S.requests.some((r) => r.id === "mail")) gmailDraft(project("cafe")); },
    route: { page: "extra" },
    goal: () => S.requests.find((r) => r.id === "mail")?.status === "sent",
    hint: () => (S.ui.sheet ? "Mark each thing as included or extra, then price the booking form: 5 hours, 10% off." : "Maya emailed three requests. The Gmail button saved them under Bill, Extra work. Open the draft."),
    script: () => { const r = S.requests.find((x) => x.id === "mail"); r.items.forEach((i, n) => { if (!i.kind) i.kind = n < 2 ? "inc" : "extra"; if (i.kind === "extra" && !num(i.hours)) Object.assign(i, { hours: "5", disc: "10" }); }); r.msg = r.msg || compose(r); sendRequest(r); } },
  { id: "decide", done: "Maya has answered. Next, see what Sam gets.", title: "Maya decides", now: "2027-02-05T14:10", view: "maya",
    route: { page: "extra" },
    goal: () => !mainItem() || mainItem().status !== "waiting",
    hint: () => (S.view === "maya" ? "You are Maya, on the same link, with no account. Approve, ask, postpone or skip." : "Switch to Maya to answer the request."),
    script: () => { if (mainItem()) approve(mainItem().id, "Maya"); } },
  { id: "start", done: "The extra work is running as its own task. Six days pass.", title: "Start the extra work", now: "2027-02-05T14:20", view: "you",
    route: { page: "timer" },
    goal: () => { const i = mainItem(); return i?.status !== "approved" || project("cafe").phases.find((f) => f.id === i.id)?.status !== "todo"; },
    hint: () => (mainItem()?.status === "approved" ? "The yes is in your notifications. Choose “Start now” to begin tracking." : "Maya didn’t say yes, so nothing is charged and the project carries on."),
    script: () => { const i = mainItem(), p = project("cafe"), f = p.phases.find((x) => x.id === i.id); if (f) setStatus(p, f, "doing"); S.pop = null; S.notes.forEach((n) => (n.read = true)); } },
  { id: "favour", done: "The gift is on Maya’s page with what it was worth.", title: "Do a small favour", now: "2027-02-11T14:30",
    route: { page: "extra" },
    goal: () => extras("cafe").some((i) => i.out === "gift"),
    hint: () => (S.ui.sheet ? "Mark it as extra work, choose Gift, and enter 2 hours." : "Six days later, Maya asks on WhatsApp: can you swap two dish photos? Press New extra work."),
    script: () => { const p = project("cafe"), r = { id: uid(), p: p.id, source: "Added by you", status: "draft", at: S.now, text: "Swap two dish photos", items: [Object.assign(newItem("Photo swap", p), { kind: "extra", out: "gift", hours: "2" })] }; S.requests.unshift(r); sendRequest(r); } },
  { id: "invoice", done: "Every line on this invoice is one Maya has already seen.", title: "Get paid", now: "2027-02-12T17:00",
    route: { page: "invoices" },
    goal: () => S.invoices.some((v) => v.p === "cafe"),
    hint: () => (S.invoices.some((v) => v.p === "cafe") ? "Every line on this invoice is one Maya has already seen." : "The work is done. Open Uninvoiced work, or press New invoice and choose From client work."),
    script: () => makeInvoice("cafe", []) },
];

const base = () => ({
  v: 2, seq: 1, step: 0, now: STEPS[0].now, view: "you", route: { page: "projects" }, ui: {}, marks: false,
  clients: [{ id: "north", name: "Northpath Studio", contact: "Ines" }, { id: "olive", name: "Olive Café", contact: "Maya" }],
  projects: [{ id: "brand", name: "Brand refresh", client: "north", color: "magenta", est: 60, rate: 60, billed: 16, agreement: null, rounds: { used: 0, open: false }, phases: [], page: { mode: "auto", note: "", waiting: "", tasks: false, live: null, updated: null } }],
  entries: [["2026-12-14", "Kick-off and research"], ["2026-12-16", "Mood and direction"]].map(([d, t], n) => ({ id: "b" + n, p: "brand", ph: null, t, d, s: 9, h: 8 })), requests: [], notes: [], pop: null, invoices: [{ id: "INV-011", p: "brand", client: "north", on: "2026-12-18", due: "2027-01-01", status: "Paid", total: 960, lines: [{ id: "time", t: "Brand refresh", sub: "Tracked time", h: 16, rate: 60, amt: 960 }] }], invNo: 12, timer: null, done: {},
});

function enter(n) {
  const s = STEPS[n];
  S.step = n; S.ui = {};
  if (s.now > S.now) passTime(s.now);
  s.arrive?.();
  S.view = s.view || "you";
  S.route = { ...s.route };
}
// Forward keeps every choice made so far and fills in only what was skipped. Back starts the story again up to that step.
function goStep(n) {
  if (n <= S.step) { const m = S.marks; S = base(); S.marks = m; enter(0); }
  while (S.step < n) { if (!STEPS[S.step].goal()) STEPS[S.step].script(); enter(S.step + 1); }
}
