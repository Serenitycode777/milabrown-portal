// ayurveda-email: the dosha self-check on milabrown.pro/ayurveda/ emails the visitor their result.
// It also saves the visitor as a request in the admin (Requests, format "Ayurveda self-check"), and, only if they tick the box,
// adds them to the CRM News list. Uses RESEND_API_KEY (already set). Deploy with "Verify JWT" OFF: it is a public form.
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Mila Brown <mila@milabrown.pro>";
const REPLY_TO = "mila@milabrown.pro";
const FORMAT = "Ayurveda self-check";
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

const NAMES = ["Vata", "Pitta", "Kapha"];
const COLS = ["#a99fd0", "#e0a763", "#6cb5b3"];
const TEXTS = [
  "Light, quick and creative. Warmth, routine and grounding help: cooked food, regular meals and sleep, gentle movement.",
  "Focused, driven and warm. Cooling and moderation help: fresh food, rest without a goal, time in nature.",
  "Calm, steady and nurturing. Lightness and movement help: warm spiced food, early rising, something new each week.",
];
const TIPS = [
  ["Eat warm, cooked, slightly oily meals at regular times.", "Keep a steady daily routine and be in bed before 10 pm.", "Try a warm-oil self-massage (abhyanga) and gentle, grounding yoga.", "Go easy on cold, dry or raw food and on too much screen time."],
  ["Choose cooling, fresh foods and go easy on chili, coffee and alcohol.", "Do not skip meals. Make midday your main meal.", "Schedule rest and time in nature. Avoid working late into the night.", "Try slow, long exhales when you feel pressure rising."],
  ["Choose light, warm, spiced food. Go easy on heavy, sweet and cold dairy foods.", "Rise early and move every day: brisk walks or dynamic yoga.", "Try something new each week to keep your energy fresh.", "Start the day with warm water or ginger tea."],
];

function label(p: number[]) {
  const o = [0, 1, 2].sort((a, b) => p[b] - p[a]);
  if (p[o[0]] - p[o[2]] <= 12) return { t: "Tridoshic: all three in balance", d: [0, 1, 2] };
  if (p[o[0]] - p[o[1]] <= 10) return { t: `${NAMES[o[0]]}–${NAMES[o[1]]} type`, d: [o[0], o[1]] };
  return { t: `${NAMES[o[0]]} type`, d: [o[0]] };
}
function raised(pn: number[], pc: number[]) {
  let up = -1, mx = 9;
  for (let k = 0; k < 3; k++) { const df = pc[k] - pn[k]; if (df > mx) { mx = df; up = k; } }
  return up;
}
const pcts = (v: unknown): number[] | null => {
  if (!Array.isArray(v) || v.length !== 3) return null;
  const a = v.map((x) => Math.round(Number(x)));
  return a.every((x) => Number.isFinite(x) && x >= 0 && x <= 100) ? a : null;
};

const bars = (p: number[]) => p.map((v, k) =>
  `<tr><td width="58" style="font-size:14px;color:#4a4458;padding:4px 0">${NAMES[k]}</td>
   <td style="padding:4px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#e4e2e6;border-radius:8px"><tr>
   <td width="${Math.max(v, 1)}%" height="10" style="background:${COLS[k]};border-radius:8px;font-size:0;line-height:0">&nbsp;</td><td style="font-size:0;line-height:0">&nbsp;</td></tr></table></td>
   <td width="40" align="right" style="font-size:14px;color:#4a4458;padding:4px 0">${v}%</td></tr>`).join("");

