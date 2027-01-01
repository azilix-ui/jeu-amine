<?php
/* Ghommidha : les règles, sans base ni réseau (testées par docs/ghommidha/test-regles.php). Le temps $t est en millisecondes. */
declare(strict_types=1);
const GH_PERSOS = ['essil', 'salma', 'amine', 'anis', 'imen', 'nour', 'yasmine', 'fares'];
const GH_NOMS = ['essil' => 'Essil', 'salma' => 'Salma', 'amine' => 'Amine', 'anis' => 'Anis', 'imen' => 'Imen', 'nour' => 'Nour', 'yasmine' => 'Yasmine', 'fares' => 'Farès'];
const GH_COMPTE = 25000;       // le temps pour se cacher
const GH_CHERCHE = 120000;     // le temps pour chercher
const GH_BILAN = 9000;
const GH_ROUTE = 1200;         // le chercheur change de lieu
const GH_FOUILLE = 1500;       // il regarde dans une cachette (2 200 pour un trouvé qui aide)
const GH_MUR_DES = 20000;      // on peut courir au mur après 20 s
const GH_COURSE = 4500;        // la course jusqu'au mur
const GH_CHANGE = 2600;        // changer de cachette…
const GH_CHANGE_REPOS = 12000; // …pas trop souvent
const GH_COUCOU = 12000;
const GH_ABSENT = 15000;       // sans nouvelles : un robot joue à sa place
const GH_MAX = 6;

function gh_lieux(): array { static $L = null; return $L ??= json_decode((string)file_get_contents(__DIR__ . '/../jeux/houma/cachettes.json'), true); }
function gh_hasard(array $l) { return $l[array_rand($l)]; }
function gh_neuve(string $code, string $hote, int $t): array { return ['code' => $code, 'phase' => 'salon', 't0' => $t, 'sim' => $t, 'hote' => $hote, 'quartier' => 'houma', 'robots' => 3, 'role' => '', 'lieux' => [], 'base' => '', 'j' => [], 'tour' => 0, 'ordre' => [], 'ev' => [], 'ne' => 0]; }
function gh_joueur(array $G, string $id): ?int { foreach ($G['j'] as $k => $j) if ($j['id'] === $id) return $k; return null; }
function gh_perso(array $G, string $veut): string {   // un personnage libre (les robots laissent la place)
    $pris = array_column(array_filter($G['j'], fn($j) => !$j['bot']), 'perso'); if (in_array($veut, GH_PERSOS, true) && !in_array($veut, $pris, true)) return $veut;
    foreach (['nour', 'yasmine', 'fares', 'imen', 'anis', 'essil', 'salma', 'amine'] as $p) if (!in_array($p, $pris, true)) return $p; return 'nour';
}
function gh_nouveau(string $id, string $nom, string $perso, bool $bot, int $t): array { return ['id' => $id, 'nom' => $nom, 'perso' => $perso, 'bot' => $bot, 'parti' => false, 'vu' => $t, 'pts' => 0, 'gain' => 0, 'st' => '', 'lieu' => '', 'spot' => '', 'libre' => 0, 'entre' => 0, 'geste' => null, 'coucou' => 0, 'faits' => [], 'envie' => 0]; }
function gh_entre(array &$G, string $id, string $nom, string $perso, int $t): string {
    $hum = array_filter($G['j'], fn($j) => !$j['bot']); if (count($hum) >= GH_MAX) return 'La partie est pleine (6 joueurs).';
    $noms = array_column($hum, 'nom'); $n = $nom; $i = 2; while (in_array($n, $noms, true)) $n = $nom . ' ' . ['', '', 'bis', 'ter', 'quater'][min(4, $i++)];
    $G['j'][] = gh_nouveau($id, $n, gh_perso($G, $perso), false, $t); gh_robots($G, $t); return '';
}
function gh_regle(array &$G, string $q, int $r): void { if (isset(gh_lieux()['quartiers'][$q])) $G['quartier'] = $q; $G['robots'] = max(0, min(5, $r)); gh_robots($G, $G['t0']); }
function gh_robots(array &$G, int $t): void {   // les robots : des personnages que personne ne joue, 6 en tout au plus
    $hum = array_values(array_filter($G['j'], fn($j) => !$j['bot'])); $vieux = array_values(array_filter($G['j'], fn($j) => $j['bot'])); $pris = array_column($hum, 'perso'); $noms = array_column($hum, 'nom'); $n = min($G['robots'], GH_MAX - count($hum)); if (count($hum) < 2) $n = max($n, 1);
    $r = []; foreach (array_merge(array_column($vieux, 'perso'), ['nour', 'yasmine', 'fares', 'imen', 'anis', 'salma', 'essil', 'amine']) as $p) { if (count($r) >= $n) break; if (in_array($p, $pris, true) || in_array(GH_NOMS[$p], $noms, true)) continue; $pris[] = $p; $a = null; foreach ($vieux as $v) if ($v['perso'] === $p) $a = $v; $r[] = $a ?? gh_nouveau('robot-' . $p, GH_NOMS[$p], $p, true, $t); }
    $G['j'] = array_merge($hum, $r);
}
function gh_ev(array &$G, int $t, string $k, string $qui = '', string $lieu = '', string $a = ''): void { $G['ev'][] = ['i' => ++$G['ne'], 't' => $t, 'k' => $k, 'qui' => $qui, 'lieu' => $lieu, 'a' => $a]; $G['ev'] = array_slice($G['ev'], -24); }
function gh_auto(array $j, int $t): bool { return $j['bot'] || $j['parti'] || $t - $j['vu'] > GH_ABSENT; }   // un robot, ou quelqu'un qui n'est plus là
function gh_doux(array $G): bool { foreach ($G['j'] as $j) if (!$j['bot'] && $j['nom'] === 'Amine') return true; return false; }   // Amine joue : les robots vont plus doucement

