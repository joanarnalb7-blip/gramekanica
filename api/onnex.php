<?php
/**
 * GrameKànica · puente entre la web y la agenda de Onnex
 *
 * La web (lib/onnex.js en modo "api") llama a este archivo:
 *   GET  onnex.php?accion=huecos     → { "dias": [ { "fecha": "2026-12-15", "horas": ["09:15", …] }, … ] }
 *   POST onnex.php?accion=solicitud  → { "orden": "GK-261215-AB12" }
 *
 * La clave de Onnex vive SOLO aquí (en el servidor), nunca en el navegador.
 *
 * ESTADO: preparado, pero sin conectar. Faltan los datos de la API de Onnex
 * (URL, forma de autenticarse y nombres de los campos). Las partes a
 * completar están marcadas con  TODO ONNEX.
 * Mientras ONNEX_API_URL esté vacío:
 *   - "huecos" devuelve los huecos según el horario (sin ocupación real).
 *   - "solicitud" envía la solicitud por email al taller (TALLER_EMAIL),
 *     para que no se pierda ninguna, y devuelve un número de orden.
 */

// ── Configuración ─────────────────────────────────────────────
const ONNEX_API_URL  = '';   // TODO ONNEX: p. ej. https://api.onnex.es/v1   (pedir a Onnex)
const ONNEX_API_KEY  = '';   // TODO ONNEX: token / clave de API             (pedir a Onnex)
const ONNEX_TALLER_ID = '';  // TODO ONNEX: id del taller en Onnex, si lo piden
const TALLER_EMAIL   = '';   // email donde recibir solicitudes mientras no haya conexión
const ORIGEN_PERMITIDO = ''; // p. ej. https://gramekanica.es  (vacío = mismo dominio)
const DIAS_VISTA = 12;
const INTERVALO_MIN = 30;
const HORARIO = [ // 1 = lunes … 5 = viernes
  1 => [['09:15', '13:15'], ['15:15', '19:15']],
  2 => [['09:15', '13:15'], ['15:15', '19:15']],
  3 => [['09:15', '13:15'], ['15:15', '19:15']],
  4 => [['09:15', '13:15'], ['15:15', '19:15']],
  5 => [['09:15', '13:15'], ['15:15', '19:15']],
];

date_default_timezone_set('Europe/Madrid');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if (ORIGEN_PERMITIDO) header('Access-Control-Allow-Origin: ' . ORIGEN_PERMITIDO);

function responder($data, int $code = 200): void {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

function onnex_conectado(): bool { return ONNEX_API_URL !== '' && ONNEX_API_KEY !== ''; }

function onnex_request(string $method, string $path, ?array $body = null): array {
  $ch = curl_init(rtrim(ONNEX_API_URL, '/') . $path);
  $headers = [
    'Accept: application/json',
    'Authorization: Bearer ' . ONNEX_API_KEY, // TODO ONNEX: confirmar el tipo de autenticación
  ];
  if ($body !== null) { $headers[] = 'Content-Type: application/json'; curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body)); }
  curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 12]);
  $raw = curl_exec($ch);
  $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  if ($raw === false || $code >= 400) throw new RuntimeException('Onnex respondió ' . $code);
  return json_decode($raw, true) ?: [];
}

/** Huecos teóricos según horario (hoy: con 1 h de margen) */
function huecos_horario(): array {
  $out = []; $d = new DateTime('today'); $ahora = new DateTime();
  for ($i = 0; count($out) < DIAS_VISTA && $i < 40; $i++, $d->modify('+1 day')) {
    $dow = (int)$d->format('N');
    if (empty(HORARIO[$dow])) continue;
    $horas = [];
    foreach (HORARIO[$dow] as [$ini, $fin]) {
      $t = new DateTime($d->format('Y-m-d') . ' ' . $ini);
      $lim = (new DateTime($d->format('Y-m-d') . ' ' . $fin))->modify('-30 minutes');
      for (; $t <= $lim; $t->modify('+' . INTERVALO_MIN . ' minutes')) {
        if ($t < (clone $ahora)->modify('+60 minutes')) continue;
        $horas[] = $t->format('H:i');
      }
    }
    $out[] = ['fecha' => $d->format('Y-m-d'), 'horas' => $horas];
  }
  return $out;
}

