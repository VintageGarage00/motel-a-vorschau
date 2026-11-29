(function () {
  "use strict";
  var d = document, root = d.documentElement;
  root.classList.remove("no-js");
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* Preview bar height */
  var pbar = $("#pbar");
  function setBar() { if (pbar) root.style.setProperty("--barh", pbar.offsetHeight + "px"); }
  setBar(); window.addEventListener("resize", setBar);

  /* Header + sticky bar */
  var hdr = $("#hdr"), mbar = $("#mbar");
  function onScroll() {
    var y = window.scrollY || 0;
    if (hdr) hdr.classList.toggle("scrolled", y > 40);
    if (mbar) mbar.classList.toggle("show", y > window.innerHeight * 0.55);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Menu */
  var menu = $("#menu"), burger = $("#burger"), mclose = $("#menuClose");
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("open", open);
    burger && burger.setAttribute("aria-expanded", open ? "true" : "false");
    d.body.style.overflow = open ? "hidden" : "";
    if (open && mclose) mclose.focus();
  }
  burger && burger.addEventListener("click", function () { setMenu(true); });
  mclose && mclose.addEventListener("click", function () { setMenu(false); });
  menu && $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); closeLb(); } });

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* V4: split section headings into words */
  if (!reduce) $$(".rv h2, h2.rv").forEach(function (h) {
    if (h.closest(".hero") || h.dataset.split) return; h.dataset.split = "1";
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { f.appendChild(d.createTextNode(" ")); return; }
            var w = d.createElement("span"); w.className = "w";
            var i = d.createElement("span"); i.style.setProperty("--i", n++); i.textContent = p;
            w.appendChild(i); f.appendChild(w);
          });
          node.replaceChild(f, c);
        } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
      });
    })(h);
    h.classList.add("splitjs");
  });

  /* Reveal */
  var rv = $$(".rv");
  rv.forEach(function (el) {
    var p = el.parentNode; if (!p) return;
    var sib = Array.prototype.filter.call(p.children, function (c) { return c.classList.contains("rv"); });
    if (sib.length > 1) el.style.setProperty("--d", ((sib.indexOf(el) % 4) * 0.09).toFixed(2) + "s");
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* Room filters */
  var chips = $$(".chip");
  function filter(f) {
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.dataset.f === f ? "true" : "false"); });
    $$("#rooms .card").forEach(function (c) {
      var show = f === "all" || (" " + c.dataset.cat + " ").indexOf(" " + f + " ") > -1;
      c.classList.toggle("hide", !show);
      if (show) c.classList.add("in");
    });
  }
  chips.forEach(function (c) { c.addEventListener("click", function () { filter(c.dataset.f); }); });
  $$("[data-jump]").forEach(function (a) { a.addEventListener("click", function () { filter(a.dataset.jump); }); });

  /* Promo dates */
  var promo = $("#promo");
  if (promo) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var end = new Date(promo.dataset.end + "T23:59:59");
    if (today > end) promo.remove();
    else $$("[data-d]", promo).forEach(function (el) {
      if (new Date(el.dataset.d + "T23:59:59") < today) el.classList.add("past");
    });
  }

  /* Price tabs */
  $$("[data-tabs]").forEach(function (box) {
    var btns = $$("[role=tab]", box);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) {
          var on = x === b; x.setAttribute("aria-selected", on ? "true" : "false");
          var p = $("#p-" + x.dataset.tab, box); if (p) p.hidden = !on;
        });
      });
    });
  });

  /* Page transitions */
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || reduce || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(tel|mailto|sms|https?):/i.test(href)) return;
    var url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    d.body.classList.add("leaving");
    setTimeout(function () { location.href = a.href; }, 340);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) d.body.classList.remove("leaving"); });
  if (!reduce) { d.body.classList.add("entering"); setTimeout(function () { d.body.classList.remove("entering"); }, 900); }

  /* V4: scroll progress, header auto-hide, sections, seal dock */
  var sprog = $("#sprog"), lastY = window.scrollY || 0, l3d = $("#l3d");
  function v4scroll() {
    var y = window.scrollY || 0, max = d.documentElement.scrollHeight - innerHeight;
    if (sprog) sprog.style.setProperty("--sp", max > 0 ? (y / max).toFixed(4) : 0);
    if (hdr && !d.body.style.overflow) {
      if (y > 420 && y > lastY + 4) hdr.classList.add("tuck");
      else if (y < lastY - 4 || y < 420) hdr.classList.remove("tuck");
    }
    if (hdr && l3d) { var r = l3d.getBoundingClientRect(); hdr.classList.toggle("hide-logo", r.bottom > 70); }
    lastY = y;
  }
  window.addEventListener("scroll", v4scroll, { passive: true }); v4scroll();
  if ("IntersectionObserver" in window) {
    var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); so.unobserve(e.target); } }); }, { threshold: 0.15 });
    $$(".sec, .seal-dock").forEach(function (el) { so.observe(el); });
  } else $$(".sec, .seal-dock").forEach(function (el) { el.classList.add("seen"); });
  $$(".scroll-ind").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); var t = $(a.getAttribute("href")); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: reduce ? "auto" : "smooth" }); }); });

  /* V4: logo – use the original high-res file; fall back to the local copy if the original server is unreachable */
  var brand = $$(".l3d, .seal"), logoOk = false;
  if (brand.length) {
    var probe = new Image();
    probe.onload = function () { logoOk = true; };
    probe.onerror = function () { brand.forEach(function (b) { b.classList.add("local"); }); logoOk = true; };
    probe.referrerPolicy = "no-referrer";
    probe.src = "https://motel-a-bottrop.de/wp-content/uploads/2021/12/Motel-A-1536x531.png";
  }

  /* V4: 3D logo – slow 360° rotation, gold sheen, settles; tap to replay; subtle tilt */
  if (l3d) {
    var started = false;
    var spin = function () {
      if (reduce) { l3d.classList.add("ready"); return; }
      l3d.classList.remove("spin", "idle"); void l3d.offsetWidth;
      l3d.classList.add("ready", "spin"); if (!l3d.dataset.once) { l3d.dataset.once = "1"; l3d.classList.add("first"); } else l3d.classList.remove("first");
      clearTimeout(l3d._t); l3d._t = setTimeout(function () { l3d.classList.remove("spin"); l3d.classList.add("idle"); }, 5600);
    };
    var go = function () { if (started) return; started = true; setTimeout(spin, 250); };
    (function wait(n) { if (logoOk || n > 50) go(); else setTimeout(function () { wait(n + 1); }, 50); })(0);
    l3d.addEventListener("click", function () { if (!l3d.classList.contains("spin")) spin(); });
    var tilt = $(".l3d-tilt", l3d);
    if (!reduce && matchMedia("(hover:hover)").matches) {
      l3d.addEventListener("pointermove", function (e) {
        var r = l3d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.animation = "none"; tilt.style.transform = "rotateY(" + (x * 18).toFixed(1) + "deg) rotateX(" + (-y * 12).toFixed(1) + "deg)";
      });
      l3d.addEventListener("pointerleave", function () { tilt.style.transform = ""; setTimeout(function () { tilt.style.animation = ""; }, 1200); });
    }
  }

  /* Hero slideshow */
  var hs = $$("#heroSlides .hs");
  if (hs.length > 1) {
    var hi = 0, hName = $("#hsName"), hBar = $("#hsBar"), dur = 6500, t0 = performance.now();
    var tick = function (now) {
      var p = Math.min(1, (now - t0) / dur);
      if (hBar) hBar.style.setProperty("--p", p.toFixed(3));
      if (p >= 1 && !d.hidden) {
        hs[hi].classList.remove("on"); hi = (hi + 1) % hs.length; hs[hi].classList.add("on");
        if (hName) hName.textContent = hs[hi].dataset.name; t0 = now;
      }
      requestAnimationFrame(tick);
    };
    if (!reduce) requestAnimationFrame(tick);
  }

  /* Parallax */
  var px = $$(".parallax-wrap .parallax"), heroM = $(".hero-slides") || $(".s-hero .hero-media");
  if (!reduce && (px.length || heroM)) {
    var ticking = false;
    var upd = function () {
      ticking = false; var vh = innerHeight;
      px.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        el.style.setProperty("--py", (((r.top + r.height / 2) - vh / 2) * -0.07).toFixed(1) + "px");
      });
      if (heroM && scrollY < vh * 1.2) heroM.style.transform = "translate3d(0," + (scrollY * 0.22).toFixed(1) + "px,0)";
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* Room carousels */
  $$("[data-carousel]").forEach(function (cs) {
    var track = $(".cs-track", cs), slides = $$(".cs-slide", cs), dots = $$(".cs-dot", cs), cnt = $(".cs-count b", cs);
    var idx = 0;
    var go = function (i) { i = Math.max(0, Math.min(slides.length - 1, i)); track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft - (track.clientWidth - slides[i].clientWidth) / 2, behavior: reduce ? "auto" : "smooth" }); };
    var sync = function () {
      var c = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
      slides.forEach(function (s, i) { var m = s.offsetLeft - track.offsetLeft + s.clientWidth / 2, dd = Math.abs(m - c); if (dd < bd) { bd = dd; best = i; } });
      idx = best; if (cnt) cnt.textContent = idx + 1;
      dots.forEach(function (dt, i) { dt.classList.toggle("on", i === idx); });
      slides.forEach(function (sl, i) { sl.classList.toggle("on", i === idx); });
    };
    cs.classList.add("js");
    track.addEventListener("scroll", function () { requestAnimationFrame(sync); }, { passive: true });
    dots.forEach(function (dt, i) { dt.addEventListener("click", function () { go(i); }); });
    var pv = $(".cs-prev", cs), nx = $(".cs-next", cs);
    pv && pv.addEventListener("click", function () { go(idx - 1); });
    nx && nx.addEventListener("click", function () { go(idx + 1); });
    track.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); } });
    sync();
  });

  /* Lightbox with swipe, zoom (double-tap, pinch, wheel) and thumbnails */
  var lb = $("#lb"), lbImg = $("#lbImg"), lbCap = $("#lbCap"), lbCount = $("#lbCount"), lbThumbs = $("#lbThumbs"), stage = $("#lbStage");
  var group = [], idx = 0, lastFocus, Z = { s: 1, x: 0, y: 0 };
  function applyZ() { lbImg.style.transform = "translate(" + Z.x + "px," + Z.y + "px) scale(" + Z.s + ")"; lb.classList.toggle("zoomed", Z.s > 1.01); }
  function resetZ() { Z = { s: 1, x: 0, y: 0 }; applyZ(); }
  function show(i, dir) {
    idx = (i + group.length) % group.length; resetZ();
    if (dir && !reduce) { lb.classList.remove("anim-l", "anim-r"); void lb.offsetWidth; lb.classList.add(dir > 0 ? "anim-r" : "anim-l"); }
    var el = group[idx];
    lbImg.style.opacity = 0;
    lbImg.onload = function () { lbImg.style.opacity = 1; };
    lbImg.src = el.dataset.src; lbImg.alt = el.dataset.cap || "";
    lbCap.textContent = el.dataset.cap || "";
    lbCount.textContent = (idx + 1) + " / " + group.length;
    $$("button", lbThumbs).forEach(function (b, j) { b.classList.toggle("on", j === idx); if (j === idx) b.scrollIntoView({ block: "nearest", inline: "center" }); });
  }
  function openLb(el) {
    group = $$('[data-lb="' + el.dataset.lb + '"]'); lastFocus = el;
    lbThumbs.innerHTML = group.length > 1 ? group.map(function (g, j) { var im = $("img", g); return '<button type="button" aria-label="Bild ' + (j + 1) + '"><img src="' + (im ? (im.currentSrc || im.src) : g.dataset.src) + '" alt="" referrerpolicy="no-referrer"></button>'; }).join("") : "";
    $$("button", lbThumbs).forEach(function (b, j) { b.addEventListener("click", function () { show(j); }); });
    show(group.indexOf(el)); lb.classList.add("open"); d.body.style.overflow = "hidden"; $("#lbClose").focus();
  }
  function closeLb() {
    if (!lb || !lb.classList.contains("open")) return;
    lb.classList.remove("open"); d.body.style.overflow = ""; resetZ(); lastFocus && lastFocus.focus();
  }
  window.__closeLb = closeLb;
  if (lb) {
    $$("[data-lb]").forEach(function (el) { el.addEventListener("click", function () { openLb(el); }); });
    $("#lbClose").addEventListener("click", closeLb);
    $("#lbPrev").addEventListener("click", function () { show(idx - 1, -1); });
    $("#lbNext").addEventListener("click", function () { show(idx + 1, 1); });
    lb.addEventListener("click", function (e) { if ((e.target === lb || e.target === stage) && Z.s <= 1.01) closeLb(); });
    d.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowRight") show(idx + 1, 1); if (e.key === "ArrowLeft") show(idx - 1, -1);
    });
    var zoomAt = function (cx, cy, s) {
      var r = lbImg.getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
      if (Z.s > 1.01 && s <= 1.01) { resetZ(); return; }
      Z.x = -ox * (s - 1); Z.y = -oy * (s - 1); Z.s = s; applyZ();
    };
    stage.addEventListener("dblclick", function (e) { e.preventDefault(); zoomAt(e.clientX, e.clientY, Z.s > 1.01 ? 1 : 2.4); });
    stage.addEventListener("wheel", function (e) { e.preventDefault(); var s = Math.max(1, Math.min(4, Z.s * (e.deltaY < 0 ? 1.15 : 0.87))); if (s === 1) resetZ(); else { Z.s = s; applyZ(); } }, { passive: false });
    var pts = {}, start = null, lastTap = 0;
    stage.addEventListener("pointerdown", function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId);
      var ids = Object.keys(pts);
      if (ids.length === 1) start = { x: e.clientX, y: e.clientY, zx: Z.x, zy: Z.y, t: Date.now() };
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; start = { dist: Math.hypot(a.x - b.x, a.y - b.y), s: Z.s, zx: Z.x, zy: Z.y }; }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId] || !start) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 2 && start.dist) { var a = pts[ids[0]], b = pts[ids[1]]; Z.s = Math.max(1, Math.min(4, start.s * Math.hypot(a.x - b.x, a.y - b.y) / start.dist)); applyZ(); }
      else if (ids.length === 1 && Z.s > 1.01) { Z.x = start.zx + (e.clientX - start.x); Z.y = start.zy + (e.clientY - start.y); applyZ(); }
    });
    var end = function (e) {
      var p0 = pts[e.pointerId]; delete pts[e.pointerId];
      if (!start || start.dist) { if (!Object.keys(pts).length) { start = null; if (Z.s <= 1.01) resetZ(); } return; }
      var dx = e.clientX - start.x, dy = e.clientY - start.y, dt = Date.now() - start.t;
      if (Z.s <= 1.01 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && dt < 250 && e.pointerType !== "mouse") {
        var now = Date.now(); if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY, Z.s > 1.01 ? 1 : 2.4); lastTap = 0; } else lastTap = now;
      }
      start = null;
    };
    stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
  }

  /* Booking form */
  var form = $("#bk"), dataEl = $("#bkData");
  if (!form || !dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);
  var rooms = {}; DATA.rooms.forEach(function (r) { rooms[r.slug] = r; });
  var state = { hours: 0, pers: 2, extras: {} };
  var sel = $("#bkRoom"), dateIn = $("#bkDate"), timeSel = $("#bkTime"), nameIn = $("#bkName"), msgIn = $("#bkMsg");
  var WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function eur(v) { return v.toFixed(2).replace(".", ",") + " €"; }
  function offer() { var c = $("input[name=offer]:checked", form); return c ? c.value : "tg"; }

  var now = new Date();
  var iso = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  dateIn.min = iso; dateIn.value = iso;

  function buildTimes() {
    var o = offer(), cur = timeSel.value, opts = ['<option value="">flexibel</option>'];
    var dt = dateIn.value ? new Date(dateIn.value + "T12:00:00") : now;
    var wk = dt.getDay(), start;
    if (o === "on") start = 18 * 60;
    else start = (wk === 0 || wk === 6) ? 9 * 60 + 30 : 8 * 60 + 30;
    for (var m = start; m <= 25 * 60; m += 30) {
      var h = Math.floor(m / 60) % 24, t = pad(h) + ":" + pad(m % 60);
      opts.push('<option value="' + t + '">' + t + " Uhr</option>");
    }
    timeSel.innerHTML = opts.join("");
    if (cur && $('option[value="' + cur + '"]', timeSel)) timeSel.value = cur;
  }

  function buildExtras() {
    var r = rooms[sel.value], o = offer(), list = DATA.packages.slice();
    if (o === "on") list = list.concat(DATA.breakfast);
    if (r && r.special) r.special.forEach(function (s) { list.push({ id: s[0], name: s[1], price: s[2] }); });
    list.push({ id: "park", name: "Zusätzlicher Parkplatz", price: 5 });
    $("#bkExtras").innerHTML = list.map(function (x) {
      var plus = (x.id === "champ" || x.id === "torte") ? "+" : "";
      return '<label class="check"><input type="checkbox" value="' + x.id + '"' + (state.extras[x.id] ? " checked" : "") + '><span>' + x.name + "</span><em>" + plus + eur(x.price) + "</em></label>";
    }).join("");
    $$("#bkExtras input").forEach(function (cb) {
      cb.addEventListener("change", function () {
        state.extras[cb.value] = cb.checked;
        if (cb.value === "torte" && cb.checked) { state.extras.bday = true; }
        if (cb.value === "bday" && !cb.checked) { state.extras.torte = false; }
        if (cb.value === "champ" && cb.checked && !state.extras.bday && !state.extras.ambiente) { state.extras.ambiente = true; }
        buildExtras(); update();
      });
    });
    window._extraList = list;
  }

  function syncOffer() {
    var r = rooms[sel.value];
    $$("input[name=offer]", form).forEach(function (i) {
      if (i.value === "st") i.disabled = !!r && !r.st;
    });
    if (r && !r.st && offer() === "st") { $("input[value=tg]", form).checked = true; }
    var o = offer();
    $("#bkHoursWrap").style.display = o === "tg" ? "" : "none";
    if (o !== "tg") state.hours = 0;
    if (o !== "on") { delete state.extras.fr_kont; delete state.extras.fr_sekt; }
    buildTimes(); buildExtras(); update();
  }

  function fmtDate(v) {
    if (!v) return "flexibel";
    var dt = new Date(v + "T12:00:00");
    return WD[dt.getDay()] + ", " + pad(dt.getDate()) + "." + pad(dt.getMonth() + 1) + "." + dt.getFullYear();
  }

  function update() {
    var r = rooms[sel.value], o = offer();
    $("#bkHoursOut").value = state.hours; $("#bkHoursOut").textContent = state.hours;
    $("#bkPersOut").value = state.pers; $("#bkPersOut").textContent = state.pers;
    var labels = { st: "Short-Time (2 Std.)", tg: "Tagesgast (3 Std.)", on: "Over-Night" };
    var dur = o === "st" ? "2 Stunden" : o === "on" ? "Übernachtung" : (3 + state.hours) + " Stunden" + (state.hours ? " (3 Std. + " + state.hours + " Zusatzstunde" + (state.hours > 1 ? "n" : "") + ")" : "");
    var ex = (window._extraList || []).filter(function (x) { return state.extras[x.id]; });

    // estimate
    var total = null, info = "Bitte Zimmer wählen";
    if (r) {
      var base = o === "st" ? r.st.price + r.st.parking : o === "on" ? r.on.price : r.tg.price;
      total = base;
      if (o === "tg" && state.hours && r.tg.hour) total += state.hours * r.tg.hour;
      total += Math.max(0, state.pers - 2) * r.zp;
      ex.forEach(function (x) { total += x.price; });
      info = labels[o] + (o === "st" ? " inkl. Parkplatz" : "") + (ex.length ? " + Extras" : "");
    }
    $("#estVal").textContent = total === null ? "–" : eur(total);
    $("#estInfo").textContent = info;

    var lines = ["Hallo Motel A,", "", "ich interessiere mich für eine Buchung.", ""];
    lines.push("Zimmer: " + (r ? r.name : "noch offen – gerne eine Empfehlung"));
    lines.push("Angebot: " + labels[o]);
    lines.push("Datum: " + fmtDate(dateIn.value));
    lines.push("Uhrzeit: " + (timeSel.value ? "ca. " + timeSel.value + " Uhr" : "flexibel"));
    lines.push("Dauer: " + dur);
    lines.push("Personen: " + state.pers);
    if (ex.length) lines.push("Extras: " + ex.map(function (x) { return x.name; }).join(", "));
    if (msgIn.value.trim()) lines.push("Nachricht: " + msgIn.value.trim());
    lines.push("", "Könnten Sie mir bitte die Verfügbarkeit bestätigen?", "", "Vielen Dank!");
    if (nameIn.value.trim()) lines.push(nameIn.value.trim());
    var text = lines.join("\n");
    $("#bkPreview").textContent = text;
    $("#bkSend").href = "https://wa.me/" + DATA.wa + "?text=" + encodeURIComponent(text);
    $("#bkSms").href = "sms:" + DATA.phone + "?&body=" + encodeURIComponent(text);
  }

  $$("[data-step]", form).forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.step, v = state[k] + parseInt(b.dataset.d, 10);
      if (k === "hours") v = Math.max(0, Math.min(6, v));
      if (k === "pers") v = Math.max(1, Math.min(4, v));
      state[k] = v; update();
    });
  });
  sel.addEventListener("change", syncOffer);
  $$("input[name=offer]", form).forEach(function (i) { i.addEventListener("change", syncOffer); });
  dateIn.addEventListener("change", function () { buildTimes(); update(); });
  [timeSel, nameIn, msgIn].forEach(function (el) { el.addEventListener("input", update); el.addEventListener("change", update); });
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  // Prefill from URL
  var q = new URLSearchParams(location.search);
  if (q.get("zimmer") && rooms[q.get("zimmer")]) sel.value = q.get("zimmer");
  if (q.get("angebot")) { var oi = $('input[name=offer][value="' + q.get("angebot") + '"]', form); if (oi) oi.checked = true; }
  syncOffer();

  // Night hint (20:00–08:00 → Service hotline)
  var h = now.getHours();
  if (h >= 20 || h < 8) $("#nightHint").classList.add("on");
})();
