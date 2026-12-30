"""Aucune lanterne ne doit être un piège : on renaît à chaque lanterne des 36 mondes, à 4 moments différents, et on ne bouge pas : il faut tenir 3 s.
python3 docs/jasmin2-corps/test-lanternes.py (avec « php -S 127.0.0.1:8773 -t . »)"""
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); q=b.new_page(viewport={'width':1180,'height':820}); err=[]; q.on('pageerror',lambda e:err.append(e.message))
    q.add_init_script("localStorage.setItem('famille-joueur',JSON.stringify('Anis'));")
    q.goto('http://127.0.0.1:8773/jeux/legende-du-jasmin-2.html'); q.wait_for_timeout(1200)
    r=q.evaluate("""()=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;const T=32,out=[];
    for(let n=1;n<=36;n++){const d0=newLevel(n);const L=d0.ents.filter(e=>e.t==='lamp').map(e=>[e.x,e.y]);
      L.forEach(l=>{let pire=9;for(let ph=0;ph<4;ph++){const d=newLevel(n);G0=d;d.hero.dead=true;for(let i=0;i<120*(20+ph*1.7);i++)step(1/120);d.check={x:l[0],y:l[1]};respawn();let t=0;for(;t<120*3;t++){step(1/120);if(d.hero.dead)break;}pire=Math.min(pire,t/120);}
        if(pire<2.9)out.push([n,l[0]/T|0,pire]);});}
    return out}""")
    print('meurt en moins de 3 s apres une lanterne (sans bouger) :',r); print(err); b.close()
