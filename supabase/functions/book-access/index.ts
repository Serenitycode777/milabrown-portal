// book-access: after a Stripe payment for the Serenity World book (milabrown.pro/shop/serenitybook/?paid=SESSION_ID)
// checks the payment with Stripe, then gives download links (private bucket "books") or emails them.
// Secrets: STRIPE_SECRET_KEY (a restricted key with "Checkout Sessions: Read" is enough), RESEND_API_KEY (already set).
// Optional secret BOOK_PAYMENT_LINK = the payment link id (plink_...) to accept only payments from the book link.
// Deploy with "Verify JWT" OFF: buyers are not signed in.
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Mila Brown <mila@milabrown.pro>";
const REPLY_TO = "mila@milabrown.pro";
const BUCKET = "books";
const BOOK_FORMAT = "Serenity World book purchase";
// Save the buyer as a request in the admin (Requests) once per address. Never fails the request.
async function recordRequest(sb: ReturnType<typeof createClient>, email: string, name: string | null, note: string) {
  try {
    if (!email) return;
    const { data: ex } = await sb.from("inquiries").select("id").ilike("email", email).eq("format", BOOK_FORMAT).maybeSingle();
    if (!ex) await sb.from("inquiries").insert({ name: name || email, email, format: BOOK_FORMAT, goal: note });
  } catch (_e) { /* ignore */ }
}
const FILES: Record<string, { path: string; name: string; label: { en: string; ru: string } }> = {
  en: { path: "serenity-world-en.pdf", name: "Serenity-World-Mila-Brown-EN.pdf", label: { en: "English edition", ru: "Английская версия" } },
  ru: { path: "serenity-world-ru.pdf", name: "Serenity-World-Mila-Brown-RU.pdf", label: { en: "Russian edition", ru: "Русская версия" } },
};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number) {
  const now = Date.now(), arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr); return false;
}

const TX = {
  en: {
    subject: "Your book: Serenity World · Journey to Yourself",
    hi: "Hello!",
    body: "Thank you for buying Serenity World. Your book is ready to download. The links below work for 7 days; you can always get new ones on the book page with the same purchase.",
    again: "Open the book page",
    sign: "With warmth, Mila",
  },
  ru: {
    subject: "Ваша книга: Serenity World · Путь к себе",
    hi: "Здравствуйте!",
    body: "Спасибо за покупку книги Serenity World. Книга готова к скачиванию. Ссылки ниже действуют 7 дней; новые ссылки всегда можно получить на странице книги.",
    again: "Открыть страницу книги",
    sign: "С теплом, Mila",
  },
};

function page(lang: "en" | "ru", links: { label: string; url: string }[], back: string) {
  const t = TX[lang];
  const btn = (href: string, label: string) =>
    `<a href="${esc(href)}" target="_blank" style="display:inline-block;margin:6px 0 10px;padding:13px 26px;border-radius:999px;background:#5b4b88;color:#faf2dd;font-size:13px;letter-spacing:2px;text-transform:uppercase;text-decoration:none">⬇ ${esc(label)}</a>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1eef0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1eef0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td align="center" bgcolor="#2e2552" style="background:#2e2552;border-radius:22px 22px 0 0;padding:26px 20px">
<a href="https://milabrown.pro" target="_blank"><img src="https://milabrown.pro/mila-logo-email.png" width="150" height="102" alt="Mila Brown" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:30px 34px 14px;font-family:'Jost',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.7;color:#4a4458">
<p style="margin:0 0 14px">${t.hi}</p>
<p style="margin:0 0 16px">${t.body}</p>
<p style="margin:0 0 8px"><img src="https://milabrown.pro/shop/serenitybook/pages/p-001.jpg" width="150" alt="Serenity World" style="display:block;border:0;border-radius:6px"></p>
${links.map((l) => `<p style="margin:0">${btn(l.url, l.label)}</p>`).join("")}
<p style="margin:12px 0 0;font-size:14px"><a href="${esc(back)}" style="color:#5b4b88">${t.again}</a></p>
<p style="margin:22px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;color:#5b4b88">${t.sign}</p>
</td></tr>
<tr><td bgcolor="#faf2dd" style="background:#faf2dd;border-radius:0 0 22px 22px;padding:16px 34px;font-family:'Jost',Helvetica,Arial,sans-serif">
<p style="margin:0;font-size:12px;line-height:1.7;color:#8a8296">Mila Brown · North Raleigh, NC · <a href="https://milabrown.pro" style="color:#5b4b88">milabrown.pro</a></p>
</td></tr></table></td></tr></table></body></html>`;
}

