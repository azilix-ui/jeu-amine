<?php
/*
 * Le serveur de l'appli « Jasmin 2 » (Android et iPhone) : comptes facultatifs, classement, partie en ligne, dernière version et pancartes.
 *
 * Contrairement aux autres API, celle-ci est PUBLIQUE (pas de acces/garde.php) : les joueurs de l'appli ne sont pas des appareils de la famille.
 * Elle ne lit donc rien du site de la famille : sa base est à part (famille-data/jasmin-mobile.sqlite) et elle n'inclut aucun autre fichier.
 * Données gardées : pseudo, code (haché), scores, partie. Ni nom, ni e-mail ; l'adresse internet sert seulement, hachée, à freiner les abus pendant une heure.
 *
 * famille-data/jasmin-mobile.json (facultatif) règle les nouvelles :
 *   { "versions": { "android": { "numero":"1.1.0", "lien":"https://play.google.com/…", "nouveau":"…" }, "ios": {…} }, "panneaux": { "1": [ { "titre":"…", "texte":"…", "image":"data:image/webp;base64,…" } ] } }
 */
declare(strict_types=1);
const MONDES = 38, TAILLE = 65536;
$dossier = getenv('JASMIN_DONNEES') ?: dirname(__DIR__, 2) . '/famille-data';

function sort_json(array $d, int $code = 200): never { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function non(string $e, int $code = 400, array $plus = []): never { sort_json(['erreur' => $e] + $plus, $code); }

header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
// l'appli s'ouvre depuis https://localhost (Android) ou capacitor://localhost (iPhone)
$origine = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origine, ['https://localhost', 'capacitor://localhost'], true)) { header("Access-Control-Allow-Origin: $origine"); header('Vary: Origin'); }
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($methode === 'OPTIONS') { header('Access-Control-Allow-Methods: GET, POST'); header('Access-Control-Allow-Headers: Content-Type'); http_response_code(204); exit; }

