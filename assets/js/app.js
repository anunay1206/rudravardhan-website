/* =========================================================
   RNPL – shared site logic: layout, i18n, cart, rendering
   ========================================================= */
(function () {
  const CFG = window.RNPL_CONFIG;
  const PRODUCTS = window.RNPL_PRODUCTS;
  const I18N = window.RNPL_I18N;

  /* ---------- safe storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- language ---------- */
  let lang = store.get("rnpl_lang", "en");
  const t = (key) => (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  const pl = (p) => p[lang] || p.en; // localized product fields
  const money = (n) => CFG.currency + Number(n).toLocaleString("en-IN");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function applyI18n(root = document) {
    document.documentElement.lang = lang === "hi" ? "hi" : "en";
    root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll(".lang-switch button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
  }
  function setLang(l) {
    lang = l; store.set("rnpl_lang", l);
    applyI18n();
    document.dispatchEvent(new CustomEvent("rnpl:lang"));
    renderCartDrawer();
  }

  /* ---------- product art (SVG pack illustration) ---------- */
  function productArt(p, opts = {}) {
    const name = esc(pl(p).short);
    const uid = p.id + (opts.uid || "");
    const dots = Array.from({ length: 26 }, (_, i) => {
      const a = i * 2.39, r = 6 + (i % 7) * 4.2;
      return `<circle cx="${(222 + Math.cos(a) * r * 1.5).toFixed(1)}" cy="${(238 - Math.abs(Math.sin(a)) * r * 0.8).toFixed(1)}" r="${3 + (i % 3)}" fill="${p.spice}" opacity="${0.75 + (i % 3) * 0.1}"/>`;
    }).join("");
    return `<svg class="pack-art" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(pl(p).name)}">
      <defs>
        <linearGradient id="bg-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf7ec"/><stop offset="1" stop-color="#f1e8d2"/></linearGradient>
        <linearGradient id="pk-${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.color}"/><stop offset=".55" stop-color="${p.color}" stop-opacity=".88"/><stop offset="1" stop-color="${p.color}"/></linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#bg-${uid})"/>
      <circle cx="150" cy="150" r="118" fill="#fff" opacity=".55"/>
      <path d="M48 70c10-6 22 2 22 12s-14 10-22 4-6-12 0-16z" fill="#3f9a5c" opacity=".35"/>
      <path d="M250 60c-12-2-20 10-14 18s18 4 20-4-2-12-6-14z" fill="#3f9a5c" opacity=".3"/>
      <ellipse cx="140" cy="262" rx="78" ry="10" fill="#000" opacity=".08"/>
      <path d="M86 70h108l8 182c0 6-4 10-10 10H88c-6 0-10-4-10-10z" fill="url(#pk-${uid})"/>
      <rect x="86" y="62" width="108" height="14" rx="3" fill="${p.color}"/>
      <rect x="86" y="80" width="108" height="3" fill="#fff" opacity=".35"/>
      <circle cx="140" cy="69" r="3" fill="#fff" opacity=".6"/>
      <rect x="96" y="112" width="88" height="96" rx="8" fill="#fbf7ec"/>
      <path d="M140 120c7 4 10 11 7 18-3-1-7-5-8-10 0-3 0-6 1-8zm0 0c-7 4-10 11-7 18 3-1 7-5 8-10 0-3 0-6-1-8z" fill="#2f7d4a"/>
      <text x="140" y="152" text-anchor="middle" font-family="Georgia,serif" font-size="8" font-weight="700" fill="#1b4d2e" letter-spacing=".6" textLength="80" lengthAdjust="spacingAndGlyphs">RUDRAVARDHAN</text>
      <text x="140" y="162" text-anchor="middle" font-family="Georgia,serif" font-size="6.5" fill="#8a6d2b" letter-spacing="2">NATURALS</text>
      <line x1="108" y1="168" x2="172" y2="168" stroke="#c9a24a" stroke-width="1"/>
      <text x="140" y="186" text-anchor="middle" font-family="'Mukta',Arial,sans-serif" font-size="${name.length > 11 ? 11 : 14}" font-weight="700" fill="${p.color}">${name}</text>
      <text x="140" y="200" text-anchor="middle" font-family="Arial,sans-serif" font-size="7" fill="#6b6b5a" letter-spacing="1">100% NATURAL</text>
      <path d="M186 246c4-14 20-22 36-22s32 8 36 22z" fill="${p.spice}" opacity=".5"/>
      ${dots}
      <path d="M176 244h92c0 14-20 22-46 22s-46-8-46-22z" fill="#8a5a33"/>
      <path d="M176 244h92" stroke="#6e4527" stroke-width="2"/>
    </svg>`;
  }

  /* ---------- cart ---------- */
  const cart = {
    items() { return store.get("rnpl_cart", []); },
    save(items) { store.set("rnpl_cart", items); updateBadge(); renderCartDrawer(); document.dispatchEvent(new CustomEvent("rnpl:cart")); },
    add(id, w, qty = 1) {
      const items = this.items();
      const it = items.find((x) => x.id === id && x.w === w);
      if (it) it.qty = Math.min(99, it.qty + qty); else items.push({ id, w, qty });
      this.save(items);
    },
    setQty(id, w, qty) {
      let items = this.items();
      if (qty <= 0) items = items.filter((x) => !(x.id === id && x.w === w));
      else items.forEach((x) => { if (x.id === id && x.w === w) x.qty = Math.min(99, qty); });
      this.save(items);
    },
    clear() { this.save([]); store.set("rnpl_coupon", null); },
    lines() {
      return this.items().map((it) => {
        const p = PRODUCTS.find((x) => x.id === it.id);
        const v = p && p.variants.find((x) => x.w === it.w);
        return p && v ? { ...it, p, v, total: v.p * it.qty } : null;
      }).filter(Boolean);
    },
    count() { return this.items().reduce((s, x) => s + x.qty, 0); },
    totals() {
      const lines = this.lines();
      const subtotal = lines.reduce((s, l) => s + l.total, 0);
      const code = store.get("rnpl_coupon", null);
      const pct = code && CFG.coupons[code] ? CFG.coupons[code] : 0;
      const discount = Math.round(subtotal * pct / 100);
      const after = subtotal - discount;
      const shipping = subtotal === 0 ? 0 : after >= CFG.freeShippingAbove ? 0 : CFG.shippingFee;
      return { lines, subtotal, discount, code: pct ? code : null, pct, shipping, total: after + shipping };
    }
  };

  function updateBadge() {
    const n = cart.count();
    document.querySelectorAll(".cart-count").forEach((el) => { el.textContent = n; el.hidden = n === 0; });
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    let el = document.querySelector(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.innerHTML = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function addToCart(id, w, qty = 1, openDrawer = true) {
    cart.add(id, w, qty);
    const p = PRODUCTS.find((x) => x.id === id);
    toast(`✓ ${esc(pl(p).name)} (${esc(w)}) — ${t("btn.added")}`);
    if (openDrawer) openCart();
  }

  /* ---------- layout: header, footer, drawer ---------- */
  const NAV = [
    ["index.html", "nav.home"], ["shop.html", "nav.shop"], ["about.html", "nav.about"],
    ["quality.html", "nav.quality"], ["gallery.html", "nav.gallery"], ["contact.html", "nav.contact"]
  ];
  const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const ICON = {
    cart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20" r="1.4" fill="currentColor"/><circle cx="17" cy="20" r="1.4" fill="currentColor"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.2z"/></svg>'
  };

  function renderHeader() {
    const host = document.getElementById("site-header");
    if (!host) return;
    host.innerHTML = `
      <div class="topbar"><div class="container"><span data-i18n="top.offer"></span></div></div>
      <header class="header">
        <div class="container header-inner">
          <button class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false">${ICON.menu}</button>
          <a class="brand" href="index.html" aria-label="Rudravardhan Naturals Private Limited – home">
            <img src="assets/img/logo.svg?v=3" alt="" width="48" height="48">
            <span class="brand-text"><span>Rudravardhan Naturals</span><span>Private Limited</span></span>
          </a>
          <nav class="nav" aria-label="Main">
            <div class="nav-head"><span class="brand-text"><span>Rudravardhan Naturals</span><span>Private Limited</span></span>
              <button class="icon-btn nav-close" aria-label="Close menu">${ICON.close}</button></div>
            ${NAV.map(([href, key]) => `<a href="${href}" class="${page === href ? "active" : ""}" data-i18n="${key}"></a>`).join("")}
            <div class="lang-switch nav-lang"><button data-lang="en">English</button><button data-lang="hi">हिंदी</button></div>
          </nav>
          <div class="header-actions">
            <div class="lang-switch desk-lang" role="group" aria-label="Language"><button data-lang="en">EN</button><button data-lang="hi">हिं</button></div>
            <a class="icon-btn search-link" href="shop.html" aria-label="Search products">${ICON.search}</a>
            <button class="icon-btn cart-btn" aria-label="Open cart">${ICON.cart}<span class="cart-count" hidden>0</span></button>
          </div>
        </div>
      </header>
      <div class="overlay" hidden></div>
      <aside class="drawer" aria-label="Shopping cart" aria-hidden="true">
        <div class="drawer-head"><h3 data-i18n="cart.title"></h3><button class="icon-btn drawer-close" aria-label="Close cart">${ICON.close}</button></div>
        <div class="drawer-body"></div>
        <div class="drawer-foot"></div>
      </aside>`;

    const nav = host.querySelector(".nav"), overlay = host.querySelector(".overlay"), menuBtn = host.querySelector(".menu-btn");
    const openNav = () => { nav.classList.add("open"); overlay.hidden = false; menuBtn.setAttribute("aria-expanded", "true"); document.body.classList.add("no-scroll", "nav-open"); };
    const closeAll = () => { nav.classList.remove("open"); closeCart(); overlay.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); document.body.classList.remove("no-scroll", "nav-open"); };
    menuBtn.addEventListener("click", openNav);
    host.querySelector(".nav-close").addEventListener("click", closeAll);
    overlay.addEventListener("click", closeAll);
    host.querySelector(".cart-btn").addEventListener("click", openCart);
    host.querySelector(".drawer-close").addEventListener("click", closeAll);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
    host.querySelectorAll(".lang-switch button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
    window.addEventListener("scroll", () => host.querySelector(".header").classList.toggle("scrolled", window.scrollY > 10), { passive: true });
  }

  function openCart() {
    const d = document.querySelector(".drawer"); if (!d) return;
    renderCartDrawer();
    d.classList.add("open"); d.setAttribute("aria-hidden", "false");
    document.querySelector(".overlay").hidden = false; document.body.classList.add("no-scroll");
  }
  function closeCart() {
    const d = document.querySelector(".drawer"); if (!d) return;
    d.classList.remove("open"); d.setAttribute("aria-hidden", "true");
  }

  function lineHTML(l, compact) {
    return `<div class="cart-line" data-id="${l.id}" data-w="${esc(l.w)}">
      <a class="cart-thumb" href="product.html?id=${l.id}">${productArt(l.p, { uid: "-c" + l.w })}</a>
      <div class="cart-info">
        <a href="product.html?id=${l.id}" class="cart-name">${esc(pl(l.p).name)}</a>
        <div class="muted small">${esc(l.w)} • ${money(l.v.p)}</div>
        <div class="cart-row">
          <div class="qty"><button data-act="dec" aria-label="Decrease">−</button><span>${l.qty}</span><button data-act="inc" aria-label="Increase">+</button></div>
          ${compact ? "" : `<button class="link-btn" data-act="rm">${t("cart.remove")}</button>`}
        </div>
      </div>
      <div class="cart-price">${money(l.total)}${compact ? `<button class="link-btn small" data-act="rm" aria-label="${t("cart.remove")}">✕</button>` : ""}</div>
    </div>`;
  }
  function bindLines(root) {
    root.querySelectorAll(".cart-line").forEach((row) => {
      const id = row.dataset.id, w = row.dataset.w;
      row.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
        const it = cart.items().find((x) => x.id === id && x.w === w); if (!it) return;
        if (b.dataset.act === "inc") cart.setQty(id, w, it.qty + 1);
        if (b.dataset.act === "dec") cart.setQty(id, w, it.qty - 1);
        if (b.dataset.act === "rm") cart.setQty(id, w, 0);
      }));
    });
  }
  function freeHint(T) {
    const after = T.subtotal - T.discount;
    if (T.subtotal === 0 || after >= CFG.freeShippingAbove) return "";
    const pct = Math.min(100, Math.round(after / CFG.freeShippingAbove * 100));
    return `<div class="free-hint"><span>${t("cart.freehint").replace("{amt}", money(CFG.freeShippingAbove - after))}</span><div class="bar"><i style="width:${pct}%"></i></div></div>`;
  }

  function renderCartDrawer() {
    const body = document.querySelector(".drawer-body"), foot = document.querySelector(".drawer-foot");
    if (!body) return;
    const T = cart.totals();
    if (!T.lines.length) {
      body.innerHTML = `<div class="empty"><div class="empty-ico">${ICON.cart}</div><p>${t("cart.empty")}</p><a class="btn" href="shop.html">${t("cart.continue")}</a></div>`;
      foot.innerHTML = ""; return;
    }
    body.innerHTML = freeHint(T) + T.lines.map((l) => lineHTML(l, true)).join("");
    foot.innerHTML = `<div class="sum-row"><span>${t("cart.subtotal")}</span><strong>${money(T.subtotal)}</strong></div>
      ${T.discount ? `<div class="sum-row green"><span>${t("cart.discount")} (${T.code})</span><span>−${money(T.discount)}</span></div>` : ""}
      <a class="btn btn-block" href="checkout.html">${t("cart.checkout")}</a>
      <a class="btn btn-ghost btn-block" href="cart.html">${t("cart.view")}</a>`;
    bindLines(body);
  }

  function renderFooter() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    const year = new Date().getFullYear();
    host.innerHTML = `
      <footer class="footer">
        <div class="container footer-grid">
          <div>
            <a class="brand brand-light" href="index.html"><img src="assets/img/logo.svg?v=3" alt="" width="52" height="52"><span class="brand-text"><span>Rudravardhan Naturals</span><span>Private Limited</span></span></a>
            <p class="foot-tag" data-i18n="tagline"></p>
            <p data-i18n="foot.about"></p>
          </div>
          <div><h4 data-i18n="foot.links"></h4>
            ${NAV.map(([href, key]) => `<a href="${href}" data-i18n="${key}"></a>`).join("")}</div>
          <div><h4 data-i18n="foot.shop"></h4>
            ${window.RNPL_CATEGORIES.slice(1).map((c) => `<a href="shop.html?cat=${c.id}">${esc(c[lang] || c.en)}</a>`).join("")}
            <a href="cart.html" data-i18n="nav.cart"></a></div>
          <div><h4 data-i18n="foot.contact"></h4>
            <p class="small" style="margin:0 0 4px">👤 ${esc(CFG.contactPerson)}</p>
            <a href="tel:${CFG.phone.replace(/\s/g, "")}">📞 ${esc(CFG.phone)}</a>
            <a href="mailto:${CFG.email}">✉️ ${esc(CFG.email)}</a>
            <a href="https://wa.me/${CFG.whatsapp}" target="_blank" rel="noopener">💬 WhatsApp</a>
            <p class="small">📍 ${esc(CFG.address)}</p></div>
        </div>
        <div class="container foot-bottom"><span>© ${year} ${esc(CFG.company)}. <span data-i18n="foot.rights"></span></span><span>Quality • Purity • Trust</span></div>
      </footer>
      <a class="wa-float" href="https://wa.me/${CFG.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}<span data-i18n="wa.chat"></span></a>`;
  }

  /* ---------- product card ---------- */
  function stars(r) {
    const full = Math.round(r);
    return `<span class="stars" aria-label="${r} / 5">${"★".repeat(full)}${"☆".repeat(5 - full)}</span>`;
  }
  function cardHTML(p) {
    const v = p.variants[0], L = pl(p);
    const off = Math.round((1 - v.p / v.mrp) * 100);
    return `<article class="card" data-id="${p.id}">
      <a class="card-img" href="product.html?id=${p.id}">${productArt(p)}${p.bestseller ? `<span class="tag">★ Bestseller</span>` : ""}${off > 0 ? `<span class="tag tag-off">${off}% ${t("pd.off")}</span>` : ""}</a>
      <div class="card-body">
        <a href="product.html?id=${p.id}" class="card-title">${esc(L.name)}</a>
        <div class="card-rating">${stars(p.rating)} <span class="muted small">(${p.reviews})</span></div>
        <div class="variant-pills" role="radiogroup">${p.variants.map((x, i) => `<button class="pill ${i === 0 ? "active" : ""}" data-w="${esc(x.w)}" role="radio" aria-checked="${i === 0}">${esc(x.w)}</button>`).join("")}</div>
        <div class="card-foot">
          <div class="price"><strong>${money(v.p)}</strong> <s>${money(v.mrp)}</s></div>
          <button class="btn btn-sm add-btn">${t("btn.add")}</button>
        </div>
      </div>
    </article>`;
  }
  function bindCards(root) {
    root.querySelectorAll(".card").forEach((card) => {
      const p = PRODUCTS.find((x) => x.id === card.dataset.id);
      let w = p.variants[0].w;
      card.querySelectorAll(".pill").forEach((b) => b.addEventListener("click", () => {
        w = b.dataset.w;
        card.querySelectorAll(".pill").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-checked", x === b); });
        const v = p.variants.find((x) => x.w === w);
        card.querySelector(".price").innerHTML = `<strong>${money(v.p)}</strong> <s>${money(v.mrp)}</s>`;
      }));
      card.querySelector(".add-btn").addEventListener("click", () => addToCart(p.id, w));
    });
  }
  function renderGrid(el, list) {
    el.innerHTML = list.map(cardHTML).join("");
    bindCards(el);
  }

  /* ---------- reveal on scroll ---------- */
  function initReveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12 });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- public API ---------- */
  window.RNPL = { CFG, PRODUCTS, t, pl, money, esc, lang: () => lang, cart, productArt, cardHTML, renderGrid, bindCards, lineHTML, bindLines, freeHint, addToCart, toast, store, applyI18n, openCart, stars };

  document.addEventListener("DOMContentLoaded", () => {
    renderHeader(); renderFooter(); applyI18n(); updateBadge(); renderCartDrawer(); initReveal();
    document.addEventListener("rnpl:lang", () => { renderFooter(); applyI18n(); });
    window.addEventListener("storage", (e) => { if (e.key === "rnpl_cart") { updateBadge(); renderCartDrawer(); document.dispatchEvent(new CustomEvent("rnpl:cart")); } });
    document.dispatchEvent(new CustomEvent("rnpl:ready"));
  });
})();
