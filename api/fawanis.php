<?php
/*
 * Fawanis (فوانيس) — l'arbitre de la partie en ligne (06/12, cahier « La Médina des Lanternes »).
 * Le serveur décide de tout : rôles, positions (à partir des intentions de déplacement), tâches, farces, panne,
 * réunions, votes, fin de partie. Chaque réponse est filtrée pour le joueur qui la demande.
 *
 * POST JSON, une seule adresse :
 *   {a:'cree', nom}                         -> {cle, vue}            (crée un salon, code de 4 lettres)
 *   {a:'rejoint', code, nom, cle?}          -> {cle, vue}            (avec cle : se reconnecter à sa place)
 *   {a:'etat', code, cle, dir?:[dx,dy], act?:{k, …}, aid?}  -> {vue} (environ 4 fois par seconde)
 *     act.k : pret(v) demarre tache(p, r) farce(c) panne repare signale(m) cloche msg(m, p) vote(c) revanche quitte
 * Base : famille-data/fawanis.sqlite (hors du site public). Règles communes : fawanis_regles.php.
 * Mode test (variable d'environnement FAWANIS_TEST=1, jamais sur le site) : act.k = 'decale' (avancer l'horloge) ou 'va' (se poser).
 */
declare(strict_types=1);
require __DIR__ . '/../acces/garde.php'; ga_garde_api();
require __DIR__ . '/fawanis_regles.php';

const FWS_MAX_CORPS = 4096;
const FWS_TTL = 3600;              // un salon inactif disparaît après 1 heure
const FWS_LIM = ['cree' => [20, 600], 'entre' => [60, 600]];
const FWS_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const FWS_TOLERANCE = 14;          // le serveur a un peu de retard sur l'écran : petite marge sur les portées

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
function fws_out(int $code, array $d): void { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fws_err(int $code, string $e, string $msg): void { fws_out($code, ['error' => $e, 'message' => $msg]); }
final class FwsNon extends Exception { public string $e; public function __construct(string $e, string $m) { parent::__construct($m); $this->e = $e; } }
function fws_non(string $e, string $msg): void { throw new FwsNon($e, $msg); }
function fws_test(): bool { return getenv('FAWANIS_TEST') === '1'; }

function fws_db(): PDO {
    static $pdo = null; if ($pdo) return $pdo;
    $root = !empty($_SERVER['DOCUMENT_ROOT']) ? rtrim((string)$_SERVER['DOCUMENT_ROOT'], '/') : dirname(__DIR__);
    $d = dirname($root) . '/famille-data';
    if (!(is_dir($d) || @mkdir($d, 0750, true)) || !is_writable($d)) fws_err(500, 'serveur', "Le serveur ne peut pas créer le dossier de la base.");
    $pdo = new PDO('sqlite:' . $d . '/fawanis' . (fws_test() ? '-test' : '') . '.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;');
    $pdo->exec('CREATE TABLE IF NOT EXISTS salles (code TEXT PRIMARY KEY, etat TEXT NOT NULL, maj REAL NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS limites (ip TEXT NOT NULL, sorte TEXT NOT NULL, ts INTEGER NOT NULL)');
    return $pdo;
}
function fws_limite(string $sorte): void {
    [$max, $fen] = FWS_LIM[$sorte]; $ip = hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '?')); $t = time(); $db = fws_db();
    $db->prepare('DELETE FROM limites WHERE ts < ?')->execute([$t - 3600]);
    $s = $db->prepare('SELECT COUNT(*) FROM limites WHERE ip = ? AND sorte = ? AND ts > ?'); $s->execute([$ip, $sorte, $t - $fen]);
    if ((int)$s->fetchColumn() >= $max) fws_err(429, 'trop', "Trop d'essais. Attends quelques minutes.");
    $db->prepare('INSERT INTO limites (ip, sorte, ts) VALUES (?, ?, ?)')->execute([$ip, $sorte, $t]);
}
function fws_maintenant(array $S): float { return microtime(true) + (float)($S['dec'] ?? 0); }
function fws_hcle(string $cle): string { return hash('sha256', 'fawanis|' . $cle); }

