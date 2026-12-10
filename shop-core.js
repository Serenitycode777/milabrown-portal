/* Mila Brown · Shop (products added in the admin: Admin → Shop)
   Used on milabrown.pro/shop and in the Serene Portal.
   MBShop.mount(element, { lang, demo, hash, contact })
     lang: "en" | "ru"   demo: sample products, no database   hash: keep filters in the address (#cat=candles)   */
(function () {
  const SB = "https://sldavkemqnsruvgghnbm.supabase.co";
  const KEY = "sb_publishable_CqLtNh6mFW-VVRP0P23_jA_D-UUrkVr"; // public key, designed to be in web pages
  const CATS = [
    ["gift-cards", "Gift cards", "Подарочные сертификаты", '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/>'],
    ["books", "Books", "Книги", '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>'],
    ["candles", "Candles", "Свечи", '<path d="M8 10h8v11H8z"/><path d="M12 10V7"/><path d="M12 2.5c1.6 1.6 1.6 3.4 0 4.5-1.6-1.1-1.6-2.9 0-4.5z"/>'],
    ["essential-oils", "Essential oils", "Эфирные масла", '<path d="M10 3h4v3h-4z"/><path d="M9 6h6l1 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9z"/><path d="M8 13h8"/>'],
    ["sound-bowls", "Sound bowls", "Поющие чаши", '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 21h10"/><path d="M17 3l3 5"/>'],
    ["aroma-rollers", "Aroma rollers", "Аромароллеры", '<rect x="9" y="7" width="6" height="14" rx="2"/><circle cx="12" cy="4.5" r="2"/><path d="M9 12h6"/>'],
    ["meditation-sets", "Meditation sets", "Наборы для медитации", '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v5M5 14c2.5 0 4.5-1 7-1s4.5 1 7 1M4 19c3-2 5-2.5 8-2.5s5 .5 8 2.5"/>'],
  ];
  const TAG_ICON = '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>';
  const T = {
    en: {
      all: "All", search: "Search the shop…", sort: "Sort", sorts: [["featured", "Featured"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["name", "Name A–Z"]],
      price: "Price", prices: [["", "Any price"], ["0-50", "Under $50"], ["50-100", "$50–$100"], ["100-", "$100 and up"]],
      inStock: "In stock only", onSale: "On sale", results: (n) => `${n} ${n === 1 ? "product" : "products"}`, clear: "Clear filters",
      none: "Nothing matches these filters.", soon: "New products are on their way. Please check back soon.", loading: "Loading the shop…", err: "The shop didn't load. Please refresh the page.",
      buy: "Buy now", ask: "Ask Mila", sold: "Sold out", sale: "Sale", isNew: "New", featured: "Mila's pick", from: "from", details: "Details",
      share: "Copy link", copied: "Link copied", close: "Close", secure: "Secure payment. You'll get a receipt by email.", sample: "Sample product (preview only)",
      questions: "Questions about a product?", write: "Write to me", read: "Read online",
    },
    ru: {
      all: "Все", search: "Поиск по магазину…", sort: "Сортировка", sorts: [["featured", "Рекомендуемые"], ["new", "Новинки"], ["price-asc", "Сначала дешевле"], ["price-desc", "Сначала дороже"], ["name", "По названию"]],
      price: "Цена", prices: [["", "Любая цена"], ["0-50", "До $50"], ["50-100", "$50–$100"], ["100-", "От $100"]],
      inStock: "Только в наличии", onSale: "Со скидкой", results: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "товар" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "товара" : "товаров"}`, clear: "Сбросить фильтры",
      none: "Ничего не найдено.", soon: "Скоро здесь появятся новые товары.", loading: "Загружаем магазин…", err: "Магазин не загрузился. Обновите страницу.",
      buy: "Купить", ask: "Спросить Милу", sold: "Нет в наличии", sale: "Скидка", isNew: "Новинка", featured: "Выбор Милы", from: "от", details: "Подробнее",
      share: "Скопировать ссылку", copied: "Ссылка скопирована", close: "Закрыть", secure: "Безопасная оплата. Чек придёт на email.", sample: "Пример товара (только в превью)",
      questions: "Вопросы о товаре?", write: "Напишите мне", read: "Читать онлайн",
    },
  };
  const DEMO = [
    { id: "gift-100", category: "gift-cards", name: "Gift Card · $100", name_ru: "Подарочный сертификат · $100", price: 100, featured: true, in_stock: true, sort: 1, created_at: "2026-11-29",
      image_path: "https://milabrown.pro/gift-card.webp", buy_url: "https://buy.stripe.com/dRm5kD2H47Ii1BHcpV5Ne0g",
      description: "Give the gift of calm: a $100 gift card towards a private session with Mila.", description_ru: "Подарите спокойствие: сертификат на $100 для индивидуальной сессии с Милой." },
    { id: "serenity-world-book", category: "books", name: "Serenity World: Journey to Yourself", name_ru: "Serenity World: Путь к себе", price: 5, price_max: 21, featured: true, in_stock: true, sort: 2, created_at: "2026-12-09",
      image_path: "https://milabrown.pro/shop/serenitybook/pages/p-001.jpg", buy_url: "https://buy.stripe.com/6oUbJ10yW0fQ3JP0Hd5Ne0i", read_url: "https://milabrown.pro/shop/serenitybook/",
      description: "A holistic guide to 50 modalities & practices for body, mind and soul. Read the first 50 pages free online, then download the complete book in English and Russian. Pay what feels right, $5–$21.",
      description_ru: "Холистический путеводитель по 50 методикам и практикам для тела, ума и души. Первые 50 страниц — бесплатно онлайн, полную книгу на английском и русском можно скачать. Цена на ваше усмотрение: $5–$21." },
    { id: "s1", sample: true, category: "candles", name: "Sample: Lavender soy candle", price: 32, compare_at: 38, in_stock: true, created_at: "2026-11-28", description: "Sample product to show how the shop looks." },
    { id: "s2", sample: true, category: "essential-oils", name: "Sample: Calm blend oil, 10 ml", price: 24, in_stock: true, created_at: "2026-10-01", description: "Sample product to show how the shop looks." },
    { id: "s3", sample: true, category: "sound-bowls", name: "Sample: Tibetan singing bowl", price: 145, in_stock: false, created_at: "2026-09-01", description: "Sample product to show how the shop looks." },
    { id: "s4", sample: true, category: "aroma-rollers", name: "Sample: Sleep aroma roller", price: 18, in_stock: true, created_at: "2026-11-20", description: "Sample product to show how the shop looks." },
    { id: "s5", sample: true, category: "meditation-sets", name: "Sample: Morning meditation set", price: 68, featured: true, in_stock: true, created_at: "2026-08-01", description: "Sample product to show how the shop looks." },
  ];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const img = (p) => !p ? "" : /^(https?:|data:|blob:)/.test(p) ? p : SB + "/storage/v1/object/public/shop/" + String(p).split("/").map(encodeURIComponent).join("/");
  const money = (n, lang) => n == null || n === "" ? "" : "$" + (Number(n) % 1 ? Number(n).toFixed(2) : Number(n).toLocaleString(lang === "ru" ? "ru-RU" : "en-US"));
  const ico = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  const isNew = (p) => p.created_at && Date.now() - Date.parse(p.created_at) < 30 * 864e5;
  const onSale = (p) => p.compare_at && Number(p.compare_at) > Number(p.price);

  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement("style");
    s.textContent = `
.mbs{--i:var(--indigo,#5b4b88);--l:var(--lagoon,#336575);--a:var(--aqua,#57a7ac);--m:var(--mauve,#ab9fa7);--st:var(--stone,#d8d7d9);--cr:var(--cream,#faf2dd);--ink:#2e2840;--soft:#5f5870;--g:#c9a24a;font-family:var(--body,"Jost",system-ui,sans-serif);color:var(--ink)}
.mbs *{box-sizing:border-box}
.mbs-catwrap{position:relative;margin-bottom:4px}
.mbs-cats{display:flex;flex-wrap:wrap;gap:10px;padding:4px 2px 12px}
.mbs-arr{display:none}
@media (max-width:700px){
  .mbs-cats{flex-wrap:nowrap;overflow-x:auto;scroll-behavior:smooth;scrollbar-width:none;padding:4px 2px 12px}
  .mbs-cats::-webkit-scrollbar{display:none}
  .mbs-arr{display:grid;place-items:center;position:absolute;top:4px;width:44px;height:44px;border:0;cursor:pointer;z-index:2;color:var(--i);padding:0}
  .mbs-arr svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;background:#fff;border-radius:50%;padding:4px;box-sizing:content-box;box-shadow:0 4px 12px -4px rgba(46,40,64,.35)}
  .mbs-arr.l{left:-6px;background:linear-gradient(90deg,var(--bg,#f1eef0) 55%,rgba(241,238,240,0))}
  .mbs-arr.r{right:-6px;background:linear-gradient(270deg,var(--bg,#f1eef0) 55%,rgba(241,238,240,0))}
  .mbs-arr[hidden]{display:none}
}
.mbs-cat{flex:none;display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:1px solid var(--st);background:#fff;color:var(--soft);font:500 .78rem var(--body,"Jost",sans-serif);letter-spacing:.08em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
.mbs-cat svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.mbs-cat b{font-weight:500;opacity:.6}
.mbs-cat[aria-pressed="true"]{background:var(--i);border-color:var(--i);color:var(--cr)}
.mbs-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:4px 0 18px}
.mbs-bar input[type=search],.mbs-bar select{font:inherit;font-size:.95rem;padding:10px 16px;border-radius:999px;border:1px solid var(--st);background:#fff;color:var(--ink)}
.mbs .mbs-bar input[type=search]{flex:1 1 220px;min-width:0;width:auto;border-radius:999px;padding:10px 16px;font-size:.95rem}
.mbs .mbs-bar select{width:auto;flex:none;border-radius:999px;padding:10px 40px 10px 16px;font-size:.95rem;-webkit-appearance:none;appearance:none;cursor:pointer;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235b4b88' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center/16px}
.mbs .mbs-check{display:flex;align-items:center;gap:7px;font:300 .9rem var(--body,"Jost",sans-serif);letter-spacing:0;text-transform:none;color:var(--soft);cursor:pointer;white-space:nowrap;margin:0}
.mbs .mbs-check input{width:17px;height:17px;accent-color:var(--i);padding:0;flex:none}
@media (max-width:560px){.mbs .mbs-bar select{flex:1 1 40%}}
.mbs-count{font-size:.85rem;color:var(--soft);margin:0 0 14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.mbs-link{all:unset;cursor:pointer;color:var(--i);text-decoration:underline;font-size:.85rem}
.mbs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:20px}
.mbs-card{all:unset;box-sizing:border-box;display:flex;flex-direction:column;background:#fff;border:1px solid rgba(171,159,167,.35);border-radius:22px;overflow:hidden;cursor:pointer;transition:transform .3s,box-shadow .3s;box-shadow:0 14px 34px -26px rgba(46,40,64,.5)}
.mbs-card:hover,.mbs-card:focus-visible{transform:translateY(-3px);box-shadow:0 22px 44px -26px rgba(46,40,64,.6)}
.mbs-card:focus-visible{outline:2px solid var(--i);outline-offset:3px}
.mbs-pic{position:relative;aspect-ratio:4/3;background:linear-gradient(150deg,#efe9f2,#e3eef0);display:grid;place-items:center;overflow:hidden}
.mbs-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.mbs-pic img.bg{object-fit:cover;filter:blur(16px) saturate(1.15);transform:scale(1.2);opacity:.6}
.mbs-pic .mbs-badges{z-index:1}
.mbs-pic.book{background:radial-gradient(ellipse at 50% 30%,#3d2a6b,#1d3f52)}
.mbs-pic.book img.bg{display:none}
.mbs-pic.book img{object-fit:contain;padding:14px;filter:drop-shadow(0 8px 18px rgba(0,0,0,.35))}
.mbs-pic svg{width:46px;height:46px;fill:none;stroke:var(--m);stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}
.mbs-badges{position:absolute;top:10px;left:10px;display:flex;gap:6px;flex-wrap:wrap}
.mbs-b{font:500 .66rem var(--body,"Jost",sans-serif);letter-spacing:.12em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:rgba(255,255,255,.92);color:var(--i)}
.mbs-b.mbs-sl{background:#a33a3a;color:#fff}.mbs-b.mbs-so{background:#2e2840;color:#fff}.mbs-b.mbs-pk{background:linear-gradient(120deg,#f0d999,#d9b56a);color:#3f3266}.mbs-b.mbs-sm{background:#fff3cd;color:#6b5320}
.mbs-body{padding:16px 18px 18px;display:flex;flex-direction:column;gap:6px;flex:1}
.mbs-cat-l{font-size:.68rem;letter-spacing:.16em;text-transform:uppercase;color:var(--l)}
.mbs-name{font-family:var(--display,"Cormorant Garamond",Georgia,serif);font-size:1.35rem;line-height:1.15;color:var(--i);margin:0}
.mbs-price{margin-top:auto;padding-top:8px;display:flex;align-items:baseline;gap:8px;font-family:var(--display,"Cormorant Garamond",Georgia,serif);font-size:1.6rem;color:var(--ink);font-variant-numeric:lining-nums}
.mbs-price s{font-size:1.05rem;color:var(--m)}
.mbs-empty{padding:40px 20px;text-align:center;color:var(--soft);background:#fff;border-radius:22px;border:1px dashed var(--st)}
.mbs-dlg{border:0;border-radius:26px;padding:0;max-width:880px;width:calc(100% - 32px);box-shadow:0 40px 90px -30px rgba(36,29,64,.6)}
.mbs-dlg::backdrop{background:rgba(36,29,64,.45);backdrop-filter:blur(3px)}
.mbs-d{display:grid;grid-template-columns:1.05fr 1fr}
.mbs-d .mbs-pic{aspect-ratio:auto;min-height:320px}
.mbs-dt{padding:28px 28px 26px;display:flex;flex-direction:column;gap:12px}
.mbs-dt .mbs-name{font-size:2rem}
.mbs-dt p{margin:0;color:var(--soft);line-height:1.6;white-space:pre-line}
.mbs-dt .mbs-price{margin-top:4px;padding:0;font-size:2.2rem}
.mbs-x{position:absolute;top:12px;right:12px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.92);cursor:pointer;font-size:1.1rem;color:var(--ink);z-index:2}
.mbs-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font:500 .8rem var(--body,"Jost",sans-serif);letter-spacing:.16em;text-transform:uppercase;text-decoration:none;padding:15px 26px;border-radius:999px;border:1px solid var(--i);background:var(--i);color:var(--cr);cursor:pointer}
.mbs-btn:hover{background:var(--l);border-color:var(--l)}
.mbs-btn.ghost{background:transparent;color:var(--i)}
.mbs-btn.ghost:hover{background:var(--i);color:var(--cr)}
.mbs-btn[aria-disabled="true"]{opacity:.45;pointer-events:none}
.mbs-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}
.mbs-small{font-size:.82rem!important}
.mbs-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#241d40;color:#faf2dd;padding:12px 20px;border-radius:999px;font-size:.9rem;z-index:99}
@media (max-width:700px){.mbs-d{grid-template-columns:1fr}.mbs-d .mbs-pic{min-height:220px}.mbs-dt{padding:22px}.mbs-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.mbs-body{padding:12px 13px 14px}.mbs-name{font-size:1.12rem}.mbs-price{font-size:1.3rem}}
@media (max-width:360px){.mbs-grid{grid-template-columns:1fr}}`;
    document.head.appendChild(s);
  }

  async function load(o) {
    if (o.demo) return DEMO.map((p) => Object.assign({}, p));
    const r = await fetch(SB + "/rest/v1/products?select=*&published=eq.true&order=sort.asc.nullslast,created_at.desc", { headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
    if (!r.ok) throw new Error("load " + r.status);
    // categories Mila added in the admin (table shop_categories); a missing table is simply ignored
    try {
      const c = await fetch(SB + "/rest/v1/shop_categories?select=*&order=sort.asc.nullslast,created_at.asc", { headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
      if (c.ok) (await c.json()).forEach((x) => { if (x.slug && !CATS.some((k) => k[0] === x.slug)) CATS.push([x.slug, x.name, x.name_ru || x.name, TAG_ICON]); });
    } catch (e) { /* ignore */ }
    return r.json();
  }

  function mount(root, opts) {
    const o = Object.assign({ lang: "en", demo: false, hash: false, contact: "https://milabrown.pro/#contact" }, opts || {});
    const L = o.lang === "ru" ? "ru" : "en", t = T[L];
    const S = { cat: "", q: "", sort: "featured", price: "", stock: false, sale: false };
    let items = null, err = false;
    css();
    root.classList.add("mbs");
    const nm = (p) => (L === "ru" && p.name_ru) || p.name || p.name_ru || "";
    const ds = (p) => (L === "ru" && p.description_ru) || p.description || p.description_ru || "";
    const catOf = (id) => CATS.find((c) => c[0] === id);
    const catName = (id) => { const c = catOf(id); return c ? (L === "ru" ? c[2] : c[1]) : ""; };

    // filters live in the address (#cat=candles&sort=price-asc), so a filtered view can be shared
    const readHash = () => {
      if (!o.hash) return null;
      const h = new URLSearchParams(location.hash.slice(1));
      S.cat = h.get("cat") || ""; S.q = h.get("q") || ""; S.sort = h.get("sort") || "featured"; S.price = h.get("price") || "";
      S.stock = h.get("stock") === "1"; S.sale = h.get("sale") === "1";
      return h.get("p");
    };
    const writeHash = (p) => {
      if (!o.hash) return;
      const h = new URLSearchParams();
      if (S.cat) h.set("cat", S.cat); if (S.q) h.set("q", S.q); if (S.sort !== "featured") h.set("sort", S.sort); if (S.price) h.set("price", S.price);
      if (S.stock) h.set("stock", "1"); if (S.sale) h.set("sale", "1"); if (p) h.set("p", p);
      const s = h.toString(); history.replaceState(null, "", s ? "#" + s : location.pathname + location.search);
    };

    function list() {
      const q = S.q.trim().toLowerCase();
      const [lo, hi] = S.price ? S.price.split("-").map((x) => (x === "" ? null : Number(x))) : [null, null];
      let r = items.filter((p) => (!S.cat || p.category === S.cat) && (!S.stock || p.in_stock !== false) && (!S.sale || onSale(p)) &&
        (lo == null || Number(p.price) >= lo) && (hi == null || Number(p.price) < hi) &&
        (!q || [p.name, p.name_ru, p.description, p.description_ru, p.tags, catName(p.category)].join(" ").toLowerCase().includes(q)));
      const by = {
        featured: (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.in_stock === false) - (b.in_stock === false) || (a.sort ?? 999) - (b.sort ?? 999),
        new: (a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")),
        "price-asc": (a, b) => Number(a.price) - Number(b.price), "price-desc": (a, b) => Number(b.price) - Number(a.price),
        name: (a, b) => nm(a).localeCompare(nm(b)),
      };
      return r.slice().sort(by[S.sort] || by.featured);
    }
    const badges = (p) => `${p.sample ? `<span class="mbs-b mbs-sm">${esc(L === "ru" ? "Пример" : "Sample")}</span>` : ""}${p.in_stock === false ? `<span class="mbs-b mbs-so">${t.sold}</span>` : ""}${onSale(p) ? `<span class="mbs-b mbs-sl">${t.sale}</span>` : ""}${p.featured ? `<span class="mbs-b mbs-pk">${t.featured}</span>` : ""}${isNew(p) && !p.featured ? `<span class="mbs-b">${t.isNew}</span>` : ""}`;
    const pic = (p) => `<div class="mbs-pic${p.category === "books" ? " book" : ""}">${p.image_path ? `<img class="bg" src="${esc(img(p.image_path))}" alt="" aria-hidden="true" loading="lazy"><img src="${esc(img(p.image_path))}" alt="${esc(nm(p))}" loading="lazy">` : ico((catOf(p.category) || CATS[0])[3])}<div class="mbs-badges">${badges(p)}</div></div>`;
    const range = (p) => money(p.price, L) + (Number(p.price_max) > Number(p.price) ? "–" + money(p.price_max, L) : "");
    const price = (p) => `<div class="mbs-price">${range(p)}${onSale(p) ? ` <s>${money(p.compare_at, L)}</s>` : ""}</div>`;

    function draw() {
      if (err) { root.innerHTML = `<div class="mbs-empty">${t.err}</div>`; return; }
      if (!items) { root.innerHTML = `<div class="mbs-empty">${t.loading}</div>`; return; }
      const n = (c) => items.filter((p) => !c || p.category === c).length;
      const rows = list(), active = S.cat || S.q || S.price || S.stock || S.sale;
      const oldCats = root.querySelector(".mbs-cats"), keep = oldCats ? oldCats.scrollLeft : 0;
      const q = root.querySelector(".mbs-bar input[type=search]"), hadFocus = q && document.activeElement === q, pos = q && q.selectionStart;
      root.innerHTML = `
        <div class="mbs-catwrap"><button type="button" class="mbs-arr l" data-arr="-1" aria-label="${L === "ru" ? "Назад" : "Scroll left"}" hidden>${ico('<path d="M15 5l-7 7 7 7"/>')}</button>
        <div class="mbs-cats" role="group" aria-label="${esc(L === "ru" ? "Категории" : "Categories")}">
          <button type="button" class="mbs-cat" data-cat="" aria-pressed="${!S.cat}">${t.all} <b>${n("")}</b></button>
          ${CATS.map((c) => `<button type="button" class="mbs-cat" data-cat="${c[0]}" aria-pressed="${S.cat === c[0]}">${ico(c[3])}${L === "ru" ? c[2] : c[1]} <b>${n(c[0])}</b></button>`).join("")}
        </div><button type="button" class="mbs-arr r" data-arr="1" aria-label="${L === "ru" ? "Вперёд" : "Scroll right"}" hidden>${ico('<path d="M9 5l7 7-7 7"/>')}</button></div>
        <div class="mbs-bar">
          <input type="search" value="${esc(S.q)}" placeholder="${t.search}" aria-label="${t.search}">
          <select data-f="sort" aria-label="${t.sort}">${t.sorts.map(([v, l]) => `<option value="${v}" ${S.sort === v ? "selected" : ""}>${l}</option>`).join("")}</select>
          <select data-f="price" aria-label="${t.price}">${t.prices.map(([v, l]) => `<option value="${v}" ${S.price === v ? "selected" : ""}>${l}</option>`).join("")}</select>
          <label class="mbs-check"><input type="checkbox" data-f="stock" ${S.stock ? "checked" : ""}> ${t.inStock}</label>
          <label class="mbs-check"><input type="checkbox" data-f="sale" ${S.sale ? "checked" : ""}> ${t.onSale}</label>
        </div>
        <p class="mbs-count" aria-live="polite">${t.results(rows.length)}${active ? ` <button type="button" class="mbs-link" data-clear>${t.clear}</button>` : ""}</p>
        ${rows.length ? `<div class="mbs-grid">${rows.map((p) => `<button type="button" class="mbs-card" data-p="${esc(p.id)}" aria-label="${esc(nm(p))}, ${range(p)}">${pic(p)}<div class="mbs-body"><span class="mbs-cat-l">${esc(catName(p.category))}</span><h3 class="mbs-name">${esc(nm(p))}</h3>${price(p)}</div></button>`).join("")}</div>`
          : `<div class="mbs-empty">${items.length && active ? t.none : t.soon}</div>`}`;
      if (hadFocus) { const i = root.querySelector(".mbs-bar input[type=search]"); i.focus(); i.setSelectionRange(pos, pos); }
      const cats = root.querySelector(".mbs-cats");
      if (cats) { cats.style.scrollBehavior = "auto"; cats.scrollLeft = keep; cats.style.scrollBehavior = ""; const on = cats.querySelector('[aria-pressed="true"]'); if (on && (on.offsetLeft < cats.scrollLeft || on.offsetLeft + on.offsetWidth > cats.scrollLeft + cats.clientWidth)) cats.scrollLeft = on.offsetLeft - 40; }
      arrows();
    }
    // arrows on phones: show when there is more to the left or right
    function arrows() {
      const c = root.querySelector(".mbs-cats"); if (!c) return;
      const l = root.querySelector(".mbs-arr.l"), r = root.querySelector(".mbs-arr.r"), max = c.scrollWidth - c.clientWidth;
      if (l) l.hidden = c.scrollLeft <= 4; if (r) r.hidden = c.scrollLeft >= max - 4;
    }
    root.addEventListener("scroll", (e) => { if (e.target.classList && e.target.classList.contains("mbs-cats")) arrows(); }, true);
    window.addEventListener("resize", arrows);

    let dlg = null;
    function open(id) {
      const p = items && items.find((x) => String(x.id) === String(id)); if (!p) return;
      if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "mbs-dlg mbs"; document.body.appendChild(dlg); dlg.addEventListener("close", () => writeHash()); dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-x]")) dlg.close(); if (e.target.closest("[data-copy]")) copy(p); }); }
      const can = p.buy_url && p.in_stock !== false;
      dlg.innerHTML = `<button class="mbs-x" type="button" data-x aria-label="${t.close}">✕</button><div class="mbs-d">${pic(p)}<div class="mbs-dt">
        <span class="mbs-cat-l">${esc(catName(p.category))}</span><h3 class="mbs-name">${esc(nm(p))}</h3>${price(p)}
        ${ds(p) ? `<p>${esc(ds(p))}</p>` : ""}${p.sample ? `<p class="mbs-small">${t.sample}</p>` : ""}
        <div class="mbs-acts">${can ? `<a class="mbs-btn" href="${esc(p.buy_url)}" target="_blank" rel="noopener">${t.buy}</a>` : p.in_stock === false ? `<span class="mbs-btn" aria-disabled="true">${t.sold}</span>` : `<a class="mbs-btn" href="${esc(o.contact)}">${t.ask}</a>`}
          ${/^https:\/\//i.test(p.read_url || "") ? `<a class="mbs-btn ghost" href="${esc(p.read_url)}${L === "ru" ? "?lang=ru" : ""}">${t.read}</a>` : ""}<button class="mbs-btn ghost" type="button" data-copy>${t.share}</button></div>
        ${can ? `<p class="mbs-small">${t.secure}</p>` : ""}<p class="mbs-small">${t.questions} <a href="${esc(o.contact)}" style="color:var(--i)">${t.write}</a>.</p></div></div>`;
      writeHash(p.id);
      if (!dlg.open) dlg.showModal();
    }
    function copy(p) {
      const u = "https://milabrown.pro/shop/" + (L === "ru" ? "?lang=ru" : "") + "#p=" + encodeURIComponent(p.id);
      const done = () => { const d = document.createElement("div"); d.className = "mbs-toast"; d.textContent = t.copied; document.body.appendChild(d); setTimeout(() => d.remove(), 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, () => prompt(t.share, u)); else prompt(t.share, u);
    }

    root.addEventListener("click", (e) => {
      const a = e.target.closest("[data-arr]"); if (a) { const c = root.querySelector(".mbs-cats"); c.scrollBy({ left: Number(a.dataset.arr) * c.clientWidth * 0.7, behavior: "smooth" }); return; }
      const c = e.target.closest("[data-cat]"); if (c) { S.cat = c.dataset.cat; writeHash(); draw(); return; }
      if (e.target.closest("[data-clear]")) { Object.assign(S, { cat: "", q: "", price: "", stock: false, sale: false }); writeHash(); draw(); return; }
      const p = e.target.closest("[data-p]"); if (p) open(p.dataset.p);
    });
    root.addEventListener("input", (e) => { if (e.target.type === "search") { S.q = e.target.value; writeHash(); draw(); } });
    root.addEventListener("change", (e) => {
      const f = e.target.dataset.f; if (!f) return;
      if (f === "stock" || f === "sale") S[f] = e.target.checked; else S[f] = e.target.value;
      writeHash(); draw();
    });
    if (o.hash) window.addEventListener("hashchange", () => { const p = readHash(); draw(); if (p) open(p); });

    const want = readHash();
    draw();
    load(o).then((r) => { items = r || []; draw(); if (want) open(want); }).catch(() => { err = true; draw(); });
    return { reload: () => load(o).then((r) => { items = r || []; draw(); }) };
  }
  window.MBShop = { mount, CATS };
})();
