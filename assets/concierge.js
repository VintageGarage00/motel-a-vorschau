/*
 * Motel A Concierge – Demo
 * ------------------------------------------------------------
 * Antwortet ausschließlich aus der geprüften Demo-Wissensbasis (assets/kb.js).
 * Keine Datenspeicherung, keine Cookies, keine Übertragung an Server.
 * Für echte KI-Antworten: CONFIG.mode = "api" setzen und die Server-Vorlage
 * (concierge-server/api/concierge.js) deployen. Der API-Schlüssel liegt dann
 * ausschließlich als Umgebungsvariable auf dem Server – niemals hier im Frontend.
 */
(function () {
  "use strict";
  var KB = window.MA_KB;
  if (!KB) return;
  var CONFIG = { mode: "demo", endpoint: "/api/concierge" };
  var BASE = window.MA_BASE || "";
  var C = KB.contact;
  var d = document;

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function eur(v) { return v.toFixed(2).replace(".", ",") + " €"; }
  function eur0(v) { return v + " €"; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(dt) { return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()); }
  var WD = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  function fmtDate(v) { if (!v) return "flexibel"; var dt = new Date(v + "T12:00:00"); return WD[dt.getDay()].slice(0, 2) + ", " + pad(dt.getDate()) + "." + pad(dt.getMonth() + 1) + "." + dt.getFullYear(); }
  function norm(t) { return " " + String(t).toLowerCase().replace(/[!?.,;:()"„“]/g, " ").replace(/\s+/g, " ").trim() + " "; }
  function has(t, re) { return re.test(t); }
  function now() { return new Date(); }
  function hour() { return now().getHours(); }
  function bookingOpen() { var h = hour(); return h >= 8 && h < 20; }
  function serviceOpen() { var h = hour(); return h >= 20 || h < 1; }
  function waLink(text) { return "https://wa.me/" + C.wa + (text ? "?text=" + encodeURIComponent(text) : ""); }
  var ROOMS = KB.rooms, BY = {};
  ROOMS.forEach(function (r) { BY[r.slug] = r; });
  function fromPrice(r) { return r.st ? Math.min(r.st.price, r.tg.price) : r.tg.price; }
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  /* ---------- UI ---------- */
  var fab = d.createElement("button");
  fab.className = "cg-fab"; fab.id = "cgFab"; fab.type = "button";
  fab.setAttribute("aria-label", "Motel A Concierge öffnen");
  fab.innerHTML = '<span class="mono">A</span><span class="lbl"><b>Concierge</b><small>Fragen &amp; Anfrage</small></span>';
  var panel = d.createElement("section");
  panel.className = "cg"; panel.id = "cg";
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-label", "Motel A Concierge");
  panel.innerHTML =
    '<header class="cg-hd"><span class="mono" aria-hidden="true">A</span><div class="t"><b>Motel A Concierge</b><small>Digitaler Gästeservice</small></div><button class="cg-x" type="button" aria-label="Concierge schließen">✕</button></header>' +
    '<div class="cg-demo">Demo-Version · Antworten aus der geprüften Motel-A-Wissensbasis (Stand ' + esc(KB.stand) + ')</div>' +
    '<div class="cg-log" id="cgLog" aria-live="polite"></div>' +
    '<footer class="cg-ft"><form class="cg-form" id="cgForm" autocomplete="off"><label class="sr-only" for="cgIn">Ihre Nachricht</label><input id="cgIn" maxlength="300" placeholder="Ihre Frage an den Concierge …" enterkeyhint="send"><button type="submit" aria-label="Senden">' + ICON_SEND + '</button></form>' +
    '<p class="cg-legal">Keine Speicherung Ihrer Eingaben. Verbindliche Buchungen bestätigt ausschließlich das Motel-A-Team.</p></footer>';
  d.body.appendChild(fab); d.body.appendChild(panel);
  var log = panel.querySelector("#cgLog"), input = panel.querySelector("#cgIn");
  var started = false, history = [];

  function scroll() { log.scrollTop = log.scrollHeight; }
  function clearChips() { Array.prototype.slice.call(log.querySelectorAll(".cg-chips,.cg-in")).forEach(function (n) { n.remove(); }); }

  var queue = Promise.resolve();
  function enqueue(fn, delay, typing) {
    queue = queue.then(function () {
      return new Promise(function (res) {
        var t = null;
        if (typing) { t = d.createElement("div"); t.className = "cg-typing"; t.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(t); scroll(); }
        setTimeout(function () { if (t) t.remove(); fn(); scroll(); res(); }, delay);
      });
    });
    return queue;
  }
  function say(html, src) {
    var len = html.replace(/<[^>]+>/g, "").length;
    enqueue(function () {
      var m = d.createElement("div"); m.className = "cg-m bot";
      m.innerHTML = html + (src ? '<span class="src">' + esc(src) + "</span>" : "");
      log.appendChild(m);
      history.push({ role: "assistant", content: m.textContent });
    }, Math.min(1100, 380 + len * 4), true);
  }
  function node(build) { enqueue(function () { log.appendChild(build()); }, 140, false); }
  function userSays(text) {
    clearChips();
    var m = d.createElement("div"); m.className = "cg-m user"; m.textContent = text; log.appendChild(m); scroll();
    history.push({ role: "user", content: text });
  }
  function chips(list) {
    node(function () {
      var w = d.createElement("div"); w.className = "cg-chips";
      list.forEach(function (c) {
        var b;
        if (c.href) { b = d.createElement("a"); b.href = c.href; if (/^https?:/.test(c.href)) { b.target = "_blank"; b.rel = "noopener"; } }
        else { b = d.createElement("button"); b.type = "button"; }
        b.className = "cg-chip" + (c.cls ? " " + c.cls : "") + (c.on ? " on" : "");
        b.textContent = c.label;
        if (c.act) b.addEventListener("click", function () {
          if (c.keep) { c.act(b); return; }
          userSays(c.echo || c.label); c.act();
        });
        w.appendChild(b);
      });
      return w;
    });
  }
  function roomCard(r, offerKey) {
    node(function () {
      var a = d.createElement("a"); a.className = "cg-card"; a.href = BASE + "suiten/" + r.slug + ".html";
      var im = r.img ? '<div class="im" style="background-image:url(\'' + r.img + '\')"></div>'
        : '<div class="im" style="background:radial-gradient(120% 90% at 30% 20%,' + r.color + ',#0c0a0a)"><span>' + esc(r.num) + "</span></div>";
      var price = offerKey && r[offerKey] ? eur0(r[offerKey].price) + " · " + { st: "Short-Time 2 Std.", tg: "Tagesgast 3 Std.", on: "Over-Night" }[offerKey] : "ab " + eur0(fromPrice(r));
      var feats = [r.size.replace("ca. ", "")]; if (r.whirlpool) feats.push("Whirlpool"); if (r.sauna) feats.push("Sauna");
      a.innerHTML = im + '<div class="bd"><b>' + esc(r.name) + "</b><em>" + esc(r.tagline) + "</em><small>" + esc(feats.join(" · ")) + '</small><div class="pr">' + price + "</div></div>";
      return a;
    });
  }

  /* ---------- content answers ---------- */
  function greeting() {
    var h = hour();
    var g = h < 11 && h >= 5 ? "Guten Morgen" : h < 18 && h >= 5 ? "Guten Tag" : "Guten Abend";
    say("<p>" + g + " und herzlich willkommen im <b>Motel A</b>.</p><p>Ich bin Ihr digitaler Concierge. Gern stelle ich Ihnen unsere Suiten vor, erkläre Preise und Ausstattung oder bereite Ihre Buchungsanfrage vor – diskret und in wenigen Schritten.</p>");
    mainMenu();
  }
  function mainMenu(text) {
    if (text) say(text);
    chips([
      { label: "✦ Passende Suite finden", act: finderStart },
      { label: "Preise & Aufenthaltsmodelle", act: prices },
      { label: "Buchungsanfrage erstellen", act: function () { bookStart(); } },
      { label: "Check-in & Zeiten", act: function () { faq("checkin"); } },
      { label: "Persönlich sprechen", act: function () { handoff(); } }
    ]);
  }
  function faq(id, extraChips) {
    var f = KB.faq[id]; if (!f) return fallback();
    say("<p>" + esc(f.a) + "</p>", "Quelle: Motel A · " + f.q);
    chips((extraChips || []).concat([{ label: "Buchungsanfrage erstellen", act: function () { bookStart(); } }, { label: "Weitere Frage", act: function () { mainMenu("Sehr gern – was möchten Sie noch wissen?"); } }]));
  }
  function prices() {
    var st = ROOMS.filter(function (r) { return r.st; });
    var tgMin = Math.min.apply(null, ROOMS.map(function (r) { return r.tg.price; })), tgMax = Math.max.apply(null, ROOMS.map(function (r) { return r.tg.price; }));
    var onMin = Math.min.apply(null, ROOMS.map(function (r) { return r.on.price; })), onMax = Math.max.apply(null, ROOMS.map(function (r) { return r.on.price; }));
    say("<p>Alle Preise gelten für 2 Personen:</p><ul>" +
      "<li><b>Short-Time</b> (2 Std.): " + st.map(function (r) { return esc(r.name) + " " + eur0(r.st.price); }).join(", ") + " – zzgl. Parkplatz " + eur(KB.extraParking) + ".</li>" +
      "<li><b>Tagesgast</b> (3 Std., inkl. Parkplatz): " + eur0(tgMin) + " bis " + eur0(tgMax) + ", je nach Suite.</li>" +
      "<li><b>Over-Night</b> (Check-in ab 18 Uhr, inkl. Parkplatz): " + eur0(onMin) + " bis " + eur0(onMax) + ".</li></ul>" +
      "<p>Zusatzstunden, Zusatzpersonen und Pakete hängen von der Suite ab – nennen Sie mir einfach eine Suite, dann zeige ich Ihnen die Details.</p>", "Quelle: Preislisten auf motel-a-bottrop.de");
    chips([
      { label: "Preisliste öffnen", href: BASE + "preise.html" },
      { label: "Pakete & Extras", act: packages },
      { label: "Passende Suite finden", act: finderStart }
    ]);
  }
  function packages() {
    var l = KB.packages.map(function (p) { return "<li><b>" + esc(p.name) + "</b> – " + (p.id === "champ" || p.id === "torte" ? "+" : "") + eur(p.price) + ": " + esc(p.desc) + "</li>"; }).join("");
    var b = KB.breakfast.map(function (p) { return esc(p.name) + " " + eur(p.price); }).join(", ");
    say("<p>Für besondere Anlässe können Sie zu jeder Buchung hinzufügen:</p><ul>" + l + "</ul><p>Bei Over-Night auf Vorbestellung: " + b + " (für 2 Personen).</p>", "Quelle: Motel A · Pakete & Upgrades");
    chips([{ label: "Mit Paket anfragen", act: function () { bookStart(); } }, { label: "Gutschein-Karte", act: function () { faq("gutschein"); } }]);
  }
  function roomInfo(r) {
    var wl = r.whirlpool ? esc(r.whirlpool) : "kein Whirlpool", sa = r.sauna ? esc(r.sauna) : "keine Sauna";
    say("<p><b>" + esc(r.name) + "</b>" + (r.alt ? " (" + esc(r.alt) + ")" : "") + " – <i>" + esc(r.tagline) + "</i></p><p>" + esc(r.intro) + "</p>" +
      "<ul><li>Größe: " + esc(r.size) + "</li>" + (r.bed ? "<li>Bett: " + esc(r.bed) + "</li>" : "") + "<li>Wellness: " + wl + ", " + sa + "</li><li>Parken: " + esc(r.parking) + "</li></ul>");
    roomCard(r);
    chips([
      { label: "Preise " + r.name, act: function () { roomPrices(r); } },
      { label: "Ausstattung", act: function () { roomEquip(r); } },
      { label: r.name + " anfragen", cls: "solid", act: function () { bookStart({ room: r.slug }); } },
      { label: "Andere Suite", act: finderStart }
    ]);
  }
  function roomEquip(r) {
    say("<p>Ausstattung der <b>" + esc(r.name) + "</b>:</p><ul>" + r.equip.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul><p>In allen Zimmern inklusive: Wasser, Kaffee und Tee, Toilettenartikel, frische Handtücher und Bademäntel.</p>", "Quelle: Zimmerseite " + r.name);
    chips([{ label: "Preise " + r.name, act: function () { roomPrices(r); } }, { label: r.name + " anfragen", cls: "solid", act: function () { bookStart({ room: r.slug }); } }]);
  }
  function roomPrices(r) {
    var h = "<p>Preise <b>" + esc(r.name) + "</b> (für 2 Personen):</p><ul>";
    if (r.st) h += "<li><b>Short-Time</b>: " + eur(r.st.price) + " – " + esc(r.st.desc) + ", zzgl. Parkplatz " + eur(r.st.parking) + "</li>";
    h += "<li><b>Tagesgast</b>: " + eur(r.tg.price) + " – " + esc(r.tg.desc) + "</li>";
    (r.tg.variants || []).forEach(function (v) { h += "<li>" + esc(v[0]) + " (" + esc(v[1]) + "): " + eur(v[2]) + "</li>"; });
    (r.tg.hours || []).forEach(function (v) { h += "<li>" + esc(v[0]) + ": " + eur(v[1]) + " (nach Check-in anfragen)</li>"; });
    h += "<li><b>Over-Night</b>: " + eur(r.on.price) + " – " + esc(r.on.desc) + "</li>";
    h += "<li>Zusatzperson: " + eur(r.zp) + " pro Person (max. 2)</li>";
    (r.special || []).forEach(function (s) { h += "<li>" + esc(s[1]) + ": " + eur(s[2]) + "</li>"; });
    h += "</ul>";
    say(h, "Quelle: Preisliste " + r.name + " auf motel-a-bottrop.de");
    chips([{ label: r.name + " anfragen", cls: "solid", act: function () { bookStart({ room: r.slug }); } }, { label: "Pakete & Extras", act: packages }, { label: "Zur Zimmerseite", href: BASE + "suiten/" + r.slug + ".html" }]);
  }
  function wellnessList(kind) {
    var list = ROOMS.filter(function (r) { return kind === "both" ? (r.sauna && r.whirlpool) : kind === "sauna" ? r.sauna : r.whirlpool; });
    say("<p>" + (kind === "both" ? "Whirlpool <b>und</b> Sauna" : kind === "sauna" ? "Eine private Sauna" : "Einen eigenen Whirlpool") + " haben " + list.length + " unserer Suiten:</p><ul>" +
      list.map(function (r) { return "<li><b>" + esc(r.name) + "</b> – " + esc(kind === "sauna" ? r.sauna : r.whirlpool) + (kind === "both" ? " · " + esc(r.sauna) : "") + " · ab " + eur0(fromPrice(r)) + "</li>"; }).join("") + "</ul>" +
      (kind !== "whirl" ? "<p>Zwei besondere Aufgussöle, Handtücher und Bademäntel sind inklusive.</p>" : "") +
      (kind === "both" ? "<p>Zusätzlich mit eigenem Whirlpool (ohne Sauna): Wellnesssuite 7 und 9.</p>" : ""), "Quelle: Zimmerseiten auf motel-a-bottrop.de");
    chips(list.slice(0, 6).map(function (r) { return { label: r.name, act: function () { roomInfo(r); } }; }));
  }
  function promos() {
    var t = iso(now());
    var act = KB.promos.filter(function (p) { return t <= p.end; });
    if (!act.length) { say("<p>Auf der Website ist derzeit keine Aktion veröffentlicht. Fragen Sie gern direkt beim Team nach.</p>"); return handoffChips(); }
    say(act.map(function (p) { return "<p><b>" + esc(p.title) + "</b><br>" + esc(p.text) + "</p>"; }).join(""), "Quelle: Motel A News");
    chips([{ label: "Mit Aktion anfragen", cls: "solid", act: function () { bookStart({ note: "Stichwort: " + (t <= "2026-12-20" ? "Advent" : "Weihnachten") }); } }]);
  }
  function availability() {
    say("<p>Eine Live-Verfügbarkeit kann ich leider nicht einsehen – freie Zimmer bestätigt Ihnen ausschließlich das Motel-A-Team persönlich.</p><p>Am schnellsten geht es, wenn ich Ihre Anfrage vorbereite: Sie senden sie per WhatsApp und erhalten eine Rückmeldung.</p>");
    chips([{ label: "Anfrage vorbereiten", cls: "solid", act: function () { bookStart(); } }].concat(contactChips()));
  }
  function contactChips(q) {
    var l = [];
    if (bookingOpen()) {
      l.push({ label: "WhatsApp", cls: "wa", href: waLink(q ? "Hallo Motel A Team, ich habe eine Frage: " + q : "") });
      l.push({ label: "Anrufen " + C.phone, href: "tel:" + C.phoneIntl });
    } else if (serviceOpen()) {
      l.push({ label: "Servicehotline " + C.service, href: "tel:" + C.serviceIntl });
      l.push({ label: "WhatsApp (ab 8 Uhr)", cls: "wa", href: waLink(q ? "Hallo Motel A Team, ich habe eine Frage: " + q : "") });
    } else {
      l.push({ label: "WhatsApp (ab 8 Uhr)", cls: "wa", href: waLink(q ? "Hallo Motel A Team, ich habe eine Frage: " + q : "") });
    }
    l.push({ label: "E-Mail", href: "mailto:" + C.email });
    return l;
  }
  function handoffChips(q) { chips(contactChips(q)); }
  function handoff(q, reason) {
    var times = "Buchung & WhatsApp: " + C.hours.booking + "<br>Servicehotline: " + C.hours.service;
    say("<p>" + (reason || "Sehr gern verbinde ich Sie mit dem Motel-A-Team.") + "</p><p>" + times + "</p>");
    handoffChips(q);
  }
  function fallback(q) {
    if (CONFIG.mode === "api") return askApi(q);
    say("<p>Dazu liegt mir leider keine geprüfte Information vor – und ich möchte Ihnen nichts Falsches sagen.</p><p>Das Motel-A-Team beantwortet Ihre Frage gern persönlich. Oder darf ich Ihnen anders helfen?</p>");
    chips(contactChips(q).concat([{ label: "Menü", act: function () { mainMenu("Womit darf ich helfen?"); } }]));
  }
  function askApi(q) {
    var typing = d.createElement("div"); typing.className = "cg-typing"; typing.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(typing); scroll();
    fetch(CONFIG.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-10) }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { typing.remove(); say("<p>" + esc(j.reply).replace(/\n/g, "<br>") + "</p>"); })
      .catch(function () { typing.remove(); CONFIG.mode = "demo"; fallback(q); CONFIG.mode = "api"; });
  }

  /* ---------- Suite finder ---------- */
  var finder = {};
  function finderStart(pref) {
    finder = pref || {};
    if (!finder.want) {
      say("<p>Sehr gern. Was ist Ihnen für Ihren Besuch am wichtigsten?</p>");
      return chips([
        { label: "Whirlpool & Sauna", act: function () { finder.want = "wellness"; finderStart(finder); } },
        { label: "Whirlpool", act: function () { finder.want = "whirlpool"; finderStart(finder); } },
        { label: "Romantik ohne Wellness", act: function () { finder.want = "romantik"; finderStart(finder); } },
        { label: "Etwas Besonderes", act: function () { finder.want = "special"; finderStart(finder); } },
        { label: "Ist mir egal", act: function () { finder.want = "all"; finderStart(finder); } }
      ]);
    }
    if (!finder.offer) {
      say("<p>Und wie lange möchten Sie bleiben?</p>");
      return chips([
        { label: "2 Stunden (Short-Time)", act: function () { finder.offer = "st"; finderStart(finder); } },
        { label: "3 Stunden (Tagesgast)", act: function () { finder.offer = "tg"; finderStart(finder); } },
        { label: "Über Nacht", act: function () { finder.offer = "on"; finderStart(finder); } }
      ]);
    }
    var list = ROOMS.filter(function (r) {
      if (!r[finder.offer]) return false;
      if (finder.want === "wellness") return r.whirlpool && r.sauna;
      if (finder.want === "whirlpool") return !!r.whirlpool;
      if (finder.want === "romantik") return !r.whirlpool && r.slug !== "dark-room";
      if (finder.want === "special") return ["dark-room", "mirror-love-room", "king-suite", "wellnesssuite-8"].indexOf(r.slug) > -1;
      return true;
    }).sort(function (a, b) { return a[finder.offer].price - b[finder.offer].price; });
    if (!list.length) {
      say("<p>Für diese Kombination gibt es leider keine passende Suite – Short-Time ist nur in der Wellnesssuite 2 und im Liebesnest 11 buchbar.</p>");
      return chips([{ label: "Mit 3 Stunden suchen", act: function () { finder.offer = "tg"; finderStart(finder); } }, { label: "Neu wählen", act: function () { finderStart(); } }]);
    }
    var show = list.slice(0, 3);
    say("<p>" + (list.length === 1 ? "Dafür ist diese Suite ideal:" : "Meine Empfehlungen für Sie" + (list.length > 3 ? " (die drei Favoriten von " + list.length + ")" : "") + ":") + "</p>");
    show.forEach(function (r) { roomCard(r, finder.offer); });
    var f = finder;
    chips(show.map(function (r) { return { label: r.name + " anfragen", cls: "solid", act: function () { bookStart({ room: r.slug, offer: f.offer }); } }; })
      .concat(show.map(function (r) { return { label: "Mehr zu " + r.name, act: function () { roomInfo(r); } }; }))
      .concat([{ label: "Neu suchen", act: function () { finderStart(); } }]));
  }

  /* ---------- Booking flow ---------- */
  var bk = null;
  var STEPS = ["room", "offer", "date", "time", "hours", "pers", "extras", "name", "summary"];
  function bookStart(pre) {
    bk = { room: null, offer: null, date: null, time: undefined, hours: undefined, pers: null, extras: {}, extrasDone: false, name: undefined, note: null };
    if (pre) for (var k in pre) bk[k] = pre[k];
    if (bk.room && bk.offer && !BY[bk.room][bk.offer]) bk.offer = null;
    say("<p>Sehr gern bereite ich Ihre Anfrage vor. Ich stelle Ihnen ein paar kurze Fragen – Sie können jederzeit <b>„abbrechen“</b> schreiben.</p>");
    next();
  }
  function step() {
    if (!bk) return null;
    if (!bk.room) return "room";
    if (!bk.offer) return "offer";
    if (!bk.date) return "date";
    if (bk.time === undefined) return "time";
    if (bk.offer === "tg" && bk.hours === undefined) return "hours";
    if (!bk.pers) return "pers";
    if (!bk.extrasDone) return "extras";
    if (bk.name === undefined) return "name";
    return "summary";
  }
  function next() {
    var s = step(), r = bk.room && BY[bk.room];
    if (s === "room") {
      say("<p>Welche Suite darf es sein?</p>");
      chips(ROOMS.map(function (x) { return { label: x.name, act: function () { bk.room = x.slug; next(); } }; })
        .concat([{ label: "✦ Empfehlung erhalten", cls: "solid", act: function () { bk = null; finderStart(); } }]));
    } else if (s === "offer") {
      say("<p>Wunderbar, die <b>" + esc(r.name) + "</b>. Welches Aufenthaltsmodell wünschen Sie?</p>");
      var o = [];
      if (r.st) o.push({ label: "Short-Time 2 Std. · " + eur0(r.st.price), act: function () { bk.offer = "st"; next(); } });
      o.push({ label: "Tagesgast 3 Std. · " + eur0(r.tg.price), act: function () { bk.offer = "tg"; next(); } });
      o.push({ label: "Over-Night · " + eur0(r.on.price), act: function () { bk.offer = "on"; next(); } });
      chips(o);
    } else if (s === "date") {
      say("<p>Für welchen Tag möchten Sie anfragen?</p>");
      var base = now(), l = [];
      for (var i = 0; i < 5; i++) {
        (function (i) {
          var dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
          l.push({ label: i === 0 ? "Heute" : i === 1 ? "Morgen" : WD[dt.getDay()] + " " + pad(dt.getDate()) + "." + pad(dt.getMonth() + 1) + ".", act: function () { bk.date = iso(dt); next(); } });
        })(i);
      }
      chips(l);
      node(function () {
        var w = d.createElement("form"); w.className = "cg-in";
        w.innerHTML = '<label class="sr-only" for="cgDate">Anderes Datum</label><input type="date" id="cgDate" min="' + iso(base) + '"><button type="submit">Übernehmen</button>';
        w.addEventListener("submit", function (e) { e.preventDefault(); var v = w.querySelector("input").value; if (!v) return; userSays(fmtDate(v)); bk.date = v; next(); });
        return w;
      });
    } else if (s === "time") {
      var dt = new Date(bk.date + "T12:00:00"), we = dt.getDay() === 0 || dt.getDay() === 6;
      var times = bk.offer === "on" ? ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00"] : (we ? ["10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"] : ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00", "21:00"]);
      var hint = bk.offer === "on" ? "Check-in ist ab 18:00 Uhr möglich." : "Check-in ist " + (we ? "am Wochenende ab 09:30 Uhr" : "werktags ab 08:30 Uhr") + " bis 01:00 Uhr möglich.";
      say("<p>Um wie viel Uhr möchten Sie ungefähr ankommen? " + hint + " Sie können auch eine Uhrzeit eintippen.</p>");
      chips(times.map(function (t) { return { label: t + " Uhr", act: function () { bk.time = t; next(); } }; }).concat([{ label: "Flexibel", act: function () { bk.time = null; next(); } }]));
    } else if (s === "hours") {
      var hp = r.tg.hours && r.tg.hours[0];
      say("<p>Der Tagesgast-Aufenthalt umfasst 3 Stunden. Möchten Sie direkt länger bleiben?" + (hp ? " Eine Zusatzstunde kostet " + eur(hp[1]) + " (" + esc(hp[0]) + ")." : "") + "</p>");
      chips([0, 1, 2, 3].map(function (n) { return { label: n ? "+" + n + " Std. (" + (3 + n) + " insgesamt)" : "3 Stunden genügen", act: function () { bk.hours = n; next(); } }; }));
    } else if (s === "pers") {
      say("<p>Für wie viele Personen? Die Preise gelten für 2 Personen, maximal 2 Zusatzpersonen sind möglich (je " + eur(r.zp) + ").</p>");
      chips([2, 3, 4].map(function (n) { return { label: n + " Personen", act: function () { bk.pers = n; next(); } }; }));
    } else if (s === "extras") {
      say("<p>Darf es etwas Besonderes sein? Wählen Sie beliebig viele Extras – oder fahren Sie ohne fort.</p>");
      var list = extrasList();
      node(function () {
        var w = d.createElement("div"); w.className = "cg-chips";
        function render() {
          w.innerHTML = "";
          list.forEach(function (x) {
            var b = d.createElement("button"); b.type = "button"; b.className = "cg-chip" + (bk.extras[x.id] ? " on" : "");
            b.textContent = (bk.extras[x.id] ? "✓ " : "") + x.name + " · " + (x.id === "champ" || x.id === "torte" ? "+" : "") + eur0(x.price);
            b.setAttribute("aria-pressed", bk.extras[x.id] ? "true" : "false");
            b.addEventListener("click", function () { toggleExtra(x.id); render(); });
            w.appendChild(b);
          });
          var go = d.createElement("button"); go.type = "button"; go.className = "cg-chip solid";
          var n = list.filter(function (x) { return bk.extras[x.id]; }).length;
          go.textContent = n ? "Weiter mit " + n + " Extra" + (n > 1 ? "s" : "") : "Ohne Extras weiter";
          go.addEventListener("click", function () { userSays(n ? list.filter(function (x) { return bk.extras[x.id]; }).map(function (x) { return x.name; }).join(", ") : "Keine Extras"); bk.extrasDone = true; next(); });
          w.appendChild(go);
        }
        render(); return w;
      });
    } else if (s === "name") {
      say("<p>Möchten Sie einen Vornamen oder Spitznamen angeben? Das ist freiwillig – für Ihre Diskretion genügt das völlig. Tippen Sie ihn einfach unten ein.</p>");
      chips([{ label: "Überspringen", act: function () { bk.name = null; next(); } }]);
    } else if (s === "summary") {
      summary();
    }
  }
  function extrasList() {
    var r = BY[bk.room], l = KB.packages.slice();
    if (bk.offer === "on") l = l.concat(KB.breakfast);
    (r.special || []).forEach(function (s) { l.push({ id: s[0], name: s[1], price: s[2] }); });
    l.push({ id: "park", name: "Zusätzlicher Parkplatz", price: KB.extraParking });
    return l;
  }
  function toggleExtra(id) {
    bk.extras[id] = !bk.extras[id];
    if (id === "torte" && bk.extras.torte) bk.extras.bday = true;
    if (id === "bday" && !bk.extras.bday) bk.extras.torte = false;
    if (id === "champ" && bk.extras.champ && !bk.extras.bday && !bk.extras.ambiente) bk.extras.ambiente = true;
  }
  function estimate() {
    var r = BY[bk.room], o = bk.offer, t = o === "st" ? r.st.price + r.st.parking : r[o].price;
    if (o === "tg" && bk.hours && r.tg.hours && r.tg.hours[0]) t += bk.hours * r.tg.hours[0][1];
    t += Math.max(0, bk.pers - 2) * r.zp;
    extrasList().forEach(function (x) { if (bk.extras[x.id]) t += x.price; });
    return t;
  }
  function message() {
    var r = BY[bk.room], labels = { st: "Short-Time (2 Std.)", tg: "Tagesgast (3 Std.)", on: "Over-Night" };
    var dur = bk.offer === "st" ? "2 Stunden" : bk.offer === "on" ? "Übernachtung" : (3 + (bk.hours || 0)) + " Stunden" + (bk.hours ? " (3 Std. + " + bk.hours + " Zusatzstunde" + (bk.hours > 1 ? "n" : "") + ")" : "");
    var ex = extrasList().filter(function (x) { return bk.extras[x.id]; }).map(function (x) { return x.name; });
    var L = ["Hallo Motel A,", "", "ich interessiere mich für eine Buchung.", "",
      "Zimmer: " + r.name + (r.alt ? " (" + r.alt + ")" : ""), "Angebot: " + labels[bk.offer], "Datum: " + fmtDate(bk.date),
      "Uhrzeit: " + (bk.time ? "ca. " + bk.time + " Uhr" : "flexibel"), "Dauer: " + dur, "Personen: " + bk.pers];
    if (ex.length) L.push("Extras: " + ex.join(", "));
    if (bk.note) L.push(bk.note);
    L.push("", "Könnten Sie mir bitte die Verfügbarkeit bestätigen?", "", "Vielen Dank!");
    if (bk.name) L.push(bk.name);
    return { text: L.join("\n"), dur: dur, ex: ex, labels: labels };
  }
  function promoFor() {
    if (bk.offer !== "tg") return null;
    var adv = { "2026-11-29": 1, "2026-12-06": 2, "2026-12-13": 3, "2026-12-20": 4 };
    if (adv[bk.date]) return { kw: "Advent", text: "An diesem Adventssonntag gibt es laut Aktion +" + adv[bk.date] + " Zusatzstunde" + (adv[bk.date] > 1 ? "n" : "") + " gratis." };
    if (["2026-12-24", "2026-12-25", "2026-12-26"].indexOf(bk.date) > -1) return { kw: "Weihnachten", text: "An Weihnachten gibt es laut Aktion eine Zusatzstunde und eine Überraschung im Wert von bis zu 100 €." };
    return null;
  }
  function summary() {
    var pr = promoFor();
    if (pr && !bk.note) { bk.note = "Stichwort: " + pr.kw; say("<p>Gute Nachricht: " + esc(pr.text) + " Ich habe das Stichwort „" + pr.kw + "“ in Ihre Anfrage übernommen. Die Aktion gilt nicht in Kombination mit anderen Aktionen.</p>"); }
    var r = BY[bk.room], m = message(), total = estimate();
    say("<p>Vielen Dank" + (bk.name ? ", " + esc(bk.name) : "") + ". Hier ist Ihre Anfrage – bitte prüfen Sie kurz die Angaben.</p>");
    node(function () {
      var w = d.createElement("div"); w.className = "cg-sum";
      w.innerHTML = "<h4>Ihre Anfrage</h4><dl>" +
        "<dt>Suite</dt><dd>" + esc(r.name) + "</dd><dt>Modell</dt><dd>" + m.labels[bk.offer] + "</dd>" +
        "<dt>Datum</dt><dd>" + fmtDate(bk.date) + "</dd><dt>Ankunft</dt><dd>" + (bk.time ? "ca. " + bk.time + " Uhr" : "flexibel") + "</dd>" +
        "<dt>Dauer</dt><dd>" + esc(m.dur) + "</dd><dt>Personen</dt><dd>" + bk.pers + "</dd>" +
        (m.ex.length ? "<dt>Extras</dt><dd>" + esc(m.ex.join(", ")) + "</dd>" : "") + (bk.note ? "<dt>Hinweis</dt><dd>" + esc(bk.note) + "</dd>" : "") + "</dl>" +
        '<div class="est"><div><small>Orientierungspreis laut Preisliste</small><small>unverbindlich</small></div><b>' + eur(total) + "</b></div>" +
        '<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + waLink(m.text) + '">Per WhatsApp senden</a>' +
        '<p class="note">Die Nachricht öffnet sich fertig formuliert in WhatsApp – Sie senden sie selbst. Verfügbarkeit und Endpreis bestätigt das Motel-A-Team persönlich.' + (bookingOpen() ? "" : " WhatsApp-Anfragen werden von 08:00 bis 20:00 Uhr bearbeitet" + (serviceOpen() ? "; für heute Abend erreichen Sie die Servicehotline unter " + esc(C.service) + "." : ".")) + "</p>";
      return w;
    });
    chips([
      { label: "SMS stattdessen", href: "sms:" + C.phoneIntl + "?&body=" + encodeURIComponent(m.text) },
      { label: "Anrufen", href: "tel:" + (serviceOpen() ? C.serviceIntl : C.phoneIntl) },
      { label: "Angaben ändern", act: function () { var keep = { room: bk.room }; bookStart(keep); } },
      { label: "Neue Frage", act: function () { bk = null; mainMenu("Sehr gern – womit kann ich noch helfen?"); } }
    ]);
    bk.done = true;
  }

  /* ---------- free-text understanding ---------- */
  var ROOM_RE = [
    ["king-suite", /king|suite 12|wellness ?suite 12/],
    ["mirror-love-room", /mirror|liebes ?nest 5|nest 5\b/],
    ["dark-room", /dark ?room|darkroom/],
    ["liebesnest-11", /liebes ?nest 11|nest 11\b|\bln ?11\b/],
    ["liebesnest-1", /liebes ?nest 1\b|nest 1\b|\bln ?1\b/],
    ["liebesnest-6", /liebes ?nest 6|nest 6\b|\bln ?6\b/],
    ["wellnesssuite-2", /(wellnes+ ?suite|suite|\bws) ?2\b/],
    ["wellnesssuite-3", /(wellnes+ ?suite|suite|\bws) ?3\b/],
    ["wellnesssuite-4", /(wellnes+ ?suite|suite|\bws) ?4\b/],
    ["wellnesssuite-7", /(wellnes+ ?suite|suite|\bws) ?7\b/],
    ["wellnesssuite-8", /(wellnes+ ?suite|suite|\bws) ?8\b/],
    ["wellnesssuite-9", /(wellnes+ ?suite|suite|\bws) ?9\b/]
  ];
  var RX = {
    cancel: /\b(abbrechen|abbruch|stopp?|neu starten|zurück zum menü|menü)\b/,
    greet: /^ (hallo|hi|hey|guten (tag|morgen|abend)|servus|moin|grüß gott)\b/,
    thanks: /\b(danke|vielen dank|merci|super danke)\b/,
    bye: /\b(tschüss|tschüs|ciao|bis bald|auf wiedersehen)\b/,
    human: /\b(mitarbeiter|mensch|person sprechen|team|telefon|nummer|anrufen|whatsapp|kontakt|erreichen|rückruf)\b/,
    discount: /\b(rabatt|nachlass|sonderpreis|verhandeln|günstiger machen|billiger machen|deal)\b/,
    avail: /\b(frei|verfügbar|verfuegbar|ausgebucht|belegt|noch was|noch platz)\b/,
    book: /\b(buchen|buchung|reservier|anfrage|anfragen|termin)/,
    recommend: /\b(empfehl|welche suite|welches zimmer|was passt|passende|vorschlag|romantisch|jahrestag|hochzeitstag|überrasch)/,
    price: /\b(preis|kost|euro|teuer|günstig|billig|tarif)|€/,
    whirl: /\b(whirlpool|jacuzzi|sprudel|badewanne)/,
    sauna: /\b(sauna|aufguss)/,
    checkin: /\b(check ?in|check ?out|einchecken|auschecken|anreise|abreise|öffnungszeit|geöffnet|wann (kann|darf)|uhrzeit|wie spät)/,
    park: /\b(park|garage|auto)\b|parkpl/,
    storno: /\b(storn|umbuch|absag|zurücktreten)/,
    pay: /\b(bezahl|zahlung|zahlen|kreditkarte|ec ?karte|bar\b|paypal|überweis|vorkasse)/,
    smoke: /\b(rauch|zigarett|vape|shisha)/,
    drinks: /\b(getränk|essen|mitbring|speisen|minibar|champagner|sekt|wein|alkohol)/,
    breakfast: /\b(frühstück|fruehstueck)/,
    pack: /\b(paket|ambiente|geburtstag|b ?day|deko|rosen|torte|kerzen|schaukel)/,
    voucher: /\b(gutschein|geschenk|verschenken)/,
    persons: /\b(personen|zu dritt|zu viert|dritte person|gruppe|mehr als zwei|zusatzperson)/,
    extend: /\b(verlänger|länger bleiben|zusatzstunde|überziehen)/,
    discreet: /\b(diskret|anonym|name angeben|ausweis|personalausweis|erkannt)/,
    address: /\b(adresse|anfahrt|route|wo (liegt|ist|seid|sind)|standort|maps|navi|lage)\b/,
    promo: /\b(aktion|advent|weihnacht|special|sonderangebot|angebote?)\b/,
    rules: /\b(regel|hausordnung|wachs|verboten|erlaubt|darf man)/,
    models: /\b(short ?time|tagesgast|over ?night|übernacht|nacht|stunden|aufenthaltsmodell|modelle)/,
    suites: /\b(suiten|zimmer|räume|liebesnester|alle suiten)\b/,
    unknown: /\b(hund|haustier|tier|kinder|kind|alter|minderjährig|barrierefrei|rollstuhl|rechnung|beschwerde|verloren|vergessen|karriere|job|bewerb|massage|pool draußen)/
  };

  function findRoom(t) { for (var i = 0; i < ROOM_RE.length; i++) if (ROOM_RE[i][1].test(t)) return BY[ROOM_RE[i][0]]; return null; }

  function parseDate(t) {
    var b = now(), add = null;
    if (/übermorgen/.test(t)) add = 2; else if (/morgen/.test(t)) add = 1; else if (/heute/.test(t)) add = 0;
    if (add !== null) return iso(new Date(b.getFullYear(), b.getMonth(), b.getDate() + add));
    var m = t.match(/(\d{1,2})\.\s?(\d{1,2})\.?(\d{2,4})?/);
    if (m) { var y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : b.getFullYear(); var dt = new Date(y, +m[2] - 1, +m[1]); if (dt < new Date(b.getFullYear(), b.getMonth(), b.getDate())) dt.setFullYear(dt.getFullYear() + 1); return iso(dt); }
    for (var i = 0; i < 7; i++) if (t.indexOf(WD[i].toLowerCase()) > -1) { var diff = (i - b.getDay() + 7) % 7 || 7; return iso(new Date(b.getFullYear(), b.getMonth(), b.getDate() + diff)); }
    return null;
  }
  function parseTime(t) {
    var m = t.match(/\b(\d{1,2})(?::|\.)?(\d{2})?\s*(uhr|h)?\b/);
    if (!m || (!m[3] && !m[2] && !/uhr|um /.test(t))) return null;
    var h = +m[1], mi = m[2] ? +m[2] : 0; if (h > 24 || mi > 59) return null;
    return pad(h % 24) + ":" + pad(mi);
  }
  function timeOk(tm) {
    var dt = new Date(bk.date + "T12:00:00"), we = dt.getDay() === 0 || dt.getDay() === 6;
    var p = tm.split(":"), v = +p[0] * 60 + +p[1]; if (v < 120) v += 1440;
    var start = bk.offer === "on" ? 1080 : (we ? 570 : 510);
    return v >= start && v <= 1500;
  }

  function handleStep(t, raw) {
    var s = step(); if (!s) return false;
    var r = bk.room && BY[bk.room];
    if (s === "room") { var fr = findRoom(t); if (fr) { bk.room = fr.slug; next(); return true; } if (RX.recommend.test(t)) { bk = null; finderStart(); return true; } return false; }
    if (s === "offer") {
      if (/short|2 ?std|zwei stunden|2 stunden/.test(t)) { if (!r.st) { say("<p>Short-Time ist für die " + esc(r.name) + " leider nicht buchbar – nur in der Wellnesssuite 2 und im Liebesnest 11.</p>"); next(); return true; } bk.offer = "st"; next(); return true; }
      if (/tages|3 ?std|drei stunden|3 stunden|tag\b/.test(t)) { bk.offer = "tg"; next(); return true; }
      if (/nacht|over|übernacht/.test(t)) { bk.offer = "on"; next(); return true; }
      return false;
    }
    if (s === "date") { var dv = parseDate(raw.toLowerCase()); if (dv) { bk.date = dv; next(); return true; } return false; }
    if (s === "time") {
      if (/flexibel|egal|weiß nicht|offen/.test(t)) { bk.time = null; next(); return true; }
      var tm = parseTime(raw.toLowerCase()); if (!tm) return false;
      if (!timeOk(tm)) { say("<p>Um " + tm + " Uhr ist leider kein Check-in möglich. " + (bk.offer === "on" ? "Over-Night: Check-in ab 18:00 Uhr." : "Check-in Mo.–Fr. 08:30–01:00 Uhr, Sa., So. und Feiertage 09:30–01:00 Uhr.") + " Welche Uhrzeit passt stattdessen?</p>"); return true; }
      bk.time = tm; next(); return true;
    }
    if (s === "hours") { var hm = t.match(/(\d)/); if (/nein|keine|genügen|reicht/.test(t)) { bk.hours = 0; next(); return true; } if (hm) { var n = +hm[1]; bk.hours = n >= 3 && /insgesamt|gesamt/.test(t) ? n - 3 : Math.min(n, 6); next(); return true; } return false; }
    if (s === "pers") {
      var pm = t.match(/(\d+)/), wn = { zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, " zu zweit": 2, " zu dritt": 3, " zu viert": 4 }, n2 = pm ? +pm[1] : null;
      if (!n2) for (var k in wn) if (t.indexOf(k) > -1) n2 = wn[k];
      if (!n2) return false;
      if (n2 > 4) { say("<p>Pro Suite sind maximal 4 Personen möglich (2 inklusive, plus höchstens 2 Zusatzpersonen). Für größere Wünsche wenden Sie sich bitte direkt an das Team.</p>"); handoffChips(); return true; }
      if (n2 < 2) n2 = 2; bk.pers = n2; next(); return true;
    }
    if (s === "extras") { if (/keine|ohne|weiter|nein|fertig/.test(t)) { bk.extrasDone = true; next(); return true; } return false; }
    if (s === "name") {
      if (/überspringen|nein|kein|anonym/.test(t)) { bk.name = null; next(); return true; }
      var nm = raw.replace(/^(ich bin|ich heiße|mein name ist|name:?)\s*/i, "").replace(/[^A-Za-zÄÖÜäöüß\- ]/g, "").trim().slice(0, 30);
      var looksLikeQuestion = raw.indexOf("?") > -1 || nm.split(" ").length > 3 || [RX.price, RX.book, RX.avail, RX.checkin, RX.whirl, RX.sauna, RX.park, RX.pay, RX.storno, RX.human, RX.cancel].some(function (re) { return re.test(t); });
      if (!nm || looksLikeQuestion) return false;
      bk.name = nm; next(); return true;
    }
    return false;
  }

  function route(raw) {
    var t = norm(raw);
    if (bk && !bk.done) {
      if (RX.cancel.test(t)) { bk = null; return mainMenu("Kein Problem, ich habe die Anfrage verworfen. Womit kann ich sonst helfen?"); }
      if (handleStep(t, raw)) return;
      var ref = bk, br = bk.room && BY[bk.room];
      if (br && /zusatzstunde|verlänger|länger bleiben/.test(t)) {
        say("<p>" + ((br.tg.hours && br.tg.hours.length) ? "In der " + esc(br.name) + " kostet " + br.tg.hours.map(function (h) { return "die " + esc(h[0]) + " " + eur(h[1]); }).join(", ") + "." : "Für die " + esc(br.name) + " ist keine Zusatzstunde gelistet.") + " Verlängern können Sie auch spontan nach dem Check-in per Anruf oder Nachricht.</p>");
        if (step()) { say("<p>Zurück zu Ihrer Anfrage:</p>"); next(); }
        return;
      }
      answer(t, raw);
      if (bk && bk === ref && !bk.done && step()) { say("<p>Zurück zu Ihrer Anfrage:</p>"); next(); }
      return;
    }
    answer(t, raw);
  }

  function answer(t, raw) {
    if (RX.cancel.test(t)) return mainMenu("Womit darf ich helfen?");
    if (RX.greet.test(t) && t.split(" ").length < 6) return mainMenu("Herzlich willkommen! Womit darf ich Ihnen helfen?");
    if (RX.thanks.test(t) && t.split(" ").length < 7) { say("<p>Sehr gern geschehen. Ich wünsche Ihnen eine wundervolle Auszeit im Motel A.</p>"); return chips([{ label: "Weitere Frage", act: function () { mainMenu("Was möchten Sie noch wissen?"); } }]); }
    if (RX.bye.test(t)) return say("<p>Auf Wiedersehen – wir freuen uns auf Ihren Besuch.</p>");
    if (RX.unknown.test(t)) return handoff(raw, "Diese Frage beantwortet Ihnen das Motel-A-Team am besten persönlich – dazu liegt mir keine geprüfte Information vor.");
    if (RX.discount.test(t)) return handoff(raw, "Individuelle Preisabsprachen kann ich leider nicht treffen – das bleibt dem Motel-A-Team vorbehalten. Aktuelle Aktionen nenne ich Ihnen aber gern.");
    var r = findRoom(t);
    if (r) {
      if (RX.avail.test(t)) return availability();
      if (RX.book.test(t)) return bookStart({ room: r.slug });
      if (RX.price.test(t)) {
        if (/(2|zwei) ?(std|stunden)|short/.test(t)) {
          if (r.st) { say("<p>Die <b>" + esc(r.name) + "</b> als <b>Short-Time</b> (2 Stunden, 2 Personen, mit " + (r.whirlpool && r.sauna ? "Whirlpool und Sauna" : "Zimmer") + ") kostet <b>" + eur(r.st.price) + "</b>, zuzüglich Parkplatz " + eur(r.st.parking) + " – zusammen also " + eur(r.st.price + r.st.parking) + ".</p><p>Die Verfügbarkeit bestätigt Ihnen das Team per WhatsApp.</p>", "Quelle: Preisliste " + r.name); return chips([{ label: "Short-Time anfragen", cls: "solid", act: function () { bookStart({ room: r.slug, offer: "st" }); } }, { label: "Alle Preise " + r.name, act: function () { roomPrices(r); } }]); }
          say("<p>Für die <b>" + esc(r.name) + "</b> gibt es kein 2-Stunden-Angebot. Der kürzeste Aufenthalt ist <b>Tagesgast: 3 Stunden für " + eur(r.tg.price) + "</b> inklusive Parkplatz. Short-Time (2 Std.) bieten nur die Wellnesssuite 2 und das Liebesnest 11.</p>", "Quelle: Preisliste " + r.name);
          return chips([{ label: "Tagesgast anfragen", cls: "solid", act: function () { bookStart({ room: r.slug, offer: "tg" }); } }, { label: "Wellnesssuite 2", act: function () { roomInfo(BY["wellnesssuite-2"]); } }]);
        }
        if (/nacht|over|übernacht/.test(t)) { say("<p>Over-Night in der <b>" + esc(r.name) + "</b>: <b>" + eur(r.on.price) + "</b> – " + esc(r.on.desc) + ". Check-in ab 18:00 Uhr.</p>", "Quelle: Preisliste " + r.name); return chips([{ label: "Over-Night anfragen", cls: "solid", act: function () { bookStart({ room: r.slug, offer: "on" }); } }]); }
        return roomPrices(r);
      }
      if (RX.whirl.test(t) || RX.sauna.test(t)) {
        var w = RX.whirl.test(t), s = RX.sauna.test(t), parts = [];
        if (w) parts.push(r.whirlpool ? "Ja – " + esc(r.whirlpool) + "." : "Nein, die " + esc(r.name) + " hat keinen Whirlpool.");
        if (s) parts.push(r.sauna ? "Ja – " + esc(r.sauna) + "." : "Nein, eine Sauna gibt es in der " + esc(r.name) + " nicht.");
        say("<p>" + parts.join(" ") + "</p>");
        return chips([{ label: "Mehr zur " + r.name, act: function () { roomInfo(r); } }].concat((!r.whirlpool && w) || (!r.sauna && s) ? [{ label: s ? "Suiten mit Sauna" : "Suiten mit Whirlpool", act: function () { wellnessList(s ? "sauna" : "whirl"); } }] : []));
      }
      if (/ausstattung|was gibt|equipment|tv|wlan|dusche|bett/.test(t)) return roomEquip(r);
      return roomInfo(r);
    }
    if (RX.avail.test(t)) return availability();
    if ((RX.whirl.test(t) || RX.sauna.test(t)) && /\b(welche|haben|gibt|wo|wieviele|wie viele)\b/.test(t) && !/empfehl|romant|passt/.test(t)) return wellnessList(RX.whirl.test(t) && RX.sauna.test(t) ? "both" : RX.sauna.test(t) ? "sauna" : "whirl");
    if (RX.recommend.test(t)) {
      var pref = {};
      if (RX.sauna.test(t)) pref.want = "wellness"; else if (RX.whirl.test(t)) pref.want = "whirlpool";
      if (/nacht|übernacht|over/.test(t)) pref.offer = "on"; else if (/short|2 stunden|zwei stunden/.test(t)) pref.offer = "st"; else if (/3 stunden|tagesgast/.test(t)) pref.offer = "tg";
      return finderStart(pref);
    }
    if (RX.book.test(t)) return bookStart();
    if (RX.promo.test(t)) return promos();
    if (RX.voucher.test(t)) return faq("gutschein");
    if (RX.sauna.test(t)) return wellnessList("sauna");
    if (RX.whirl.test(t)) return wellnessList("whirl");
    if (RX.breakfast.test(t)) { say("<p>Bei Over-Night können Sie Frühstück für 2 Personen vorbestellen: " + KB.breakfast.map(function (b) { return esc(b.name) + " " + eur(b.price); }).join(" oder ") + ".</p>", "Quelle: Motel A · Frühstück"); return chips([{ label: "Over-Night anfragen", act: function () { bookStart({ offer: "on" }); } }]); }
    if (RX.pack.test(t)) return packages();
    if (RX.storno.test(t)) return faq("storno");
    if (RX.pay.test(t)) return faq("zahlung");
    if (RX.smoke.test(t)) return faq("rauchen");
    if (RX.park.test(t)) return faq("parken");
    if (RX.extend.test(t)) return faq("verlaengern");
    if (RX.persons.test(t)) return faq("personen");
    if (RX.discreet.test(t)) return faq("name");
    if (RX.drinks.test(t)) return faq("getraenke");
    if (RX.rules.test(t)) return faq("regeln");
    if (RX.checkin.test(t)) return faq("checkin");
    if (RX.price.test(t) || RX.models.test(t)) return prices();
    if (RX.address.test(t)) { say("<p>Sie finden uns in der <b>" + esc(C.address) + "</b> – verkehrsgünstig und dennoch diskret gelegen. Zu jedem Zimmer gehört ein nummerierter Parkplatz auf dem Gelände.</p>"); return chips([{ label: "Route in Google Maps", href: C.maps }]); }
    if (RX.human.test(t)) return handoff(raw);
    if (RX.suites.test(t)) return finderStart();
    if (/\b(wie buche|wie kann ich buchen|ablauf)\b/.test(t)) return faq("buchen");
    fallback(raw);
  }

  /* ---------- open / close ---------- */
  function open(mode) {
    panel.classList.add("open"); fab.classList.add("hidden"); d.body.classList.add("cg-lock");
    if (!started) { started = true; if (mode === "book") { say("<p>Herzlich willkommen im <b>Motel A</b>. Ich bin Ihr digitaler Concierge.</p>"); bookStart(); } else greeting(); }
    else if (mode === "book" && !(bk && !bk.done)) bookStart();
    if (!("ontouchstart" in window)) setTimeout(function () { input.focus(); }, 350);
  }
  function close() { panel.classList.remove("open"); fab.classList.remove("hidden"); d.body.classList.remove("cg-lock"); fab.focus(); }
  fab.addEventListener("click", function () { open(); });
  panel.querySelector(".cg-x").addEventListener("click", close);
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("open")) close(); });
  d.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-concierge]");
    if (!t) return; e.preventDefault();
    var m = d.getElementById("menu"); if (m && m.classList.contains("open")) { m.classList.remove("open"); d.body.style.overflow = ""; }
    open(t.getAttribute("data-concierge"));
  });
  panel.querySelector("#cgForm").addEventListener("submit", function (e) {
    e.preventDefault(); var v = input.value.trim(); if (!v) return;
    input.value = ""; userSays(v); route(v);
  });
  // Preise-Seite/Suite: Raum vorbelegen, wenn Concierge auf Suite-Seite geöffnet wird
  window.MA_CONCIERGE = { open: open, ask: function (q) { open(); userSays(q); route(q); } };
})();
