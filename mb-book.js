/* Mila Brown · booking form (Mindbody, without a Mindbody login)
   Used on milabrown.pro, in the Serene Portal and in the admin.
   MBBook.mount(element, { lang, admin, getToken, prefill, people, demo, onBooked })            */
(function () {
  const FN = "https://sldavkemqnsruvgghnbm.supabase.co/functions/v1/mindbody";
  const KEY = "sb_publishable_CqLtNh6mFW-VVRP0P23_jA_D-UUrkVr"; // public key, designed to be in web pages
  const WIDGET_ID = "b4745589b68";
  const SERVICES = [
    { id: 8, name: "Discovery Call", ru: "Ознакомительный звонок", min: 20, price: "free", priceRu: "бесплатно", note: "Zoom or phone", noteRu: "Zoom или телефон" },
    { id: 11, name: "Ayurveda Consultation", ru: "Консультация по аюрведе", min: 60, price: "$150" },
    { id: 12, name: "Jyotish · Vedic Astrology Reading", ru: "Джйотиш · ведическая астрология", min: 120, price: "$150" },
    { id: 13, name: "VedaPulse Diagnostics · Express", ru: "Диагностика VedaPulse · экспресс", min: 45, price: "$100" },
    { id: 15, name: "VedaPulse Diagnostics · Full", ru: "Диагностика VedaPulse · полная", min: 90, price: "$150" },
    { id: 14, name: "Coaching & Mentorship", ru: "Коучинг и менторство", min: 60, price: "$150" },
    { id: 16, name: "Sound Healing Bath · Private Session", ru: "Звуковая ванна · индивидуально", min: 60, price: "$99" },
    // pay: Stripe link, paid first (Mindbody takes no payment); after paying, Stripe returns to https://milabrown.pro/?paid=1#book and the booking is made
    { id: 17, name: "Vedic Astrology Add-on Reading", ru: "Джйотиш · дополнительная консультация", min: 45, price: "$70", note: "compatibility, health, career etc.", noteRu: "совместимость, здоровье, карьера и др.", pay: "https://buy.stripe.com/bJe6oHgxU9QqeotblR5Ne0h", payAmt: "$70" },
  ];
  const T = {
    en: {
      s1: "Choose a session", s2: "Choose a day and time", s3: "Your details", s3a: "Client details", min: "min", change: "Change",
      loading: "Finding open times…", none: "No open times in the next four weeks. Please write to me and we'll find a time.",
      tz: (z) => `Times are shown in your time zone${z ? " (" + z + ")" : ""}.`, yours: "North Raleigh time:", rule: "Book at least 72 hours ahead. Free cancellation up to 24 hours before.",
      ruleAdmin: "Admin: you can book from 1 hour ahead. The client gets Mindbody's confirmation email.",
      first: "First name", last: "Last name", email: "Email", phone: "Phone (optional)", note: "Anything I should know? (optional)",
      book: "Book this session", booking: "Booking…", who: "Client", whoPick: "Choose a client…", whoNew: "New person (type below)",
      doneH: "You're booked", done: (s, w) => `${s} on ${w}. A confirmation from Mindbody is on its way to your email, with a reminder before the session.`,
      doneAdmin: (s, w) => `${s} on ${w} is booked. The client gets the Mindbody confirmation by email.`,
      payGo: (a) => `Pay ${a} and book`, payNote: "You pay securely on Stripe first. Your time is booked automatically right after payment.",
      paidBook: "Payment received ✓ Booking your time…", paidChoose: "Thank you, payment received ✓ Please choose your time below. No further payment is needed.",
      paidTaken: "Payment received ✓ but that time was just taken. Please choose another time below. No further payment is needed.", paidErr: "Payment received ✓ but we could not book the time automatically. Please choose your time below. No further payment is needed.",
      again: "Book another session", err: "Something went wrong. Please try again.", fill: "Please fill in your name and email.",
      fallback: "Online booking is opening soon. Meanwhile, please book here:", more: "More dates", sandbox: "TEST MODE · Mindbody Sandbox. Bookings here are not real.",
    },
    ru: {
      s1: "Выберите сессию", s2: "Выберите день и время", s3: "Ваши данные", s3a: "Данные клиента", min: "мин", change: "Изменить",
      loading: "Ищем свободное время…", none: "В ближайшие четыре недели нет свободного времени. Напишите мне, и мы подберём время.",
      tz: (z) => `Время указано в вашем часовом поясе${z ? " (" + z + ")" : ""}.`, yours: "время в North Raleigh:", rule: "Запись не позже чем за 72 часа. Бесплатная отмена до 24 часов до сессии.",
      ruleAdmin: "Админ: можно записать за 1 час. Клиент получит подтверждение от Mindbody.",
      first: "Имя", last: "Фамилия", email: "Email", phone: "Телефон (необязательно)", note: "Что мне важно знать? (необязательно)",
      book: "Записаться", booking: "Записываем…", who: "Клиент", whoPick: "Выберите клиента…", whoNew: "Новый человек (введите ниже)",
      doneH: "Вы записаны", done: (s, w) => `${s}, ${w}. Подтверждение от Mindbody придёт на вашу почту, а перед сессией — напоминание.`,
      doneAdmin: (s, w) => `${s}, ${w} — записано. Клиент получит подтверждение от Mindbody.`,
      payGo: (a) => `Оплатить ${a} и записаться`, payNote: "Сначала вы оплачиваете на Stripe. Сразу после оплаты время бронируется автоматически.",
      paidBook: "Оплата получена ✓ Бронируем время…", paidChoose: "Спасибо, оплата получена ✓ Выберите время ниже. Доплачивать не нужно.",
      paidTaken: "Оплата получена ✓ но это время только что заняли. Выберите другое время ниже. Доплачивать не нужно.", paidErr: "Оплата получена ✓ но автоматически забронировать не удалось. Выберите время ниже. Доплачивать не нужно.",
      again: "Записаться ещё", err: "Что-то пошло не так. Попробуйте ещё раз.", fill: "Пожалуйста, укажите имя и email.",
      fallback: "Онлайн-запись скоро откроется. Пока что запишитесь здесь:", more: "Ещё даты", sandbox: "ТЕСТ · Mindbody Sandbox. Эти записи ненастоящие.",
    },
  };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // times arrive as North Raleigh local strings ("2026-11-24T09:00:00"): format them as they are
  const asDate = (s) => new Date(s.slice(0, 19) + "Z");
  // Times are shown in the viewer's own time zone; North Raleigh time is added underneath when it differs
  const LOC = (lang) => (lang === "ru" ? "ru-RU" : "en-US");
  const fmtNY = (s, lang, o) => asDate(s).toLocaleString(LOC(lang), Object.assign({ timeZone: "UTC" }, o)); // North Raleigh wall time
  const fmt = (s, lang, o) => nyToDate(s).toLocaleString(LOC(lang), o); // the viewer's own time
  const pad2 = (n) => String(n).padStart(2, "0");
  const dayKey = (s) => { const d = nyToDate(s); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }; // the viewer's calendar day
  const dayKeyLabel = (k, lang) => new Date(k + "T12:00:00").toLocaleDateString(LOC(lang), { weekday: "short", month: "short", day: "numeric" });
  const zoneName = (lang) => { try { return new Intl.DateTimeFormat(LOC(lang), { timeZoneName: "long" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName").value; } catch (e) { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } };
  const timeLabel = (s, lang) => fmt(s, lang, { hour: "numeric", minute: "2-digit" });
  const whenLabel = (s, lang) => `${fmt(s, lang, { weekday: "long", month: "long", day: "numeric" })}, ${timeLabel(s, lang)}`;
  const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  // For visitors in another time zone (e.g. Europe): the same moment in their own time
  function nyToDate(s) {
    const guess = Date.parse(s.slice(0, 19) + "Z");
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
    const asNY = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
    return new Date(guess + (guess - asNY));
  }
  const otherZone = (s) => { const d = nyToDate(s), nyOffset = Math.round((Date.parse(s.slice(0, 19) + "Z") - d.getTime()) / 60000); return -d.getTimezoneOffset() !== nyOffset ? d : null; };
  const yourTime = (s, lang) => (otherZone(s) ? fmtNY(s, lang, { weekday: "short", hour: "numeric", minute: "2-digit" }) : ""); // North Raleigh time, only when the viewer is elsewhere

  function css() {
    if (document.getElementById("mbk-css")) return;
    const st = document.createElement("style"); st.id = "mbk-css";
    st.textContent = `
.mbk{--k-ind:var(--indigo,#5b4b88);--k-aqua:var(--aqua,#57a7ac);--k-lag:var(--lagoon,#336575);--k-stone:var(--stone,#d8d7d9);--k-ink:var(--ink,#2e2840);--k-soft:var(--ink-soft,#5f5870);--k-cream:var(--cream,#faf2dd);display:grid;gap:18px;color:var(--k-ink);font-family:var(--body,system-ui,sans-serif)}
.mbk h4{margin:0;font:400 1.45rem/1.15 var(--display,Georgia,serif);color:var(--k-ind);display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.mbk h4 .n{font:500 .72rem var(--body,system-ui);letter-spacing:.14em;color:var(--k-cream);background:var(--k-ind);border-radius:999px;width:24px;height:24px;display:inline-grid;place-items:center;transform:translateY(-3px)}
.mbk .step{display:grid;gap:12px}
.mbk .step.off{opacity:.45}
.mbk .svcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.mbk .svc{all:unset;box-sizing:border-box;cursor:pointer;display:grid;gap:4px;padding:14px 16px;border:1px solid var(--k-stone);border-radius:16px;background:#fff;transition:border-color .15s,box-shadow .15s}
.mbk .svc:hover{border-color:var(--k-aqua)}
.mbk .svc:focus-visible,.mbk .chipb:focus-visible{outline:2px solid var(--k-aqua);outline-offset:2px}
.mbk .svc b{font:400 1.15rem/1.2 var(--display,Georgia,serif);color:var(--k-ind)}
.mbk .svc span{font-size:.8rem;color:var(--k-soft);letter-spacing:.03em}
.mbk .svc[aria-pressed="true"]{border-color:var(--k-ind);box-shadow:0 0 0 1px var(--k-ind) inset;background:#faf8fd}
.mbk .picked{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:14px;background:rgba(91,75,136,.07)}
.mbk .linkb{all:unset;cursor:pointer;font-size:.8rem;letter-spacing:.12em;text-transform:uppercase;color:var(--k-ind);border-bottom:1px solid currentColor}
.mbk .days,.mbk .times{display:flex;flex-wrap:wrap;gap:8px}
.mbk .chipb{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 14px;border-radius:999px;border:1px solid var(--k-stone);background:#fff;font-size:.86rem;color:var(--k-ink);text-align:center}
.mbk .days .chipb{display:grid;gap:1px;padding:8px 14px;border-radius:14px;min-width:74px}
.mbk .days .chipb small{font-size:.7rem;color:var(--k-soft)}
.mbk .chipb:hover{border-color:var(--k-aqua)}
.mbk .chipb[aria-pressed="true"]{background:var(--k-lag);border-color:var(--k-lag);color:var(--k-cream)}
.mbk .chipb[aria-pressed="true"] small{color:var(--k-cream);opacity:.85}
.mbk .muted{color:var(--k-soft);font-size:.86rem;margin:0}
.mbk .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mbk label{display:grid;gap:6px;font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--k-soft)}
.mbk input,.mbk textarea,.mbk select{font:400 1rem var(--body,system-ui);letter-spacing:0;text-transform:none;color:var(--k-ink);padding:12px 14px;border:1px solid var(--k-stone);border-radius:12px;background:#fff;width:100%;box-sizing:border-box}
.mbk textarea{min-height:84px;resize:vertical}
.mbk .wide{grid-column:1/-1}
.mbk .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.mbk .go{all:unset;box-sizing:border-box;cursor:pointer;justify-self:start;padding:14px 28px;border-radius:999px;background:var(--k-ind);color:var(--k-cream);font:500 .8rem var(--body,system-ui);letter-spacing:.16em;text-transform:uppercase}
.mbk .go[disabled]{opacity:.55;cursor:default}
.mbk .err{color:#a33a3a;font-size:.9rem;margin:0}
.mbk .ok{display:grid;gap:10px;padding:22px;border-radius:18px;background:rgba(87,167,172,.1);border:1px solid rgba(87,167,172,.35)}
.mbk .ok h4{color:var(--k-lag)}
.mbk .ok .linkb{justify-self:start}
.mbk .ok p{margin:0}
.mbk .test{font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:#8a5a00;background:#fff4d6;border-radius:10px;padding:8px 12px;margin:0}
.mbk .spin{width:18px;height:18px;border-radius:50%;border:2px solid rgba(91,75,136,.2);border-top-color:var(--k-ind);animation:mbkspin 1s linear infinite;display:inline-block;vertical-align:-4px;margin-right:8px}
.mbk-mine{display:grid;gap:12px}
.mbk .mine-list{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.mbk .mine-list li{display:grid;gap:2px;background:#fff;border:1px solid var(--k-stone);border-left:4px solid var(--k-aqua);border-radius:14px;padding:12px 16px}
.mbk .mine-list .when{font:500 .74rem var(--body,system-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--k-lag)}
.mbk .mine-list b{font-weight:500;color:var(--k-ink)}
.mbk .small{font-size:.85rem}
.mbk .mine-list li.open{border-left-color:var(--k-ind)}
.mbk .mine-list .acts{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin-top:6px}
.mbk .mine-list .linkb.soft{color:var(--k-soft)}
.mbk .mine-list .ask{display:grid;gap:12px;margin-top:10px;padding-top:12px;border-top:1px solid var(--k-stone)}
.mbk .mine-list .ask p{margin:0}
.mbk .mine-list .lbl{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--k-soft)}
.mbk .go.danger{background:#9b3b3b}
.mbk-mine .ok{padding:14px 18px;gap:8px}
@keyframes mbkspin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.mbk .spin{animation:none}}
@media (max-width:560px){.mbk .grid2{grid-template-columns:1fr}.mbk .svcs{grid-template-columns:1fr}}`;
    document.head.appendChild(st);
  }

  // sample open times for previews
  function demoSlots(svc) {
    const out = [], base = new Date(today() + "T00:00:00Z"), len = (SERVICES.find((x) => x.id === svc) || { min: 60 }).min;
    for (let d = 3; d < 31; d++) {
      const day = new Date(base.getTime() + d * 864e5), wd = day.getUTCDay();
      const blocks = wd === 2 || wd === 3 || wd === 4 ? [[9, 15], [19, 20.5]] : wd === 0 ? [[15, 17]] : [];
      for (const [a, b] of blocks) for (let h = a; h + len / 60 <= b; h += 0.5) {
        if ((d * 7 + h * 3) % 5 === 0) continue; // a few already taken
        const s = new Date(day.getTime() + h * 3600e3), e = new Date(s.getTime() + len * 60e3);
        out.push({ start: s.toISOString().slice(0, 19), end: e.toISOString().slice(0, 19) });
      }
    }
    return out;
  }

  async function call(body, getToken) {
    let tok = null; try { tok = getToken ? await getToken() : null; } catch (e) {}
    const r = await fetch(FN, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + (tok || KEY) }, body: JSON.stringify(body) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || out.error) throw Object.assign(new Error(out.message || out.error || "error " + r.status), { code: out.error === "not_configured" ? "not_configured" : r.status });
    return out;
  }

  function mount(el, o) {
    o = Object.assign({ lang: "en", admin: false, demo: false, prefill: {}, people: null, service: null }, o || {});
    if (!o.service && !o.admin) { const q = Number(new URLSearchParams(location.search).get("service")); if (SERVICES.some((x) => x.id === q)) o.service = q; }
    css();
    const t = T[o.lang === "ru" ? "ru" : "en"], L = o.lang === "ru" ? "ru" : "en";
    const st = { svc: o.service || null, slots: null, day: null, slot: null, loading: false, error: "", sandbox: false, busy: false, done: null, who: "", notice: "", info: "", prepaid: false, f: Object.assign({ first: "", last: "", email: "", phone: "", note: "" }, o.prefill) };
    const name = (s) => (L === "ru" && s.ru) || s.name;
    const meta = (s) => `${s.min} ${t.min} · ${(L === "ru" && s.priceRu) || s.price}${s.note ? " · " + ((L === "ru" && s.noteRu) || s.note) : ""}`;
    el.classList.add("mbk");
    const PK = "mbk_pending", svcOf1 = (id) => SERVICES.find((x) => x.id === id);
    const needPay = (id) => { const s = svcOf1(id); return !!(s && s.pay) && !o.admin && !o.demo && !st.prepaid; };
    const qs = new URLSearchParams(location.search), paidBack = !o.admin && !o.demo && qs.get("paid") === "1";
    let pend = null;
    if (paidBack) {
      try { pend = JSON.parse(localStorage.getItem(PK) || "null"); } catch (x) {}
      if (pend && Date.now() - pend.t > 3 * 3600 * 1000) pend = null;
      try { qs.delete("paid"); history.replaceState(null, "", location.pathname + (qs.toString() ? "?" + qs : "") + location.hash); } catch (x) {}
    }
    function finish(r, start) {
      st.done = { start: (r.appointment && r.appointment.start) || start }; st.sandbox = !!r.sandbox || st.sandbox; st.prepaid = false; st.info = "";
      try { localStorage.removeItem(PK); } catch (x) {}
      if (o.onBooked) try { o.onBooked({ service: st.svc, start: st.done.start, email: st.f.email, name: `${st.f.first} ${st.f.last}` }); } catch (x) {}
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // back from Stripe: book the time chosen before paying, or let the client choose it now (already paid)
    async function resume() {
      st.prepaid = true;
      if (pend && svcOf1(pend.svc)) {
        st.svc = pend.svc; st.f = Object.assign(st.f, pend.f);
        el.innerHTML = `<p class="muted"><span class="spin"></span>${esc(t.paidBook)}</p>`;
        try { const r = await call({ action: "book", service: st.svc, start: pend.start, ...st.f, website: "" }, o.getToken); finish(r, pend.start); draw(); return; }
        catch (x) { st.info = x.code === 409 ? t.paidTaken : t.paidErr; await load(); return; }
      }
      st.info = t.paidChoose; if (!st.svc) st.svc = (SERVICES.find((x) => x.pay) || {}).id || null;
      if (st.svc) load(); else draw();
    }

    async function load() {
      st.loading = true; st.error = ""; st.slots = null; st.day = null; st.slot = null; draw();
      try {
        if (o.demo) { await new Promise((r) => setTimeout(r, 350)); st.slots = demoSlots(st.svc); }
        else {
          const r = await call({ action: "times", service: st.svc, from: today(), days: 28 }, o.getToken);
          if (r.sandbox && !o.admin) return fallback(); // test mode: only Mila sees Sandbox times
          st.slots = r.slots || []; st.sandbox = !!r.sandbox;
        }
      } catch (e) {
        if (!o.admin || e.code === "not_configured" || e.code === 404) return fallback(); // clients always get a way to book
        if (o.admin && /staff login|not_configured|api key|mindbody: error 5/i.test(e.message || "")) return adminOffline();
        st.error = e.message || t.err;
      }
      st.loading = false;
      const days = [...new Set((st.slots || []).map((s) => dayKey(s.start)))];
      st.day = days[0] || null; draw();
    }
    function fallback() {
      el.classList.remove("mbk");
      el.innerHTML = `<p class="small-note muted">${esc(t.fallback)}</p><div class="mindbody-widget" data-widget-type="Appointments" data-widget-id="${WIDGET_ID}"></div>`;
      if (!document.querySelector('script[src*="brandedweb.mindbodyonline.com/embed/widget.js"]')) { const sc = document.createElement("script"); sc.async = true; sc.src = "https://brandedweb.mindbodyonline.com/embed/widget.js"; document.body.appendChild(sc); }
    }

    function draw() {
      const svc = SERVICES.find((x) => x.id === st.svc);
      if (st.done) {
        el.innerHTML = `<div class="ok" role="status"><h4>${esc(t.doneH)} ✓</h4><p class="muted" style="font-size:1rem">${esc((o.admin ? t.doneAdmin : t.done)(name(svc || { name: "" }), whenLabel(st.done.start, L)))}</p>
          ${st.sandbox ? `<p class="test">${esc(t.sandbox)}</p>` : ""}<button class="linkb" type="button" data-k="again">${esc(t.again)}</button></div>`;
        return;
      }
      let h = (st.info ? `<div class="ok" role="status"><p>${esc(st.info)}</p></div>` : "") + (st.sandbox ? `<p class="test">${esc(t.sandbox)}</p>` : "");
      // 1 · session
      h += `<div class="step"><h4><span class="n">1</span>${esc(t.s1)}</h4>`;
      h += svc ? `<div class="picked"><span><b style="font:400 1.2rem var(--display,Georgia,serif);color:var(--k-ind)">${esc(name(svc))}</b> <span class="muted" style="display:inline">· ${esc(meta(svc))}</span></span><button class="linkb" type="button" data-k="resvc">${esc(t.change)}</button></div>`
        : `<div class="svcs">${SERVICES.map((s) => `<button class="svc" type="button" data-svc="${s.id}" aria-pressed="false"><b>${esc(name(s))}</b><span>${esc(meta(s))}</span></button>`).join("")}</div>`;
      h += `</div>`;
      // 2 · day and time
      h += `<div class="step${svc ? "" : " off"}"><h4><span class="n">2</span>${esc(t.s2)}</h4>`;
      if (svc) {
        if (st.loading) h += `<p class="muted"><span class="spin"></span>${esc(t.loading)}</p>`;
        else if (st.error) h += `<p class="err">${esc(st.error)}</p><button class="linkb" type="button" data-k="retry">↻</button>`;
        else if (!st.slots.length) h += `<p class="muted">${esc(t.none)}</p>`;
        else {
          const days = [...new Set(st.slots.map((s) => dayKey(s.start)))];
          if (st.notice) h += `<p class="err" role="alert">${esc(st.notice)}</p>`;
          h += `<div class="days" role="group">${days.map((d) => { const n = st.slots.filter((s) => dayKey(s.start) === d).length; return `<button class="chipb" type="button" data-day="${d}" aria-pressed="${d === st.day}">${esc(dayKeyLabel(d, L))}<small>${n} ${L === "ru" ? (n % 10 === 1 && n % 100 !== 11 ? "окно" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "окна" : "окон") : n === 1 ? "time" : "times"}</small></button>`; }).join("")}</div>`;
          h += `<div class="times" role="group">${st.slots.filter((s) => dayKey(s.start) === st.day).map((s) => `<button class="chipb" type="button" data-slot="${s.start}" aria-pressed="${!!st.slot && st.slot.start === s.start}">${esc(timeLabel(s.start, L))}</button>`).join("")}</div>`;
          h += `<p class="muted">${esc(t.tz(zoneName(L)))} ${esc(o.admin ? t.ruleAdmin : t.rule)}</p>`;
        }
      }
      h += `</div>`;
      // 3 · details
      h += `<div class="step${st.slot ? "" : " off"}"><h4><span class="n">3</span>${esc(o.admin ? t.s3a : t.s3)}</h4>`;
      if (st.slot) {
        h += `<div class="picked"><span><b>${esc(whenLabel(st.slot.start, L))}</b>${yourTime(st.slot.start, L) ? ` <span class="muted" style="display:inline">(${esc(t.yours)} ${esc(yourTime(st.slot.start, L))})</span>` : ""} <span class="muted" style="display:inline">· ${esc(name(svc))}</span></span></div><form class="grid2" novalidate>`;
        if (o.admin && o.people) h += `<label class="wide">${esc(t.who)}<select data-who><option value="">${esc(t.whoPick)}</option>${o.people.map((p, i) => `<option value="${i}" ${String(i) === st.who ? "selected" : ""}>${esc(p.name)} · ${esc(p.email)}</option>`).join("")}<option value="new" ${st.who === "new" ? "selected" : ""}>${esc(t.whoNew)}</option></select></label>`;
        const inp = (k, type, req, ac) => `<label>${esc(t[k])}<input name="${k}" type="${type}" value="${esc(st.f[k])}" ${req ? "required" : ""} autocomplete="${ac}"></label>`;
        h += inp("first", "text", 1, "given-name") + inp("last", "text", 1, "family-name") + inp("email", "email", 1, "email") + inp("phone", "tel", 0, "tel");
        h += `<label class="wide">${esc(t.note)}<textarea name="note" maxlength="1000">${esc(st.f.note)}</textarea></label>`;
        h += `<div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>`;
        h += `${st.error ? `<p class="err wide" role="alert">${esc(st.error)}</p>` : ""}<button class="go" type="submit" ${st.busy ? "disabled" : ""}>${esc(st.busy ? t.booking : needPay(st.svc) ? t.payGo(svc.payAmt || svc.price) : t.book)}</button>${needPay(st.svc) ? `<p class="muted wide" style="font-size:.88rem;margin:0">${esc(t.payNote)}</p>` : ""}</form>`;
      }
      h += `</div>`;
      el.innerHTML = h;
    }

    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || !el.contains(b)) return;
      if (b.dataset.svc) { st.svc = Number(b.dataset.svc); load(); return; }
      if (b.dataset.k === "resvc") { st.svc = null; st.slots = null; st.slot = null; st.error = ""; draw(); return; }
      if (b.dataset.k === "retry") { load(); return; }
      if (b.dataset.k === "again") { st.done = null; st.prepaid = false; st.info = ""; st.svc = o.service || null; st.slot = null; st.slots = null; draw(); return; }
      if (b.dataset.day) { st.day = b.dataset.day; st.slot = null; draw(); return; }
      if (b.dataset.slot) { st.notice = ""; st.slot = st.slots.find((s) => s.start === b.dataset.slot); st.error = ""; draw(); const f = el.querySelector('input[name="first"]'); if (f && !f.value) f.focus(); else { const g = el.querySelector(".go"); if (g) g.scrollIntoView({ behavior: "smooth", block: "center" }); } }
    });
    el.addEventListener("input", (e) => { const n = e.target.name; if (n && n in st.f) st.f[n] = e.target.value; });
    el.addEventListener("change", (e) => {
      if (!e.target.matches("[data-who]")) return;
      st.who = e.target.value; const p = o.people[Number(st.who)];
      if (p) { const parts = (p.name || "").trim().split(/\s+/); st.f.first = parts[0] || ""; st.f.last = parts.slice(1).join(" "); st.f.email = p.email || ""; st.f.phone = p.phone || ""; }
      else if (st.who === "new") st.f = { first: "", last: "", email: "", phone: "", note: st.f.note };
      draw();
    });
    el.addEventListener("submit", async (e) => {
      e.preventDefault(); if (st.busy) return;
      const f = e.target, hp = f.querySelector('input[name="website"]').value;
      ["first", "last", "email", "phone", "note"].forEach((k) => { const x = f.querySelector(`[name="${k}"]`); if (x) st.f[k] = x.value.trim(); });
      if (!st.f.first || !st.f.last || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.f.email)) { st.error = t.fill; draw(); return; }
      if (needPay(st.svc)) {
        try { localStorage.setItem(PK, JSON.stringify({ svc: st.svc, start: st.slot.start, f: st.f, t: Date.now() })); } catch (x) {}
        location.href = svcOf1(st.svc).pay + "?prefilled_email=" + encodeURIComponent(st.f.email) + "&client_reference_id=mbk_" + Date.now(); return;
      }
      st.busy = true; st.error = ""; draw();
      try {
        let r;
        if (o.demo) { await new Promise((x) => setTimeout(x, 600)); r = { ok: true, appointment: { start: st.slot.start } }; }
        else r = await call({ action: "book", service: st.svc, start: st.slot.start, ...st.f, website: hp }, o.getToken);
        finish(r, st.slot.start);
      } catch (x) {
        st.error = x.message || t.err;
        if (x.code === 409) { st.busy = false; st.notice = st.error; st.error = ""; await load(); return; }
      }
      st.busy = false; draw();
    });

    // Admin: until Mindbody approves the connection, say so plainly and point to the Mindbody appointment book
    function adminOffline() {
      el.classList.add("mbk");
      el.innerHTML = `<div class="ok" style="background:rgba(184,145,63,.1);border-color:rgba(184,145,63,.4)"><h4 style="color:#7a5f1f">Online booking isn't connected yet</h4>
        <p class="muted" style="font-size:.95rem">This form starts working when Mindbody approves the website connection (your API request is still in review). Until then, book clients in your Mindbody appointment book.</p>
        <a class="go" style="justify-self:start;text-decoration:none" href="https://clients.mindbodyonline.com/app/business/mainappointments/index" target="_blank" rel="noopener">Open Mindbody appointment book ↗</a></div>`;
    }
    if (!o.demo && o.admin) {
      el.innerHTML = `<p class="muted"><span class="spin"></span>${esc(t.loading)}</p>`;
      call({ action: "ping" }, o.getToken).then((r) => { if (r.sandbox) adminOffline(); else if (st.svc) load(); else draw(); }, () => adminOffline());
    } else if (!o.demo && !o.admin) {
      // Clients only see the new form once Mindbody is live; until then, the Mindbody widget straight away
      el.innerHTML = `<p class="muted"><span class="spin"></span>${esc(t.loading)}</p>`;
      call({ action: "ping" }).then((r) => { if (r.sandbox) fallback(); else if (paidBack) resume(); else if (st.svc) load(); else draw(); }, () => fallback());
    } else if (st.svc) load(); else draw();
    return { setService(id) { st.svc = id; load(); } };
  }

  // Serene Portal: the client's upcoming sessions (from Mindbody), with change time / cancel up to 24 hours before
  const MT = {
    en: { h: "Your upcoming sessions", load: "Loading your sessions…", none: "No upcoming sessions yet. You can book one below.", err: "Couldn't load your sessions right now. Please refresh the page a little later.",
      tz: (z) => `Times are shown in your time zone${z ? " (" + z + ")" : ""}.`, yours: "North Raleigh time:", note: "You can change the time or cancel up to 24 hours before a session. Closer to the time, please write to Mila.", min: "min", other: "Session",
      move: "Change time", cancel: "Cancel", late: "Less than 24 hours left: to change, please write to Mila.",
      cQ: "Cancel this session?", cYes: "Yes, cancel", keep: "Keep it", cBusy: "Cancelling…", cDone: (s, w) => `${s} on ${w} is cancelled. Mindbody will send you a confirmation by email.`,
      mH: "Choose a new day and time", mLoad: "Finding open times…", mNone: "No other open times in the next four weeks. Please write to Mila and she'll find a time.",
      mGo: (w) => `Move to ${w}`, mBusy: "Moving…", close: "Close", mDone: (s, w) => `${s} is moved to ${w}. Mindbody will send you a confirmation by email.`, ok: "OK" },
    ru: { h: "Ваши ближайшие сессии", load: "Загружаем ваши сессии…", none: "Пока нет запланированных сессий. Записаться можно ниже.", err: "Сейчас не получилось загрузить сессии. Обновите страницу чуть позже.",
      tz: (z) => `Время указано в вашем часовом поясе${z ? " (" + z + ")" : ""}.`, yours: "время в North Raleigh:", note: "Перенести или отменить сессию можно не позднее чем за 24 часа. Если времени осталось меньше, напишите Миле.", min: "мин", other: "Сессия",
      move: "Перенести", cancel: "Отменить", late: "До сессии меньше 24 часов: чтобы что-то изменить, напишите Миле.",
      cQ: "Отменить эту сессию?", cYes: "Да, отменить", keep: "Оставить", cBusy: "Отменяем…", cDone: (s, w) => `${s}, ${w} — отменено. Mindbody пришлёт подтверждение на почту.`,
      mH: "Выберите новый день и время", mLoad: "Ищем свободное время…", mNone: "В ближайшие четыре недели нет другого свободного времени. Напишите Миле, и она подберёт время.",
      mGo: (w) => `Перенести на ${w}`, mBusy: "Переносим…", close: "Закрыть", mDone: (s, w) => `${s} — перенесено на ${w}. Mindbody пришлёт подтверждение на почту.`, ok: "Хорошо" },
  };
  function mine(el, o) {
    o = o || {}; css(); el.classList.add("mbk", "mbk-mine");
    const L = o.lang === "ru" ? "ru" : "en", t = MT[L];
    const st = { list: null, error: "", open: null, mode: "", slots: null, day: null, slot: null, busy: false, msg: "", notice: "" };
    const svcOf = (a) => SERVICES.find((x) => x.id === Number(a.service));
    const nameOf = (a) => { const s = svcOf(a); return s ? (L === "ru" ? s.ru : s.name) : (a.name || t.other); };
    const demoMs = (s) => asDate(s).getTime() - asDate(new Date().toLocaleString("sv-SE", { timeZone: "America/New_York" }).replace(" ", "T")).getTime();

    async function load() {
      try {
        if (o.demo) {
          if (!st.list) {
            const d = (n, h) => new Date(new Date(today() + "T00:00:00Z").getTime() + n * 864e5 + h * 3600e3).toISOString().slice(0, 19);
            st.list = [{ id: "d1", service: 11, start: d(6, 10), end: d(6, 11) }, { id: "d2", service: 8, start: d(13, 15.5), end: d(13, 15 + 50 / 60) }];
          }
          st.list.forEach((a) => (a.canChange = demoMs(a.start) >= 24 * 3600e3));
        } else st.list = (await call({ action: "mine" }, o.getToken)).upcoming || [];
        st.error = "";
      } catch (x) { st.error = t.err; }
      draw();
    }

    function picker() {
      if (!st.slots) return `<p class="muted"><span class="spin"></span>${esc(t.mLoad)}</p>`;
      if (!st.slots.length) return `<p class="muted">${esc(t.mNone)}</p>`;
      const days = [...new Set(st.slots.map((s) => dayKey(s.start)))];
      let h = st.notice ? `<p class="err" role="alert">${esc(st.notice)}</p>` : "";
      h += `<div class="days" role="group">${days.map((d) => `<button class="chipb" type="button" data-day="${d}" aria-pressed="${d === st.day}">${esc(dayKeyLabel(d, L))}</button>`).join("")}</div>`;
      h += `<div class="times" role="group">${st.slots.filter((s) => dayKey(s.start) === st.day).map((s) => `<button class="chipb" type="button" data-slot="${s.start}" aria-pressed="${!!st.slot && st.slot === s.start}">${esc(timeLabel(s.start, L))}</button>`).join("")}</div>`;
      return h;
    }

    function row(a) {
      const s = svcOf(a), len = a.end ? Math.round((asDate(a.end) - asDate(a.start)) / 60000) : s ? s.min : 0, yt = yourTime(a.start, L);
      const isOpen = String(st.open) === String(a.id);
      let h = `<li${isOpen ? ' class="open"' : ""}><span class="when">${esc(whenLabel(a.start, L))}</span><span><b>${esc(nameOf(a))}</b>${len ? ` <span class="muted">· ${len} ${esc(t.min)}</span>` : ""}</span>${yt ? `<span class="muted small">${esc(t.yours)} ${esc(yt)}</span>` : ""}`;
      if (!isOpen) {
        h += a.canChange ? `<span class="acts"><button class="linkb" type="button" data-move="${esc(a.id)}">${esc(t.move)}</button><button class="linkb soft" type="button" data-cancel="${esc(a.id)}">${esc(t.cancel)}</button></span>`
          : `<span class="muted small">${esc(t.late)}</span>`;
      } else if (st.mode === "cancel") {
        h += `<div class="ask"><p>${esc(t.cQ)}</p>${st.error ? `<p class="err">${esc(st.error)}</p>` : ""}<span class="acts"><button class="go danger" type="button" data-k="docancel" ${st.busy ? "disabled" : ""}>${esc(st.busy ? t.cBusy : t.cYes)}</button><button class="linkb" type="button" data-k="close">${esc(t.keep)}</button></span></div>`;
      } else {
        h += `<div class="ask"><p class="lbl">${esc(t.mH)}</p>${picker()}${st.error ? `<p class="err">${esc(st.error)}</p>` : ""}<span class="acts">${st.slot ? `<button class="go" type="button" data-k="domove" ${st.busy ? "disabled" : ""}>${esc(st.busy ? t.mBusy : t.mGo(whenLabel(st.slot, L)))}</button>` : ""}<button class="linkb" type="button" data-k="close">${esc(t.close)}</button></span></div>`;
      }
      return h + `</li>`;
    }

    function draw() {
      let h = `<h4>${esc(t.h)}</h4>`;
      if (st.msg) h += `<div class="ok" role="status"><p>${esc(st.msg)}</p><button class="linkb" type="button" data-k="okmsg">${esc(t.ok)}</button></div>`;
      if (!st.list && !st.error) h += `<p class="muted"><span class="spin"></span>${esc(t.load)}</p>`;
      else if (!st.list) h += `<p class="muted">${esc(st.error)}</p>`;
      else if (!st.list.length) h += `<p class="muted">${esc(t.none)}</p>`;
      else h += `<ul class="mine-list">${st.list.map(row).join("")}</ul><p class="muted small">${esc(t.tz(zoneName(L)))} ${esc(t.note)}</p>`;
      el.innerHTML = h;
    }
    const close = () => { st.open = null; st.mode = ""; st.slots = null; st.slot = null; st.day = null; st.error = ""; st.notice = ""; st.busy = false; };

    async function openMove(id) {
      close(); st.open = id; st.mode = "move"; st.msg = ""; draw();
      try {
        if (o.demo) { await new Promise((r) => setTimeout(r, 300)); const a = st.list.find((x) => String(x.id) === String(id)); st.slots = demoSlots(Number(a.service)).filter((s) => s.start !== a.start); }
        else st.slots = (await call({ action: "movetimes", id }, o.getToken)).slots || [];
        st.day = st.slots.length ? dayKey(st.slots[0].start) : null;
      } catch (x) { st.slots = []; st.error = x.message || t.err; }
      if (String(st.open) === String(id)) draw();
    }

    el.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b || !el.contains(b) || st.busy) return;
      if (b.dataset.move) return openMove(b.dataset.move);
      if (b.dataset.cancel) { close(); st.open = b.dataset.cancel; st.mode = "cancel"; st.msg = ""; draw(); return; }
      if (b.dataset.day) { st.day = b.dataset.day; st.slot = null; draw(); return; }
      if (b.dataset.slot) { st.slot = b.dataset.slot; st.notice = ""; st.error = ""; draw(); return; }
      const k = b.dataset.k;
      if (k === "close") { close(); draw(); return; }
      if (k === "okmsg") { st.msg = ""; draw(); return; }
      const a = st.list.find((x) => String(x.id) === String(st.open)); if (!a) return;
      if (k === "docancel") {
        st.busy = true; st.error = ""; draw();
        try {
          if (o.demo) await new Promise((r) => setTimeout(r, 500)); else await call({ action: "cancel", id: a.id }, o.getToken);
          st.msg = t.cDone(nameOf(a), whenLabel(a.start, L)); st.list = st.list.filter((x) => x !== a); close();
          if (!o.demo) load(); else draw();
          if (o.onChange) try { o.onChange(); } catch (x) {}
        } catch (x) { st.busy = false; st.error = x.message || t.err; draw(); }
        return;
      }
      if (k === "domove" && st.slot) {
        st.busy = true; st.error = ""; draw();
        try {
          let start = st.slot, len = asDate(a.end || a.start) - asDate(a.start);
          if (o.demo) await new Promise((r) => setTimeout(r, 500));
          else { const r = await call({ action: "move", id: a.id, start }, o.getToken); start = (r.appointment && r.appointment.start) || start; }
          a.start = start; a.end = new Date(asDate(start).getTime() + len).toISOString().slice(0, 19);
          st.msg = t.mDone(nameOf(a), whenLabel(start, L)); close();
          st.list.sort((x, y) => x.start.localeCompare(y.start));
          if (!o.demo) load(); else draw();
          if (o.onChange) try { o.onChange(); } catch (x) {}
        } catch (x) {
          st.busy = false;
          if (x.code === 409 && /taken/i.test(x.message || "")) { const id = st.open; await openMove(id); st.notice = x.message; draw(); return; }
          st.error = x.message || t.err; draw();
        }
      }
    });
    draw(); load();
    return { reload: load };
  }

  window.MBBook = { mount, mine, SERVICES };
})();
