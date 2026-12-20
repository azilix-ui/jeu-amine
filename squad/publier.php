<?php
// The deployed game is data only. It is never executed as PHP.
$publicKey=<<<'KEY'
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAxUn+gy1aBY2UjNRFsGn5
Ky+igb8vD9Q1Sj6UJKwrOpEole/pEV1SlAiXMew+WOTb8Ogqq3rtPbBlbrRR5tqi
7bWFJCefwTCTa96ZfRPeezTLbu8uSUNheYU1/8g957EJ9P5LTwRaE049AiE/H9X2
HbwaeeRudVpa732hYaoM4/d7b33xK+CUwWYht/wuJA7G1+kaYLy03FmQ55XFrbwi
bqAteNyOiy+hl25Tyj4qc14HK7B3jqZ16Kebe6j35bKCqjL5wslxbN/DQq0FDbPb
+E8FcgqPxB4S0pNwM9iSRDJP7a2r2Umvq+eBqAkUI6MkGYOs9rePspo0krcbWfxb
LdfgGdQJtS6Z8qj1rb2Xlk3gWr76Uzz/ytnOaQ6r1vrLLfXRF+2yePy8IK5cdyzB
gysTATNAM62lYBMP5YCKpbxVI9/d+VOVuu1/qVvY4D1E7dxNh31g3Y6BCPITiEex
jhdrJN7IXbee6eXCqdGhCFz3omyPTZ1oNZAF4rYyCMILAgMBAAE=
-----END PUBLIC KEY-----
KEY;
$dir=dirname(__DIR__,2).'/tounes-squad';
$store=$dir.'/game.json';
$guard='';
$readVersion=static function()use($store,$guard){
 if(!is_file($store))return null;
 return json_decode(substr(file_get_contents($store),strlen($guard)),true);
};
if(isset($_GET['publish'])){
 header('Cache-Control: no-store');
 header('Content-Type: text/plain');
 $fail=static function($status){http_response_code($status);exit('Rejected');};
 if($_SERVER['REQUEST_METHOD']!=='POST')$fail(405);
 $sig=base64_decode($_SERVER['HTTP_X_SQUAD_SIGNATURE']??'',true);
 if(!$sig)$fail(403);
 $raw=file_get_contents('php://input',false,null,0,12000001);
 if(strlen($raw)>12000000)$fail(413);
 if(openssl_verify($raw,$sig,$publicKey,OPENSSL_ALGO_SHA256)!==1)$fail(403);
 $next=json_decode($raw,true);
 if(!is_int($next['run']??null)||!preg_match('/^[0-9a-f]{40}$/D',$next['commit']??'')||!is_string($next['html']??null))$fail(400);
 $html=base64_decode($next['html'],true);
 if(!$html||stripos($html,'<!DOCTYPE html>')===false||strpos($raw,'<')!==false)$fail(400);
 if(!is_dir($dir)&&!mkdir($dir,0700)&&!is_dir($dir))$fail(503);
 $lock=fopen($dir.'/.squad.lock','c');
 if(!$lock||!flock($lock,LOCK_EX))$fail(503);
 $previous=$readVersion();
 if(($previous['run']??0)>$next['run'])$fail(409);
 if(($previous['run']??0)===$next['run']&&$previous['commit']!==$next['commit'])$fail(409);
 $tmp=$dir.'/squad-'.bin2hex(random_bytes(12)).'.tmp';
 $payload=$guard.$raw;
 if(file_put_contents($tmp,$payload)!==strlen($payload)||!rename($tmp,$store)){
  @unlink($tmp);$fail(500);
 }
 echo $next['commit'];
 exit;
}
http_response_code(405);