if ($methode === 'GET' && ($_GET['a'] ?? '') === 'confidentialite') {
    header('Content-Type: text/html; charset=utf-8'); ?>
<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>La Légende du Jasmin 2 : vie privée</title>
<style>body{max-width:42rem;margin:2rem auto;padding:0 1rem;font:18px/1.6 system-ui,sans-serif;color:#1c2740}h1,h2{line-height:1.2}</style>
<h1>La Légende du Jasmin 2 : vie privée</h1>
<p>Le jeu se joue sans compte. Dans ce cas, tout reste sur l'appareil et rien n'est envoyé, à part la demande de la dernière version du jeu.</p>
<h2>Avec un compte (facultatif)</h2>
<p>Le serveur garde un pseudo, un code secret (haché, illisible), les meilleurs scores et la partie. Le pseudo et les scores sont visibles dans le classement. Nous ne demandons ni nom, ni adresse e-mail, ni âge exact, ni position.</p>
<p>L'adresse internet est utilisée sous forme hachée pendant une heure au plus, pour bloquer les abus.</p>
<h2>Supprimer son compte</h2>
<p>Dans le jeu : « Mon compte », puis « Supprimer mon compte ». Le pseudo, les scores et la partie sont effacés tout de suite.</p>
<h2>Achats et publicité</h2>
<p>Les achats passent par Google Play ou l'App Store ; le jeu ne reçoit jamais de données bancaires. Les pancartes du jeu sont les mêmes pour tous : aucune publicité ciblée, aucun outil de mesure, aucun partage de données.</p>
<?php exit;
}

try {
    if (!is_dir($dossier)) mkdir($dossier, 0750, true);
    $db = new PDO('sqlite:' . $dossier . '/jasmin-mobile.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS comptes (id INTEGER PRIMARY KEY, pseudo TEXT NOT NULL, cle TEXT NOT NULL UNIQUE, code TEXT NOT NULL, donnees TEXT, rev INTEGER NOT NULL DEFAULT 0, cree INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS jetons (h TEXT PRIMARY KEY, compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, vu INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS scores (compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, monde INTEGER NOT NULL, score INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (compte, monde));
      CREATE INDEX IF NOT EXISTS i_scores ON scores (monde, score DESC);
      CREATE TABLE IF NOT EXISTS essais (k TEXT NOT NULL, t INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS i_essais ON essais (k, t);');
} catch (Throwable $e) { error_log('jasmin_mobile : ' . $e->getMessage()); non('serveur', 500); }
function q(string $sql, array $p = []): PDOStatement { global $db; $s = $db->prepare($sql); $s->execute($p); return $s; }

/** compte un essai et refuse au-delà de $max pendant $duree secondes */
function freine(string $k, int $max, int $duree): void {
    q('DELETE FROM essais WHERE t < ?', [time() - 3600]);
    if ((int) q('SELECT COUNT(*) FROM essais WHERE k = ? AND t > ?', [$k, time() - $duree])->fetchColumn() >= $max) non('attends', 429);
    q('INSERT INTO essais VALUES (?, ?)', [$k, time()]);
}
$ip = substr(hash('sha256', 'jasmin2|' . date('Y-m-d') . '|' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 24);

if ($methode === 'GET') {
    $a = $_GET['a'] ?? '';
    if ($a === 'infos') {
        $f = $dossier . '/jasmin-mobile.json'; $j = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
        sort_json(['versions' => (object) ($j['versions'] ?? []), 'panneaux' => (object) ($j['panneaux'] ?? [])]);
    }
    if ($a === 'classement') {
        $m = (int) ($_GET['monde'] ?? 0); if ($m < 1 || $m > MONDES) non('monde');
        sort_json(['liste' => array_map(fn($r) => ['player' => $r['pseudo'], 'score' => (int) $r['score']], q('SELECT pseudo, score FROM scores JOIN comptes ON comptes.id = compte WHERE monde = ? ORDER BY score DESC, t LIMIT 20', [$m])->fetchAll())]);
    }
    non('action', 404);
}
if ($methode !== 'POST') non('methode', 405);
$brut = (string) file_get_contents('php://input', false, null, 0, TAILLE * 2 + 1);
if (strlen($brut) > TAILLE * 2) non('taille', 413);
$d = json_decode($brut, true); if (!is_array($d)) non('json');
$a = $d['a'] ?? '';

function cle(string $p): string { return mb_strtolower($p, 'UTF-8'); }
/** des lettres, des chiffres, et pas de gros mot : le pseudo est vu par des enfants */
function pseudo_ok(string $p): bool {
    if (!preg_match('/^[\p{L}\p{N}_\-]{3,14}$/u', $p)) return false;
    $x = strtr(cle($p), ['0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '7' => 't', '@' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'ï' => 'i', 'î' => 'i', 'ç' => 'c', '_' => '', '-' => '']);
    return !preg_match('/pute|putain|salop|encul|connard|conass|connass|merde|nique|niker|bite$|^bite|couille|batard|pedoph|negro|nigg|nazi|hitler|fuck|shit|bitch|porn|penis|vagin|sexe|asshole|cunt|rape|zebi|zebbi|kahba|9ahba|qahba|nayek|manyek|tahan|mibun|miboun/u', $x);
}
function jeton(int $compte): string { $j = bin2hex(random_bytes(32)); q('INSERT INTO jetons VALUES (?, ?, ?)', [hash('sha256', $j), $compte, time()]); return $j; }
function compte(array $d): array {
    $j = $d['jeton'] ?? ''; if (!is_string($j) || strlen($j) !== 64) non('jeton', 401);
    $c = q('SELECT comptes.* FROM jetons JOIN comptes ON comptes.id = compte WHERE h = ?', [hash('sha256', $j)])->fetch(); if (!$c) non('jeton', 401);
    return $c;
}

try {
    if ($a === 'creer' || $a === 'connexion') {
        $p = is_string($d['pseudo'] ?? null) ? trim($d['pseudo']) : ''; $code = is_string($d['code'] ?? null) ? $d['code'] : '';
        if (!preg_match('/^\d{6}$/', $code)) non('code');
        if ($a === 'creer') {
            if (!pseudo_ok($p)) non('pseudo');
            if (q('SELECT 1 FROM comptes WHERE cle = ?', [cle($p)])->fetchColumn()) non('pris', 409);
            freine('creer|' . $ip, 10, 3600);
            try { q('INSERT INTO comptes (pseudo, cle, code, cree) VALUES (?, ?, ?, ?)', [$p, cle($p), password_hash($code, PASSWORD_DEFAULT), time()]); } catch (PDOException $e) { non('pris', 409); }
            sort_json(['pseudo' => $p, 'jeton' => jeton((int) $db->lastInsertId())]);
        }
        freine('ip|' . $ip, 30, 900); freine('nom|' . cle(mb_substr($p, 0, 20)), 8, 900);
        $c = q('SELECT * FROM comptes WHERE cle = ?', [cle($p)])->fetch();
        if (!password_verify($code, $c ? $c['code'] : '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG') || !$c) non('refuse', 403);
        q('DELETE FROM essais WHERE k = ?', ['nom|' . cle($p)]);
        sort_json(['pseudo' => $c['pseudo'], 'jeton' => jeton((int) $c['id'])]);
    }
    if ($a === 'score') {
        $c = compte($d); $l = $d['scores'] ?? null; if (!is_array($l) || count($l) > MONDES) non('scores');
        foreach ($l as $s) { $m = $s['monde'] ?? 0; $n = $s['score'] ?? -1; if (!is_int($m) || !is_int($n) || $m < 1 || $m > MONDES || $n < 0 || $n > 999999) non('scores'); }
        $db->beginTransaction();
        foreach ($l as $s) q('INSERT INTO scores VALUES (?, ?, ?, ?) ON CONFLICT (compte, monde) DO UPDATE SET score = excluded.score, t = excluded.t WHERE excluded.score > score', [$c['id'], $s['monde'], $s['score'], time()]);
        $db->commit(); sort_json(['ok' => true]);
    }
    if ($a === 'charge') { $c = compte($d); sort_json(['rev' => (int) $c['rev'], 'donnees' => $c['donnees'] ? json_decode($c['donnees']) : null]); }
    if ($a === 'sauve') {
        // on relit les données sans les transformer en tableaux : { } doit rester { }
        $c = compte($d); $x = json_decode($brut)->donnees ?? null; $t = json_encode($x, JSON_UNESCAPED_UNICODE);
        if (!is_object($x) || strlen($t) > TAILLE) non('donnees');
        $s = q('UPDATE comptes SET donnees = ?, rev = rev + 1 WHERE id = ? AND rev = ?', [$t, $c['id'], (int) ($d['rev'] ?? -1)]);
        if (!$s->rowCount()) non('rev', 409);
        sort_json(['ok' => true]);
    }
    if ($a === 'deconnexion') { compte($d); q('DELETE FROM jetons WHERE h = ?', [hash('sha256', $d['jeton'])]); sort_json(['ok' => true]); }
    if ($a === 'supprimer') { $c = compte($d); q('DELETE FROM comptes WHERE id = ?', [$c['id']]); sort_json(['ok' => true]); }
} catch (PDOException $e) { error_log('jasmin_mobile : ' . $e->getMessage()); non('serveur', 500); }
non('action', 404);
