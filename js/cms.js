/* cms.js — καρτέλα «Το site»: φωτογραφίες οχήματος, εκδρομές, κείμενα, στοιχεία επικοινωνίας.
   Οι αλλαγές μένουν πρόχειρες μέχρι να πατηθεί «Δημοσίευση στο site». */
{
const { esc, money, num } = VT;
const F = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o ?? null));
let D = null, dirty = false, up = 0;

const TEXT = [
  ["heroTitle", "Τίτλος στην αρχή της σελίδας", "input"],
  ["heroText", "Κείμενο κάτω από τον τίτλο", "area"],
  ["vehTitle", "Τίτλος για το όχημα", "input"],
  ["vehText", "Κείμενο για το όχημα", "area"],
  ["features", "Χαρακτηριστικά οχήματος, ένα σε κάθε γραμμή", "area"],
  ["priceNote", "Σημείωση κάτω από την τιμή", "area"]
];
const CONTACT = [
  ["phone", "Τηλέφωνο", "tel"], ["whatsapp", "WhatsApp (μόνο ψηφία, με 30 μπροστά)", "tel"], ["email", "Email", "email"], ["hours", "Ωράριο", "text"]
];
const BK = [["bankName", "Τράπεζα", "π.χ. Εθνική Τράπεζα"], ["beneficiary", "Δικαιούχος", "π.χ. ΚΟΤΣΙΡΗΣ ΓΕΩΡΓΙΟΣ"], ["iban", "IBAN", "GR.. .... .... ...."]];
const ensureBanks = () => { if (!Array.isArray(D.banks) || !D.banks.length) D.banks = [clone(D.bank || {})]; };
const bankBox = (b, i, n) => `<div class="bk"><div class="bk-top"><b>Λογαριασμός ${i + 1}</b>${n > 1 ? `<button type="button" class="link" data-bk="up" data-n="${i}"${i === 0 ? " disabled" : ""}>↑ Πρώτος</button><button type="button" class="link danger-l" data-bk="del" data-n="${i}">Διαγραφή</button>` : ""}</div>
  ${BK.map(([f, l, ph]) => `<label class="f"><span>${l}</span><input data-bkf="${f}" data-n="${i}" type="text" value="${esc(b[f] || "")}" placeholder="${esc(ph)}"${f === "iban" ? ' autocapitalize="characters" spellcheck="false"' : ""}></label>`).join("")}</div>`;
const getK = k => k.split(".").reduce((o, x) => o?.[x], D);
const setK = (k, v) => { const p = k.split("."); let o = D; while (p.length > 1) { const x = p.shift(); o = o[x] ||= {}; } o[p[0]] = v; };
const mark = () => { dirty = true; bar(); };
const bar = () => { F("savebar").hidden = !dirty; };

const autoPrice = t => { const tr = VT.tourTrip(t, VT.tomorrowAt(8)); return tr ? { q: VT.quote({ ...tr, tour: null }), tr } : null; };
const priceOf = t => (+t.price ? `${money(+t.price)} σταθερή` : (autoPrice(t) ? `${money(autoPrice(t).q.total)} αυτόματα` : "χωρίς τιμή"));

