<?php
require dirname(__DIR__).'/acces/garde.php';
ga_garde_api();
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Content-Type: text/plain; charset=utf-8');
if (!ga_peut_entrer() || (($coins=ga_coins())!==null && !ga_coin_page($coins,'/squad/index.html'))) {
 http_response_code(403); exit;
}
if ($_SERVER['REQUEST_METHOD']!=='POST') {http_response_code(405);exit;}
$code=$_POST['code']??'';
if(!is_string($code)||!preg_match('/^[a-z0-9]{12,48}$/iD',trim($code))){http_response_code(422);exit;}
// Seul le code du jeu est transmis. Aucune session du site familial ne quitte le serveur.
$remote='https://upward-red-herring-94.hostingersite.com/';
$c=curl_init($remote);
curl_setopt_array($c,[
 CURLOPT_RETURNTRANSFER=>true, CURLOPT_FOLLOWLOCATION=>false,
 CURLOPT_CONNECTTIMEOUT=>6, CURLOPT_TIMEOUT=>18, CURLOPT_COOKIEFILE=>'',
 CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>http_build_query(['code'=>trim($code)]),
 CURLOPT_USERAGENT=>'TounesSquad/1.0', CURLOPT_ENCODING=>''
]);
$first=curl_exec($c);
$status=curl_getinfo($c,CURLINFO_RESPONSE_CODE);
if($status===200 && is_string($first) && strpos($first,'Code incorrect')!==false){http_response_code(422);exit;}
if($status!==303){http_response_code(502);exit;}
curl_setopt($c,CURLOPT_HTTPGET,true);
$html=curl_exec($c);
if(curl_getinfo($c,CURLINFO_RESPONSE_CODE)!==200 || !is_string($html) || strpos($html,'id="choices"')===false){http_response_code(502);exit;}
echo $html;