function gh_lance(array &$G, int $t): string {
    if (count($G['j']) < 2) return 'Il faut être au moins deux : ajoute un robot !';
    foreach ($G['j'] as &$j) { $j['pts'] = 0; $j['gain'] = 0; } unset($j);
    $hum = []; foreach ($G['j'] as $j) if (!$j['bot'] && !$j['parti']) $hum[] = $j['id']; shuffle($hum);
    if (count($hum) === 1) { $bot = null; foreach ($G['j'] as $j) if ($j['bot']) { $bot = $j['id']; break; } $G['ordre'] = $G['role'] === 'cache' ? [$bot, $hum[0]] : [$hum[0], $bot]; }   // seul : on cherche une fois, on se cache une fois
    else $G['ordre'] = $hum;
    $G['tour'] = 0; $G['ev'] = []; gh_manche($G, $t); return '';
}
function gh_manche(array &$G, int $t): void {
    $Q = gh_lieux()['quartiers'][$G['quartier']]; $n = count($G['j']) - 1; $l = $Q['l']; shuffle($l); $G['base'] = $Q['base']; $G['lieux'] = array_merge([$Q['base']], array_slice($l, 0, $n <= 2 ? 3 : 4));
    $c = $G['ordre'][$G['tour']] ?? $G['j'][0]['id']; if (gh_joueur($G, $c) === null) $c = $G['j'][0]['id'];
    foreach ($G['j'] as &$j) { $j['st'] = $j['id'] === $c ? 'chercheur' : 'cache'; $j['lieu'] = $j['id'] === $c ? $G['base'] : ''; $j['spot'] = ''; $j['gain'] = 0; $j['libre'] = 0; $j['entre'] = $t; $j['geste'] = null; $j['coucou'] = 0; $j['faits'] = []; $j['aide'] = false; $j['envie'] = $t + random_int(2000, GH_COMPTE - 6000); } unset($j);
    $G['phase'] = 'compte'; $G['t0'] = $t; $G['sim'] = $t; gh_ev($G, $t, 'compte', $G['j'][gh_joueur($G, $c)]['nom']);
}
function gh_spots(string $lieu): array { return array_keys(gh_lieux()['lieux'][$lieu] ?? []); }
function gh_occupe(array $G, string $lieu, string $spot, string $sauf = ''): ?int { foreach ($G['j'] as $k => $j) if ($j['st'] === 'cache' && $j['id'] !== $sauf && (($j['lieu'] === $lieu && $j['spot'] === $spot) || (($j['geste']['k'] ?? '') === 'change' && $j['geste']['lieu'] === $lieu && $j['geste']['spot'] === $spot))) return $k; return null; }
function gh_place(array &$G, int $k): void { $L = []; foreach ($G['lieux'] as $l) foreach (gh_spots($l) as $s) if (gh_occupe($G, $l, $s) === null) $L[] = [$l, $s]; [$l, $s] = gh_hasard($L); $G['j'][$k]['lieu'] = $l; $G['j'][$k]['spot'] = $s; }
function gh_vus(array $G, string $lieu): bool { foreach ($G['j'] as $j) if ($j['st'] === 'chercheur' && $j['lieu'] === $lieu) return true; return false; }   // un chercheur est dans ce lieu

