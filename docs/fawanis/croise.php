<?php
// Lit des cas (JSON) sur l'entrée, calcule avec api/fawanis_regles.php, rend les résultats (JSON). Utilisé par croise.mjs.
require __DIR__ . '/../../api/fawanis_regles.php';
$cas = json_decode(stream_get_contents(STDIN), true); $out = [];
foreach ($cas as $c) {
    switch ($c['f']) {
        case 'hache': $out[] = fw_hache($c['a']); break;
        case 'deplace': $out[] = fw_deplace((float)$c['a'][0], (float)$c['a'][1], (float)$c['a'][2], (float)$c['a'][3], (float)$c['a'][4]); break;
        case 'defi': $out[] = fw_defi($c['a'][0], $c['a'][1]); break;
        case 'distribue': $out[] = fw_distribue($c['a'][0], $c['a'][1]); break;
        case 'factices': $out[] = fw_factices($c['a']); break;
        case 'redistribue': $out[] = fw_redistribue($c['a'][0], $c['a'][1], $c['a'][2], $c['a'][3]); break;
        case 'vote': $r = fw_resultat_vote($c['a']); $out[] = ['sort' => $r['sort'], 'passer' => $r['passer']]; break;
        case 'fin': $out[] = fw_fin($c['a']); break;
        case 'libre': $out[] = fw_libre((float)$c['a'][0], (float)$c['a'][1]); break;
    }
}
echo json_encode($out);