function render() {
  ensureBanks();
  const ph = D.photos || [];
  const field = ([k, l, type]) => {
    const v = k === "features" ? (D.features || []).join("\n") : getK(k) ?? "";
    return type === "area" ? `<label class="f"><span>${l}</span><textarea data-k="${k}" rows="${k === "features" ? 6 : 3}">${esc(v)}</textarea></label>`
      : `<label class="f"><span>${l}</span><input data-k="${k}" type="${type === "input" ? "text" : type}" value="${esc(v)}"></label>`;
  };
  F("cms").innerHTML = `
  <div class="card"><div class="chead"><div><h3>Φωτογραφίες οχήματος</h3><p>Εμφανίζονται στην ενότητα «Το όχημα» του site. Η πρώτη φωτογραφία είναι η κύρια. Χωρίς φωτογραφίες το site δείχνει το σχέδιο του οχήματος.</p></div>
    <label class="btn sea sm">+ Φωτογραφίες<input type="file" id="phAdd" accept="image/*" multiple hidden></label></div>
    ${ph.length ? `<div class="ph-grid">${ph.map((src, i) => `<figure class="ph"><img src="${esc(src)}" alt="Φωτογραφία οχήματος ${i + 1}">${i === 0 ? '<span class="ph-main">Κύρια</span>' : ""}
      <div class="ph-act"><button type="button" data-ph="l" data-n="${i}" aria-label="Μετακίνηση αριστερά"${i === 0 ? " disabled" : ""}>←</button><button type="button" data-ph="r" data-n="${i}" aria-label="Μετακίνηση δεξιά"${i === ph.length - 1 ? " disabled" : ""}>→</button><button type="button" data-ph="del" data-n="${i}" aria-label="Διαγραφή φωτογραφίας">×</button></div></figure>`).join("")}</div>`
      : `<label class="ph-empty">Δεν υπάρχουν φωτογραφίες ακόμα. Πατήστε εδώ και διαλέξτε από το κινητό ή τον υπολογιστή.<input type="file" accept="image/*" multiple hidden data-phadd></label>`}
    ${up ? `<p class="note">Ανέβασμα ${up} ${up === 1 ? "φωτογραφίας" : "φωτογραφιών"}…</p>` : ""}</div>

  <div class="card"><div class="chead"><div><h3>Εκδρομές</h3><p>Εμφανίζονται στο site με φωτογραφία και τιμή. Ο πελάτης πατά «Κράτηση» και η διαδρομή με την επιστροφή συμπληρώνονται μόνες τους.</p></div>
    <button type="button" class="btn sea sm" data-tr="new">+ Νέα εκδρομή</button></div>
    <div class="tr-list">${(D.tours || []).map((t, i) => `<div class="tr-row"><div class="tr-img">${t.photo ? `<img src="${esc(t.photo)}" alt="">` : "<span>χωρίς φωτογραφία</span>"}</div>
      <div class="tr-txt"><b>${esc(t.title || "Χωρίς τίτλο")}</b><small>${esc(t.place?.label?.split(",")[0] || "χωρίς προορισμό")} · ${esc(num(+t.hours || 0, 1))} ώρες εκεί · ${esc(priceOf(t))}</small></div>
      <div class="btnrow"><button type="button" class="btn ghost sm" data-tr="up" data-n="${i}" aria-label="Μετακίνηση πιο πάνω"${i === 0 ? " disabled" : ""}>↑</button><button type="button" class="btn ghost sm" data-tr="edit" data-n="${i}">Επεξεργασία</button><button type="button" class="btn ghost sm" data-tr="del" data-n="${i}">Διαγραφή</button></div></div>`).join("") || '<p class="note">Καμία εκδρομή. Η ενότητα «Εκδρομές» δεν εμφανίζεται στο site.</p>'}</div></div>

  <div class="cgrid">
    <div class="card"><h3>Κείμενα του site</h3><div class="stack-f">${TEXT.map(field).join("")}</div></div>
    <div class="card"><h3>Επικοινωνία και πληρωμή</h3><div class="stack-f">${CONTACT.map(field).join("")}</div>
      <h3 style="margin:22px 0 6px">Λογαριασμοί τράπεζας</h3><p class="note" style="margin:0 0 12px">Εμφανίζονται όλοι στον πελάτη στο βήμα της προκαταβολής και καταθέτει σε όποιον τον βολεύει. Ο πρώτος βγαίνει πρώτος.</p>
      <div class="bks">${D.banks.map((b, i) => bankBox(b, i, D.banks.length)).join("")}</div>
      <button type="button" class="link" data-bk="add">+ Άλλη τράπεζα</button>
      <p class="note">Οι τιμές αλλάζουν στην καρτέλα «Τιμές».</p></div>
  </div>`;
  bar();
}

