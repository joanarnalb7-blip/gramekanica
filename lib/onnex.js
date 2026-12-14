/* GrameKànica — conector de agenda (Onnex)
   La web solo usa estas tres funciones; cambiar de "demo" a "api" no
   toca el diseño:
     GK_AGENDA.huecos()          → [{ fecha:"2026-12-15", horas:["09:15", …] }, …]
     GK_AGENDA.proximoHueco()    → { fecha, hora } | null
     GK_AGENDA.enviarSolicitud(d)→ { orden:"GK-…" }   (pendiente de confirmar) */
(function () {
  "use strict";

  var D = window.__GK__ || {};
  var CFG = D.onnex || { modo: "demo" };
  var TZ = "Europe/Madrid";

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function toMin(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
  function toHHMM(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }

  /* Fecha y hora actuales en Madrid, sea cual sea la zona del visitante */
  function ahoraMadrid() {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var fecha = o.year + "-" + o.month + "-" + o.day;
    var d = new Date(fecha + "T12:00:00Z");
    return { fecha: fecha, dia: d.getUTCDay(), min: (+o.hour % 24) * 60 + +o.minute };
  }

  function sumarDias(fecha, n) {
    var d = new Date(fecha + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function diaSemana(fecha) { return new Date(fecha + "T12:00:00Z").getUTCDay(); }

  /* Huecos teóricos según horario (sin ocupación) */
  function huecosTeoricos() {
    var now = ahoraMadrid();
    var paso = CFG.intervaloMin || 30;
    var out = [];
    for (var i = 0; out.length < (CFG.diasVista || 12) && i < 40; i++) {
      var f = sumarDias(now.fecha, i);
      var franjas = (D.horario || {})[diaSemana(f)];
      if (!franjas) continue;
      var horas = [];
      franjas.forEach(function (fr) {
        // la última entrada se ofrece 30 min antes del cierre de la franja
        for (var m = toMin(fr[0]); m <= toMin(fr[1]) - 30; m += paso) {
          if (i === 0 && m < now.min + 60) continue; // hoy: al menos 1 h de margen
          horas.push(toHHMM(m));
        }
      });
      out.push({ fecha: f, horas: horas });
    }
    return out;
  }

  /* DEMO: ocupación simulada pero estable (misma fecha → mismos huecos) */
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function huecosDemo() {
    return huecosTeoricos().map(function (d) {
      return { fecha: d.fecha, horas: d.horas.filter(function (h) { return hash(d.fecha + h) % 10 > 3; }) };
    });
  }

  function orden() {
    var n = ahoraMadrid().fecha.replace(/-/g, "").slice(2);
    var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 4; i++) r += abc[Math.floor(Math.random() * abc.length)];
    return "GK-" + n + "-" + r;
  }

  function api(accion, opts) {
    var url = CFG.endpoint + "?accion=" + encodeURIComponent(accion);
    return fetch(url, Object.assign({ headers: { "Accept": "application/json" } }, opts || {}))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || j.error) throw new Error(j.error || ("HTTP " + r.status));
          return j;
        });
      });
  }

  var cache = null;

  window.GK_AGENDA = {
    modo: CFG.modo,
    ahoraMadrid: ahoraMadrid,

    huecos: function () {
      if (cache) return cache;
      if (CFG.modo === "api") {
        cache = api("huecos").then(function (j) { return j.dias || []; })
          .catch(function (e) { cache = null; throw e; });
      } else {
        cache = Promise.resolve(huecosDemo());
      }
      return cache;
    },

    proximoHueco: function () {
      return this.huecos().then(function (dias) {
        for (var i = 0; i < dias.length; i++) {
          if (dias[i].horas && dias[i].horas.length) return { fecha: dias[i].fecha, hora: dias[i].horas[0] };
        }
        return null;
      });
    },

    enviarSolicitud: function (datos) {
      if (CFG.modo === "api") {
        return api("solicitud", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(datos)
        }).then(function (j) { cache = null; return { orden: j.orden }; });
      }
      return new Promise(function (res) { setTimeout(function () { res({ orden: orden(), demo: true }); }, 900); });
    }
  };
})();
