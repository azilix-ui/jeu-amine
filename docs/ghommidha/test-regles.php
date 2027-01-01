<?php
/* Les règles de Ghommidha : php docs/ghommidha/test-regles.php
   1. des cas précis (cachette prise, vu, mur, coucou, points, départ d'un joueur) ; 2. des centaines de parties de robots jouées jusqu'au bout. */
declare(strict_types=1);
require __DIR__ . '/../../api/ghommidha_regles.php';
$ok = 0; $ko = 0; function v(bool $b, string $t): void { global $ok, $ko; if ($b) $ok++; else { $ko++; echo "RATÉ $t\n"; } }
function partie(array $noms, int $robots, string $q = 'houma', string $role = ''): array { $G = gh_neuve('ABCD', 'h0', 1000); foreach ($noms as $i => $n) gh_entre($G, "h$i", $n, strtolower($n), 1000); gh_regle($G, $q, $robots); $G['role'] = $role; return $G; }
function vivant(array &$G, int $t): void { foreach ($G['j'] as &$j) if (!$j['bot'] && !$j['parti']) $j['vu'] = $t; }
function chercheur(array $G): int { foreach ($G['j'] as $k => $j) if ($j['st'] === 'chercheur' && !($j['aide'] ?? false)) return $k; return -1; }

