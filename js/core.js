/* core.js — κοινή λογική για site και εφαρμογή ιδιοκτήτη:
   τοποθεσίες, υπολογισμός τιμής, χάρτης, αποθήκευση κρατήσεων. */
(() => {
const C = window.VAN_CONFIG || {};
const VT = (window.VT = { cfg: C });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = n => String(n).padStart(2, "0");
Object.assign(VT, { $, $$, pad });
/* μεταφράσεις: στο site πελάτη υπάρχει το I18N· στην εφαρμογή ιδιοκτήτη όλα μένουν ελληνικά */
const T = (VT.t = (s, v) => (window.I18N ? I18N.t(s, v) : v ? String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m)) : s));
const LOC = () => (window.I18N ? I18N.locale : "el-GR");
VT.lang = () => (window.I18N ? I18N.lang : "el");

VT.isDemo = !(C.supabase && C.supabase.url && C.supabase.anonKey);
VT.hasGoogle = !!C.googleMapsKey;
VT.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
VT.money = n => new Intl.NumberFormat(LOC(), { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
VT.num = (n, d = 0) => new Intl.NumberFormat(LOC(), { maximumFractionDigits: d }).format(n);
VT.fmtDT = d => new Intl.DateTimeFormat(LOC(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d));
VT.fmtDay = d => new Intl.DateTimeFormat(LOC(), { weekday: "long", day: "numeric", month: "long" }).format(new Date(d));
VT.fmtTime = d => new Intl.DateTimeFormat(LOC(), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d));
VT.fmtDur = m => (m >= 60 ? T("{h} ώ {m}′", { h: Math.floor(m / 60), m: pad(m % 60) }) : `${m}′`);
VT.norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ς/g, "σ");
VT.digits = s => String(s || "").replace(/\D/g, "");
VT.localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
VT.combine = (date, time) => (date && time ? new Date(`${date}T${time}`) : null);
VT.genCode = () => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(6));
  return `${C.codePrefix || "VT"}-${[...r].map(x => a[x % a.length]).join("")}`;
};
VT.phoneMatch = (a, b) => { const x = VT.digits(a).slice(-10), y = VT.digits(b).slice(-10); return x.length >= 10 && x === y; };

VT.STATUS = {
  new: { l: "Αναμένεται προκαταβολή", s: "Νέα" },
  slip: { l: "Καταθετήριο προς έλεγχο", s: "Προς έλεγχο" },
  confirmed: { l: "Επιβεβαιωμένη", s: "Επιβεβαιωμένη" },
  done: { l: "Ολοκληρώθηκε", s: "Ολοκληρώθηκε" },
  cancelled: { l: "Ακυρώθηκε", s: "Ακυρώθηκε" }
};

