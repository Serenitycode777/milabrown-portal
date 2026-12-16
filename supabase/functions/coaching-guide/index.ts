// coaching-guide: the free booklet "From Idea to Practice" on milabrown.pro/coaching/ (lead magnet).
// The visitor enters name + email. This saves them as a request in the admin (Requests, format "Coaching guide"),
// and, only if they tick the box, adds them to the CRM News list. It also emails them the download link.
// Uses RESEND_API_KEY (already set). Deploy with "Verify JWT" OFF: it is a public form.
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Mila Brown <mila@milabrown.pro>";
const REPLY_TO = "mila@milabrown.pro";
const FORMAT = "Coaching guide";
const PDF = "https://milabrown.pro/coaching/From-Idea-to-Practice-Guide.pdf";
const BONUS = "https://milabrown.pro/coaching/AI-for-Your-Practice-Booklet.pdf";
const PDF_RU = "https://milabrown.pro/coaching/ru/Ot-idei-k-praktike.pdf";
const BONUS_RU = "https://milabrown.pro/coaching/ru/II-dlya-vashei-praktiki.pdf";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Abuse limits (per server instance): 5 sends / 10 min per IP, 3 sends / hour per address.
const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number) {
  const now = Date.now(), arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr); return false;
}

function page(name: string, ru = false) {
  const btn = (href: string, text: string, bg: string, fg: string) =>
    `<a href="${href}" target="_blank" style="display:inline-block;margin:6px 0 14px;padding:13px 28px;border-radius:999px;background:${bg};color:${fg};font-size:13px;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${text}</a>`;
  if (ru) return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1eef0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1eef0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td align="center" bgcolor="#2e2552" style="background:#2e2552;border-radius:22px 22px 0 0;padding:26px 20px">
<a href="https://milabrown.pro" target="_blank"><img src="https://milabrown.pro/mila-logo-email.png" width="150" height="102" alt="Mila Brown" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px 34px 14px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#4a4458">
<p style="margin:0 0 10px">${name ? `Здравствуйте, ${esc(name)}!` : "Здравствуйте!"}</p>
<p style="margin:10px 0 8px;font-family:Georgia,serif;font-size:30px;line-height:1.15;color:#5b4b88">Ваши гиды готовы</p>
<p style="margin:0 0 6px">Спасибо за интерес. <b style="font-weight:600">«От идеи к практике»</b> — руководство на 10 страниц для целителей и практиков: восемь шагов, чтобы создать бренд, выстроить бизнес и стать заметными, с заданием на каждой странице.</p>
<p style="margin:0">${btn(PDF_RU, "Скачать гид (PDF)", "#5b4b88", "#faf2dd")}</p>
<p style="margin:6px 0 6px"><b style="font-weight:600">Бонус:</b> <b style="font-weight:600">«ИИ для вашей практики»</b> — буклет на 10 страниц о том, как ИИ помогает развивать бизнес: основные платформы для текстов, дизайна и сайтов, мои сочетания и ежемесячная стоимость.</p>
<p style="margin:0">${btn(BONUS_RU, "Скачать бонус (PDF)", "#5b4b88", "#faf2dd")}</p>
<p style="margin:0 0 6px">Когда пройдёте первые 30 дней, или если захотите поддержки по пути, буду рада вашему письму. Ответьте на это сообщение или запишитесь на бесплатную встречу.</p>
<p style="margin:0">${btn("https://milabrown.pro/?service=8#book", "Бесплатная встреча", "#e8d9a8", "#3b2466")}</p>
<p style="margin:0">${btn("https://milabrown.pro/coaching/ru/", "О коучинге и наставничестве", "#e8d9a8", "#3b2466")}</p>
<p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#8a8296">Гид — общее бизнес-образование. Он не гарантирует доход или количество клиентов и не является юридической, налоговой или финансовой консультацией.</p>
<p style="margin:22px 0 0;font-family:Georgia,serif;font-size:22px;color:#5b4b88">С теплом, Mila</p>
</td></tr>
<tr><td bgcolor="#faf2dd" style="background:#faf2dd;border-radius:0 0 22px 22px;padding:16px 34px;font-family:Arial,Helvetica,sans-serif">
<p style="margin:0;font-size:12px;line-height:1.7;color:#8a8296">Mila Brown · North Raleigh, NC · <a href="https://milabrown.pro" style="color:#5b4b88">milabrown.pro</a></p>
</td></tr></table></td></tr></table></body></html>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1eef0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1eef0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td align="center" bgcolor="#2e2552" style="background:#2e2552;border-radius:22px 22px 0 0;padding:26px 20px">
<a href="https://milabrown.pro" target="_blank"><img src="https://milabrown.pro/mila-logo-email.png" width="150" height="102" alt="Mila Brown" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px 34px 14px;font-family:'Jost',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.7;color:#4a4458">
<p style="margin:0 0 10px">${name ? `Hello ${esc(name)}!` : "Hello!"}</p>
<p style="margin:10px 0 8px;font-family:'Cormorant Garamond',Georgia,serif;font-size:32px;line-height:1.1;color:#5b4b88">Your guides are ready</p>
<p style="margin:0 0 6px">Thank you for your interest. <b style="font-weight:500">From Idea to Practice</b> is a 10-page guide for healers and practitioners: eight steps to create your brand, build your business and be visible, with something to fill in on every page.</p>
<p style="margin:0">${btn(PDF, "Download the guide (PDF)", "#5b4b88", "#faf2dd")}</p>
<p style="margin:6px 0 6px"><b style="font-weight:500">Bonus:</b> <b style="font-weight:500">AI for Your Practice</b> is a 10-page booklet on how AI can help you grow your business: the main platforms for texts, design and websites, the combinations I use, and what they cost per month.</p>
<p style="margin:0">${btn(BONUS, "Download the bonus (PDF)", "#5b4b88", "#faf2dd")}</p>
<p style="margin:0 0 6px">When you finish the first 30 days, or if you want company along the way, I would love to hear from you. Reply to this email, or book a free discovery call.</p>
<p style="margin:0">${btn("https://milabrown.pro/?service=8#book", "Book a free discovery call", "#e8d9a8", "#3b2466")}</p>
<p style="margin:0">${btn("https://milabrown.pro/coaching/", "About coaching and mentorship", "#e8d9a8", "#3b2466")}</p>
<p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#8a8296">This guide is general business education. It does not guarantee income or client numbers, and it is not legal, tax or financial advice.</p>
<p style="margin:22px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;color:#5b4b88">With warmth, Mila</p>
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
    const name = String(body.name ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 60);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: "bad_email" }, 400);

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    if (limited("ip:" + ip, 5, 10 * 60e3) || limited("em:" + email, 3, 60 * 60e3)) return json({ error: "too_many" }, 429);
    // Coaching request: visitor ticked areas of interest. Saved to Requests only (no email).
    if (body.kind === "interest") {
      const picks = (Array.isArray(body.interests) ? body.interests : []).map((x: unknown) => String(x).slice(0, 60)).slice(0, 8);
      if (!picks.length) return json({ error: "bad_request" }, 400);
      const msg = String(body.message ?? "").slice(0, 600).trim();
      const goal = `${body.lang === "ru" ? "[RU] " : ""}Interested in: ${picks.join(", ")}${msg ? `\n\n${msg}` : ""}`;
      const sbi = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const { error } = await sbi.from("inquiries").insert({ name: name || email, email, format: "Coaching request", goal });
      if (error) return json({ error: "server" }, 500);
      return json({ ok: true });
    }

    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "not_configured" }, 500);

    const ru = body.lang === "ru";
    const note = (ru ? "[RU] " : "") + "Downloaded the free guide “From Idea to Practice” and the bonus “AI for Your Practice” (milabrown.pro/coaching).";

    // Save as a request in the admin (Requests). Never blocks the email.
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    try {
      const since = new Date(Date.now() - 30 * 86400e3).toISOString();
      const { data: ex } = await sb.from("inquiries").select("id").ilike("email", email).eq("format", FORMAT).gte("created_at", since).maybeSingle();
      if (ex) await sb.from("inquiries").update({ goal: note }).eq("id", ex.id);
      else await sb.from("inquiries").insert({ name: name || email, email, format: FORMAT, goal: note });
    } catch (_e) { /* ignore */ }

    // Only with the visitor's explicit tick: add to the CRM News list (existing contacts are updated, tags merged).
    if (body.news === true) {
      try {
        const { data: ex } = await sb.from("crm_contacts").select("id,tags").ilike("email", email).maybeSingle();
        if (ex) {
          const tags = new Set(String(ex.tags ?? "").split(",").map((x: string) => x.trim()).filter(Boolean)); tags.add("coaching-guide");
          await sb.from("crm_contacts").update({ news: true, tags: [...tags].join(", ") }).eq("id", ex.id);
        } else {
          await sb.from("crm_contacts").insert({ name: name || email, email, news: true, tags: "coaching-guide", source: "coaching-guide" });
        }
      } catch (_e) { /* ignore */ }
    }

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM, to: [email], reply_to: REPLY_TO,
        subject: ru ? "Ваши гиды: «От идеи к практике» + бонус" : "Your guides: From Idea to Practice + bonus",
        html: page(name, ru),
        text: ru ? `${name ? `Здравствуйте, ${name}!` : "Здравствуйте!"}\n\nВаш гид готов: «От идеи к практике», руководство на 10 страниц для целителей и практиков.\nСкачать: ${PDF_RU}\n\nБонус: «ИИ для вашей практики», буклет на 10 страниц об ИИ-инструментах для бизнеса и их стоимости.\nСкачать: ${BONUS_RU}\n\nБесплатная встреча: https://milabrown.pro/?service=8#book\nКоучинг и наставничество: https://milabrown.pro/coaching/ru/\n\nГид — общее бизнес-образование и не гарантирует доход или число клиентов.\n\nС теплом, Mila` : `${name ? `Hello ${name}!` : "Hello!"}\n\nYour guide is ready: From Idea to Practice, a 10-page guide for healers and practitioners.\nDownload: ${PDF}\n\nBonus: AI for Your Practice, a 10-page booklet on AI tools for your business and what they cost.\nDownload: ${BONUS}\n\nFree discovery call: https://milabrown.pro/?service=8#book\nCoaching and mentorship: https://milabrown.pro/coaching/\n\nThis guide is general business education and does not guarantee income or client numbers.\n\nWith warmth, Mila`,
      }),
    });
    if (!r.ok) return json({ error: "send_failed" }, 502);
    return json({ ok: true });
  } catch (_e) {
    return json({ error: "server" }, 500);
  }
});