$L = gh_lieux(); foreach ($L['quartiers'] as $q => $Q) { $n = 0; foreach (array_merge([$Q['base']], $Q['l']) as $l) $n += count($L['lieux'][$l]); v($n >= 10, "$q : assez de cachettes ($n)"); }
$G = partie(['Salma'], 0); v(count($G['j']) === 2, 'seul : un robot vient toujours');
$G = partie(['Salma', 'Amine'], 0); v(count($G['j']) === 2, 'à deux, sans robot'); $G = partie(['Salma', 'Amine', 'Essil'], 5); v(count($G['j']) === 6, '6 au plus'); v(count(array_unique(array_column($G['j'], 'perso'))) === 6, 'un personnage chacun');
$G = partie(['Nour', 'Nour'], 2); v(count(array_unique(array_column($G['j'], 'nom'))) === 4, 'deux Nour : deux noms');
// une partie à deux, pas à pas
$G = partie(['Salma', 'Amine'], 0); $t = 2000; gh_lance($G, $t); $c = chercheur($G); $h = 1 - $c; v($G['phase'] === 'compte' && $G['ordre'] !== [] && count($G['ordre']) === 2, 'chacun cherche une fois');
v(gh_cherche($G, $c, 'jarre', $t) !== ['nom' => ''], 'on ne cherche pas pendant le compte'); $l = $G['lieux'][1]; $s = gh_spots($l);
v(gh_cache($G, $h, $l, 'nimporte', $t) !== '', 'cachette inconnue'); v(gh_cache($G, $h, $l, $s[0], $t) === '', 'cachette choisie'); v(gh_cache($G, $c, $l, $s[1], $t) !== '', 'le chercheur ne se cache pas');
$V = gh_vue($G, $G['j'][$c]['id'], $t); $x = json_encode($V); foreach ($V['j'] as $j) if ($j['id'] === $G['j'][$h]['id']) v(!isset($j['lieu']) && !isset($j['spot']), 'le chercheur ne sait pas où');
for (; $G['phase'] === 'compte'; $t += 500) { vivant($G, $t); gh_avance($G, $t); } v($G['phase'] === 'cherche', 'on cherche');
v(gh_mur($G, $h, $t) !== '', 'pas de mur tout de suite'); $t += 2000; vivant($G, $t); gh_avance($G, $t); v(gh_coucou($G, $h, $t) === '' && $G['j'][$h]['pts'] === 1, 'coucou : 1 point'); v(gh_coucou($G, $h, $t) !== '', 'pas deux coucous de suite');
$V = gh_vue($G, $G['j'][$c]['id'], $t); $e = array_values(array_filter($V['ev'], fn($e) => $e['k'] === 'coucou')); v(($e[0]['lieu'] ?? '') === $l, 'le chercheur entend d\'où vient le coucou');
$t += 21000; vivant($G, $t); gh_avance($G, $t); v(gh_va($G, $c, $l, $t) === '', 'il change de lieu'); v(is_string(gh_cherche($G, $c, $s[0], $t)), 'pas pendant la route'); $t += 1300; vivant($G, $t); gh_avance($G, $t);
$G2 = $G; v(gh_mur($G2, $h, $t) === '' && $G2['j'][$h]['st'] === 'chercheur' && $G2['phase'] === 'bilan', 'courir devant le chercheur : vu !');
$G3 = $G; v(gh_cherche($G3, $c, $s[1], $t) === ['nom' => ''], 'cachette vide'); v(gh_cherche($G, $c, $s[0], $t) === ['nom' => $G['j'][$h]['nom']], 'trouvé !'); v($G['phase'] === 'bilan' && $G['j'][$c]['gain'] === 4, 'tous trouvés : 2 + 2 points');
$t += GH_BILAN + 300; vivant($G, $t); gh_avance($G, $t); v($G['phase'] === 'compte' && chercheur($G) === $h, 'on échange les rôles');
// la course au mur
foreach ([true, false] as $garde) { $G = partie(['Salma', 'Amine'], 0); $t = 2000; gh_lance($G, $t); $c = chercheur($G); $h = 1 - $c; $l = $G['lieux'][1]; gh_cache($G, $h, $l, gh_spots($l)[0], $t); $t += GH_COMPTE + 500; vivant($G, $t); gh_avance($G, $t); if (!$garde) { $t += 1000; gh_avance($G, $t); gh_va($G, $c, $G['lieux'][2], $t); } $t += 21000; vivant($G, $t); gh_avance($G, $t); v(gh_mur($G, $h, $t) === '', 'il court'); $t += GH_COURSE + 500; vivant($G, $t); gh_avance($G, $t); v($G['j'][$h]['st'] === ($garde ? 'chercheur' : 'sauve'), $garde ? 'le mur est gardé : attrapé' : 'le mur est libre : sauvé'); if (!$garde) v($G['j'][$h]['gain'] === 3, 'sauvé : 3 points'); }
// quelqu'un s'en va : un robot joue à sa place
$G = partie(['Salma', 'Amine'], 2); $t = 2000; gh_lance($G, $t); gh_sort($G, 'h0', $t); v($G['hote'] === 'h1', 'l\'autre devient le chef'); for ($i = 0; $i < 4000 && $G['phase'] !== 'fin'; $i++) { $t += 500; foreach ($G['j'] as &$j) if ($j['id'] === 'h1') $j['vu'] = $t; unset($j); gh_avance($G, $t); } v($G['phase'] === 'fin', 'la partie va au bout sans lui');
// des parties entières de robots : tout finit, les points sont justes, les secrets sont gardés
$S = ['trouve' => 0, 'vu' => 0, 'sauve' => 0, 'gagne' => 0, 'caches' => 0]; $durees = [];
for ($n = 0; $n < 300; $n++) {
    mt_srand($n); $noms = array_slice(['Salma', 'Amine', 'Essil', 'Anis'], 0, 1 + $n % 4); $q = array_keys($L['quartiers'])[$n % count($L['quartiers'])]; $G = partie($noms, $n % 6, $q, ['', 'cherche', 'cache'][$n % 3]); $t = 5000; $e = gh_lance($G, $t); if ($e) { v(false, $e); continue; }
    foreach ($G['j'] as &$j) $j['parti'] = !$j['bot']; unset($j);   // tout le monde est joué par un robot
    $vus = []; $m0 = $t; $ph = 'compte';
    for ($i = 0; $i < 9000 && $G['phase'] !== 'fin'; $i++) {
        $t += 700; gh_avance($G, $t);
        foreach ($G['ev'] as $e) if (!isset($vus[$e['i']])) { $vus[$e['i']] = 1; if (isset($S[$e['k']])) $S[$e['k']]++; }
        if ($G['phase'] !== $ph) { if ($ph === 'cherche') $durees[] = ($t - $m0) / 1000; $ph = $G['phase']; $m0 = $t; if ($ph === 'bilan') foreach ($G['j'] as $j) { if ($j['st'] === 'gagne') $S['gagne']++; if ($j['st'] !== 'chercheur' || $j['aide']) $S['caches']++; } }
        if ($G['phase'] === 'cherche') { $P = []; foreach ($G['j'] as $j) if ($j['st'] === 'cache' && $j['spot'] !== '') $P[] = $j['lieu'] . $j['spot']; if (count($P) !== count(array_unique($P))) { v(false, 'deux dans la même cachette'); break; }
            foreach ($G['j'] as $j) if ($j['st'] === 'chercheur') foreach (gh_vue($G, $j['id'], $t)['j'] as $o) if ($o['st'] === 'cache' && isset($o['lieu'])) { v(false, 'secret donné'); break 3; } }
    }
    v($G['phase'] === 'fin', "partie $n finie");
}
printf("%d vérifications, %d ratées. Sur %d cachés : %d%% trouvés, %d%% vus en courant, %d%% sauvés au mur, %d%% jamais trouvés ; une recherche dure %d s en moyenne.\n", $ok + $ko, $ko, $S['caches'], round(100 * $S['trouve'] / $S['caches']), round(100 * $S['vu'] / $S['caches']), round(100 * $S['sauve'] / $S['caches']), round(100 * $S['gagne'] / $S['caches']), round(array_sum($durees) / count($durees)));
exit($ko ? 1 : 0);
