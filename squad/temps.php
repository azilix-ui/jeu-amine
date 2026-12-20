<?php
require dirname(__DIR__).'/acces/garde.php';
ga_garde_api();
header('Cache-Control: no-store, private');
header('Content-Type: application/javascript; charset=utf-8');
// Adapter en mémoire le contrôle familial à cette seule route, sans modifier famille.js.
$js=file_get_contents(dirname(__DIR__).'/famille.js');
$js=str_replace("var script = document.currentScript;", "var script = {src:new URL('/famille.js',location.origin).href};",$js,$base);
$js=str_replace('var JEUX = ', 'var JEUX = /^\\/squad(?:\\/index\\.html|\\/)?$/.test(location.pathname) ? /^\\/squad(?:\\/index\\.html|\\/)?$/ : ',$js,$count);
if($base!==1 || $count!==1){http_response_code(503);exit;}
echo $js;