/* ---------- Τοποθεσίες (για demo αναζήτηση και ενδεικτικές τιμές) ---------- */
const P = [
  ["ath-air", "Αεροδρόμιο Αθηνών «Ελ. Βενιζέλος»", "Σπάτα, Αττική", 37.9364, 23.9445, "air", 1],
  ["ath-center", "Σύνταγμα, κέντρο Αθήνας", "Αθήνα", 37.9755, 23.7348, "city", 1],
  ["piraeus", "Λιμάνι Πειραιά", "Πειραιάς", 37.942, 23.6465, "port", 1],
  ["rafina", "Λιμάνι Ραφήνας", "Ραφήνα, Αττική", 38.022, 24.009, "port", 1],
  ["lavrio", "Λιμάνι Λαυρίου", "Λαύριο, Αττική", 37.713, 24.056, "port", 0],
  ["acropolis", "Ακρόπολη", "Αθήνα", 37.9715, 23.7257, "sight", 0],
  ["glyfada", "Γλυφάδα", "Νότια προάστια", 37.865, 23.753, "city", 0],
  ["vouliagmeni", "Βουλιαγμένη", "Νότια προάστια", 37.809, 23.78, "city", 0],
  ["kifisia", "Κηφισιά", "Βόρεια προάστια", 38.074, 23.811, "city", 0],
  ["marousi", "Μαρούσι", "Βόρεια προάστια", 38.05, 23.807, "city", 0],
  ["sounio", "Ναός Ποσειδώνα, Σούνιο", "Αττική", 37.6503, 24.0246, "sight", 0],
  ["marathonas", "Μαραθώνας", "Αττική", 38.153, 23.963, "city", 0],
  ["porto-rafti", "Πόρτο Ράφτη", "Αττική", 37.887, 24.035, "city", 0],
  ["nea-makri", "Νέα Μάκρη", "Αττική", 38.087, 23.98, "city", 0],
  ["elefsina", "Ελευσίνα", "Αττική", 38.041, 23.542, "city", 0],
  ["megara", "Μέγαρα", "Αττική", 37.996, 23.344, "city", 0],
  ["oropos", "Ωρωπός", "Αττική", 38.317, 23.757, "port", 0],
  ["loutraki", "Λουτράκι", "Κορινθία", 37.975, 22.977, "city", 0],
  ["korinthos", "Κόρινθος", "Κορινθία", 37.939, 22.932, "city", 0],
  ["xylokastro", "Ξυλόκαστρο", "Κορινθία", 38.076, 22.634, "city", 0],
  ["nafplio", "Ναύπλιο", "Αργολίδα", 37.567, 22.802, "city", 1],
  ["epidavros", "Αρχαίο θέατρο Επιδαύρου", "Αργολίδα", 37.596, 23.079, "sight", 0],
  ["mykines", "Μυκήνες", "Αργολίδα", 37.731, 22.756, "sight", 0],
  ["argos", "Άργος", "Αργολίδα", 37.633, 22.729, "city", 0],
  ["porto-heli", "Πόρτο Χέλι", "Αργολίδα", 37.322, 23.149, "city", 0],
  ["ermioni", "Ερμιόνη", "Αργολίδα", 37.384, 23.247, "city", 0],
  ["tripoli", "Τρίπολη", "Αρκαδία", 37.51, 22.379, "city", 1],
  ["leonidio", "Λεωνίδιο", "Αρκαδία", 37.167, 22.858, "city", 0],
  ["megalopoli", "Μεγαλόπολη", "Αρκαδία", 37.401, 22.141, "city", 0],
  ["sparti", "Σπάρτη", "Λακωνία", 37.074, 22.43, "city", 0],
  ["monemvasia", "Μονεμβασιά", "Λακωνία", 36.687, 23.056, "sight", 0],
  ["gytheio", "Γύθειο", "Λακωνία", 36.759, 22.566, "city", 0],
  ["kalamata", "Καλαμάτα", "Μεσσηνία", 37.039, 22.114, "city", 1],
  ["pylos", "Πύλος", "Μεσσηνία", 36.913, 21.696, "city", 0],
  ["kyparissia", "Κυπαρισσία", "Μεσσηνία", 37.251, 21.673, "city", 0],
  ["olympia", "Αρχαία Ολυμπία", "Ηλεία", 37.638, 21.63, "sight", 0],
  ["pyrgos", "Πύργος", "Ηλεία", 37.675, 21.441, "city", 0],
  ["amaliada", "Αμαλιάδα", "Ηλεία", 37.798, 21.35, "city", 0],
  ["kyllini", "Λιμάνι Κυλλήνης", "Ηλεία", 37.937, 21.146, "port", 0],
  ["patra", "Πάτρα", "Αχαΐα", 38.2466, 21.7346, "city", 1],
  ["patra-port", "Λιμάνι Πάτρας", "Αχαΐα", 38.232, 21.726, "port", 0],
  ["aigio", "Αίγιο", "Αχαΐα", 38.25, 22.081, "city", 0],
  ["kalavryta", "Καλάβρυτα", "Αχαΐα", 38.033, 22.112, "city", 0],
  ["nafpaktos", "Ναύπακτος", "Αιτωλοακαρνανία", 38.392, 21.827, "city", 0],
  ["mesologgi", "Μεσολόγγι", "Αιτωλοακαρνανία", 38.368, 21.43, "city", 0],
  ["agrinio", "Αγρίνιο", "Αιτωλοακαρνανία", 38.621, 21.408, "city", 0],
  ["delphi", "Δελφοί", "Φωκίδα", 38.48, 22.501, "sight", 1],
  ["arachova", "Αράχωβα", "Βοιωτία", 38.48, 22.584, "city", 0],
  ["galaxidi", "Γαλαξίδι", "Φωκίδα", 38.377, 22.383, "city", 0],
  ["amfissa", "Άμφισσα", "Φωκίδα", 38.528, 22.376, "city", 0],
  ["livadeia", "Λιβαδειά", "Βοιωτία", 38.436, 22.876, "city", 0],
  ["thiva", "Θήβα", "Βοιωτία", 38.325, 23.319, "city", 0],
  ["chalkida", "Χαλκίδα", "Εύβοια", 38.464, 23.603, "city", 0],
  ["eretria", "Ερέτρια", "Εύβοια", 38.395, 23.793, "city", 0],
  ["kymi", "Κύμη", "Εύβοια", 38.633, 24.1, "city", 0],
  ["istiaia", "Ιστιαία", "Εύβοια", 38.955, 23.153, "city", 0],
  ["karpenisi", "Καρπενήσι", "Ευρυτανία", 38.915, 21.796, "city", 0],
  ["lamia", "Λαμία", "Φθιώτιδα", 38.899, 22.434, "city", 0],
  ["kamena-vourla", "Καμένα Βούρλα", "Φθιώτιδα", 38.777, 22.786, "city", 0],
  ["volos", "Βόλος", "Μαγνησία", 39.362, 22.942, "city", 1],
  ["almyros", "Αλμυρός", "Μαγνησία", 39.181, 22.76, "city", 0],
  ["larisa", "Λάρισα", "Θεσσαλία", 39.639, 22.419, "city", 1],
  ["farsala", "Φάρσαλα", "Λάρισα", 39.295, 22.383, "city", 0],
  ["karditsa", "Καρδίτσα", "Θεσσαλία", 39.365, 21.921, "city", 0],
  ["trikala", "Τρίκαλα", "Θεσσαλία", 39.555, 21.768, "city", 0],
  ["kalampaka", "Μετέωρα, Καλαμπάκα", "Τρίκαλα", 39.706, 21.627, "sight", 1],
  ["ioannina", "Ιωάννινα", "Ήπειρος", 39.665, 20.853, "city", 1],
  ["metsovo", "Μέτσοβο", "Ήπειρος", 39.77, 21.183, "city", 0],
  ["igoumenitsa", "Λιμάνι Ηγουμενίτσας", "Θεσπρωτία", 39.503, 20.265, "port", 0],
  ["parga", "Πάργα", "Πρέβεζα", 39.285, 20.4, "city", 0],
  ["preveza", "Πρέβεζα", "Ήπειρος", 38.959, 20.751, "city", 0],
  ["arta", "Άρτα", "Ήπειρος", 39.16, 20.985, "city", 0],
  ["katerini", "Κατερίνη", "Πιερία", 40.271, 22.506, "city", 0],
  ["litochoro", "Λιτόχωρο, Όλυμπος", "Πιερία", 40.103, 22.502, "sight", 0],
  ["thess", "Θεσσαλονίκη", "Μακεδονία", 40.6401, 22.9444, "city", 1],
  ["skg", "Αεροδρόμιο Θεσσαλονίκης «Μακεδονία»", "Θεσσαλονίκη", 40.5197, 22.9709, "air", 0],
  ["moudania", "Νέα Μουδανιά, Χαλκιδική", "Χαλκιδική", 40.24, 23.283, "city", 0],
  ["polygyros", "Πολύγυρος", "Χαλκιδική", 40.378, 23.443, "city", 0],
  ["veroia", "Βέροια", "Ημαθία", 40.524, 22.202, "city", 0],
  ["naousa", "Νάουσα", "Ημαθία", 40.629, 22.068, "city", 0],
  ["edessa", "Έδεσσα", "Πέλλα", 40.8, 22.047, "city", 0],
  ["giannitsa", "Γιαννιτσά", "Πέλλα", 40.792, 22.408, "city", 0],
  ["kilkis", "Κιλκίς", "Μακεδονία", 40.993, 22.875, "city", 0],
  ["kozani", "Κοζάνη", "Δυτική Μακεδονία", 40.301, 21.789, "city", 0],
  ["ptolemaida", "Πτολεμαΐδα", "Κοζάνη", 40.513, 21.679, "city", 0],
  ["grevena", "Γρεβενά", "Δυτική Μακεδονία", 40.084, 21.427, "city", 0],
  ["kastoria", "Καστοριά", "Δυτική Μακεδονία", 40.519, 21.268, "city", 0],
  ["florina", "Φλώρινα", "Δυτική Μακεδονία", 40.782, 21.409, "city", 0],
  ["serres", "Σέρρες", "Μακεδονία", 41.086, 23.547, "city", 0],
  ["drama", "Δράμα", "Μακεδονία", 41.15, 24.147, "city", 0],
  ["kavala", "Καβάλα", "Μακεδονία", 40.937, 24.413, "city", 0],
  ["xanthi", "Ξάνθη", "Θράκη", 41.135, 24.888, "city", 0],
  ["komotini", "Κομοτηνή", "Θράκη", 41.122, 25.406, "city", 0],
  ["alexandroupoli", "Αλεξανδρούπολη", "Θράκη", 40.846, 25.874, "city", 0]
];
VT.places = P.map(([id, name, sub, lat, lng, kind, top]) => ({ id, name, sub, lat, lng, kind, top }));
VT.placeById = id => VT.places.find(p => p.id === id);
VT.asPoint = p => p && { id: p.id, label: p.name, lat: p.lat, lng: p.lng, kind: p.kind };
/* ονόματα στη γλώσσα του επισκέπτη· μέσα στις κρατήσεις μένουν πάντα τα ελληνικά */
VT.pname = p => (window.I18N ? I18N.pname(p) : p.name);
VT.psub = s => (window.I18N ? I18N.psub(s) : s);
VT.plabel = p => { if (!p) return ""; const pl = VT.placeById(p.id); return pl ? VT.pname(pl) : T(p.label); };
VT.labelStr = s => { const pl = VT.places.find(p => p.name === s); return pl ? VT.pname(pl) : T(s); };

