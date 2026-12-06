<?php
/*
 * Fawanis : les mêmes règles que jeux/fawanis/regles.js, en PHP (le serveur est l'arbitre).
 * Toute modification doit être faite des deux côtés : docs/fawanis/croise.mjs compare les deux.
 */
declare(strict_types=1);

const FW_W = 1600, FW_H = 1000, FW_R = 22, FW_VITESSE = 230, FW_VUE = 360;
const FW_PORTEE = 80, FW_PORTEE_FARCE = 90, FW_PORTEE_SIGNAL = 110, FW_PORTEE_CLOCHE = 110;
const FW_DUREE = 360, FW_FARCE_DEBUT = 30, FW_FARCE_DELAI = 45, FW_PANNE_DELAI = 60, FW_PANNE_DUREE = 25;
const FW_REUNION_DELAI = 30, FW_REUNIONS_MAX = 3, FW_DISCUSSION = 20, FW_VOTE = 15, FW_RESULTAT = 6;
const FW_DECONNEXION = 60, FW_JOUEURS_MIN = 4, FW_JOUEURS_MAX = 8;
const FW_ORDRE_LIEUX = ['place', 'four', 'toits', 'atelier', 'fontaine', 'jardin'];
const FW_PANNE = ['x' => 800, 'y' => 500];
const FW_CLOCHE = ['x' => 800, 'y' => 800];
const FW_DEPART = ['x' => 800, 'y' => 780];
const FW_NOMS = ['Essil', 'Salma', 'Amine', 'Anis', 'Imen', 'Nour', 'Yasmine', 'Farès', 'Sami', 'Lina', 'Youssef', 'Meriem'];
const FW_MOTIFS = ['rayures', 'points', 'zigzag', 'vagues', 'etoiles', 'chevrons', 'cercles', 'carres'];
const FW_NB_MESSAGES = 8;   // MESSAGES de regles.js
const FW_MSG_PARAMS = [['lieu'], ['joueur', 'lieu'], [], ['joueur'], ['joueur'], [], [], []];

function fw_lieux(): array {
    return ['toits' => [80, 110, 340, 240], 'atelier' => [630, 110, 340, 240], 'fontaine' => [1180, 110, 340, 240],
        'four' => [80, 660, 340, 240], 'place' => [630, 660, 340, 240], 'jardin' => [1180, 660, 340, 240]];
}
function fw_zones(): array {
    static $z = null; if ($z !== null) return $z;
    $z = []; $L = fw_lieux(); foreach (FW_ORDRE_LIEUX as $k) $z[] = $L[$k];
    foreach ([[212, 24, 76, 140], [212, 24, 588, 76], [724, 24, 76, 140], [920, 200, 310, 76], [1312, 300, 76, 410], [920, 742, 310, 76],
        [370, 742, 310, 76], [212, 300, 76, 410], [762, 300, 76, 410], [212, 462, 1176, 76], [340, 206, 370, 64]] as $r) $z[] = $r;
    return $z;
}
function fw_postes(): array {
    static $p = null; if ($p !== null) return $p;
    $T = ['toits' => ['carreaux', 'lanterne', 'lanterne'], 'atelier' => ['carreaux', 'carreaux', 'lanterne'], 'fontaine' => ['fontaine', 'fontaine', 'carreaux'],
        'four' => ['lanterne', 'carreaux', 'lanterne'], 'place' => ['lanterne', 'carreaux', 'fontaine'], 'jardin' => ['fontaine', 'lanterne', 'fontaine']];
    $pl = [[60, 60], [280, 60], [270, 190]]; $L = fw_lieux(); $p = [];
    foreach (FW_ORDRE_LIEUX as $k) foreach ($T[$k] as $i => $type) $p[$k . ($i + 1)] = ['id' => $k . ($i + 1), 'lieu' => $k, 'type' => $type, 'x' => $L[$k][0] + $pl[$i][0], 'y' => $L[$k][1] + $pl[$i][1]];
    return $p;
}

// ---------- hasard ----------
function fw_hache(string $txt): int {
    $h = 7; $u = mb_convert_encoding($txt, 'UTF-16BE', 'UTF-8'); $n = strlen($u);
    for ($i = 0; $i + 1 < $n; $i += 2) $h = ($h * 31 + ((ord($u[$i]) << 8) | ord($u[$i + 1]))) % 2147483647;
    return $h ?: 1;
}
function fw_alea(int $graine): Closure { $s = $graine % 2147483647; if ($s <= 0) $s += 2147483646; return function () use (&$s): int { $s = ($s * 48271) % 2147483647; return $s; }; }

