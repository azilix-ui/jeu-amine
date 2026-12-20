<?php
require dirname(__DIR__).'/acces/garde.php';
ga_garde_api();
header('Cache-Control: no-store, private');
header('Content-Type: application/json; charset=utf-8');
function squad_stop($code){http_response_code($code);exit;}
if (!ga_peut_entrer() || (($coins=ga_coins())!==null && !ga_coin_page($coins,'/squad/index.html'))) squad_stop(403);
if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_X_SQUAD']??'')!=='profile1')squad_stop(405);
$q=ga_qui_actif()?ga_qui():null;
if(!$q||!ga_qui_famille($q['nom'])){echo '{"local":true}';exit;}
$id=array_search($q['nom'],['Amine','Essil','Salma','Anis','Imen'],true);
if($id===false)squad_stop(403);
$write=ga_qui_peut_ecrire($q['nom'])&&(empty($q['ctrl_par'])||!empty($q['ctrl_ecrit']));
$d=json_decode(file_get_contents('php://input',false,null,0,2048),true);
if(!is_array($d))squad_stop(400);
$dir=dirname(__DIR__,2).'/tounes-squad';
$file=$dir.'/profile-'.$id.'.json';
$handle=fopen($file.'.lock','c');
if(!$handle||!flock($handle,LOCK_EX))squad_stop(503);
$p=is_file($file)?json_decode(file_get_contents($file),true):['xp'=>0,'weapon'=>0,'suit'=>0,'hero'=>$id,'receipts'=>[]];
if(!isset($p['xp'],$p['receipts']))squad_stop(503);
if(isset($d['owner'])){
 if(!$write||$id!==$d['owner'])squad_stop(403);
 $key=$d['nonce']??'';
 if(!is_string($key)||!preg_match('/^[0-9a-f]{32}$/D',$key))squad_stop(400);
 foreach(['legacy'=>100000000,'earned'=>100000000,'seq'=>100000000,'weapon'=>4,'suit'=>2,'hero'=>4] as $k=>$max)
  if(!isset($d[$k])||!is_int($d[$k])||$d[$k]<0||$d[$k]>$max)squad_stop(400);
 $prev=$p['receipts'][$key]??[0,-1];
 if($d['seq']>$prev[1]){
  $p['xp']=max($p['xp'],$d['legacy'])+max(0,$d['earned']-$prev[0]);
  if(!empty($d['outfit'])){
   $p['suit']=$d['suit'];$p['hero']=$d['hero'];
   if([0,100,250,450,900][$d['weapon']]<=$p['xp'])$p['weapon']=$d['weapon'];
  }
  $p['receipts'][$key]=[max($d['earned'],$prev[0]),$d['seq']];
  $tmp=$file.'.new';
  if(!file_put_contents($tmp,json_encode($p))||!rename($tmp,$file))squad_stop(503);
 }
}
unset($p['receipts']);
echo json_encode($p+['id'=>$id,'write'=>$write]);
