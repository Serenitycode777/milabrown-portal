// compat-email: the public Jyotish compatibility calculator (milabrown.pro/vedicastrology/compatibilitytool/)
// emails the visitor a link to their own report. Optionally adds them to the CRM News list (only if they tick the box).
// Uses the secret RESEND_API_KEY (already set for smart-action). Deploy with "Verify JWT" OFF: it is a public form.
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Mila Brown <mila@milabrown.pro>";
const REPLY_TO = "mila@milabrown.pro";
const LINK_PREFIX = "https://milabrown.pro/vedicastrology/compatibilitytool/";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Simple abuse limits (per server instance): 5 sends / 10 min per IP, 3 sends / hour per address.
const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number) {
  const now = Date.now(), arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr); return false;
}

const TX = {
  ru: {
    subject: (a: string, b: string) => `Ваш отчёт о совместимости: ${a} и ${b}`,
    hi: "Здравствуйте!",
    body: (a: string, b: string) => `Вот ссылка на ваш отчёт о совместимости в Джйотиш для ${a} и ${b}. Откройте её, чтобы вернуться к отчёту, скачать PDF или распечатать.`,
    btn: "Открыть отчёт",
    book: "Если хотите личный разбор, запишитесь на консультацию:",
    bookBtn: "Записаться на консультацию",
    note: "Отчёт создан автоматически для самопознания и не является прогнозом или советом по здоровью, праву, финансам и отношениям.",
    sign: "С теплом, Mila",
  },
  en: {
    subject: (a: string, b: string) => `Your compatibility report: ${a} & ${b}`,
    hi: "Hello!",
    body: (a: string, b: string) => `Here is the link to your Jyotish compatibility report for ${a} and ${b}. Open it to return to the report, download the PDF or print it.`,
    btn: "Open my report",
    book: "If you would like a personal reading, book a consultation:",
    bookBtn: "Book a consultation",
    note: "This report is generated automatically for self-reflection. It is not a prediction or advice on health, legal, financial or relationship matters.",
    sign: "With warmth, Mila",
  },
};

function page(lang: "ru" | "en", a: string, b: string, link: string) {
  const t = TX[lang];
  const btn = (href: string, label: string, bg: string, fg: string) =>
    `<a href="${href}" target="_blank" style="display:inline-block;margin:6px 0 14px;padding:13px 28px;border-radius:999px;background:${bg};color:${fg};font-size:13px;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${label}</a>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1eef0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1eef0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td align="center" bgcolor="#2e2552" style="background:#2e2552;border-radius:22px 22px 0 0;padding:26px 20px">
<a href="https://milabrown.pro" target="_blank"><img src="https://milabrown.pro/mila-logo-email.png" width="150" height="102" alt="Mila Brown" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px 34px 14px;font-family:'Jost',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.7;color:#4a4458">
<p style="margin:0 0 14px">${t.hi}</p>
<p style="margin:0 0 14px">${t.body(esc(a), esc(b))}</p>
<p style="margin:0">${btn(esc(link), t.btn, "#5b4b88", "#faf2dd")}</p>
<p style="margin:10px 0 6px">${t.book}</p>
<p style="margin:0">${btn("https://milabrown.pro/?service=12#book", t.bookBtn, "#e8d9a8", "#3b2466")}</p>
<p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#8a8296">${t.note}</p>
<p style="margin:22px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;color:#5b4b88">${t.sign}</p>
</td></tr>
<tr><td bgcolor="#faf2dd" style="background:#faf2dd;border-radius:0 0 22px 22px;padding:16px 34px;font-family:'Jost',Helvetica,Arial,sans-serif">
<p style="margin:0;font-size:12px;line-height:1.7;color:#8a8296">Mila Brown · North Raleigh, NC · <a href="https://milabrown.pro" style="color:#5b4b88">milabrown.pro</a></p>
</td></tr></table></td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const body = await req.json();
    if (body.hp) return json({ ok: true }); // honeypot: bots fill the hidden field
    const email = String(body.email ?? "").trim().toLowerCase();
    const lang: "ru" | "en" = body.lang === "en" ? "en" : "ru";
    const link = String(body.link ?? "");
    const names = Array.isArray(body.names) ? body.names.slice(0, 2).map((n: unknown) => String(n ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 40)) : [];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: "bad_email" }, 400);
    if (!link.startsWith(LINK_PREFIX) || link.length > 8000 || /["'<>\s]/.test(link)) return json({ error: "bad_link" }, 400);
    if (names.length < 2 || !names[0] || !names[1]) return json({ error: "bad_names" }, 400);

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    if (limited("ip:" + ip, 5, 10 * 60e3) || limited("em:" + email, 3, 60 * 60e3)) return json({ error: "too_many" }, 429);

    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "not_configured" }, 500);
    const t = TX[lang];
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM, to: [email], reply_to: REPLY_TO,
        subject: t.subject(names[0], names[1]).slice(0, 200),
        html: page(lang, names[0], names[1], link),
        text: `${t.body(names[0], names[1])}\n\n${link}\n\n${t.book} https://milabrown.pro/?service=12#book\n\n${t.note}\n\n${t.sign}`,
      }),
    });
    if (!r.ok) return json({ error: "send_failed" }, 502);

    // Only with the visitor's explicit tick: add to the CRM News list (existing contacts are updated, tags merged).
    if (body.news === true) {
      try {
        const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
        const { data: ex } = await sb.from("crm_contacts").select("id,tags").ilike("email", email).maybeSingle();
        if (ex) {
          const tags = new Set(String(ex.tags ?? "").split(",").map((x: string) => x.trim()).filter(Boolean)); tags.add("compat-tool");
          await sb.from("crm_contacts").update({ news: true, tags: [...tags].join(", ") }).eq("id", ex.id);
        } else {
          await sb.from("crm_contacts").insert({ name: names[0], email, news: true, tags: "compat-tool", source: "compat-tool" });
        }
      } catch (_e) { /* the email was sent; a CRM hiccup must not fail the request */ }
    }
    return json({ ok: true });
  } catch (_e) {
    return json({ error: "server" }, 500);
  }
});