async function addPhotos(files) {
  files = [...files].filter(f => /^image\//.test(f.type));
  if (!files.length) return;
  up += files.length; render();
  for (const f of files) {
    try { const url = await VT.backend.uploadMedia(f); (D.photos ||= []).push(url); mark(); }
    catch (e) { VT.toast("Η φωτογραφία δεν ανέβηκε: " + e.message, "bad"); }
    up--; render();
  }
}

/* ---------- επεξεργασία εκδρομής ---------- */
function editTour(i) {
  const isNew = i == null;
  const t = isNew ? { id: "t" + Date.now().toString(36), title: "", text: "", hours: 4, price: "", photo: "", place: null } : clone(D.tours[i]);
  F("dw").innerHTML = `<div class="scrim" data-close></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="${isNew ? "Νέα εκδρομή" : "Επεξεργασία εκδρομής"}">
    <div class="dhead"><h2>${isNew ? "Νέα εκδρομή" : "Επεξεργασία εκδρομής"}</h2><button class="x" type="button" data-close aria-label="Κλείσιμο">×</button></div>
    <form class="dbody" id="tf" novalidate autocomplete="off">
      <div class="box"><h3>Φωτογραφία</h3><div class="tphoto" id="tPh"></div>
        <div class="btnrow" style="margin-top:12px"><label class="btn ghost sm">Ανέβασμα φωτογραφίας<input type="file" id="tPhFile" accept="image/*" hidden></label><button type="button" class="btn ghost sm" id="tPhDel">Αφαίρεση</button></div></div>
      <div class="box stack-f">
        <label class="f"><span>Τίτλος</span><input id="tTitle" value="${esc(t.title)}" placeholder="π.χ. Μετέωρα σε μία μέρα"></label>
        <label class="f"><span>Προορισμός (για τον χάρτη και την τιμή)</span><input id="tPlace" value="${esc(t.place?.label || "")}" class="${t.place ? "ok" : ""}" placeholder="Γράψτε πόλη ή αξιοθέατο"></label>
        <label class="f"><span>Περιγραφή</span><textarea id="tText" rows="3" placeholder="Τι θα δουν, πού σταματάμε">${esc(t.text)}</textarea></label>
        <div class="grid2"><label class="f"><span>Ώρες στον προορισμό</span><input id="tHours" type="number" inputmode="decimal" min="0" max="12" step="0.5" value="${esc(t.hours)}"></label>
          <label class="f"><span>Σταθερή τιμή σε € (προαιρετικό)</span><input id="tPrice" type="number" inputmode="decimal" min="0" step="1" value="${esc(t.price)}" placeholder="Κενό = αυτόματα"></label></div>
        <p class="note" id="tAuto"></p>
      </div>
      <p class="err" id="tErr" role="alert"></p>
      <div class="actions"><button type="button" class="btn ghost" data-close>Ακύρωση</button><button class="btn sea">${isNew ? "Προσθήκη εκδρομής" : "Αποθήκευση αλλαγών"}</button></div>
    </form></aside>`;
  const paintPh = () => { F("tPh").innerHTML = t.photo ? `<img src="${esc(t.photo)}" alt="Φωτογραφία εκδρομής">` : "<span>Χωρίς φωτογραφία. Στο site θα φαίνεται ένα γραφικό με ήλιο και θάλασσα.</span>"; F("tPhDel").hidden = !t.photo; };
  const paintAuto = () => {
    t.hours = +F("tHours").value || 0;
    const a = t.place && autoPrice(t);
    F("tAuto").textContent = !a ? "Διαλέξτε προορισμό από τη λίστα για να βγει η τιμή." :
      `Αυτόματη τιμή με τις τωρινές χρεώσεις: ${money(a.q.total)} (περίπου ${num(a.tr.km)} km και ${VT.fmtDur(a.tr.min)} ανά κατεύθυνση, μαζί η αναμονή). Αν βάλετε σταθερή τιμή, ο πελάτης βλέπει αυτήν.`;
  };
  paintPh(); paintAuto();
  VT.ac(F("tPlace"), p => { t.place = p ? { label: p.label, lat: p.lat, lng: p.lng } : null; paintAuto(); });
  F("tHours").addEventListener("input", paintAuto);
  F("tPhFile").addEventListener("change", async e => {
    const f = e.target.files[0]; if (!f) return;
    F("tPh").innerHTML = "<span>Ανέβασμα…</span>";
    try { t.photo = await VT.backend.uploadMedia(f); } catch (er) { VT.toast("Η φωτογραφία δεν ανέβηκε: " + er.message, "bad"); }
    paintPh();
  });
  F("tPhDel").onclick = () => { t.photo = ""; paintPh(); };
  F("tf").addEventListener("submit", e => {
    e.preventDefault();
    t.title = F("tTitle").value.trim(); t.text = F("tText").value.trim();
    t.hours = Math.max(0, +F("tHours").value || 0); t.price = +F("tPrice").value > 0 ? Math.round(+F("tPrice").value) : "";
    if (t.title.length < 3) { F("tErr").textContent = "Γράψτε έναν τίτλο."; F("tTitle").focus(); return; }
    if (!t.place) { F("tErr").textContent = "Διαλέξτε προορισμό από τη λίστα που εμφανίζεται."; F("tPlace").focus(); return; }
    D.tours ||= [];
    if (isNew) D.tours.push(t); else D.tours[i] = t;
    F("dw").innerHTML = ""; mark(); render();
    VT.toast(isNew ? "Η εκδρομή προστέθηκε. Πατήστε «Δημοσίευση» για να φανεί στο site." : "Η εκδρομή άλλαξε. Πατήστε «Δημοσίευση» για να φανεί στο site.");
  });
  F("tTitle").focus();
}

async function save(btn) {
  const c = clone(D);
  c.features = (c.features || []).map(s => String(s).trim()).filter(Boolean);
  ["phone", "whatsapp", "email", "hours"].forEach(k => (c[k] = String(c[k] || "").trim()));
  c.whatsapp = VT.digits(c.whatsapp);
  c.banks = (c.banks || []).map(b => ({ beneficiary: String(b.beneficiary || "").trim(), iban: String(b.iban || "").trim().toUpperCase(), bankName: String(b.bankName || "").trim() })).filter(VT.bankFilled);
  c.bank = c.banks[0] || { beneficiary: "", iban: "", bankName: "" };
  c.fixed = VT.site.fixed;
  btn.disabled = true; btn.textContent = "Δημοσίευση…";
  try {
    await VT.backend.saveContent(c);
    VT.site = { ...VT.siteDefaults(), ...c };
    D = clone(VT.site); dirty = false; render();
    VT.toast("Δημοσιεύτηκε. Οι αλλαγές φαίνονται στο site από τώρα.");
  } catch (e) { VT.toast("Δεν δημοσιεύτηκε: " + e.message, "bad"); }
  finally { btn.disabled = false; btn.textContent = "Δημοσίευση στο site"; }
}

async function ask(title, text, yes) {
  return new Promise(res => {
    const d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = `<div class="card" role="alertdialog" aria-modal="true"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="btnrow" style="justify-content:flex-end"><button class="btn ghost sm" data-r="0">Όχι</button><button class="btn danger sm" data-r="1">${esc(yes)}</button></div></div>`;
    document.body.append(d); d.querySelector("[data-r='0']").focus();
    d.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (b || e.target === d) { d.remove(); res(b?.dataset.r === "1"); } });
  });
}

