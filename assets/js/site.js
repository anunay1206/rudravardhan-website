/* RNPL site behaviour: language, menu, cart, wishlist, order requests, forms.
   Everything is stored only in the visitor's own browser. */
(function () {
  "use strict";
  var CFG = window.RNPL_CONFIG, P = window.RNPL_PRODUCTS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mem = {};
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("rnpl2_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem("rnpl2_" + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { delete mem[k]; try { localStorage.removeItem("rnpl2_" + k); } catch (e) {} }
  };
  // Remove data left behind by the first version of the site.
  ["cart", "coupon", "orders", "enquiries", "subscribers", "checkout_draft", "lang"].forEach(function (k) { try { localStorage.removeItem("rnpl_" + k); } catch (e) {} });

  var lang = store.get("lang", "en");
  var L = function (en, hi) { return lang === "hi" ? hi : en; };
  var pl = function (o) { return o[lang] || o.en; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var money = function (n) { return "₹" + Number(n).toLocaleString("en-IN"); };
  var find = function (id) { return P.filter(function (p) { return p.id === id; })[0]; };
  var sizeName = function (w) { return w || L("Pack size on enquiry", "पैक साइज़ पूछताछ पर"); };
  var priceName = function (n) { return n == null ? L("Price on enquiry", "कीमत पूछताछ पर") : money(n); };
  var later = function () { return L("Confirmed by RNPL", "RNPL द्वारा पुष्टि होगी"); };
  var wa = function (t) { return "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(t); };
  var mail = function (s, t) { return "mailto:" + CFG.email + "?subject=" + encodeURIComponent(s) + "&body=" + encodeURIComponent(t); };
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3.4A4.8 4.8 0 0 1 21 11c-2 4.6-9 9-9 9z"/></svg>';
  var link = function (href, text, cls, out) { return '<a class="' + cls + '" href="' + esc(href) + '"' + (out ? ' target="_blank" rel="noopener"' : "") + ">" + text + "</a>"; };

  /* ---- language ---- */
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-hi]").forEach(function (el) {
      if (el._en === undefined) el._en = el.innerHTML;
      el.innerHTML = lang === "hi" ? el.getAttribute("data-hi") : el._en;
    });
    $$("[data-hi-ph]").forEach(function (el) {
      if (el._ph === undefined) el._ph = el.placeholder;
      el.placeholder = lang === "hi" ? el.getAttribute("data-hi-ph") : el._ph;
    });
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); });
    render();
  }

  var timer;
  function toast(msg) {
    var el = $(".toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(timer); timer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* ---- cart ---- */
  function lines() {
    return store.get("cart", []).map(function (i) {
      var p = find(i.id), s = p && p.sizes.filter(function (x) { return x.w === i.w; })[0];
      return s ? { id: i.id, w: i.w, qty: i.qty, p: p, price: s.price } : null;
    }).filter(Boolean);
  }
  function saveCart(c) { store.set("cart", c); render(); }
  function setQty(id, w, q) {
    var c = store.get("cart", []).filter(function (x) { return q > 0 || x.id !== id || x.w !== w; });
    c.forEach(function (x) { if (x.id === id && x.w === w) x.qty = Math.min(99, q); });
    saveCart(c);
  }
  function add(id, w, q) {
    var c = store.get("cart", []), it = c.filter(function (x) { return x.id === id && x.w === w; })[0];
    if (it) it.qty = Math.min(99, it.qty + q); else c.push({ id: id, w: w, qty: q });
    saveCart(c);
  }
  // A total is shown only when every item has an approved price.
  function total(ls) { return ls.length && ls.every(function (l) { return l.price != null; }) ? ls.reduce(function (s, l) { return s + l.price * l.qty; }, 0) : null; }

  function qtyHTML(attr, q) {
    return '<span class="qty"><button ' + attr + '="-1" aria-label="' + L("Decrease quantity", "मात्रा घटाएं") + '">−</button><b>' + q + "</b><button " + attr + '="1" aria-label="' + L("Increase quantity", "मात्रा बढ़ाएं") + '">+</button></span>';
  }
  function lineHTML(l) {
    var href = "product-" + l.id + ".html";
    return '<div class="line" data-id="' + l.id + '" data-w="' + esc(l.w) + '"><a class="thumb" href="' + href + '" tabindex="-1" aria-hidden="true"><img src="' + l.p.img + '" alt=""></a><div>' + link(href, esc(pl(l.p.name)), "line-name") +
      "<small>" + esc(sizeName(l.w)) + " · " + esc(priceName(l.price)) + '</small><div class="line-row">' + qtyHTML("data-q", l.qty) + '<button class="text-btn" data-q="x">' + L("Remove", "हटाएं") + "</button></div></div>" + (l.price != null ? "<strong>" + money(l.price * l.qty) + "</strong>" : "") + "</div>";
  }
  function emptyCart() { return '<div class="empty"><p>' + L("Your cart is empty.", "आपका कार्ट खाली है।") + "</p>" + link("shop.html", L("Browse products", "उत्पाद देखें"), "btn") + "</div>"; }
  function row(a, b) { return "<div><dt>" + a + "</dt><dd>" + b + "</dd></div>"; }
  function summaryHTML(ls) {
    var t = total(ls);
    return '<dl class="sum">' + row(L("Items", "वस्तुएँ"), ls.reduce(function (s, l) { return s + l.qty; }, 0)) + row(L("Subtotal", "उप-योग"), t == null ? later() : money(t)) +
      row(L("Delivery charges", "डिलीवरी शुल्क"), later()) + row(L("Applicable taxes", "लागू कर"), later()) + row(L("Discount", "छूट"), L("None applied", "कोई नहीं")) + row(L("Final payable amount", "कुल देय राशि"), later()) + '</dl><p class="note">' +
      L("This is an order request, not a payment. RNPL will confirm availability, price, delivery and payment with you.", "यह एक ऑर्डर अनुरोध है, भुगतान नहीं। RNPL उपलब्धता, कीमत, डिलीवरी और भुगतान की पुष्टि करेगा।") + "</p>";
  }

  /* ---- product cards ---- */
  function wishBtn(id, cls) {
    var on = store.get("wish", []).indexOf(id) > -1;
    return '<button class="wish ' + cls + '" data-wish="' + id + '" aria-pressed="' + on + '" aria-label="' + L("Save to wishlist", "विशलिस्ट में रखें") + '">' + HEART + "</button>";
  }
  function cardHTML(p) {
    var s = p.sizes[0], href = "product-" + p.id + ".html";
    return '<article class="card"><a class="card-img" href="' + href + '" tabindex="-1" aria-hidden="true"><img src="' + p.img + '" alt="" loading="lazy"></a>' + wishBtn(p.id, "") + '<div class="card-body"><h3>' + link(href, esc(pl(p.name)), "") + "</h3><p>" + esc(pl(p.short)) +
      '</p><div class="card-meta"><span>' + esc(sizeName(s.w)) + "</span><b>" + esc(priceName(s.price)) + '</b></div><div class="card-act">' + link(href, L("View details", "विवरण देखें"), "details") + '<button class="btn" data-add="' + p.id + '">' + L("Add to cart", "कार्ट में डालें") + '</button><button class="btn line-btn" data-buy="' + p.id + '">' + L("Buy now", "अभी खरीदें") + "</button></div></div></article>";
  }
  function grid(el, list) { el.innerHTML = list.map(cardHTML).join(""); }

  /* ---- order requests ---- */
  function orderText(o) {
    var c = o.c, t = ["Order request " + o.id, ""];
    o.items.forEach(function (i) { t.push("- " + i.name + " (" + (i.w || "pack size to be confirmed") + ") x " + i.qty + (i.price != null ? " = ₹" + i.price * i.qty : "")); });
    if (o.total != null) t.push("Subtotal: ₹" + o.total);
    t.push("", "Name: " + c.name, "Mobile: " + c.phone);
    if (c.email) t.push("Email: " + c.email);
    t.push("Address: " + [c.address, c.city, c.state].join(", ") + " - " + c.pin, "Preferred payment: " + c.pay);
    if (c.note) t.push("Note: " + c.note);
    t.push("", "Please confirm availability, price and delivery.");
    return t.join("\n");
  }
  function itemsHTML(o) { return "<ul>" + o.items.map(function (i) { return "<li>" + esc(i.name) + " (" + esc(sizeName(i.w)) + ") × " + i.qty + "</li>"; }).join("") + "</ul>"; }
  function when(o) { return new Date(o.date).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN"); }
  function addr(o) { return esc([o.c.address, o.c.city, o.c.state].join(", ") + " - " + o.c.pin); }
  function orderHTML(o) {
    return '<article class="order"><h3>' + esc(o.id) + "</h3><p><small>" + when(o) + "</small></p>" + itemsHTML(o) + "<p>" + addr(o) + '</p><div class="btns">' +
      link(wa(orderText(o)), L("Send on WhatsApp", "WhatsApp पर भेजें"), "btn", true) + link(wa("Please share the status of my order request " + o.id), L("Ask for status", "स्थिति पूछें"), "btn line-btn", true) + "</div></article>";
  }
  function renderDone(el) {
    var o = el._order;
    el.innerHTML = '<div class="panel"><h2>' + L("One last step: send your request", "आखिरी कदम: अनुरोध भेजें") + "</h2><p>" +
      L("Your request is ready, but RNPL has not received it yet. Send it on WhatsApp or by email.", "आपका अनुरोध तैयार है, पर RNPL को अभी नहीं मिला है। इसे WhatsApp या ईमेल से भेजें।") + '</p><div class="btns">' +
      link(wa(orderText(o)), L("Send on WhatsApp", "WhatsApp पर भेजें"), "btn", true) + link(mail("Order request " + o.id, orderText(o)), L("Send by email", "ईमेल से भेजें"), "btn line-btn") + "</div>" +
      '<dl class="sum">' + row(L("Request ID", "अनुरोध आईडी"), esc(o.id)) + row(L("Date", "तारीख"), when(o)) + row(L("Payment", "भुगतान"), L("Not yet requested", "अभी मांगा नहीं गया")) + row(L("Delivery address", "डिलीवरी पता"), addr(o)) + row(L("Estimated delivery", "अनुमानित डिलीवरी"), later()) + row(L("Total", "कुल"), o.total == null ? later() : money(o.total)) + "</dl>" + itemsHTML(o) +
      "<p>" + link("account.html", L("See my saved requests", "मेरे सेव अनुरोध देखें"), "") + "</p></div>";
  }

  /* ---- render everything that depends on state ---- */
  var params = new URLSearchParams(location.search), cat = params.get("cat") || "all", sel = { w: null, q: 1 };
  function render() {
    var ls = lines(), n = ls.reduce(function (s, l) { return s + l.qty; }, 0), el;
    $$(".count").forEach(function (c) { c.textContent = n; c.hidden = !n; });
    $(".drawer-body").innerHTML = ls.length ? ls.map(lineHTML).join("") : emptyCart();
    $(".drawer-foot").innerHTML = ls.length ? link("checkout.html", L("Continue to order request", "ऑर्डर अनुरोध पर जाएं"), "btn") + link("cart.html", L("View cart", "कार्ट देखें"), "btn line-btn") : "";
    if ((el = $("#featured"))) grid(el, P.slice(0, 4));
    if ((el = $("#grid"))) renderShop(el);
    if ((el = $("#buybox"))) renderBuy(el);
    if ((el = $("#related"))) grid(el, P.filter(function (p) { return p.id !== el.dataset.id; }).slice(0, 4));
    if ((el = $("#cart"))) el.innerHTML = ls.length ? '<div class="two"><div class="panel">' + ls.map(lineHTML).join("") + '</div><aside class="panel"><h2>' + L("Summary", "सारांश") + "</h2>" + summaryHTML(ls) + link("checkout.html", L("Continue to order request", "ऑर्डर अनुरोध पर जाएं"), "btn") + "</aside></div>" : emptyCart();
    if ((el = $("#checkout"))) {
      var done = $("#done");
      $("#checkout-form").hidden = !!done._order || !ls.length;
      $("#checkout-empty").hidden = !!done._order || ls.length > 0;
      $("#checkout-empty").innerHTML = emptyCart();
      $("#checkout-sum").innerHTML = ls.map(function (l) { return '<p class="mini">' + esc(pl(l.p.name)) + " <small>(" + esc(sizeName(l.w)) + ")</small> × " + l.qty + "</p>"; }).join("") + summaryHTML(ls);
      if (done._order) renderDone(done);
    }
    if ((el = $("#wishlist"))) {
      var ws = P.filter(function (p) { return store.get("wish", []).indexOf(p.id) > -1; });
      if (ws.length) grid(el, ws); else el.innerHTML = "<p>" + L("No saved products yet. Tap the heart on a product to keep it here.", "अभी कोई उत्पाद सेव नहीं है। उत्पाद पर दिल का निशान दबाएं।") + "</p>";
    }
    if ((el = $("#orders"))) {
      var os = store.get("orders", []);
      el.innerHTML = os.length ? os.slice().reverse().map(orderHTML).join("") : "<p>" + L("No order requests have been prepared on this device.", "इस डिवाइस पर कोई ऑर्डर अनुरोध नहीं बना है।") + "</p>";
    }
  }
  function renderShop(el) {
    var q = $("#q").value.trim().toLowerCase(), so = $("#sort").value, none = $("#none");
    var list = P.filter(function (p) { return (cat === "all" || p.cat === cat) && (!q || (p.name.en + " " + p.name.hi + " " + p.short.en + " " + p.short.hi).toLowerCase().indexOf(q) > -1); });
    // Products without a price always sort last.
    var by = function (dir) { return function (a, b) { var x = a.sizes[0].price, y = b.sizes[0].price; return x == null ? (y == null ? 0 : 1) : y == null ? -1 : dir * (x - y); }; };
    if (so === "name") list.sort(function (a, b) { return pl(a.name).localeCompare(pl(b.name)); });
    if (so === "low") list.sort(by(1));
    if (so === "high") list.sort(by(-1));
    grid(el, list);
    $$("[data-cat]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.cat === cat)); });
    none.hidden = list.length > 0;
    none.textContent = q ? L("No product matches your search.", "खोज से कोई उत्पाद नहीं मिला।") : L("Products in this category will appear here once they are available.", "इस श्रेणी के उत्पाद उपलब्ध होने पर यहाँ दिखेंगे।");
  }
  function renderBuy(el) {
    var p = find(el.dataset.id);
    if (sel.w === null) sel.w = p.sizes[0].w;
    var s = p.sizes.filter(function (x) { return x.w === sel.w; })[0];
    el.innerHTML = '<p class="price">' + esc(priceName(s.price)) + '</p><p class="avail">' + L("Availability: confirmed on enquiry", "उपलब्धता: पूछताछ पर पुष्टि") + '</p><div class="opts"><b>' + L("Pack size", "पैक साइज़") + '</b><div class="chips">' +
      p.sizes.map(function (x) { return '<button class="chip" data-size="' + esc(x.w) + '" aria-pressed="' + (x.w === sel.w) + '">' + esc(sizeName(x.w)) + "</button>"; }).join("") + "</div>" + (p.otherSizes ? "<small>" + L("Ask us about other pack sizes.", "अन्य पैक साइज़ के लिए पूछें।") + "</small>" : "") +
      '</div><div class="opts"><b>' + L("Quantity", "मात्रा") + "</b>" + qtyHTML("data-pq", sel.q) + '</div><div class="btns"><button class="btn" data-padd>' + L("Add to cart", "कार्ट में डालें") + '</button><button class="btn line-btn" data-pbuy>' + L("Buy now", "अभी खरीदें") + "</button>" + wishBtn(p.id, "inline") + "</div><p>" +
      link(wa("I would like to know more about " + p.name.en + "\n" + new URL("product-" + p.id + ".html", location.href).href), L("Ask about this product on WhatsApp", "WhatsApp पर इस उत्पाद के बारे में पूछें"), "", true) + "</p>";
  }

  /* ---- slide-in panels ---- */
  var last;
  function openPanel(el) { closeAll(); last = document.activeElement; el.classList.add("open"); el.inert = false; $(".overlay").hidden = false; document.body.classList.add("lock"); $("button", el).focus(); }
  function closeAll() {
    var open = $$(".drawer.open,.mnav.open");
    open.forEach(function (d) { d.classList.remove("open"); d.inert = true; });
    $(".overlay").hidden = true; document.body.classList.remove("lock");
    if (open.length && last && last.isConnected) last.focus();
  }

  /* ---- clicks ---- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var d = b.dataset, line = b.closest(".line"), p;
    if (d.lang) { lang = d.lang; store.set("lang", lang); applyLang(); }
    else if (d.open) openPanel($(d.open));
    else if ("close" in d) closeAll();
    else if (d.add) { p = find(d.add); add(p.id, p.sizes[0].w, 1); toast(pl(p.name) + " — " + L("added to cart", "कार्ट में जोड़ा गया")); }
    else if (d.buy) { p = find(d.buy); add(p.id, p.sizes[0].w, 1); location.href = "checkout.html"; }
    else if (d.wish) {
      var ws = store.get("wish", []), i = ws.indexOf(d.wish);
      if (i > -1) ws.splice(i, 1); else ws.push(d.wish);
      store.set("wish", ws); render(); toast(i > -1 ? L("Removed from wishlist", "विशलिस्ट से हटाया") : L("Saved to wishlist", "विशलिस्ट में सेव हुआ"));
    }
    else if (line && d.q) {
      var it = lines().filter(function (l) { return l.id === line.dataset.id && l.w === line.dataset.w; })[0];
      if (it) setQty(it.id, it.w, d.q === "x" ? 0 : it.qty + Number(d.q));
    }
    else if (d.cat) { cat = d.cat; render(); history.replaceState(null, "", cat === "all" ? "shop.html" : "shop.html?cat=" + cat); }
    else if (d.img) { $("#pd-main").src = d.img; $$("[data-img]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }
    else if ("size" in d) { sel.w = d.size; render(); }
    else if (d.pq) { sel.q = Math.max(1, Math.min(99, sel.q + Number(d.pq))); render(); }
    else if ("padd" in d || "pbuy" in d) {
      add($("#buybox").dataset.id, sel.w, sel.q);
      if ("pbuy" in d) location.href = "checkout.html"; else openPanel($(".drawer"));
    }
    else if ("wipe" in d && confirm(L("Delete your saved cart, wishlist, address and requests from this device?", "इस डिवाइस से कार्ट, विशलिस्ट, पता और अनुरोध हटाएं?"))) {
      ["cart", "wish", "orders", "profile"].forEach(store.del); location.reload();
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

  /* ---- forms ----
     Contact-style forms compose a message in the visitor's own WhatsApp or email app. */
  $$("form[data-msg]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = [f.dataset.msg, ""];
      $$("input,select,textarea", f).forEach(function (i) { if (i.name && i.value.trim()) t.push(i.dataset.label + ": " + i.value.trim()); });
      if (e.submitter && e.submitter.value === "mail") location.href = mail(f.dataset.msg, t.join("\n"));
      else window.open(wa(t.join("\n")), "_blank", "noopener");
      toast(L("Please press send in the app that opens.", "खुलने वाले ऐप में भेजें दबाएं।"));
    });
  });
  var formData = function (f) { var d = {}; new FormData(f).forEach(function (v, k) { d[k] = String(v).trim(); }); return d; };
  var prof = $("#profile-form"), ck = $("#checkout-form");
  [prof, ck].forEach(function (f) {
    if (!f) return;
    var d = store.get("profile", {});
    Object.keys(d).forEach(function (k) { if (f.elements[k]) f.elements[k].value = d[k]; });
  });
  if (prof) prof.addEventListener("submit", function (e) { e.preventDefault(); store.set("profile", formData(prof)); toast(L("Saved on this device", "इस डिवाइस पर सेव हुआ")); });
  if (ck) ck.addEventListener("submit", function (e) {
    e.preventDefault();
    var ls = lines(), os = store.get("orders", []);
    var o = { id: "RNPL-REQ-" + Date.now().toString(36).toUpperCase(), date: new Date().toISOString(), c: formData(ck), total: total(ls), items: ls.map(function (l) { return { name: l.p.name.en, w: l.w, qty: l.qty, price: l.price }; }) };
    os.push(o); store.set("orders", os);
    $("#done")._order = o; saveCart([]); window.scrollTo(0, 0);
  });
  if ($("#q")) { $("#q").value = params.get("q") || ""; $("#q").addEventListener("input", render); $("#sort").addEventListener("change", render); }
  window.addEventListener("storage", render);
  applyLang();
})();
