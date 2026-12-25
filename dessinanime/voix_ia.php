<?php
/* Cinéma Jasmin (25/12) : les voix ElevenLabs du film, fabriquées par le serveur avec la clé du papa (rien à télécharger).
   POST {id, l:fr|ar, essai} → famille-data/cinema-voix/<l>/<id>.mp3. Seules les phrases de textes.json peuvent être dites (docs/cinema/textes.mjs),
   une phrase déjà faite n'est pas refaite (sauf essai plus grand que celui d'avant : 5 essais au plus). Voix choisies par le papa : Lulu, Lucie, Clémence, Jon, Céline. */
declare(strict_types=1);
require dirname(__DIR__) . '/acces/garde.php'; ga_garde_api();
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store');
function fin(int $c, array $r): void { http_response_code($c); echo json_encode($r, JSON_UNESCAPED_UNICODE); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ga_coins() !== null) fin(403, ['ok' => false]);
const VOIX = ['amine' => '0c3jkkHzeXchq2gHGH2z', 'salma' => 'KmqhNPEmmOndTBOPk4mJ', 'essil' => 'i21CEl4V2LyRfaESBSjO', 'anis' => 'bJ4Wa440PU9c765nkJkn', 'imen' => '3fxbs2pB9bs8S6Z1N38A'];
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 2000), true); $id = (string)($d['id'] ?? ''); $l = (string)($d['l'] ?? ''); $essai = min(5, max(1, (int)($d['essai'] ?? 1)));
$T = json_decode((string)file_get_contents(__DIR__ . '/textes.json'), true); $x = $T[$id] ?? null;
if (!$x || !in_array($l, ['fr', 'ar'], true) || empty($x[$l]) || !isset(VOIX[$x['v']])) fin(400, ['ok' => false, 'err' => 'phrase']);
$dir = dirname(__DIR__, 2) . '/famille-data/cinema-voix/' . $l; if (!is_dir($dir) && !@mkdir($dir, 0750, true)) fin(500, ['ok' => false, 'err' => 'dossier']);
$f = "$dir/$id.mp3"; $m = "$dir/$id.json"; $sig = sha1($x['v'] . '|' . $x['ton'] . '|' . $x[$l]); $av = json_decode((string)@file_get_contents($m), true) ?: [];
if (is_file($f) && ($av['sig'] ?? '') === $sig && ($av['essai'] ?? 1) >= $essai) fin(200, ['ok' => true, 'deja' => true] + $av);
$cle = (string)ga_reglage('elevenlabs_cle'); if ($cle === '') fin(404, ['ok' => false, 'err' => 'pas de clé']);
$mois = ga_voix_periode(); [$mm, $n] = array_pad(explode(':', (string)ga_reglage('voix_compteur')), 2, '0'); $n = $mm === $mois ? (int)$n : 0; $lg = mb_strlen($x[$l]);
if ($n + $lg > (int)(ga_reglage('voix_max') ?: 100000)) fin(429, ['ok' => false, 'err' => 'plafond du mois']);
foreach (['eleven_v4', 'eleven_v3', 'eleven_multilingual_v2'] as $modele) {
    $t = $modele === 'eleven_multilingual_v2' ? $x[$l] : '[' . $x['ton'] . '] ' . $x[$l];
    $ch = curl_init('https://api.elevenlabs.io/v1/text-to-speech/' . VOIX[$x['v']] . '?output_format=mp3_44100_128');
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_HTTPHEADER => ['xi-api-key: ' . $cle, 'Content-Type: application/json', 'Accept: audio/mpeg'],
        CURLOPT_POSTFIELDS => json_encode(['text' => $t, 'model_id' => $modele, 'language_code' => $l, 'seed' => crc32("$id$l$essai") % 4294967295, 'voice_settings' => ['stability' => 0.5, 'similarity_boost' => 0.75]], JSON_UNESCAPED_UNICODE)]);
    $mp3 = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($code === 200 && is_string($mp3) && strlen($mp3) > 500) {
        ga_reglage('voix_compteur', $mois . ':' . ($n + $lg));
        $r = ['sig' => $sig, 'essai' => $essai, 'modele' => $modele, 'taille' => strlen($mp3)];
        if (file_put_contents($f, $mp3, LOCK_EX) === false) fin(500, ['ok' => false, 'err' => 'ecriture']);
        file_put_contents($m, json_encode($r), LOCK_EX); fin(200, ['ok' => true] + $r);
    }
    if (in_array($code, [401, 402, 429], true)) break;
    $err[] = "$modele $code"; error_log('cinéma, voix : ' . $modele . ' HTTP ' . $code . ' ' . substr(is_string($mp3) ? $mp3 : '', 0, 200));
}
fin(502, ['ok' => false, 'err' => 'ElevenLabs ' . $code, 'essais' => $err ?? []]);