// ---------- le salon ----------
function fws_nouveau_joueur(array &$S, string $nom, float $t): array {
    $pris = []; foreach ($S['j'] as $j) $pris[$j['motif']] = 1;
    $motif = 'rayures'; foreach (FW_MOTIFS as $m) if (empty($pris[$m])) { $motif = $m; break; }
    $pid = 'j' . (++$S['n']); $cle = bin2hex(random_bytes(16));
    $S['j'][$pid] = ['nom' => $nom, 'motif' => $motif, 'entre' => $t, 'vu' => $t, 'pret' => false, 'x' => FW_DEPART['x'], 'y' => FW_DEPART['y'],
        'dx' => 0.0, 'dy' => 0.0, 'tm' => $t, 'role' => null, 'etat' => 'actif', 'raison' => null, 'cloche' => false, 'aids' => [], 'parti' => false, 'nm' => 0];
    $S['cles'][fws_hcle($cle)] = $pid;
    return [$pid, $cle];
}
function fws_nom_valide($nom): string { $nom = is_string($nom) ? $nom : ''; if (!in_array($nom, FW_NOMS, true)) fws_err(400, 'nom', "Choisis un prénom dans la liste."); return $nom; }
function fws_presents(array $S): array { $o = []; foreach ($S['j'] as $pid => $j) if (empty($j['parti'])) $o[] = $pid; return $o; }

// Le créateur n'est plus là : le joueur connecté présent depuis le plus longtemps prend sa place.
function fws_hote(array &$S, float $t): void {
    $h = $S['hote'] ?? null;
    if ($h && isset($S['j'][$h]) && empty($S['j'][$h]['parti']) && $S['j'][$h]['vu'] >= $t - 15) return;
    $mieux = null;
    foreach ($S['j'] as $pid => $j) if (empty($j['parti']) && $j['vu'] >= $t - 15 && ($mieux === null || $j['entre'] < $S['j'][$mieux]['entre'])) $mieux = $pid;
    if ($mieux) $S['hote'] = $mieux;
}

// ---------- la partie ----------
function fws_evt(array &$S, string $txt): void { $g = &$S['g']; $g['eid'] = ($g['eid'] ?? 0) + 1; $g['evts'][] = [$g['eid'], $txt]; if (count($g['evts']) > 12) array_shift($g['evts']); }
function fws_gardiens_actifs(array $S): array { $o = []; foreach ($S['j'] as $pid => $j) if ($j['role'] === 'gardien' && $j['etat'] === 'actif') $o[] = $pid; return $o; }
function fws_demarre(array &$S, float $t): void {
    $ids = fws_presents($S); sort($ids, SORT_NATURAL);
    $graine = bin2hex(random_bytes(6)); $f = $ids[random_int(0, count($ids) - 1)];
    $g = []; $i = 0;
    foreach ($ids as $pid) {
        $j = &$S['j'][$pid]; $j['role'] = $pid === $f ? 'farceur' : 'gardien'; $j['etat'] = 'actif'; $j['raison'] = null; $j['cloche'] = false; $j['nm'] = 0;
        [$j['x'], $j['y']] = fws_place_depart($i++); $j['dx'] = 0.0; $j['dy'] = 0.0; $j['tm'] = $t;
        if ($j['role'] === 'gardien') $g[] = $pid; unset($j);
    }
    $S['g'] = ['graine' => $graine, 'actif' => 0.0, 'tr' => $t, 'objectif' => count($g), 'taches' => fw_distribue($g, $graine), 'faux' => [$f => fw_factices($graine)], 'fauxFaites' => [],
        'faites' => [], 'farceDispo' => (float)FW_FARCE_DEBUT, 'panneDispo' => (float)FW_FARCE_DEBUT, 'panne' => null, 'marq' => [], 'reunions' => 0, 'reunionDispo' => 0.0,
        'evts' => [], 'eid' => 0, 'reu' => null, 'farceurParti' => false, 'manche' => ($S['g']['manche'] ?? 0) + 1];
    $S['phase'] = 'jeu'; $S['fin'] = null;
    fws_evt($S, 'La nuit tombe : rallumez les lanternes avant l’aube !');
}
function fws_place_depart(int $i): array { $a = $i * 0.785398; return [round(FW_DEPART['x'] + cos($a) * 60, 2), round(FW_DEPART['y'] - 30 + sin($a) * 45, 2)]; }