async function checkPaid(id: string) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return { error: "not_configured" };
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) return { error: "not_found" };
  const s = await r.json();
  if (s.payment_status !== "paid" || s.status !== "complete") return { error: "not_paid" };
  const link = Deno.env.get("BOOK_PAYMENT_LINK");
  if (link && s.payment_link !== link) return { error: "not_paid" };
  return { s };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const body = await req.json();
    const id = String(body.session ?? "");
    if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) return json({ error: "bad_session" }, 400);
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    if (limited("ip:" + ip, 30, 10 * 60e3)) return json({ error: "too_many" }, 429);

    const p = await checkPaid(id);
    if (p.error) return json({ error: p.error }, p.error === "not_configured" ? 500 : 403);
    const s = p.s;
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const buyer = String(s.customer_details?.email ?? "").toLowerCase();

    // keep a record of the order (for Mila); never fails the request
    const amountTxt = `Paid ${((s.amount_total ?? 0) / 100).toFixed(2)} ${String(s.currency ?? "").toUpperCase()}`.trim();
    await recordRequest(sb, buyer, s.customer_details?.name ?? null, amountTxt);
    try {
      await sb.from("book_orders").upsert({ session_id: id, email: buyer || null, name: s.customer_details?.name ?? null,
        amount: (s.amount_total ?? 0) / 100, currency: s.currency ?? null, paid_at: new Date((s.created ?? 0) * 1000).toISOString() },
        { onConflict: "session_id", ignoreDuplicates: true });
    } catch (_e) { /* ignore */ }

    const langs = (Array.isArray(body.langs) ? body.langs : ["en", "ru"]).filter((l: string) => FILES[l]);
    if (!langs.length) return json({ error: "no_language" }, 400);
    const sign = async (l: string, secs: number) => {
      const f = FILES[l];
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(f.path, secs, { download: f.name });
      if (error || !data) throw new Error("file_missing:" + l);
      return data.signedUrl;
    };

    if (body.action === "email") {
      const lang: "en" | "ru" = body.lang === "ru" ? "ru" : "en";
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: "bad_email" }, 400);
      if (limited("ses:" + id, 5, 24 * 3600e3) || limited("em:" + email, 5, 3600e3)) return json({ error: "too_many" }, 429);
      const key = Deno.env.get("RESEND_API_KEY");
      if (!key) return json({ error: "not_configured" }, 500);
      const links = [];
      for (const l of langs) links.push({ label: FILES[l].label[lang], url: await sign(l, 7 * 24 * 3600) });
      const back = `https://milabrown.pro/shop/serenitybook/?paid=${id}${lang === "ru" ? "&lang=ru" : ""}`;
      const t = TX[lang];
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: FROM, to: [email], reply_to: REPLY_TO, subject: t.subject, html: page(lang, links, back),
          text: `${t.hi}\n\n${t.body}\n\n${links.map((l) => `${l.label}: ${l.url}`).join("\n")}\n\n${t.again}: ${back}\n\n${t.sign}`,
        }),
      });
      if (!r.ok) return json({ error: "send_failed" }, 502);
      if (email !== buyer) await recordRequest(sb, email, s.customer_details?.name ?? null, `${amountTxt} (PDF sent to this address)`);
      try { await sb.from("book_orders").update({ emailed_to: email, emailed_at: new Date().toISOString() }).eq("session_id", id); } catch (_e) { /* ignore */ }
      return json({ ok: true });
    }

    const out: Record<string, string> = {};
    for (const l of langs) out[l] = await sign(l, 3600);
    return json({ ok: true, email: buyer, links: out });
  } catch (e) {
    const m = String((e as Error)?.message ?? "");
    return json({ error: m.startsWith("file_missing") ? m : "server" }, 500);
  }
});