/* ---------- Αποστάσεις ---------- */
const rad = x => (x * Math.PI) / 180;
VT.hav = (a, b) => {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};
const ROAD = 1.28; // συντελεστής ευθείας → δρόμου για εκτιμήσεις
VT.roadKm = (a, b) => VT.hav(a, b) * ROAD;
VT.estimate = pts => {
  let km = 0;
  for (let i = 1; i < pts.length; i++) km += VT.roadKm(pts[i - 1], pts[i]);
  km = Math.max(1, Math.round(km * 10) / 10);
  return { km, min: Math.round((km / 68) * 60 + 6), path: pts.map(p => [p.lat, p.lng]), est: true };
};

/* ---------- Τιμολόγηση ---------- */
VT.pricing = () => Object.assign({}, C.pricing, VT._pricingOverride || {});
const isNight = (d, Pr) => {
  const h = d.getHours();
  return Pr.nightFrom < Pr.nightTo ? h >= Pr.nightFrom && h < Pr.nightTo : h >= Pr.nightFrom || h < Pr.nightTo;
};
const zoneOf = p => Object.entries(C.zones || {}).find(([, z]) => VT.hav(p, z) <= z.r)?.[0];
VT.fixedFor = (a, b) => {
  const za = zoneOf(a), zb = zoneOf(b);
  if (!za || !zb) return null;
  const f = (VT.site?.fixed || C.fixed || []).find(([x, y]) => (x === za && y === zb) || (x === zb && y === za));
  return f ? { price: f[2], label: `${T(C.zones[f[0]].label)} ↔ ${T(C.zones[f[1]].label)}` } : null;
};
VT.emptyKm = p => Math.max(0, VT.roadKm(C.base, p) - VT.pricing().freeRadiusKm);

/* λογαριασμοί τράπεζας: ο πρώτος μένει και στο «bank» για συμβατότητα */
VT.banks = (s = VT.site || {}) => (Array.isArray(s.banks) && s.banks.length ? s.banks : [s.bank || {}]);
VT.bankFilled = b => !!(b && (b.beneficiary || b.iban || b.bankName));

