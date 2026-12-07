/* RNPL site behaviour: language, menu, cart, wishlist, accounts, orders, forms.
   DEMO MODE: everything is stored only in the visitor's own browser. */
(function () {
  "use strict";
  var CFG = window.RNPL_CONFIG, P = window.RNPL_PRODUCTS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mem = {};
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("rnpl3_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem("rnpl3_" + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { delete mem[k]; try { localStorage.removeItem("rnpl3_" + k); } catch (e) {} }
  };
  // Remove data left behind by the first version of the site.
  try { Object.keys(localStorage).forEach(function (k) { if (/^rnpl(2)?_/.test(k)) localStorage.removeItem(k); }); } catch (e) {}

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
  // Floating cart: shown once the header cart is scrolled out of view and the cart has items.
  var headerGone = false, NO_FLOAT = /(cart|checkout|payment|confirmation)\.html$/.test(location.pathname);
  function floatCart() {
    var f = $(".float-cart"); if (!f) return;
    f.hidden = NO_FLOAT || !headerGone || !store.get("cart", []).length;
  }
  function bump() { $$(".float-cart, [data-open='.drawer']").forEach(function (b) { b.classList.toggle("bump", false); void b.offsetWidth; b.classList.toggle("bump", true); }); }
  if ("IntersectionObserver" in window && $(".header")) new IntersectionObserver(function (en) { headerGone = !en[0].isIntersecting; floatCart(); }).observe($(".header"));
  function setQty(id, w, q) {
    var c = store.get("cart", []).filter(function (x) { return q > 0 || x.id !== id || x.w !== w; });
    c.forEach(function (x) { if (x.id === id && x.w === w) x.qty = Math.min(99, q); });
    saveCart(c);
  }
  function add(id, w, q) {
    var c = store.get("cart", []), it = c.filter(function (x) { return x.id === id && x.w === w; })[0];
    if (it) it.qty = Math.min(99, it.qty + q); else c.push({ id: id, w: w, qty: q });
    saveCart(c); bump();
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
      L("RNPL confirms availability, final price and delivery before dispatch. Online payment is in test mode, so no money is taken.", "भेजने से पहले RNPL उपलब्धता, अंतिम कीमत और डिलीवरी की पुष्टि करता है। ऑनलाइन भुगतान टेस्ट मोड में है, कोई पैसा नहीं लिया जाता।") + "</p>";
  }

  /* ---- stock status and sharing ---- */
  var AVAIL = { available: ["In stock", "स्टॉक में"], enquiry: ["Availability: confirmed on enquiry", "उपलब्धता: पूछताछ पर पुष्टि"], out: ["Out of stock", "स्टॉक में नहीं"] };
  var isOut = function (p) { return p.status === "out"; };
  var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  function productUrl(p) { return new URL("product-" + p.id + ".html", location.href).href; }
  function shareBtn(p, labelled) {
    return '<span class="share-wrap"><button class="share' + (labelled ? " labelled" : "") + '" data-share="' + p.id + '" aria-label="' + L("Share", "शेयर करें") + '" aria-expanded="false">' + SHARE + (labelled ? "<span>" + L("Share", "शेयर करें") + "</span>" : "") + "</button></span>";
  }
  function shareMenu(p) {
    var u = productUrl(p), text = pl(p.name) + " – Manoj Masale";
    return '<div class="share-menu" role="menu">' + link("https://wa.me/?text=" + encodeURIComponent(text + "\n" + u), "WhatsApp", "", true) +
      link("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(u), "Facebook", "", true) +
      link("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(u), "X (Twitter)", "", true) +
      '<button data-copy="' + esc(u) + '">' + L("Copy link", "लिंक कॉपी करें") + "</button></div>";
  }
  function closeShare() { $$(".share-menu").forEach(function (m) { m.remove(); }); $$("[data-share]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); }); }

  /* ---- product cards ---- */
  function wishBtn(id, cls) {
    var on = store.get("wish", []).indexOf(id) > -1;
    return '<button class="wish ' + cls + '" data-wish="' + id + '" aria-pressed="' + on + '" aria-label="' + L("Save to wishlist", "विशलिस्ट में रखें") + '">' + HEART + "</button>";
  }
  function cardHTML(p) {
    var s = p.sizes[0], href = "product-" + p.id + ".html";
    return '<article class="card"><a class="card-img" href="' + href + '" tabindex="-1" aria-hidden="true"><img src="' + p.img + '" alt="" loading="lazy"></a>' + wishBtn(p.id, "") + shareBtn(p, false) + '<div class="card-body"><h3>' + link(href, esc(pl(p.name)), "") + "</h3><p>" + esc(pl(p.short)) +
      '</p><div class="card-meta"><span>' + esc(sizeName(s.w)) + "</span><b>" + esc(priceName(s.price)) + '</b></div><div class="card-act">' + link(href, L("View details", "विवरण देखें"), "details") + (isOut(p) ? '<button class="btn" disabled>' + L("Out of stock", "स्टॉक में नहीं") + "</button>" : '<button class="btn" data-add="' + p.id + '">' + L("Add to cart", "कार्ट में डालें") + '</button><button class="btn line-btn" data-buy="' + p.id + '">' + L("Buy now", "अभी खरीदें") + "</button>") + "</div></div></article>";
  }
  function grid(el, list) { el.innerHTML = list.map(cardHTML).join(""); }

  /* ---- orders and TEST payments ----
     No payment is taken. Every payment screen and receipt is marked TEST.
     Orders are stored only in this browser until a backend is added. */
  var STATUS = {
    awaiting: ["Awaiting payment", "भुगतान बाकी", "wait"],
    failed: ["Payment failed (test)", "भुगतान असफल (टेस्ट)", "bad"],
    paid: ["Paid (test)", "भुगतान हुआ (टेस्ट)", "ok"],
    cod: ["Cash on delivery", "कैश ऑन डिलीवरी", "ok"]
  };
  var METHOD = { upi: ["UPI", "UPI"], card: ["Card", "कार्ड"], cod: ["Cash on delivery", "कैश ऑन डिलीवरी"] };
  function orders() { return store.get("orders", []); }
  function getOrder(id) { return orders().filter(function (o) { return o.id === id; })[0]; }
  function saveOrder(o) { store.set("orders", orders().map(function (x) { return x.id === o.id ? o : x; })); }
  function statusHTML(o) { var s = STATUS[o.status]; return '<span class="status ' + s[2] + '">' + L(s[0], s[1]) + "</span>"; }
  function isDone(o) { return o.status === "paid" || o.status === "cod"; }
  function amount(o) { return o.total == null ? L("To be confirmed by RNPL", "RNPL द्वारा पुष्टि होगी") : money(o.total); }
  function orderText(o) {
    var c = o.c, t = ["Order " + o.id, ""];
    o.items.forEach(function (i) { t.push("- " + i.name + " (" + (i.w || "pack size to be confirmed") + ") x " + i.qty + (i.price != null ? " = ₹" + i.price * i.qty : "")); });
    if (o.total != null) t.push("Subtotal: ₹" + o.total);
    t.push("", "Name: " + c.name, "Mobile: " + c.phone);
    if (c.email) t.push("Email: " + c.email);
    t.push("Address: " + [c.address, c.city, c.state].join(", ") + " - " + c.pin);
    if (o.method) t.push("Payment: " + METHOD[o.method][0] + (o.status === "paid" ? " (TEST - no money received)" : ""));
    if (c.note) t.push("Note: " + c.note);
    t.push("", "Please confirm availability, price and delivery.");
    return t.join("\n");
  }
  function itemsHTML(o) { return '<ul class="items">' + o.items.map(function (i) { var k = itemId(i), pr = k && find(k); return "<li>" + (pr ? '<img src="' + pr.img + '" alt="" width="40" height="50">' : "") + "<span>" + esc(i.name) + " (" + esc(sizeName(i.w)) + ") × " + i.qty + "</span></li>"; }).join("") + "</ul>"; }
  function when(d) { return new Date(d).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN"); }
  function addr(o) { return esc([o.c.address, o.c.city, o.c.state].join(", ") + " - " + o.c.pin); }
  function detailsHTML(o) {
    return '<dl class="sum">' + row(L("Order ID", "ऑर्डर आईडी"), esc(o.id)) + row(L("Order date", "ऑर्डर तारीख"), when(o.date)) + row(L("Status", "स्थिति"), statusHTML(o)) +
      (o.method ? row(L("Payment method", "भुगतान का तरीका"), L(METHOD[o.method][0], METHOD[o.method][1])) : "") + (o.txn ? row(L("Test transaction", "टेस्ट ट्रांज़ैक्शन"), esc(o.txn)) : "") +
      row(L("Delivery address", "डिलीवरी पता"), addr(o)) + row(L("Estimated delivery", "अनुमानित डिलीवरी"), later()) + row(L("Order total", "कुल राशि"), amount(o)) + "</dl>";
  }
  var TEST = function () { return '<p class="test-flag">' + L("TEST MODE · No real payment is taken", "टेस्ट मोड · कोई असली भुगतान नहीं लिया जाता") + "</p>"; };

  // A QR-looking pattern that encodes nothing, so it can never be paid by mistake.
  function dummyQR(seed) {
    var n = 25, s = 0, cells = "", i, x, y;
    for (i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    var rnd = function () { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
    var finder = function (x0, y0) { return '<rect x="' + x0 + '" y="' + y0 + '" width="7" height="7"/><rect x="' + (x0 + 1) + '" y="' + (y0 + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x0 + 2) + '" y="' + (y0 + 2) + '" width="3" height="3"/>'; };
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9), inMid = x > 8 && x < 16 && y > 9 && y < 15;
      if (!inF && !inMid && rnd() < 0.48) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="' + L("Dummy QR code for testing", "टेस्ट के लिए डमी QR कोड") + '"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><g fill="#0b2a63">' + cells + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) +
      '</g><rect x="7.6" y="10.2" width="9.8" height="4.6" rx=".6" fill="#fff" stroke="#b3261e" stroke-width=".3"/><text x="12.5" y="13.4" font-size="2" font-weight="700" text-anchor="middle" fill="#b3261e" font-family="Arial">DUMMY</text></svg>';
  }
  var pay = { method: "upi", failed: false };
  function ownOrder(id) { var o = getOrder(id), u = me(); return o && (isAdmin() || (u && o.uid === u.id)) ? o : null; }
  function renderPayment(el) {
    var o = ownOrder(params.get("id"));
    if (!o) { el.innerHTML = '<div class="panel empty"><p>' + L("Order not found.", "ऑर्डर नहीं मिला।") + "</p>" + link("orders.html", L("Go to my orders", "मेरे ऑर्डर देखें"), "btn") + "</div>"; return; }
    if (isDone(o)) { location.replace("confirmation.html?id=" + encodeURIComponent(o.id)); return; }
    var m = pay.method, body;
    var devBtns = '<div class="dev"><p><b>' + L("Developer controls", "डेवलपर बटन") + "</b> · " + L("simulate the bank's reply", "बैंक का जवाब दिखाएं") + '</p><div class="btns"><button class="btn ok-btn" data-pay="accept">' + L("Accept (success)", "स्वीकार (सफल)") + '</button><button class="btn bad-btn" data-pay="reject">' + L("Reject (fail)", "अस्वीकार (असफल)") + "</button></div></div>";
    if (m === "upi") body = '<div class="qr-box">' + dummyQR(o.id) + "<p><b>" + L("Scan to pay", "स्कैन करके भुगतान करें") + "</b><br><small>" + L("Dummy QR for development. It cannot be paid.", "डेवलपमेंट के लिए डमी QR। इससे भुगतान नहीं हो सकता।") + "</small></p></div>" + devBtns;
    else if (m === "card") body = '<p class="note">' + L("Card entry is not connected yet. In test mode no card details are asked for. Use the buttons below to simulate the result.", "कार्ड भुगतान अभी जुड़ा नहीं है। टेस्ट मोड में कार्ड की जानकारी नहीं मांगी जाती। नीचे के बटन से परिणाम देखें।") + "</p>" + devBtns;
    else body = "<p>" + L("Pay in cash when your order is delivered. RNPL will call to confirm the order and amount before dispatch.", "डिलीवरी के समय नकद भुगतान करें। भेजने से पहले RNPL ऑर्डर और राशि की पुष्टि करेगा।") + '</p><button class="btn" data-pay="cod">' + L("Place order", "ऑर्डर करें") + "</button>";
    el.innerHTML = TEST() + '<div class="two"><div class="panel"><h2>' + L("Choose a payment method", "भुगतान का तरीका चुनें") + "</h2>" +
      (pay.failed ? '<p class="alert">' + L("Payment failed (test). Try again or choose another method.", "भुगतान असफल (टेस्ट)। फिर से कोशिश करें या दूसरा तरीका चुनें।") + "</p>" : "") +
      '<div class="methods" role="radiogroup">' + ["upi", "card", "cod"].map(function (k) { return '<button class="method" role="radio" data-method="' + k + '" aria-checked="' + (k === m) + '">' + L(METHOD[k][0], METHOD[k][1]) + "</button>"; }).join("") + "</div>" + body +
      '</div><aside class="panel"><h2>' + L("Order summary", "ऑर्डर सारांश") + "</h2>" + itemsHTML(o) + detailsHTML(o) + "</aside></div>";
  }
  function renderConfirm(el) {
    var o = ownOrder(params.get("id"));
    if (!o || !isDone(o)) { el.innerHTML = '<div class="panel empty"><p>' + L("This order is not confirmed yet.", "यह ऑर्डर अभी पक्का नहीं है।") + "</p>" + link(o ? "payment.html?id=" + encodeURIComponent(o.id) : "orders.html", L("Continue", "आगे बढ़ें"), "btn") + "</div>"; return; }
    var paid = o.status === "paid";
    el.innerHTML = TEST() + '<div class="panel confirm"><div class="tick" aria-hidden="true">✓</div><h2>' + (paid ? L("Payment successful (test)", "भुगतान सफल (टेस्ट)") : L("Order placed: cash on delivery", "ऑर्डर हो गया: कैश ऑन डिलीवरी")) + "</h2><p>" +
      L("Thank you. Download your receipt; you will then be taken to your orders.", "धन्यवाद। रसीद डाउनलोड करें; इसके बाद आप अपने ऑर्डर पर पहुँच जाएंगे।") + '</p><div class="btns"><button class="btn" data-receipt="' + esc(o.id) + '" data-then="orders.html">' + L("Download receipt", "रसीद डाउनलोड करें") + "</button>" +
      link("orders.html", L("Go to my orders", "मेरे ऑर्डर देखें"), "btn line-btn") + "</div>" + detailsHTML(o) + itemsHTML(o) + "<p>" +
      link(wa(orderText(o)), L("Send order details to RNPL on WhatsApp", "ऑर्डर विवरण WhatsApp पर RNPL को भेजें"), "", true) + "</p></div>";
  }
  var STAGES = [["Order Placed", "ऑर्डर हुआ"], ["Order Confirmed", "पुष्टि हुई"], ["Processing", "तैयारी"], ["Shipped", "भेजा गया"], ["Out for Delivery", "डिलीवरी के लिए निकला"], ["Delivered", "डिलीवर हुआ"]];
  var STAGE_KEYS = ["placed", "confirmed", "processing", "shipped", "out", "delivered"];
  function orderHTML(o) {
    var done = isDone(o), si = o.stage === "cancelled" ? -1 : Math.max(0, STAGE_KEYS.indexOf(o.stage || "placed"));
    return '<article class="panel order"><div class="order-top"><h2>' + esc(o.id) + "</h2>" + statusHTML(o) + (o.stage === "cancelled" ? ' <span class="status bad">' + L("Cancelled", "रद्द") + "</span>" : "") + "</div><p><small>" + when(o.date) + "</small></p>" + itemsHTML(o) +
      '<ol class="stages">' + STAGES.map(function (s, i) { return '<li class="' + (done && i <= si ? "on" : "") + '">' + L(s[0], s[1]) + "</li>"; }).join("") + "</ol>" +
      '<details><summary>' + L("Order details", "ऑर्डर विवरण") + "</summary>" + detailsHTML(o) + "</details>" + '<div class="btns">' +
      (done ? '<button class="btn" data-receipt="' + esc(o.id) + '">' + L("Download receipt", "रसीद डाउनलोड करें") + "</button>" : link("payment.html?id=" + encodeURIComponent(o.id), L("Complete payment", "भुगतान पूरा करें"), "btn")) +
      link(wa("Please share the status of my order " + o.id), L("Ask for status", "स्थिति पूछें"), "btn line-btn", true) + link(wa(orderText(o)), L("Send to RNPL", "RNPL को भेजें"), "", true) + "</div></article>";
  }

  /* ---- PDF receipt (jsPDF loaded only when needed) ---- */
  var pdfLib;
  function loadPdf() {
    if (pdfLib) return pdfLib;
    pdfLib = new Promise(function (ok, fail) { var s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; s.onload = function () { ok(window.jspdf.jsPDF); }; s.onerror = function () { pdfLib = null; fail(); }; document.head.appendChild(s); });
    return pdfLib;
  }
  function itemId(i) { if (i.id) return i.id; var p = P.filter(function (x) { return x.name.en === i.name; })[0]; return p && p.id; }
  function imgData(src) {
    return fetch(src).then(function (r) { if (!r.ok) throw 0; return r; }).then(function (r) { return r.blob(); }).then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); }); }).catch(function () { return null; });
  }
  function receipt(o) {
    var rs = function (n) { return "Rs. " + Number(n).toLocaleString("en-IN"); };
    return Promise.all([loadPdf(), imgData("assets/img/logo-receipt.jpg")].concat(o.items.map(function (i) { var k = itemId(i); return k ? imgData("assets/img/thumb-" + k + ".jpg") : null; }))).then(function (r) {
      var doc = new r[0]({ unit: "mm", format: "a4" }), y = 18, G = [15, 77, 36], N = [11, 42, 99];
      if (r[1]) doc.addImage(r[1], "JPEG", 15, 12, 32, 19.3);
      doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor.apply(doc, G); doc.text("Rudravardhan Naturals Private Limited", 52, 19);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(80);
      doc.text(["CIN: " + CFG.cin, CFG.address.join(", "), CFG.phone + "  |  " + CFG.email], 52, 24.5);
      doc.setDrawColor(92, 154, 20); doc.setLineWidth(.8); doc.line(15, 37, 195, 37);
      doc.setTextColor(179, 38, 30); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
      doc.text("TEST RECEIPT - NOT A TAX INVOICE - NO REAL PAYMENT RECEIVED", 105, 45, { align: "center" });
      doc.setTextColor.apply(doc, N); doc.setFontSize(14); doc.text(o.status === "paid" ? "Payment receipt" : "Order receipt (cash on delivery)", 15, 56);
      y = 64; doc.setFontSize(10);
      [["Receipt no.", "RCPT-" + o.id.replace(/^RNPL-/, "")], ["Order ID", o.id], ["Order date", new Date(o.date).toLocaleString("en-IN")], ["Payment method", METHOD[o.method][0]], ["Payment status", STATUS[o.status][0]], ["Test transaction", o.txn || "-"],
       ["Customer", o.c.name], ["Mobile", o.c.phone], ["Delivery address", [o.c.address, o.c.city, o.c.state].join(", ") + " - " + o.c.pin]].forEach(function (k) {
        doc.setFont("helvetica", "bold"); doc.setTextColor(60); doc.text(k[0], 15, y);
        doc.setFont("helvetica", "normal"); doc.setTextColor(20); var t = doc.splitTextToSize(String(k[1]), 125); doc.text(t, 65, y); y += 6.5 * t.length;
      });
      y += 4; doc.setFillColor(233, 242, 221); doc.rect(15, y - 5, 180, 8, "F"); doc.setFont("helvetica", "bold"); doc.setTextColor.apply(doc, G);
      doc.text("Item", 33, y); doc.text("Pack", 112, y); doc.text("Qty", 140, y); doc.text("Amount", 193, y, { align: "right" }); y += 8;
      doc.setFont("helvetica", "normal"); doc.setTextColor(20);
      o.items.forEach(function (i, n) { var im = r[2 + n]; if (im) doc.addImage(im, "JPEG", 17, y - 4, 12, 15); var ty = y + 4; doc.text(doc.splitTextToSize(i.name, 75), 33, ty); doc.text(i.w || "On enquiry", 112, ty); doc.text(String(i.qty), 140, ty); doc.text(i.price != null ? rs(i.price * i.qty) : "To be confirmed", 193, ty, { align: "right" }); y += 19; if (y > 250) { doc.addPage(); y = 20; } });
      doc.setDrawColor(200); doc.setLineWidth(.3); doc.line(15, y - 4, 195, y - 4); doc.setFont("helvetica", "bold");
      doc.text("Total", 140, y + 2); doc.text(o.total != null ? rs(o.total) : "To be confirmed by RNPL", 193, y + 2, { align: "right" });
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(110);
      doc.text(["Generated by the RNPL website in test mode for development. This document does not confirm any payment.", "Products: Manoj brand, manufactured and distributed by Rudravardhan Naturals Private Limited."], 15, 280);
      doc.save("RNPL-receipt-" + o.id + ".pdf");
    });
  }

  /* ---- accounts (DEMO: stored in this browser only) ----
     Passwords are never stored: only a salted SHA-256 hash is kept.
     The admin check runs in the browser, so anyone reading this file could work it out.
     It must not protect real data until a server handles logins. */
  var ADMIN_ID = "admin123", ADMIN_HASH = "2a5751781596eed817e1b7db6a0d0046cca56bab6ffc809e5918c338f2881b76";
  function sha(s) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  function users() { return store.get("users", []); }
  function saveUser(u) { store.set("users", users().map(function (x) { return x.id === u.id ? u : x; })); }
  function session() { var s = store.get("session", null); return s && s.exp > Date.now() ? s : null; }
  function me() { var s = session(); return s && s.role === "customer" ? users().filter(function (u) { return u.id === s.uid; })[0] || null : null; }
  function isAdmin() { var s = session(); return !!(s && s.role === "admin"); }
  function startSession(role, uid) { store.set("session", { role: role, uid: uid || null, exp: Date.now() + (role === "admin" ? 8 : 24 * 30) * 3600e3 }); }
  function logout() { store.del("session"); location.href = "index.html"; }
  var cleanPhone = function (v) { return String(v || "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""); };
  function findUser(id) {
    var ph = cleanPhone(id), em = String(id || "").trim().toLowerCase();
    return users().filter(function (u) { return (ph.length === 10 && u.phone === ph) || (em && u.email && u.email.toLowerCase() === em); })[0];
  }
  function myOrders() { var u = me(); return u ? orders().filter(function (o) { return o.uid === u.id; }) : []; }
  var nextPage = function () { var n = params.get("next") || ""; return /^[a-z0-9-]+\.html$/.test(n) ? n : "dashboard.html"; };
  function authError(f, msg) { var el = $(".form-error", f); el.textContent = msg; el.hidden = false; }
  function setupAuth() {
    var lf = $("#login-form"), rf = $("#register-form");
    if (!lf) return;
    var u = me();
    if (u || isAdmin()) $("#auth-status").innerHTML = '<p class="note">' + (isAdmin() ? "Logged in as admin." : L("You are logged in as ", "आप लॉगिन हैं: ") + esc(u.name) + ".") + " " + link(nextPage(), L("Continue", "आगे बढ़ें"), "") + "</p>";
    lf.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = lf.elements.id.value.trim(), pw = lf.elements.password.value;
      if (id === ADMIN_ID) {
        sha("rnpl-admin|" + pw).then(function (h) { if (h !== ADMIN_HASH) return authError(lf, "Wrong admin ID or password."); startSession("admin"); location.href = "dashboard.html"; });
        return;
      }
      var usr = findUser(id);
      if (!usr) return authError(lf, L("No account found with that mobile number or email. Create one below.", "इस मोबाइल या ईमेल से कोई खाता नहीं मिला। नीचे नया खाता बनाएं।"));
      sha(usr.salt + "|" + pw).then(function (h) {
        if (h !== usr.hash) return authError(lf, L("Wrong password.", "गलत पासवर्ड।"));
        startSession("customer", usr.id); location.href = nextPage();
      });
    });
    rf.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = formData(rf), ph = cleanPhone(d.phone);
      if (ph.length !== 10) return authError(rf, L("Enter a valid 10-digit mobile number.", "सही 10 अंकों का मोबाइल नंबर दें।"));
      if (d.password.length < 6) return authError(rf, L("Password must be at least 6 characters.", "पासवर्ड कम से कम 6 अक्षरों का हो।"));
      if (d.password !== d.password2) return authError(rf, L("Passwords do not match.", "पासवर्ड मेल नहीं खाते।"));
      if (findUser(ph) || (d.email && findUser(d.email))) return authError(rf, L("An account with this mobile number or email already exists. Log in instead.", "इस मोबाइल या ईमेल से खाता पहले से है। लॉगिन करें।"));
      var salt = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      sha(salt + "|" + d.password).then(function (h) {
        var nu = { id: "U" + Date.now().toString(36).toUpperCase(), name: d.name, phone: ph, email: d.email.toLowerCase(), salt: salt, hash: h, created: new Date().toISOString(), address: {} };
        var list = users(); list.push(nu); store.set("users", list);
        startSession("customer", nu.id); location.href = nextPage();
      });
    });
  }

  /* ---- render everything that depends on state ---- */
  var params = new URLSearchParams(location.search), cat = params.get("cat") || "all", sel = { w: null, q: 1 };
  function render() {
    var ls = lines(), n = ls.reduce(function (s, l) { return s + l.qty; }, 0), el;
    $$(".count").forEach(function (c) { c.textContent = n; c.hidden = !n; });
    floatCart();
    $(".drawer-body").innerHTML = ls.length ? ls.map(lineHTML).join("") : emptyCart();
    $(".drawer-foot").innerHTML = ls.length ? link("checkout.html", L("Checkout", "चेकआउट"), "btn") + link("cart.html", L("View cart", "कार्ट देखें"), "btn line-btn") : "";
    if ((el = $("#featured"))) grid(el, P.slice(0, 4));
    if ((el = $("#grid"))) renderShop(el);
    if ((el = $("#buybox"))) renderBuy(el);
    if ((el = $("#related"))) grid(el, P.filter(function (p) { return p.id !== el.dataset.id; }).slice(0, 4));
    if ((el = $("#cart"))) el.innerHTML = ls.length ? '<div class="two"><div class="panel">' + ls.map(lineHTML).join("") + '</div><aside class="panel"><h2>' + L("Summary", "सारांश") + "</h2>" + summaryHTML(ls) + link("checkout.html", L("Checkout", "चेकआउट"), "btn") + "</aside></div>" : emptyCart();
    if ((el = $("#checkout"))) {
      $("#checkout-form").hidden = !ls.length;
      $("#checkout-empty").hidden = ls.length > 0;
      $("#checkout-empty").innerHTML = emptyCart();
      $("#checkout-sum").innerHTML = ls.map(function (l) { return '<p class="mini">' + esc(pl(l.p.name)) + " <small>(" + esc(sizeName(l.w)) + ")</small> × " + l.qty + "</p>"; }).join("") + summaryHTML(ls);
    }
    if ((el = $("#wishlist"))) {
      var ws = P.filter(function (p) { return store.get("wish", []).indexOf(p.id) > -1; });
      if (ws.length) grid(el, ws); else el.innerHTML = "<p>" + L("No saved products yet. Tap the heart on a product to keep it here.", "अभी कोई उत्पाद सेव नहीं है। उत्पाद पर दिल का निशान दबाएं।") + "</p>";
    }
    if ((el = $("#orders"))) {
      var os = myOrders();
      if (!me()) el.innerHTML = '<div class="panel empty"><p>' + L("Log in to see your orders.", "अपने ऑर्डर देखने के लिए लॉगिन करें।") + "</p>" + link("login.html?next=orders.html", L("Log in", "लॉगिन करें"), "btn") + "</div>";
      else el.innerHTML = os.length ? os.slice().reverse().map(orderHTML).join("") : '<div class="panel empty"><p>' + L("You have no orders yet.", "अभी कोई ऑर्डर नहीं है।") + "</p>" + link("shop.html", L("Browse products", "उत्पाद देखें"), "btn") + "</div>";
    }
    $$(".ocount").forEach(function (c) { var k = myOrders().length; c.textContent = k; c.hidden = !k; });
    if ((el = $("#payment"))) renderPayment(el);
    if ((el = $("#confirm"))) renderConfirm(el);
    var who = me(), ub = $("#userbar");
    if (ub) ub.innerHTML = isAdmin()
      ? "<span>Logged in as <b>Admin</b></span>" + link("dashboard.html", "Dashboard", "") + '<button class="signout" data-signout>Log out</button>'
      : who ? '<span class="hi">' + L("Hi, ", "नमस्ते, ") + "<b>" + esc(who.name) + "</b></span>" + link("dashboard.html", L("My account", "मेरा खाता"), "") + '<button class="signout" data-signout>' + L("Log out", "लॉग आउट") + "</button>"
      : link("login.html", L("Log in", "लॉगिन"), "") + "<span>/</span>" + link("login.html#register-form", L("Create account", "खाता बनाएं"), "");
    $$(".acct").forEach(function (a) {
      var signed = !!(who || isAdmin()), first = who ? esc(who.name.split(" ")[0]) : "Admin";
      a.href = signed ? "dashboard.html" : "login.html";
      a.classList.toggle("signed", signed);
      a.setAttribute("aria-label", isAdmin() ? "Admin dashboard" : who ? L("My account", "मेरा खाता") : L("Log in or create an account", "लॉगिन करें या खाता बनाएं"));
      var out = a.nextElementSibling; if (out && out.classList.contains("acct-out")) { out.hidden = !signed; out.textContent = L("Log out", "लॉग आउट"); }
      a.innerHTML = signed ? '<span class="acct-name">' + first + "</span>" : '<span class="acct-long">' + L("Log in / Create account", "लॉगिन / खाता बनाएं") + '</span><span class="acct-short">' + L("Log in", "लॉगिन") + "</span>";
    });
    if (window.RNPL_DASH_RENDER) window.RNPL_DASH_RENDER();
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
    el.innerHTML = '<p class="price">' + esc(priceName(s.price)) + '</p><p class="avail' + (isOut(p) ? " out" : "") + '">' + L(AVAIL[p.status || "enquiry"][0], AVAIL[p.status || "enquiry"][1]) + '</p><div class="opts"><b>' + L("Pack size", "पैक साइज़") + '</b><div class="chips">' +
      p.sizes.map(function (x) { return '<button class="chip" data-size="' + esc(x.w) + '" aria-pressed="' + (x.w === sel.w) + '">' + esc(sizeName(x.w)) + "</button>"; }).join("") + "</div>" + (p.otherSizes ? "<small>" + L("Ask us about other pack sizes.", "अन्य पैक साइज़ के लिए पूछें।") + "</small>" : "") +
      '</div><div class="opts"><b>' + L("Quantity", "मात्रा") + "</b>" + qtyHTML("data-pq", sel.q) + '</div><div class="btns">' + (isOut(p) ? '<button class="btn" disabled>' + L("Out of stock", "स्टॉक में नहीं") + "</button>" : '<button class="btn" data-padd>' + L("Add to cart", "कार्ट में डालें") + '</button><button class="btn line-btn" data-pbuy>' + L("Buy now", "अभी खरीदें") + "</button>") + wishBtn(p.id, "inline") + shareBtn(p, true) + "</div><p>" +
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
    if (!e.target.closest(".share-wrap")) closeShare();
    var b = e.target.closest("button"); if (!b) return;
    var d = b.dataset, line = b.closest(".line"), p;
    if ("signout" in d) { logout(); return; }
    if (d.lang) { lang = d.lang; store.set("lang", lang); applyLang(); }
    else if (d.open) openPanel($(d.open));
    else if ("close" in d) closeAll();
    else if (d.share) {
      p = find(d.share);
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { navigator.share({ title: pl(p.name), text: pl(p.name) + " – Manoj Masale", url: productUrl(p) }).catch(function () {}); return; }
      var open = b.getAttribute("aria-expanded") === "true"; closeShare();
      if (!open) { b.insertAdjacentHTML("afterend", shareMenu(p)); b.setAttribute("aria-expanded", "true"); }
    }
    else if (d.copy) {
      var done = function () { toast(L("Link copied", "लिंक कॉपी हुआ")); closeShare(); };
      if (navigator.clipboard) navigator.clipboard.writeText(d.copy).then(done, function () { prompt(L("Copy this link", "यह लिंक कॉपी करें"), d.copy); });
      else prompt(L("Copy this link", "यह लिंक कॉपी करें"), d.copy);
    }
    else if (d.add) { p = find(d.add); if (isOut(p)) return; add(p.id, p.sizes[0].w, 1); toast(pl(p.name) + " — " + L("added to cart", "कार्ट में जोड़ा गया")); }
    else if (d.buy) { p = find(d.buy); if (isOut(p)) return; add(p.id, p.sizes[0].w, 1); location.href = "checkout.html"; }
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
    else if (d.method) { pay.method = d.method; pay.failed = false; render(); }
    else if (d.pay) {
      var o = ownOrder(params.get("id"));
      if (!o) return;
      o.method = pay.method;
      if (d.pay === "reject") { o.status = "failed"; saveOrder(o); pay.failed = true; render(); toast(L("Payment failed (test)", "भुगतान असफल (टेस्ट)")); return; }
      o.status = d.pay === "cod" ? "cod" : "paid"; o.method = d.pay === "cod" ? "cod" : pay.method;
      if (o.status === "paid") o.txn = "TEST-" + Math.random().toString(36).slice(2, 10).toUpperCase();
      o.placedAt = new Date().toISOString(); saveOrder(o); saveCart([]);
      location.href = "confirmation.html?id=" + encodeURIComponent(o.id);
    }
    else if (d.receipt) {
      b.disabled = true;
      receipt(ownOrder(d.receipt)).then(function () {
        toast(L("Receipt downloaded", "रसीद डाउनलोड हुई"));
        if (d.then) setTimeout(function () { location.href = d.then; }, 1500);
      }, function () { toast(L("Could not create the receipt. Check your connection and try again.", "रसीद नहीं बन सकी। इंटरनेट जांचकर फिर कोशिश करें।")); }).then(function () { b.disabled = false; });
    }
    else if ("wipe" in d && confirm(L("Delete your saved cart, wishlist, address and orders from this device?", "इस डिवाइस से कार्ट, विशलिस्ट, पता और ऑर्डर हटाएं?"))) {
      ["cart", "wish", "orders", "profile"].forEach(store.del); location.reload();
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAll(); closeShare(); } });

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
  var ck = $("#checkout-form");
  if (ck && !me()) { location.replace("login.html?next=checkout.html"); return; }
  if (ck) {
    var cu = me(), pre = { name: cu.name, phone: cu.phone, email: cu.email };
    Object.keys(cu.address || {}).forEach(function (k) { pre[k] = cu.address[k]; });
    Object.keys(pre).forEach(function (k) { if (ck.elements[k] && pre[k]) ck.elements[k].value = pre[k]; });
  }
  if (ck) ck.addEventListener("submit", function (e) {
    e.preventDefault();
    var ls = lines(), os = orders(), cu = me(), c = formData(ck);
    if (!cu) { location.href = "login.html?next=checkout.html"; return; }
    var o = { id: "RNPL-" + Date.now().toString(36).toUpperCase(), uid: cu.id, date: new Date().toISOString(), status: "awaiting", c: c, total: total(ls), items: ls.map(function (l) { return { id: l.id, name: l.p.name.en, w: l.w, qty: l.qty, price: l.price }; }) };
    os.push(o); store.set("orders", os);
    cu.address = { address: c.address, city: c.city, state: c.state, pin: c.pin }; saveUser(cu);
    location.href = "payment.html?id=" + encodeURIComponent(o.id);
  });
  if ($("#q")) { $("#q").value = params.get("q") || ""; $("#q").addEventListener("input", render); $("#sort").addEventListener("change", render); }
  window.addEventListener("storage", render);
  setupAuth();
  window.RNPL = { P: P, store: store, esc: esc, L: L, money: money, toast: toast, grid: grid, orders: orders, myOrders: myOrders, getOrder: getOrder, saveOrder: saveOrder, orderHTML: orderHTML,
    statusHTML: statusHTML, isDone: isDone, METHOD: METHOD, users: users, saveUser: saveUser, me: me, isAdmin: isAdmin, logout: logout, sha: sha,
    wishlist: function () { return P.filter(function (p) { return store.get("wish", []).indexOf(p.id) > -1; }); } };
  applyLang();
})();
