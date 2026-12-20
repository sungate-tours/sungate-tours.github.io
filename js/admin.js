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
const render = () => { kpis(); if (view === "list") list(); if (view === "cal") calendar(); if (view === "plan") plan(); if (view === "map") mapView(); };

function kpis() {
  const now = new Date(), live = B.filter(b => b.status !== "cancelled");
  const today = live.filter(b => sameDay(b.pickup_at, now) || (b.return_at && sameDay(b.return_at, now)));
  const next = today.filter(b => new Date(b.pickup_at) > now).sort((a, b) => new Date(a.pickup_at) - new Date(b.pickup_at))[0];
  const slip = B.filter(b => b.status === "slip");
  const wk = live.filter(b => b.status === "confirmed" && new Date(b.pickup_at) >= dayStart() && new Date(b.pickup_at) < +dayStart() + 7 * 864e5);
  const mon = B.filter(b => ["confirmed", "done"].includes(b.status) && new Date(b.pickup_at).getMonth() === now.getMonth() && new Date(b.pickup_at).getFullYear() === now.getFullYear());
  const rev = mon.reduce((s, b) => s + +b.total, 0), km = mon.reduce((s, b) => s + legKm(b), 0);
  const ms = monthStats(now.getFullYear(), now.getMonth());
  const K = [
    ["Σήμερα", today.length, next ? `επόμενη ${VT.fmtTime(next.pickup_at)}` : "καμία ακόμα", ""],
    ["Καταθετήρια προς έλεγχο", slip.length, slip.length ? "πατήστε για έλεγχο" : "όλα ελεγμένα", slip.length ? "hot" : "", "slip"],
    ["Επιβεβαιωμένες 7 ημερών", wk.length, "διαδρομές", ""],
    ["Τζίρος μήνα", money(rev), `σας μένουν ${EUR(ms.net)} καθαρά`, "", "cal"],
    ["Χιλιόμετρα μήνα", num(km), "με πελάτες", ""]
  ];
  F("kpis").innerHTML = K.map(([l, v, s, c, f]) => `<div class="kpi ${c}"${f ? ` role="button" tabindex="0" data-f="${f}" style="cursor:pointer"` : ""}><span>${esc(l)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join("");
}

const FILTERS = [["open", "Ενεργές", b => ["new", "slip", "confirmed"].includes(b.status)], ["slip", "Προς έλεγχο", b => b.status === "slip"], ["new", "Χωρίς προκαταβολή", b => b.status === "new"], ["confirmed", "Επιβεβαιωμένες", b => b.status === "confirmed"], ["done", "Ολοκληρωμένες", b => b.status === "done"], ["cancelled", "Ακυρωμένες", b => b.status === "cancelled"], ["all", "Όλες", () => true]];
const row = b => `<button class="brow" data-id="${esc(b.id)}"><span class="when"><b>${esc(VT.fmtTime(b.pickup_at))}</b><small>${esc(dayLabel(b.pickup_at))}</small></span>
  <span class="rt">${short(b.from_label)} → ${short(b.to_label)}${b.round_trip ? " ⇄" : ""}<small>${tripOn(b) ? '<span class="onway">σε εξέλιξη</span>' : b.trip?.end ? '<span class="onway done">✓ αναφορά</span>' : ""}${esc(b.name)} · ${esc(b.passengers)} άτομα · ${num(+b.distance_km)} km · ${esc(b.code)}${b.sample ? '<span class="sample">δείγμα</span>' : ""}</small></span>
  <span class="amt">${money(+b.total)}<small>προκ. ${money(+b.deposit)}</small>${b.status !== "cancelled" ? (n => `<small class="${n < 0 ? "negt" : "post"}">μένουν ${EUR(n)}</small>`)(econ(b).net) : ""}</span>${pill(b.status)}</button>`;
const empty = t => `<div class="emptyst"><svg aria-hidden="true" style="color:var(--sea)"><use href="#empty-van"/></svg><p>${t}</p></div>`;
function list() {
  F("fchips").innerHTML = FILTERS.map(([k, l, fn]) => `<button data-f="${k}" class="${k === filt ? "on" : ""}">${l}<i>${B.filter(fn).length}</i></button>`).join("");
  const fn = FILTERS.find(x => x[0] === filt)[2], qq = VT.norm(query);
  const past = ["done", "cancelled"].includes(filt);
  const rows = B.filter(fn).filter(b => !qq || VT.norm([b.code, b.name, b.phone, b.from_label, b.to_label].join(" ")).includes(qq))
    .sort((a, b) => (past ? -1 : 1) * (new Date(a.pickup_at) - new Date(b.pickup_at)));
  F("blist").innerHTML = rows.length ? rows.map(row).join("") : empty(query ? "Καμία κράτηση δεν ταιριάζει στην αναζήτηση." : filt === "slip" ? "Κανένα καταθετήριο δεν περιμένει έλεγχο." : "Δεν υπάρχουν κρατήσεις εδώ ακόμα. Μόλις κλείσει κάποιος από το site, θα εμφανιστεί αμέσως.");
}

/* ---------- κόστος, χρόνος και καθαρό κέρδος ---------- */
let KC = null;
const SPEED = 68; // μέση ταχύτητα για τα άδεια χιλιόμετρα (km/ώρα)
const COSTS = () => ({ fuelPrice: 1.6, consumption: 13, otherPerKm: 0, hourValue: 20, fixed: [], log: [], ...(C.costs || {}), ...(KC || {}) });
const monthFixed = (K = COSTS()) => (K.fixed || []).reduce((s, [, v, per]) => s + (+v || 0) / (per === "y" ? 12 : 1), 0);
const ym = d => VT.localDate(new Date(d)).slice(0, 7);
const monthLog = (key, K = COSTS()) => (K.log || []).filter(x => String(x.d).startsWith(key));
const hm = h => VT.fmtDur(Math.max(0, Math.round(h * 60)));
const hhmm = d => VT.fmtTime(d);
const EUR = v => (v < 0 ? "−" : "") + money(Math.abs(Math.round(v)));
const EUR2 = v => (v < 0 ? "−" : "") + money(Math.abs(Math.round(v * 100) / 100));
const ptA = b => ({ lat: +b.from_lat, lng: +b.from_lng, label: b.from_label });
const ptZ = b => ({ lat: +b.to_lat, lng: +b.to_lng, label: b.to_label });
function econ(b, K = COSTS()) {
  const A = ptA(b), Z = ptZ(b), base = C.base;
  const km = +b.distance_km || 0, legMin = +b.duration_min || Math.round((km / SPEED) * 60);
  const pu = new Date(b.pickup_at), arrive = new Date(+pu + legMin * 6e4);
  const round = !!b.round_trip, back = round && b.return_at ? new Date(b.return_at) : null;
  const sameD = !!(round && back && (back - arrive) / 36e5 <= 10);
  const toA = VT.roadKm(base, A), toZ = VT.roadKm(base, Z);
  const loaded = km * (round ? 2 : 1);
  const empty = !round ? toA + toZ : sameD ? 2 * toA : 2 * (toA + toZ);
  const tot = loaded + empty;
  const litres = (tot * K.consumption) / 100, fuel = litres * K.fuelPrice, other = tot * K.otherPerKm;
  const extra = +b.extra_cost || 0, cost = fuel + other + extra, total = +b.total || 0, net = total - cost;
  const driveH = (legMin * (round ? 2 : 1)) / 60 + empty / SPEED;
  const waitH = sameD ? Math.max(0, (back - arrive) / 36e5) : 0;
  const wl = (b.quote?.lines || []).find(l => /^Αναμονή/.test(l.l));
  const tour = !!b.quote?.tour, waitPaid = wl ? +wl.v : 0, waitValue = waitH * K.hourValue;
  const waitLoss = tour ? 0 : Math.max(0, waitValue - waitPaid);
  const hours = driveH + waitH;
  const startAt = new Date(+pu - (toA / SPEED) * 36e5);
  const homeAt = !round ? new Date(+arrive + (toZ / SPEED) * 36e5) : sameD ? new Date(+back + legMin * 6e4 + (toA / SPEED) * 36e5) : new Date(+arrive + (toZ / SPEED) * 36e5);
  return { km, legMin, loaded, empty, tot, toA, toZ, litres, fuel, other, extra, cost, total, net, pct: total ? (net / total) * 100 : 0,
    driveH, waitH, waitPaid, waitValue, waitLoss, tour, hours, perHour: hours ? net / hours : 0, startAt, homeAt, arrive, back, sameD, round, K };
}
/* σύνολα μήνα: μόνο επιβεβαιωμένες και ολοκληρωμένες μετράνε ως έσοδα */
function monthStats(y, m, K = COSTS()) {
  const key = `${y}-${String(m + 1).padStart(2, "0")}`;
  const inM = b => ym(b.pickup_at) === key;
  const ok = B.filter(b => ["confirmed", "done"].includes(b.status) && inM(b));
  const pend = B.filter(b => ["new", "slip"].includes(b.status) && inM(b));
  const s = { n: ok.length, pendN: pend.length, pendRev: pend.reduce((a, b) => a + +b.total, 0), rev: 0, fuel: 0, other: 0, extra: 0, litres: 0, km: 0, hours: 0, wait: 0, waitLoss: 0 };
  ok.forEach(b => { const e = econ(b, K); s.rev += e.total; s.fuel += e.fuel; s.other += e.other; s.extra += e.extra; s.litres += e.litres; s.km += e.tot; s.hours += e.hours; s.wait += e.waitH; s.waitLoss += e.waitLoss; });
  s.trip = s.rev - s.fuel - s.other - s.extra;
  s.fixed = monthFixed(K); s.log = monthLog(key, K); s.logSum = s.log.reduce((a, x) => a + (+x.v || 0), 0);
  s.net = s.trip - s.fixed - s.logSum; s.key = key;
  return s;
}
function econBox(b) {
  const e = econ(b), K = e.K, neg = e.net < 0;
  const low = !neg && e.hours > 0 && e.perHour < K.hourValue;
  const waitTxt = !e.waitH ? "" : e.tour ? "περιλαμβάνεται στη σταθερή τιμή της εκδρομής" : e.waitPaid ? `ο πελάτης πληρώνει ${EUR(e.waitPaid)}` : "ο πελάτης δεν πληρώνει (μέσα στις δωρεάν ώρες)";
  return `<div class="box econ"><h3>Ανάλυση: τι σας μένει</h3>
    <div class="netbig ${neg ? "neg" : ""}"><span>Σας μένουν καθαρά</span><b>${EUR(e.net)}</b><small>${e.total ? Math.round(e.pct) + "% της τιμής · " : ""}${e.hours ? `${EUR(e.perHour)} ανά ώρα δουλειάς` : ""}</small></div>
    ${low ? `<p class="warn">Βγαίνει λιγότερο από ${EUR(K.hourValue)}/ώρα που έχετε ορίσει ότι αξίζει η ώρα σας.</p>` : ""}
    <h4>Χιλιόμετρα</h4><ul class="qlines">
      <li><span>Με πελάτες${e.round ? " (πήγαινε και έλα)" : ""}</span><span>${num(e.loaded)} km</span></li>
      <li><span>Άδειο, από και προς τη βάση (${esc(C.base?.label || "Αθήνα")})</span><span>${num(e.empty)} km</span></li>
      <li class="t"><span>Σύνολο</span><span>${num(e.tot)} km</span></li></ul>
    <h4>Χρόνος</h4><ul class="qlines">
      <li><span>Φεύγετε από τη βάση</span><b>~${esc(hhmm(e.startAt))}</b></li>
      <li><span>Οδήγηση</span><span>${esc(hm(e.driveH))}</span></li>
      ${e.waitH ? `<li><span>Αναμονή στον προορισμό, ${esc(hhmm(e.arrive))}–${esc(hhmm(e.back))}<small>${esc(waitTxt)}</small></span><span>${esc(hm(e.waitH))}</span></li>` : ""}
      <li><span>Πίσω στη βάση${e.round && !e.sameD ? " (μετά τη μετάβαση)" : ""}</span><span>~${esc(hhmm(e.homeAt))}</span></li>
      <li class="t"><span>Σύνολο δουλειάς</span><span>${esc(hm(e.hours))}</span></li></ul>
    ${e.waitH ? `<p class="${e.waitLoss > 0.5 ? "warn" : "okmsg"}">Το van κάθεται ${esc(hm(e.waitH))}. Με ${EUR(K.hourValue)}/ώρα, ο χρόνος αυτός αξίζει ${EUR(e.waitValue)}. ${e.tour ? "Υπολογίστε τον στη σταθερή τιμή της εκδρομής." : e.waitLoss > 0.5 ? `Ο πελάτης πληρώνει ${EUR(e.waitPaid)}, άρα χάνετε ${EUR(e.waitLoss)}. Ανεβάστε την αναμονή στις Τιμές αν θέλετε να καλύπτεται.` : "Καλύπτεται από ό,τι πληρώνει ο πελάτης για την αναμονή."}</p>` : ""}
    ${e.round && !e.sameD && e.back ? `<p class="note">Η επιστροφή είναι άλλη μέρα (${esc(VT.fmtDT(e.back))}), γι' αυτό μετράμε δύο ξεχωριστά πήγαινε-έλα από τη βάση.</p>` : ""}
    <h4>Έξοδα</h4><ul class="qlines">
      <li><span>Τιμή πελάτη</span><b>${money(e.total)}</b></li>
      <li><span>Πετρέλαιο<small>${num(e.tot)} km × ${num(K.consumption, 1)} λ/100 = ${num(e.litres, 1)} λίτρα × ${EUR2(K.fuelPrice)}</small></span><span>−${EUR2(e.fuel)}</span></li>
      ${K.otherPerKm ? `<li><span>Λάστιχα, σέρβις κ.λπ.<small>${num(e.tot)} km × ${EUR2(K.otherPerKm)}</small></span><span>−${EUR2(e.other)}</span></li>` : ""}
      <li><span>Διόδια και άλλα έξοδα</span><span>${e.extra ? "−" + EUR2(e.extra) : "—"}</span></li>
      <li class="t"><span>Σας μένουν</span><span class="${neg ? "negt" : ""}">${EUR2(e.net)}</span></li></ul>
    <div class="xcost"><label class="f eur"><span>Διόδια, πάρκινγκ, άλλα έξοδα αυτής της διαδρομής (€)</span><input id="xCost" type="number" inputmode="decimal" min="0" step="0.5" value="${e.extra || ""}" placeholder="0"></label><button type="button" class="btn sea sm" id="saveCost">Αποθήκευση</button></div>
    <p class="note">Τα άδεια χιλιόμετρα είναι εκτίμηση από τη βάση. Τα πάγια (ασφάλεια, σέρβις, τέλη) αφαιρούνται στο σύνολο του μήνα, στο Ημερολόγιο.</p></div>`;
}

/* ---------- πορεία διαδρομής: Ξεκινάω › Έφτασα › … › Τέλος, και αναφορά ---------- */
const STEPS = b => [
  ["start", "Ξεκινάω από τη βάση", "Έφυγε από τη βάση"],
  ["arrive", "Έφτασα στην παραλαβή", "Έφτασε στην παραλαβή"],
  ["board", "Πήρα τον πελάτη, ξεκινάμε", "Επιβίβαση πελάτη"],
  ["drop", "Φτάσαμε στον προορισμό", "Άφησε τον πελάτη"],
  ...(b.round_trip ? [["board2", "Ξεκινάμε την επιστροφή", "Επιβίβαση για επιστροφή"], ["drop2", "Φτάσαμε, τέλος επιστροφής", "Άφησε τον πελάτη (επιστροφή)"]] : []),
  ["end", "Πίσω στη βάση, τέλος", "Πίσω στη βάση"]
];
const tripOn = b => !!(b.trip && b.trip.start && !b.trip.end);
function planned(b) {
  const e = econ(b), pu = new Date(b.pickup_at), leg = e.legMin * 6e4;
  const P = { start: e.startAt, arrive: pu, board: pu, drop: new Date(+pu + leg) };
  if (e.back) { P.board2 = e.back; P.drop2 = new Date(+e.back + leg); }
  P.end = e.homeAt; return P;
}
const dmin = (a, b) => Math.round((new Date(b) - new Date(a)) / 6e4);
const offTxt = m => (Math.abs(m) < 3 ? "στην ώρα" : m < 0 ? `${VT.fmtDur(-m)} νωρίτερα` : `${VT.fmtDur(m)} αργότερα`);
function report(b) {
  const t = b.trip || {}, K = COSTS(), e = econ(b, K), P = planned(b);
  if (!t.start || !t.end) return null;
  const odo = +t.odo2 > +t.odo1 && +t.odo2 - +t.odo1 < 5000 ? +t.odo2 - +t.odo1 : 0;
  const km = odo || e.tot, litres = (km * K.consumption) / 100, fuel = litres * K.fuelPrice, other = km * K.otherPerKm;
  const hours = Math.max(0, dmin(t.start, t.end)) / 60, net = e.total - fuel - other - e.extra;
  const wCust = t.arrive && t.board ? Math.max(0, dmin(t.arrive, t.board)) : 0;
  const wDest = t.drop && t.board2 && e.sameD ? Math.max(0, dmin(t.drop, t.board2)) : 0;
  const R = [];
  R.push(["Έφυγε από τη βάση", hhmm(t.start), `σχέδιο ~${hhmm(P.start)}`]);
  if (t.arrive) R.push(["Έφτασε στην παραλαβή", hhmm(t.arrive), `ραντεβού ${hhmm(b.pickup_at)}, ${offTxt(dmin(b.pickup_at, t.arrive))}`]);
  if (t.arrive && t.board) R.push(["Περίμενε τον πελάτη", VT.fmtDur(wCust), wCust >= 15 ? `αξία χρόνου ${EUR((wCust / 60) * K.hourValue)}` : ""]);
  if (t.board && t.drop) R.push(["Διαδρομή με πελάτη", VT.fmtDur(Math.max(0, dmin(t.board, t.drop))), `εκτίμηση ${VT.fmtDur(e.legMin)}`]);
  if (wDest) R.push(["Αναμονή στον προορισμό", VT.fmtDur(wDest), e.waitPaid ? `ο πελάτης πλήρωσε ${EUR(e.waitPaid)}` : e.tour ? "μέσα στην τιμή εκδρομής" : ""]);
  if (t.board2 && t.drop2) R.push(["Διαδρομή επιστροφής", VT.fmtDur(Math.max(0, dmin(t.board2, t.drop2))), ""]);
  R.push(["Πίσω στη βάση", hhmm(t.end), `σχέδιο ~${hhmm(P.end)}`]);
  R.push(["Σύνολο δουλειάς", VT.fmtDur(Math.round(hours * 60)), `εκτίμηση ${hm(e.hours)}`]);
  return { R, km, odo, litres, fuel, other, extra: e.extra, total: e.total, net, hours, perHour: hours ? net / hours : 0, wCust, K, e };
}
function tripBox(b) {
  if (!["confirmed", "done"].includes(b.status) && !b.trip?.start) return "";
  const t = b.trip || {}, S = STEPS(b), P = planned(b), next = S.find(([k]) => !t[k]);
  const lastDone = [...S].reverse().find(([k]) => t[k]);
  const r = report(b);
  return `<div class="box tripb"><h3>Πορεία διαδρομής</h3>
    ${next ? `<button type="button" class="btn sun tripgo" data-trip="${next[0]}">${next[0] === "start" ? "▶ " : ""}${esc(next[1])}<small>σχέδιο ~${esc(hhmm(P[next[0]]))}</small></button>` : ""}
    <ol class="tsteps">${S.map(([k, , done]) => `<li class="${t[k] ? "ok" : next && next[0] === k ? "nx" : ""}"><i></i><span>${esc(done)}</span>${t[k] ? `<input type="time" value="${esc(hhmm(t[k]))}" data-tt="${k}" aria-label="Ώρα: ${esc(done)}">` : `<small>~${esc(hhmm(P[k]))}</small>`}</li>`).join("")}</ol>
    ${lastDone ? `<button type="button" class="link" data-trip="undo">Αναίρεση: ${esc(lastDone[2])}</button>` : '<p class="note">Πατάτε το κουμπί σε κάθε βήμα. Μένουν οι ώρες και στο τέλος βγαίνει η αναφορά της διαδρομής. Αν ξεχάσετε ένα βήμα, διορθώνετε την ώρα μετά.</p>'}
    <div class="odo"><label class="f"><span>Κοντέρ στην αρχή (km)</span><input id="odo1" type="number" inputmode="numeric" min="0" value="${esc(t.odo1 || "")}" placeholder="προαιρετικό"></label><label class="f"><span>Κοντέρ στο τέλος (km)</span><input id="odo2" type="number" inputmode="numeric" min="0" value="${esc(t.odo2 || "")}" placeholder="προαιρετικό"></label><button type="button" class="btn ghost sm" id="saveOdo">Αποθήκευση</button></div>
    ${r ? `<div class="rpt"><h4>Αναφορά διαδρομής</h4><ul class="qlines">${r.R.map(([l, v, s]) => `<li><span>${esc(l)}${s ? `<small>${esc(s)}</small>` : ""}</span><b>${esc(v)}</b></li>`).join("")}
      <li><span>Χιλιόμετρα<small>${r.odo ? "από το κοντέρ" : "εκτίμηση, γράψτε κοντέρ για ακρίβεια"}</small></span><b>${num(r.km)} km</b></li>
      <li><span>Πετρέλαιο<small>${num(r.litres, 1)} λίτρα × ${EUR2(r.K.fuelPrice)}</small></span><b>−${EUR2(r.fuel + r.other)}</b></li>
      ${r.extra ? `<li><span>Διόδια και άλλα</span><b>−${EUR2(r.extra)}</b></li>` : ""}
      <li><span>Τιμή πελάτη</span><b>${money(r.total)}</b></li>
      <li class="t"><span>Σας έμειναν</span><span class="${r.net < 0 ? "negt" : "post"}">${EUR(r.net)}${r.hours >= 0.25 ? ` · ${EUR(r.perHour)}/ώρα` : ""}</span></li></ul>
      <button type="button" class="btn sea sm" id="rptImg">Αναφορά σε εικόνα</button></div>` : ""}</div>`;
}
async function tripSet(b, patchTrip, extra = {}) {
  const trip = { ...(b.trip || {}), ...patchTrip };
  Object.keys(trip).forEach(k => trip[k] == null && delete trip[k]);
  await VT.backend.update(b.id, { trip, ...extra });
  await refresh(); openDrawer(B.find(x => x.id === b.id));
}
async function tripAct(k) {
  const b = cur; if (!b) return;
  const t = b.trip || {}, S = STEPS(b);
  try {
    if (k === "undo") { const l = [...S].reverse().find(([x]) => t[x]); if (!l) return; return await tripSet(b, { [l[0]]: null }, l[0] === "end" && b.status === "done" ? { status: "confirmed" } : {}); }
    const now = new Date().toISOString();
    const ex = k === "end" && b.status === "confirmed" ? { status: "done" } : {};
    await tripSet(b, { [k]: now }, ex);
    VT.toast(k === "end" ? "Η διαδρομή ολοκληρώθηκε. Η αναφορά είναι έτοιμη." : `${S.find(s => s[0] === k)[2]} ${hhmm(now)}.`);
  } catch (e) { VT.toast("Δεν αποθηκεύτηκε: " + e.message, "bad"); }
}
async function tripTime(k, val) {
  const b = cur, t = b?.trip || {}; if (!b || !t[k] || !/^\d\d:\d\d$/.test(val)) return;
  const d = new Date(t[k]), [h, m] = val.split(":").map(Number); d.setHours(h, m, 0, 0);
  try { await tripSet(b, { [k]: d.toISOString() }); VT.toast("Η ώρα διορθώθηκε."); } catch (e) { VT.toast("Δεν αποθηκεύτηκε: " + e.message, "bad"); }
}
/* η αναφορά ως εικόνα, για αποθήκευση ή αποστολή */
async function reportImage(b) {
  const r = report(b); if (!r) return;
  const W = 1080, pad = 64, lh = 74;
  const rows = [...r.R.map(([l, v, s]) => [l, v, s]), ["Χιλιόμετρα", `${num(r.km)} km`, r.odo ? "κοντέρ" : "εκτίμηση"], ["Πετρέλαιο", `−${EUR2(r.fuel + r.other)}`, `${num(r.litres, 1)} λίτρα`], ...(r.extra ? [["Διόδια και άλλα", `−${EUR2(r.extra)}`, ""]] : []), ["Τιμή πελάτη", money(r.total), ""]];
  const H = 370 + rows.length * lh + 200;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), F1 = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  x.fillStyle = "#fbf6ef"; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#1d7f80"); g.addColorStop(1, "#0f3d40");
  x.fillStyle = g; x.fillRect(0, 0, W, 300);
  x.fillStyle = "#fff"; x.font = `600 34px ${F1}`; x.fillText(`${C.brand} · Αναφορά διαδρομής`, pad, 80);
  x.font = `800 54px ${F1}`; x.fillText(b.code, pad, 150);
  x.font = `500 34px ${F1}`;
  const route = `${String(b.from_label).split(",")[0]} → ${String(b.to_label).split(",")[0]}${b.round_trip ? " ⇄" : ""}`;
  x.fillText(route.length > 46 ? route.slice(0, 45) + "…" : route, pad, 210);
  x.globalAlpha = .85; x.fillText(`${VT.fmtDay(b.pickup_at)} · ${b.name} · ${b.passengers} άτομα`.slice(0, 58), pad, 262); x.globalAlpha = 1;
  let y = 370;
  rows.forEach(([l, v, s], i) => {
    if (i % 2 === 0) { x.fillStyle = "#fff"; x.fillRect(pad - 20, y - 50, W - 2 * pad + 40, lh); }
    x.fillStyle = "#122a2c"; x.font = `600 30px ${F1}`; x.fillText(l, pad, s ? y - 12 : y);
    if (s) { x.fillStyle = "#5a6b6c"; x.font = `400 22px ${F1}`; x.fillText(s.slice(0, 44), pad, y + 16); }
    x.fillStyle = "#122a2c"; x.font = `700 34px ${F1}`; x.textAlign = "right"; x.fillText(v, W - pad, y); x.textAlign = "left";
    y += lh;
  });
  y += 30;
  x.fillStyle = r.net < 0 ? "#d2401f" : "#1d7f80"; x.beginPath(); x.roundRect(pad - 20, y - 10, W - 2 * pad + 40, 150, 28); x.fill();
  x.fillStyle = "#fff"; x.font = `600 32px ${F1}`; x.fillText("Σας έμειναν καθαρά", pad + 10, y + 50);
  x.font = `800 64px ${F1}`; x.fillText(EUR(r.net), pad + 10, y + 120);
  x.font = `600 32px ${F1}`; x.textAlign = "right"; x.fillText(r.hours >= 0.25 ? `${EUR(r.perHour)} / ώρα · ${VT.fmtDur(Math.round(r.hours * 60))}` : "", W - pad - 10, y + 120); x.textAlign = "left";
  const blob = await new Promise(res => c.toBlob(res, "image/png"));
  const file = new File([blob], `anafora-${b.code}.png`, { type: "image/png" });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `Αναφορά ${b.code}` }); return; } } catch (e) { if (e?.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  VT.toast("Η εικόνα της αναφοράς αποθηκεύτηκε.");
}

/* ---------- ημερολόγιο ---------- */
let calM = null, calSel = null;
const MONTHS = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
const MONTHS_G = ["Ιανουαρίου", "Φεβρουαρίου", "Μαρτίου", "Απριλίου", "Μαΐου", "Ιουνίου", "Ιουλίου", "Αυγούστου", "Σεπτεμβρίου", "Οκτωβρίου", "Νοεμβρίου", "Δεκεμβρίου"];
const WD = ["Δευ", "Τρί", "Τετ", "Πέμ", "Παρ", "Σάβ", "Κυρ"];
const evFrom = e => (e.ret ? ptZ(e.b) : ptA(e.b));
const evTo = e => (e.ret ? ptA(e.b) : ptZ(e.b));
const evTitle = e => (e.ret ? short(e.b.to_label) + " → " + short(e.b.from_label) : short(e.b.from_label) + " → " + short(e.b.to_label));
function calendar() {
  const K = COSTS(), now = new Date();
  calM ||= new Date(now.getFullYear(), now.getMonth(), 1);
  calSel ||= VT.localDate(now);
  const y = calM.getFullYear(), m = calM.getMonth(), s = monthStats(y, m, K);
  const ev = events(true), byDay = {};
  ev.forEach(e => (byDay[VT.localDate(e.at)] ||= []).push(e));
  const netDay = {};
  B.filter(b => ["confirmed", "done"].includes(b.status)).forEach(b => { const d = VT.localDate(new Date(b.pickup_at)); netDay[d] = (netDay[d] || 0) + econ(b, K).net; });
  const first = new Date(y, m, 1), start = new Date(y, m, 1 - ((first.getDay() + 6) % 7));
  const last = new Date(y, m + 1, 0), cells = Math.ceil(((first.getDay() + 6) % 7 + last.getDate()) / 7) * 7;
  const today = VT.localDate(now);
  let grid = "";
  for (let i = 0; i < cells; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = VT.localDate(d), es = byDay[k] || [];
    grid += `<button type="button" class="cd${d.getMonth() !== m ? " out" : ""}${k === today ? " today" : ""}${k === calSel ? " sel" : ""}" data-day="${k}" aria-label="${esc(VT.fmtDay(d))}: ${es.length} διαδρομές" aria-pressed="${k === calSel}">
      <span class="dn">${d.getDate()}</span>${es.slice(0, 3).map(e => `<i class="ev s-${esc(e.b.status)}${e.clash ? " clash" : ""}">${esc(hhmm(e.at))} ${e.ret ? "↩ " : ""}${short((e.ret ? e.b.from_label : e.b.to_label))}</i>`).join("")}${es.length > 3 ? `<i class="more">+${es.length - 3}</i>` : ""}${netDay[k] ? `<em class="${netDay[k] < 0 ? "neg" : ""}">${EUR(netDay[k])}</em>` : ""}</button>`;
  }
  const costs = s.fuel + s.other + s.extra, cover = s.fixed + s.logSum;
  const covPct = cover ? Math.max(0, Math.min(100, (s.trip / cover) * 100)) : 100;
  const card = (l, v, sub, c = "") => `<div class="kpi ${c}"><span>${l}</span><b>${v}</b><small>${sub}</small></div>`;
  F("cal").innerHTML = `<div class="calhead"><button type="button" class="icon-btn" data-cal="-1" aria-label="Προηγούμενος μήνας">‹</button><h2>${MONTHS[m]} ${y}</h2><button type="button" class="icon-btn" data-cal="1" aria-label="Επόμενος μήνας">›</button><button type="button" class="btn ghost sm" data-cal="0">Σήμερα</button></div>
    <div class="kpis msum">
      ${card("Διαδρομές", s.n, s.pendN ? `+${s.pendN} χωρίς προκαταβολή ακόμα` : "επιβεβαιωμένες")}
      ${card("Τζίρος", money(s.rev), s.pendRev ? `+${money(s.pendRev)} αν πληρωθούν οι υπόλοιπες` : "από επιβεβαιωμένες")}
      ${card("Πετρέλαιο και διόδια", EUR(costs), `${num(s.litres)} λίτρα · ${num(s.km)} km`)}
      ${card("Πάγια και συντήρηση", EUR(cover), `${EUR(s.fixed)} πάγια${s.logSum ? ` + ${EUR(s.logSum)} έκτακτα` : ""}`)}
      ${card("Σας μένουν καθαρά", EUR(s.net), s.hours ? `${num(s.hours, 1)} ώρες δουλειάς · ${EUR(s.net / s.hours)}/ώρα` : "μετά από όλα τα έξοδα", s.net < 0 ? "negk" : "goodk")}
    </div>
    ${cover ? `<div class="cover"><div><b>${covPct >= 100 ? "Τα πάγια του μήνα καλύφθηκαν." : `Τα πάγια του μήνα έχουν καλυφθεί κατά ${Math.round(covPct)}%.`}</b> ${covPct >= 100 ? `Από εδώ και πέρα ό,τι βγάζετε μένει σε εσάς.` : `Θέλετε ακόμα ${EUR(cover - s.trip)} καθαρά από διαδρομές για να βγουν.`}</div><i><u style="width:${covPct.toFixed(1)}%"></u></i></div>` : `<p class="note">Βάλτε τα πάγια έξοδα του van (ασφάλεια, σέρβις, τέλη, δόση) στις <button type="button" class="link" data-goto="price">Τιμές</button> για να βγαίνει το πραγματικό καθαρό του μήνα.</p>`}
    ${s.waitLoss > 0.5 ? `<p class="warn">Αυτόν τον μήνα το van περιμένει ${esc(hm(s.wait))} σε προορισμούς. Αν μετρήσετε την ώρα σας ${EUR(COSTS().hourValue)}, χάνετε ${EUR(s.waitLoss)} πάνω από ό,τι πληρώνουν οι πελάτες για αναμονή.</p>` : ""}
    <div class="calgrid"><div class="calbox"><div class="wd">${WD.map(w => `<span>${w}</span>`).join("")}</div><div class="cells">${grid}</div>
      <p class="legend"><i class="ev s-confirmed"></i>επιβεβαιωμένη <i class="ev s-slip"></i>καταθετήριο <i class="ev s-new"></i>χωρίς προκαταβολή <i class="ev s-done"></i>ολοκληρωμένη · το ποσό κάτω δεξιά είναι ό,τι σας μένει τη μέρα</p></div>
      <div class="dayp" id="dayp">${dayPanel(calSel, byDay[calSel] || [], K)}</div></div>
    ${expenses(s, K, y, m)}`;
}
function dayPanel(k, es, K) {
  const d = new Date(k + "T12:00");
  const own = es.filter(e => !e.ret).map(e => e.b).filter(b => b.status !== "cancelled");
  const ok = own.filter(b => ["confirmed", "done"].includes(b.status));
  const sum = ok.reduce((a, b) => { const e = econ(b, K); a.r += e.total; a.c += e.cost; a.n += e.net; a.km += e.tot; return a; }, { r: 0, c: 0, n: 0, km: 0 });
  const head = `<h3>${esc(dayLabel(d))}<small>${esc(VT.fmtDay(d))}</small></h3>`;
  if (!es.length) return head + `<div class="emptyst sm"><p>Καμία διαδρομή αυτή τη μέρα. Το van είναι ελεύθερο.</p></div>`;
  let h = head + `<p class="dsum">${es.length} ${es.length === 1 ? "διαδρομή" : "διαδρομές"}${ok.length ? ` · τζίρος <b>${money(sum.r)}</b> · έξοδα <b>${EUR(sum.c)}</b> · σας μένουν <b class="${sum.n < 0 ? "negt" : "post"}">${EUR(sum.n)}</b>` : ""}</p>`;
  const f0 = evFrom(es[0]), kmA = VT.roadKm(C.base, f0);
  h += `<p class="gap base">Φεύγετε από τη βάση ~${esc(hhmm(new Date(+es[0].at - (kmA / SPEED) * 36e5)))} · ${num(kmA)} km άδειο ως την παραλαβή</p>`;
  es.forEach((e, i) => {
    if (i) {
      const p = es[i - 1];
      if (p.b.id === e.b.id && !p.ret && e.ret) {
        const x = econ(e.b, K);
        h += `<p class="gap wait">Αναμονή στον προορισμό ${esc(hm(x.waitH || (e.at - p.end) / 36e5))}${x.tour ? " · μέσα στην τιμή της εκδρομής" : x.waitPaid ? ` · ο πελάτης πληρώνει ${EUR(x.waitPaid)}` : ""}${x.waitLoss > 0.5 ? ` · <b>χάνετε ${EUR(x.waitLoss)}</b>` : ""}</p>`;
      } else {
        const mkm = VT.roadKm(evTo(p), evFrom(e)), mmin = (mkm / SPEED) * 60, gapMin = (e.at - p.end) / 6e4, free = gapMin - mmin;
        h += free < 0 ? `<p class="gap bad">Δεν προλαβαίνετε: θέλετε ~${esc(VT.fmtDur(Math.round(mmin)))} για ${num(mkm)} km αλλά έχετε ${esc(VT.fmtDur(Math.max(0, Math.round(gapMin))))}</p>`
          : `<p class="gap">Κενό ${esc(VT.fmtDur(Math.round(gapMin)))} · μετακίνηση ${num(mkm)} km (~${esc(VT.fmtDur(Math.round(mmin)))}) · το van κάθεται ${esc(VT.fmtDur(Math.round(free)))}${free >= 30 ? `, αξία χρόνου ${EUR((free / 60) * K.hourValue)}` : ""}</p>`;
      }
    }
    const x = !e.ret && ["confirmed", "done", "new", "slip"].includes(e.b.status) ? econ(e.b, K) : null;
    h += `<button class="slot s-${esc(e.b.status)}" data-id="${esc(e.b.id)}"><span class="tm">${esc(hhmm(e.at))}<small>έως ${esc(hhmm(e.end))}</small></span>
      <span>${e.ret ? '<span class="ret">Επιστροφή</span>' : ""}<b>${evTitle(e)}</b><br><small style="color:var(--mute)">${esc(e.b.name)} · ${esc(e.b.passengers)} άτομα · ${esc(e.b.code)}</small>${x ? `<small class="money">${money(x.total)} · σας μένουν <b class="${x.net < 0 ? "negt" : "post"}">${EUR(x.net)}</b> · ${esc(hm(x.hours))} δουλειά</small>` : ""}${e.clash ? `<div class="err">Δεν προλαβαίνετε: επικαλύπτεται με ${esc(e.clash)}</div>` : ""}</span>${pill(e.b.status)}</button>`;
  });
  const lz = evTo(es[es.length - 1]), kmZ = VT.roadKm(lz, C.base);
  h += `<p class="gap base">Πίσω στη βάση ~${esc(hhmm(new Date(+es[es.length - 1].end + (kmZ / SPEED) * 36e5)))} · ${num(kmZ)} km άδειο</p>`;
  return h;
}
function expenses(s, K, y, m) {
  const fx = (K.fixed || []).filter(r => +r[1] > 0);
  const def = VT.localDate(new Date()).slice(0, 7) === s.key ? VT.localDate(new Date()) : `${s.key}-01`;
  return `<div class="card exps"><h3>Έξοδα οχήματος ${MONTHS_G[m]}</h3>
    <div class="expgrid"><div><h4>Πάγια (το μερίδιο του μήνα)</h4>${fx.length ? `<ul class="qlines">${fx.map(([l, v, per]) => `<li><span>${esc(l)}<small>${money(+v)} ${per === "y" ? "τον χρόνο ÷ 12" : "τον μήνα"}</small></span><span>${EUR2(per === "y" ? v / 12 : +v)}</span></li>`).join("")}<li class="t"><span>Σύνολο πάγιων</span><span>${EUR2(s.fixed)}</span></li></ul>` : `<p class="note">Δεν έχετε βάλει πάγια ακόμα.</p>`}
      <button type="button" class="link" data-goto="price">Αλλαγή πάγιων στις Τιμές</button></div>
    <div><h4>Έκτακτα αυτού του μήνα</h4>${s.log.length ? `<ul class="qlines">${s.log.sort((a, b) => String(a.d).localeCompare(b.d)).map(x => `<li><span>${esc(x.l)}<small>${esc(new Intl.DateTimeFormat("el-GR", { day: "numeric", month: "short" }).format(new Date(x.d + "T12:00")))}</small></span><span>${EUR2(+x.v)} <button type="button" class="xrm" data-logrm="${esc(x.id)}" aria-label="Διαγραφή: ${esc(x.l)}">×</button></span></li>`).join("")}<li class="t"><span>Σύνολο έκτακτων</span><span>${EUR2(s.logSum)}</span></li></ul>` : `<p class="note">Κανένα έκτακτο έξοδο. Γράψτε εδώ επισκευές, λάστιχα, ανταλλακτικά, πρόστιμα.</p>`}
      <form class="logf" id="logF" novalidate><label class="f"><span>Ημερομηνία</span><input id="lgD" type="date" value="${def}" required></label><label class="f"><span>Τι ήταν</span><input id="lgL" type="text" placeholder="π.χ. Αλλαγή τακακιών" maxlength="80" required></label><label class="f eur"><span>Ποσό (€)</span><input id="lgV" type="number" inputmode="decimal" min="0" step="0.01" required></label><button class="btn sea sm">Προσθήκη</button></form></div></div></div>`;
}
async function saveK(patch, msg) {
  const next = { ...COSTS(), ...patch };
  await VT.backend.saveCosts(next); KC = next; if (msg) VT.toast(msg);
}

/* ---------- πρόγραμμα με έλεγχο επικαλύψεων ---------- */
function events(any) {
  const from = any ? new Date(0) : dayStart();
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
      ${tripBox(b)}
      <div class="box"><h3>Πελάτης</h3><div class="kv">
        <div><span>Όνομα</span><b>${esc(b.name)}</b></div><div><span>Κινητό</span><b>${esc(b.phone)}</b></div>${b.quote?.lang && b.quote.lang !== "el" ? `<div><span>Γλώσσα πελάτη</span><b>${esc(LANG_EL[b.quote.lang] || b.quote.lang)}</b></div>` : ""}
        <div><span>Επιβάτες</span><b>${esc(b.passengers)}</b></div><div><span>Βαλίτσες</span><b>${esc(b.luggage)}${b.child_seats ? ` · ${esc(b.child_seats)} παιδικά καθίσματα` : ""}</b></div>
        ${b.email ? `<div><span>Email</span><b>${esc(b.email)}</b></div>` : ""}${b.flight ? `<div><span>Πτήση / πλοίο</span><b>${esc(b.flight)}</b></div>` : ""}
        ${b.notes ? `<div style="grid-column:1/-1"><span>Σημειώσεις πελάτη</span><b>${esc(b.notes)}</b></div>` : ""}</div>
        <div class="btnrow" style="margin-top:14px"><a class="btn ghost sm" href="tel:+${esc(waPhone(b.phone))}">Κλήση</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${esc(waPhone(b.phone))}?text=${encodeURIComponent(confirmMsg(b))}">Επιβεβαίωση στο WhatsApp</a><button type="button" class="btn ghost sm" id="cpMsg">Αντιγραφή μηνύματος</button></div></div>
      <div class="box"><h3>Τιμή</h3><ul class="qlines">${ql.map(l => `<li><span>${esc(l.l)}</span><span>${l.v < 0 ? "−" : ""}${money(Math.abs(Math.round(l.v * 100) / 100))}</span></li>`).join("")}<li class="t"><span>Σύνολο</span><span>${money(+b.total)}</span></li><li><span>Προκαταβολή</span><b>${money(+b.deposit)}</b></li><li><span>Υπόλοιπο από πελάτη</span><b>${money(+b.total - +b.deposit)}</b></li></ul></div>
      <div class="box slip"><h3>Καταθετήριο</h3><div id="slipBox">${b.slip_path ? "Φόρτωση…" : '<p style="color:var(--mute)">Δεν έχει ανέβει ακόμα. Ο πελάτης μπορεί να το στείλει από την ενότητα «Η κράτησή μου».</p>'}</div></div>
      <div class="box"><h3>Ενέργειες</h3><div class="btnrow">${(ACTIONS[b.status] || []).map(([s, l, c]) => `<button type="button" class="btn ${c} sm" data-act="${s}">${l}</button>`).join("")}</div></div>
      ${b.status !== "cancelled" ? econBox(b) : ""}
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
let FX = [], FC = [];
const CF = [["fuelPrice", "Πετρέλαιο (€ το λίτρο)", "0.01"], ["consumption", "Κατανάλωση (λίτρα στα 100 km)", "0.1"], ["otherPerKm", "Λάστιχα, σέρβις ανά km (€, προαιρετικό)", "0.01"], ["hourValue", "Πόσο αξίζει μια ώρα σας (€)", "1"]];
const formCosts = () => ({ ...Object.fromEntries(CF.map(([k]) => [k, +F("c_" + k).value || 0])), fixed: FC.filter(r => String(r[0]).trim()).map(r => [String(r[0]).trim(), +r[1] || 0, r[2] === "y" ? "y" : "m"]) });
const fcRows = () => {
  F("fcRows").innerHTML = FC.map((r, i) => `<div class="fc"><label class="f"><input data-fc="${i}" data-j="0" type="text" maxlength="60" value="${esc(r[0])}" aria-label="Έξοδο" placeholder="π.χ. Ασφάλεια"></label><label class="f eur"><input data-fc="${i}" data-j="1" type="number" inputmode="decimal" min="0" step="any" value="${esc(+r[1] || "")}" placeholder="0" aria-label="Ποσό σε ευρώ"></label><label class="f"><select data-fc="${i}" data-j="2" aria-label="Κάθε πότε"><option value="m"${r[2] !== "y" ? " selected" : ""}>τον μήνα</option><option value="y"${r[2] === "y" ? " selected" : ""}>τον χρόνο</option></select></label><button type="button" class="icon-btn" data-fcrm="${i}" aria-label="Διαγραφή εξόδου">×</button></div>`).join("") || '<p class="note">Κανένα πάγιο έξοδο.</p>';
};
const costHint = () => {
  const K = formCosts(), l = K.consumption, e = (l * K.fuelPrice) + 100 * K.otherPerKm, mf = monthFixed(K);
  F("cHint").innerHTML = `Τα 100 km σας κοστίζουν <b>${EUR2(e)}</b> (${num(l, 1)} λίτρα πετρέλαιο${K.otherPerKm ? " + λοιπά" : ""}). Ένα χιλιόμετρο: ${EUR2(e / 100)}.`;
  F("fcHint").innerHTML = mf ? `Πάγια: <b>${EUR2(mf)} τον μήνα</b> (${EUR(mf * 12)} τον χρόνο), περίπου ${EUR2(mf / 30)} τη μέρα.` : "Δεν έχετε βάλει ποσά ακόμα.";
};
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
  const K = COSTS();
  F("cfields").innerHTML = CF.map(([k, l, st]) => `<label class="f"><span>${l}</span><input id="c_${k}" type="number" inputmode="decimal" step="${st}" min="0" value="${esc(K[k])}"></label>`).join("");
  FC = JSON.parse(JSON.stringify(K.fixed || [])); fcRows();
  costHint(); pricePreview();
}
function pricePreview() {
  const P = formPricing(), keep = VT.site.fixed;
  VT.site.fixed = FX;
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const at = h => VT.combine(VT.localDate(tm), h).toISOString();
  const ex = [["ath-air", "ath-center", "10:00"], ["ath-air", "ath-center", "02:00"], ["ath-center", "nafplio", "10:00"], ["ath-center", "delphi", "08:00", "17:00"], ["ath-air", "thess", "10:00"]].map(([a, b, h, r]) => {
    const A = VT.asPoint(VT.placeById(a)), Bp = VT.asPoint(VT.placeById(b)), e = VT.estimate([A, Bp]);
    const q = VT.quote({ from: A, to: Bp, stops: [], km: e.km, min: e.min, pickup: at(h), roundTrip: !!r, returnAt: r && at(r), childSeats: 0 }, P);
    const x = econ({ from_lat: A.lat, from_lng: A.lng, to_lat: Bp.lat, to_lng: Bp.lng, distance_km: e.km, duration_min: e.min, pickup_at: at(h), round_trip: !!r, return_at: r && at(r), total: q.total, quote: { lines: q.lines } }, { ...COSTS(), ...formCosts() });
    return { l: `${A.label.split(",")[0].replace(/«.*»/, "").trim()} → ${Bp.label.split(",")[0]}`, s: `${h}${r ? `, επιστροφή ${r}` : ""} · ${q.fixed ? "σταθερή τιμή" : "~" + num(e.km) + " km"}`, t: q.total, x };
  });
  VT.site.fixed = keep;
  const max = Math.max(...ex.map(x => x.t), 1);
  F("pPrev").innerHTML = `<h3 style="margin-bottom:6px">Έτσι θα βλέπει ο πελάτης</h3><p class="note" style="margin:0 0 14px">Κάτω από κάθε τιμή: τι σας μένει μετά το πετρέλαιο, με τα άδεια χιλιόμετρα από τη βάση.</p><div style="display:grid;gap:14px">${ex.map(x => `<div><div style="display:flex;justify-content:space-between;gap:10px"><span><b>${esc(x.l)}</b><br><small style="color:var(--mute)">${esc(x.s)}</small></span><b style="font:800 22px var(--fh);text-align:right">${money(x.t)}<small style="display:block;font:600 12px var(--fb)" class="${x.x.net < 0 ? "negt" : "post"}">σας μένουν ${EUR(x.x.net)}</small></b></div><div style="height:8px;border-radius:9px;background:var(--panel);margin-top:6px"><i style="display:block;height:100%;border-radius:9px;background:var(--sea);width:${((x.t / max) * 100).toFixed(1)}%"></i></div></div>`).join("")}</div>`;
}

/* ---------- πλοήγηση ---------- */
function setView(v) {
  view = v;
  $$(".atabs button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  $$("[data-view]").forEach(s => (s.hidden = s.dataset.view !== v));
  F("kpis").hidden = v === "price" || v === "site" || v === "cal";
  if (v === "price") pricingForm(); else if (v === "site") VT.cms.open(); else render();
}
async function enter() {
  F("login").hidden = true; F("app").hidden = false;
  if (VT.isDemo) seedDemo();
  try { KC = await VT.backend.getCosts(); } catch {}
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
  const kGo = f => (f === "cal" ? setView("cal") : ((filt = f), setView("list")));
  F("kpis").addEventListener("click", e => { const k = e.target.closest("[data-f]"); if (k) kGo(k.dataset.f); });
  F("kpis").addEventListener("keydown", e => { const k = e.target.closest("[data-f]"); if (k && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); kGo(k.dataset.f); } });
  F("cal").addEventListener("click", async e => {
    const nav = e.target.closest("[data-cal]");
    if (nav) { const d = +nav.dataset.cal, n = new Date(); calM = d ? new Date(calM.getFullYear(), calM.getMonth() + d, 1) : new Date(n.getFullYear(), n.getMonth(), 1); calSel = d ? VT.localDate(calM) : VT.localDate(n); return calendar(); }
    const day = e.target.closest("[data-day]");
    if (day) { calSel = day.dataset.day; const d = new Date(calSel + "T12:00"); if (d.getMonth() !== calM.getMonth()) calM = new Date(d.getFullYear(), d.getMonth(), 1); calendar(); if (matchMedia("(max-width:1100px)").matches) F("dayp")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const go = e.target.closest("[data-goto]"); if (go) return setView(go.dataset.goto);
    const rm = e.target.closest("[data-logrm]");
    if (rm) {
      const x = (COSTS().log || []).find(l => l.id === rm.dataset.logrm);
      if (!x || !(await ask("Διαγραφή εξόδου;", `${x.l}, ${money(+x.v)}`, "Διαγραφή"))) return;
      try { await saveK({ log: COSTS().log.filter(l => l.id !== x.id) }, "Το έξοδο διαγράφηκε."); calendar(); } catch (er) { VT.toast("Δεν αποθηκεύτηκε: " + er.message, "bad"); }
    }
  });
  F("cal").addEventListener("submit", async e => {
    if (e.target.id !== "logF") return;
    e.preventDefault();
    const d = F("lgD").value, l = F("lgL").value.trim(), v = Math.round((+F("lgV").value || 0) * 100) / 100;
    if (!d || !l || !(v > 0)) { VT.toast("Συμπληρώστε ημερομηνία, τι ήταν και ποσό.", "bad"); return; }
    try {
      await saveK({ log: [...(COSTS().log || []), { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d, l, v }] }, "Το έξοδο γράφτηκε.");
      const k = new Date(d + "T12:00"); calM = new Date(k.getFullYear(), k.getMonth(), 1); calendar();
    } catch (er) { VT.toast("Δεν αποθηκεύτηκε: " + er.message, "bad"); }
  });
  document.addEventListener("click", e => { const r = e.target.closest("[data-id]"); if (r && !r.closest(".drawer")) openDrawer(B.find(b => b.id === r.dataset.id)); });
  F("dw").addEventListener("click", e => {
    if (e.target.closest("[data-close]")) return closeDrawer();
    const a = e.target.closest("[data-act]"); if (a) return act(a.dataset.act);
    if (e.target.id === "cpMsg") return VT.copy(confirmMsg(cur), e.target);
    const tg = e.target.closest("[data-trip]"); if (tg) { tg.disabled = true; return tripAct(tg.dataset.trip); }
    if (e.target.id === "rptImg") return reportImage(cur);
    if (e.target.id === "saveOdo") { const v = id => (F(id).value === "" ? null : Math.max(0, Math.round(+F(id).value))); return tripSet(cur, { odo1: v("odo1"), odo2: v("odo2") }).then(() => VT.toast("Τα χιλιόμετρα αποθηκεύτηκαν.")).catch(er => VT.toast("Δεν αποθηκεύτηκε: " + er.message, "bad")); }
    if (e.target.id === "saveCost") {
      const v = Math.max(0, Math.min(99999, +F("xCost").value || 0));
      return VT.backend.update(cur.id, { extra_cost: v }).then(() => { VT.toast("Τα έξοδα της διαδρομής αποθηκεύτηκαν."); refresh().then(() => cur && openDrawer(B.find(x => x.id === cur.id))); }).catch(er => VT.toast("Δεν αποθηκεύτηκε: " + er.message, "bad"));
    }
    if (e.target.id === "saveNotes") VT.backend.update(cur.id, { admin_notes: F("aNotes").value }).then(() => { VT.toast("Οι σημειώσεις αποθηκεύτηκαν."); refresh(); }).catch(er => VT.toast(er.message, "bad"));
  });
  F("dw").addEventListener("change", e => { const k = e.target.dataset.tt; if (k) tripTime(k, e.target.value); });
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
    const c = e.target.dataset.fc; if (c != null) FC[+c][+e.target.dataset.j] = e.target.dataset.j === "1" ? +e.target.value || 0 : e.target.value;
    costHint(); pricePreview();
  });
  F("pf").addEventListener("change", e => { if (e.target.tagName === "SELECT") { const x = e.target.dataset.fx; if (x != null) FX[+x][+e.target.dataset.j] = e.target.value; const c = e.target.dataset.fc; if (c != null) FC[+c][2] = e.target.value; costHint(); pricePreview(); } });
  F("pf").addEventListener("click", e => {
    if (e.target.id === "fxAdd") { FX.push(["air", "center", 0]); fxRows(); F("fxRows").querySelector(".fx:last-child input")?.focus(); }
    const rm = e.target.closest("[data-fxrm]"); if (rm) { FX.splice(+rm.dataset.fxrm, 1); fxRows(); pricePreview(); }
    if (e.target.id === "fcAdd") { FC.push(["", 0, "m"]); fcRows(); F("fcRows").querySelector(".fc:last-child input")?.focus(); }
    const fr = e.target.closest("[data-fcrm]"); if (fr) { FC.splice(+fr.dataset.fcrm, 1); fcRows(); costHint(); }
  });
  F("pf").addEventListener("submit", async e => {
    e.preventDefault();
    const p = formPricing();
    const fx = FX.filter(r => r[0] !== r[1] && +r[2] > 0).map(r => [r[0], r[1], +r[2]]);
    try {
      await VT.backend.savePricing(p); VT._pricingOverride = p;
      if (JSON.stringify(fx) !== JSON.stringify(VT.site.fixed)) { await VT.backend.saveContent({ ...VT.site, fixed: fx }); VT.site.fixed = fx; }
      FX = JSON.parse(JSON.stringify(fx)); fxRows();
      await saveK(formCosts()); FC = JSON.parse(JSON.stringify(COSTS().fixed)); fcRows(); costHint();
      VT.toast("Αποθηκεύτηκαν. Οι νέες τιμές ισχύουν από τώρα στο site.");
    } catch (er) { VT.toast("Δεν αποθηκεύτηκαν: " + er.message, "bad"); }
  });
  F("pReset").onclick = () => { VT._pricingOverride = null; pricingForm(); FX = JSON.parse(JSON.stringify(C.fixed || [])); fxRows(); pricePreview(); VT.toast("Φορτώθηκαν οι αρχικές τιμές. Πατήστε Αποθήκευση για να ισχύσουν."); };
  if (await VT.backend.session()) enter(); else F("login").hidden = false;
})();
}
