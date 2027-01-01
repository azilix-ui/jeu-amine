<?php
/*
 * Ghommidha غمّيضة : le cache-cache en ligne de Ma Houma (01/01/2027, demandé par le papa).
 * Le serveur est l'arbitre : il connaît les cachettes, il fait bouger les robots, et il ne dit JAMAIS à la tablette du chercheur où sont les autres.
 * Même base que Ma Houma en ligne (famille-data/houma-ligne.sqlite, table gh). Les cachettes : jeux/houma/cachettes.json (commun avec la page).
 *
 *   POST action=ouvertes client nom                         -> {parties:[{code, hote, n}]}           les salons où l'on peut entrer
 *   POST action=cree client nom perso [quartier robots role]-> l'état de la partie                    (role : « cherche » ou « cache » quand on joue seul)
 *   POST action=rejoins code client nom perso               -> état
 *   POST action=regle code client quartier robots           -> état     (celui qui a créé la partie)
 *   POST action=lance|relance code client                   -> état
 *   POST action=etat code client                            -> état     (toutes les secondes)
 *   POST action=cache code client lieu spot                 -> état     choisir sa cachette pendant que l'autre compte, ou en changer pendant la recherche
 *   POST action=va code client lieu                         -> état     le chercheur change de lieu
 *   POST action=cherche code client spot                    -> état + trouve (nom ou '')
 *   POST action=mur|coucou code client                      -> état     courir toucher le mur ; faire « coucou »
 *   POST action=quitte code client                          -> {ok}
 * Phases : salon → compte (on se cache) → cherche → bilan → (compte…) → fin.
 */
declare(strict_types=1);
require __DIR__ . '/../acces/garde.php'; ga_garde_api();
require __DIR__ . '/ghommidha_regles.php';

