<?php
/* Cinéma Jasmin (25/12) : musiques et bruitages ElevenLabs des épisodes 3 à 5, fabriqués par le serveur avec la clé du papa.
   POST {id, essai} (famille) → famille-data/cinema-sons/<id>.mp3 ; seuls les sons de sons.json, une seule fois chacun (5 essais au plus).
   GET ?son=<id> → le son (musique et bruits seulement, jamais une voix) : lu aussi par l'onglet ComfyUI du papa, où se fait le montage. */
declare(strict_types=1);
header('Cache-Control: no-store');
function fin(int $c, array $r): void { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); echo json_encode($r, JSON_UNESCAPED_UNICODE); exit; }
$S = json_decode((string)file_get_contents(__DIR__ . '/sons.json'), true) ?: []; $dir = dirname(__DIR__, 2) . '/famille-data/cinema-sons';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $id = (string)($_GET['son'] ?? ''); $f = "$dir/$id.mp3"; if (!isset($S[$id]) || !is_file($f)) fin(404, ['ok' => false]);
    if (($_SERVER['HTTP_ORIGIN'] ?? '') === 'http://127.0.0.1:8188') { header('Access-Control-Allow-Origin: http://127.0.0.1:8188'); header('Vary: Origin'); }
    header('Content-Type: audio/mpeg'); header('Content-Length: ' . filesize($f)); readfile($f); exit;
}
require dirname(__DIR__) . '/acces/garde.php'; ga_garde_api();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ga_coins() !== null) fin(403, ['ok' => false]);
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 2000), true); $id = (string)($d['id'] ?? ''); $x = $S[$id] ?? null; $essai = min(5, max(1, (int)($d['essai'] ?? 1)));
if (!$x) fin(400, ['ok' => false, 'err' => 'son']);
if (!is_dir($dir) && !@mkdir($dir, 0750, true)) fin(500, ['ok' => false, 'err' => 'dossier']);
$f = "$dir/$id.mp3"; if (is_file($f) && (int)@file_get_contents("$dir/$id.essai") >= $essai) fin(200, ['ok' => true, 'deja' => true, 'taille' => filesize($f)]);
$cle = (string)ga_reglage('elevenlabs_cle'); if ($cle === '') fin(404, ['ok' => false, 'err' => 'pas de clé']);
set_time_limit(280); ignore_user_abort(true); if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
[$u, $c] = $x['t'] === 'm' ? ['music', ['prompt' => $x['p'], 'music_length_ms' => (int)($x['d'] * 1000), 'model_id' => 'music_v1', 'force_instrumental' => true]]
    : ['sound-generation', ['text' => $x['p'], 'duration_seconds' => $x['d'], 'prompt_influence' => 0.4] + (isset($x['b']) ? ['loop' => true, 'model_id' => 'eleven_text_to_sound_v2'] : [])];
$ch = curl_init("https://api.elevenlabs.io/v1/$u?output_format=mp3_44100_128");
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 270, CURLOPT_HTTPHEADER => ['xi-api-key: ' . $cle, 'Content-Type: application/json'], CURLOPT_POSTFIELDS => json_encode($c, JSON_UNESCAPED_UNICODE)]);
$mp3 = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
if ($code !== 200 || !is_string($mp3) || strlen($mp3) < 2000) { $j = json_decode((string)$mp3, true); fin(502, ['ok' => false, 'err' => "ElevenLabs $code", 'dit' => mb_substr((string)($j['detail']['status'] ?? ''), 0, 80)]); }
if (file_put_contents($f, $mp3, LOCK_EX) === false) fin(500, ['ok' => false, 'err' => 'ecriture']);
file_put_contents("$dir/$id.essai", (string)$essai); fin(200, ['ok' => true, 'taille' => strlen($mp3)]);