/* t: { from, to, stops, km, min, pickup, roundTrip, returnAt, childSeats } */
VT.quote = (t, Pr = VT.pricing()) => {
  const L = [];
  const add = (l, v, sub) => { if (Math.abs(v) >= 0.005) L.push({ l, v, sub }); return v; };
  const fixed = !t.stops?.length && t.from && t.to ? VT.fixedFor(t.from, t.to) : null;
  const legBase = () => (fixed ? fixed.price : Math.max(Pr.minFare, Pr.baseFare + t.km * Pr.perKm));
  let total = 0;
  const pickup = t.pickup ? new Date(t.pickup) : null;

  if (t.tour && t.tour.price) {
    total += add(T(t.tour.title), +t.tour.price, T("Σταθερή τιμή εκδρομής, με αναμονή και επιστροφή"));
    if (t.childSeats) total += add(T("Παιδικά καθίσματα × {n}", { n: t.childSeats }), t.childSeats * Pr.childSeat);
    total = Math.round(total);
    const dp = Math.ceil((total * Pr.depositPct) / 100);
    return { lines: L, total, deposit: dp, rest: total - dp, fixed: true, depositPct: Pr.depositPct };
  }
  if (fixed) total += add(T("Σταθερή τιμή"), fixed.price, fixed.label);
  else {
    total += add(T("Διαδρομή {km} km", { km: VT.num(t.km, 1) }), Pr.baseFare + t.km * Pr.perKm, T("{a} βάση + {b}/km", { a: VT.money(Pr.baseFare), b: VT.money(Pr.perKm) }));
    if (Pr.baseFare + t.km * Pr.perKm < Pr.minFare) total += add(T("Ελάχιστη χρέωση"), Pr.minFare - (Pr.baseFare + t.km * Pr.perKm), T("Καμία διαδρομή κάτω από {x}", { x: VT.money(Pr.minFare) }));
  }
  const outNight = pickup && isNight(pickup, Pr);
  if (outNight) total += add(T("Νυχτερινή ώρα +{p}%", { p: Pr.nightPct }), (legBase() * Pr.nightPct) / 100, `${pad(Pr.nightFrom)}:00–${pad(Pr.nightTo)}:00`);

  // άδεια χιλιόμετρα προς/από τη βάση
  let empty = 0;
  if (t.from && t.to) {
    const arrive = pickup ? new Date(+pickup + (t.min || 0) * 60000) : null;
    const back = t.returnAt ? new Date(t.returnAt) : null;
    const sameDay = t.roundTrip && arrive && back && (back - arrive) / 3600000 <= 10;
    if (!t.roundTrip) empty = VT.emptyKm(t.from) + VT.emptyKm(t.to);
    else if (sameDay) empty = 2 * VT.emptyKm(t.from);
    else empty = 2 * (VT.emptyKm(t.from) + VT.emptyKm(t.to));
    if (sameDay) {
      const hrs = Math.max(0, Math.min(12, (back - arrive) / 3600000 - Pr.waitFreeHours));
      total += add(T("Αναμονή {h} ώρες", { h: VT.num(hrs, 1) }), Math.round(hrs * 2) / 2 * Pr.waitPerHour, Pr.waitFreeHours === 1 ? T("{x}/ώρα, η πρώτη ώρα δωρεάν", { x: VT.money(Pr.waitPerHour) }) : T("{x}/ώρα, οι πρώτες {n} ώρες δωρεάν", { x: VT.money(Pr.waitPerHour), n: Pr.waitFreeHours }));
    }
  }
  if (empty > 0.5) total += add(T("Μετακίνηση οχήματος {km} km", { km: VT.num(empty) }), empty * Pr.emptyPerKm, T("Τα χιλιόμετρα που κάνει άδειο το όχημα από και προς {base}, {x}/km", { base: T(C.base?.label || "Αθήνα"), x: VT.money(Pr.emptyPerKm) }));

  if (t.roundTrip) {
    const rn = t.returnAt && isNight(new Date(t.returnAt), Pr);
    const back = legBase() * (rn ? 1 + Pr.nightPct / 100 : 1);
    total += add(T("Διαδρομή επιστροφής"), back, rn ? T("Περιλαμβάνει νυχτερινή +{p}%", { p: Pr.nightPct }) : T("Ίδια διαδρομή αντίστροφα"));
    total += add(T("Έκπτωση επιστροφής −{p}%", { p: Pr.returnDiscountPct }), -(back * Pr.returnDiscountPct) / 100);
  }
  if (t.childSeats) total += add(T("Παιδικά καθίσματα × {n}", { n: t.childSeats }), t.childSeats * Pr.childSeat);

  total = Math.round(total);
  const deposit = Math.ceil((total * Pr.depositPct) / 100);
  return { lines: L, total, deposit, rest: total - deposit, fixed: !!fixed, depositPct: Pr.depositPct };
};

/* ---------- Αναζήτηση τοποθεσιών ---------- */
let sess = null;
const gHead = mask => ({ "Content-Type": "application/json", "X-Goog-Api-Key": C.googleMapsKey, ...(mask ? { "X-Goog-FieldMask": mask } : {}) });
VT.geo = {
  async search(q) {
    q = String(q || "").trim();
    if (VT.hasGoogle) {
      if (q.length < 3) return q ? [] : VT.places.filter(p => p.top && p.kind !== "city").map(VT.geo.fromPlace);
      sess ||= crypto.randomUUID();
      const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
        method: "POST", headers: gHead(),
        body: JSON.stringify({ input: q, languageCode: VT.lang(), includedRegionCodes: ["gr"], sessionToken: sess,
          locationBias: { circle: { center: { latitude: C.base.lat, longitude: C.base.lng }, radius: 50000 } } })
      });
      const j = await r.json();
      return (j.suggestions || []).filter(s => s.placePrediction).map(s => {
        const p = s.placePrediction;
        return { id: p.placeId, main: p.structuredFormat?.mainText?.text || p.text?.text, sub: p.structuredFormat?.secondaryText?.text || "", g: 1 };
      });
    }
    const words = VT.norm(q).split(/\s+/).filter(Boolean);
    const list = words.length ? VT.places.filter(p => { const h = VT.norm(p.name + " " + p.sub + " " + p.id + " " + (window.I18N ? I18N.latin(p.id) + " " + I18N.subLatin(p.sub) + " " + VT.pname(p) + " " + VT.psub(p.sub) : "")); return words.every(w => h.includes(w)); }) : VT.places.filter(p => p.top);
    return list.slice(0, 8).map(VT.geo.fromPlace);
  },
  fromPlace: p => ({ id: p.id, main: VT.pname(p), sub: VT.psub(p.sub), kind: p.kind }),
  async resolve(it) {
    if (!it.g) return VT.asPoint(VT.placeById(it.id));
    const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(it.id)}?languageCode=${VT.lang()}${sess ? "&sessionToken=" + sess : ""}`, { headers: gHead("location,types") });
    sess = null;
    const j = await r.json();
    if (!j.location) throw new Error("no location");
    const kind = (j.types || []).includes("airport") ? "air" : (j.types || []).some(x => /ferry|harbor|port/.test(x)) ? "port" : "city";
    return { id: it.id, label: it.sub ? `${it.main}, ${it.sub.replace(/, Ελλάδα$/, "")}` : it.main, lat: j.location.latitude, lng: j.location.longitude, kind };
  }
};

/* ---------- Διαδρομή ---------- */
const decode = s => {
  const out = []; let i = 0, lat = 0, lng = 0;
  while (i < s.length) {
    for (const k of [0, 1]) {
      let b, sh = 0, r = 0;
      do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      const d = r & 1 ? ~(r >> 1) : r >> 1;
      if (k) lng += d; else lat += d;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
};
const thin = (a, max = 350) => { if (a.length <= max) return a; const st = a.length / max; const o = []; for (let i = 0; i < a.length; i += st) o.push(a[Math.floor(i)]); o.push(a.at(-1)); return o; };
VT.route = async pts => {
  if (!VT.hasGoogle) return VT.estimate(pts);
  const ll = p => ({ location: { latLng: { latitude: p.lat, longitude: p.lng } } });
  try {
    const r = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST", headers: gHead("routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline"),
      body: JSON.stringify({ origin: ll(pts[0]), destination: ll(pts.at(-1)), intermediates: pts.slice(1, -1).map(ll), travelMode: "DRIVE", languageCode: "el", units: "METRIC" })
    });
    const rt = (await r.json()).routes?.[0];
    if (!rt) throw 0;
    return { km: Math.round(rt.distanceMeters / 100) / 10, min: Math.round(parseInt(rt.duration) / 60), path: thin(decode(rt.polyline.encodedPolyline)), est: false };
  } catch { return VT.estimate(pts); }
};
VT.navUrl = b => {
  const s = p => `${p.lat},${p.lng}`;
  const w = (b.stops || []).map(s).join("|");
  return `https://www.google.com/maps/dir/?api=1&origin=${s({ lat: b.from_lat, lng: b.from_lng })}&destination=${s({ lat: b.to_lat, lng: b.to_lng })}${w ? "&waypoints=" + encodeURIComponent(w) : ""}&travelmode=driving`;
};

