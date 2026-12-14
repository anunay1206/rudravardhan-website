/* RNPL admin editors, shown inside the admin dashboard.
   Products and site settings are edited as a DRAFT kept in this browser (localStorage "rnpl3_draft").
   site.js uses the draft straight away, so every page in this browser shows the changes at once.
   To show them to everyone, Publish downloads products.js and settings.js for upload to GitHub. */
(function () {
  "use strict";
  var A = window.RNPL_ADMIN, KEY = "rnpl3_draft";
  var LIVE_P = window.RNPL_PUBLISHED || window.RNPL_PRODUCTS, LIVE_S = window.RNPL_SETTINGS_PUBLISHED || window.RNPL_SETTINGS || {};
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  var toast = function (m) { if (window.RNPL && window.RNPL.toast) window.RNPL.toast(m); };
  function getDraft() { try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === "object") return d; } catch (e) {} return {}; }
  function putDraft(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; }
    catch (e) { alert("This browser's storage is full. Use smaller photos, or publish and then discard the draft."); return false; }
  }
  function products() { return getDraft().products || clone(LIVE_P); }
  function settings() { return getDraft().settings || clone(LIVE_S); }
  function saveProducts(list) { var d = getDraft(); d.products = list; return putDraft(d); }
  function saveSettings(s) { var d = getDraft(); d.settings = s; return putDraft(d); }
  function changes() {
    var list = products(), byId = function (arr) { var m = {}; arr.forEach(function (p) { m[p.id] = JSON.stringify(p); }); return m; };
    var a = byId(LIVE_P), b = byId(list), out = { added: [], changed: [], removed: [], order: false, settings: false };
    Object.keys(b).forEach(function (k) { if (!(k in a)) out.added.push(k); else if (a[k] !== b[k]) out.changed.push(k); });
    Object.keys(a).forEach(function (k) { if (!(k in b)) out.removed.push(k); });
    out.order = JSON.stringify(LIVE_P.map(function (p) { return p.id; })) !== JSON.stringify(list.map(function (p) { return p.id; })) && !out.added.length && !out.removed.length;
    out.settings = JSON.stringify(settings()) !== JSON.stringify(LIVE_S);
    out.n = out.added.length + out.changed.length + out.removed.length + (out.order ? 1 : 0) + (out.settings ? 1 : 0);
    return out;
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.parentNode.removeChild(a); }, 1000);
  }
  var PFILE = "/* RNPL PRODUCT LIST\n   Easiest way to edit: Admin dashboard → Products, then Publish (download this file and\n   upload it to GitHub, assets/js folder).\n   status: \"available\" (in stock), \"enquiry\" (confirm on enquiry) or \"out\" (out of stock)\n   price: a number such as 120, or null to show \"Price on enquiry\".\n   Add only products and facts that are approved for sale. */\nwindow.RNPL_PRODUCTS = ";
  var SFILE = "/* RNPL SITE SETTINGS\n   Easiest way to edit: Admin dashboard → Site settings, then Publish (download this file and\n   upload it to GitHub, assets/js folder). Leave the announcement empty to hide it. */\nwindow.RNPL_SETTINGS = ";

  // Shrinks an uploaded photo so it fits comfortably in browser storage and loads fast.
  function shrink(file) {
    return new Promise(function (ok, fail) {
      if (!/^image\//.test(file.type)) return fail(new Error("Please choose an image file."));
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 900, s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); fail(new Error("That image could not be read.")); };
      img.src = url;
    });
  }

  /* ================= PRODUCTS ================= */
  window.RNPL_MOUNT_PRODUCTS = function (root) {
    var tab = "products", editing = null, imgs = {};
    var STATUS = { available: "In stock", enquiry: "On enquiry", out: "Out of stock" };
    var catName = function (id) { var c = A.cats.filter(function (c) { return c.id === id; })[0]; return c ? c.en : id; };
    var stockLeft = function (p, s) { if (s.stock == null || s.stock === "") return null; var sold = 0; try { sold = (JSON.parse(localStorage.getItem("rnpl3_sold")) || {})[p.id + "|" + s.w] || 0; } catch (e) {} return Math.max(0, s.stock - sold); };
    var priceText = function (p) { return p.sizes.map(function (s) { var l = stockLeft(p, s); return (s.w || "size TBC") + ": " + (s.price == null ? "on enquiry" : "₹" + s.price) + (l == null ? "" : " (" + (l === 0 ? "sold out" : l + " in stock") + ")"); }).join(" · "); };
    var slug = function (s) { return String(s).toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40); };

    function render() {
      var c = changes();
      root.innerHTML = '<p class="note">Changes are saved as a draft and show <b>immediately in this browser</b> across the whole site. Customers see them only after you publish. ' + (c.n ? "<b>" + c.n + " unpublished change" + (c.n > 1 ? "s" : "") + ".</b>" : "No unpublished changes.") + "</p>" +
        '<div class="admin-tabs" role="tablist">' + [["products", "Catalogue (" + products().length + ")"], ["publish", "Publish" + (c.n ? " (" + c.n + ")" : "")]].map(function (t) { return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>" +
        '<div class="admin-body">' + (editing !== null ? form() : tab === "products" ? listHTML() : publish(c)) + "</div>";
    }
    function listHTML() {
      var list = products();
      return '<div class="btns"><button class="btn" data-act="new">+ Add product</button></div><div class="admin-list">' + (list.length ? list.map(function (p, i) {
        return '<article class="admin-row"><img src="' + esc(p.img || "assets/img/logo.webp") + '" alt="" width="64" height="80"><div><h3>' + esc(p.name.en) + "</h3><p><small>" + esc(catName(p.cat)) + " · " + esc(p.id) + '</small></p><p><span class="status ' + (p.status === "out" ? "bad" : p.status === "available" ? "ok" : "wait") + '">' + STATUS[p.status || "enquiry"] + "</span> " + esc(priceText(p)) + "</p></div>" +
          '<div class="admin-acts"><button class="btn" data-act="edit" data-i="' + i + '">Edit</button><a class="text-btn" href="product.html?id=' + encodeURIComponent(p.id) + '" target="_blank" rel="noopener">View</a><button class="text-btn" data-act="up" data-i="' + i + '" aria-label="Move up"' + (i ? "" : " disabled") + '>↑</button><button class="text-btn" data-act="down" data-i="' + i + '" aria-label="Move down"' + (i < list.length - 1 ? "" : " disabled") + '>↓</button><button class="text-btn danger" data-act="del" data-i="' + i + '">Delete</button></div></article>';
      }).join("") : "<p>No products yet.</p>") + "</div>";
    }
    var field = function (label, name, val, attrs) { return "<label>" + label + '<input name="' + name + '" value="' + esc(val) + '" ' + (attrs || "") + "></label>"; };
    var area = function (label, name, val) { return "<label>" + label + '<textarea name="' + name + '" rows="3">' + esc(val) + "</textarea></label>"; };
    function photoField(key, label, val, optional) {
      var opts = A.images.concat(val && A.images.indexOf(val) < 0 && !/^data:/.test(val) ? [val] : []);
      return '<div class="photo-field"><b>' + label + '</b><div class="photo-row"><img class="photo-prev" data-prev="' + key + '" src="' + esc(val || "assets/img/logo.webp") + '" alt="">' +
        '<div><label class="btn line-btn upload">Upload photo<input type="file" accept="image/*" data-upload="' + key + '" hidden></label>' +
        '<label>or choose an existing image<select name="' + key + '_pick" data-pick="' + key + '">' + (optional ? '<option value="">None</option>' : "") + (/^data:/.test(val) ? '<option value="__upload" selected>Uploaded photo</option>' : "") +
        opts.map(function (im) { return '<option value="' + esc(im) + '"' + (im === val ? " selected" : "") + ">" + esc(im.replace("assets/img/", "")) + "</option>"; }).join("") + "</select></label></div></div></div>";
    }
    function form() {
      var list = products(), p = editing === -1 ? { id: "", cat: A.cats[0].id, status: "enquiry", img: "", photo: "", name: { en: "", hi: "" }, short: { en: "", hi: "" }, overview: { en: "", hi: "" }, uses: { en: "", hi: "" }, character: { en: "", hi: "" }, sizes: [{ w: "", price: null }], otherSizes: false } : list[editing];
      imgs = { img: p.img || "", photo: p.photo && p.photo !== p.img ? p.photo : "" };
      var o = function (k, l) { return '<option value="' + k + '"' + (k === (p.status || "enquiry") ? " selected" : "") + ">" + l + "</option>"; };
      return '<form class="panel form cols" id="pform"><h2 class="full">' + (editing === -1 ? "Add product" : "Edit: " + esc(p.name.en)) + "</h2>" +
        field("Product name (English) *", "name_en", p.name.en, "required") + field("Product name (Hindi)", "name_hi", p.name.hi) +
        field("Web address id" + (editing === -1 ? " (filled automatically)" : ""), "id", p.id, 'pattern="[a-z0-9-]+" title="lowercase letters, numbers and hyphens" ' + (editing === -1 ? "" : "readonly")) +
        '<label>Category<select name="cat">' + A.cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === p.cat ? " selected" : "") + ">" + esc(c.en) + "</option>"; }).join("") + "</select></label>" +
        '<label>Stock status<select name="status">' + o("available", "In stock") + o("enquiry", "On enquiry") + o("out", "Out of stock") + "</select></label>" +
        '<div class="full photos">' + photoField("img", "Main photo *", imgs.img, false) + photoField("photo", "Second photo (optional)", imgs.photo, true) + "<small>Photos are resized automatically. Use clear photos of the real product or pack.</small></div>" +
        '<fieldset class="full"><legend>Pack sizes, prices (₹) and stock</legend><p class="size-head"><span>Pack size</span><span>Price ₹</span><span>Packs in stock</span></p><small>Leave price empty for "on enquiry". Leave stock empty to not track it; 0 = sold out. Each order reduces the stock automatically.</small><div id="sizes">' + p.sizes.map(function (s) { return sizeRow(s, p); }).join("") + '</div><button type="button" class="text-btn" data-act="addsize">+ Add size</button><label class="check"><input type="checkbox" name="otherSizes"' + (p.otherSizes ? " checked" : "") + '> Show "Ask us about other pack sizes"</label></fieldset>' +
        area("Short line (English) *", "short_en", p.short.en) + area("Short line (Hindi)", "short_hi", p.short.hi) +
        area("Description (English)", "overview_en", p.overview && p.overview.en) + area("Description (Hindi)", "overview_hi", p.overview && p.overview.hi) +
        area("Common uses (English)", "uses_en", p.uses && p.uses.en) + area("Common uses (Hindi)", "uses_hi", p.uses && p.uses.hi) +
        field("Key feature (English)", "character_en", p.character && p.character.en) + field("Key feature (Hindi)", "character_hi", p.character && p.character.hi) +
        '<p class="note full">Only add facts that RNPL has confirmed. Do not add health claims, purity percentages or certifications that are not verified.</p>' +
        '<div class="btns full"><button class="btn" type="submit">Save</button><button class="btn line-btn" type="button" data-act="cancel">Cancel</button></div></form>';
    }
    function sizeRow(s, p) { var l = p ? stockLeft(p, s) : null; return '<div class="size-row"><input name="w" value="' + esc(s.w) + '" placeholder="e.g. 100 g" aria-label="Pack size"><input name="price" type="number" min="0" step="1" value="' + (s.price == null ? "" : s.price) + '" placeholder="Price ₹" aria-label="Price"><input name="stock" type="number" min="0" step="1" value="' + (l == null ? "" : l) + '" placeholder="Stock" aria-label="Packs in stock"><button type="button" class="text-btn danger" data-act="rmsize" aria-label="Remove size">✕</button></div>'; }
    function readForm(f) {
      var g = function (n) { return (f.elements[n] ? f.elements[n].value : "").trim(); };
      var sizes = Array.prototype.map.call(f.querySelectorAll(".size-row"), function (r) { var pr = r.querySelector("[name=price]").value.trim(); var st = r.querySelector("[name=stock]").value.trim(); return { w: r.querySelector("[name=w]").value.trim(), price: pr === "" ? null : Math.max(0, Math.round(Number(pr))), stock: st === "" ? null : Math.max(0, Math.round(Number(st))) }; })
        .filter(function (s, i, all) { return s.w || s.price != null || all.length === 1; });
      if (!sizes.length) sizes = [{ w: "", price: null }];
      var se = g("short_en"), sh = g("short_hi") || se;
      return { id: g("id") || slug(g("name_en")), cat: g("cat"), status: g("status"), img: imgs.img, photo: imgs.photo || imgs.img,
        name: { en: g("name_en"), hi: g("name_hi") || g("name_en") }, short: { en: se, hi: sh },
        overview: { en: g("overview_en") || se, hi: g("overview_hi") || g("overview_en") || sh },
        uses: { en: g("uses_en"), hi: g("uses_hi") || g("uses_en") }, character: { en: g("character_en") || se, hi: g("character_hi") || g("character_en") || sh },
        sizes: sizes, otherSizes: f.elements.otherSizes.checked };
    }
    function publish(c) {
      var ln = function (t, a) { return a.length ? "<li><b>" + t + ":</b> " + a.map(esc).join(", ") + "</li>" : ""; };
      return '<div class="panel"><h2>Publish to everyone</h2>' + (c.n ? "<ul>" + ln("Added", c.added) + ln("Changed", c.changed) + ln("Removed", c.removed) + (c.order ? "<li>Product order changed</li>" : "") + (c.settings ? "<li>Site settings changed</li>" : "") + "</ul>" : "<p>Nothing to publish: this browser matches the live website.</p>") +
        '<ol class="steps"><li><button class="btn" data-act="download-p">Download products.js</button> <button class="btn line-btn" data-act="download-s">Download settings.js</button></li>' +
        '<li>Open the GitHub upload page (signed in as the site owner): <a href="https://github.com/' + A.repo + '/upload/main/assets/js" target="_blank" rel="noopener">github.com/' + esc(A.repo) + "/upload/main/assets/js</a></li>" +
        "<li>Drag both downloaded files into the page and press <b>Commit changes</b>.</li><li>Wait 1–2 minutes and refresh. Everyone now sees the changes. This browser goes back to showing the published site automatically.</li></ol>" +
        '<p class="note">Uploaded photos are stored inside products.js. Your developer\'s build tool saves them as separate image files the next time the site is rebuilt.</p><div class="btns"><button class="text-btn danger" data-act="reset">Discard all unpublished changes</button></div></div>';
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var d = b.dataset, i = Number(d.i), list = products();
      if (d.tab) { tab = d.tab; editing = null; render(); return; }
      switch (d.act) {
        case "new": editing = -1; render(); break;
        case "edit": editing = i; render(); break;
        case "cancel": editing = null; render(); break;
        case "up": case "down": var j = d.act === "up" ? i - 1 : i + 1, t = list[i]; list[i] = list[j]; list[j] = t; saveProducts(list); render(); break;
        case "del": if (confirm('Delete "' + list[i].name.en + '"? It disappears from this browser now and from the website after you publish.')) { list.splice(i, 1); saveProducts(list); render(); toast("Product deleted"); } break;
        case "addsize": document.getElementById("sizes").insertAdjacentHTML("beforeend", sizeRow({ w: "", price: null, stock: null })); break;
        case "rmsize": b.closest(".size-row").parentNode.removeChild(b.closest(".size-row")); break;
        case "download-p":
          var out = products().map(function (p) { var c = clone(p); c.sizes.forEach(function (s) { var l = stockLeft(p, s); if (l != null) s.stock = l; }); return c; });
          download("products.js", PFILE + JSON.stringify(out, null, 2) + ";\n", "text/javascript"); break;
        case "download-s": download("settings.js", SFILE + JSON.stringify(settings(), null, 2) + ";\n", "text/javascript"); break;
        case "reset": if (confirm("Discard all unpublished product and settings changes in this browser?")) { try { localStorage.removeItem(KEY); } catch (er) {} location.reload(); } break;
      }
    });
    root.addEventListener("change", function (e) {
      var up = e.target.closest("[data-upload]"), pick = e.target.closest("[data-pick]");
      if (up && up.files[0]) {
        var key = up.dataset.upload;
        shrink(up.files[0]).then(function (url) { imgs[key] = url; root.querySelector('[data-prev="' + key + '"]').src = url; var s = root.querySelector('[data-pick="' + key + '"]'); if (!s.querySelector('[value="__upload"]')) s.insertAdjacentHTML("afterbegin", '<option value="__upload">Uploaded photo</option>'); s.value = "__upload"; }, function (err) { alert(err.message); });
      } else if (pick && pick.value !== "__upload") {
        imgs[pick.dataset.pick] = pick.value; root.querySelector('[data-prev="' + pick.dataset.pick + '"]').src = pick.value || "assets/img/logo.webp";
      }
    });
    root.addEventListener("submit", function (e) {
      e.preventDefault();
      var list = products(), p = readForm(e.target);
      if (!p.name.en) return alert("Please add the product name in English.");
      if (!p.id) return alert("Please add a web address id (lowercase letters, numbers and hyphens).");
      if (!p.img) return alert("Please upload a main photo or choose an existing image.");
      if (!p.short.en) return alert("Please add a short line in English.");
      if (editing === -1 && list.some(function (x) { return x.id === p.id; })) return alert("That web address id is already used. Change it slightly.");
      if (editing === -1) list.push(p); else list[editing] = p;
      if (!saveProducts(list)) return;
      try { var sold = JSON.parse(localStorage.getItem("rnpl3_sold")) || {}; Object.keys(sold).forEach(function (k) { if (k.indexOf(p.id + "|") === 0) delete sold[k]; }); localStorage.setItem("rnpl3_sold", JSON.stringify(sold)); } catch (er) {}
      editing = null; render(); window.scrollTo(0, 0); toast("Saved. Visible now in this browser; publish to show everyone.");
    });
    render();
  };

  /* ================= SITE SETTINGS ================= */
  window.RNPL_MOUNT_SETTINGS = function (root) {
    function deliveryFields(s) {
      var d = s.delivery || (window.RNPL_SETTINGS_PUBLISHED || {}).delivery, g = s.gst || { registered: false, rate: 5 };
      if (!d) return "";
      var num = function (name, val, label) { return "<label>" + label + '<input type="number" min="0" step="1" name="' + name + '" value="' + esc(val) + '"></label>'; };
      return '<h2 class="full">Delivery charges</h2><p class="full"><small>Ships from ' + esc(d.from) + '. The customer\'s PIN code picks the zone. Charge = first ' + esc(d.slab) + " g price, plus the extra price for each further " + esc(d.slab) + " g. Parcel weight = pack sizes in the cart + packing weight.</small></p>" +
        '<div class="full table-wrap"><table class="spec zone-table"><tr><th>Zone</th><th>PIN codes starting with</th><th>First ' + esc(d.slab) + " g (₹)</th><th>Each extra " + esc(d.slab) + " g (₹)</th><th>Days</th></tr>" +
        d.zones.map(function (z, i) { return "<tr><td>" + esc(z.en) + '</td><td><input name="zp' + i + '" value="' + esc(z.prefixes.join(", ")) + '" placeholder="all other PIN codes" ' + (z.prefixes.length ? "" : "disabled") + '></td><td><input type="number" min="0" name="zb' + i + '" value="' + z.base + '"></td><td><input type="number" min="0" name="ze' + i + '" value="' + z.extra + '"></td><td><input name="zd' + i + '" value="' + esc(z.days) + '"></td></tr>'; }).join("") + "</table></div>" +
        num("free", d.freeAbove, "Free delivery above (₹, 0 = never free)") + num("cod", d.codFee, "Cash on delivery fee (₹, 0 = none)") + num("packing", d.packing, "Packing weight added to each parcel (g)") +
        '<h2 class="full">GST</h2><label class="check full"><input type="checkbox" name="gst_on"' + (g.registered ? " checked" : "") + "> RNPL is GST-registered (show GST included in prices on cart, orders and receipts)</label>" +
        num("gst_rate", g.rate, "GST rate (%)") + '<p class="full"><small>Prices are treated as GST-inclusive, as MRP is in India. Confirm the rate for each product (HSN code) with your CA. Most spices are 5%.</small></p>';
    }
    function readDelivery(f, s) {
      var d = JSON.parse(JSON.stringify(s.delivery || (window.RNPL_SETTINGS_PUBLISHED || {}).delivery || null)); if (!d) return {};
      var n = function (k, dflt) { var v = Number(f.elements[k] ? f.elements[k].value : dflt); return isFinite(v) && v >= 0 ? Math.round(v) : dflt; };
      d.zones.forEach(function (z, i) {
        if (z.prefixes.length && f.elements["zp" + i]) z.prefixes = f.elements["zp" + i].value.split(/[\s,]+/).filter(function (x) { return /^\d{1,6}$/.test(x); });
        z.base = n("zb" + i, z.base); z.extra = n("ze" + i, z.extra); z.days = f.elements["zd" + i].value.trim() || z.days;
      });
      d.freeAbove = n("free", d.freeAbove); d.codFee = n("cod", d.codFee); d.packing = n("packing", d.packing);
      return { delivery: d, gst: { registered: f.elements.gst_on.checked, rate: n("gst_rate", 5) } };
    }
    // Coupons: one row each. Leave the code empty to delete a row. Two empty rows are always shown for new coupons.
    function couponFields(s) {
      var cs = (s.coupons || []).concat([{}, {}]);
      return '<h2 class="full">Coupons</h2><p class="full"><small>Customers type the code in the cart or at checkout. Percent coupons can have a maximum discount. Leave "Valid until" empty for no end date. Clear the code to delete a coupon.</small></p>' +
        '<div class="full table-wrap"><table class="spec zone-table"><tr><th>Code</th><th>Type</th><th>Value</th><th>Min. order (₹)</th><th>Max. discount (₹)</th><th>Valid until</th><th>On</th></tr>' +
        cs.map(function (c, i) {
          return '<tr><td><input name="cc' + i + '" value="' + esc(c.code || "") + '" maxlength="20" pattern="[A-Za-z0-9]+" title="letters and numbers only" placeholder="e.g. DIWALI10"></td>' +
            '<td><select name="ct' + i + '"><option value="percent"' + (c.type !== "flat" ? " selected" : "") + '>% off</option><option value="flat"' + (c.type === "flat" ? " selected" : "") + '>₹ off</option></select></td>' +
            '<td><input type="number" min="0" name="cv' + i + '" value="' + esc(c.value == null ? "" : c.value) + '"></td><td><input type="number" min="0" name="cm' + i + '" value="' + esc(c.min || "") + '"></td>' +
            '<td><input type="number" min="0" name="cx' + i + '" value="' + esc(c.max || "") + '"></td><td><input type="date" name="cu' + i + '" value="' + esc(c.until || "") + '"></td>' +
            '<td><input type="checkbox" name="ca' + i + '"' + (c.active !== false ? " checked" : "") + ' aria-label="Coupon active"></td></tr>';
        }).join("") + "</table></div>";
    }
    function readCoupons(f) {
      var out = [], seen = {};
      for (var i = 0; f.elements["cc" + i]; i++) {
        var code = f.elements["cc" + i].value.trim().toUpperCase(), v = Number(f.elements["cv" + i].value);
        if (!code || seen[code] || !(v > 0)) continue; seen[code] = 1;
        var c = { code: code, type: f.elements["ct" + i].value, value: v, active: f.elements["ca" + i].checked };
        if (c.type === "percent" && c.value > 90) c.value = 90;
        var m = Number(f.elements["cm" + i].value), x = Number(f.elements["cx" + i].value), u = f.elements["cu" + i].value;
        if (m > 0) c.min = m; if (x > 0) c.max = x; if (u) c.until = u;
        out.push(c);
      }
      return out;
    }
    function render() {
      var s = settings(), an = s.announcement || {}, h = s.hero || { title: {}, text: {} };
      var f = function (label, name, val, attrs) { return "<label>" + label + '<input name="' + name + '" value="' + esc(val || "") + '" ' + (attrs || "") + "></label>"; };
      root.innerHTML = '<form class="panel form cols" id="sform"><h2 class="full">Contact details</h2>' +
        f("Contact person", "person", s.person) + f("Phone (as shown)", "phone", s.phone, "required") +
        f("WhatsApp number (with 91, digits only)", "whatsapp", s.whatsapp, 'required pattern="91[6-9][0-9]{9}" title="91 followed by the 10-digit mobile number"') + f("Email", "email", s.email, 'type="email" required') +
        f("Address line 1", "addr1", (s.address || [])[0]) + f("Address line 2", "addr2", (s.address || [])[1]) +
        '<h2 class="full">Announcement bar</h2><p class="full"><small>Shown in the green bar at the top of every page. Leave both empty to hide it.</small></p>' +
        f("Announcement (English)", "an_en", an.en) + f("Announcement (Hindi)", "an_hi", an.hi) +
        '<h2 class="full">Home page headline</h2>' + f("Headline (English)", "ht_en", h.title.en, "required") + f("Headline (Hindi)", "ht_hi", h.title.hi) +
        '<label>Text under headline (English)<textarea name="hx_en" rows="3">' + esc(h.text.en) + '</textarea></label><label>Text under headline (Hindi)<textarea name="hx_hi" rows="3">' + esc(h.text.hi) + "</textarea></label>" +
        deliveryFields(s) + couponFields(s) +
        '<div class="btns full"><button class="btn" type="submit">Save settings</button></div><p class="note full">Saved settings show immediately in this browser. Use Products → Publish to send them to everyone.</p></form>';
    }
    root.addEventListener("submit", function (e) {
      e.preventDefault();
      var g = function (n) { return e.target.elements[n].value.trim(); };
      var s = { person: g("person"), phone: g("phone"), whatsapp: g("whatsapp").replace(/\D/g, ""), email: g("email"), address: [g("addr1"), g("addr2")].filter(Boolean),
        announcement: { en: g("an_en"), hi: g("an_hi") || g("an_en") }, hero: { title: { en: g("ht_en"), hi: g("ht_hi") || g("ht_en") }, text: { en: g("hx_en"), hi: g("hx_hi") || g("hx_en") } } };
      var dg = readDelivery(e.target, settings()); if (dg.delivery) { s.delivery = dg.delivery; s.gst = dg.gst; }
      s.coupons = readCoupons(e.target);
      if (saveSettings(s)) { toast("Settings saved. Refresh any page to see them."); render(); }
    });
    render();
  };
})();
