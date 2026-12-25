<?php
declare(strict_types=1);
header('Cache-Control: private, no-store, no-transform');
header('X-Content-Type-Options: nosniff');
header('Cross-Origin-Resource-Policy: same-origin');
header('X-Robots-Tag: noindex, nofollow');
require dirname(__DIR__).'/acces/garde.php';
ga_garde_api();
if (!ga_peut_entrer() || (($coins=ga_coins())!==null && !ga_coin_page($coins,'/dessinanime/index.html'))) {
 http_response_code(403); exit;
}
if(session_status()===PHP_SESSION_ACTIVE)session_write_close();
if(!in_array($_SERVER['REQUEST_METHOD'],['HEAD','GET'],true)){http_response_code(405);exit;}
$name=$_GET['f']??'';
if(!is_string($name)||!in_array($name,['famille.jpg','generique.mp4','ep1-Derja.mp4','ep1-Francais.mp4','ep2-Derja.mp4','ep2-Francais.mp4','ep3s1.mp4','ep1-fond.m4a','ep1-voix.m4a','ep2-fond.m4a','ep2-voix.m4a','ep3s1-fond.m4a','ep3.mp4','ep4.mp4','ep5.mp4','ep3-fond.m4a','ep4-fond.m4a','ep5-fond.m4a'],true)){http_response_code(404);exit;}
$path=dirname(__DIR__,2).'/cinema-jasmin/'.$name;
if(!is_file($path)){http_response_code(404);exit;}
$size=filesize($path);
$from=0;$to=$size-1;
if(isset($_SERVER['HTTP_RANGE'])){
 if(!preg_match('/^bytes=(\d*)-(\d*)$/D',trim($_SERVER['HTTP_RANGE']),$r)||($r[1]===''&&$r[2]==='')){http_response_code(416);header("Content-Range: bytes */$size");exit;}
 if($r[1]==='')$from=max(0,$size-(int)$r[2]);
 else{$from=(int)$r[1];if($r[2]!=='')$to=min($to,(int)$r[2]);}
 if($from>$to){http_response_code(416);header("Content-Range: bytes */$size");exit;}
 http_response_code(206);header("Content-Range: bytes $from-$to/$size");
}
$left=$to-$from+1;
header('Content-Type: '.($name==='famille.jpg'?'image/jpeg':(str_ends_with($name,'.m4a')?'audio/mp4':'video/mp4')));
header('Accept-Ranges: bytes');header('Content-Length: '.$left);
if($_SERVER['REQUEST_METHOD']==='HEAD')exit;
while(ob_get_level()>0)ob_end_clean();
$fp=fopen($path,'rb');fseek($fp,$from);
while($left>0&&!feof($fp)&&!connection_aborted()){
 $data=fread($fp,min(262144,$left));if($data===false||$data==='')break;
 echo $data;$left-=strlen($data);flush();
}
fclose($fp);