function fws_sortie(array &$S, string $pid, string $raison): void {
    $j = &$S['j'][$pid]; if ($j['etat'] !== 'actif') return;
    $j['etat'] = 'obs'; $j['raison'] = $raison; $j['dx'] = 0.0; $j['dy'] = 0.0; $role = $j['role']; $nom = $j['nom']; unset($j);
    if ($role === 'gardien') $S['g']['taches'] = fw_redistribue($S['g']['taches'], $S['g']['faites'], [$pid], fws_gardiens_actifs($S));
    elseif ($raison !== 'vote') $S['g']['farceurParti'] = true;
    if ($raison === 'deconnecte' || $raison === 'quitte') fws_evt($S, $nom . ' a quitté la médina.');
}
function fws_verifie_fin(array &$S, float $t): void {
    if (!in_array($S['phase'], ['jeu', 'reunion'], true)) return;
    $g = $S['g']; $farceurSorti = false;
    foreach ($S['j'] as $j) if ($j['role'] === 'farceur' && $j['etat'] !== 'actif') $farceurSorti = true;
    $motif = !empty($g['farceurParti']) ? 'farceur-parti'
        : fw_fin(['farceurSorti' => $farceurSorti, 'faites' => count($g['faites']), 'objectif' => $g['objectif'], 'gardiensActifs' => count(fws_gardiens_actifs($S)), 'actif' => $g['actif']]);
    if ($motif === null) return;
    // Pendant une réunion, le temps ne tourne pas : on ne finit que sur une décision (vote, départ).
    $roles = []; foreach ($S['j'] as $pid => $j) if ($j['role']) $roles[$pid] = $j['role'];
    $S['phase'] = 'fin'; $S['g']['reu'] = null;
    $S['fin'] = ['motif' => $motif, 'gagnant' => str_starts_with($motif, 'gardiens') || $motif === 'farceur-parti' ? 'gardiens' : 'farceur', 'roles' => $roles, 't' => $t];
}

// L'horloge du serveur : positions, temps de jeu, panne, réunion, déconnexions. Appelée avant chaque action.
function fws_avance(array &$S, float $t): void {
    if ($S['phase'] === 'salon') {
        foreach ($S['j'] as $pid => $j) if ($j['vu'] < $t - FW_DECONNEXION || !empty($j['parti'])) { unset($S['j'][$pid]); foreach ($S['cles'] as $h => $p) if ($p === $pid) unset($S['cles'][$h]); }
        fws_hote($S, $t); return;
    }
    if ($S['phase'] === 'jeu' || $S['phase'] === 'reunion') {
        foreach ($S['j'] as $pid => $j) if ($j['etat'] === 'actif' && $j['vu'] < $t - FW_DECONNEXION) fws_sortie($S, $pid, 'deconnecte');
    }
    if ($S['phase'] === 'jeu') {
        $g = &$S['g']; $dt = max(0.0, $t - $g['tr']);
        foreach ($S['j'] as $pid => &$j) {
            if ($j['etat'] !== 'actif') continue;
            $fin = min($t, $j['vu'] + 0.6);
            if ($fin > $j['tm'] && ($j['dx'] != 0 || $j['dy'] != 0)) [$j['x'], $j['y']] = fw_deplace((float)$j['x'], (float)$j['y'], (float)$j['dx'], (float)$j['dy'], $fin - $j['tm']);
            $j['tm'] = $t;
        }
        unset($j);
        $g['actif'] = min((float)FW_DUREE, $g['actif'] + $dt); $g['tr'] = $t;
        if ($g['panne'] && $g['actif'] >= $g['panne']['fin']) { $g['panne'] = null; unset($g); fws_evt($S, 'La roue des lanternes repart toute seule.'); }
        unset($g);
    }
    elseif ($S['phase'] === 'reunion') {
        $r = &$S['g']['reu'];
        if ($r['phase'] === 'parle' && $t >= $r['fin']) { $r['phase'] = 'vote'; $r['fin'] = $t + FW_VOTE; }
        if ($r['phase'] === 'vote') {
            $actifs = []; foreach ($S['j'] as $pid => $j) if ($j['etat'] === 'actif') $actifs[] = $pid;
            $tous = true; foreach ($actifs as $a) if (!isset($r['votes'][$a])) $tous = false;
            if ($t >= $r['fin'] || $tous) {
                $v = []; foreach ($r['votes'] as $k => $c) if (in_array($k, $actifs, true)) $v[$k] = $c;
                $res = fw_resultat_vote($v); $r['res'] = ['sort' => $res['sort'], 'compte' => (object)$res['compte'], 'passer' => $res['passer'], 'role' => null];
                $r['phase'] = 'resultat'; $r['fin'] = $t + FW_RESULTAT; unset($r);
                if ($res['sort'] !== null) { fws_sortie($S, $res['sort'], 'vote'); }
                fws_verifie_fin($S, $t); return;
            }
        }
        if ($r['phase'] === 'resultat' && $t >= $r['fin']) {
            unset($r); $i = 0;
            foreach ($S['j'] as $pid => &$j) { if ($j['etat'] !== 'actif') continue; [$j['x'], $j['y']] = fws_place_depart($i++); $j['dx'] = 0.0; $j['dy'] = 0.0; $j['tm'] = $t; }
            unset($j);
            $S['g']['reu'] = null; $S['g']['tr'] = $t; $S['g']['reunionDispo'] = $S['g']['actif'] + FW_REUNION_DELAI; $S['phase'] = 'jeu';
            fws_evt($S, 'Tout le monde retourne sur la Place.');
        }
        unset($r);
    }
    fws_hote($S, $t);
    fws_verifie_fin($S, $t);
}