function gh_cache(array &$G, int $k, string $lieu, string $spot, int $t): string {
    $j = $G['j'][$k]; if ($j['st'] !== 'cache') return 'Ce n\'est pas le moment de te cacher.';
    if (!in_array($lieu, $G['lieux'], true) || !in_array($spot, gh_spots($lieu), true)) return 'Cette cachette n\'existe pas.';
    if (gh_occupe($G, $lieu, $spot, $j['id']) !== null) return 'Il y a déjà quelqu\'un ici ! Trouve une autre cachette.';
    if ($G['phase'] === 'compte') { $G['j'][$k]['lieu'] = $lieu; $G['j'][$k]['spot'] = $spot; return ''; }
    if ($G['phase'] !== 'cherche') return 'Ce n\'est pas le moment.';
    if ($j['geste']) return 'Tu cours déjà !'; if ($t < $j['libre']) return 'Attends un peu avant de changer encore de cachette.';
    if ($lieu === $j['lieu'] && $spot === $j['spot']) return '';
    $G['j'][$k]['geste'] = ['k' => 'change', 'lieu' => $lieu, 'spot' => $spot, 'fin' => $t + GH_CHANGE, 'deb' => $t]; $G['j'][$k]['spot'] = '';
    if (gh_vus($G, $j['lieu'])) gh_trouve($G, $k, null, $t, 'vu'); return '';
}
function gh_mur(array &$G, int $k, int $t): string {
    $j = $G['j'][$k]; if ($G['phase'] !== 'cherche' || $j['st'] !== 'cache') return 'Ce n\'est pas le moment.'; if ($j['geste']) return 'Tu cours déjà !';
    if ($t - $G['t0'] < GH_MUR_DES) return 'Attends encore un peu avant de courir au mur !';
    $G['j'][$k]['geste'] = ['k' => 'mur', 'lieu' => $G['base'], 'spot' => '', 'fin' => $t + GH_COURSE, 'deb' => $t]; $G['j'][$k]['spot'] = ''; gh_ev($G, $t, 'mur', $j['nom']);
    if (gh_vus($G, $j['lieu'])) gh_trouve($G, $k, null, $t, 'vu'); return '';
}
function gh_coucou(array &$G, int $k, int $t): string {
    $j = $G['j'][$k]; if ($G['phase'] !== 'cherche' || $j['st'] !== 'cache' || $j['geste']) return 'Ce n\'est pas le moment.'; if ($t < $j['coucou']) return 'Encore un petit moment avant le prochain coucou !';
    $G['j'][$k]['coucou'] = $t + GH_COUCOU; $G['j'][$k]['pts']++; $G['j'][$k]['gain']++; gh_ev($G, $t, 'coucou', $j['nom'], $j['lieu']); return '';
}
function gh_va(array &$G, int $k, string $lieu, int $t): string {
    $j = $G['j'][$k]; if ($G['phase'] !== 'cherche' || $j['st'] !== 'chercheur') return 'Ce n\'est pas le moment de chercher.'; if (!in_array($lieu, $G['lieux'], true)) return 'Ce lieu n\'est pas dans la partie.'; if ($lieu === $j['lieu']) return '';
    if ($t < $j['libre']) return 'Une chose à la fois !'; $G['j'][$k]['lieu'] = $lieu; $G['j'][$k]['spot'] = ''; $G['j'][$k]['libre'] = $t + GH_ROUTE; $G['j'][$k]['entre'] = $t + GH_ROUTE;
    foreach ($G['j'] as $i => $c) if ($c['st'] === 'cache' && ($c['geste']['k'] ?? '') === 'change' && in_array($lieu, [$c['lieu'], $c['geste']['lieu']], true)) gh_trouve($G, $i, $k, $t, 'vu');
    return '';
}
/* fouiller une cachette : une erreur (texte), ou le résultat ['nom' => trouvé ou ''] */
function gh_cherche(array &$G, int $k, string $spot, int $t) {
    $j = $G['j'][$k]; if ($G['phase'] !== 'cherche' || $j['st'] !== 'chercheur') return 'Ce n\'est pas le moment de chercher.'; if (!in_array($spot, gh_spots($j['lieu']), true)) return 'Il n\'y a pas de cachette ici.'; if ($t < $j['libre']) return 'Une chose à la fois !';
    $G['j'][$k]['spot'] = $spot; $G['j'][$k]['libre'] = $t + ($j['aide'] ? 2200 : GH_FOUILLE); $G['j'][$k]['faits'][] = $j['lieu'] . ':' . $spot;
    $o = null; foreach ($G['j'] as $i => $c) if ($c['st'] === 'cache' && $c['lieu'] === $j['lieu'] && $c['spot'] === $spot) $o = $i;
    gh_ev($G, $t, 'fouille', $j['nom'], $j['lieu'], $spot); if ($o === null) return ['nom' => ''];
    $n = $G['j'][$o]['nom']; gh_trouve($G, $o, $k, $t, 'trouve'); return ['nom' => $n];
}
function gh_trouve(array &$G, int $o, ?int $par, int $t, string $comment): void {   // trouvé ! il aide maintenant à chercher
    if ($par === null) foreach ($G['j'] as $i => $c) if ($c['st'] === 'chercheur' && $c['lieu'] === $G['j'][$o]['lieu']) { $par = $i; break; }
    if ($par !== null) { $p = $G['j'][$par]['aide'] ? 1 : 2; $G['j'][$par]['pts'] += $p; $G['j'][$par]['gain'] += $p; }
    $j = $G['j'][$o]; $s = $j['spot']; $G['j'][$o] = array_merge($j, ['st' => 'chercheur', 'aide' => true, 'spot' => '', 'geste' => null, 'libre' => $t + 2500, 'entre' => $t + 2500, 'faits' => [], 'envie' => $t + 4000]);
    gh_ev($G, $t, $comment, $j['nom'], $j['lieu'], $s ?: ($par !== null ? $G['j'][$par]['nom'] : '')); gh_fin_manche($G, $t);
}
function gh_fin_manche(array &$G, int $t, bool $temps = false): void {
    if ($G['phase'] !== 'cherche') return; $reste = 0; foreach ($G['j'] as $j) if ($j['st'] === 'cache') $reste++; if ($reste && !$temps) return;
    foreach ($G['j'] as &$j) if ($j['st'] === 'cache') { $j['pts'] += 2; $j['gain'] += 2; $j['st'] = 'gagne'; $j['geste'] = null; } unset($j);
    $sauf = 0; foreach ($G['j'] as $j) if (in_array($j['st'], ['gagne', 'sauve'], true)) $sauf++;
    if (!$sauf) foreach ($G['j'] as &$j) if ($j['st'] === 'chercheur' && !$j['aide']) { $j['pts'] += 2; $j['gain'] += 2; } unset($j);
    $G['phase'] = 'bilan'; $G['t0'] = $t; gh_ev($G, $t, 'bilan', '', '', $sauf ? '' : 'tous');
}
/* faire avancer le temps : par petits pas, dans l'ordre (robots, courses, fin des phases) */
function gh_avance(array &$G, int $t): void {
    if (in_array($G['phase'], ['salon', 'fin'], true)) { $av = count($G['j']); foreach ($G['j'] as $j) if (!$j['bot'] && $j['id'] !== $G['hote'] && $t - $j['vu'] > 12000) gh_sort($G, $j['id'], $t); $h = gh_joueur($G, $G['hote']); if ($h !== null && $t - $G['j'][$h]['vu'] > 12000) foreach ($G['j'] as $j) if (!$j['bot'] && $t - $j['vu'] < 6000) { gh_sort($G, $G['hote'], $t); break; } $G['sim'] = $t; return; }
    $G['sim'] = max($G['sim'], $t - 60000);
    while ($G['sim'] < $t && !in_array($G['phase'], ['salon', 'fin'], true)) { $G['sim'] = min($t, $G['sim'] + 250); gh_pas($G, $G['sim']); }
}
function gh_pas(array &$G, int $t): void {
    if ($G['phase'] === 'compte') {
        foreach ($G['j'] as $k => $j) if ($j['st'] === 'cache' && $j['spot'] === '' && (gh_auto($j, $t) && $t >= $j['envie'] || $t - $G['t0'] >= GH_COMPTE)) gh_place($G, $k);
        if ($t - $G['t0'] >= GH_COMPTE) { $G['phase'] = 'cherche'; $G['t0'] = $t; foreach ($G['j'] as &$j) { $j['entre'] = $t; $j['libre'] = $j['st'] === 'chercheur' ? $t + 800 : $t; $j['envie'] = $t + ($j['st'] === 'chercheur' ? 1500 : random_int(26000, 105000)); } unset($j); gh_ev($G, $t, 'cherche'); }
        return;
    }
    if ($G['phase'] === 'bilan') { if ($t - $G['t0'] >= GH_BILAN) { $G['tour']++; while (isset($G['ordre'][$G['tour']]) && (($k = gh_joueur($G, $G['ordre'][$G['tour']])) === null || (!$G['j'][$k]['bot'] && $G['j'][$k]['parti']))) $G['tour']++; if ($G['tour'] >= count($G['ordre'])) { $G['phase'] = 'fin'; $G['t0'] = $t; gh_ev($G, $t, 'fin'); } else gh_manche($G, $t); } return; }
    if ($t - $G['t0'] >= GH_CHERCHE) { gh_fin_manche($G, $t, true); return; }
    foreach ($G['j'] as $k => $_) {
        $j = $G['j'][$k]; if ($G['phase'] !== 'cherche') return;
        if ($j['st'] === 'cache' && $j['geste'] && $t >= $j['geste']['fin']) {
            $g = $j['geste']; $G['j'][$k]['geste'] = null;
            if ($g['k'] === 'change') { $G['j'][$k]['lieu'] = $g['lieu']; $G['j'][$k]['spot'] = $g['spot']; $G['j'][$k]['libre'] = $t + GH_CHANGE_REPOS; if (gh_vus($G, $g['lieu'])) gh_trouve($G, $k, null, $t, 'vu'); }
            else { $G['j'][$k]['lieu'] = $G['base']; if (gh_vus($G, $G['base'])) gh_trouve($G, $k, null, $t, 'vu'); else { $G['j'][$k]['st'] = 'sauve'; $G['j'][$k]['pts'] += 3; $G['j'][$k]['gain'] += 3; gh_ev($G, $t, 'sauve', $j['nom'], $G['base']); gh_fin_manche($G, $t); } }
            continue;
        }
        if (!gh_auto($j, $t) || $t < $j['envie']) continue;
        if ($j['st'] === 'cache' && !$j['geste']) {   // un robot caché : un coucou de temps en temps, ou la course au mur quand la voie est libre
            $G['j'][$k]['envie'] = $t + random_int(9000, 20000); $d = random_int(0, 99);
            if ($d < 18) gh_coucou($G, $k, $t); elseif ($d < 50 && !gh_vus($G, $G['base']) && !gh_vus($G, $j['lieu'])) gh_mur($G, $k, $t);
        } elseif ($j['st'] === 'chercheur' && $t >= $j['libre']) gh_robot_cherche($G, $k, $t);
    }
}
function gh_robot_cherche(array &$G, int $k, int $t): void {
    $j = $G['j'][$k]; $doux = gh_doux($G); $G['j'][$k]['envie'] = $t + random_int(3800, 5800) + ($doux ? 1800 : 0) + ($j['aide'] ? 4000 : 0);
    foreach ($G['j'] as $c) if (($c['geste']['k'] ?? '') === 'mur' && $j['lieu'] !== $G['base'] && random_int(0, 99) < ($doux ? 6 : 14)) { gh_va($G, $k, $G['base'], $t); return; }
    $reste = array_values(array_filter(gh_spots($j['lieu']), fn($s) => !in_array($j['lieu'] . ':' . $s, $j['faits'], true)));
    if ($reste && random_int(0, 99) < 82) { gh_cherche($G, $k, gh_hasard($reste), $t); return; }
    $autres = array_values(array_filter($G['lieux'], fn($l) => $l !== $j['lieu'])); $neufs = array_values(array_filter($autres, fn($l) => array_filter(gh_spots($l), fn($s) => !in_array($l . ':' . $s, $j['faits'], true))));
    if (!$neufs) { $G['j'][$k]['faits'] = []; $neufs = $autres; } gh_va($G, $k, gh_hasard($neufs), $t);
}
function gh_sort(array &$G, string $id, int $t): void {
    $k = gh_joueur($G, $id); if ($k === null) return;
    if (in_array($G['phase'], ['salon', 'fin'], true)) { array_splice($G['j'], $k, 1); gh_robots($G, $t); } else { $G['j'][$k]['parti'] = true; $G['j'][$k]['envie'] = max($G['j'][$k]['envie'], $t + 1000); gh_ev($G, $t, 'parti', $G['j'][$k]['nom']); }
    if ($G['hote'] === $id) foreach ($G['j'] as $j) if (!$j['bot'] && !$j['parti']) { $G['hote'] = $j['id']; break; }
}
/* « ça gigote ! » : quand le chercheur reste dans un lieu, une cachette occupée bouge de temps en temps ; plus vite pour les petits */
function gh_delai(string $nom): int { return ['Amine' => 4000, 'Salma' => 8000, 'Essil' => 13000, 'Anis' => 17000, 'Imen' => 17000][$nom] ?? 9000; }
function gh_gigote(array $G, array $j, int $t): array { $d = gh_delai($j['nom']); $e = $t - $j['entre']; if ($e < $d || $e % $d > 1600) return []; $l = []; foreach ($G['j'] as $c) if ($c['st'] === 'cache' && $c['lieu'] === $j['lieu'] && $c['spot'] !== '') $l[] = $c['spot']; sort($l); return $l ? [$l[intdiv($e, $d) % count($l)]] : []; }
/* ce que CE joueur a le droit de voir */
function gh_vue(array $G, string $id, int $t): array {
    $k = gh_joueur($G, $id); $m = $G['j'][$k]; $tout = in_array($G['phase'], ['bilan', 'fin'], true); $J = [];
    foreach ($G['j'] as $j) {
        $moi = $j['id'] === $id; $o = ['id' => $j['id'], 'nom' => $j['nom'], 'perso' => $j['perso'], 'bot' => $j['bot'], 'absent' => !$j['bot'] && gh_auto($j, $t), 'pts' => $j['pts'], 'gain' => $j['gain'], 'st' => $j['st'], 'aide' => $j['aide'] ?? false];
        if ($moi || $tout || $j['st'] === 'chercheur' || $j['st'] === 'sauve') { $o['lieu'] = $j['lieu']; $o['spot'] = $j['spot']; }
        if (!$moi && $j['st'] === 'cache' && !$tout) { if ($G['phase'] === 'compte') $o['pret'] = $j['spot'] !== ''; if (($j['geste']['k'] ?? '') === 'mur') $o['mur'] = $j['geste']['fin'] - $t; }
        if ($moi) { $o['geste'] = $j['geste'] ? ['k' => $j['geste']['k'], 'lieu' => $j['geste']['lieu'], 'spot' => $j['geste']['spot'], 'reste' => max(0, $j['geste']['fin'] - $t)] : null; $o['libre'] = max(0, $j['libre'] - $t); $o['coucou'] = max(0, $j['coucou'] - $t); }
        $J[] = $o;
    }
    $ch = $m['st'] === 'chercheur'; $ev = [];
    foreach ($G['ev'] as $e) { if ($t - $e['t'] > 8000) continue; if ($e['k'] === 'coucou' && !$ch && $e['qui'] !== $m['nom']) $e['lieu'] = ''; $e['t'] = $t - $e['t']; $ev[] = $e; }
    $dur = ['compte' => GH_COMPTE, 'cherche' => GH_CHERCHE, 'bilan' => GH_BILAN][$G['phase']] ?? 0;
    return ['code' => $G['code'], 'phase' => $G['phase'], 'reste' => $dur ? max(0, $dur - ($t - $G['t0'])) : 0, 'duree' => $dur, 'mur' => max(0, GH_MUR_DES - ($t - $G['t0'])), 'hote' => $G['hote'] === $id, 'moi' => $id, 'quartier' => $G['quartier'], 'robots' => $G['robots'], 'lieux' => $G['lieux'], 'base' => $G['base'], 'tour' => $G['tour'] + 1, 'tours' => count($G['ordre']), 'j' => $J, 'ev' => $ev, 'gigote' => $ch && $G['phase'] === 'cherche' ? gh_gigote($G, $m, $t) : []];
}
