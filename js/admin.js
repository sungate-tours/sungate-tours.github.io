/* admin.js — η εφαρμογή του οδηγού: κρατήσεις, ειδοποιήσεις, πρόγραμμα, χάρτης, τιμές */
{
const { $, $$, esc, money, num } = VT;
const C = VT.cfg;
const F = id => document.getElementById(id);
let B = [], filt = "open", query = "", view = "list", cur = null, big = null;
const inbox = [];
const SEEN = "vt_seen";
const short = s => esc(String(s || "").split(",")[0]);
const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const sameDay = (a, b) => VT.localDate(new Date(a)) === VT.localDate(new Date(b));
const dayLabel = d => { const t = dayStart(), x = dayStart(new Date(d)), k = Math.round((x - t) / 864e5); return k === 0 ? "Σήμερα" : k === 1 ? "Αύριο" : k === -1 ? "Χθες" : new Intl.DateTimeFormat("el-GR", { weekday: "short", day: "numeric", month: "short" }).format(x); };
const pill = s => `<span class="pill p-${esc(s)}">${esc((VT.STATUS[s] || VT.STATUS.new).s)}</span>`;
const legKm = b => (+b.distance_km || 0) * (b.round_trip ? 2 : 1);

/* ---------- ήχος και ειδοποιήσεις ---------- */
let actx = null;
addEventListener("pointerdown", () => { try { actx ||= new AudioContext(); } catch {} }, { once: true });
const beep = () => {
  if (!actx) return;
  try {
    [880, 1320].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime + i * 0.16; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.start(t); o.stop(t + 0.16); });
  } catch {}
};
function notify(type, b) {
  const title = type === "new" ? "Νέα κράτηση" : "Νέο καταθετήριο";
  const text = `${b.code} · ${String(b.from_label).split(",")[0]} → ${String(b.to_label).split(",")[0]} · ${VT.fmtDT(b.pickup_at)}`;
  inbox.unshift({ type, id: b.id, title, text, t: new Date() });
  VT.toast(`${title}: ${text}`);
  beep();
  try { if (Notification.permission === "granted") new Notification(title, { body: text, icon: "icons/icon-192.png", tag: b.id + type }); } catch {}
  paintBell();
}
const paintBell = () => {
  const n = inbox.filter(x => !x.read).length;
  F("bellN").hidden = !n; F("bellN").textContent = n;
  document.title = (n ? `(${n}) ` : "") + "Κρατήσεις · " + C.brand;
};
/* ---------- ειδοποιήσεις push στο κινητό (και με κλειστή εφαρμογή) ---------- */
const b64u = s => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
async function pushSub() { try { const r = await navigator.serviceWorker.ready; return await r.pushManager.getSubscription(); } catch { return null; } }
async function paintPush() {
  const bar = F("pushbar");
  if (VT.isDemo || !("serviceWorker" in navigator)) { bar.hidden = true; return; }
  let html = "";
  if (!("PushManager" in window) || !("Notification" in window)) {
    html = isIOS && !installed() ? '<span><b>Ειδοποιήσεις στο iPhone:</b> πατήστε Κοινοποίηση ⬆ › «Προσθήκη στην οθόνη Αφετηρίας» και ανοίξτε την εφαρμογή από το εικονίδιο.</span>' : "";
  } else if (Notification.permission === "denied") {
    html = '<span><b>Οι ειδοποιήσεις είναι κλειστές.</b> Ανοίξτε τις από τις ρυθμίσεις του κινητού για αυτή την εφαρμογή.</span>';
  } else if (!(await pushSub()) || Notification.permission !== "granted") {
    html = '<span><b>Ειδοποιήσεις στο κινητό</b>Να χτυπάει για κάθε νέα κράτηση και καταθετήριο, ακόμα και με κλειστή εφαρμογή.</span><button type="button" class="btn sun sm" id="pushOn">Ενεργοποίηση</button>';
  }
  bar.innerHTML = html; bar.hidden = !html;
}
async function enablePush(btn) {
  btn.disabled = true; btn.textContent = "Ενεργοποίηση…";
  try {
    if ((await Notification.requestPermission()) !== "granted") throw new Error("Δεν δόθηκε άδεια για ειδοποιήσεις.");
    const r = await navigator.serviceWorker.ready;
    let sub = await r.pushManager.getSubscription();
    if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(await VT.backend.pushKey()) });
    await VT.backend.savePush(sub);
    VT.toast("Έτοιμο. Το κινητό θα ειδοποιεί για κάθε νέα κράτηση και καταθετήριο.");
  } catch (e) { VT.toast("Οι ειδοποιήσεις δεν ενεργοποιήθηκαν: " + e.message, "bad"); }
  paintPush();
}

