// mindbody: online booking for milabrown.pro, the Serene Portal and the admin, straight into Mindbody.
// Clients pick a session and an open time; the function finds (or creates) them in Mindbody and books it.
// No Mindbody login is needed by the client.
//
// Secrets (Supabase -> Edge Functions -> Secrets):
//   MB_API_KEY      API key from the Mindbody developer portal
//   MB_SITE_ID      -99 for the free Sandbox, 5751575 for Serenity World
//   MB_STAFF_USER   Mindbody staff login the website books with
//   MB_STAFF_PASS   its password
//   optional: MB_STAFF_ID (default 3 = Mila Brown), MB_LOCATION_ID (default 1)
// Deploy with "Verify JWT" OFF: anyone may see times and book; the admin is recognised by her sign-in token.
import { createClient } from "npm:@supabase/supabase-js@2";

const API = "https://api.mindbodyonline.com/public/v6";
const TZ = "America/New_York"; // North Raleigh
const SERVICES: Record<number, { name: string; min: number }> = {
  8: { name: "Discovery Call", min: 20 },
  11: { name: "Ayurveda Consultation", min: 60 },
  12: { name: "Jyotish · Vedic Astrology Reading", min: 120 },
  13: { name: "VedaPulse Diagnostics · Express", min: 45 },
  15: { name: "VedaPulse Diagnostics · Full", min: 90 },
  14: { name: "Coaching & Mentorship", min: 60 },
  16: { name: "Sound Healing Bath · Private Session", min: 60 },
  17: { name: "Vedic Astrology Add-on Reading", min: 45 },
};
const LEAD_HOURS = 72;      // clients book at least 72 hours ahead
const ADMIN_LEAD_HOURS = 1; // Mila can book almost anything
const STEP_MIN = 30;        // start times every 30 minutes
const MAX_DAYS = 31;
const UA = "MilaBrownBooking/1.0"; // Mindbody asks apps to name themselves
const MAX_PER_EMAIL = 3;  // online bookings per email per 24 hours (protects the calendar from spam)
const MAX_PER_IP = 5;     // online bookings per internet address per 24 hours
const CHANGE_HOURS = 24;  // clients can move or cancel in the portal up to 24 hours before

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
class Oops extends Error { constructor(msg: string, public status = 400) { super(msg); } }

const env = (k: string, d = "") => (Deno.env.get(k) ?? d).trim();
const SITE = () => env("MB_SITE_ID");
const SANDBOX = () => SITE() === "-99";
const STAFF_ID = () => Number(env("MB_STAFF_ID", "3"));
const LOCATION_ID = () => Number(env("MB_LOCATION_ID", "1"));