function page(name: string, pn: number[], pc: number[]) {
  const ln = label(pn), up = raised(pn, pc);
  const msg = up < 0 ? "Your current state is close to your natural balance. Keep doing what works for you."
    : `${NAMES[up]} looks raised compared with your nature. This is the first place we would look when planning support.`;
  const tipDoshas = up >= 0 && !ln.d.includes(up) ? [...ln.d, up] : ln.d;
  const tips = [...new Set(tipDoshas.flatMap((d) => TIPS[d].slice(0, tipDoshas.length > 1 ? 2 : 4)))];
  const btn = (href: string, text: string, bg: string, fg: string) =>
    `<a href="${href}" target="_blank" style="display:inline-block;margin:6px 0 14px;padding:13px 28px;border-radius:999px;background:${bg};color:${fg};font-size:13px;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${text}</a>`;
  const h = (t: string) => `<p style="margin:20px 0 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ab9fa7">${t}</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1eef0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1eef0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td align="center" bgcolor="#2e2552" style="background:#2e2552;border-radius:22px 22px 0 0;padding:26px 20px">
<a href="https://milabrown.pro" target="_blank"><img src="https://milabrown.pro/mila-logo-email.png" width="150" height="102" alt="Mila Brown" style="display:block;border:0"></a></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:32px 34px 14px;font-family:'Jost',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.7;color:#4a4458">
<p style="margin:0 0 10px">${name ? `Hello ${esc(name)}!` : "Hello!"}</p>
<p style="margin:0 0 6px">Thank you for taking the Ayurveda self-check. Here is your result.</p>
<p style="margin:10px 0 8px;font-family:'Cormorant Garamond',Georgia,serif;font-size:32px;line-height:1.1;color:#5b4b88">${ln.t}</p>
<p style="margin:0">${ln.d.map((d) => TEXTS[d]).join(" ")}</p>
${h("Your nature (prakriti)")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${bars(pn)}</table>
${h("How you feel lately (vikriti)")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${bars(pc)}</table>
<p style="margin:16px 0 0;color:#2e2840;font-weight:500">${msg}</p>
${h("A few gentle ideas to start with")}
<ul style="margin:0 0 8px;padding-left:20px">${tips.map((t) => `<li style="margin:0 0 6px">${esc(t)}</li>`).join("")}</ul>
<p style="margin:18px 0 6px">For your real balance, a VedaPulse reading shows your doshas and stress levels, and we turn them into a personal plan.</p>
<p style="margin:0">${btn("https://milabrown.pro/?service=13#book", "Book VedaPulse", "#5b4b88", "#faf2dd")}</p>
<p style="margin:0">${btn("https://milabrown.pro/ayurveda/", "Back to the Ayurveda guide", "#e8d9a8", "#3b2466")}</p>
<p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#8a8296">This self-check is a playful guide based on your own answers. It is not a medical diagnosis and does not replace care from your doctor.</p>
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
    const pn = pcts(body.nature), pc = pcts(body.lately);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: "bad_email" }, 400);
    if (!pn || !pc) return json({ error: "bad_result" }, 400);

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    if (limited("ip:" + ip, 5, 10 * 60e3) || limited("em:" + email, 3, 60 * 60e3)) return json({ error: "too_many" }, 429);
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "not_configured" }, 500);

    const ln = label(pn), up = raised(pn, pc);
    const summary = `Result: ${ln.t}. Nature: Vata ${pn[0]}%, Pitta ${pn[1]}%, Kapha ${pn[2]}%. Lately: Vata ${pc[0]}%, Pitta ${pc[1]}%, Kapha ${pc[2]}%.` + (up >= 0 ? ` Raised: ${NAMES[up]}.` : " Close to nature.");

    // Save as a request in the admin (Requests). Never blocks the email.
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    try {
      const since = new Date(Date.now() - 30 * 86400e3).toISOString();
      const { data: ex } = await sb.from("inquiries").select("id").ilike("email", email).eq("format", FORMAT).gte("created_at", since).maybeSingle();
      if (ex) await sb.from("inquiries").update({ goal: summary }).eq("id", ex.id);
      else await sb.from("inquiries").insert({ name: name || email, email, format: FORMAT, goal: summary });
    } catch (_e) { /* ignore */ }

    // Only with the visitor's explicit tick: add to the CRM News list (existing contacts are updated, tags merged).
    if (body.news === true) {
      try {
        const { data: ex } = await sb.from("crm_contacts").select("id,tags").ilike("email", email).maybeSingle();
        if (ex) {
          const tags = new Set(String(ex.tags ?? "").split(",").map((x: string) => x.trim()).filter(Boolean)); tags.add("ayurveda-check");
          await sb.from("crm_contacts").update({ news: true, tags: [...tags].join(", ") }).eq("id", ex.id);
        } else {
          await sb.from("crm_contacts").insert({ name: name || email, email, news: true, tags: "ayurveda-check", source: "ayurveda-check" });
        }
      } catch (_e) { /* ignore */ }
    }

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM, to: [email], reply_to: REPLY_TO,
        subject: `Your Ayurveda self-check: ${ln.t}`,
        html: page(name, pn, pc),
        text: `${name ? `Hello ${name}!` : "Hello!"}\n\nYour Ayurveda self-check: ${ln.t}\n${ln.d.map((d) => TEXTS[d]).join(" ")}\n\n${summary}\n\nBook VedaPulse: https://milabrown.pro/?service=13#book\nAyurveda guide: https://milabrown.pro/ayurveda/\n\nThis is a playful guide, not a medical diagnosis.\n\nWith warmth, Mila`,
      }),
    });
    if (!r.ok) return json({ error: "send_failed" }, 502);
    return json({ ok: true });
  } catch (_e) {
    return json({ error: "server" }, 500);
  }
});
