<?php
/* Khayl (centre équestre d'Essil) (04/12) : range un bruitage ElevenLabs sur le serveur, sans téléchargement chez le papa.
   On envoie l'adresse signée du son (elevenlabsusercontent.com) : c'est le serveur qui va le chercher.
   Derrière la porte du site (session de la famille), seulement cette adresse-là, seulement du MP3.
   Rangé hors du site public : famille-data/khayl-sons/<nom>.mp3 (servi par son.php). */
require __DIR__ . '/../../acces/garde.php';
ga_garde_api();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function hd_fin(int $c, array $r): void { http_response_code($c); echo json_encode($r); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') hd_fin(405, ['ok' => false]);
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true);
$n = (string)($d['nom'] ?? ''); $u = (string)($d['url'] ?? '');
if (!preg_match('/^[a-z]{2,14}[1-4]$/', $n)) hd_fin(400, ['ok' => false, 'err' => 'nom']);
if (!preg_match('#^https://elevenlabsusercontent\.com/[\w\-./%]+\.mp3\?[\w\-=&%.]+$#', $u)) hd_fin(400, ['ok' => false, 'err' => 'adresse']);
$ctx = stream_context_create(['http' => ['timeout' => 25, 'follow_location' => 0], 'ssl' => ['verify_peer' => true]]);
$mp3 = @file_get_contents($u, false, $ctx, 0, 900000);
if ($mp3 === false || strlen($mp3) < 500 || !(substr($mp3, 0, 3) === 'ID3' || (ord($mp3[0]) === 0xFF && (ord($mp3[1]) & 0xE0) === 0xE0))) hd_fin(400, ['ok' => false, 'err' => 'mp3']);
$root = !empty($_SERVER['DOCUMENT_ROOT']) ? rtrim((string)$_SERVER['DOCUMENT_ROOT'], '/') : dirname(__DIR__, 2);
$dir = dirname($root) . '/famille-data/khayl-sons';
if (!is_dir($dir) && !@mkdir($dir, 0750, true)) hd_fin(500, ['ok' => false, 'err' => 'dossier']);
if (file_put_contents($dir . '/' . $n . '.mp3', $mp3, LOCK_EX) === false) hd_fin(500, ['ok' => false, 'err' => 'ecriture']);
hd_fin(200, ['ok' => true, 'taille' => strlen($mp3), 'n' => count(glob($dir . '/*.mp3') ?: [])]);
