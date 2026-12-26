<?php
/*
 * Famille Missaoui — chaque page du site (.html, dossiers) et les photos de famille passent par ici (règles dans .htaccess).
 * Appareil de confiance (ou protection pas encore activée) : la page est servie telle quelle.
 * Sinon : direction la page « accès réservé » (acces/index.php), qui ramène ensuite à la page demandée.
 */
declare(strict_types=1);
require __DIR__ . '/garde.php';

$racine = realpath(ga_racine());
$chemin = rawurldecode((string)parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
if ($chemin === '' || substr($chemin, -1) === '/') $chemin .= 'index.html';
$fichier = realpath($racine . $chemin);
$ext = strtolower(pathinfo((string)$fichier, PATHINFO_EXTENSION));
$TYPES = ['html' => 'text/html; charset=utf-8', 'webp' => 'image/webp', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png'];
if (!$fichier || strpos($fichier, $racine . DIRECTORY_SEPARATOR) !== 0 || !is_file($fichier) || !isset($TYPES[$ext])) {
    http_response_code(404); header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><meta charset="utf-8"><title>Page introuvable</title><p style="font-family:sans-serif;padding:40px">Cette page n\'existe pas. <a href="/">Retour à l\'accueil</a></p>'; exit;
}
// les applis à installer (Tarsif le 25/12, Zarbia, Karhba 2 et le Jasmin 2 le 26/12) et la page du jeu dont elles suivent les droits
$APPLIS = ['/tarsif/index.html' => '/jeux/tarsif.html', '/zarbia/index.html' => '/jeux/zarbia.html', '/karhba-2/index.html' => '/jeux/karhba-2.html', '/jasmin-2/index.html' => '/jeux/legende-du-jasmin-2.html'];
$passe = null;
if (!ga_peut_entrer()) {
    // 21/11 : un ami invité à UN jeu (laissez-passer de partie) : sa page de jeu, et pour toute autre page, retour à son jeu
    $passe = ga_passe();
    if ($passe && $ext !== 'html') { http_response_code(403); exit; }   // les photos de famille : jamais
    if ($passe && $ext === 'html' && $chemin !== GA_PASSE_JEUX[$passe['jeu']][1]) { header('Cache-Control: no-store'); header('Location: ' . ga_passe_page($passe), true, 302); exit; }
}
if (!ga_peut_entrer() && !$passe) {
    ga_note_refus($chemin);
    if ($ext === 'html') ga_note_demande($chemin);
    header('Cache-Control: no-store');
    if ($ext === 'html') { header('Location: /acces/?suite=' . rawurlencode((string)($_SERVER['REQUEST_URI'] ?? '/')), true, 302); exit; }
    http_response_code(403); exit;
}
// 24/11 : un invité dont le lien n'ouvre que certains coins du site
$coins = $passe ? null : ga_coins();
if ($coins !== null) {
    if ($ext !== 'html') { http_response_code(403); exit; }   // les photos de famille : non
    $accueil = $chemin === '/index.html';
    $entrer = false; try { $entrer = $accueil && ga_qui_actif() && !ga_qui(); } catch (Throwable $e) {}   // les sessions : il choisit d'abord son prénom sur l'accueil
    if (!$entrer && !ga_coin_page($coins, $APPLIS[$chemin] ?? $chemin)) { require __DIR__ . '/coins.php'; ga_page_coins($coins, !$accueil); exit; }
}
header('Content-Type: ' . $TYPES[$ext]);
header('X-Content-Type-Options: nosniff');
header($ext === 'html' ? 'Cache-Control: private, no-cache, must-revalidate' : 'Cache-Control: private, max-age=86400');   // private : le CDN de Hostinger ne garde jamais une page pour tout le monde
if (ga_active()) header('X-Robots-Tag: noindex, nofollow');
// 25/12 : une application ($APPLIS) s'ouvre sans session (« Qui es-tu ? »), à la demande du papa : pas de FAMILLE_QUI, pas d'explorateur.js.
// La porte reste la même : appareils de confiance seulement. La page n'appelle aucune API de la famille.
$sansSession = isset($APPLIS[$chemin]);
if ($ext === 'html' && !$sansSession) {
    // le mode explorateur (14/11) : explorateur.js passe avant tous les autres scripts de la page
    $html = (string)file_get_contents($fichier);
    // 20/11 : la session de la personne (acces/session.php) est donnée à la page AVANT explorateur.js, sans requête en plus
    $qui = '';
    if ($passe) $qui = '<script>window.FAMILLE_QUI=' . json_encode(['actif' => true, 'nom' => $passe['nom'], 'role' => 'invite', 'av' => '', 'v' => 'p' . $passe['id'], 'passe' => ['jeu' => $passe['jeu'], 'fin' => (int)$passe['expire']]], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';</script>';
    else try { if (ga_qui_actif()) $qui = '<script>window.FAMILLE_QUI=' . json_encode(ga_qui_public(), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';</script>'; } catch (Throwable $e) {}
    // 26/11 : Mechmoum (/reseau/) a sa propre interface (pas d'étiquette Explorateur ni de salon par-dessus) ; la porte reste la même
    if (strpos($chemin, '/reseau/') !== 0) $html = preg_replace('/<head(\s[^>]*)?>/i', '$0' . str_replace('$', '\\$', $qui) . '<script src="/explorateur.js"></script>', $html, 1);
    header('Content-Length: ' . strlen($html));
    echo $html;
} else {
    header('Content-Length: ' . filesize($fichier));
    readfile($fichier);
}
// après la page : la sauvegarde de la semaine si elle est due (le visiteur n'attend pas)
if (function_exists('litespeed_finish_request')) litespeed_finish_request(); elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request(); else return;
ga_sauvegarde_si_due();
