// Ειδοποιήσεις για νέα κράτηση και νέο καταθετήριο:
//   - push στο κινητό του οδηγού (η εφαρμογή admin.html, ακόμα και κλειστή)
//   - προαιρετικά Telegram και email
// και email στον πελάτη όταν επιβεβαιωθεί.
// Καλείται αυτόματα από τη βάση (trigger) και από την εφαρμογή για την επιβεβαίωση.
// GET επιστρέφει το δημόσιο κλειδί για τις ειδοποιήσεις push.
//
// Secrets (Supabase > Edge Functions > Secrets), όλα προαιρετικά:
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID         -> ειδοποίηση και στο Telegram
//   RESEND_API_KEY                               -> email σε όλους τους διαχειριστές (πίνακας admin_emails)
//   MAIL_FROM                                    -> π.χ. Sungate Tours <noreply@sungatetours.gr>
//   ADMIN_URL                                    -> π.χ. https://to-site-sas.gr/admin.html
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const env = (k: string) => Deno.env.get(k) || "";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
const when = (d: string) => new Intl.DateTimeFormat("el-GR", { timeZone: "Europe/Athens", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
const eur = (n: number) => `${Number(n).toLocaleString("el-GR")} €`;
const first = (s: string) => String(s || "").split(",")[0];

async function telegram(method: string, body: Record<string, unknown>) {
  if (!env("TELEGRAM_BOT_TOKEN") || !env("TELEGRAM_CHAT_ID")) return "off";
  const r = await fetch(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: env("TELEGRAM_CHAT_ID"), parse_mode: "HTML", ...body }),
  });
  if (!r.ok) console.error("telegram", r.status, await r.text());
  return r.ok ? "sent" : "error " + r.status;
}
async function mail(to: string | string[], subject: string, html: string) {
  if (!env("RESEND_API_KEY")) return "off";
  if (!to || !to.length) return "no-address";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM") || "Sungate Tours <noreply@sungatetours.gr>", to, subject, html }),
  });
  if (!r.ok) { const t = await r.text(); console.error("mail", r.status, t); return "error " + r.status + ": " + t.slice(0, 200); }
  return "sent";
}
// Email ιδιοκτητών: όλα τα email του πίνακα admin_emails
const owners = async () => ((await sb.from("admin_emails").select("email")).data || []).map((x) => x.email as string);

// Κλειδιά push (VAPID): φτιάχνονται μία φορά και μένουν στη βάση, ορατά μόνο στον server
async function vapid() {
  const get = async () => (await sb.from("push_vapid").select("public_key, private_key").eq("id", 1).maybeSingle()).data;
  let v = await get();
  if (!v) {
    const k = webpush.generateVAPIDKeys();
    await sb.from("push_vapid").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
    v = await get();
  }
  return v!;
}
async function push(title: string, body: string, tag: string) {
  const { data: subs } = await sb.from("push_subs").select("endpoint, sub");
  if (!subs?.length) return 0;
  const v = await vapid();
  webpush.setVapidDetails(env("PUSH_SUBJECT") || "mailto:info@sungatetours.gr", v.public_key, v.private_key);
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title, body, tag }), { TTL: 86400, urgency: "high" }); sent++; }
    catch (e) { const c = (e as { statusCode?: number })?.statusCode; if (c === 404 || c === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint); else console.error("push", c, String(e)); }
  }));
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") return json({ key: (await vapid()).public_key });
  const { code, id, event } = await req.json().catch(() => ({}));
  if (!["new", "slip", "confirmed"].includes(event)) return json({ error: "bad event" }, 400);

  const q = sb.from("bookings").select("*");
  const { data: b } = await (id ? q.eq("id", id) : q.eq("code", String(code || "").toUpperCase())).maybeSingle();
  if (!b) return json({ error: "not found" }, 404);

  // Η επιβεβαίωση προς τον πελάτη στέλνεται μόνο από τον οδηγό
  if (event === "confirmed") {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(token);
    if (!u?.user) return json({ error: "unauthorized" }, 401);
    const { data: adm } = await sb.from("admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
    if (!adm) return json({ error: "forbidden" }, 403);
  }
  if (b.notified?.[event]) return json({ ok: true, skipped: true });

  const route = `${esc(first(b.from_label))} → ${esc(first(b.to_label))}`;
  const link = env("ADMIN_URL") ? `\n<a href="${env("ADMIN_URL")}">Άνοιγμα στην εφαρμογή</a>` : "";

  const out: Record<string, unknown> = { event };
  if (event === "new") {
    const text = `<b>Νέα κράτηση ${esc(b.code)}</b>\n${route}${b.round_trip ? " (με επιστροφή)" : ""}\n${when(b.pickup_at)}\n${b.passengers} άτομα · ${b.luggage} βαλίτσες · ${Number(b.distance_km).toLocaleString("el-GR")} km\nΣύνολο ${eur(b.total)} · προκαταβολή ${eur(b.deposit)}\n${esc(b.name)} · ${esc(b.phone)}${b.flight ? `\nΠτήση/πλοίο: ${esc(b.flight)}` : ""}${b.notes ? `\nΣημειώσεις: ${esc(b.notes)}` : ""}${link}`;
    out.push = await push(`Νέα κράτηση ${b.code}`, `${first(b.from_label)} → ${first(b.to_label)}\n${when(b.pickup_at)} · ${b.passengers} άτομα · ${eur(b.total)}`, "new-" + b.id);
    out.telegram = await telegram("sendMessage", { text, disable_web_page_preview: true });
    out.mail = await mail(await owners(), `Νέα κράτηση ${b.code}`, text.replace(/\n/g, "<br>"));
  }
  if (event === "slip" && b.slip_path) {
    const { data: s } = await sb.storage.from("slips").createSignedUrl(b.slip_path, 60 * 60 * 24 * 7);
    out.push = await push(`Καταθετήριο ${b.code}`, `${first(b.from_label)} → ${first(b.to_label)} · ${when(b.pickup_at)}\nΠροκαταβολή ${eur(b.deposit)} · ελέγξτε το στην εφαρμογή`, "slip-" + b.id);
    const caption = `<b>Καταθετήριο για ${esc(b.code)}</b>\n${route} · ${when(b.pickup_at)}\nΠροκαταβολή ${eur(b.deposit)} · ${esc(b.name)}${link}`;
    if (s?.signedUrl) {
      const isPdf = /\.pdf$/i.test(b.slip_path);
      out.telegram = await telegram(isPdf ? "sendDocument" : "sendPhoto", { [isPdf ? "document" : "photo"]: s.signedUrl, caption });
    } else out.telegram = await telegram("sendMessage", { text: caption });
    out.mail = await mail(await owners(), `Καταθετήριο ${b.code}`, caption.replace(/\n/g, "<br>"));
  }
  if (event === "confirmed" && b.email) {
    out.mail = await mail(b.email, `Επιβεβαίωση κράτησης ${b.code}`,
      `<p>Η κράτησή σας <b>${esc(b.code)}</b> επιβεβαιώθηκε.</p><p>${route}<br>${when(b.pickup_at)}<br>${b.passengers} άτομα</p><p>Σύνολο ${eur(b.total)}, προκαταβολή ${eur(b.deposit)}, υπόλοιπο ${eur(b.total - b.deposit)} στον οδηγό.</p><p>Καλό ταξίδι!</p>`);
  }

  await sb.from("bookings").update({ notified: { ...(b.notified || {}), [event]: new Date().toISOString() } }).eq("id", b.id);
  console.log("notify", b.code, JSON.stringify(out));
  return json({ ok: true, ...out });
});
