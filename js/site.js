/* site.js — η σελίδα του πελάτη: διαδρομή, τιμή, κράτηση, καταθετήριο */
{
const { $, $$, esc, money, num } = VT;
const T = VT.t;
const C = VT.cfg;
const V = C.vehicle || { seats: 20, bags: 20 };
const S = { tour: null, from: null, to: null, stops: [], route: null, step: 1, code: null, phone: "", dep: 0, slipSent: false, file: null };
let ex = null;          // διαδρομή-παράδειγμα στο άνοιγμα
let map, lastTotal = 0;
const F = id => document.getElementById(id);

/* ---------- στοιχεία από τις ρυθμίσεις και το περιεχόμενο ---------- */
const W = () => VT.site;
const ICONS = [[/θέσ|ζών/i, "seat"], [/βαλίτσ|αποσκευ/i, "bag"], [/κλιματ|a\/c/i, "snow"], [/usb|φορτ|wi-?fi|πρίζ/i, "plug"], [/παιδ/i, "child"], [/πινακ|υποδοχ/i, "sign"]];
const featIcon = t => (ICONS.find(([re]) => re.test(t)) || [0, null])[1];
const fillConfig = () => {
  const w = W();
  $$(".brand").forEach(e => (e.textContent = C.brand));
  $$(".brand-txt").forEach(e => (e.textContent = C.brand));
  document.title = C.brand;
  if (w.heroTitle) F("heroTitle").textContent = T(w.heroTitle);
  if (w.heroText) F("heroText").textContent = T(w.heroText);
  F("vehName").textContent = T(w.vehTitle || V.name);
  F("vehText").textContent = T(w.vehText || "");
  F("feat").innerHTML = (w.features || []).filter(t => String(t).trim()).map(t => { const i = featIcon(t); return `<li><svg aria-hidden="true"><use href="#${i ? "f-" + i : "i-check"}"/></svg>${esc(T(t))}</li>`; }).join("");
  F("ftPhone").textContent = w.phone; F("ftPhone").href = "tel:+" + VT.digits(w.phone);
  F("ftWa").href = "https://wa.me/" + VT.digits(w.whatsapp || w.phone);
  F("ftMail").textContent = w.email; F("ftMail").href = "mailto:" + w.email;
  F("ftHours").textContent = T(w.hours);
  F("yr").textContent = new Date().getFullYear();
  F("fPax").max = V.seats; F("fBags").max = V.bags;
  F("lkCode").placeholder = (C.codePrefix || "DR") + "-XXXXXX";
  renderPhotos(); renderTours();
};

/* ---------- φωτογραφίες οχήματος ---------- */
function renderPhotos() {
  const ph = (W().photos || []).filter(Boolean), box = F("vehPhotos");
  box.hidden = !ph.length; F("vehArt").hidden = !!ph.length;
  if (!ph.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="vp-track" tabindex="0" aria-label="${esc(T("Φωτογραφίες του οχήματος"))}">${ph.map((src, i) => `<figure><img src="${esc(src)}" alt="${esc(T("{t}, φωτογραφία {n}", { t: T(W().vehTitle || "Το όχημα"), n: i + 1 }))}" loading="${i ? "lazy" : "eager"}"></figure>`).join("")}</div>
    ${ph.length > 1 ? `<button type="button" class="vp-nav" data-d="-1" aria-label="${esc(T("Προηγούμενη φωτογραφία"))}">‹</button><button type="button" class="vp-nav nx" data-d="1" aria-label="${esc(T("Επόμενη φωτογραφία"))}">›</button><span class="vp-count" id="vpCount">1 / ${ph.length}</span>` : ""}`;
  const tr = box.querySelector(".vp-track");
  box.onclick = e => { const b = e.target.closest(".vp-nav"); if (b) tr.scrollBy({ left: +b.dataset.d * tr.clientWidth, behavior: "smooth" }); };
  tr.onscroll = () => { const c = F("vpCount"); if (c) c.textContent = `${Math.round(tr.scrollLeft / tr.clientWidth) + 1} / ${ph.length}`; };
}

/* ---------- εκδρομές ---------- */
const tourPrice = t => {
  if (+t.price) return { total: +t.price, fixed: true };
  const tr = VT.tourTrip(t, VT.tomorrowAt(8));
  return tr ? { total: VT.quote(tr).total, fixed: false } : null;
};
function renderTours() {
  const TS = (W().tours || []).filter(t => VT.tourPoint(t) && t.title);
  F("tours").hidden = !TS.length;
  F("tourGrid").innerHTML = TS.map(t => {
    const p = tourPrice(t);
    return `<article class="tour"><div class="tp">${t.photo ? `<img src="${esc(t.photo)}" alt="${esc(T(t.title))}" loading="lazy">` : `<div class="tph" aria-hidden="true"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice"><circle cx="290" cy="120" r="46" fill="#f39a35"/><path d="M0 150Q80 96 150 128T300 118T400 126V200H0Z" fill="#e9cfa6"/><path d="M0 168Q120 140 220 160T400 150V200H0Z" fill="#1d7f80"/></svg></div>`}
      ${+t.hours ? `<span class="th">${esc(T("{h} ώρες εκεί", { h: VT.num(+t.hours, 1) }))}</span>` : ""}</div>
      <div class="tb"><h3>${esc(T(t.title))}</h3><p class="tw">${esc(T(t.place.label).split(",")[0])}</p>${t.text ? `<p>${esc(T(t.text))}</p>` : ""}
      <div class="tf"><div><small>${T(p && p.fixed ? "Τιμή για όλο το όχημα" : "Από, για όλο το όχημα")}</small><b>${p ? money(p.total) : "—"}</b></div><button type="button" class="btn sun sm" data-tour="${esc(t.id)}">${T("Κράτηση")}</button></div></div></article>`;
  }).join("");
}
const fmtHM = d => VT.pad(d.getHours()) + ":" + VT.pad(d.getMinutes());
function tourReturn() {
  if (!S.tour || !S.route) return;
  const pu = VT.combine(F("fDate").value, F("fTime").value); if (!pu || isNaN(pu)) return;
  const back = new Date(+pu + (S.route.min + (+S.tour.hours || 0) * 60) * 60000);
  back.setMinutes(Math.ceil(back.getMinutes() / 15) * 15, 0, 0);
  F("fRDate").value = VT.localDate(back); F("fRTime").value = fmtHM(back);
}
function bookTour(id) {
  const t = (W().tours || []).find(x => x.id === id); if (!t) return;
  S.stops = []; renderStops();
  S.tour = t;
  F("fTime").value = F("qTime").value = "08:00";
  F("fRound").checked = true; F("retBox").hidden = false;
  setPoint("from", VT.tourStart()); setPoint("to", VT.tourPoint(t));
  go(1, false);
  F("book").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
const tourOn = v => !!(S.tour && v && !v.example && v.to?.id === "tour-" + S.tour.id && !v.stops.length && F("fRound").checked && VT.hav(v.from, C.base) <= (VT.pricing().freeRadiusKm || 35));

const ac = VT.ac;

const PAIR = { from: ["qFrom", "fFrom"], to: ["qTo", "fTo"] };
const setPoint = (which, p, text, src) => {
  S[which] = p;
  PAIR[which].forEach(id => { const el = F(id); if (el !== src) { el.value = p ? VT.plabel(p) : text ?? ""; } el.classList.toggle("ok", !!p); });
  if (p) ex = null;
  recalc();
};

/* ---------- στάσεις ---------- */
const renderStops = () => {
  F("stops").innerHTML = S.stops.map((p, i) => `<div class="stoprow"><label class="f"><span>${esc(T("Στάση {n}", { n: i + 1 }))}</span><svg class="ico"><use href="#i-pin"/></svg><input id="fStop${i}" placeholder="${esc(T("Ενδιάμεση στάση"))}" value="${p ? esc(VT.plabel(p)) : ""}" class="${p ? "ok" : ""}"></label><button type="button" class="icon-btn" data-rm="${i}" aria-label="${esc(T("Αφαίρεση στάσης {n}", { n: i + 1 }))}">×</button></div>`).join("");
  S.stops.forEach((_, i) => ac(F("fStop" + i), p => { S.stops[i] = p; recalc(); }));
  F("addStop").hidden = S.stops.length >= 3;
};

/* ---------- διαδρομή και τιμή ---------- */
const view = () => (S.from && S.to ? { from: S.from, to: S.to, stops: S.stops.filter(Boolean), route: S.route, example: false } : ex);
let rseq = 0, rt;
const recalc = () => { clearTimeout(rt); rt = setTimeout(doRecalc, 60); };
async function doRecalc() {
  if (!S.from || !S.to) { S.route = null; paint(); return; }
  const pts = [S.from, ...S.stops.filter(Boolean), S.to];
  const my = ++rseq;
  F("chips").innerHTML = `<span>${T("Υπολογισμός διαδρομής…")}</span>`;
  const r = await VT.route(pts);
  if (my !== rseq) return;
  S.route = r; if (S.tour && S.to?.id === "tour-" + S.tour.id) tourReturn(); paint(); snap();
}
const tripOf = v => {
  const pu = VT.combine(F("fDate").value, F("fTime").value);
  const rr = F("fRound").checked ? VT.combine(F("fRDate").value, F("fRTime").value) : null;
  return { from: v.from, to: v.to, stops: v.stops, km: v.route.km, min: v.route.min,
    pickup: pu && !isNaN(pu) ? pu.toISOString() : null, roundTrip: F("fRound").checked,
    returnAt: rr && !isNaN(rr) ? rr.toISOString() : null, childSeats: +F("fSeats").value || 0, tour: tourOn(v) ? S.tour : null };
};
function paint() {
  const v = view();
  if (map) map.draw(v && v.route ? [{ path: v.route.path, est: v.route.est, pins: [v.from, ...v.stops, v.to], tone: "sun" }] : []);
  F("chips").innerHTML = v && v.route ? `${v.example ? `<span>${T("Παράδειγμα")}</span>` : ""}<span><b>${num(v.route.km, 1)}</b> km</span><span><b>${VT.fmtDur(v.route.min)}</b> ${T("οδήγηση")}</span>` : "";
  F("mapFoot").hidden = !(v && v.route && v.route.est);
  const tn = v && tourOn(v) ? S.tour : null;
  F("tourNote").hidden = !tn;
  if (tn) { const fr = VT.plabel(v.from).split(",")[0]; F("tourNote").innerHTML = `<b>${esc(T("Εκδρομή: {t}", { t: T(tn.title) }))}</b><span>${esc(+tn.hours ? T("Αναχώρηση από {from}, περίπου {h} ώρες στον προορισμό και επιστροφή την ίδια μέρα. Αλλάξτε ώρες ή σημείο παραλαβής αν θέλετε.", { from: fr, h: VT.num(+tn.hours, 1) }) : T("Αναχώρηση από {from} και επιστροφή την ίδια μέρα. Αλλάξτε ώρες ή σημείο παραλαβής αν θέλετε.", { from: fr }))}</span>`; }
  const P = F("price");
  if (!v || !v.route) {
    P.innerHTML = `<div class="lbl">${T("Τελική τιμή")}</div><div class="total">—</div><p class="empty">${T("Βάλτε αφετηρία και προορισμό για να δείτε την τιμή.")}</p>`;
    lastTotal = 0; return;
  }
  const q = VT.quote(tripOf(v));
  P.innerHTML = `<div class="top"><div><div class="lbl">${T("Τελική τιμή")}${v.example ? `<span class="tag">${T("Παράδειγμα")}</span>` : ""}${q.fixed ? `<span class="tag">${T("Σταθερή τιμή")}</span>` : ""}</div><div class="total" id="tot" data-v="${lastTotal}">${money(lastTotal || q.total)}</div></div>
    <div class="dep"><div class="lbl">${T("Προκαταβολή {p}%", { p: q.depositPct })}</div><b>${money(q.deposit)}</b><div class="lbl">${T("και {x} στον οδηγό", { x: money(q.rest) })}</div></div></div>
    <ul>${q.lines.map(l => `<li><span>${esc(l.l)}${l.sub ? `<small>${esc(l.sub)}</small>` : ""}</span><b class="${l.v < 0 ? "neg" : ""}">${l.v < 0 ? "−" : ""}${money(Math.abs(Math.round(l.v * 100) / 100))}</b></li>`).join("")}</ul>
    <p class="note">${esc(W().priceNote ? T(W().priceNote) : T("Η τιμή είναι για όλο το όχημα, έως {n} επιβάτες.", { n: V.seats }))}${v.route.est ? " " + esc(T("Η απόσταση είναι εκτίμηση.")) : ""}</p>`;
  VT.countTo(F("tot"), q.total);
  lastTotal = q.total;
}

/* ---------- βήματα ---------- */
const go = (n, scroll = true) => {
  S.step = n;
  $$(".stp").forEach(e => e.classList.toggle("on", +e.dataset.s === n));
  $$("#prog li").forEach((li, i) => { li.classList.toggle("on", i + 1 === n); li.classList.toggle("done", i + 1 < n); });
  if (n === 3) renderDeposit();
  if (n === 4) renderDone();
  if (scroll) $("#book .card").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  snap();
};
const fail = (box, id, msg) => {
  F(box).textContent = msg;
  if (id) { const el = F(id); el.classList.add("bad"); el.focus({ preventScroll: false }); setTimeout(() => el.classList.remove("bad"), 2500); }
  return false;
};
function check1() {
  F("e1").textContent = "";
  if (!S.from) return fail("e1", "fFrom", T("Επιλέξτε αφετηρία από τη λίστα που εμφανίζεται."));
  if (!S.to) return fail("e1", "fTo", T("Επιλέξτε προορισμό από τη λίστα που εμφανίζεται."));
  const bi = S.stops.findIndex(x => !x);
  if (bi >= 0) return fail("e1", "fStop" + bi, T("Συμπληρώστε ή αφαιρέστε την κενή στάση."));
  if (!S.route) return fail("e1", null, T("Μια στιγμή, υπολογίζεται η διαδρομή."));
  const pu = VT.combine(F("fDate").value, F("fTime").value);
  if (!pu || isNaN(pu)) return fail("e1", "fDate", T("Βάλτε ημερομηνία και ώρα παραλαβής."));
  const h = VT.pricing().minNoticeHours || 0;
  if (pu < Date.now() + h * 3600000) return fail("e1", "fTime", T("Οι online κρατήσεις γίνονται τουλάχιστον {h} ώρες πριν. Για κάτι πιο άμεσο καλέστε στο {phone}.", { h, phone: W().phone }));
  const pax = +F("fPax").value;
  if (!(pax >= 1 && pax <= V.seats)) return fail("e1", "fPax", T("Το όχημα έχει {n} θέσεις επιβατών. Για μεγαλύτερη ομάδα καλέστε μας.", { n: V.seats }));
  if (+F("fBags").value > V.bags) return fail("e1", "fBags", T("Χωράνε έως {n} μεγάλες βαλίτσες. Γράψτε μας στις σημειώσεις για ειδικές αποσκευές.", { n: V.bags }));
  if (F("fRound").checked) {
    const rr = VT.combine(F("fRDate").value, F("fRTime").value);
    if (!rr || isNaN(rr)) return fail("e1", "fRDate", T("Βάλτε ημερομηνία και ώρα επιστροφής."));
    if (rr < +pu + S.route.min * 60000) return fail("e1", "fRTime", T("Η επιστροφή πρέπει να είναι μετά την άφιξη στον προορισμό."));
  }
  return true;
}
function check2() {
  F("e2").textContent = "";
  if (F("cName").value.trim().length < 3) return fail("e2", "cName", T("Γράψτε το ονοματεπώνυμό σας."));
  if (VT.digits(F("cPhone").value).length < 10) return fail("e2", "cPhone", T("Γράψτε ένα κινητό με 10 ψηφία, για να σας βρει ο οδηγός."));
  const em = F("cEmail").value.trim();
  if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return fail("e2", "cEmail", T("Το email δεν φαίνεται σωστό."));
  if (!F("cTerms").checked) return fail("e2", "cTerms", T("Χρειάζεται να συμφωνήσετε με τους όρους προκαταβολής."));
  return true;
}

async function submitBooking(btn) {
  const v = view(), t = tripOf(v), q = VT.quote(t);
  const qEl = window.I18N ? I18N.with("el", () => VT.quote(t)) : q;
  const row = {
    pickup_at: t.pickup, return_at: t.roundTrip ? t.returnAt : null, round_trip: t.roundTrip,
    from_label: S.from.label, from_lat: S.from.lat, from_lng: S.from.lng,
    to_label: S.to.label, to_lat: S.to.lat, to_lng: S.to.lng,
    stops: t.stops.map(p => ({ label: p.label, lat: p.lat, lng: p.lng })),
    passengers: +F("fPax").value, luggage: +F("fBags").value, child_seats: t.childSeats,
    distance_km: t.km, duration_min: t.min, path: S.route.path, route_est: !!S.route.est,
    quote: { lines: qEl.lines, fixed: q.fixed, tour: S.tour && S.to?.id === "tour-" + S.tour.id ? S.tour.title : null, lang: VT.lang() }, total: q.total, deposit: q.deposit,
    name: F("cName").value.trim(), phone: F("cPhone").value.trim(), email: F("cEmail").value.trim() || null,
    flight: F("cFlight").value.trim() || null, notes: F("cNotes").value.trim() || null
  };
  btn.disabled = true; btn.textContent = T("Καταχώρηση…");
  try {
    const { code } = await VT.backend.createBooking(row);
    Object.assign(S, { code, phone: row.phone, dep: q.deposit, sum: { from: row.from_label, to: row.to_label, when: row.pickup_at, total: q.total } });
    go(3);
  } catch (e) { F("e2").textContent = T("Η κράτηση δεν καταχωρήθηκε: {e} Δοκιμάστε ξανά ή καλέστε στο {phone}.", { e: e.message, phone: W().phone }); }
  finally { btn.disabled = false; btn.textContent = T("Κράτηση και προκαταβολή"); }
}

/* ---------- προκαταβολή ---------- */
const bankRows = code => {
  const all = VT.banks(W()), list = all.filter(VT.bankFilled), many = list.length > 1;
  const row = ([l, v]) => `<div><p><span>${l}</span><b>${v ? esc(v) : `<i style="font-weight:500;color:var(--mute)">${T("συμπληρώνεται από την εφαρμογή")}</i>`}</b></p>${v ? `<button type="button" class="btn ghost sm" data-copy="${esc(v)}">${T("Αντιγραφή")}</button>` : ""}</div>`;
  const acc = (B, i) => (many ? `<h4 class="bk-h">${esc(B.bankName || T("Λογαριασμός {n}", { n: i + 1 }))}</h4>` : "") + [[T("Δικαιούχος"), B.beneficiary], ["IBAN", B.iban], ...(many && B.bankName ? [] : [[T("Τράπεζα"), B.bankName]])].map(row).join("");
  return (many ? `<p class="bk-note">${T("Καταθέστε σε όποια από τις τράπεζες σας βολεύει.")}</p>` : "") + (list.length ? list : [all[0] || {}]).map(acc).join("") + (many ? '<h4 class="bk-h" aria-hidden="true"></h4>' : "") + row([T("Αιτιολογία"), code]);
};
function renderDeposit() {
  F("depCode").textContent = S.code;
  F("depAmt").textContent = money(S.dep);
  F("bank").innerHTML = bankRows(S.code);
}
function slipPicker(drop, input, prev, sendBtn, onFile) {
  const take = f => {
    if (!f) return;
    if (!/^image\/|application\/pdf/.test(f.type)) { VT.toast(T("Ανεβάστε φωτογραφία ή PDF."), "bad"); return; }
    if (f.size > 10 * 1024 * 1024) { VT.toast(T("Το αρχείο ξεπερνά τα 10 MB."), "bad"); return; }
    onFile(f);
    const isImg = /^image\//.test(f.type);
    prev.innerHTML = `<div class="preview">${isImg ? `<img alt="${esc(T("Προεπισκόπηση καταθετηρίου"))}" src="${URL.createObjectURL(f)}">` : ""}<div><b>${esc(f.name)}</b><br><small>${num(f.size / 1024)} KB</small></div></div>`;
    sendBtn.disabled = false;
  };
  input.addEventListener("change", () => take(input.files[0]));
  ["dragenter", "dragover"].forEach(x => drop.addEventListener(x, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(x => drop.addEventListener(x, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => take(e.dataTransfer.files[0]));
}

/* ---------- ολοκλήρωση / κατάσταση ---------- */
const timeline = (status, hasSlip) => {
  if (status === "cancelled") return `<p class="alert" style="margin-top:14px">${T("Η κράτηση έχει ακυρωθεί. Για οτιδήποτε καλέστε μας.")}</p>`;
  const lvl = { new: 1, slip: 2, confirmed: 3, done: 4 }[status] ?? 1;
  const items = [
    ["Η κράτηση καταχωρήθηκε", "Ο οδηγός ειδοποιήθηκε"],
    [hasSlip ? "Το καταθετήριο στάλθηκε" : "Αναμένεται το καταθετήριο", hasSlip ? "Ελέγχεται η κατάθεση" : "Ανεβάστε το από εδώ μόλις κάνετε την κατάθεση"],
    ["Επιβεβαίωση από τον οδηγό", "Θα σας ενημερώσει στο κινητό"],
    ["Καλό ταξίδι", "Ο οδηγός σας περιμένει στο σημείο παραλαβής"]
  ];
  return `<ol class="tl">${items.map(([a, b], i) => `<li class="${i < lvl ? "done" : i === lvl ? "now" : ""}"><i>✓</i><div><b>${T(a)}</b><small>${T(b)}</small></div></li>`).join("")}</ol>`;
};
function renderDone() {
  const s = S.sum || {};
  F("s4").innerHTML = `<svg class="okmark" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42"/><path d="M25 43l11 11 23-24"/></svg>
    <h3 style="font-size:28px">${T("Η κράτηση καταχωρήθηκε")}</h3>
    <p style="color:var(--mute);margin-top:8px">${T("Κωδικός")} <b style="color:var(--ink)">${esc(S.code)}</b> · ${esc(VT.labelStr(s.from || "").split(",")[0])} → ${esc(VT.labelStr(s.to || "").split(",")[0])}${s.when ? " · " + esc(VT.fmtDT(s.when)) : ""}</p>
    ${timeline(S.slipSent ? "slip" : "new", S.slipSent)}
    <p style="color:var(--mute)">${T("Κρατήστε τον κωδικό. Την πορεία της κράτησης τη βλέπετε στην ενότητα «Η κράτησή μου» με τον κωδικό και το κινητό σας.")}</p>
    <div class="actions"><a class="btn ghost" href="#mine">${T("Η κράτησή μου")}</a><button type="button" class="btn sea" id="again">${T("Νέα κράτηση")}</button></div>`;
  F("lkCode").value = S.code; F("lkPhone").value = S.phone;
}
async function lookup() {
  F("eLk").textContent = "";
  const code = F("lkCode").value.trim().toUpperCase(), phone = F("lkPhone").value;
  if (!code || VT.digits(phone).length < 10) return fail("eLk", !code ? "lkCode" : "lkPhone", T("Βάλτε κωδικό κράτησης και το κινητό που δώσατε."));
  const out = F("lkOut");
  out.innerHTML = `<p style="color:var(--mute)">${T("Αναζήτηση…")}</p>`;
  let b = null;
  try { b = await VT.backend.lookup(code, phone); } catch (e) { out.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (!b) { out.innerHTML = `<p class="err">${T("Δεν βρέθηκε κράτηση με αυτόν τον κωδικό και κινητό.")}</p>`; return; }
  const st = VT.STATUS[b.status] || VT.STATUS.new;
  out.innerHTML = `<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="font-size:24px">${esc(b.code)}</h3><span class="pill p-${esc(b.status)}">${esc(T(st.l))}</span></div>
    <p style="margin-top:8px"><b>${esc(VT.labelStr(b.from_label).split(",")[0])} → ${esc(VT.labelStr(b.to_label).split(",")[0])}</b><br><span style="color:var(--mute)">${esc(T("{when} · σύνολο {t} · προκαταβολή {d}", { when: VT.fmtDT(b.pickup_at), t: money(+b.total), d: money(+b.deposit) }))}</span></p>
    ${timeline(b.status, b.has_slip)}
    ${b.status === "new" ? `<label class="drop" id="lkDrop"><svg><use href="#i-up"/></svg><b>${T("Ανεβάστε το καταθετήριο")}</b><small>${T("Φωτογραφία ή PDF")}</small><input type="file" id="lkFile" accept="image/*,application/pdf"></label><div id="lkPrev"></div><div class="actions"><span></span><button type="button" class="btn sun" id="lkSend" disabled>${T("Αποστολή")}</button></div>` : ""}`;
  if (b.status === "new") {
    let file = null;
    slipPicker(F("lkDrop"), F("lkFile"), F("lkPrev"), F("lkSend"), f => (file = f));
    F("lkSend").onclick = async e => {
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = T("Αποστολή…");
      try { await VT.backend.uploadSlip(code, phone, file); VT.toast(T("Το καταθετήριο στάλθηκε. Ο οδηγός ειδοποιήθηκε.")); lookup(); }
      catch (er) { VT.toast(er.message, "bad"); btn.disabled = false; btn.textContent = T("Αποστολή"); }
    };
  }
}

/* ---------- ενδεικτικές τιμές ---------- */
function renderPrices() {
  const short = p => (p.kind === "air" && p.id === "ath-air" ? T("Αεροδρόμιο") : VT.plabel(p).split(",")[0].replace(/«.*»|“.*”|„.*“/, "").replace(/^(Λιμάνι|Port of|Hafen|Porto di|Порт|נמל) /, "").trim());
  const tm = new Date(); tm.setDate(tm.getDate() + 1); tm.setHours(10, 0, 0, 0);
  const rows = (C.popular || []).map(([a, b]) => {
    const A = VT.asPoint(VT.placeById(a)), B = VT.asPoint(VT.placeById(b));
    if (!A || !B) return null;
    const e = VT.estimate([A, B]);
    const q = VT.quote({ from: A, to: B, stops: [], km: e.km, min: e.min, pickup: tm.toISOString(), roundTrip: false, childSeats: 0 });
    return { A, B, km: e.km, total: q.total, fixed: q.fixed, nm: `${short(A)} → ${short(B)}` };
  }).filter(Boolean);
  const max = Math.max(...rows.map(r => r.total), 1);
  F("bars").innerHTML = rows.map((r, i) => `<button type="button" class="bar" data-i="${i}"><span class="nm">${esc(r.nm)}<small>${r.fixed ? T("σταθερή τιμή") : T("περίπου {km} km", { km: num(r.km) })}</small></span><span class="pr">${money(r.total)}</span><span class="tr"><i style="width:${Math.max(6, (r.total / max) * 100).toFixed(1)}%"></i></span></button>`).join("");
  F("bars").onclick = e => {
    const b = e.target.closest(".bar"); if (!b) return;
    const r = rows[+b.dataset.i];
    S.stops = []; renderStops();
    setPoint("from", r.A); setPoint("to", r.B);
    F("book").scrollIntoView({ behavior: "smooth" });
  };
  const P = VT.pricing();
  const rules = [
    ...(W().fixed || []).filter(([a, b]) => C.zones[a] && C.zones[b]).slice(0, 4).map(([a, b, p]) => [`${T(C.zones[a].label)} ↔ ${T(C.zones[b].label)}`, money(p)]),
    [T("Βασική χρέωση + ανά km"), `${money(P.baseFare)} + ${money(P.perKm)}/km`],
    [T("Ελάχιστη χρέωση"), money(P.minFare)],
    [T("Νυχτερινή ώρα {a}:00–{b}:00", { a: VT.pad(P.nightFrom), b: VT.pad(P.nightTo) }), `+${P.nightPct}%`],
    [T("Επιστροφή με το ίδιο όχημα"), `−${P.returnDiscountPct}%`],
    [T("Αναμονή, ίδια μέρα"), T("{x}/ώρα", { x: money(P.waitPerHour) })],
    [T("Εκτός {base}: άδεια χλμ οχήματος", { base: T(C.base?.label || "Αθήνα") }), `${money(P.emptyPerKm)}/km`],
    [T("Προκαταβολή για κράτηση"), `${P.depositPct}%`]
  ];
  F("rules").innerHTML = rules.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("");
}

/* ---------- κατάσταση για επαναφόρτωση ---------- */
const FIELDS = ["fDate", "fTime", "fPax", "fBags", "fSeats", "fRDate", "fRTime", "cName", "cPhone", "cEmail", "cFlight", "cNotes", "lkCode", "lkPhone"];
const snap = () => {};
const takeSnap = () => ({ S: { tour: S.tour, from: S.from, to: S.to, stops: S.stops, route: S.route, step: S.step, code: S.code, phone: S.phone, dep: S.dep, slipSent: S.slipSent, sum: S.sum },
  round: F("fRound").checked, f: Object.fromEntries(FIELDS.map(i => [i, F(i).value])) });
window.claude?.hot?.snapshot?.(takeSnap);

/* ---------- εκκίνηση ---------- */
function start(d) {
  fillConfig();
  const today = VT.localDate(), tm = new Date(); tm.setDate(tm.getDate() + 1);
  ["fDate", "qDate", "fRDate"].forEach(i => (F(i).min = today));
  F("fDate").value = F("qDate").value = VT.localDate(tm);
  F("fTime").value = F("qTime").value = "10:00";

  map = VT.MapView(F("map"));
  ac(F("qFrom"), (p, t) => setPoint("from", p, t, F("qFrom")));
  ac(F("fFrom"), (p, t) => setPoint("from", p, t, F("fFrom")));
  ac(F("qTo"), (p, t) => setPoint("to", p, t, F("qTo")));
  ac(F("fTo"), (p, t) => setPoint("to", p, t, F("fTo")));

  // καθρέφτισμα ημερομηνίας/ώρας μεταξύ γρήγορης μπάρας και φόρμας
  [["qDate", "fDate"], ["qTime", "fTime"]].forEach(([a, b]) => {
    F(a).addEventListener("input", () => { F(b).value = F(a).value; if (S.tour) tourReturn(); paint(); });
    F(b).addEventListener("input", () => { F(a).value = F(b).value; if (S.tour) tourReturn(); paint(); });
  });
  F("tourGrid").addEventListener("click", e => { const b = e.target.closest("[data-tour]"); if (b) bookTour(b.dataset.tour); });
  ["fRDate", "fRTime", "fSeats", "fPax", "fBags"].forEach(i => F(i).addEventListener("input", paint));
  F("fRound").addEventListener("change", () => {
    F("retBox").hidden = !F("fRound").checked;
    if (F("fRound").checked && !F("fRDate").value) { F("fRDate").value = F("fDate").value; F("fRTime").value = "18:00"; }
    paint();
  });
  $$(".stepper").forEach(s => s.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const inp = s.querySelector("input");
    inp.value = Math.min(+inp.max, Math.max(+inp.min, (+inp.value || 0) + +b.dataset.d));
    paint();
  }));
  F("addStop").onclick = () => { S.stops.push(null); renderStops(); F("fStop" + (S.stops.length - 1)).focus(); };
  F("stops").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { S.stops.splice(+b.dataset.rm, 1); renderStops(); recalc(); } });

  F("quick").addEventListener("submit", e => {
    e.preventDefault();
    if (!S.from) { F("qFrom").focus(); VT.toast(T("Επιλέξτε αφετηρία από τη λίστα."), "bad"); return; }
    if (!S.to) { F("qTo").focus(); VT.toast(T("Επιλέξτε προορισμό από τη λίστα."), "bad"); return; }
    F("book").scrollIntoView({ behavior: "smooth" });
  });
  F("s1").addEventListener("submit", e => { e.preventDefault(); if (check1()) go(2); });
  F("s2").addEventListener("submit", e => { e.preventDefault(); if (check2()) submitBooking(F("go3")); });
  $$("[data-back]").forEach(b => (b.onclick = () => go(S.step - 1)));
  F("cpCode").onclick = e => VT.copy(S.code, e.currentTarget);
  F("bank").addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (b) VT.copy(b.dataset.copy, b); });
  slipPicker(F("drop"), F("slipFile"), F("slipPrev"), F("slipSend"), f => (S.file = f));
  F("slipSend").onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = T("Αποστολή…"); F("e3").textContent = "";
    try { await VT.backend.uploadSlip(S.code, S.phone, S.file); S.slipSent = true; go(4); }
    catch (er) { F("e3").textContent = er.message; btn.disabled = false; }
    finally { btn.textContent = T("Αποστολή καταθετηρίου"); }
  };
  F("slipLater").onclick = () => { S.slipSent = false; go(4); };
  F("s4").addEventListener("click", e => {
    if (e.target.id !== "again") return;
    Object.assign(S, { tour: null, from: null, to: null, stops: [], route: null, code: null, slipSent: false, file: null });
    ["qFrom", "fFrom", "qTo", "fTo", "cNotes", "cFlight"].forEach(i => { F(i).value = ""; F(i).classList.remove("ok"); });
    F("cTerms").checked = false; F("slipPrev").innerHTML = ""; F("slipFile").value = ""; F("slipSend").disabled = true;
    renderStops(); paint(); go(1);
  });
  F("lk").addEventListener("submit", e => { e.preventDefault(); lookup(); });

  // επαναφορά μετά από ανανέωση σελίδας
  if (d && d.S) {
    Object.assign(S, d.S);
    FIELDS.forEach(i => d.f?.[i] != null && (F(i).value = d.f[i]));
    F("fRound").checked = !!d.round; F("retBox").hidden = !d.round;
    if (S.from) setPoint("from", S.from); if (S.to) setPoint("to", S.to);
    renderStops();
    if (S.step > 1) go(S.step, false);
  } else if (C.exampleRoute) {
    const [a, b] = C.exampleRoute.map(id => VT.asPoint(VT.placeById(id)));
    if (a && b) VT.route([a, b]).then(r => { if (!S.from && !S.to) { ex = { from: a, to: b, stops: [], route: r, example: true }; paint(); } });
  }
  renderStops();
  paint();
  VT.ready.then(() => { fillConfig(); renderPrices(); paint(); }).catch(() => VT.toast(T("Η σύνδεση με το σύστημα κρατήσεων απέτυχε."), "bad"));
  renderPrices();
  window.I18N?.onChange(() => {
    fillConfig(); renderStops(); renderPrices(); map = VT.MapView(F("map")); paint();
    ["from", "to"].forEach(w => S[w] && PAIR[w].forEach(id => (F(id).value = VT.plabel(S[w]))));
    if (S.step === 3) renderDeposit();
    if (S.step === 4) renderDone();
    if (F("lkOut").querySelector(".tl")) lookup();
  });
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
