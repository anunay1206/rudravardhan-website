/* RNPL admin: edit the product list in the browser, then download products.js and
   upload it to GitHub. This page cannot change the live site by itself, so it needs
   no password: publishing still requires the GitHub account. Orders shown here are
   only the ones saved in this browser (there is no server yet). */
(function () {
  "use strict";
  var A = window.RNPL_ADMIN, LIVE = window.RNPL_PRODUCTS, KEY = "rnpl_admin_draft";
  var root = document.getElementById("admin");
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  var load = function () { try { var d = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(d)) return d; } catch (e) {} return clone(LIVE); };
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} };
  var list = load(), tab = "products", editing = null;
  var STATUS = { available: "In stock", enquiry: "On enquiry", out: "Out of stock" };
  var catName = function (id) { var c = A.cats.filter(function (c) { return c.id === id; })[0]; return c ? c.en : id; };
  var priceText = function (p) { return p.sizes.map(function (s) { return (s.w || "size TBC") + ": " + (s.price == null ? "on enquiry" : "₹" + s.price); }).join(" · "); };

  function changes() {
    var byId = function (arr) { var m = {}; arr.forEach(function (p) { m[p.id] = JSON.stringify(p); }); return m; };
    var a = byId(LIVE), b = byId(list), out = { added: [], changed: [], removed: [] };
    Object.keys(b).forEach(function (k) { if (!(k in a)) out.added.push(k); else if (a[k] !== b[k]) out.changed.push(k); });
    Object.keys(a).forEach(function (k) { if (!(k in b)) out.removed.push(k); });
    if (!out.added.length && !out.changed.length && !out.removed.length && JSON.stringify(LIVE.map(function (p) { return p.id; })) !== JSON.stringify(list.map(function (p) { return p.id; }))) out.changed.push("order of products");
    return out;
  }
  function count(c) { return c.added.length + c.changed.length + c.removed.length; }

  function render() {
    var c = changes(), n = count(c);
    root.innerHTML = '<p class="note">This dashboard edits a draft saved in this browser. Nothing changes on the website until you publish. ' + (n ? "<b>" + n + " unpublished change" + (n > 1 ? "s" : "") + ".</b>" : "No unpublished changes.") + "</p>" +
      '<div class="admin-tabs" role="tablist">' + [["products", "Products (" + list.length + ")"], ["orders", "Orders on this device"], ["publish", "Publish" + (n ? " (" + n + ")" : "")]].map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>" +
      '<div class="admin-body">' + (editing !== null ? form() : tab === "products" ? products() : tab === "orders" ? orders() : publish(c)) + "</div>";
  }
  function products() {
    if (!list.length) return '<p>No products. <button class="btn" data-act="new">Add product</button></p>';
    return '<div class="btns"><button class="btn" data-act="new">+ Add product</button></div><div class="admin-list">' + list.map(function (p, i) {
      return '<article class="admin-row"><img src="' + esc(p.img || "assets/img/logo.webp") + '" alt="" width="64" height="80"><div><h3>' + esc(p.name.en) + "</h3><p><small>" + esc(catName(p.cat)) + " · " + esc(p.id) + '</small></p><p><span class="status ' + (p.status === "out" ? "bad" : p.status === "available" ? "ok" : "wait") + '">' + STATUS[p.status || "enquiry"] + "</span> " + esc(priceText(p)) + "</p></div>" +
        '<div class="admin-acts"><button class="btn" data-act="edit" data-i="' + i + '">Edit</button><button class="text-btn" data-act="up" data-i="' + i + '" aria-label="Move up"' + (i ? "" : " disabled") + '>↑</button><button class="text-btn" data-act="down" data-i="' + i + '" aria-label="Move down"' + (i < list.length - 1 ? "" : " disabled") + '>↓</button><button class="text-btn danger" data-act="del" data-i="' + i + '">Delete</button></div></article>';
    }).join("") + "</div>";
  }
  function field(label, name, val, attrs) { return '<label>' + label + '<input name="' + name + '" value="' + esc(val) + '" ' + (attrs || "") + "></label>"; }
  function area(label, name, val) { return '<label>' + label + '<textarea name="' + name + '" rows="3">' + esc(val) + "</textarea></label>"; }
  function form() {
    var p = editing === -1 ? { id: "", cat: A.cats[0].id, status: "enquiry", img: A.images[0], name: { en: "", hi: "" }, short: { en: "", hi: "" }, overview: { en: "", hi: "" }, uses: { en: "", hi: "" }, character: { en: "", hi: "" }, sizes: [{ w: "", price: null }], otherSizes: false } : list[editing];
    var o = function (k, l) { return '<option value="' + esc(k) + '"' + (k === p.status ? " selected" : "") + ">" + l + "</option>"; };
    return '<form class="panel form cols" id="pform"><h2 class="full">' + (editing === -1 ? "Add product" : "Edit: " + esc(p.name.en)) + "</h2>" +
      field("Product name (English) *", "name_en", p.name.en, "required") + field("Product name (Hindi)", "name_hi", p.name.hi) +
      field("Web address id *", "id", p.id, 'required pattern="[a-z0-9-]+" title="lowercase letters, numbers and hyphens" ' + (editing === -1 ? "" : "readonly")) +
      '<label>Category<select name="cat">' + A.cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === p.cat ? " selected" : "") + ">" + esc(c.en) + "</option>"; }).join("") + "</select></label>" +
      '<label>Stock status<select name="status">' + o("available", "In stock") + o("enquiry", "On enquiry") + o("out", "Out of stock") + "</select></label>" +
      '<label>Pack image<select name="img">' + A.images.concat(A.images.indexOf(p.img) < 0 && p.img ? [p.img] : []).map(function (im) { return '<option value="' + esc(im) + '"' + (im === p.img ? " selected" : "") + ">" + esc(im.replace("assets/img/", "")) + "</option>"; }).join("") + "</select></label>" +
      '<fieldset class="full"><legend>Pack sizes and prices (₹, leave empty for "on enquiry")</legend><div id="sizes">' + p.sizes.map(sizeRow).join("") + '</div><button type="button" class="text-btn" data-act="addsize">+ Add size</button><label class="check"><input type="checkbox" name="otherSizes"' + (p.otherSizes ? " checked" : "") + "> Show \"Ask us about other pack sizes\"</label></fieldset>" +
      area("Short line (English) *", "short_en", p.short.en) + area("Short line (Hindi)", "short_hi", p.short.hi) +
      area("Overview (English)", "overview_en", p.overview && p.overview.en) + area("Overview (Hindi)", "overview_hi", p.overview && p.overview.hi) +
      area("Common uses (English)", "uses_en", p.uses && p.uses.en) + area("Common uses (Hindi)", "uses_hi", p.uses && p.uses.hi) +
      field("Key feature (English)", "character_en", p.character && p.character.en) + field("Key feature (Hindi)", "character_hi", p.character && p.character.hi) +
      '<p class="note full">Only add facts that RNPL has confirmed. Do not add health claims, purity percentages or certifications that are not verified.</p>' +
      '<div class="btns full"><button class="btn" type="submit">Save to draft</button><button class="btn line-btn" type="button" data-act="cancel">Cancel</button></div></form>';
  }
  function sizeRow(s) { return '<div class="size-row"><input name="w" value="' + esc(s.w) + '" placeholder="e.g. 100 g" aria-label="Pack size"><input name="price" type="number" min="0" step="1" value="' + (s.price == null ? "" : s.price) + '" placeholder="Price ₹" aria-label="Price"><button type="button" class="text-btn danger" data-act="rmsize" aria-label="Remove size">✕</button></div>'; }
  function readForm(f) {
    var g = function (n) { return (f.elements[n] ? f.elements[n].value : "").trim(); };
    var sizes = Array.prototype.map.call(f.querySelectorAll(".size-row"), function (r) { var pr = r.querySelector("[name=price]").value.trim(); return { w: r.querySelector("[name=w]").value.trim(), price: pr === "" ? null : Math.round(Number(pr)) }; });
    if (!sizes.length) sizes = [{ w: "", price: null }];
    var old = editing === -1 ? {} : list[editing];
    return { id: g("id"), cat: g("cat"), status: g("status"), img: g("img"), photo: old.photo && old.img === g("img") ? old.photo : g("img"),
      name: { en: g("name_en"), hi: g("name_hi") || g("name_en") }, short: { en: g("short_en"), hi: g("short_hi") || g("short_en") },
      overview: { en: g("overview_en") || g("short_en"), hi: g("overview_hi") || g("short_hi") || g("overview_en") || g("short_en") },
      uses: { en: g("uses_en"), hi: g("uses_hi") || g("uses_en") }, character: { en: g("character_en") || g("short_en"), hi: g("character_hi") || g("character_en") || g("short_hi") || g("short_en") },
      sizes: sizes, otherSizes: f.elements.otherSizes.checked };
  }
  function orders() {
    var os = []; try { os = JSON.parse(localStorage.getItem("rnpl3_orders")) || []; } catch (e) {}
    if (!os.length) return "<p>No orders in this browser yet. Orders from customers will appear here once the site has a server and login.</p>";
    return '<p class="note">These are only the orders placed in this browser (for testing). Customer orders reach you on WhatsApp until a server is added.</p><div class="btns"><button class="btn line-btn" data-act="csv">Download as spreadsheet (CSV)</button></div><div class="table-wrap"><table class="spec"><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Status</th></tr>' +
      os.slice().reverse().map(function (o) { return "<tr><td>" + esc(o.id) + "</td><td>" + esc(new Date(o.date).toLocaleString("en-IN")) + "</td><td>" + esc(o.c.name) + "<br><small>" + esc(o.c.phone) + "</small></td><td>" + o.items.map(function (i) { return esc(i.name) + " × " + i.qty; }).join("<br>") + "</td><td>" + esc(o.status) + "</td></tr>"; }).join("") + "</table></div>";
  }
  function publish(c) {
    var n = count(c);
    var ln = function (t, a) { return a.length ? "<li><b>" + t + ":</b> " + a.map(esc).join(", ") + "</li>" : ""; };
    return '<div class="panel"><h2>Publish to the website</h2>' + (n ? "<ul>" + ln("Added", c.added) + ln("Changed", c.changed) + ln("Removed", c.removed) + "</ul>" : "<p>The draft matches the live website.</p>") +
      '<ol class="steps"><li><button class="btn" data-act="download">Download products.js</button></li><li>Open the GitHub upload page (sign in as the site owner): <a href="https://github.com/' + A.repo + '/upload/main/assets/js" target="_blank" rel="noopener">github.com/' + esc(A.repo) + "/upload/main/assets/js</a></li><li>Drag the downloaded <b>products.js</b> into the page, then press <b>Commit changes</b>.</li><li>Wait about 2 minutes. The website rebuilds itself with your changes.</li></ol>" +
      '<p class="note">New products use the chosen pack image. Send new product photos to your developer to create a proper pack image.</p><div class="btns"><button class="text-btn danger" data-act="reset">Discard draft and reload the live product list</button></div></div>';
  }
  function file() {
    return "/* RNPL PRODUCT LIST\n   Easiest way to edit: open admin.html on the website, make changes, download this file,\n   then upload it to GitHub (assets/js folder). The site rebuilds itself.\n   status: \"available\" (in stock), \"enquiry\" (confirm on enquiry) or \"out\" (out of stock)\n   price: a number such as 120, or null to show \"Price on enquiry\".\n   Add only products and facts that are approved for sale. */\nwindow.RNPL_PRODUCTS = " + JSON.stringify(list, null, 2) + ";\n";
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var d = b.dataset, i = Number(d.i);
    if (d.tab) { tab = d.tab; editing = null; render(); return; }
    switch (d.act) {
      case "new": editing = -1; render(); break;
      case "edit": editing = i; render(); break;
      case "cancel": editing = null; render(); break;
      case "up": case "down": var j = d.act === "up" ? i - 1 : i + 1; var t = list[i]; list[i] = list[j]; list[j] = t; save(); render(); break;
      case "del": if (confirm('Delete "' + list[i].name.en + '" from the draft?')) { list.splice(i, 1); save(); render(); } break;
      case "addsize": document.getElementById("sizes").insertAdjacentHTML("beforeend", sizeRow({ w: "", price: null })); break;
      case "rmsize": b.closest(".size-row").remove(); break;
      case "download": download("products.js", file(), "text/javascript"); break;
      case "reset": if (confirm("Discard all unpublished changes?")) { try { localStorage.removeItem(KEY); } catch (er) {} list = clone(LIVE); render(); } break;
      case "csv":
        var os = JSON.parse(localStorage.getItem("rnpl3_orders") || "[]"), q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
        download("rnpl-orders.csv", ["Order,Date,Status,Method,Name,Mobile,Email,Address,City,State,PIN,Items"].concat(os.map(function (o) { return [o.id, o.date, o.status, o.method, o.c.name, o.c.phone, o.c.email, o.c.address, o.c.city, o.c.state, o.c.pin, o.items.map(function (x) { return x.name + " (" + (x.w || "TBC") + ") x" + x.qty; }).join("; ")].map(q).join(","); })).join("\n"), "text/csv");
        break;
    }
  });
  root.addEventListener("submit", function (e) {
    e.preventDefault();
    var p = readForm(e.target);
    if (editing === -1 && list.some(function (x) { return x.id === p.id; })) { alert("That web address id is already used. Choose another."); return; }
    if (!p.short.en) { alert("Please add a short line in English."); return; }
    if (editing === -1) list.push(p); else list[editing] = p;
    editing = null; save(); render(); window.scrollTo(0, 0);
  });
  render();
})();