function fws_reunion(array &$S, float $t, string $motif, string $par, ?string $victime, ?string $lieu): void {
    foreach ($S['j'] as &$j) { $j['dx'] = 0.0; $j['dy'] = 0.0; $j['nm'] = 0; } unset($j);
    $S['phase'] = 'reunion';
    $S['g']['reu'] = ['motif' => $motif, 'par' => $par, 'victime' => $victime, 'lieu' => $lieu, 'phase' => 'parle', 'debut' => $t, 'fin' => $t + FW_DISCUSSION, 'msgs' => [], 'votes' => [], 'res' => null];
    fws_evt($S, $S['j'][$par]['nom'] . ($motif === 'signal' ? ' a trouvé une lanterne éteinte : réunion !' : ' a sonné la cloche : réunion !'));
}

// ---------- les actions ----------
function fws_action(array &$S, string $pid, array $act, float $t): void {
    $k = (string)($act['k'] ?? ''); $j = $S['j'][$pid]; $ph = $S['phase']; $g = $S['g'] ?? null;
    $actif = $j['etat'] === 'actif';
    $pres = fn(array $p, float $portee) => fw_distance(['x' => $j['x'], 'y' => $j['y']], $p) <= $portee + FWS_TOLERANCE;
    switch ($k) {
        case 'pret':
            if ($ph !== 'salon') fws_non('phase', "La partie a déjà commencé.");
            $S['j'][$pid]['pret'] = !empty($act['v']); return;
        case 'demarre':
            if ($ph !== 'salon') fws_non('phase', "La partie a déjà commencé.");
            if (($S['hote'] ?? '') !== $pid) fws_non('hote', "Seul le créateur du salon lance la partie.");
            $p = fws_presents($S); $n = count($p);
            if ($n < FW_JOUEURS_MIN || $n > FW_JOUEURS_MAX) fws_non('nombre', "Il faut de 4 à 8 joueurs.");
            foreach ($p as $q) if (empty($S['j'][$q]['pret'])) fws_non('prets', "Tout le monde n'est pas prêt.");
            fws_demarre($S, $t); return;
        case 'tache':
            if ($ph !== 'jeu' || !$actif) fws_non('phase', "Ce n'est pas le moment.");
            $id = (string)($act['p'] ?? ''); $P = fw_postes(); if (!isset($P[$id])) fws_non('poste', "Poste inconnu.");
            $farceur = $j['role'] === 'farceur';
            $liste = $farceur ? ($g['faux'][$pid] ?? []) : ($g['taches'][$pid] ?? []);
            if (!in_array($id, $liste, true)) fws_non('pas-a-toi', "Ce n'est pas une de tes tâches.");
            if (!$farceur && isset($g['faites'][$id])) fws_non('deja', "Déjà faite !");
            if (!$pres($P[$id], FW_PORTEE)) fws_non('loin', "Approche-toi du poste.");
            if ($g['panne']) fws_non('panne', "La roue des lanternes est en panne : il faut la réparer.");
            if (!fw_verifie($P[$id]['type'], fw_graine_poste($g['graine'], $id), $act['r'] ?? '')) fws_non('faux', "Pas tout à fait. Essaie encore !");
            if ($farceur) $S['g']['fauxFaites'][$id] = 1; else $S['g']['faites'][$id] = $pid;
            return;
        case 'farce':
            if ($ph !== 'jeu' || !$actif || $j['role'] !== 'farceur') fws_non('phase', "Ce n'est pas le moment.");
            $c = (string)($act['c'] ?? ''); $cj = $S['j'][$c] ?? null;
            if (!$cj || $cj['etat'] !== 'actif' || $cj['role'] !== 'gardien') fws_non('cible', "Personne ici.");
            if ($g['actif'] < $g['farceDispo']) fws_non('attente', "Pas encore : attends un peu.");
            if (!$pres(['x' => $cj['x'], 'y' => $cj['y']], FW_PORTEE_FARCE)) fws_non('loin', "Trop loin.");
            $S['g']['marq'][] = ['id' => 'm' . (count($g['marq']) + 1), 'x' => $cj['x'], 'y' => $cj['y'], 'pid' => $c, 'traite' => false, 'lieu' => fw_lieu_de((float)$cj['x'], (float)$cj['y'])];
            $S['g']['farceDispo'] = $g['actif'] + FW_FARCE_DELAI;
            fws_sortie($S, $c, 'farce'); return;
        case 'panne':
            if ($ph !== 'jeu' || !$actif || $j['role'] !== 'farceur') fws_non('phase', "Ce n'est pas le moment.");
            if (!$pres(FW_PANNE, FW_PORTEE)) fws_non('loin', "Va jusqu'à la roue des lanternes.");
            if ($g['panne'] || $g['actif'] < $g['panneDispo']) fws_non('attente', "Pas encore : attends un peu.");
            $S['g']['panne'] = ['fin' => $g['actif'] + FW_PANNE_DUREE]; $S['g']['panneDispo'] = $g['actif'] + FW_PANNE_DELAI;
            fws_evt($S, 'Panne ! La roue des lanternes est bloquée.'); return;
        case 'repare':
            if ($ph !== 'jeu' || !$actif || $j['role'] !== 'gardien') fws_non('phase', "Ce n'est pas le moment.");
            if (!$g['panne']) fws_non('rien', "Il n'y a pas de panne.");
            if (!$pres(FW_PANNE, FW_PORTEE)) fws_non('loin', "Va jusqu'à la roue des lanternes.");
            $S['g']['panne'] = null; fws_evt($S, $j['nom'] . ' a réparé la roue des lanternes.'); return;
        case 'signale':
            if ($ph !== 'jeu' || !$actif) fws_non('phase', "Ce n'est pas le moment.");
            $m = (string)($act['m'] ?? ''); $ix = null; foreach ($g['marq'] as $i => $mm) if ($mm['id'] === $m) $ix = $i;
            if ($ix === null || $g['marq'][$ix]['traite']) fws_non('deja', "Déjà signalée.");
            if (!$pres($g['marq'][$ix], FW_PORTEE_SIGNAL)) fws_non('loin', "Trop loin.");
            $S['g']['marq'][$ix]['traite'] = true;
            fws_reunion($S, $t, 'signal', $pid, $g['marq'][$ix]['pid'], $g['marq'][$ix]['lieu']); return;
        case 'cloche':
            if ($ph !== 'jeu' || !$actif) fws_non('phase', "Ce n'est pas le moment.");
            if (!$pres(FW_CLOCHE, FW_PORTEE_CLOCHE)) fws_non('loin', "Va jusqu'à la cloche de la Place.");
            if ($j['cloche']) fws_non('deja', "Tu as déjà sonné la cloche.");
            if ($g['reunions'] >= FW_REUNIONS_MAX) fws_non('max', "Plus de réunion possible.");
            if ($g['actif'] < $g['reunionDispo']) fws_non('attente', "La cloche se repose encore un peu.");
            $S['j'][$pid]['cloche'] = true; $S['g']['reunions']++;
            fws_reunion($S, $t, 'cloche', $pid, null, null); return;
        case 'msg':
            if ($ph !== 'reunion' || !$actif || $g['reu']['phase'] !== 'parle') fws_non('phase', "Ce n'est pas le moment.");
            $m = (int)($act['m'] ?? -1); if ($m < 0 || $m >= FW_NB_MESSAGES) fws_non('msg', "Message inconnu.");
            $p = is_array($act['p'] ?? null) ? array_values($act['p']) : []; $par = [];
            foreach (FW_MSG_PARAMS[$m] as $i => $type) {
                $v = (string)($p[$i] ?? '');
                if ($type === 'lieu' && !in_array($v, FW_ORDRE_LIEUX, true)) fws_non('msg', "Lieu inconnu.");
                if ($type === 'joueur' && !isset($S['j'][$v])) fws_non('msg', "Joueur inconnu.");
                $par[] = $v;
            }
            if ($j['nm'] >= 6 || count($g['reu']['msgs']) >= 60) fws_non('assez', "Tu as déjà beaucoup parlé !");
            $S['j'][$pid]['nm']++; $S['g']['reu']['msgs'][] = [$pid, $m, $par]; return;
        case 'vote':
            if ($ph !== 'reunion' || !$actif || $g['reu']['phase'] !== 'vote') fws_non('phase', "Ce n'est pas le moment.");
            if (isset($g['reu']['votes'][$pid])) fws_non('deja', "Tu as déjà voté.");
            $c = (string)($act['c'] ?? '');
            if ($c !== 'passer' && (!isset($S['j'][$c]) || $S['j'][$c]['etat'] !== 'actif')) fws_non('cible', "On ne peut pas voter pour ce joueur.");
            $S['g']['reu']['votes'][$pid] = $c; return;
        case 'revanche':
            if ($ph !== 'fin') fws_non('phase', "Ce n'est pas le moment.");
            if (($S['hote'] ?? '') !== $pid) fws_non('hote', "Seul le créateur du salon relance.");
            foreach ($S['j'] as $q => $jj) if (!empty($jj['parti'])) unset($S['j'][$q]);
            foreach ($S['j'] as &$jj) { $jj['pret'] = false; $jj['role'] = null; $jj['etat'] = 'actif'; $jj['raison'] = null; [$jj['x'], $jj['y']] = [FW_DEPART['x'], FW_DEPART['y']]; } unset($jj);
            $S['phase'] = 'salon'; $S['fin'] = null; $S['g'] = ['manche' => $g['manche'] ?? 1]; return;
        case 'quitte':
            if ($ph === 'jeu' || $ph === 'reunion') fws_sortie($S, $pid, 'quitte');
            $S['j'][$pid]['parti'] = true; fws_hote($S, $t); fws_verifie_fin($S, $t); return;
        case 'decale':
            if (!fws_test()) fws_non('test', 'Non.');
            $S['dec'] = ($S['dec'] ?? 0) + max(0, min(600, (float)($act['s'] ?? 0))); return;
        case 'va':
            if (!fws_test()) fws_non('test', 'Non.');
            $x = (float)($act['x'] ?? 0); $y = (float)($act['y'] ?? 0); if (!fw_libre($x, $y)) fws_non('mur', 'Mur.');
            $S['j'][$pid]['x'] = $x; $S['j'][$pid]['y'] = $y; return;
    }
    fws_non('action', "Action inconnue.");
}