// ---- times are "site local" strings like 2026-11-24T09:00:00 (Mindbody sends them without a zone) ----
const toMs = (s: string) => Date.parse(s.slice(0, 19) + "Z");
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 19);
function siteNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}:${p.second}`;
}

// ---- Mindbody calls (the staff token is kept for a few hours and renewed when needed) ----
let token: { v: string; until: number } | null = null;
async function staffToken(force = false) {
  if (!force && token && token.until > Date.now()) return token.v;
  const r = await fetch(`${API}/usertoken/issue`, {
    method: "POST",
    headers: { "Api-Key": env("MB_API_KEY"), SiteId: SITE(), "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({ Username: env("MB_STAFF_USER"), Password: env("MB_STAFF_PASS") }),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok || !out.AccessToken) throw new Oops("Mindbody didn't accept the staff login: " + mbErr(out, r.status), 502);
  token = { v: out.AccessToken, until: Date.now() + 5 * 3600e3 };
  return token.v;
}
const mbErr = (out: any, status: number) => out?.Error?.Message || out?.Message || `error ${status}`;
async function mb(path: string, opts: { method?: string; query?: Record<string, string | number | (string | number)[]>; body?: unknown } = {}, retry = true): Promise<any> {
  const u = new URL(API + path);
  for (const [k, v] of Object.entries(opts.query || {})) for (const x of Array.isArray(v) ? v : [v]) u.searchParams.append(k, String(x));
  const r = await fetch(u, {
    method: opts.method || "GET",
    headers: { "Api-Key": env("MB_API_KEY"), SiteId: SITE(), Authorization: await staffToken(), "Content-Type": "application/json", "User-Agent": UA },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const out = await r.json().catch(() => ({}));
  if (r.status === 401 && retry) { await staffToken(true); return mb(path, opts, false); }
  if (!r.ok) throw new Oops("Mindbody: " + mbErr(out, r.status), r.status === 400 ? 400 : 502);
  return out;
}

// ---- open start times for one service ----
const cache = new Map<string, { at: number; v: unknown }>();
async function openTimes(service: number, from: string, days: number, admin: boolean, ignoreId = "") {
  const start = from + "T00:00:00", end = fromMs(toMs(start) + days * 864e5 - 1000);
  const q = { "request.startDate": start, "request.endDate": end, "request.staffIds": [STAFF_ID()], "request.locationIds": [LOCATION_ID()], "request.limit": 200 };
  const [av, ap] = await Promise.all([
    mb("/appointment/bookableitems", { query: { ...q, "request.sessionTypeIds": [service] } }),
    mb("/appointment/staffappointments", { query: q }).catch(() => ({ Appointments: [] })),
  ]);
  const busy = (ap.Appointments || []).filter((a: any) => !/cancel|noshow/i.test(a.Status || "") && String(a.Id) !== ignoreId) // ignoreId: the session being moved
    .map((a: any) => [toMs(a.StartDateTime), toMs(a.EndDateTime)]);
  const earliest = toMs(siteNow()) + (admin ? ADMIN_LEAD_HOURS : LEAD_HOURS) * 3600e3;
  const out = new Set<string>();
  for (const a of av.Availabilities || []) {
    const len = (a.SessionType && a.SessionType.DefaultTimeLength) || (SERVICES[service] && SERVICES[service].min) || 60;
    const s0 = toMs(a.StartDateTime), last = Math.min(a.BookableEndDateTime ? toMs(a.BookableEndDateTime) : Infinity, toMs(a.EndDateTime) - len * 60e3);
    for (let t = s0; t <= last; t += STEP_MIN * 60e3) {
      const e = t + len * 60e3;
      if (t < earliest || busy.some(([b0, b1]: number[]) => t < b1 && e > b0)) continue;
      out.add(fromMs(t) + "|" + fromMs(e));
    }
  }
  return [...out].sort().map((x) => { const [start, end] = x.split("|"); return { start, end }; });
}

// ---- who is calling: the admin (Mila) or anyone ----
async function isAdmin(req: Request) {
  const t = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!t || t.startsWith("sb_") || t.split(".").length !== 3) return false;
  const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: u } = await sb.auth.getUser(t);
  if (!u?.user) return false;
  const { data } = await sb.from("admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
  return !!data;
}

// ---- a signed-in client (Serene Portal): their Mindbody client ids, found by their sign-in email ----
async function myClientIds(req: Request) {
  const t = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!t || t.startsWith("sb_") || t.split(".").length !== 3) throw new Oops("Please sign in.", 401);
  const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: u } = await sb.auth.getUser(t);
  const email = String(u?.user?.email || "").trim().toLowerCase();
  if (!email) throw new Oops("Please sign in.", 401);
  const found = await mb("/client/clients", { query: { "request.searchText": email, "request.limit": 20 } });
  const ids = (found.Clients || []).filter((c: any) => String(c.Email || "").toLowerCase() === email).map((c: any) => String(c.Id));
  // plus any Mindbody client Mila linked to this portal account in the admin (when the emails differ)
  try {
    const { data } = await sb.from("mb_links").select("mb_client_id").eq("email", email);
    for (const x of data || []) if (x.mb_client_id && !ids.includes(String(x.mb_client_id))) ids.push(String(x.mb_client_id));
  } catch (_) { /* table not created yet */ }
  return ids;
}
const canChange = (start: string) => toMs(start) - toMs(siteNow()) >= CHANGE_HOURS * 3600e3;
// one of the client's own upcoming sessions, still far enough ahead to move or cancel
async function myAppointment(req: Request, id: unknown) {
  const ids = await myClientIds(req), now = siteNow();
  const r = await mb("/appointment/staffappointments", { query: { "request.appointmentIds": [String(id)], "request.staffIds": [STAFF_ID()], "request.startDate": now, "request.endDate": fromMs(toMs(now) + 366 * 864e5), "request.limit": 10 } });
  const a = (r.Appointments || []).find((x: any) => String(x.Id) === String(id));
  if (!a || !ids.includes(String(a.ClientId)) || /cancel|noshow/i.test(a.Status || "")) throw new Oops("This session wasn't found. Please refresh the page.", 404);
  if (!canChange(a.StartDateTime)) throw new Oops("Less than 24 hours are left before this session. Please write to Mila.", 409);
  return a;
}
// the admin (Mila) may move or cancel any upcoming session, at any time
async function anyAppointment(id: unknown) {
  const now = siteNow(), q = { "request.appointmentIds": [String(id)], "request.startDate": fromMs(toMs(now) - 864e5), "request.endDate": fromMs(toMs(now) + 366 * 864e5), "request.limit": 10 };
  const r = await mb("/appointment/staffappointments", { query: q }).catch(() => mb("/appointment/staffappointments", { query: { ...q, "request.staffIds": [STAFF_ID()] } }));
  const a = (r.Appointments || []).find((x: any) => String(x.Id) === String(id));
  if (!a || /cancel|noshow/i.test(a.Status || "")) throw new Oops("This session wasn't found in Mindbody. Please refresh.", 404);
  return a;
}
const findAppointment = (req: Request, id: unknown, admin: boolean) => admin ? anyAppointment(id) : myAppointment(req, id);
// keep the admin's copy in the bookings table in step (quietly skipped if the table or column isn't there)
async function markBooking(id: unknown, fields: Record<string, unknown>) {
  try {
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
    const { status, ...rest } = fields;
    if (Object.keys(rest).length) await db.from("bookings").update(rest).eq("mb_appointment_id", String(id));
    if (status) await db.from("bookings").update({ status, changed_at: new Date().toISOString() }).eq("mb_appointment_id", String(id));
  } catch (_) { /* fine */ }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (!env("MB_API_KEY") || !SITE() || !env("MB_STAFF_USER") || !env("MB_STAFF_PASS"))
      return json({ error: "not_configured", message: "Mindbody secrets are missing in Supabase." }, 503);
    const body = await req.json().catch(() => ({}));
    const admin = await isAdmin(req);
    const service = Number(body.service);
    const known = !!SERVICES[service] || SANDBOX(); // the Sandbox has its own test services
    if (body.action === "ping") return json({ ok: true, sandbox: SANDBOX(), admin });

    // Sandbox only: list its test services and staff, to pick test values
    if (body.action === "catalog" && SANDBOX()) {
      const [st, sf] = await Promise.all([mb("/site/sessiontypes", { query: { "request.onlineOnly": "false" } }), mb("/staff/staff", { query: { "request.limit": 50 } })]);
      return json({ sessionTypes: (st.SessionTypes || []).map((x: any) => ({ id: x.Id, name: x.Name, min: x.DefaultTimeLength, type: x.Type })), staff: (sf.StaffMembers || []).map((x: any) => ({ id: x.Id, name: x.DisplayName || `${x.FirstName} ${x.LastName}` })) });
    }

    if (body.action === "times") {
      if (!known) throw new Oops("Unknown service.");
      const from = /^\d{4}-\d{2}-\d{2}$/.test(body.from || "") ? body.from : siteNow().slice(0, 10);
      const days = Math.max(1, Math.min(MAX_DAYS, Number(body.days) || 14));
      const k = [service, from, days, admin].join(":"), hit = cache.get(k);
      if (hit && Date.now() - hit.at < 3 * 60e3) return json(hit.v);
      const v = { ok: true, tz: TZ, sandbox: SANDBOX(), slots: await openTimes(service, from, days, admin) };
      cache.set(k, { at: Date.now(), v });
      return json(v);
    }

    if (body.action === "book") {
      if (body.website) return json({ ok: true }); // hidden field filled in = a bot
      if (!known) throw new Oops("Unknown service.");
      const start = String(body.start || "").slice(0, 19);
      const first = String(body.first || "").trim().slice(0, 60), last = String(body.last || "").trim().slice(0, 60);
      const email = String(body.email || "").trim().toLowerCase().slice(0, 120), phone = String(body.phone || "").trim().slice(0, 40);
      const note = String(body.note || "").trim().slice(0, 1000);
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(start)) throw new Oops("Please choose a time.");
      if (!first || !last) throw new Oops("Please add your first and last name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Oops("The email address looks wrong.");

      // spam guard: a few online bookings per person per day (uses the bookings table if it exists)
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null;
      const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
      if (!admin) {
        const dayAgo = new Date(Date.now() - 864e5).toISOString();
        const byEmail = await db.from("bookings").select("id", { count: "exact", head: true }).eq("email", email).eq("by_admin", false).gte("created_at", dayAgo);
        if (!byEmail.error && (byEmail.count || 0) >= MAX_PER_EMAIL) throw new Oops("You've already booked several sessions today. Please write to me and I'll help you.", 429);
        if (ip) {
          const byIp = await db.from("bookings").select("id", { count: "exact", head: true }).eq("ip", ip).eq("by_admin", false).gte("created_at", dayAgo);
          if (!byIp.error && (byIp.count || 0) >= MAX_PER_IP) throw new Oops("Too many bookings from this connection today. Please write to me and I'll help you.", 429);
        }
      }

      // the time must still be open (no cache)
      const day = start.slice(0, 10);
      const free = await openTimes(service, day, 1, admin);
      if (!free.some((s) => s.start === start)) throw new Oops("Sorry, that time was just taken. Please choose another one.", 409);

      // find the client by email, or add them
      const found = await mb("/client/clients", { query: { "request.searchText": email, "request.limit": 20 } });
      let client = (found.Clients || []).find((c: any) => String(c.Email || "").toLowerCase() === email);
      if (!client) {
        const added = await mb("/client/addclient", { method: "POST", body: { FirstName: first, LastName: last, Email: email, MobilePhone: phone || undefined, SendAccountEmails: false } });
        client = added.Client;
      }
      if (!client?.Id) throw new Oops("Couldn't add you as a client in Mindbody.", 502);

      const made = await mb("/appointment/addappointment", { method: "POST", body: {
        ClientId: String(client.Id), LocationId: LOCATION_ID(), StaffId: STAFF_ID(), SessionTypeId: service,
        StartDateTime: start, StaffRequested: true, ApplyPayment: false, SendEmail: true,
        Notes: [note, admin ? "Booked by Mila in the admin" : "Booked online at milabrown.pro"].filter(Boolean).join("\n"),
        Test: !!(body.test && SANDBOX()),
      } });
      const a = made.Appointment || {};
      cache.clear();

      // keep a copy for the admin (if the bookings table exists)
      try {
        await db.from("bookings").insert({
          mb_appointment_id: a.Id ? String(a.Id) : null, mb_client_id: String(client.Id), service_id: service,
          service_name: (SERVICES[service] && SERVICES[service].name) || null, starts_at: start, ends_at: a.EndDateTime || null,
          first_name: first, last_name: last, email, phone: phone || null, note: note || null, by_admin: admin, sandbox: SANDBOX(), ip,
        });
      } catch (_) { /* table not created yet: booking is still made */ }

      return json({ ok: true, appointment: { id: a.Id || null, start: a.StartDateTime || start, end: a.EndDateTime || null }, sandbox: SANDBOX() });
    }

    // Admin: every upcoming appointment in Mindbody (however it was booked), with the client's Mindbody details
    if (body.action === "upcoming") {
      if (!admin) throw new Oops("Please sign in as the admin.", 403);
      const now = siteNow(), until = fromMs(toMs(now) + 90 * 864e5);
      const q = { "request.startDate": now, "request.endDate": until, "request.limit": 200 };
      const r = await mb("/appointment/staffappointments", { query: q }).catch(() => mb("/appointment/staffappointments", { query: { ...q, "request.staffIds": [STAFF_ID()] } }));
      const appts = (r.Appointments || []).filter((a: any) => !/cancel|noshow/i.test(a.Status || ""));
      const cids = [...new Set(appts.map((a: any) => String(a.ClientId)).filter(Boolean))];
      const clients: Record<string, any> = {};
      for (let i = 0; i < cids.length; i += 50) {
        const c = await mb("/client/clients", { query: { "request.clientIds": cids.slice(i, i + 50), "request.limit": 200 } });
        for (const x of c.Clients || []) clients[String(x.Id)] = { id: String(x.Id), first: x.FirstName || "", last: x.LastName || "", email: String(x.Email || "").toLowerCase(), phone: x.MobilePhone || x.HomePhone || "" };
      }
      let links: any[] = [], paid: any[] = [];
      const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
      try { const { data } = await db.from("mb_links").select("email, mb_client_id"); links = data || []; } catch (_) {}
      try { const { data } = await db.from("mb_paid").select("appointment_id, method, marked_at").in("appointment_id", appts.map((a: any) => String(a.Id))); paid = data || []; } catch (_) {}
      const list = appts.map((a: any) => {
        const sid = Number(a.SessionTypeId);
        return { id: a.Id, service: sid, name: (SERVICES[sid] && SERVICES[sid].name) || (a.SessionType && a.SessionType.Name) || null, start: String(a.StartDateTime).slice(0, 19), end: String(a.EndDateTime || "").slice(0, 19), status: a.Status || "", staffId: a.StaffId, mbPaid: !!a.ClientServiceId, client: clients[String(a.ClientId)] || { id: String(a.ClientId) } };
      }).sort((a: any, b: any) => a.start.localeCompare(b.start));
      return json({ ok: true, tz: TZ, appointments: list, links, paid });
    }

    // Admin: show a Mindbody client's sessions in a portal account whose email is different (or undo it)
    if (body.action === "link") {
      if (!admin) throw new Oops("Please sign in as the admin.", 403);
      const email = String(body.email || "").trim().toLowerCase(), cid = String(body.clientId || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !cid) throw new Oops("Choose a portal account.");
      const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
      const { error } = body.remove ? await db.from("mb_links").delete().eq("email", email).eq("mb_client_id", cid)
        : await db.from("mb_links").upsert({ email, mb_client_id: cid }, { onConflict: "email,mb_client_id" });
      if (error) throw new Oops("Couldn't save the link. Has the mb_links table been created? " + error.message, 500);
      return json({ ok: true });
    }

    // Admin: confirm a session in Mindbody (the admin then adds it to the client's services in the portal)
    if (body.action === "confirm") {
      if (!admin) throw new Oops("Please sign in as the admin.", 403);
      const a = await anyAppointment(body.id);
      if (!/confirm|arrived|completed/i.test(a.Status || "")) await mb("/appointment/updateappointment", { method: "POST", body: { AppointmentId: Number(a.Id), Execute: "confirm", SendEmail: false } });
      cache.clear();
      return json({ ok: true, status: "Confirmed" });
    }

    // Admin: retail products in Mindbody, to add them to the website shop
    if (body.action === "products") {
      if (!admin) throw new Oops("Please sign in as the admin.", 403);
      const r = await mb("/sale/products", { query: { "request.limit": 200 } });
      const pick = (x: any, re: RegExp) => { for (const k of Object.keys(x || {})) if (re.test(k) && x[k]) return x[k]; return null; };
      const img = (x: any) => { const v = pick(x, /image|photo|picture/i); return Array.isArray(v) ? v[0] : typeof v === "string" ? v : null; };
      const products = (r.Products || []).map((x: any) => ({
        id: String(x.Id ?? x.ProductId ?? ""), name: x.Name || "", price: x.OnlinePrice ?? x.Price ?? null,
        short: x.ShortDescription || x.ShortDesc || "", long: x.LongDescription || x.LongDesc || x.Description || "",
        image: img(x), color: (x.Color && (x.Color.Name || x.Color)) || null, size: (x.Size && (x.Size.Name || x.Size)) || null,
      })).filter((x: any) => x.id && x.name).sort((a: any, b: any) => a.name.localeCompare(b.name));
      return json({ ok: true, products });
    }

    // Admin: mark a session paid (or not paid) — for payments taken outside Mindbody
    if (body.action === "paid") {
      if (!admin) throw new Oops("Please sign in as the admin.", 403);
      const id = String(body.id || "").trim(); if (!id) throw new Oops("Which session?");
      const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
      const { error } = body.paid === false ? await db.from("mb_paid").delete().eq("appointment_id", id)
        : await db.from("mb_paid").upsert({ appointment_id: id, method: String(body.method || "").slice(0, 40) || null, marked_at: new Date().toISOString() });
      if (error) throw new Oops("Couldn't save. Has the mb_paid table been created? " + error.message, 500);
      return json({ ok: true });
    }

    // A signed-in client (Serene Portal): their upcoming sessions, straight from Mindbody
    if (body.action === "mine") {
      const ids = await myClientIds(req);
      const now = siteNow(), until = fromMs(toMs(now) + 180 * 864e5);
      const list: any[] = [];
      for (const id of ids) {
        const r = await mb("/appointment/staffappointments", { query: { "request.startDate": now, "request.endDate": until, "request.staffIds": [STAFF_ID()], "request.clientId": id, "request.limit": 200 } });
        for (const a of r.Appointments || []) {
          if (String(a.ClientId) !== id || /cancel|noshow|late/i.test(a.Status || "")) continue;
          const sid = Number(a.SessionTypeId), start = String(a.StartDateTime).slice(0, 19);
          list.push({ id: a.Id, service: sid, name: (SERVICES[sid] && SERVICES[sid].name) || null, start, end: String(a.EndDateTime || "").slice(0, 19), canChange: canChange(start) && !!SERVICES[sid] });
        }
      }
      list.sort((a, b) => a.start.localeCompare(b.start));
      return json({ ok: true, tz: TZ, sandbox: SANDBOX(), changeHours: CHANGE_HOURS, upcoming: list.filter((x) => x.start >= now).slice(0, 20) });
    }

    // A signed-in client: open times to move one of their sessions to (their own session doesn't block nearby times)
    if (body.action === "movetimes") {
      const a = await findAppointment(req, body.id, admin);
      const sid = Number(a.SessionTypeId);
      return json({ ok: true, tz: TZ, slots: (await openTimes(sid, siteNow().slice(0, 10), 28, admin, String(a.Id))).filter((x) => x.start !== String(a.StartDateTime).slice(0, 19)) });
    }

    // A signed-in client: move a session to another open time
    if (body.action === "move") {
      const a = await findAppointment(req, body.id, admin);
      const start = String(body.start || "").slice(0, 19);
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(start)) throw new Oops("Please choose a time.");
      const sid = Number(a.SessionTypeId);
      const free = await openTimes(sid, start.slice(0, 10), 1, admin, String(a.Id));
      if (!free.some((x) => x.start === start)) throw new Oops("Sorry, that time was just taken. Please choose another one.", 409);
      const end = fromMs(toMs(start) + (toMs(a.EndDateTime) - toMs(a.StartDateTime)));
      const r = await mb("/appointment/updateappointment", { method: "POST", body: { AppointmentId: Number(a.Id), StartDateTime: start, EndDateTime: end, StaffId: STAFF_ID(), SessionTypeId: sid, SendEmail: true } });
      cache.clear();
      await markBooking(a.Id, { starts_at: start, ends_at: end, status: admin ? "moved by Mila" : "moved" });
      const u = r.Appointment || {};
      return json({ ok: true, appointment: { id: a.Id, start: String(u.StartDateTime || start).slice(0, 19), end: String(u.EndDateTime || end).slice(0, 19) } });
    }

    // A signed-in client: cancel a session (free up to 24 hours before)
    if (body.action === "cancel") {
      const a = await findAppointment(req, body.id, admin);
      await mb("/appointment/updateappointment", { method: "POST", body: { AppointmentId: Number(a.Id), Execute: "cancel", SendEmail: true } });
      cache.clear();
      await markBooking(a.Id, { status: admin ? "cancelled by Mila" : "cancelled" });
      return json({ ok: true });
    }

    throw new Oops("Unknown action.");
  } catch (e) {
    const err = e as Oops;
    return json({ error: err.message || String(e) }, err.status || 500);
  }
});
