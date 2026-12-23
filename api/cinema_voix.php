<?php
/*
 * Cinéma Jasmin (23/12) : les répliques du dessin animé, enregistrées en derja par la famille (dessinanime/voix.html),
 * et les voix ElevenLabs de chaque langue (déposées par dessinanime/depot.php).
 *   GET  ?liste=1                          -> {voix:{tn:{<id>:{de, ts, dur}}, fr:{…}, ar:{…}}}
 *   GET  ?son=<id>&l=tn|fr|ar              -> le son
 *   POST action=ajoute id de dur audio     -> {ok}   (derja seulement : WAV mono fabriqué par la page, 12 s au plus)
 *   POST action=enleve id                  -> {ok}   (l'enregistrement précédent, s'il existe, revient)
 * Fichiers : famille-data/cinema-voix/<langue>/<id>.(wav|mp3) ; <id>.avant.wav = l'enregistrement d'avant ; index.json.
 */
declare(strict_types=1);
require __DIR__ . '/../acces/garde.php'; ga_garde_api();

header('X-Content-Type-Options: nosniff');
function out(int $c, array $d): void { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail(int $c, string $m): void { out($c, ['error' => $m]); }
function dossier(string $l): string { $d = dirname(ga_racine()) . '/famille-data/cinema-voix/' . $l; if (!is_dir($d) && !@mkdir($d, 0750, true)) fail(500, 'Dossier indisponible.'); return $d; }
function ident(string $i): string { if (!preg_match('/^e\d{1,2}s\d{1,2}[ab]$/', $i)) fail(400, 'Réplique inconnue.'); return $i; }
function index_lit(): array { $j = json_decode((string)@file_get_contents(dossier('tn') . '/index.json'), true); return is_array($j) ? $j : []; }
function index_ecrit(array $i): void { file_put_contents(dossier('tn') . '/index.json', json_encode((object)$i, JSON_UNESCAPED_UNICODE), LOCK_EX); }

// un invité dont les coins sont limités n'entre ici que si le cinéma lui est ouvert
if (($coins = ga_coins()) !== null && !ga_coin_page($coins, '/dessinanime/index.html')) fail(403, 'Accès réservé.');

$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m === 'GET' && isset($_GET['son'])) {
    $id = ident((string)$_GET['son']); $l = (string)($_GET['l'] ?? 'tn'); if (!in_array($l, ['tn', 'fr', 'ar'], true)) fail(400, 'Langue inconnue.');
    foreach (['wav' => 'audio/wav', 'mp3' => 'audio/mpeg'] as $x => $type) { $f = dossier($l) . "/$id.$x"; if (is_file($f)) { header('Content-Type: ' . $type); header('Cache-Control: private, no-cache'); header('Content-Length: ' . filesize($f)); readfile($f); exit; } }
    http_response_code(404); exit;
}
if ($m === 'GET') {
    $i = index_lit(); $v = [];
    foreach (['tn', 'fr', 'ar'] as $l) { $v[$l] = [];
        foreach (glob(dossier($l) . '/*.*') ?: [] as $f) if (preg_match('/^(e\d{1,2}s\d{1,2}[ab])\.(wav|mp3)$/', basename($f), $q)) $v[$l][$q[1]] = $l === 'tn' ? ['de' => $i[$q[1]]['de'] ?? '', 'ts' => $i[$q[1]]['ts'] ?? filemtime($f), 'dur' => $i[$q[1]]['dur'] ?? 0] : ['ts' => filemtime($f)];
        $v[$l] = (object)$v[$l]; }
    out(200, ['voix' => $v]);
}
if ($m !== 'POST') fail(405, 'Méthode refusée.');
$a = (string)($_POST['action'] ?? ''); $id = ident((string)($_POST['id'] ?? '')); $f = dossier('tn') . "/$id.wav"; $av = dossier('tn') . "/$id.avant.wav";
if ($a === 'ajoute') {
    $s = $_FILES['audio'] ?? null;
    if (!$s || ($s['error'] ?? 1) !== UPLOAD_ERR_OK) fail(400, 'La voix n\'est pas arrivée.');
    if ($s['size'] < 4000 || $s['size'] > 1300000) fail(400, 'La voix est trop courte ou trop longue (12 secondes au plus).');
    $h = (string)file_get_contents($s['tmp_name'], false, null, 0, 12);
    if (substr($h, 0, 4) !== 'RIFF' || substr($h, 8, 4) !== 'WAVE') fail(400, 'Ce son n\'est pas reconnu.');
    $i = index_lit();
    if (is_file($f)) { @rename($f, $av); $i["$id.avant"] = $i[$id] ?? []; }
    if (!move_uploaded_file($s['tmp_name'], $f)) fail(500, 'Le serveur n\'a pas pu garder la voix.');
    $de = mb_substr(trim((string)preg_replace('/[^\p{L}\p{N} \'-]/u', '', (string)($_POST['de'] ?? ''))), 0, 24);
    $i[$id] = ['de' => $de, 'ts' => time(), 'dur' => round((float)($_POST['dur'] ?? 0), 2)]; index_ecrit($i);
    out(200, ['ok' => true]);
}
if ($a === 'enleve') {
    @unlink($f); $i = index_lit(); unset($i[$id]);
    if (is_file($av)) { @rename($av, $f); $i[$id] = $i["$id.avant"] ?? ['de' => '', 'ts' => time(), 'dur' => 0]; }
    unset($i["$id.avant"]); index_ecrit($i);
    out(200, ['ok' => true, 'avant' => is_file($f)]);
}
fail(400, 'Action inconnue.');