// ---------- déplacements ----------
function fw_libre(float $x, float $y): bool {
    foreach (fw_zones() as [$zx, $zy, $zw, $zh]) if ($x >= $zx + FW_R && $x <= $zx + $zw - FW_R && $y >= $zy + FW_R && $y <= $zy + $zh - FW_R) return true;
    return false;
}
function fw_rond(float $v): float { return floor($v * 100 + 0.5) / 100; }
function fw_deplace(float $x, float $y, float $dx, float $dy, float $dt): array {
    $n = sqrt($dx * $dx + $dy * $dy); if (!($n > 0.05) || !($dt > 0)) return [$x, $y];
    if ($n > 1) { $dx /= $n; $dy /= $n; $n = 1.0; }
    $d = min($dt, 2.0); $total = FW_VITESSE * $d * $n;
    $pas = (int)ceil($total / 6); $sx = $dx * FW_VITESSE * $d / $pas; $sy = $dy * FW_VITESSE * $d / $pas;
    for ($i = 0; $i < $pas; $i++) {
        if (fw_libre($x + $sx, $y + $sy)) { $x += $sx; $y += $sy; }
        elseif (fw_libre($x + $sx, $y)) $x += $sx;
        elseif (fw_libre($x, $y + $sy)) $y += $sy;
        else {
            $ax = abs($sx) >= abs($sy);
            foreach ([3, -3, 6, -6] as $e) {
                if ($ax && fw_libre($x + $sx, $y + $e)) { $x += $sx; $y += $e; break; }
                if (!$ax && fw_libre($x + $e, $y + $sy)) { $x += $e; $y += $sy; break; }
            }
        }
    }
    return [fw_rond($x), fw_rond($y)];
}
function fw_distance(array $a, array $b): float { return sqrt(($a['x'] - $b['x']) ** 2 + ($a['y'] - $b['y']) ** 2); }
function fw_lieu_de(float $x, float $y): ?string { $L = fw_lieux(); foreach (FW_ORDRE_LIEUX as $k) { [$lx, $ly, $lw, $lh] = $L[$k]; if ($x >= $lx && $x <= $lx + $lw && $y >= $ly && $y <= $ly + $lh) return $k; } return null; }

// ---------- petits jeux ----------
function fw_defi(string $type, int $graine): array {
    $r = fw_alea($graine);
    if ($type === 'carreaux') {
        $k = 3 + $r() % 3; $idx = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        for ($i = 8; $i > 0; $i--) { $j = $r() % ($i + 1); $t = $idx[$i]; $idx[$i] = $idx[$j]; $idx[$j] = $t; }
        $m = array_fill(0, 9, '0'); for ($i = 0; $i < $k; $i++) $m[$idx[$i]] = '1';
        return ['type' => $type, 'but' => implode('', $m)];
    }
    if ($type === 'lanterne') { $but = $r() % 9; return ['type' => $type, 'but' => $but, 'depart' => ($but + 3 + $r() % 3) % 9]; }
    $v = [$r() % 4, $r() % 4, $r() % 4, $r() % 4]; if ($v[0] + $v[1] + $v[2] + $v[3] < 3) $v[$r() % 4] = 3;
    return ['type' => 'fontaine', 'but' => implode('', $v)];
}
function fw_verifie(string $type, int $graine, $rep): bool { $d = fw_defi($type, $graine); return (string)$rep === (string)$d['but']; }
function fw_graine_poste(string $graine, string $id): int { return fw_hache($graine . ':' . $id); }

// ---------- tâches ----------
function fw_distribue(array $gardiens, string $graine): array {
    $P = fw_postes(); $r = fw_alea(fw_hache('taches:' . $graine)); $ids = array_keys($P);
    for ($i = count($ids) - 1; $i > 0; $i--) { $j = $r() % ($i + 1); $t = $ids[$i]; $ids[$i] = $ids[$j]; $ids[$j] = $t; }
    $pris = []; $out = [];
    foreach ($gardiens as $g) {
        $out[$g] = [];
        foreach ($ids as $id) {
            if (isset($pris[$id])) continue;
            if ($out[$g] && $P[$out[$g][0]]['lieu'] === $P[$id]['lieu']) continue;
            $out[$g][] = $id; $pris[$id] = 1; if (count($out[$g]) === 2) break;
        }
    }
    return $out;
}
function fw_factices(string $graine): array {
    $P = array_values(fw_postes()); $r = fw_alea(fw_hache('farce:' . $graine)); $n = count($P);
    $a = $r() % $n; $b = $r() % $n; if ($P[$b]['lieu'] === $P[$a]['lieu']) $b = ($b + 3) % $n;
    return [$P[$a]['id'], $P[$b]['id']];
}
function fw_redistribue(array $taches, array $faites, array $sortants, array $actifs): array {
    $out = $taches; $reste = [];
    foreach ($sortants as $s) { foreach ($out[$s] ?? [] as $id) if (empty($faites[$id])) $reste[] = $id; $out[$s] = []; }
    if (!$actifs) return $out;
    foreach ($reste as $id) {
        $mieux = null; $n = 1e9;
        foreach ($actifs as $a) { $k = count(array_filter($out[$a] ?? [], fn($t) => empty($faites[$t]))); if ($k < $n) { $n = $k; $mieux = $a; } }
        $out[$mieux][] = $id;
    }
    return $out;
}

// ---------- vote ----------
function fw_resultat_vote(array $votes): array {
    $c = []; $passer = 0;
    foreach ($votes as $v) { if ($v === 'passer') $passer++; else $c[$v] = ($c[$v] ?? 0) + 1; }
    $max = 0; $qui = null; $egal = false; $cles = array_map('strval', array_keys($c)); sort($cles, SORT_STRING);
    foreach ($cles as $k) { if ($c[$k] > $max) { $max = $c[$k]; $qui = $k; $egal = false; } elseif ($c[$k] === $max) $egal = true; }
    $sort = ($qui !== null && !$egal && $max > $passer) ? $qui : null;
    return ['sort' => $sort, 'compte' => $c, 'passer' => $passer];
}

// ---------- fin ----------
function fw_fin(array $e): ?string {
    if (!empty($e['farceurSorti'])) return 'gardiens-vote';
    if ($e['faites'] >= $e['objectif']) return 'gardiens-taches';
    if ($e['gardiensActifs'] <= 1) return 'farceur-nombre';
    if ($e['actif'] >= FW_DUREE) return 'farceur-temps';
    return null;
}