function renderInbox() {
  let perm = "";
  try { if (VT.isDemo && "Notification" in window && Notification.permission === "default") perm = '<div class="perm"><span>Ειδοποιήσεις και με κλειστή καρτέλα</span><button class="btn sea sm" id="perm">Ενεργοποίηση</button></div>'; } catch {}
  F("inbox").innerHTML = perm + (inbox.length ? inbox.map((x, i) => `<button data-i="${i}"><b>${esc(x.title)}</b><small>${esc(x.text)}</small><small>${esc(VT.fmtTime(x.t))}</small></button>`).join("") : '<p class="empty">Καμία νέα ειδοποίηση. Όταν έρθει κράτηση ή καταθετήριο, θα ακουστεί ήχος και θα εμφανιστεί εδώ.</p>');
}
function detect(first) {
  const seen = VT.LS.get(SEEN, null);
  const now = Object.fromEntries(B.map(b => [b.id, b.status]));
  if (seen) B.forEach(b => {
    if (!seen[b.id]) notify(b.status === "slip" ? "slip" : "new", b);
    else if (seen[b.id] !== "slip" && b.status === "slip") notify("slip", b);
  });
  VT.LS.set(SEEN, now);
}

/* ---------- δεδομένα demo ---------- */
function seedDemo() {
  if (VT.LS.get("vt_demo_seeded", false)) return;
  const slipImg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#f4f6fa"/><rect x="40" y="40" width="520" height="320" rx="16" fill="#fff" stroke="#cfd8e6"/><g fill="#dfe6f0"><rect x="70" y="80" width="220" height="16" rx="8"/><rect x="70" y="120" width="320" height="12" rx="6"/><rect x="70" y="148" width="280" height="12" rx="6"/><rect x="70" y="176" width="300" height="12" rx="6"/><rect x="70" y="290" width="160" height="40" rx="8"/></g><text x="300" y="250" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="700" fill="#b9c6d8">ΔΕΙΓΜΑ</text></svg>`);
  const S = [
    ["ath-air", "ath-center", 0, "14:30", "confirmed", "Μαρία Παπαδάκη", 4, 4],
    ["piraeus", "ath-air", 0, "19:15", "slip", "Daniel Weber", 6, 6],
    ["ath-center", "delphi", 1, "08:00", "confirmed", "Νίκος Αλεξίου", 7, 2, "17:30"],
    ["kifisia", "ath-air", 1, "05:00", "cancelled", "Άννα Μιχαηλίδου", 2, 2],
    ["ath-air", "nafplio", 2, "11:00", "new", "Sophie Martin", 5, 5],
    ["ath-center", "kalampaka", 3, "07:30", "slip", "Γιώργος Σταύρου", 8, 4],
    ["rafina", "ath-air", 4, "06:00", "confirmed", "Ελένη Κωστοπούλου", 3, 3],
    ["ath-air", "glyfada", -1, "16:00", "done", "Marco Rossi", 4, 4],
    ["ath-center", "sounio", -3, "16:30", "done", "Κατερίνα Ρήγα", 6, 0, "21:00"]
  ];
  const list = VT.LS.get("vt_demo_bookings", []), seen = VT.LS.get(SEEN, {}) || {};
  S.forEach(([a, b, d, tm, st, name, pax, bags, ret], i) => {
    const A = VT.asPoint(VT.placeById(a)), Bp = VT.asPoint(VT.placeById(b));
    const day = new Date(); day.setDate(day.getDate() + d);
    const pu = VT.combine(VT.localDate(day), tm), rr = ret ? VT.combine(VT.localDate(day), ret) : null;
    const e = VT.estimate([A, Bp]);
    const q = VT.quote({ from: A, to: Bp, stops: [], km: e.km, min: e.min, pickup: pu.toISOString(), roundTrip: !!ret, returnAt: rr && rr.toISOString(), childSeats: 0 });
    const id = "sample-" + i;
    list.push({ id, sample: true, code: (C.codePrefix || "DR") + "-" + ["K7Q2MA", "P4XN8R", "D9LT3E", "B2WF6H", "N8CZ5P", "M3RV7K", "R6YH2S", "G5TB9J", "S2EP4W"][i],
      status: st, created_at: new Date(+pu - 3 * 864e5).toISOString(), pickup_at: pu.toISOString(), return_at: rr && rr.toISOString(), round_trip: !!ret,
      from_label: A.label, from_lat: A.lat, from_lng: A.lng, to_label: Bp.label, to_lat: Bp.lat, to_lng: Bp.lng, stops: [],
      passengers: pax, luggage: bags, child_seats: 0, distance_km: e.km, duration_min: e.min, path: e.path, route_est: true,
      quote: { lines: q.lines, fixed: q.fixed }, total: q.total, deposit: q.deposit,
      name, phone: "+30 690 555 01" + String(10 + i), email: null, flight: a === "ath-air" ? "A3 6" + (10 + i * 7) : null, notes: null,
      slip_path: st === "slip" || st === "confirmed" || st === "done" ? "katathetirio.jpg" : null, slip_data: st === "slip" || st === "confirmed" || st === "done" ? slipImg : null });
    seen[id] = st;
  });
  VT.LS.set("vt_demo_bookings", list); VT.LS.set(SEEN, seen); VT.LS.set("vt_demo_seeded", true);
}

