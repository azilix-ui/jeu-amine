<?php
// One private family room. All mutations are serialized and expire without a heartbeat.
require dirname(__DIR__).'/acces/garde.php';
ga_garde_api();
header('Cache-Control: private, no-store');
header('Content-Type: application/json; charset=utf-8');
function reply($data){echo json_encode($data,JSON_UNESCAPED_UNICODE);exit;}
if (!ga_peut_entrer() || (($coins=ga_coins())!==null && !ga_coin_page($coins,'/squad/index.html'))) {
 http_response_code(403);exit;
}
if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_X_SQUAD']??'')!=='team1'){http_response_code(405);exit;}
if(session_status()===PHP_SESSION_ACTIVE)session_write_close();
$d=json_decode(file_get_contents('php://input',false,null,0,16384),true);
$key=$d['key']??'';
if(!is_string($key)||!preg_match('/^[a-f0-9]{32}$/D',$key))reply(['error'=>'invalid']);
$key=hash('sha256',$key);
$action=$d['action']??'';
$dir=dirname(__DIR__,2).'/tounes-squad';
$file=$dir.'/team-v1.json';
$lock=fopen($dir.'/.team-v1.lock','c');
if(!$lock||!flock($lock,LOCK_EX)){http_response_code(503);exit;}
$r=is_file($file)?json_decode(file_get_contents($file),true):null;
$now=microtime(true);
foreach(($r['players']??[]) as $i=>$p)if($now-$p['seen']>18)unset($r['players'][$i]);
if(empty($r['players'])){
 if($action!=='join')reply(['error'=>'gone']);
 $r=['players'=>[],'advanced'=>!empty($d['advanced']),'phase'=>'wait','round'=>0,'world'=>max(0,min(5,(int)($d['world']??0))),'easy'=>!empty($d['easy']),'kills'=>0,'hp'=>9,'bots'=>[],'last'=>$now,'serial'=>0];
}
function player($i,$key,$now){
 return ['id'=>$i,'key'=>$key,'seen'=>$now,'x'=>[0,-3,3,-2,2][$i],'z'=>[13,8,8,11,11][$i],'yaw'=>[0,-.29,.29,-.15,.15][$i],'pitch'=>0,'weapon'=>0,'shots'=>0,'score'=>0,'paused'=>false,'fireAt'=>0];
}
$me=array_search($key,array_map(static function($p){return $p['key'];},$r['players']),true);
if($me===false){
 if($action!=='join')reply(['error'=>'gone']);
 $me=(int)($d['id']??-1);
 if(count($r['players'])>=3)reply(['error'=>'full']);
 if($me<0||$me>4||isset($r['players'][$me]))reply(['error'=>'taken','used'=>array_keys($r['players'])]);
 $r['players'][$me]=player($me,$key,$now);
}
$advanced=!empty($r['advanced']);
if($advanced){$r['world']=0;$r['easy']=false;}
$v=$d['voice']??'';
if(!is_string($v)||!preg_match('/^[0-9-]{3,24}$/D',$v))$v='';
if(($r['players'][$me]['voice']??'')!==$v){
 unset($r['mail'][$me]);
 foreach(array_keys($r['mail']??[]) as $i)unset($r['mail'][$i][$me]);
}
$r['players'][$me]['voice']=$v;
$r['players'][$me]['suit']=$advanced?max(0,min(2,(int)($d['suit']??0))):0;
$msg=$d['signal']??null;
if($v&&is_array($msg)){
 $to=$msg['to']??-1;
 if(is_int($to)&&$to!==$me&&isset($r['players'][$to])&&($r['players'][$to]['voice']??'')===($msg['target']??null)
 &&($msg['type']??'')===($me<$to?'offer':'answer')&&is_string($msg['sdp']??null)&&strlen($msg['sdp'])<11500){
  $r['mail'][$to][$me]=['from'=>$v,'target'=>$msg['target'],'sdp'=>$msg['sdp'],'type'=>$msg['type']];
 }
}
$lead=array_key_first($r['players']);
$r['players'][$me]['seen']=$now;
if($action==='leave')unset($r['players'][$me]);
if($action==='begin'&&$lead===$me&&count($r['players'])>=2&&$r['phase']!=='play'&&$r['round']===($d['round']??null)){
 if(!$advanced&&$r['phase']==='win')$r['world']=($r['world']+1)%6;
 $r['round']++;$r['phase']='play';$r['kills']=0;$r['hp']=9;$r['last']=$now;$r['safe']=$now+3;$r['bots']=[];
 foreach($r['players'] as $i=>$p)$r['players'][$i]=player($i,$p['key'],$p['seen'])+array_intersect_key($p,['voice'=>1,'suit'=>1]);
 foreach([[0,-1],[-3,-3],[3,1],[0,-5]] as $v)$r['bots'][]=['id'=>++$r['serial'],'x'=>$v[0],'z'=>$v[1],'stuck'=>0];
}
$blocks=[[[-6,4],[7,2],[-9,-7],[3,-9],[13,-12],[-14,12],[12,11],[-16,-1]],[[-8,3],[8,3],[6,-8],[-6,-8],[-12,10],[11,12],[15,-4],[-14,-9]],[[-8,0],[8,0],[-6,7],[6,7],[6,-7],[-6,-7],[-11,12],[11,-12]],[[-5,-4],[8,-9],[11,-9],[-8,-4],[-11,7],[6,6]],[[-6,5],[6,5],[-6,-4],[6,-4],[12,5],[-12,5],[12,-4],[-12,-4],[-6,-13],[6,-13]],[[-12,-11],[-9,-11],[5,-5],[-7,2],[-10,2],[9,9],[-6,12],[14,-7]]];
if($advanced)$blocks[0]=[[-15, -15], [-15, -12], [-15, -9], [-15, -3], [-15, 0], [-15, 3], [-15, 9], [-15, 12], [-15, 15], [-12, -15], [-12, -12], [-12, -9], [-12, -3], [-12, 0], [-12, 3], [-12, 9], [-12, 12], [-12, 15], [-6, -15], [-6, -12], [-6, -3], [-6, 0], [-6, 9], [-6, 12], [-6, 15], [6, -15], [6, -12], [6, -3], [6, 0], [6, 9], [6, 12], [6, 15], [12, -15], [12, -12], [12, -9], [12, -3], [12, 0], [12, 3], [12, 9], [12, 12], [12, 15], [15, -15], [15, -12], [15, -9], [15, -3], [15, 0], [15, 3], [15, 9], [15, 12], [15, 15]];
function clearAt($x,$z,$radius=.46){
 global $blocks,$r;
 if(max(abs($x),abs($z))>20.4-$radius)return false;
 foreach($blocks[$r['world']] as $a)if(abs($a[0]-$x)<1.53+$radius&&abs($a[1]-$z)<1.53+$radius)return false;
 return true;
}
function spawnBot(){
 global $r;
 $p=$r['players'][array_rand($r['players'])];
 for($k=0;$k<65;$k++){
  $a=$p['yaw']+(mt_rand(-100,100)/100)*($k<12?.95:3.14);
  $l=mt_rand(9,17);$x=$p['x']-sin($a)*$l;$z=$p['z']-cos($a)*$l;
  if(!clearAt($x,$z,.9))continue;
  foreach($r['players'] as $q)if(hypot($x-$q['x'],$z-$q['z'])<5)continue 2;
  foreach($r['bots'] as $b)if(hypot($x-$b['x'],$z-$b['z'])<2.2)continue 2;
  break;
 }
 if($k===65){$x=0;$z=0;}
 return ['id'=>++$r['serial'],'x'=>$x,'z'=>$z,'stuck'=>0];
}
if($r['phase']==='play'&&$r['players']){
 $dt=min(.4,max(0,$now-$r['last']));$r['last']=$now;
 if($action==='sync'&&$r['round']===($d['round']??null)){
  $p=$r['players'][$me];
  $x=(float)($d['x']??0);$z=(float)($d['z']??0);
  if(clearAt($x,$z,.39)){$p['x']=$x;$p['z']=$z;}
  $p['yaw']=fmod((float)($d['yaw']??0),2*M_PI);
  $p['pitch']=max(-1,min(1,(float)($d['pitch']??0)));
  $p['paused']=!empty($d['paused']);
  $p['weapon']=max(0,min($advanced?4:2,(int)($d['weapon']??0)));
  if($advanced&&isset($d['lob'][0],$d['lob'][1],$d['lob'][2])&&is_array($d['lob'])){
   $u=(int)$d['lob'][0];
   if($u>($p['lob'][0]??0)&&$u<=6){
    $p['lob']=[$u,max(-21,min(21,(float)$d['lob'][1])),max(-21,min(21,(float)$d['lob'][2])),$p['x'],$p['z']];
   }
  }
  if(!$p['paused']&&($d['shots']??0)>$p['shots']){
   $p['shots']=(int)$d['shots'];
   foreach(array_slice((array)($d['hits']??[]),0,4) as $hit){
    foreach($r['bots'] as $i=>$b){
     if($b['id']!==$hit)continue;
     $r['kills']++;$p['score']++;
     if($r['kills']<=14)$r['bots'][$i]=spawnBot();else unset($r['bots'][$i]);
     break;
    }
   }
   if($r['kills']>=18)$r['phase']='win';
  }
  $r['players'][$me]=$p;
 }
 foreach($r['bots'] as $i=>$b){
  $min=100;
  foreach($r['players'] as $q){
   if($q['paused']||$now-$q['seen']>4)continue;
   $dist=hypot($q['x']-$b['x'],$q['z']-$b['z']);
   if($dist<$min){$min=$dist;$target=$q;}
  }
  if($min===100)continue;
  if($advanced){
   $age=$now-($b['born']??=$now);
   $cycle=fmod($age+$b['id'],9);
   $b['motion']=$cycle>7?'flee':($cycle>3?'run':'walk');
   if($min<15&&$now>($b['next']??=$now+2.5+$i)){
    $b['next']=$now+4;
    $line=true;
    for($j=1;$j<36;$j++)if(!clearAt($b['x']+($target['x']-$b['x'])*$j/36,$b['z']+($target['z']-$b['z'])*$j/36,.02)){$line=false;break;}
    if($line){
     $b['beam']=[$target['x'],$target['z'],$now];
     if($now>$r['safe']&&mt_rand(0,2)!==0){
      $r['safe']=$now+2;
      if(--$r['hp']<=0){$r['phase']='lost';break;}
     }
    }
   }
   $r['bots'][$i]=$b;
  }
  if($min<1.6&&!$advanced){
   if(!$r['easy']&&$now>$r['safe']){
    $r['safe']=$now+1.35;
    $r['bots'][$i]=spawnBot();
    if(--$r['hp']<=0){$r['phase']='lost';break;}
   }
   continue;
  }
  $speed=$dt*($r['easy']?.96:1.55+$r['world']*.18)/max(.01,$min);
  if($advanced)$speed=$dt*($min<2||$cycle>7?-2:($cycle>3?2.45:.95))/max(.01,$min);
  $nx=$b['x']+($target['x']-$b['x'])*$speed;$nz=$b['z']+($target['z']-$b['z'])*$speed;
  if(clearAt($nx,$nz)){$b['x']=$nx;$b['z']=$nz;$b['stuck']=0;}
  else if(($b['stuck']+=$dt)>2)$b=spawnBot();
  $r['bots'][$i]=$b;
 }
}
foreach(array_keys($r['mail']??[]) as $i){
 if(!isset($r['players'][$i]))unset($r['mail'][$i]);
 else foreach(array_keys($r['mail'][$i]) as $j)if(!isset($r['players'][$j]))unset($r['mail'][$i][$j]);
}
$tmp=$file.'.new';
if(!file_put_contents($tmp,json_encode($r))||!rename($tmp,$file)){http_response_code(503);exit;}
if($v)foreach(($r['mail'][$me]??[]) as $i=>$m)if(($d['acks'][$i]??'')!==$m['from'])$r['signals'][$i]=$m;
unset($r['mail']);
$r['lead']=array_key_first($r['players']);
foreach($r['players'] as $i=>$p)unset($r['players'][$i]['key'],$r['players'][$i]['seen']);
$r['players']=array_values($r['players']);$r['bots']=(object)$r['bots'];reply($r);
