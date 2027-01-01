<?php
/*
 * Chams شمس (« 1, 2, 3, soleil ») en ligne (01/01/2027) : une course à plusieurs tablettes, 6 joueurs au plus.
 * Le serveur choisit la graine et l'heure du départ : toutes les tablettes ont donc le même gardien au même moment. Chacune fait courir son héros et envoie où il en est.
 *
 *   POST action=ouvertes client                              -> {parties:[{code, hote, n}]}
 *   POST action=cree client nom perso                        -> état
 *   POST action=rejoins code client nom perso                -> état
 *   POST action=regle code client monde robots               -> état   (celui qui a créé la partie)
 *   POST action=lance code client                            -> état   (départ dans 4,5 s)
 *   POST action=etat code client [p v pris st fini]          -> état   (fini : millisecondes depuis le départ)
 *   POST action=quitte code client                           -> {ok}
 */
declare(strict_types=1);
require __DIR__ . '/../acces/garde.php'; ga_garde_api();
const CH_PERSOS = ['nour', 'yasmine', 'fares', 'imen', 'anis', 'essil', 'salma', 'amine'];
function out(int $c, array $d): void { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function db(): PDO {
    static $p = null; if ($p) return $p; $d = dirname(ga_racine()) . '/famille-data'; if (!is_dir($d)) @mkdir($d, 0750, true);
    $p = new PDO('sqlite:' . $d . '/chams.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $p->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;'); $p->exec('CREATE TABLE IF NOT EXISTS ch (code TEXT PRIMARY KEY, phase TEXT NOT NULL, hote TEXT NOT NULL, n INTEGER NOT NULL, etat TEXT NOT NULL, maj INTEGER NOT NULL)'); return $p;
}
function non(int $c, string $m): void { try { db()->exec('ROLLBACK'); } catch (Throwable $e) {} out($c, ['error' => $m]); }
function nom_ok($a): string { $a = trim(preg_replace('/\s+/u', ' ', (string)$a)); if ($a === '' || mb_strlen($a) > 20 || !preg_match("/^[\p{L}][\p{L}\p{M} '\-]*$/u", $a)) non(400, 'Choisis qui joue.'); return mb_strtoupper(mb_substr($a, 0, 1)) . mb_substr($a, 1); }
function k_de(array $G, string $id): ?int { foreach ($G['j'] as $k => $j) if ($j['id'] === $id) return $k; return null; }
function entre(array &$G, string $id, int $t): void {
    if (count($G['j']) >= 6) non(409, 'La course est pleine (6 joueurs).'); $pris = array_column($G['j'], 'perso'); $v = (string)($_POST['perso'] ?? ''); $p = '';
    foreach (array_merge([$v], CH_PERSOS) as $x) if (in_array($x, CH_PERSOS, true) && !in_array($x, $pris, true)) { $p = $x; break; }
    $G['j'][] = ['id' => $id, 'nom' => nom_ok($_POST['nom'] ?? ''), 'perso' => $p, 'vu' => $t, 'p' => 0, 'v' => 0, 'st' => 'pret', 'pris' => 0, 'fini' => 0, 'vic' => 0];
}
function range_(array &$G, int $t): void {   // ceux qui ne donnent plus de nouvelles, la fin de la course
    if ($G['phase'] !== 'course') $G['j'] = array_values(array_filter($G['j'], fn($j) => $t - $j['vu'] < 12000));
    if ($G['j'] && k_de($G, $G['hote']) === null) $G['hote'] = $G['j'][0]['id'];
    if ($G['phase'] === 'course') { $reste = 0; $m = null; foreach ($G['j'] as $k => $j) { if (!$j['fini'] && $t - $j['vu'] < 9000) $reste++; if ($j['fini'] && ($m === null || $j['fini'] < $G['j'][$m]['fini'])) $m = $k; }
        if (($t > $G['depart'] && !$reste) || $t > $G['depart'] + 180000) { $G['phase'] = 'fin'; if ($m !== null) $G['j'][$m]['vic']++; } }
}
function garde_(array $G): void { $h = k_de($G, $G['hote']); if (!$G['j']) { db()->prepare('DELETE FROM ch WHERE code = ?')->execute([$G['code']]); return; } db()->prepare('INSERT OR REPLACE INTO ch (code, phase, hote, n, etat, maj) VALUES (?, ?, ?, ?, ?, ?)')->execute([$G['code'], $G['phase'], $h === null ? '' : $G['j'][$h]['nom'], count($G['j']), json_encode($G, JSON_UNESCAPED_UNICODE), time()]); }
function vue(array $G, string $id, int $t): array { return ['code' => $G['code'], 'phase' => $G['phase'], 'hote' => $G['hote'] === $id, 'moi' => $id, 'monde' => $G['monde'], 'robots' => $G['robots'], 'graine' => $G['graine'], 'course' => $G['course'], 'depuis' => $t - $G['depart'], 'j' => array_map(fn($j) => ['id' => $j['id'], 'nom' => $j['nom'], 'perso' => $j['perso'], 'p' => $j['p'], 'v' => $j['v'], 'st' => $j['st'], 'pris' => $j['pris'], 'fini' => $j['fini'], 'vic' => $j['vic'], 'la' => $t - $j['vu'] < 9000], $G['j'])]; }
try {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') out(405, ['error' => 'Action inconnue.']);
    $a = (string)($_POST['action'] ?? ''); if (ga_qui_actif()) { $q = ga_qui(); if (!$q) out(401, ['error' => 'Entre d\'abord sur le site.']); if (isset($_POST['nom'])) $_POST['nom'] = (string)$q['nom']; }
    $client = (string)($_POST['client'] ?? ''); if (!preg_match('/^[0-9a-z]{8,40}$/', $client)) out(400, ['error' => 'Appareil inconnu.']);
    $id = substr(hash('sha256', 'ch' . $client), 0, 10); $t = (int)floor(microtime(true) * 1000); $code = strtoupper((string)($_POST['code'] ?? ''));
    if ($a === 'ouvertes') { $s = db()->prepare("SELECT code, hote, n FROM ch WHERE phase IN ('salon', 'fin') AND maj > ? ORDER BY maj DESC LIMIT 5"); $s->execute([time() - 12]); out(200, ['parties' => array_map(fn($p) => ['code' => $p['code'], 'hote' => $p['hote'], 'n' => (int)$p['n']], $s->fetchAll())]); }
    db()->exec('BEGIN IMMEDIATE');
    if ($a === 'cree') {
        db()->prepare('DELETE FROM ch WHERE maj < ?')->execute([time() - 1800]); if ((int)db()->query('SELECT COUNT(*) FROM ch')->fetchColumn() > 40) non(429, 'Il y a trop de courses en ce moment.');
        $X = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; do { $code = ''; for ($i = 0; $i < 4; $i++) $code .= $X[random_int(0, strlen($X) - 1)]; $s = db()->prepare('SELECT 1 FROM ch WHERE code = ?'); $s->execute([$code]); } while ($s->fetchColumn());
        $G = ['code' => $code, 'phase' => 'salon', 'hote' => $id, 'monde' => 0, 'robots' => 1, 'graine' => 1, 'course' => 0, 'depart' => 0, 'j' => []]; entre($G, $id, $t); garde_($G); db()->exec('COMMIT'); out(200, vue($G, $id, $t));
    }
    if (!preg_match('/^[A-Z0-9]{4}$/', $code)) non(400, 'Course inconnue.'); $s = db()->prepare('SELECT etat FROM ch WHERE code = ?'); $s->execute([$code]); $e = $s->fetchColumn(); if (!$e) non(404, 'Cette course est finie.'); $G = json_decode($e, true); $k = k_de($G, $id);
    if ($a === 'rejoins' && $k === null) { range_($G, $t); if ($G['phase'] === 'course') non(409, 'La course a déjà commencé : attends la prochaine !'); entre($G, $id, $t); $k = k_de($G, $id); }
    if ($k === null) non(403, 'Tu n\'es pas dans cette course.');
    if ($a === 'quitte') { array_splice($G['j'], $k, 1); range_($G, $t); garde_($G); db()->exec('COMMIT'); out(200, ['ok' => true]); }
    $G['j'][$k]['vu'] = $t; $err = '';
    if ($a === 'regle' || $a === 'lance') {
        if ($G['hote'] !== $id) $err = 'C\'est celui qui a créé la partie qui décide.'; elseif ($G['phase'] === 'course') $err = 'La course a commencé.';
        elseif ($a === 'regle') { $G['monde'] = max(0, min(4, (int)($_POST['monde'] ?? 0))); $G['robots'] = max(0, min(4, (int)($_POST['robots'] ?? 1))); }
        else { range_($G, $t); $G['phase'] = 'course'; $G['course']++; $G['graine'] = random_int(1, 2000000000); $G['depart'] = $t + 4500; foreach ($G['j'] as &$j) $j = array_merge($j, ['p' => 0, 'v' => 0, 'st' => 'pret', 'pris' => 0, 'fini' => 0]); unset($j); }
    } elseif ($a === 'etat' && $G['phase'] === 'course' && isset($_POST['p']) && (int)($_POST['course'] ?? 0) === $G['course']) {
        $j = &$G['j'][$k]; $j['p'] = round(max(0, min(1, (float)$_POST['p'])), 4); $j['v'] = round(max(0, min(1, (float)($_POST['v'] ?? 0))), 4); $j['pris'] = max(0, min(99, (int)($_POST['pris'] ?? 0))); $j['st'] = in_array($_POST['st'] ?? '', ['pret', 'court', 'fige', 'oups', 'fini'], true) ? (string)$_POST['st'] : 'fige';
        $f = (int)($_POST['fini'] ?? 0); if ($f > 6000 && !$j['fini'] && $f <= $t - $G['depart'] + 1500) $j['fini'] = $f; unset($j);
    }
    range_($G, $t); garde_($G); db()->exec('COMMIT'); out($err ? 409 : 200, ($err ? ['error' => $err] : []) + vue($G, $id, $t));
} catch (Throwable $e) { try { db()->exec('ROLLBACK'); } catch (Throwable $x) {} out(500, ['error' => 'Le serveur des courses a un souci. Réessaie dans un moment.']); }