/* ---------- φόρτωση ---------- */
let busy = false;
async function refresh(first) {
  if (busy) return; busy = true;
  try { B = (await VT.backend.list()) || []; }
  catch (e) { VT.toast("Δεν φόρτωσαν οι κρατήσεις: " + e.message, "bad"); busy = false; return; }
  busy = false;
  detect(first);
  if (cur) cur = B.find(b => b.id === cur.id) || cur;
  render();
}
const render = () => { kpis(); if (view === "list") list(); if (view === "plan") plan(); if (view === "map") mapView(); };

function kpis() {
  const now = new Date(), live = B.filter(b => b.status !== "cancelled");
  const today = live.filter(b => sameDay(b.pickup_at, now) || (b.return_at && sameDay(b.return_at, now)));
  const next = today.filter(b => new Date(b.pickup_at) > now).sort((a, b) => new Date(a.pickup_at) - new Date(b.pickup_at))[0];
  const slip = B.filter(b => b.status === "slip");
  const wk = live.filter(b => b.status === "confirmed" && new Date(b.pickup_at) >= dayStart() && new Date(b.pickup_at) < +dayStart() + 7 * 864e5);
  const mon = B.filter(b => ["confirmed", "done"].includes(b.status) && new Date(b.pickup_at).getMonth() === now.getMonth() && new Date(b.pickup_at).getFullYear() === now.getFullYear());
  const rev = mon.reduce((s, b) => s + +b.total, 0), km = mon.reduce((s, b) => s + legKm(b), 0);
  const K = [
    ["Σήμερα", today.length, next ? `επόμενη ${VT.fmtTime(next.pickup_at)}` : "καμία ακόμα", ""],
    ["Καταθετήρια προς έλεγχο", slip.length, slip.length ? "πατήστε για έλεγχο" : "όλα ελεγμένα", slip.length ? "hot" : "", "slip"],
    ["Επιβεβαιωμένες 7 ημερών", wk.length, "διαδρομές", ""],
    ["Τζίρος μήνα", money(rev), `${mon.length} διαδρομές`, ""],
    ["Χιλιόμετρα μήνα", num(km), "με πελάτες", ""]
  ];
  F("kpis").innerHTML = K.map(([l, v, s, c, f]) => `<div class="kpi ${c}"${f ? ` role="button" tabindex="0" data-f="${f}" style="cursor:pointer"` : ""}><span>${esc(l)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join("");
}

const FILTERS = [["open", "Ενεργές", b => ["new", "slip", "confirmed"].includes(b.status)], ["slip", "Προς έλεγχο", b => b.status === "slip"], ["new", "Χωρίς προκαταβολή", b => b.status === "new"], ["confirmed", "Επιβεβαιωμένες", b => b.status === "confirmed"], ["done", "Ολοκληρωμένες", b => b.status === "done"], ["cancelled", "Ακυρωμένες", b => b.status === "cancelled"], ["all", "Όλες", () => true]];
const row = b => `<button class="brow" data-id="${esc(b.id)}"><span class="when"><b>${esc(VT.fmtTime(b.pickup_at))}</b><small>${esc(dayLabel(b.pickup_at))}</small></span>
  <span class="rt">${short(b.from_label)} → ${short(b.to_label)}${b.round_trip ? " ⇄" : ""}<small>${esc(b.name)} · ${esc(b.passengers)} άτομα · ${num(+b.distance_km)} km · ${esc(b.code)}${b.sample ? '<span class="sample">δείγμα</span>' : ""}</small></span>
  <span class="amt">${money(+b.total)}<small>προκ. ${money(+b.deposit)}</small></span>${pill(b.status)}</button>`;
const empty = t => `<div class="emptyst"><svg aria-hidden="true" style="color:var(--sea)"><use href="#empty-van"/></svg><p>${t}</p></div>`;
function list() {
  F("fchips").innerHTML = FILTERS.map(([k, l, fn]) => `<button data-f="${k}" class="${k === filt ? "on" : ""}">${l}<i>${B.filter(fn).length}</i></button>`).join("");
  const fn = FILTERS.find(x => x[0] === filt)[2], qq = VT.norm(query);
  const past = ["done", "cancelled"].includes(filt);
  const rows = B.filter(fn).filter(b => !qq || VT.norm([b.code, b.name, b.phone, b.from_label, b.to_label].join(" ")).includes(qq))
    .sort((a, b) => (past ? -1 : 1) * (new Date(a.pickup_at) - new Date(b.pickup_at)));
  F("blist").innerHTML = rows.length ? rows.map(row).join("") : empty(query ? "Καμία κράτηση δεν ταιριάζει στην αναζήτηση." : filt === "slip" ? "Κανένα καταθετήριο δεν περιμένει έλεγχο." : "Δεν υπάρχουν κρατήσεις εδώ ακόμα. Μόλις κλείσει κάποιος από το site, θα εμφανιστεί αμέσως.");
}

/* ---------- πρόγραμμα με έλεγχο επικαλύψεων ---------- */
function events() {
  const from = dayStart();
  const ev = [];
  B.filter(b => b.status !== "cancelled").forEach(b => {
    const dur = (+b.duration_min || 30) * 60000;
    ev.push({ b, at: new Date(b.pickup_at), end: new Date(+new Date(b.pickup_at) + dur), ret: false });
    if (b.round_trip && b.return_at) ev.push({ b, at: new Date(b.return_at), end: new Date(+new Date(b.return_at) + dur), ret: true });
  });
  const all = ev.filter(e => e.end >= from).sort((a, b) => a.at - b.at);
  for (let i = 1; i < all.length; i++) {
    const p = all[i - 1], e = all[i];
    if (p.b.id !== e.b.id && +p.end + 30 * 60000 > +e.at) { e.clash = p.b.code; p.clash ||= e.b.code; }
  }
  return all;
}
function plan() {
  const ev = events();
  if (!ev.length) { F("agenda").innerHTML = empty("Δεν υπάρχουν προγραμματισμένες διαδρομές."); return; }
  const days = {};
  ev.forEach(e => (days[VT.localDate(e.at)] ||= []).push(e));
  F("agenda").innerHTML = Object.entries(days).map(([d, es]) => `<div class="day"><h3>${esc(dayLabel(es[0].at))}<small>${esc(VT.fmtDay(es[0].at))} · ${es.length} ${es.length === 1 ? "διαδρομή" : "διαδρομές"} · ${num(es.reduce((s, e) => s + +e.b.distance_km, 0))} km</small></h3>
    ${es.map(e => `<button class="slot s-${esc(e.b.status)}" data-id="${esc(e.b.id)}"><span class="tm">${esc(VT.fmtTime(e.at))}<small>έως ${esc(VT.fmtTime(e.end))}</small></span>
      <span>${e.ret ? '<span class="ret">Επιστροφή</span>' : ""}<b>${e.ret ? short(e.b.to_label) + " → " + short(e.b.from_label) : short(e.b.from_label) + " → " + short(e.b.to_label)}</b><br><small style="color:var(--mute)">${esc(e.b.name)} · ${esc(e.b.passengers)} άτομα · ${esc(e.b.code)}</small>${e.clash ? `<div class="err">Δεν προλαβαίνετε: επικαλύπτεται με ${esc(e.clash)}</div>` : ""}</span>${pill(e.b.status)}</button>`).join("")}</div>`).join("");
}

/* ---------- χάρτης όλων των διαδρομών ---------- */
const TONES = { new: "white", slip: "sun", confirmed: "sky", done: "slate" };
function mapView() {
  const up = B.filter(b => b.status !== "cancelled" && b.status !== "done" && new Date(b.pickup_at) >= dayStart()).sort((a, b) => new Date(a.pickup_at) - new Date(b.pickup_at));
  if (!big) { big = VT.MapView(F("bigmap")); big.onPick(r => r && openDrawer(B.find(b => b.id === r.id))); }
  big.draw(up.map(b => ({ id: b.id, path: b.path?.length ? b.path : [[b.from_lat, b.from_lng], [b.to_lat, b.to_lng]], est: b.route_est !== false, tone: TONES[b.status], title: `${dayLabel(b.pickup_at)} ${VT.fmtTime(b.pickup_at)}`, pins: [{ lat: b.from_lat, lng: b.from_lng, label: b.from_label }, { lat: b.to_lat, lng: b.to_lng, label: b.to_label }] })));
  F("maplist").innerHTML = up.length ? up.map(row).join("") : empty("Καμία επερχόμενη διαδρομή.");
}

/* ---------- λεπτομέρειες κράτησης ---------- */
const waPhone = p => { let d = VT.digits(p); if (d.length === 10) d = "30" + d; return d; };
const LANG_EL = { en: "Αγγλικά", de: "Γερμανικά", he: "Εβραϊκά", ru: "Ρωσικά", it: "Ιταλικά" };
const confirmMsg = b => `Γεια σας ${String(b.name).split(" ")[0]}! Η κράτησή σας ${b.code} επιβεβαιώθηκε: ${String(b.from_label).split(",")[0]} → ${String(b.to_label).split(",")[0]}, ${VT.fmtDT(b.pickup_at)}. Υπόλοιπο ${money(+b.total - +b.deposit)} στον οδηγό. ${C.brand}, ${VT.site.phone}`;
const ACTIONS = {
  new: [["confirmed", "Πληρώθηκε, επιβεβαίωση", "sea"], ["cancelled", "Ακύρωση", "danger"]],
  slip: [["confirmed", "Σωστό καταθετήριο, επιβεβαίωση", "sun"], ["reject", "Λάθος καταθετήριο", "ghost"], ["cancelled", "Ακύρωση", "danger"]],
  confirmed: [["done", "Ολοκληρώθηκε", "sea"], ["cancelled", "Ακύρωση", "danger"]],
  done: [["confirmed", "Επαναφορά σε επιβεβαιωμένη", "ghost"]],
  cancelled: [["confirmed", "Επαναφορά σε επιβεβαιωμένη", "ghost"]]
};
let lastFocus = null;
async function openDrawer(b) {
  if (!b) return;
  cur = b; lastFocus = lastFocus || document.activeElement;
  const clash = events().find(e => e.b.id === b.id && e.clash);
  const stops = b.stops || [];
  const pts = [{ lat: b.from_lat, lng: b.from_lng, label: b.from_label }, ...stops, { lat: b.to_lat, lng: b.to_lng, label: b.to_label }];
  const ql = b.quote?.lines || [];
  F("dw").innerHTML = `<div class="scrim" data-close></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="Κράτηση ${esc(b.code)}">
    <div class="dhead"><h2>${esc(b.code)}</h2>${pill(b.status)}<button class="x" data-close aria-label="Κλείσιμο">×</button></div>
    <div class="dbody">
      ${clash ? `<p class="alert">Προσοχή: επικαλύπτεται με την κράτηση ${esc(clash.clash)}.</p>` : ""}
      <div class="dmap"><div id="dmap"></div></div>
      <div class="box"><h3>Διαδρομή</h3>${b.quote?.tour ? `<p style="margin:0 0 10px"><span class="pill p-confirmed">Εκδρομή</span> <b>${esc(b.quote.tour)}</b></p>` : ""}<ul class="legs">${pts.map((p, i) => `<li><i>${i === 0 ? "A" : i === pts.length - 1 ? "B" : i}</i><div><b>${esc(p.label)}</b>${i === 0 ? `<br><small style="color:var(--mute)">${esc(VT.fmtDay(b.pickup_at))}, ${esc(VT.fmtTime(b.pickup_at))}</small>` : ""}</div></li>`).join("")}</ul>
        <p style="color:var(--mute);margin:12px 0">${num(+b.distance_km, 1)} km · ${VT.fmtDur(+b.duration_min || 0)}${b.route_est ? " · εκτίμηση" : ""}${b.round_trip && b.return_at ? ` · επιστροφή ${esc(VT.fmtDT(b.return_at))}` : ""}</p>
        <a class="btn sea sm" href="${esc(VT.navUrl(b))}" target="_blank" rel="noopener">Πλοήγηση στο Google Maps</a></div>
      <div class="box"><h3>Πελάτης</h3><div class="kv">
        <div><span>Όνομα</span><b>${esc(b.name)}</b></div><div><span>Κινητό</span><b>${esc(b.phone)}</b></div>${b.quote?.lang && b.quote.lang !== "el" ? `<div><span>Γλώσσα πελάτη</span><b>${esc(LANG_EL[b.quote.lang] || b.quote.lang)}</b></div>` : ""}
        <div><span>Επιβάτες</span><b>${esc(b.passengers)}</b></div><div><span>Βαλίτσες</span><b>${esc(b.luggage)}${b.child_seats ? ` · ${esc(b.child_seats)} παιδικά καθίσματα` : ""}</b></div>
        ${b.email ? `<div><span>Email</span><b>${esc(b.email)}</b></div>` : ""}${b.flight ? `<div><span>Πτήση / πλοίο</span><b>${esc(b.flight)}</b></div>` : ""}
        ${b.notes ? `<div style="grid-column:1/-1"><span>Σημειώσεις πελάτη</span><b>${esc(b.notes)}</b></div>` : ""}</div>
        <div class="btnrow" style="margin-top:14px"><a class="btn ghost sm" href="tel:+${esc(waPhone(b.phone))}">Κλήση</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waPhone(b.phone))}?text=${encodeURIComponent(confirmMsg(b))}">Επιβεβαίωση στο WhatsApp</a><button type="button" class="btn ghost sm" id="cpMsg">Αντιγραφή μηνύματος</button></div></div>
      <div class="box"><h3>Τιμή</h3><ul class="qlines">${ql.map(l => `<li><span>${esc(l.l)}</span><span>${l.v < 0 ? "−" : ""}${money(Math.abs(Math.round(l.v * 100) / 100))}</span></li>`).join("")}<li class="t"><span>Σύνολο</span><span>${money(+b.total)}</span></li><li><span>Προκαταβολή</span><b>${money(+b.deposit)}</b></li><li><span>Υπόλοιπο από πελάτη</span><b>${money(+b.total - +b.deposit)}</b></li></ul></div>
      <div class="box slip"><h3>Καταθετήριο</h3><div id="slipBox">${b.slip_path ? "Φόρτωση…" : '<p style="color:var(--mute)">Δεν έχει ανέβει ακόμα. Ο πελάτης μπορεί να το στείλει από την ενότητα «Η κράτησή μου».</p>'}</div></div>
      <div class="box"><h3>Ενέργειες</h3><div class="btnrow">${(ACTIONS[b.status] || []).map(([s, l, c]) => `<button type="button" class="btn ${c} sm" data-act="${s}">${l}</button>`).join("")}</div></div>
      <div class="box"><h3>Σημειώσεις οδηγού</h3><label class="f"><textarea id="aNotes" aria-label="Σημειώσεις οδηγού" placeholder="Μόνο για εσάς, ο πελάτης δεν τις βλέπει">${esc(b.admin_notes || "")}</textarea></label><div class="actions"><span></span><button type="button" class="btn sea sm" id="saveNotes">Αποθήκευση</button></div></div>
      <p style="color:var(--mute);font-size:13px">Καταχωρήθηκε ${esc(VT.fmtDT(b.created_at))}${b.sample ? " · κράτηση δείγμα" : ""}</p>
    </div></aside>`;
  VT.MapView(F("dmap")).draw([{ path: b.path?.length ? b.path : pts.map(p => [p.lat, p.lng]), est: b.route_est !== false, pins: pts, tone: "sun" }]);
  $(".drawer .x").focus();
  if (b.slip_path) {
    let url = null; try { url = await VT.backend.slipUrl(b); } catch {}
    const box = F("slipBox"); if (!box || cur.id !== b.id) return;
    const pdf = /pdf/i.test(b.slip_type || b.slip_path);
    box.innerHTML = !url ? '<p class="err">Το αρχείο δεν φόρτωσε.</p>' : pdf ? `<a class="btn ghost sm" href="${esc(url)}" target="_blank" rel="noopener">Άνοιγμα PDF</a>` : `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Καταθετήριο της κράτησης ${esc(b.code)}"></a>`;
    if (b.slip_uploaded_at) box.insertAdjacentHTML("beforeend", `<p style="color:var(--mute);font-size:13px;margin-top:8px">Ανέβηκε ${esc(VT.fmtDT(b.slip_uploaded_at))}</p>`);
  }
}
const closeDrawer = () => { F("dw").innerHTML = ""; cur = null; lastFocus?.focus?.(); lastFocus = null; };
const ask = (title, text, yes) => new Promise(res => {
  const d = document.createElement("div"); d.className = "dlg";
  d.innerHTML = `<div class="card" role="alertdialog" aria-modal="true"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="btnrow" style="justify-content:flex-end"><button class="btn ghost sm" data-r="0">Όχι</button><button class="btn danger sm" data-r="1">${esc(yes)}</button></div></div>`;
  document.body.append(d); d.querySelector("[data-r='0']").focus();
  d.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (b || e.target === d) { d.remove(); res(b?.dataset.r === "1"); } });
});
async function act(s) {
  const b = cur; if (!b) return;
  if (s === "cancelled" && !(await ask("Ακύρωση κράτησης;", `Η κράτηση ${b.code} θα ακυρωθεί. Ενημερώστε τον πελάτη για την επιστροφή της προκαταβολής.`, "Ακύρωση"))) return;
  const patch = s === "reject" ? { status: "new", slip_path: null, slip_data: null } : { status: s };
  if (!VT.isDemo) delete patch.slip_data;
  try {
    await VT.backend.update(b.id, patch);
    VT.toast(s === "confirmed" ? "Επιβεβαιώθηκε. Στείλτε το μήνυμα στον πελάτη από το WhatsApp." : s === "reject" ? "Το καταθετήριο απορρίφθηκε. Ζητήστε από τον πελάτη να στείλει νέο." : "Η κατάσταση άλλαξε.");
    const seen = VT.LS.get(SEEN, {}) || {}; seen[b.id] = patch.status; VT.LS.set(SEEN, seen);
    await refresh();
    openDrawer(B.find(x => x.id === b.id));
  } catch (e) { VT.toast("Δεν αποθηκεύτηκε: " + e.message, "bad"); }
}