function out(int $c, array $d): void { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function gh_db(): PDO {
    static $p = null; if ($p) return $p;
    $d = dirname(ga_racine()) . '/famille-data'; if (!is_dir($d)) @mkdir($d, 0750, true);
    $p = new PDO('sqlite:' . $d . '/houma-ligne.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $p->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;');
    $p->exec('CREATE TABLE IF NOT EXISTS gh (code TEXT PRIMARY KEY, phase TEXT NOT NULL, hote TEXT NOT NULL, n INTEGER NOT NULL, etat TEXT NOT NULL, maj INTEGER NOT NULL)');
    return $p;
}
function debut(): void { gh_db()->exec('BEGIN IMMEDIATE'); }
function valide(): void { gh_db()->exec('COMMIT'); }
function annule(int $c, string $m): void { try { gh_db()->exec('ROLLBACK'); } catch (Throwable $e) {} out($c, ['error' => $m]); }
function garde_partie(array $G): void {
    $hum = array_values(array_filter($G['j'], fn($j) => !$j['bot'])); $hote = ''; foreach ($G['j'] as $j) if ($j['id'] === $G['hote']) $hote = $j['nom'];
    gh_db()->prepare('INSERT OR REPLACE INTO gh (code, phase, hote, n, etat, maj) VALUES (?, ?, ?, ?, ?, ?)')->execute([$G['code'], $G['phase'], $hote, count($hum), json_encode($G, JSON_UNESCAPED_UNICODE), time()]);
}
function lis(string $code): array {
    if (!preg_match('/^[A-Z0-9]{4}$/', $code)) annule(400, 'Partie inconnue.');
    $s = gh_db()->prepare('SELECT etat FROM gh WHERE code = ?'); $s->execute([$code]); $e = $s->fetchColumn(); if (!$e) annule(404, 'Cette partie est finie.');
    return json_decode($e, true);
}
function nom_ok($a): string { $a = trim(preg_replace('/\s+/u', ' ', (string)$a)); if ($a === '' || mb_strlen($a) > 20 || !preg_match("/^[\p{L}][\p{L}\p{M} '\-]*$/u", $a)) out(400, ['error' => 'Choisis qui joue.']); return mb_strtoupper(mb_substr($a, 0, 1)) . mb_substr($a, 1); }

try {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') out(405, ['error' => 'Action inconnue.']);
    $a = (string)($_POST['action'] ?? '');
    if (ga_qui_actif()) { $q = ga_qui(); if (!$q) out(401, ['error' => 'Entre d\'abord sur le site.']); if (isset($_POST['nom'])) $_POST['nom'] = (string)$q['nom']; }   // on joue sous SON nom
    $client = (string)($_POST['client'] ?? ''); if (!preg_match('/^[0-9a-z]{8,40}$/', $client)) out(400, ['error' => 'Appareil inconnu.']);
    $id = substr(hash('sha256', 'gh' . $client), 0, 10); $t = (int)floor(microtime(true) * 1000); $code = strtoupper((string)($_POST['code'] ?? ''));

    if ($a === 'ouvertes') {
        $s = gh_db()->prepare("SELECT code, hote, n FROM gh WHERE phase IN ('salon', 'fin') AND maj > ? AND n > 0 ORDER BY maj DESC LIMIT 5"); $s->execute([time() - 15]);
        out(200, ['parties' => array_map(fn($p) => ['code' => $p['code'], 'hote' => $p['hote'], 'n' => (int)$p['n']], $s->fetchAll())]);
    }
    debut();
    if ($a === 'cree') {
        gh_db()->prepare('DELETE FROM gh WHERE maj < ?')->execute([time() - 1800]);
        if ((int)gh_db()->query('SELECT COUNT(*) FROM gh')->fetchColumn() > 40) annule(429, 'Il y a trop de parties en ce moment.');
        $X = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; do { $code = ''; for ($i = 0; $i < 4; $i++) $code .= $X[random_int(0, strlen($X) - 1)]; $s = gh_db()->prepare('SELECT 1 FROM gh WHERE code = ?'); $s->execute([$code]); } while ($s->fetchColumn());
        $G = gh_neuve($code, $id, $t); gh_entre($G, $id, nom_ok($_POST['nom'] ?? ''), (string)($_POST['perso'] ?? ''), $t);
        gh_regle($G, (string)($_POST['quartier'] ?? 'houma'), (int)($_POST['robots'] ?? 3)); $G['role'] = in_array($_POST['role'] ?? '', ['cherche', 'cache'], true) ? (string)$_POST['role'] : '';
        garde_partie($G); valide(); out(200, gh_vue($G, $id, $t));
    }
    $G = lis($code);
    if ($a === 'rejoins') {
        if (!gh_joueur($G, $id)) { if (!in_array($G['phase'], ['salon', 'fin'], true)) annule(409, 'La partie a déjà commencé : attends la prochaine !'); $e = gh_entre($G, $id, nom_ok($_POST['nom'] ?? ''), (string)($_POST['perso'] ?? ''), $t); if ($e) annule(409, $e); }
        garde_partie($G); valide(); out(200, gh_vue($G, $id, $t));
    }
    $k = gh_joueur($G, $id); if ($k === null) annule(403, 'Tu n\'es pas dans cette partie.');
    if ($a === 'quitte') {
        gh_sort($G, $id, $t); $hum = array_filter($G['j'], fn($j) => !$j['bot'] && !$j['parti']);
        if (!$hum) gh_db()->prepare('DELETE FROM gh WHERE code = ?')->execute([$code]); else garde_partie($G);
        valide(); out(200, ['ok' => true]);
    }
    $G['j'][$k]['vu'] = $t; $G['j'][$k]['parti'] = false; gh_avance($G, $t); $e = ''; $plus = [];
    if ($a === 'regle' || $a === 'lance' || $a === 'relance') {
        if ($G['hote'] !== $id) $e = 'C\'est celui qui a créé la partie qui décide.';
        elseif (!in_array($G['phase'], ['salon', 'fin'], true)) $e = 'La partie a déjà commencé.';
        elseif ($a === 'regle') gh_regle($G, (string)($_POST['quartier'] ?? 'houma'), (int)($_POST['robots'] ?? 3));
        else $e = gh_lance($G, $t);
    }
    elseif ($a === 'cache') $e = gh_cache($G, $k, (string)($_POST['lieu'] ?? ''), (string)($_POST['spot'] ?? ''), $t);
    elseif ($a === 'va') $e = gh_va($G, $k, (string)($_POST['lieu'] ?? ''), $t);
    elseif ($a === 'cherche') { $r = gh_cherche($G, $k, (string)($_POST['spot'] ?? ''), $t); if (is_string($r)) $e = $r; else $plus['trouve'] = $r; }
    elseif ($a === 'mur') $e = gh_mur($G, $k, $t);
    elseif ($a === 'coucou') $e = gh_coucou($G, $k, $t);
    elseif ($a !== 'etat') $e = 'Action inconnue.';
    garde_partie($G); valide();
    out($e ? 409 : 200, $e ? ['error' => $e] + gh_vue($G, $id, $t) : $plus + gh_vue($G, $id, $t));
} catch (Throwable $e) {
    try { gh_db()->exec('ROLLBACK'); } catch (Throwable $x) {}
    out(500, ['error' => 'Le cache-cache a un souci. Réessaie dans un moment.']);
}
