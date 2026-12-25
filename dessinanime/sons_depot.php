<?php
/* Cinéma Jasmin (25/12) : musiques et bruitages ElevenLabs des épisodes 3 à 5 (faits avec le connecteur : la clé du site ne sait faire que des voix).
   POST {id, url} (famille) : le serveur va chercher le mp3 chez ElevenLabs → famille-data/cinema-sons/<id>.mp3 ; seuls les noms de sons.json.
   GET ?son=<id> → le son (musique et bruits ; « reel » : la voix off d'une vidéo faite pour être publiée) : lu aussi par l'onglet ComfyUI du papa, où se fait le montage. */
declare(strict_types=1);
header('Cache-Control: no-store');
function fin(int $c, array $r): void { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); echo json_encode($r, JSON_UNESCAPED_UNICODE); exit; }
$S = json_decode((string)file_get_contents(__DIR__ . '/sons.json'), true) ?: []; $dir = dirname(__DIR__, 2) . '/famille-data/cinema-sons';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $id = (string)($_GET['son'] ?? ''); $f = "$dir/$id.mp3"; if (!in_array($id, $S, true) || !is_file($f)) fin(404, ['ok' => false]);
    if (($_SERVER['HTTP_ORIGIN'] ?? '') === 'http://127.0.0.1:8188') { header('Access-Control-Allow-Origin: http://127.0.0.1:8188'); header('Vary: Origin'); }
    header('Content-Type: audio/mpeg'); header('Content-Length: ' . filesize($f)); readfile($f); exit;
}
require dirname(__DIR__) . '/acces/garde.php'; ga_garde_api();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ga_coins() !== null) fin(403, ['ok' => false]);
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true); $id = (string)($d['id'] ?? ''); $u = (string)($d['url'] ?? '');
if (!in_array($id, $S, true)) fin(400, ['ok' => false, 'err' => 'son']);
if (!preg_match('#^https://elevenlabsusercontent\.com/[\w\-./%]+\.mp3\?[\w\-=&%.]+$#', $u)) fin(400, ['ok' => false, 'err' => 'adresse']);
$mp3 = @file_get_contents($u, false, stream_context_create(['http' => ['timeout' => 40, 'follow_location' => 0]]), 0, 9000000);
if ($mp3 === false || strlen($mp3) < 1000 || !(substr($mp3, 0, 3) === 'ID3' || (ord($mp3[0]) === 0xFF && (ord($mp3[1]) & 0xE0) === 0xE0))) fin(400, ['ok' => false, 'err' => 'mp3']);
if (!is_dir($dir) && !@mkdir($dir, 0750, true)) fin(500, ['ok' => false, 'err' => 'dossier']);
if (file_put_contents("$dir/$id.mp3", $mp3, LOCK_EX) === false) fin(500, ['ok' => false, 'err' => 'ecriture']);
fin(200, ['ok' => true, 'taille' => strlen($mp3)]);