let wired = false;
function wire() {
  if (wired) return; wired = true;
  const root = F("cms");
  root.addEventListener("input", e => {
    const bf = e.target.dataset.bkf; if (bf) { D.banks[+e.target.dataset.n][bf] = e.target.value; mark(); return; }
    const k = e.target.dataset.k; if (!k) return;
    setK(k, k === "features" ? e.target.value.split("\n") : e.target.value); mark();
  });
  root.addEventListener("change", e => { if (e.target.id === "phAdd" || e.target.hasAttribute("data-phadd")) { addPhotos(e.target.files); e.target.value = ""; } });
  root.addEventListener("click", async e => {
    const p = e.target.closest("[data-ph]"), t = e.target.closest("[data-tr]"), bk = e.target.closest("[data-bk]");
    if (bk) {
      const n = +bk.dataset.n, a = D.banks;
      if (bk.dataset.bk === "add") { a.push({ beneficiary: a[0]?.beneficiary || "", iban: "", bankName: "" }); mark(); render(); F("cms").querySelector(`[data-bkf="bankName"][data-n="${a.length - 1}"]`)?.focus(); return; }
      if (bk.dataset.bk === "up" && n > 0) { [a[n - 1], a[n]] = [a[n], a[n - 1]]; mark(); render(); return; }
      if (bk.dataset.bk === "del") { if (VT.bankFilled(a[n]) && !(await ask("Διαγραφή λογαριασμού;", `Ο λογαριασμός ${a[n].bankName || n + 1} θα φύγει από το site μετά τη δημοσίευση.`, "Διαγραφή"))) return; a.splice(n, 1); mark(); render(); return; }
    }
    if (p) {
      const n = +p.dataset.n, a = D.photos;
      if (p.dataset.ph === "del") { if (!(await ask("Διαγραφή φωτογραφίας;", "Η φωτογραφία θα φύγει από το site μετά τη δημοσίευση.", "Διαγραφή"))) return; a.splice(n, 1); }
      else { const m = p.dataset.ph === "l" ? n - 1 : n + 1; if (m < 0 || m >= a.length) return; [a[n], a[m]] = [a[m], a[n]]; }
      mark(); render(); return;
    }
    if (t) {
      const n = +t.dataset.n, a = D.tours;
      if (t.dataset.tr === "new") return editTour(null);
      if (t.dataset.tr === "edit") return editTour(n);
      if (t.dataset.tr === "up" && n > 0) { [a[n - 1], a[n]] = [a[n], a[n - 1]]; mark(); render(); }
      if (t.dataset.tr === "del") { if (!(await ask("Διαγραφή εκδρομής;", `Η εκδρομή «${a[n].title}» θα φύγει από το site μετά τη δημοσίευση.`, "Διαγραφή"))) return; a.splice(n, 1); mark(); render(); }
    }
  });
  F("cmsSave").onclick = e => save(e.currentTarget);
  F("cmsUndo").onclick = () => { D = clone(VT.site); dirty = false; render(); VT.toast("Οι αλλαγές αναιρέθηκαν."); };
  addEventListener("keydown", e => { if (e.key === "Escape" && F("tf")) F("dw").innerHTML = ""; });
  addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });
}

VT.cms = {
  open() { wire(); if (!D) D = clone(VT.site); render(); },
  get dirty() { return dirty; }
};
}
