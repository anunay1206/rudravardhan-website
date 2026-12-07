/* RNPL dashboard: one page, two views.
   Customers: overview, orders, wishlist, profile, password.
   Admin (demo login): overview, all orders with status updates, customers, products.
   DEMO MODE: all data lives in this browser until a database is connected. */
(function () {
  "use strict";
  var R = window.RNPL, root = document.getElementById("dash");
  if (!R || !root) return;
  var esc = R.esc, L = R.L, tab = "overview";
  var STAGE_KEYS = ["placed", "confirmed", "processing", "shipped", "out", "delivered", "cancelled"];
  var STAGE_EN = ["Order Placed", "Order Confirmed", "Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
  var tabs = function (list) { return '<div class="admin-tabs" role="tablist">' + list.map(function (t) { return '<button role="tab" data-dtab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + "</button>"; }).join("") + '<button class="logout" data-logout>' + L("Log out", "लॉग आउट") + "</button></div>"; };
  var tile = function (n, label) { return '<div class="tile"><b>' + n + "</b><span>" + label + "</span></div>"; };
  var inProgress = function (o) { return R.isDone(o) && o.stage !== "delivered" && o.stage !== "cancelled"; };

  function customer(u) {
    var os = R.myOrders().slice().reverse(), wish = R.wishlist();
    var body;
    if (tab === "orders") body = os.length ? '<div class="orders">' + os.map(R.orderHTML).join("") + "</div>" : empty(L("You have no orders yet.", "अभी कोई ऑर्डर नहीं है।"));
    else if (tab === "wishlist") body = wish.length ? '<div class="grid" id="dgrid"></div>' : empty(L("No saved products yet. Tap the heart on a product to keep it here.", "अभी कोई उत्पाद सेव नहीं है। उत्पाद पर दिल का निशान दबाएं।"));
    else if (tab === "profile") body = profileForm(u) + passwordForm();
    else body = '<div class="tiles">' + tile(os.length, L("Orders", "ऑर्डर")) + tile(os.filter(inProgress).length, L("In progress", "प्रक्रिया में")) + tile(wish.length, L("Wishlist", "विशलिस्ट")) + "</div>" +
      (os.length ? "<h2>" + L("Latest order", "हाल का ऑर्डर") + "</h2>" + R.orderHTML(os[0]) : empty(L("Your orders will appear here.", "आपके ऑर्डर यहाँ दिखेंगे।")));
    root.innerHTML = "<p class=\"lead\">" + L("Hello, ", "नमस्ते, ") + esc(u.name) + "</p>" + tabs([["overview", L("Overview", "सारांश")], ["orders", L("My orders", "मेरे ऑर्डर") + " (" + os.length + ")"], ["wishlist", L("Wishlist", "विशलिस्ट")], ["profile", L("Profile and password", "प्रोफ़ाइल और पासवर्ड")]]) + '<div class="admin-body">' + body + "</div>";
    var g = document.getElementById("dgrid"); if (g) R.grid(g, wish);
  }
  function empty(t) { return '<div class="panel empty"><p>' + t + "</p>" + '<a class="btn" href="shop.html">' + L("Browse products", "उत्पाद देखें") + "</a></div>"; }
  function inp(label, name, val, attrs) { return "<label>" + label + '<input name="' + name + '" value="' + esc(val || "") + '" ' + (attrs || "") + "></label>"; }
  function profileForm(u) {
    var a = u.address || {};
    return '<form class="panel form cols" id="profile"><h2 class="full">' + L("Profile and delivery address", "प्रोफ़ाइल और डिलीवरी पता") + "</h2>" + inp(L("Full name", "पूरा नाम") + " *", "name", u.name, "required") + inp(L("Mobile number", "मोबाइल नंबर") + " *", "phone", u.phone, 'required inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10"') +
      inp(L("Email address", "ईमेल"), "email", u.email, 'type="email"') + inp(L("Address", "पता"), "address", a.address, 'class="full"') + inp(L("City", "शहर"), "city", a.city) + inp(L("State", "राज्य"), "state", a.state) + inp(L("PIN code", "पिन कोड"), "pin", a.pin, 'inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6"') +
      '<p class="form-error full" hidden></p><div class="btns full"><button class="btn" type="submit">' + L("Save", "सेव करें") + "</button></div></form>";
  }
  function passwordForm() {
    return '<form class="panel form" id="pw" style="margin-top:18px"><h2>' + L("Change password", "पासवर्ड बदलें") + "</h2>" + inp(L("Current password", "मौजूदा पासवर्ड"), "old", "", 'type="password" required autocomplete="current-password"') +
      inp(L("New password (at least 6 characters)", "नया पासवर्ड (कम से कम 6 अक्षर)"), "nw", "", 'type="password" required minlength="6" autocomplete="new-password"') + '<p class="form-error" hidden></p><div class="btns"><button class="btn" type="submit">' + L("Update password", "पासवर्ड बदलें") + "</button></div></form>";
  }

  /* ---- admin ---- */
  function admin() {
    var os = R.orders().slice().reverse(), us = R.users();
    var paid = os.filter(function (o) { return o.status === "paid"; }).length, cod = os.filter(function (o) { return o.status === "cod"; }).length;
    var body;
    if (tab === "orders") body = ordersTable(os);
    else if (tab === "customers") body = customersTable(us, os);
    else if (tab === "products") body = '<div id="admin"></div>';
    else body = '<div class="tiles">' + tile(os.length, "Orders") + tile(paid, "Paid (test)") + tile(cod, "Cash on delivery") + tile(os.filter(function (o) { return o.status === "awaiting" || o.status === "failed"; }).length, "Awaiting payment") + tile(os.filter(inProgress).length, "To fulfil") + tile(us.length, "Customers") + tile(R.P.length, "Products") + "</div>" +
      "<h2>Recent orders</h2>" + (os.length ? ordersTable(os.slice(0, 5), true) : "<p>No orders yet.</p>");
    root.innerHTML = '<p class="alert">Demo admin: it shows only data saved in this browser, and the admin123 login is not secure. Connect a database and change the admin password before real use.</p>' +
      tabs([["overview", "Overview"], ["orders", "Orders (" + os.length + ")"], ["customers", "Customers (" + us.length + ")"], ["products", "Products"]]) + '<div class="admin-body">' + body + "</div>";
    if (tab === "products" && window.RNPL_MOUNT_PRODUCTS) window.RNPL_MOUNT_PRODUCTS(document.getElementById("admin"));
  }
  function stageSelect(o) {
    if (!R.isDone(o)) return "<small>Waiting for payment</small>";
    var cur = o.stage || "placed";
    return '<select data-stage="' + esc(o.id) + '" aria-label="Order status">' + STAGE_KEYS.map(function (k, i) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + STAGE_EN[i] + "</option>"; }).join("") + "</select>";
  }
  function ordersTable(os, short) {
    if (!os.length) return "<p>No orders yet.</p>";
    return (short ? "" : '<div class="btns"><button class="btn line-btn" data-csv>Download orders (CSV)</button></div>') + '<div class="table-wrap"><table class="spec admin-table"><tr><th>Order</th><th>Customer</th><th>Items</th><th>Payment</th><th>Status</th><th>Total</th></tr>' +
      os.map(function (o) {
        return "<tr><td><b>" + esc(o.id) + "</b><br><small>" + esc(new Date(o.date).toLocaleString("en-IN")) + "</small></td><td>" + esc(o.c.name) + "<br><small>" + esc(o.c.phone) + "<br>" + esc([o.c.city, o.c.state].join(", ")) + "</small></td><td>" +
          o.items.map(function (i) { return esc(i.name) + " (" + esc(i.w || "TBC") + ") × " + i.qty; }).join("<br>") + "</td><td>" + R.statusHTML(o) + (o.method ? "<br><small>" + esc(R.METHOD[o.method][0]) + "</small>" : "") + "</td><td>" + stageSelect(o) + "</td><td>" + (o.total == null ? "TBC" : R.money(o.total)) + "</td></tr>";
      }).join("") + "</table></div>";
  }
  function customersTable(us, os) {
    if (!us.length) return "<p>No customer accounts yet.</p>";
    return '<div class="table-wrap"><table class="spec admin-table"><tr><th>Name</th><th>Mobile</th><th>Email</th><th>Joined</th><th>Orders</th><th>City</th></tr>' + us.slice().reverse().map(function (u) {
      var n = os.filter(function (o) { return o.uid === u.id; }).length;
      return "<tr><td>" + esc(u.name) + "</td><td>" + esc(u.phone) + "</td><td>" + esc(u.email || "—") + "</td><td>" + esc(new Date(u.created).toLocaleDateString("en-IN")) + "</td><td>" + n + "</td><td>" + esc((u.address && u.address.city) || "—") + "</td></tr>";
    }).join("") + "</table></div>";
  }
  function csv() {
    var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
    var rows = ["Order,Date,Payment,Status,Method,Name,Mobile,Email,Address,City,State,PIN,Items,Total"].concat(R.orders().map(function (o) {
      return [o.id, o.date, o.status, o.stage || "", o.method || "", o.c.name, o.c.phone, o.c.email, o.c.address, o.c.city, o.c.state, o.c.pin, o.items.map(function (x) { return x.name + " (" + (x.w || "TBC") + ") x" + x.qty; }).join("; "), o.total == null ? "" : o.total].map(q).join(",");
    }));
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" })); a.download = "rnpl-orders.csv"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }

  function render() {
    if (R.isAdmin()) return admin();
    var u = R.me();
    if (!u) { location.replace("login.html?next=dashboard.html"); return; }
    customer(u);
  }
  window.RNPL_DASH_RENDER = function () { if (tab !== "products") render(); };

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.dtab) { tab = b.dataset.dtab; render(); }
    else if ("logout" in b.dataset) R.logout();
    else if ("csv" in b.dataset) csv();
  });
  root.addEventListener("change", function (e) {
    var s = e.target.closest("[data-stage]"); if (!s || !R.isAdmin()) return;
    var o = R.getOrder(s.dataset.stage); if (!o) return;
    o.stage = s.value; o.stageAt = new Date().toISOString(); R.saveOrder(o); R.toast("Order " + o.id + " → " + s.options[s.selectedIndex].text);
  });
  root.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, u = R.me(), err = function (m) { var el = f.querySelector(".form-error"); el.textContent = m; el.hidden = false; };
    if (!u) return;
    var g = function (n) { return (f.elements[n] ? f.elements[n].value : "").trim(); };
    if (f.id === "profile") {
      var ph = g("phone"), em = g("email").toLowerCase();
      var clash = R.users().some(function (x) { return x.id !== u.id && (x.phone === ph || (em && x.email === em)); });
      if (clash) return err(L("Another account already uses this mobile number or email.", "यह मोबाइल या ईमेल दूसरे खाते में है।"));
      u.name = g("name"); u.phone = ph; u.email = em; u.address = { address: g("address"), city: g("city"), state: g("state"), pin: g("pin") };
      R.saveUser(u); R.toast(L("Profile saved", "प्रोफ़ाइल सेव हुई")); render();
    } else if (f.id === "pw") {
      R.sha(u.salt + "|" + g("old")).then(function (h) {
        if (h !== u.hash) return err(L("Current password is wrong.", "मौजूदा पासवर्ड गलत है।"));
        var nw = f.elements.nw.value; if (nw.length < 6) return err(L("New password must be at least 6 characters.", "नया पासवर्ड कम से कम 6 अक्षरों का हो।"));
        return R.sha(u.salt + "|" + nw).then(function (h2) { u.hash = h2; R.saveUser(u); R.toast(L("Password updated", "पासवर्ड बदला गया")); render(); });
      });
    }
  });
  render();
})();