// ---------- ce que voit chaque joueur ----------
function fws_vue(array $S, string $pid, float $t): array {
    $me = $S['j'][$pid]; $ph = $S['phase']; $g = $S['g'] ?? null;
    $pris = []; $joueurs = [];
    foreach ($S['j'] as $q => $j) {
        $pris[] = $j['nom'];
        if (!empty($j['parti']) && $ph === 'salon') continue;
        $joueurs[] = ['id' => $q, 'nom' => $j['nom'], 'motif' => $j['motif'], 'pret' => $j['pret'], 'etat' => $j['etat'], 'connecte' => $j['vu'] >= $t - 6 && empty($j['parti']), 'parti' => !empty($j['parti'])];
    }
    $v = ['code' => $S['code'], 'phase' => $ph, 'moi' => $pid, 'hote' => ($S['hote'] ?? '') === $pid, 'joueurs' => $joueurs,
        'libres' => array_values(array_diff(FW_NOMS, $pris))];
    if ($ph === 'salon' || !$g || !isset($g['graine'])) return $v;
    $v['role'] = $me['role']; $v['etat'] = $me['etat']; $v['raison'] = $me['raison'];
    $v['jeu'] = ['actif' => round($g['actif'], 2), 'duree' => FW_DUREE, 'progres' => count($g['faites']), 'objectif' => $g['objectif'],
        'panne' => $g['panne'] ? round($g['panne']['fin'] - $g['actif'], 1) : null, 'reunions' => $g['reunions'], 'reunionsMax' => FW_REUNIONS_MAX,
        'reunionReste' => max(0, round($g['reunionDispo'] - $g['actif'], 1)), 'cloche' => $me['cloche'], 'evts' => $g['evts'], 'manche' => $g['manche']];
    $actif = $me['etat'] === 'actif';
    // Mes tâches (les vraies pour un Gardien, des fausses pour le Farceur ; rien en observation).
    $P = fw_postes(); $t2 = [];
    if ($actif) {
        $liste = $me['role'] === 'farceur' ? ($g['faux'][$pid] ?? []) : ($g['taches'][$pid] ?? []);
        foreach ($liste as $id) $t2[] = ['id' => $id, 'type' => $P[$id]['type'], 'lieu' => $P[$id]['lieu'], 'x' => $P[$id]['x'], 'y' => $P[$id]['y'],
            'graine' => fw_graine_poste($g['graine'], $id), 'faite' => $me['role'] === 'farceur' ? !empty($g['fauxFaites'][$id]) : isset($g['faites'][$id])];
    }
    $v['taches'] = $t2;
    if ($me['role'] === 'farceur' && $actif) $v['farceur'] = ['farce' => max(0, round($g['farceDispo'] - $g['actif'], 1)), 'panne' => max(0, round($g['panneDispo'] - $g['actif'], 1))];
    // Les positions : seulement autour de soi, dans la lumière de sa lanterne. À la fin, tout le monde.
    $pos = [];
    if ($ph === 'fin' || ($actif && $ph === 'jeu')) {
        foreach ($S['j'] as $q => $j) {
            if ($j['etat'] !== 'actif' && $ph !== 'fin') continue;
            if ($q === $pid || $ph === 'fin' || fw_distance($me, $j) <= FW_VUE) $pos[] = ['id' => $q, 'x' => $j['x'], 'y' => $j['y']];
        }
    }
    $v['pos'] = $pos;
    $m = [];
    if ($actif && $ph === 'jeu') foreach ($g['marq'] as $mm) if (!$mm['traite'] && fw_distance($me, $mm) <= FW_VUE) $m[] = ['id' => $mm['id'], 'x' => $mm['x'], 'y' => $mm['y'], 'pid' => $mm['pid']];
    $v['marq'] = $m;
    if ($ph === 'reunion' && $g['reu']) {
        $r = $g['reu'];
        $v['reu'] = ['motif' => $r['motif'], 'par' => $r['par'], 'victime' => $r['victime'], 'lieu' => $r['lieu'], 'phase' => $r['phase'], 'reste' => max(0, round($r['fin'] - $t, 1)),
            'msgs' => $r['msgs'], 'aVote' => array_keys($r['votes']), 'monVote' => $r['votes'][$pid] ?? null, 'res' => $r['phase'] === 'resultat' ? $r['res'] : null];
    }
    if ($ph === 'fin') $v['fin'] = $S['fin'];
    return $v;
}