function numero_orden(): string {
  $abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $r = '';
  for ($i = 0; $i < 4; $i++) $r .= $abc[random_int(0, strlen($abc) - 1)];
  return 'GK-' . date('ymd') . '-' . $r;
}

$accion = $_GET['accion'] ?? '';

try {
  // ── HUECOS LIBRES ──────────────────────────────────────────
  if ($accion === 'huecos') {
    $dias = huecos_horario();
    if (onnex_conectado()) {
      // TODO ONNEX: pedir a Onnex las citas/ocupación del rango y quitar las horas ocupadas.
      // Ejemplo orientativo (ajustar ruta y campos a la API real):
      // $desde = $dias[0]['fecha']; $hasta = end($dias)['fecha'];
      // $ocupadas = onnex_request('GET', "/agenda?desde=$desde&hasta=$hasta");
      // foreach ($dias as &$dia) { $dia['horas'] = array_values(array_filter($dia['horas'], fn($h) => !esta_ocupada($ocupadas, $dia['fecha'], $h))); }
    }
    responder(['dias' => $dias]);
  }

  // ── NUEVA SOLICITUD (pendiente de confirmar) ───────────────
  if ($accion === 'solicitud' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $d = json_decode(file_get_contents('php://input'), true) ?: [];
    $limpio = fn($k, $max = 200) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);

    $nombre = $limpio('nombre', 60); $movil = preg_replace('/[^\d+]/', '', $limpio('movil', 20));
    $matricula = strtoupper($limpio('matricula', 12));
    $fecha = $limpio('fecha', 10); $hora = $limpio('hora', 5);
    if (!$nombre || !preg_match('/^(\+34)?[6789]\d{8}$/', $movil) || !$matricula
        || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha) || !preg_match('/^\d{2}:\d{2}$/', $hora)
        || empty($d['privacidad'])) {
      responder(['error' => 'Datos incompletos'], 422);
    }

    $orden = numero_orden();
    $sintomas = implode(', ', array_map(fn($s) => mb_substr(strip_tags((string)$s), 0, 60), (array)($d['sintomas'] ?? [])));
    $descripcion = trim(($limpio('zonaNombre', 40) ?: $limpio('zona', 20)) . ': ' . $sintomas . '. ' . $limpio('comentario', 600)
      . (($d['llegada'] ?? '') === 'grua' ? ' [NECESITA GRÚA]' : '')
      . (!empty($d['whatsapp']) ? ' [Avisar por WhatsApp]' : ''));

    if (onnex_conectado()) {
      // TODO ONNEX: crear la cita como "pendiente de confirmar". Ajustar ruta y nombres de campo:
      onnex_request('POST', '/citas', [
        'taller'      => ONNEX_TALLER_ID,
        'estado'      => 'pendiente',          // TODO ONNEX: valor real del estado "pendiente de confirmar"
        'fecha'       => $fecha,
        'hora'        => $hora,
        'cliente'     => ['nombre' => $nombre, 'telefono' => $movil],
        'vehiculo'    => ['matricula' => $matricula, 'modelo' => $limpio('modelo', 60)],
        'descripcion' => $descripcion,
        'referencia'  => $orden,
        'origen'      => 'web',
      ]);
    } elseif (TALLER_EMAIL) {
      $txt = "Nueva solicitud de cita web ($orden) — PENDIENTE DE CONFIRMAR\n\n"
        . "Día y hora: $fecha $hora\nNombre: $nombre\nMóvil: $movil\nMatrícula: $matricula\nModelo: " . $limpio('modelo', 60)
        . "\n\n$descripcion\n";
      @mail(TALLER_EMAIL, "Cita web $orden · $fecha $hora", $txt, "Content-Type: text/plain; charset=UTF-8");
    } else {
      responder(['error' => 'Sin destino configurado'], 503);
    }
    responder(['orden' => $orden]);
  }

  responder(['error' => 'Acción no válida'], 400);
} catch (Throwable $e) {
  error_log('[gramekanica-onnex] ' . $e->getMessage());
  responder(['error' => 'No disponible'], 502);
}
