/* GrameKànica — datos editables de la web
   Cambia aquí textos, horario, opiniones y la conexión con Onnex.
   No hace falta tocar main.js para nada de esto. */
(function () {
  "use strict";

  window.__GK__ = {
    nombre: "GrameKànica",
    telefono: "934 68 25 73",
    telefonoLink: "+34934682573",
    direccion: "Carrer del Perú, 23, 08921 Santa Coloma de Gramenet",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Carrer+del+Per%C3%BA+23+08921+Santa+Coloma+de+Gramenet",
    mapsEmbed: "https://www.google.com/maps?q=Carrer%20del%20Per%C3%BA%2023%2C%2008921%20Santa%20Coloma%20de%20Gramenet&z=16&output=embed",

    /* Horario: 1 = lunes … 5 = viernes. Sábado (6) y domingo (0) cerrado. */
    horario: {
      1: [["09:15", "13:15"], ["15:15", "19:15"]],
      2: [["09:15", "13:15"], ["15:15", "19:15"]],
      3: [["09:15", "13:15"], ["15:15", "19:15"]],
      4: [["09:15", "13:15"], ["15:15", "19:15"]],
      5: [["09:15", "13:15"], ["15:15", "19:15"]]
    },

    /* ── CONEXIÓN CON ONNEX ──────────────────────────────────────────
       modo "demo": huecos simulados a partir del horario y la solicitud
                    NO se envía a ningún sitio (se muestra un aviso).
       modo "api":  la web habla con api/onnex.php (en tu Hostinger), que es
                    quien guarda la clave de Onnex y lee huecos / crea la
                    solicitud pendiente de confirmar. Ver api/LEEME-ONNEX.md */
    onnex: {
      modo: "demo",
      endpoint: "api/onnex.php",
      intervaloMin: 30,   // cada cuánto se ofrece un hueco de entrada
      diasVista: 12       // días laborables que se muestran
    },

    /* ── OPINIONES DE GOOGLE ─────────────────────────────────────────
       Pega aquí reseñas REALES de la ficha de Google (texto, nombre tal
       como aparece, estrellas). Mientras "ejemplo" sea true, cada tarjeta
       muestra la etiqueta "Texto de ejemplo" para que nadie las tome por
       reales. Cuando estén las de verdad, pon ejemplo: false. */
    opiniones: {
      ejemplo: true,
      nota: "4,8",
      total: 52,
      urlGoogle: "https://www.google.com/maps/search/?api=1&query=GrameK%C3%A0nica+Santa+Coloma+de+Gramenet",
      lista: [
        { autor: "Nombre de Google", estrellas: 5, texto: "Aquí va el texto de una reseña real copiada de Google: qué le hicieron al coche y cómo fue el trato." },
        { autor: "Nombre de Google", estrellas: 5, texto: "Segunda reseña real. Mejor si habla de precio, de que explicaron la avería o de que cumplieron el plazo." },
        { autor: "Nombre de Google", estrellas: 5, texto: "Tercera reseña real. Las de una o dos frases quedan mejor en el carrusel que las muy largas." },
        { autor: "Nombre de Google", estrellas: 4, texto: "Cuarta reseña real. No hace falta que todas sean de cinco estrellas: da más confianza." },
        { autor: "Nombre de Google", estrellas: 5, texto: "Quinta reseña real. Puedes añadir o quitar tarjetas copiando una de estas líneas." }
      ]
    },

    /* Síntomas que se ofrecen según la zona elegida en la cita */
    zonas: {
      motor:      { nombre: "Motor",              sintomas: ["Ruido extraño", "Pierde potencia", "Sale humo", "Testigo de motor encendido", "Le cuesta arrancar", "Pierde aceite o líquido"] },
      luces:      { nombre: "Luces y batería",    sintomas: ["No arranca", "Testigo de batería", "Luz fundida", "Luces débiles", "Fallo eléctrico (elevalunas, cierre…)"] },
      frenos:     { nombre: "Frenos",             sintomas: ["Chirrían", "Vibra al frenar", "Pedal blando o largo", "Testigo de frenos", "Tira hacia un lado"] },
      ruedas:     { nombre: "Ruedas",             sintomas: ["Pinchazo", "Cambio de neumáticos", "Desgaste irregular", "Vibra el volante", "Alineación"] },
      aire:       { nombre: "Aire acondicionado", sintomas: ["No enfría", "Huele mal", "Hace ruido", "Recarga de gas"] },
      escape:     { nombre: "Escape",             sintomas: ["Ruido fuerte", "Humo de color", "Huele a gases", "Pieza suelta que golpea"] },
      suspension: { nombre: "Suspensión",         sintomas: ["Golpes en los baches", "Se inclina en curvas", "Ruido al girar", "Más bajo de un lado"] },
      revision:   { nombre: "Revisión",           sintomas: ["Mantenimiento según libro", "Cambio de aceite y filtros", "Pre-ITV", "Revisión antes de un viaje"] }
    }
  };
})();