/* ---------- Χάρτης ---------- */
const TONE = { sun: "#e8692a", sea: "#1d7f80", coral: "#d2401f", slate: "#8a9a9b", sky: "#1d7f80", white: "#9fb0b0" };
const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
let gLoad;
const loadGoogle = () => (gLoad ||= new Promise((res, rej) => {
  window.__vtg = res;
  loadScript(`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(C.googleMapsKey)}&v=weekly&loading=async&language=el&region=GR&callback=__vtg`).catch(rej);
}));
const GSTYLE = [
  { elementType: "geometry", stylers: [{ color: "#f7f2ea" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#a9dcd8" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#ffd9a6" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#3d5455" }] }
];

VT.MapView = el => (VT.hasGoogle ? gMap(el) : svgMap(el));

function gMap(el) {
  let map, objs = [], pending = [];
  loadGoogle().then(async () => {
    await google.maps.importLibrary("maps");
    await google.maps.importLibrary("marker");
    map = new google.maps.Map(el, { center: { lat: 38.6, lng: 23.2 }, zoom: 6, disableDefaultUI: true, zoomControl: true, gestureHandling: "cooperative", styles: GSTYLE });
    render();
  }).catch(() => { el.innerHTML = '<p class="map-err">Ο χάρτης δεν φόρτωσε. Ελέγξτε το κλειδί Google Maps.</p>'; });
  const pin = (p, text, color) => objs.push(new google.maps.Marker({ map, position: { lat: p[0], lng: p[1] }, label: { text, color: text === "B" ? "#ffffff" : "#0f3d40", fontWeight: "700", fontSize: "12px" },
    icon: { path: google.maps.SymbolPath.CIRCLE, scale: 11, fillColor: color, fillOpacity: 1, strokeColor: "#ffffff", strokeWeight: 3 } }));
  function render() {
    if (!map) return;
    objs.forEach(o => o.setMap(null)); objs = [];
    const b = new google.maps.LatLngBounds();
    pending.forEach(r => {
      const path = r.path.map(([lat, lng]) => ({ lat, lng }));
      path.forEach(p => b.extend(p));
      objs.push(new google.maps.Polyline({ map, path, strokeColor: "#ffffff", strokeWeight: 10, strokeOpacity: 0.95, geodesic: r.est }));
      objs.push(new google.maps.Polyline({ map, path, strokeColor: TONE[r.tone] || TONE.sea, strokeWeight: 5, geodesic: r.est }));
      (r.pins || []).forEach((p, i, a) => pin([p.lat, p.lng], i === 0 ? "A" : i === a.length - 1 ? "B" : String(i), i === a.length - 1 ? TONE.sun : "#ffffff"));
    });
    if (!b.isEmpty()) { map.fitBounds(b, 56); if (pending.length === 1 && pending[0].path.length < 3) google.maps.event.addListenerOnce(map, "idle", () => map.getZoom() > 13 && map.setZoom(13)); }
  }
  return { draw(rs) { pending = rs || []; render(); }, onPick() {} };
}

function svgMap(el) {
  el.classList.add("svgmap");
  el.innerHTML = `<svg role="img" aria-label="${VT.esc(T("Χάρτης διαδρομής"))}"></svg>`;
  const svg = el.firstChild;
  let routes = [], onPick = null, drawn = "";
  const k = Math.cos(rad(38.5));
  const render = () => {
    const W = el.clientWidth || 600, H = el.clientHeight || 400;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let pts = routes.flatMap(r => r.path);
    if (!pts.length) pts = VT.places.map(p => [p.lat, p.lng]);
    const lats = pts.map(p => p[0]), lngs = pts.map(p => p[1]);
    let la0 = Math.min(...lats), la1 = Math.max(...lats), lo0 = Math.min(...lngs), lo1 = Math.max(...lngs);
    const cLat = (la0 + la1) / 2, cLng = (lo0 + lo1) / 2;
    const spanY = Math.max(la1 - la0, 0.18), spanX = Math.max((lo1 - lo0) * k, 0.18);
    const padd = Math.min(70, W * 0.14);
    const s = Math.min((W - 2 * padd) / spanX, (H - 2 * padd) / spanY);
    const X = lng => W / 2 + (lng - cLng) * k * s, Y = lat => H / 2 - (lat - cLat) * s;
    const inView = (x, y) => x > -20 && x < W + 20 && y > -20 && y < H + 20;
    // πλέγμα γεωγραφικών συντεταγμένων
    const step = s > 900 ? 0.1 : s > 250 ? 0.5 : 1;
    let grid = "";
    for (let a = Math.floor((cLat - H / s) / step) * step; a < cLat + H / s; a += step) grid += `<line x1="0" x2="${W}" y1="${Y(a).toFixed(1)}" y2="${Y(a).toFixed(1)}"/>`;
    for (let o = Math.floor((cLng - W / s / k) / step) * step; o < cLng + W / s / k; o += step) grid += `<line y1="0" y2="${H}" x1="${X(o).toFixed(1)}" x2="${X(o).toFixed(1)}"/>`;
    // ετικέτες χωρίς επικαλύψεις: πρώτα οι καρφίτσες της διαδρομής, μετά οι τίτλοι, μετά οι πόλεις
    const boxes = [];
    const free = b => !boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    const tw = (t, px) => t.length * px * 0.56 + 6;
    const nice = t => String(t).split(",")[0].replace(/«.*»|“.*”|„.*“/, "").trim();
    let pins = "";
    if (routes.length === 1) {
      (routes[0].pins || []).forEach((p, i, a) => {
        const x = X(p.lng), y = Y(p.lat), last = i === a.length - 1, txt = i === 0 ? "A" : last ? "B" : i;
        const nm = nice(VT.plabel(p)), w = tw(nm, 13);
        const right = x + 19 + w < W - 6 || x - 19 - w < 6;
        boxes.push([x - 14, y - 14, x + 14, y + 14]);
        const bx = right ? [x + 17, y - 10, x + 19 + w, y + 8] : [x - 19 - w, y - 10, x - 17, y + 8];
        const show = free(bx); if (show) boxes.push(bx);
        pins += `<g class="m-pin${last ? " end" : ""}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/><text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle">${txt}</text>${show ? `<text class="m-pl" x="${(x + (right ? 19 : -19)).toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="${right ? "start" : "end"}">${VT.esc(nm)}</text>` : ""}</g>`;
      });
    }
    const XY = routes.map(r => r.path.map(([a, o]) => [X(o), Y(a)]));
    if (routes.length > 1) routes.forEach((r, ri) => {
      const xy = XY[ri], e = xy.at(-1), b0 = xy[0], tone = TONE[r.tone] || TONE.sun;
      pins += `<circle class="m-end" cx="${b0[0].toFixed(1)}" cy="${b0[1].toFixed(1)}" r="4.5" fill="${tone}"/><circle class="m-end" cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="4.5" fill="${tone}"/>`;
      if (!r.title) return;
      const m = xy.length > 2 ? xy[Math.floor(xy.length / 2)] : [(b0[0] + e[0]) / 2, (b0[1] + e[1]) / 2];
      const w = tw(r.title, 12), bx = [m[0] + 6, m[1] - 18, m[0] + 8 + w, m[1] - 2];
      if (bx[2] < W - 4 && free(bx)) { boxes.push(bx); pins += `<text class="m-pl small" x="${(m[0] + 8).toFixed(1)}" y="${(m[1] - 6).toFixed(1)}">${VT.esc(r.title)}</text>`; }
    });
    let dots = "", labels = "";
    [...VT.places].sort((a, b) => b.top - a.top).forEach(p => {
      const x = X(p.lng), y = Y(p.lat);
      if (!inView(x, y)) return;
      dots += `<circle class="m-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.top ? 3 : 2.2}"/>`;
      const nm = nice(VT.pname(p)), bx = [x + 4, y - 9, x + 6 + tw(nm, 11.5), y + 5];
      if ((p.top || s > 400) && bx[0] > 4 && bx[2] < W - 4 && free(bx)) { boxes.push(bx); labels += `<text class="m-lab" x="${(x + 6).toFixed(1)}" y="${(y + 3.5).toFixed(1)}">${VT.esc(nm)}</text>`; }
    });
    // διαδρομές
    let rts = "";
    routes.forEach((r, ri) => {
      const xy = XY[ri];
      let d;
      if (r.est) {
        d = `M${xy[0][0].toFixed(1)} ${xy[0][1].toFixed(1)}`;
        for (let i = 1; i < xy.length; i++) {
          const [x0, y0] = xy[i - 1], [x1, y1] = xy[i];
          const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0;
          d += ` Q${(mx - dy * 0.16).toFixed(1)} ${(my + dx * 0.16).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        }
      } else d = "M" + xy.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
      const tone = TONE[r.tone] || TONE.sun;
      rts += `<g class="m-rt" data-i="${ri}"${r.id ? ` tabindex="0" role="button" aria-label="${VT.esc(r.title || "Διαδρομή")}"` : ""}><path class="m-glow" d="${d}" stroke="${tone}"/><path class="m-case" d="${d}"/><path class="m-line" d="${d}" stroke="${tone}" pathLength="1"/></g>`;
    });
    const key = JSON.stringify(routes.map(r => r.path));
    const anim = key !== drawn ? " anim" : "";
    drawn = key;
    svg.innerHTML = `<g class="m-grid">${grid}</g><g>${dots}</g><g>${labels}</g><g class="m-rts${anim}">${rts}</g><g>${pins}</g>`;
  };
  svg.addEventListener("click", e => { const g = e.target.closest(".m-rt"); if (g && onPick) onPick(routes[+g.dataset.i]); });
  svg.addEventListener("keydown", e => { const g = e.target.closest(".m-rt"); if (g && onPick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPick(routes[+g.dataset.i]); } });
  const ro = new ResizeObserver(() => render());
  ro.observe(el);
  return { draw(rs) { routes = rs || []; render(); }, onPick(fn) { onPick = fn; } };
}

/* ---------- Αποθήκευση: DEMO (στον browser) ---------- */
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
VT.LS = LS;
const KB = "vt_demo_bookings";
const findB = (list, code, phone) => list.find(b => b.code === String(code).trim().toUpperCase() && VT.phoneMatch(b.phone, phone));
const shrink = (file, max = 1100) => new Promise((res, rej) => {
  if (!/^image\//.test(file.type)) {
    if (file.size > 900000) return rej(new Error("Στο demo τα PDF πρέπει να είναι κάτω από 900 KB."));
    const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); return;
  }
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const m = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * m); c.height = Math.round(img.height * m);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    res(c.toDataURL("image/jpeg", 0.78));
  };
  img.onerror = () => rej(new Error("Η εικόνα δεν διαβάζεται. Δοκιμάστε JPG ή PNG."));
  img.src = url;
});
const demo = {
  async createBooking(row) {
    const list = LS.get(KB, []);
    const b = { ...row, id: crypto.randomUUID(), code: VT.genCode(), status: "new", created_at: new Date().toISOString() };
    list.push(b);
    if (!LS.set(KB, list)) throw new Error("Δεν αποθηκεύτηκε (ο browser δεν επιτρέπει αποθήκευση).");
    return { code: b.code };
  },
  async uploadSlip(code, phone, file) {
    const list = LS.get(KB, []), b = findB(list, code, phone);
    if (!b) throw new Error("Δεν βρέθηκε κράτηση με αυτόν τον κωδικό και κινητό.");
    b.slip_data = await shrink(file); b.slip_path = file.name; b.slip_type = file.type; b.slip_uploaded_at = new Date().toISOString();
    if (b.status === "new") b.status = "slip";
    if (!LS.set(KB, list)) throw new Error("Το αρχείο είναι πολύ μεγάλο για το demo.");
  },
  async lookup(code, phone) { const b = findB(LS.get(KB, []), code, phone); return b ? { ...b, has_slip: !!b.slip_path } : null; },
  async getPricing() { return LS.get("vt_pricing", null); },
  async getContent() { return LS.get("vt_site", null); },
  async saveContent(c) { if (!LS.set("vt_site", c)) throw new Error("Δεν χωράει άλλο στο demo. Στην κανονική λειτουργία δεν υπάρχει τέτοιο όριο."); },
  async uploadMedia(file) { return shrink(file, 1000); },
  async savePricing(p) { LS.set("vt_pricing", p); },
  async getCosts() { return LS.get("vt_costs", null); },
  async saveCosts(c) { LS.set("vt_costs", c); },
  async login(_, pin) { if (String(pin) !== String(C.demoAdminPin)) throw new Error("Λάθος PIN"); try { sessionStorage.setItem("vt_admin", "1"); } catch {} },
  async session() { try { return sessionStorage.getItem("vt_admin") === "1"; } catch { return false; } },
  async logout() { try { sessionStorage.removeItem("vt_admin"); } catch {} },
  async list() { return LS.get(KB, []); },
  async update(id, patch) { const list = LS.get(KB, []); const b = list.find(x => x.id === id); if (b) Object.assign(b, patch); LS.set(KB, list); },
  async slipUrl(b) { return b.slip_data || null; },
  onChange(cb) { addEventListener("storage", e => e.key === KB && cb()); setInterval(cb, 5000); }
};

/* ---------- Αποθήκευση: SUPABASE (πραγματική λειτουργία) ---------- */
const must = r => { if (r.error) throw new Error(r.error.message); return r.data; };
const live = {
  async createBooking(row) {
    const code = VT.genCode();
    must(await VT.sb.from("bookings").insert({ ...row, code })); // η βάση ειδοποιεί μόνη της τον οδηγό
    return { code };
  },
  async uploadSlip(code, phone, file) {
    code = String(code).trim().toUpperCase();
    const ext = ((file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg").slice(0, 5);
    const path = `${code}/${Date.now()}.${ext}`;
    must(await VT.sb.storage.from("slips").upload(path, file, { contentType: file.type || undefined }));
    const ok = must(await VT.sb.rpc("attach_slip", { p_code: code, p_phone: phone, p_path: path }));
    if (!ok) throw new Error(T("Δεν βρέθηκε κράτηση με αυτόν τον κωδικό και κινητό."));
  },
  async lookup(code, phone) { return must(await VT.sb.rpc("booking_status", { p_code: String(code).trim(), p_phone: phone }))?.[0] || null; },
  async getPricing() { return (await VT.sb.from("settings").select("pricing").eq("id", 1).maybeSingle()).data?.pricing || null; },
  async savePricing(p) { must(await VT.sb.from("settings").upsert({ id: 1, pricing: p })); },
  async getCosts() { return (await VT.sb.from("admin_settings").select("costs").eq("id", 1).maybeSingle()).data?.costs || null; },
  async saveCosts(c) { must(await VT.sb.from("admin_settings").upsert({ id: 1, costs: c })); },
  async getContent() { return (await VT.sb.from("site_content").select("content").eq("id", 1).maybeSingle()).data?.content || null; },
  async saveContent(c) { must(await VT.sb.from("site_content").upsert({ id: 1, content: c })); },
  async uploadMedia(file) {
    // μικραίνει τη φωτογραφία του κινητού (π.χ. 8 MB → ~300 KB) για να φορτώνει γρήγορα το site
    try { const small = await (await fetch(await shrink(file, 1800))).blob(); if (small.size < file.size) file = new File([small], "photo.jpg", { type: "image/jpeg" }); } catch {}
    const ext = ((file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg").slice(0, 5);
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    must(await VT.sb.storage.from("media").upload(path, file, { contentType: file.type || undefined, cacheControl: "31536000" }));
    return VT.sb.storage.from("media").getPublicUrl(path).data.publicUrl;
  },
  async login(email, pw) { const r = await VT.sb.auth.signInWithPassword({ email, password: pw }); if (r.error) throw new Error("Λάθος email ή κωδικός"); },
  async session() { return !!(await VT.sb.auth.getSession()).data.session; },
  async logout() { await VT.sb.auth.signOut(); },
  async changePassword(pw) { const r = await VT.sb.auth.updateUser({ password: pw }); if (r.error) throw new Error(r.error.message); },
  async list() { return must(await VT.sb.from("bookings").select("*").order("pickup_at")); },
  async update(id, patch) {
    must(await VT.sb.from("bookings").update(patch).eq("id", id));
    if (patch.status === "confirmed") VT.sb.functions.invoke("notify", { body: { id, event: "confirmed" } }).catch(() => {});
  },
  async pushKey() { const r = await VT.sb.functions.invoke("notify", { method: "GET" }); if (r.error || !r.data?.key) throw new Error("Δεν βρέθηκε το κλειδί ειδοποιήσεων."); return r.data.key; },
  async savePush(sub) { const j = sub.toJSON(); must(await VT.sb.from("push_subs").upsert({ endpoint: j.endpoint, sub: j })); },
  async dropPush(endpoint) { must(await VT.sb.from("push_subs").delete().eq("endpoint", endpoint)); },
  async slipUrl(b) { return b.slip_path ? (await VT.sb.storage.from("slips").createSignedUrl(b.slip_path, 3600)).data?.signedUrl : null; },
  onChange(cb) { VT.sb.channel("bookings").on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => cb()).subscribe(); setInterval(cb, 60000); }
};

/* ---------- Περιεχόμενο site (επεξεργάζεται από την εφαρμογή) ---------- */
VT.siteDefaults = () => ({
  heroTitle: "Από πόρτα σε πόρτα, σε Αθήνα και όλη την Ελλάδα.",
  heroText: "Αεροδρόμιο, λιμάνι, εκδρομές και ταξίδια με minibus 20 θέσεων. Γράψτε τη διαδρομή, δείτε την τελική τιμή αμέσως και κλείστε με μικρή προκαταβολή.",
  vehTitle: C.vehicle?.name || "Minibus 20 θέσεων",
  vehText: "Ένα όχημα, ένας οδηγός που το προσέχει. Χωράει όλη η παρέα με τις βαλίτσες της, χωρίς δεύτερο ταξί.",
  features: (C.vehicle?.features || []).map(f => f[1]),
  photos: [],
  tours: (C.tours || []).map(t => ({ ...t })),
  fixed: (C.fixed || []).map(f => [...f]),
  phone: C.phone, whatsapp: C.whatsapp, email: C.email, hours: C.hours,
  bank: { ...(C.bank || {}) }, priceNote: C.priceNote || ""
});
VT.site = VT.siteDefaults();

/* Εκδρομή: αναχώρηση από το κέντρο, αναμονή t.hours ώρες, επιστροφή ίδια μέρα */
VT.tourPoint = t => (t && t.place && isFinite(+t.place.lat) ? { id: "tour-" + t.id, label: t.place.label, lat: +t.place.lat, lng: +t.place.lng, kind: "sight" } : null);
VT.tourStart = () => VT.asPoint(VT.placeById("ath-center"));
VT.tourTrip = (t, pickup, route) => {
  const A = VT.tourStart(), B = VT.tourPoint(t);
  if (!A || !B) return null;
  const r = route || VT.estimate([A, B]), pu = new Date(pickup);
  const back = new Date(+pu + (r.min + (+t.hours || 0) * 60) * 60000);
  return { from: A, to: B, stops: [], km: r.km, min: r.min, pickup: pu.toISOString(), roundTrip: true, returnAt: back.toISOString(), childSeats: 0, tour: t };
};
VT.tomorrowAt = h => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(h, 0, 0, 0); return d; };

VT.ready = (async () => {
  if (VT.isDemo) VT.backend = demo;
  else {
    await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js");
    VT.sb = window.supabase.createClient(C.supabase.url, C.supabase.anonKey);
    VT.backend = live;
  }
  try { const p = await VT.backend.getPricing(); if (p) VT._pricingOverride = p; } catch {}
  try { const c = await VT.backend.getContent(); if (c) VT.site = { ...VT.siteDefaults(), ...c, bank: { ...(C.bank || {}), ...(c.bank || {}) } }; } catch {}
  document.documentElement.classList.toggle("is-demo", VT.isDemo);
})();

/* ---------- Μικρά βοηθητικά UI ---------- */
VT.toast = (msg, kind = "") => {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  const n = document.createElement("div"); n.className = "toast " + kind; n.textContent = msg; t.append(n);
  setTimeout(() => n.classList.add("out"), 4200); setTimeout(() => n.remove(), 4700);
};
VT.copy = async (text, btn) => {
  try { await navigator.clipboard.writeText(text); if (btn) { const o = btn.textContent; btn.textContent = T("Αντιγράφηκε"); setTimeout(() => (btn.textContent = o), 1400); } }
  catch { VT.toast(T("Η αντιγραφή δεν επιτράπηκε. Επιλέξτε το κείμενο και αντιγράψτε το.")); }
};
VT.countTo = (el, to) => {
  const from = +el.dataset.v || 0; el.dataset.v = to;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) { el.textContent = VT.money(to); return; }
  const t0 = performance.now();
  const f = now => { const k = Math.min(1, (now - t0) / 650), e = 1 - (1 - k) ** 3; el.textContent = VT.money(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
};
VT.ac = function ac(input, onPick) {
  const esc = VT.esc;
  const box = document.createElement("div");
  box.className = "ac"; box.hidden = true; box.setAttribute("role", "listbox");
  input.parentElement.append(box);
  input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list"); input.setAttribute("aria-expanded", "false");
  let items = [], idx = -1, t, seq = 0;
  const render = () => {
    box.innerHTML = items.map((it, i) => `<button type="button" role="option" tabindex="-1" class="${i === idx ? "on" : ""}" data-i="${i}">${VT.ICON[it.kind] || VT.ICON.city}<span><b>${esc(it.main)}</b><small>${esc(it.sub)}</small></span></button>`).join("") + (VT.hasGoogle && items.length ? '<div class="g">Google</div>' : "");
    box.hidden = !items.length || document.activeElement !== input;
    input.setAttribute("aria-expanded", String(!box.hidden));
  };
  const run = async () => {
    const my = ++seq;
    let r = [];
    try { r = await VT.geo.search(input.value); } catch {}
    if (my !== seq) return;
    items = r; idx = -1; render();
  };
  const pick = async i => {
    const it = items[i]; if (!it) return;
    box.hidden = true; input.value = it.main;
    try { const p = await VT.geo.resolve(it); input.value = VT.plabel(p); input.classList.add("ok"); onPick(p, input.value); }
    catch { VT.toast(T("Δεν βρέθηκε η τοποθεσία. Δοκιμάστε ξανά."), "bad"); }
  };
  input.addEventListener("input", () => { input.classList.remove("ok", "bad"); onPick(null, input.value); clearTimeout(t); t = setTimeout(run, VT.hasGoogle ? 260 : 120); });
  input.addEventListener("focus", run);
  input.addEventListener("keydown", e => {
    if (box.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); idx = (idx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; render(); }
    else if (e.key === "Enter") { e.preventDefault(); pick(idx < 0 ? 0 : idx); }
    else if (e.key === "Escape") { box.hidden = true; }
  });
  box.addEventListener("mousedown", e => e.preventDefault());
  box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(+b.dataset.i); });
  input.addEventListener("blur", () => setTimeout(() => { box.hidden = true; input.setAttribute("aria-expanded", "false"); }, 150));
};
VT.ICON = {
  air: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-2l-8-5V3.6a1.6 1.6 0 0 0-3.2 0v4.9l-8 5v2l8-2.5V18l-2 1.5V21l3.6-1 3.6 1v-1.5l-2-1.5v-5z"/></svg>',
  port: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.5c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0V20c-1.5 1-3 1-4.5 0s-3-1-4.5 0-3 1-4.5 0-3-1-4.5 0zM5 15l-1-5h16l-1 5c-1.3-.6-2.7-.6-4 .1-1.3-.7-2.7-.7-4 0-1.3-.7-2.7-.7-4-.1zM7 9V6h4V3h2v3h4v3z"/></svg>',
  sight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9 12 4l9 5v1H3zm2 2h2v7H5zm4 0h2v7H9zm4 0h2v7h-2zm4 0h2v7h-2zM3 19h18v2H3z"/></svg>',
  city: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>'
};
})();
