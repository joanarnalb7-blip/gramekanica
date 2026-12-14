/* GrameKànica · interacción
   Todo el contenido importante ya está en el HTML: esto solo añade
   animación, el estado abierto/cerrado y la cita online. */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  var D = window.__GK__ || {};
  var AG = window.GK_AGENDA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safe(fn, name) { try { fn(); } catch (e) { console.warn("[" + name + "]", e); } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ── Fechas en español ─────────────────────────────────── */
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var DIAS_C = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var MESES_C = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function partes(fecha) { var d = new Date(fecha + "T12:00:00Z"); return { dow: d.getUTCDay(), d: d.getUTCDate(), m: d.getUTCMonth() }; }
  function diasEntre(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5); }
  function hora(h) { return h.replace(/^0/, ""); }
  function relativo(fecha) {
    var hoy = AG ? AG.ahoraMadrid().fecha : fecha;
    var n = diasEntre(hoy, fecha), p = partes(fecha);
    var base = DIAS[p.dow] + " " + p.d + " de " + MESES[p.m];
    if (n === 0) return "Hoy, " + base;
    if (n === 1) return "Mañana, " + base;
    return base.charAt(0).toUpperCase() + base.slice(1);
  }

  /* ── Cabecera ──────────────────────────────────────────── */
  function initNav() {
    var nav = $("[data-nav]"), burger = $("[data-burger]");
    if (!nav) return;
    var onScroll = function () { nav.classList.toggle("is-scrolled", scrollY > 20); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    function close() { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Abrir menú"); }
    burger.addEventListener("click", function () {
      var open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
    $$("#menu a").forEach(function (a) { a.addEventListener("click", close); });
    addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* ── Abierto / cerrado (hora de Madrid) ────────────────── */
  function initStatus() {
    var box = $("[data-status]"), txt = $("[data-status-text]");
    if (!box || !AG) return;
    function toMin(s) { var p = s.split(":"); return +p[0] * 60 + +p[1]; }
    function update() {
      var now = AG.ahoraMadrid(), H = D.horario || {};
      var hoy = H[now.dia] || [];
      var abierto = null, siguiente = null;
      hoy.forEach(function (fr) {
        if (now.min >= toMin(fr[0]) && now.min < toMin(fr[1])) abierto = fr;
        else if (!siguiente && now.min < toMin(fr[0])) siguiente = fr;
      });
      box.classList.toggle("is-open", !!abierto);
      box.classList.toggle("is-closed", !abierto);
      if (abierto) {
        txt.textContent = "Abierto ahora · cierra a las " + hora(abierto[1]);
      } else if (siguiente) {
        txt.textContent = "Cerrado ahora · abre hoy a las " + hora(siguiente[0]);
      } else {
        for (var i = 1; i <= 7; i++) {
          var dia = (now.dia + i) % 7;
          if (H[dia] && H[dia].length) {
            txt.textContent = "Cerrado ahora · abre " + (i === 1 ? "mañana" : "el " + DIAS[dia]) + " a las " + hora(H[dia][0][0]);
            break;
          }
        }
      }
      // marca la fila de hoy en el horario de contacto
      var rows = $$(".hours tr");
      if (rows.length === 2) { rows[0].classList.toggle("is-today", now.dia >= 1 && now.dia <= 5); rows[1].classList.toggle("is-today", now.dia === 0 || now.dia === 6); }
    }
    update();
    setInterval(update, 60000);
  }

  /* ── Reveal al hacer scroll (con red de seguridad) ─────── */
  function initReveal() {
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-visible"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, sibs = $$(".reveal", el.parentNode);
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 70 + "ms";
        el.classList.add("is-visible");
        io.unobserve(el);
        setTimeout(function () { el.style.transitionDelay = ""; }, 1400);
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
    els.forEach(function (el) { io.observe(el); });
    setTimeout(function () {
      $$(".reveal:not(.is-visible)").forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("is-visible"); });
    }, 6000);
  }

  /* ── Brillo que sigue al ratón en las tarjetas ─────────── */
  function initCardGlow() {
    if (!canHover) return;
    document.addEventListener("pointermove", function (e) {
      var c = e.target.closest && e.target.closest(".card");
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px");
      c.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ── Contadores ────────────────────────────────────────── */
  function initCount() {
    var els = $$("[data-count]");
    if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, to = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), t0 = null;
        function step(t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / 1600, 1), v = to * (1 - Math.pow(1 - p, 3));
          el.textContent = v.toFixed(dec).replace(".", ",");
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ── Chispas de soldadura que siguen al ratón ──────────── */
  function initSparks() {
    var cv = $(".sparks");
    if (!cv || !canHover || reduced) { if (cv) cv.remove(); return; }
    var ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), P = [], running = false, lx = null, ly = null;
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    addEventListener("resize", size);
    function spawn(x, y, dx, dy) {
      var speed = Math.hypot(dx, dy), n = Math.min(5, 1 + Math.floor(speed / 10));
      for (var i = 0; i < n && P.length < 240; i++) {
        var a = Math.random() * Math.PI * 2, v = 1.2 + Math.random() * 3.4;
        P.push({
          x: x, y: y,
          vx: Math.cos(a) * v + dx * 0.12,
          vy: Math.sin(a) * v - 1.6 + dy * 0.08,
          life: 1, decay: 0.016 + Math.random() * 0.03,
          hue: 18 + Math.random() * 28, w: 1 + Math.random() * 1.6
        });
      }
      if (!running) { running = true; requestAnimationFrame(tick); }
    }
    function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = "lighter";
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        p.vy += 0.16; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { P.splice(i, 1); continue; }
        ctx.strokeStyle = "hsla(" + p.hue + ",100%," + (55 + p.life * 35) + "%," + p.life + ")";
        ctx.lineWidth = p.w * p.life + .3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
        ctx.stroke();
      }
      if (P.length) requestAnimationFrame(tick);
      else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      if (lx !== null) {
        var dx = e.clientX - lx, dy = e.clientY - ly;
        if (Math.abs(dx) + Math.abs(dy) > 3) spawn(e.clientX, e.clientY, dx, dy);
      }
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
    addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse") return;
      for (var k = 0; k < 4; k++) spawn(e.clientX, e.clientY, (Math.random() - .5) * 30, -10);
    }, { passive: true });
  }

  /* ── Engranaje: acelera un poco al hacer scroll ────────── */
  function initGear() {
    var big = $(".gear--big"), small = $(".gear--small");
    if (!big || !big.getAnimations) return;
    var timer;
    addEventListener("scroll", function () {
      [big, small].forEach(function (g) { g.getAnimations().forEach(function (a) { a.playbackRate = 4; }); });
      clearTimeout(timer);
      timer = setTimeout(function () {
        [big, small].forEach(function (g) { g.getAnimations().forEach(function (a) { a.playbackRate = 1; }); });
      }, 160);
    }, { passive: true });
  }

  /* ── Cita online ───────────────────────────────────────── */
  var W = null; // API del asistente, la usa también la tarjeta del hero

  function initWizard() {
    var form = $("[data-wizard]"), booking = $("[data-booking]");
    if (!form || !AG) return;
    if (form.dataset.bound) return;
    form.dataset.bound = "1";

    var demo = AG.modo !== "api";
    if (demo) $("[data-demo-banner]").hidden = false;

    var paso = 1, S = { fecha: null, hora: null };
    var panels = $$("[data-panel]", form), tabs = $$("[data-step-tab]", form);
    var bPrev = $("[data-prev]", form), bNext = $("[data-next]", form), bSend = $("[data-submit]", form);
    var car = $("[data-car]"), symBox = $("[data-symptoms]"), daysBox = $("[data-days]"), timesBox = $("[data-times]");
    var Z = D.zonas || {};

    function val(name) { var el = form.elements[name]; if (!el) return ""; if (el.type === "checkbox") return el.checked; return (el.value || "").trim(); }
    function radio(name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ""; }
    function sintomas() { return $$('input[name="sintoma"]:checked', form).map(function (i) { return i.value; }); }

    function go(n) {
      paso = n;
      panels.forEach(function (p) { var on = +p.dataset.panel === n; p.hidden = !on; p.classList.toggle("is-active", on); });
      tabs.forEach(function (t) { var k = +t.dataset.stepTab; t.classList.toggle("is-active", k === n); t.classList.toggle("is-done", k < n); });
      $("[data-step-bar]").style.width = (n * 25) + "%";
      bPrev.hidden = n === 1;
      bNext.hidden = n === 4;
      bSend.hidden = n !== 4;
      if (n === 3) cargarDias();
      var top = form.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .5) scrollTo({ top: scrollY + top - 90, behavior: reduced ? "auto" : "smooth" });
    }

    function valida(n) {
      var err = $('[data-error="' + n + '"]', form), ok = true;
      if (n === 1) ok = !!radio("zona");
      if (n === 3) ok = !!(S.fecha && S.hora);
      if (n === 4) {
        $$("[data-panel='4'] input", form).forEach(function (i) {
          var bad = !i.checkValidity();
          var wrap = i.closest(".field, .check");
          if (wrap) wrap.classList.toggle("is-invalid", bad);
          if (bad) ok = false;
        });
        if (!ok) { var first = $("[data-panel='4'] .is-invalid input", form); if (first) first.focus(); }
      }
      if (err) err.hidden = ok;
      return ok;
    }

    /* Paso 1: zona desde el dibujo o la lista */
    function setZona(z) {
      var input = form.querySelector('input[name="zona"][value="' + z + '"]');
      if (input) { input.checked = true; input.dispatchEvent(new Event("change", { bubbles: true })); }
    }
    $$(".hot", car).forEach(function (h) {
      h.addEventListener("click", function () { setZona(h.dataset.zone); });
      h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setZona(h.dataset.zone); } });
    });
    form.addEventListener("change", function (e) {
      if (e.target.name === "zona") {
        var z = e.target.value;
        car.classList.add("has-zone");
        $$(".hot", car).forEach(function (h) { h.classList.toggle("is-on", h.dataset.zone === z); });
        pintarSintomas(z);
        $('[data-error="1"]', form).hidden = true;
      }
      if (e.target.name === "llegada") $("[data-grua-note]").hidden = e.target.value !== "grua";
      resumen();
    });
    form.addEventListener("input", function (e) {
      var w = e.target.closest(".field, .check");
      if (w && w.classList.contains("is-invalid") && e.target.checkValidity()) w.classList.remove("is-invalid");
      resumen();
    });

    function pintarSintomas(z) {
      var zona = Z[z] || { nombre: z, sintomas: [] };
      $("[data-zone-name]").textContent = "· " + zona.nombre;
      symBox.innerHTML = zona.sintomas.map(function (s) {
        return '<label class="chip"><input type="checkbox" name="sintoma" value="' + esc(s) + '" /><span>' + esc(s) + "</span></label>";
      }).join("");
    }

    /* Paso 3: días y horas desde la agenda */
    var diasData = null;
    function cargarDias() {
      if (diasData) return;
      daysBox.innerHTML = '<p class="times__empty">Consultando huecos libres…</p>';
      AG.huecos().then(function (dias) {
        diasData = dias;
        if (!dias.length) { daysBox.innerHTML = '<p class="times__empty">No hay huecos online estos días. Llámanos al ' + esc(D.telefono) + ".</p>"; return; }
        daysBox.innerHTML = dias.map(function (d) {
          var p = partes(d.fecha), lleno = !d.horas.length;
          return '<button type="button" class="day" data-fecha="' + d.fecha + '"' + (lleno ? " disabled" : "") + ' role="radio" aria-checked="false">' +
            "<small>" + DIAS_C[p.dow] + "</small><strong>" + p.d + "</strong><em>" + (lleno ? "Completo" : MESES_C[p.m]) + "</em></button>";
        }).join("");
        var pre = S.fecha && dias.some(function (d) { return d.fecha === S.fecha && d.horas.length; }) ? S.fecha : null;
        var first = dias.filter(function (d) { return d.horas.length; })[0];
        elegirDia(pre || (first && first.fecha), true);
      }).catch(function () {
        daysBox.innerHTML = '<p class="times__empty">No hemos podido consultar la agenda ahora mismo. Llámanos al <a href="tel:' + esc(D.telefonoLink) + '">' + esc(D.telefono) + "</a> y te damos hora.</p>";
      });
    }
    daysBox.addEventListener("click", function (e) {
      var b = e.target.closest(".day");
      if (b) elegirDia(b.dataset.fecha);
    });
    function elegirDia(fecha, keepHora) {
      if (!fecha || !diasData) return;
      if (S.fecha !== fecha) { if (!keepHora) S.hora = null; }
      S.fecha = fecha;
      $$(".day", daysBox).forEach(function (b) { var on = b.dataset.fecha === fecha; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
      var sel = $('.day[data-fecha="' + fecha + '"]', daysBox);
      if (sel && sel.scrollIntoView && keepHora) daysBox.scrollLeft = Math.max(0, sel.offsetLeft - 8);
      var d = diasData.filter(function (x) { return x.fecha === fecha; })[0] || { horas: [] };
      if (S.hora && d.horas.indexOf(S.hora) < 0) S.hora = null;
      var man = d.horas.filter(function (h) { return h < "14:00"; }), tar = d.horas.filter(function (h) { return h >= "14:00"; });
      function grupo(t, hs) {
        if (!hs.length) return "";
        return '<div class="times__group"><p class="times__label">' + t + '</p><div class="times__grid">' +
          hs.map(function (h) { return '<button type="button" class="time' + (h === S.hora ? " is-on" : "") + '" data-hora="' + h + '">' + hora(h) + "</button>"; }).join("") +
          "</div></div>";
      }
      timesBox.innerHTML = (grupo("Mañana", man) + grupo("Tarde", tar)) || '<p class="times__empty">Este día ya no quedan huecos.</p>';
      resumen();
    }
    timesBox.addEventListener("click", function (e) {
      var b = e.target.closest(".time");
      if (!b) return;
      S.hora = b.dataset.hora;
      $$(".time", timesBox).forEach(function (t) { t.classList.toggle("is-on", t === b); });
      $('[data-error="3"]', form).hidden = true;
      resumen();
    });

    /* Resumen lateral */
    function put(k, v) { var dd = $('[data-sum="' + k + '"]'); if (!dd) return; dd.textContent = v || "—"; dd.classList.toggle("is-empty", !v); }
    function resumen() {
      var z = radio("zona");
      put("zona", z ? (Z[z] || {}).nombre : "");
      var s = sintomas(), c = val("comentario");
      put("sintomas", s.length ? s.join(", ") + (c ? " · «" + (c.length > 60 ? c.slice(0, 60) + "…" : c) + "»" : "") : (c ? "«" + (c.length > 80 ? c.slice(0, 80) + "…" : c) + "»" : ""));
      put("llegada", radio("llegada") === "grua" ? "Necesita grúa" : "Conduciendo");
      put("cuando", S.fecha && S.hora ? relativo(S.fecha) + " · " + hora(S.hora) : (S.fecha ? relativo(S.fecha) : ""));
      var n = val("nombre"), m = val("movil"), mt = val("matricula").toUpperCase(), mo = val("modelo");
      put("contacto", [n, m, [mt, mo].filter(Boolean).join(" · ")].filter(Boolean).join(" — "));
    }

    bNext.addEventListener("click", function () { if (valida(paso)) go(paso + 1); });
    bPrev.addEventListener("click", function () { go(paso - 1); });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && paso < 4) { e.preventDefault(); bNext.click(); }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (paso !== 4 || !valida(4)) return;
      var z = radio("zona");
      var datos = {
        zona: z, zonaNombre: (Z[z] || {}).nombre, sintomas: sintomas(), comentario: val("comentario"),
        llegada: radio("llegada"), fecha: S.fecha, hora: S.hora,
        nombre: val("nombre"), movil: val("movil"), matricula: val("matricula").toUpperCase().replace(/\s+/g, " "),
        modelo: val("modelo"), whatsapp: !!val("whatsapp"), privacidad: !!val("privacidad"),
        origen: "web", estado: "pendiente_confirmar"
      };
      bSend.disabled = true; bSend.textContent = "Enviando…";
      AG.enviarSolicitud(datos).then(function (r) {
        $("[data-order]").textContent = r.orden;
        $("[data-done-when]").textContent = relativo(S.fecha) + " · " + hora(S.hora);
        $("[data-done-text]").textContent = r.demo
          ? "Vista de prueba: esta solicitud no se ha enviado al taller porque la agenda de Onnex aún no está conectada."
          : "Te llamaremos" + (datos.whatsapp ? " o escribiremos por WhatsApp" : "") + " para confirmar la cita. Hasta entonces, el hueco queda apartado para ti.";
        booking.classList.add("is-done");
        $("[data-done]").hidden = false;
        $("[data-done]").focus({ preventScroll: true });
        scrollTo({ top: scrollY + booking.getBoundingClientRect().top - 100, behavior: reduced ? "auto" : "smooth" });
      }).catch(function () {
        var err = $('[data-error="4"]', form);
        err.innerHTML = 'No se ha podido enviar. Inténtalo de nuevo o llámanos al <a href="tel:' + esc(D.telefonoLink) + '">' + esc(D.telefono) + "</a>.";
        err.hidden = false;
      }).then(function () { bSend.disabled = false; bSend.textContent = "Enviar solicitud"; });
    });

    $("[data-reset]").addEventListener("click", function () {
      form.reset();
      S = { fecha: null, hora: null }; diasData = null;
      symBox.innerHTML = ""; $("[data-zone-name]").textContent = "";
      car.classList.remove("has-zone");
      $$(".hot", car).forEach(function (h) { h.classList.remove("is-on"); });
      $("[data-grua-note]").hidden = true;
      $$(".is-invalid", form).forEach(function (x) { x.classList.remove("is-invalid"); });
      booking.classList.remove("is-done");
      $("[data-done]").hidden = true;
      resumen(); go(1);
    });

    resumen();
    W = {
      preseleccionar: function (fecha, h) { S.fecha = fecha; S.hora = h; diasData = null; resumen(); }
    };
  }

  /* ── Tarjeta "próximo hueco" del hero ──────────────────── */
  function initSlotCard() {
    var when = $("[data-slot-when]"), btn = $("[data-slot-book]");
    if (!when || !AG) return;
    AG.proximoHueco().then(function (h) {
      if (!h) { when.textContent = "Llámanos y te buscamos hueco"; return; }
      when.textContent = relativo(h.fecha) + " · " + hora(h.hora);
      btn.addEventListener("click", function () { if (W) W.preseleccionar(h.fecha, h.hora); });
    }).catch(function () {
      when.textContent = "Llámanos: " + D.telefono;
      btn.textContent = "Llamar ahora"; btn.href = "tel:" + D.telefonoLink;
    });
  }

  /* ── Opiniones ─────────────────────────────────────────── */
  function initReviews() {
    var box = $("[data-carousel]"), O = D.opiniones;
    if (!box || !O) return;
    var g = $("[data-google-link]");
    if (g && O.urlGoogle) g.href = O.urlGoogle;
    if (box.children.length === 0) {
      var G = '<svg class="review__g" viewBox="0 0 48 48" aria-label="Google"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>';
      box.innerHTML = O.lista.map(function (r) {
        var n = Math.max(0, Math.min(5, r.estrellas | 0));
        return '<article class="card review">' +
          '<div class="review__top"><span class="review__stars" aria-label="' + n + ' de 5 estrellas">' + "★".repeat(n) + "<i>" + "★".repeat(5 - n) + "</i></span>" + G + "</div>" +
          (O.ejemplo ? '<span class="review__tag">Texto de ejemplo · sustituir por reseña real</span>' : "") +
          "<blockquote>" + esc(r.texto) + "</blockquote>" +
          '<p class="review__who"><span class="review__av">' + esc((r.autor || "?").charAt(0)) + "</span>" + esc(r.autor) + "</p>" +
          "</article>";
      }).join("");
    }
    function by(dir) {
      var card = box.firstElementChild; if (!card) return;
      var w = card.getBoundingClientRect().width + 16;
      var max = box.scrollWidth - box.clientWidth - 4;
      if (dir > 0 && box.scrollLeft >= max) box.scrollTo({ left: 0 });
      else if (dir < 0 && box.scrollLeft <= 4) box.scrollTo({ left: max });
      else box.scrollBy({ left: dir * w });
    }
    $("[data-car-prev]").addEventListener("click", function () { by(-1); stop(); });
    $("[data-car-next]").addEventListener("click", function () { by(1); stop(); });
    box.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") by(1); if (e.key === "ArrowLeft") by(-1); });
    var auto = setInterval(function () { if (!document.hidden && isVisible(box)) by(1); }, 6000);
    function stop() { clearInterval(auto); }
    box.addEventListener("pointerdown", stop, { once: true });
    box.addEventListener("mouseover", stop, { once: true });
  }
  function isVisible(el) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }

  /* ── Mapa: solo carga al pedirlo (privacidad) ──────────── */
  function initMap() {
    var b = $("[data-map-load]"), m = $("[data-map]");
    if (!b || !m) return;
    b.addEventListener("click", function () {
      if ($("iframe", m)) return;
      var f = document.createElement("iframe");
      f.src = D.mapsEmbed; f.title = "Mapa: GrameKànica, Carrer del Perú 23"; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade";
      m.innerHTML = ""; m.appendChild(f);
    });
  }

  /* ── Botón flotante ────────────────────────────────────── */
  function initFab() {
    var fab = $("[data-fab]"), hero = $(".hero"), cita = $("#cita");
    if (!fab || !hero || !("IntersectionObserver" in window)) { if (fab) fab.classList.add("is-shown"); return; }
    var heroVis = true, citaVis = false;
    function upd() { fab.classList.toggle("is-shown", !heroVis && !citaVis); }
    new IntersectionObserver(function (e) { heroVis = e[0].isIntersecting; upd(); }, { threshold: 0.05 }).observe(hero);
    new IntersectionObserver(function (e) { citaVis = e[0].isIntersecting; upd(); }, { threshold: 0.01 }).observe(cita);
  }

  function boot() {
    safe(initNav, "nav");
    safe(initStatus, "status");
    safe(initReveal, "reveal");
    safe(initCardGlow, "cardGlow");
    safe(initCount, "count");
    safe(initSparks, "sparks");
    safe(initGear, "gear");
    safe(initWizard, "wizard");
    safe(initSlotCard, "slotCard");
    safe(initReviews, "reviews");
    safe(initMap, "map");
    safe(initFab, "fab");
    safe(function () { var y = $("[data-year]"); if (y) y.textContent = new Date().getFullYear(); }, "year");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
