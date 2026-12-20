// Only the family page knows the account and owns the retry queue.
function squadProfile(frame,nonce){
 let profile,earned=0,seq=0,busy=false,retry,dirty=null
 const prefix='ts-profile-1:'
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
 const legacy=read('ts-XP-1',[]),guest=read('ts-squad-local',[])
 function tell(status,extra={}){
  frame.contentWindow.postMessage({type:'ts-profile',status,...extra},'*')
 }
 async function request(data){
  const res=await fetch('./profil.php',{method:'POST',headers:{'X-Squad':'profile1','Content-Type':'application/json'},cache:'no-store',redirect:'error',keepalive:true,signal:AbortSignal.timeout?.(8000),body:JSON.stringify(data)})
  if(!res.ok)throw Error()
  return res.json()
 }
 function remember(data){
  try{localStorage.setItem(prefix+data.nonce,JSON.stringify(data))}catch{}
 }
 function forget(data){
  const k=prefix+data.nonce
  try{if(read(k,{seq:-1}).seq===data.seq)localStorage.removeItem(k)}catch{}
 }
 async function flush(){
  if(!dirty||busy)return
  const msg=dirty
  busy=true
  try{
   const p=await request(msg)
   if(p.id!==profile.id)throw Error()
   forget(msg)
   if(dirty===msg){
    dirty=null
    tell('Sauvegardé',{xp:p.xp})
   }
  }catch{
   tell('En attente de connexion')
   clearTimeout(retry);retry=setTimeout(flush,4500)
  }finally{busy=false;if(dirty&&dirty!==msg)flush()}
 }
 async function load(){
  try{
   let p=await request({})
   if(p.local){
    profile=p
    tell('Sur cet appareil',{local:true,values:guest})
    return
   }
   if(p.write){
    let keys=[]
    try{keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix))}catch{}
    for(const k of keys){
     const old=read(k,null)
     if(old?.owner!==p.id)continue
     p=await request(old)
     if(p.id!==old.owner)throw Error()
     forget(old)
    }
   }
   profile=p
   const previous=Math.max(0,Number(legacy[p.id])||0)
   if(p.write&&previous>p.xp){
    dirty={owner:p.id,legacy:previous,earned,nonce,seq:++seq,suit:p.suit,hero:p.hero,weapon:p.weapon,outfit:false}
    p.xp=previous;remember(dirty)
   }
   tell(p.write?(dirty?'Synchronisation…':'Sauvegarde en ligne'):'Lecture seule',{profile:p})
   if(dirty)flush()
  }catch{
   tell('Connexion au profil…')
   setTimeout(load,4500)
  }
 }
 window.addEventListener('message',e=>{
  if(e.source!==frame.contentWindow)return
  const d=e.data
  if(d?.type==='ts-load'){load();return}
  if(d?.type!=='ts-save'||!profile)return
  if(profile.local){
   if(Number.isInteger(d.hero)&&d.hero>=0&&d.hero<5){
    guest[d.hero]=Math.max(guest[d.hero]||0,d.xp)
    try{localStorage.setItem('ts-squad-local',JSON.stringify(guest))}catch{}
   }
   return
  }
  if(!profile.write)return
  earned+=d.gain
  dirty={owner:profile.id,nonce,seq:++seq,earned,legacy:profile.xp,weapon:d.weapon,suit:d.suit,hero:d.hero,outfit:true}
  remember(dirty);tell('Synchronisation…');flush()
 })
 window.addEventListener('online',flush)
 window.addEventListener('pagehide',()=>{if(dirty)request(dirty).catch(()=>{})})
}