// ---------- la requête ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fws_err(405, 'methode', 'POST seulement.');
$corps = file_get_contents('php://input', false, null, 0, FWS_MAX_CORPS + 1);
if ($corps === false || strlen($corps) > FWS_MAX_CORPS) fws_err(413, 'taille', 'Requête trop grande.');
$q = json_decode($corps, true); if (!is_array($q)) fws_err(400, 'json', 'Requête illisible.');
$a = (string)($q['a'] ?? '');
$db = fws_db();

if ($a === 'cree') {
    fws_limite('cree'); $nom = fws_nom_valide($q['nom'] ?? '');
    $db->prepare('DELETE FROM salles WHERE maj < ?')->execute([microtime(true) - FWS_TTL]);
    for ($i = 0; $i < 30; $i++) { $code = ''; for ($k = 0; $k < 4; $k++) $code .= FWS_CODE[random_int(0, strlen(FWS_CODE) - 1)];
        $s = $db->prepare('SELECT 1 FROM salles WHERE code = ?'); $s->execute([$code]); if (!$s->fetchColumn()) break; }
    $t = microtime(true);
    $S = ['code' => $code, 'v' => 1, 'dec' => 0, 'cree' => $t, 'hote' => null, 'phase' => 'salon', 'n' => 0, 'j' => [], 'cles' => [], 'g' => null, 'fin' => null];
    [$pid, $cle] = fws_nouveau_joueur($S, $nom, $t); $S['hote'] = $pid;
    $db->prepare('INSERT INTO salles (code, etat, maj) VALUES (?, ?, ?)')->execute([$code, json_encode($S, JSON_UNESCAPED_UNICODE), $t]);
    fws_out(200, ['cle' => $cle, 'vue' => fws_vue($S, $pid, $t)]);
}
if ($a !== 'rejoint' && $a !== 'etat') fws_err(400, 'action', 'Action inconnue.');
$code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($q['code'] ?? '')));
if (strlen($code) !== 4) { if ($a === 'rejoint') fws_limite('entre'); fws_err(404, 'code', "Ce code n'existe pas."); }

