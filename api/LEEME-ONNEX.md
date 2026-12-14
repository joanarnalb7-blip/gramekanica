# Conectar la cita online con Onnex

La web ya está preparada. Ahora mismo funciona en **modo demo**: los huecos se calculan a partir del horario y las solicitudes **no se envían a ningún sitio**. La web muestra un aviso para que nadie piense que ha reservado de verdad.

## Qué hay que pedirle a Onnex

1. ¿Tienen **API** para leer la agenda (huecos u ocupación) y crear citas?
2. **URL** de la API y **cómo se autentica** (token, clave, usuario…).
3. Cómo se crea una cita en estado **«pendiente de confirmar»** y qué campos pide (cliente, teléfono, matrícula, descripción…).
4. Si en lugar de API ofrecen un **widget o enlace de cita online** propio.

## Cuando tengas esos datos

1. Abre `api/onnex.php` y rellena `ONNEX_API_URL`, `ONNEX_API_KEY` (y `ONNEX_TALLER_ID` si lo piden). Ajusta las partes marcadas con `TODO ONNEX` a los nombres reales de la API.
2. Abre `lib/manifest.js` y cambia `modo: "demo"` por `modo: "api"`.
3. Sube la carpeta a Hostinger (el hosting tiene que tener PHP, cosa que Hostinger tiene).

## Opción intermedia (sin Onnex todavía)

Si quieres recibir solicitudes reales ya, sin esperar a Onnex:

1. En `api/onnex.php` pon tu email en `TALLER_EMAIL`.
2. En `lib/manifest.js` pon `modo: "api"`.

Cada solicitud te llegará por email con su número de orden y la pasáis a Onnex a mano. Los huecos se muestran según el horario (sin saber qué está ocupado).
