<?php
/* Cinéma Jasmin (23/12) : dépose les fichiers du cinéma hors du site public, sans téléchargement chez le papa.
   1) ?f=<nom>&n=<morceau> + octets : seulement les fichiers de depot.json, chaque morceau vérifié par son empreinte sha256
      (envoyés depuis la page ComfyUI de l'ordinateur du papa) → cinema-jasmin/<nom>. Rien d'autre ne peut entrer.
   2) JSON {id, l, url} : une voix ElevenLabs (français ou arabe), que le serveur va chercher lui-même ;
      réservé à la famille (porte du site) → famille-data/cinema-voix/<l>/<id>.mp3 */
declare(strict_types=1);
header('Cache-Control: no-store'); header('Content-Type: application/json; charset=utf-8');
function fin(int $c, array $r): void { http_response_code($c); echo json_encode($r); exit; }
if (($_SERVER['HTTP_ORIGIN'] ?? '') === 'http://127.0.0.1:8188') { header('Access-Control-Allow-Origin: http://127.0.0.1:8188'); header('Vary: Origin'); }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fin(405, ['ok' => false]);
if (isset($_GET['f'])) {
    $liste = json_decode((string)@file_get_contents(__DIR__ . '/depot.json'), true) ?: [];
    $nom = (string)$_GET['f']; $n = filter_input(INPUT_GET, 'n', FILTER_VALIDATE_INT);
    if (!isset($liste[$nom]) || !is_int($n) || !isset($liste[$nom]['m'][$n]) || !preg_match('/^[\w-]+\.(mp4|m4a)$/', $nom)) fin(400, ['ok' => false, 'err' => 'nom']);
    $x = (string)file_get_contents('php://input', false, null, 0, 2000001);
    if (!hash_equals($liste[$nom]['m'][$n], hash('sha256', $x))) fin(400, ['ok' => false, 'err' => 'empreinte']);
    $dir = dirname(__DIR__, 2) . '/cinema-jasmin'; if (!is_dir($dir) && !@mkdir($dir, 0700)) fin(500, ['ok' => false, 'err' => 'dossier']);
    $part = "$dir/$nom.part"; $h = fopen($part, 'c+b'); if (!$h) fin(500, ['ok' => false, 'err' => 'ecriture']);
    flock($h, LOCK_EX); fseek($h, $n * 2000000); $ok = fwrite($h, $x) === strlen($x); fflush($h); flock($h, LOCK_UN); fclose($h);
    if (!$ok) fin(500, ['ok' => false, 'err' => 'ecriture']);
    if ($n === count($liste[$nom]['m']) - 1) { if (hash_file('sha256', $part) !== $liste[$nom]['t']) fin(409, ['ok' => false, 'err' => 'incomplet']); rename($part, "$dir/$nom"); fin(200, ['ok' => true, 'fini' => true]); }
    fin(200, ['ok' => true]);
}
require dirname(__DIR__) . '/acces/garde.php'; ga_garde_api();
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true);
$id = (string)($d['id'] ?? ''); $l = (string)($d['l'] ?? ''); $u = (string)($d['url'] ?? '');
if (!preg_match('/^e\d{1,2}s\d{1,2}[ab]$/', $id) || !in_array($l, ['fr', 'ar'], true)) fin(400, ['ok' => false, 'err' => 'nom']);
if (!preg_match('#^https://elevenlabsusercontent\.com/[\w\-./%]+\.mp3\?[\w\-=&%.]+$#', $u)) fin(400, ['ok' => false, 'err' => 'adresse']);
$mp3 = @file_get_contents($u, false, stream_context_create(['http' => ['timeout' => 25, 'follow_location' => 0], 'ssl' => ['verify_peer' => true]]), 0, 3000000);
if ($mp3 === false || strlen($mp3) < 500 || !(substr($mp3, 0, 3) === 'ID3' || (ord($mp3[0]) === 0xFF && (ord($mp3[1]) & 0xE0) === 0xE0))) fin(400, ['ok' => false, 'err' => 'mp3']);
$dir = dirname(__DIR__, 2) . '/famille-data/cinema-voix/' . $l; if (!is_dir($dir) && !@mkdir($dir, 0750, true)) fin(500, ['ok' => false, 'err' => 'dossier']);
if (file_put_contents("$dir/$id.mp3", $mp3, LOCK_EX) === false) fin(500, ['ok' => false, 'err' => 'ecriture']);
fin(200, ['ok' => true, 'taille' => strlen($mp3)]);