/* ---------- τιμές ---------- */
const PF = [["baseFare", "Βασική χρέωση (€)"], ["perKm", "Ανά χιλιόμετρο (€)"], ["minFare", "Ελάχιστη χρέωση (€)"], ["emptyPerKm", "Άδεια χιλιόμετρα (€/km)"], ["freeRadiusKm", "Ακτίνα χωρίς άδεια χλμ (km)"], ["nightPct", "Νυχτερινή προσαύξηση (%)"], ["nightFrom", "Νύχτα από (ώρα)"], ["nightTo", "Νύχτα έως (ώρα)"], ["waitPerHour", "Αναμονή (€/ώρα)"], ["waitFreeHours", "Δωρεάν αναμονή (ώρες)"], ["childSeat", "Παιδικό κάθισμα (€)"], ["returnDiscountPct", "Έκπτωση επιστροφής (%)"], ["depositPct", "Προκαταβολή (%)"], ["minNoticeHours", "Κράτηση τουλάχιστον (ώρες πριν)"]];
let FX = [];
const fxRows = () => {
  const Z = Object.entries(C.zones || {});
  const opt = v => Z.map(([k, z]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(z.label)}</option>`).join("");
  F("fxRows").innerHTML = FX.map((r, i) => `<div class="fx"><label class="f"><select data-fx="${i}" data-j="0" aria-label="Περιοχή 1">${opt(r[0])}</select></label><span aria-hidden="true">↔</span><label class="f"><select data-fx="${i}" data-j="1" aria-label="Περιοχή 2">${opt(r[1])}</select></label><label class="f eur"><input data-fx="${i}" data-j="2" type="number" inputmode="decimal" min="0" step="1" value="${esc(r[2])}" aria-label="Τιμή σε ευρώ"></label><button type="button" class="icon-btn" data-fxrm="${i}" aria-label="Διαγραφή σταθερής τιμής">×</button></div>`).join("") || '<p class="note">Καμία σταθερή τιμή.</p>';
};
const formPricing = () => Object.fromEntries(PF.map(([k]) => [k, +F("p_" + k).value || 0]));
function pricingForm() {
  const P = VT.pricing();
  FX = JSON.parse(JSON.stringify(VT.site.fixed || [])); fxRows();
  F("pfields").innerHTML = PF.map(([k, l]) => `<label class="f"><span>${l}</span><input id="p_${k}" type="number" inputmode="decimal" step="any" min="0" value="${esc(P[k])}"></label>`).join("");
  pricePreview();
}
function pricePreview() {
  const P = formPricing(), keep = VT.site.fixed;
  VT.site.fixed = FX;
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const at = h => VT.combine(VT.localDate(tm), h).toISOString();
  const ex = [["ath-air", "ath-center", "10:00"], ["ath-air", "ath-center", "02:00"], ["ath-center", "nafplio", "10:00"], ["ath-center", "delphi", "08:00", "17:00"], ["ath-air", "thess", "10:00"]].map(([a, b, h, r]) => {
    const A = VT.asPoint(VT.placeById(a)), Bp = VT.asPoint(VT.placeById(b)), e = VT.estimate([A, Bp]);
    const q = VT.quote({ from: A, to: Bp, stops: [], km: e.km, min: e.min, pickup: at(h), roundTrip: !!r, returnAt: r && at(r), childSeats: 0 }, P);
    return { l: `${A.label.split(",")[0].replace(/«.*»/, "").trim()} → ${Bp.label.split(",")[0]}`, s: `${h}${r ? `, επιστροφή ${r}` : ""} · ${q.fixed ? "σταθερή τιμή" : "~" + num(e.km) + " km"}`, t: q.total };
  });
  VT.site.fixed = keep;
  const max = Math.max(...ex.map(x => x.t), 1);
  F("pPrev").innerHTML = `<h3 style="margin-bottom:14px">Έτσι θα βλέπει ο πελάτης</h3><div style="display:grid;gap:14px">${ex.map(x => `<div><div style="display:flex;justify-content:space-between;gap:10px"><span><b>${esc(x.l)}</b><br><small style="color:var(--mute)">${esc(x.s)}</small></span><b style="font:800 22px var(--fh)">${money(x.t)}</b></div><div style="height:8px;border-radius:9px;background:var(--panel);margin-top:6px"><i style="display:block;height:100%;border-radius:9px;background:var(--sea);width:${((x.t / max) * 100).toFixed(1)}%"></i></div></div>`).join("")}</div>`;
}

/* ---------- πλοήγηση ---------- */
function setView(v) {
  view = v;
  $$(".atabs button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  $$("[data-view]").forEach(s => (s.hidden = s.dataset.view !== v));
  F("kpis").hidden = v === "price" || v === "site";
  if (v === "price") pricingForm(); else if (v === "site") VT.cms.open(); else render();
}
async function enter() {
  F("login").hidden = true; F("app").hidden = false;
  if (VT.isDemo) seedDemo();
  await refresh(true);
  paintBell();
  VT.backend.onChange(() => refresh());
  try { await navigator.serviceWorker?.register("sw.js"); } catch {}
  paintPush();
  if (!VT.isDemo) pushSub().then(s => s && Notification.permission === "granted" && VT.backend.savePush(s).catch(() => {}));
}

(async () => {
  $$(".brand").forEach(e => (e.textContent = C.brand));
  try { await VT.ready; } catch (e) { F("login").hidden = false; F("lErr").textContent = "Δεν έγινε σύνδεση με το σύστημα: " + e.message; return; }
  if (VT.isDemo) { F("lEmailBox").hidden = true; F("lPwLbl").textContent = "PIN"; F("lPw").inputMode = "numeric"; }
  F("lf").addEventListener("submit", async e => {
    e.preventDefault(); F("lErr").textContent = "";
    try { await VT.backend.login(F("lEmail").value.trim(), F("lPw").value); F("lPw").value = ""; enter(); }
    catch (er) { F("lErr").textContent = er.message; }
  });
  F("pushbar").addEventListener("click", e => { if (e.target.id === "pushOn") enablePush(e.target); });
  F("pwBtn").hidden = VT.isDemo;
  F("pwBtn").onclick = () => {
    const d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = `<form class="card stack-f" role="dialog" aria-modal="true" aria-label="Αλλαγή κωδικού" novalidate><h3>Αλλαγή κωδικού</h3>
      <label class="f"><span>Νέος κωδικός (τουλάχιστον 8 χαρακτήρες)</span><input id="np1" type="password" autocomplete="new-password"></label>
      <label class="f"><span>Ξανά ο νέος κωδικός</span><input id="np2" type="password" autocomplete="new-password"></label>
      <p class="err" id="npErr" role="alert"></p>
      <div class="btnrow" style="justify-content:flex-end"><button type="button" class="btn ghost sm" data-x>Άκυρο</button><button class="btn sea sm">Αποθήκευση</button></div></form>`;
    document.body.append(d); d.querySelector("#np1").focus();
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-x]")) d.remove(); });
    d.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault();
      const a = F("np1").value, b = F("np2").value;
      if (a.length < 8) { F("npErr").textContent = "Ο κωδικός θέλει τουλάχιστον 8 χαρακτήρες."; return; }
      if (a !== b) { F("npErr").textContent = "Οι δύο κωδικοί δεν είναι ίδιοι."; return; }
      try { await VT.backend.changePassword(a); d.remove(); VT.toast("Ο κωδικός άλλαξε. Την επόμενη φορά μπαίνετε με τον νέο."); }
      catch (er) { F("npErr").textContent = "Δεν άλλαξε: " + er.message; }
    });
  };
  F("out").onclick = async () => { await VT.backend.logout(); location.reload(); };
  $(".atabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setView(b.dataset.v); });
  F("fchips").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { filt = b.dataset.f; list(); } });
  F("q").addEventListener("input", e => { query = e.target.value; list(); });
  F("kpis").addEventListener("click", e => { const k = e.target.closest("[data-f]"); if (k) { filt = k.dataset.f; setView("list"); } });
  F("kpis").addEventListener("keydown", e => { const k = e.target.closest("[data-f]"); if (k && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); filt = k.dataset.f; setView("list"); } });
  document.addEventListener("click", e => { const r = e.target.closest("[data-id]"); if (r && !r.closest(".drawer")) openDrawer(B.find(b => b.id === r.dataset.id)); });
  F("dw").addEventListener("click", e => {
    if (e.target.closest("[data-close]")) return closeDrawer();
    const a = e.target.closest("[data-act]"); if (a) return act(a.dataset.act);
    if (e.target.id === "cpMsg") return VT.copy(confirmMsg(cur), e.target);
    if (e.target.id === "saveNotes") VT.backend.update(cur.id, { admin_notes: F("aNotes").value }).then(() => { VT.toast("Οι σημειώσεις αποθηκεύτηκαν."); refresh(); }).catch(er => VT.toast(er.message, "bad"));
  });
  addEventListener("keydown", e => { if (e.key === "Escape") { if (!F("inbox").hidden) F("inbox").hidden = true; else if (cur) closeDrawer(); } });
  F("bell").onclick = () => {
    const ib = F("inbox"); ib.hidden = !ib.hidden; F("bell").setAttribute("aria-expanded", String(!ib.hidden));
    if (!ib.hidden) { renderInbox(); inbox.forEach(x => (x.read = true)); paintBell(); }
  };
  F("inbox").addEventListener("click", async e => {
    if (e.target.id === "perm") { try { await Notification.requestPermission(); } catch {} renderInbox(); return; }
    const b = e.target.closest("[data-i]"); if (b) { F("inbox").hidden = true; openDrawer(B.find(x => x.id === inbox[+b.dataset.i].id)); }
  });
  F("pf").addEventListener("input", e => {
    const x = e.target.dataset.fx; if (x != null) FX[+x][+e.target.dataset.j] = e.target.dataset.j === "2" ? +e.target.value || 0 : e.target.value;
    pricePreview();
  });
  F("pf").addEventListener("change", e => { if (e.target.tagName === "SELECT") { const x = e.target.dataset.fx; if (x != null) FX[+x][+e.target.dataset.j] = e.target.value; pricePreview(); } });
  F("pf").addEventListener("click", e => {
    if (e.target.id === "fxAdd") { FX.push(["air", "center", 0]); fxRows(); F("fxRows").querySelector(".fx:last-child input")?.focus(); }
    const rm = e.target.closest("[data-fxrm]"); if (rm) { FX.splice(+rm.dataset.fxrm, 1); fxRows(); pricePreview(); }
  });
  F("pf").addEventListener("submit", async e => {
    e.preventDefault();
    const p = formPricing();
    const fx = FX.filter(r => r[0] !== r[1] && +r[2] > 0).map(r => [r[0], r[1], +r[2]]);
    try {
      await VT.backend.savePricing(p); VT._pricingOverride = p;
      if (JSON.stringify(fx) !== JSON.stringify(VT.site.fixed)) { await VT.backend.saveContent({ ...VT.site, fixed: fx }); VT.site.fixed = fx; }
      FX = JSON.parse(JSON.stringify(fx)); fxRows();
      VT.toast("Οι νέες τιμές ισχύουν από τώρα στο site.");
    } catch (er) { VT.toast("Δεν αποθηκεύτηκαν: " + er.message, "bad"); }
  });
  F("pReset").onclick = () => { VT._pricingOverride = null; pricingForm(); FX = JSON.parse(JSON.stringify(C.fixed || [])); fxRows(); pricePreview(); VT.toast("Φορτώθηκαν οι αρχικές τιμές. Πατήστε Αποθήκευση για να ισχύσουν."); };
  if (await VT.backend.session()) enter(); else F("login").hidden = false;
})();
}