$db->exec('BEGIN IMMEDIATE');
try {
    $s = $db->prepare('SELECT etat FROM salles WHERE code = ?'); $s->execute([$code]); $etat = $s->fetchColumn();
    if ($etat === false) { $db->exec('ROLLBACK'); if ($a === 'rejoint') fws_limite('entre'); fws_err(404, 'code', "Ce code n'existe pas (ou le salon est fermé)."); }
    $S = json_decode((string)$etat, true); $t = fws_maintenant($S);
    $cle = is_string($q['cle'] ?? null) ? $q['cle'] : ''; $pid = $cle !== '' ? ($S['cles'][fws_hcle($cle)] ?? null) : null;
    fws_avance($S, $t);
    if ($pid !== null && !isset($S['j'][$pid])) $pid = null;
    if ($a === 'rejoint' && $pid === null) {
        fws_limite('entre');
        if ($S['phase'] !== 'salon') { $db->exec('ROLLBACK'); fws_err(409, 'commence', "La partie a déjà commencé : attends la prochaine."); }
        $nom = fws_nom_valide($q['nom'] ?? '');
        foreach ($S['j'] as $j) if ($j['nom'] === $nom) { $db->exec('ROLLBACK'); fws_err(409, 'pris', "Ce prénom est déjà pris dans le salon."); }
        if (count($S['j']) >= FW_JOUEURS_MAX) { $db->exec('ROLLBACK'); fws_err(409, 'plein', "Le salon est plein (8 joueurs)."); }
        [$pid, $cle] = fws_nouveau_joueur($S, $nom, $t);
    }
    if ($pid === null) { $db->exec('ROLLBACK'); fws_err(401, 'cle', "Tu n'es plus dans ce salon."); }
    if (!empty($S['j'][$pid]['parti']) && $a === 'rejoint') $S['j'][$pid]['parti'] = false;   // il revient
    $S['j'][$pid]['vu'] = $t;
    $err = null;
    // L'intention de déplacement (le serveur fait lui-même avancer le personnage, murs et vitesse compris).
    if ($S['phase'] === 'jeu' && $S['j'][$pid]['etat'] === 'actif' && isset($q['dir']) && is_array($q['dir'])) {
        $dx = (float)($q['dir'][0] ?? 0); $dy = (float)($q['dir'][1] ?? 0);
        if (!is_finite($dx) || !is_finite($dy)) { $dx = 0.0; $dy = 0.0; }
        $n = sqrt($dx * $dx + $dy * $dy); if ($n > 1) { $dx /= $n; $dy /= $n; }
        $S['j'][$pid]['dx'] = $dx; $S['j'][$pid]['dy'] = $dy; $S['j'][$pid]['tm'] = $t;
    }
    $deja = false; $refus = null;
    if (isset($q['act']) && is_array($q['act'])) {
        $aid = is_string($q['aid'] ?? null) ? substr($q['aid'], 0, 40) : '';
        if ($aid !== '' && in_array($aid, $S['j'][$pid]['aids'], true)) $deja = true;
        else {
            try {
                fws_action($S, $pid, $q['act'], $t);
                if ($aid !== '' && isset($S['j'][$pid])) { $S['j'][$pid]['aids'][] = $aid; if (count($S['j'][$pid]['aids']) > 30) array_shift($S['j'][$pid]['aids']); }
                fws_avance($S, $t);
            } catch (FwsNon $e) { $refus = ['error' => $e->e, 'message' => $e->getMessage()]; }
        }
    }
    $S['v'] = ($S['v'] ?? 0) + 1;
    $db->prepare('UPDATE salles SET etat = ?, maj = ? WHERE code = ?')->execute([json_encode($S, JSON_UNESCAPED_UNICODE), microtime(true), $code]);
    $db->exec('COMMIT');
} catch (Throwable $e) { if ($db->inTransaction()) $db->exec('ROLLBACK'); throw $e; }
$r = ['vue' => isset($S['j'][$pid]) ? fws_vue($S, $pid, $t) : null, 'deja' => $deja, 'refus' => $refus];
if ($a === 'rejoint') $r['cle'] = $cle;
fws_out(200, $r);
