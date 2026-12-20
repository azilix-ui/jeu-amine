<?php
require dirname(__DIR__).'/acces/garde.php';
ga_garde_api();
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Content-Type: text/plain; charset=utf-8');
if (!ga_peut_entrer() || (($coins=ga_coins())!==null && !ga_coin_page($coins,'/squad/index.html'))) {
 http_response_code(403); exit;
}

if ($_SERVER['REQUEST_METHOD']!=='GET') {http_response_code(405);exit;}
$path=dirname(__DIR__,2).'/tounes-squad/game.json';
$data=is_file($path)?json_decode(file_get_contents($path),true):null;
$html=base64_decode($data['html']??'',true);
if(!$html||strpos($html,'id="choices"')===false){http_response_code(503);exit;}
header('X-Squad-Version: '.$data['commit']);
echo $html;
