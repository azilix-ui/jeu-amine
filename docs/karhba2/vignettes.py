"""Karhba 2 : les vignettes des voitures (g_*) et les affiches (menu, rallye, couverture), photographiées dans le jeu lui-même.
php -S 127.0.0.1:8773 -t . puis : python3 docs/karhba2/vignettes.py [vignettes] [affiches]"""
import sys, os, io, base64
from PIL import Image
from playwright.sync_api import sync_playwright
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); O = os.path.join(R, 'jeux', 'karhba2', 'img'); quoi = sys.argv[1:] or ['vignettes', 'affiches']
COUL = dict(foulla='jaune', rih='rouge', jmal='vert', louage='blanc', jedda='turquoise', ramla='orange', barq='bleu', sqar='violet', taxi='jaune', taxibleu='blanc', camiouna='bleu', tuktuk='turquoise', nasr='rouge')
PEINT = ['rouge', 'bleu', 'jaune', 'vert', 'blanc', 'violet', 'orange', 'turquoise', 'rose', 'noir']; SEUL = os.environ.get('SEUL', '').split()
def img(u): return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_page(viewport={'width':1280, 'height':800}); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
    for r in ('**/fonts.g*', '**/api/*', '**/son.php*'): pg.route(r, lambda q: q.abort())
    pg.add_init_script("localStorage.setItem('famille-joueur',JSON.stringify('Anis'))"); pg.goto('http://127.0.0.1:8773/jeux/karhba-2.html'); pg.wait_for_function('window.__karhba&&__karhba.sv'); pg.evaluate("()=>{window.requestAnimationFrame=()=>0;__karhba2.REN.pr=1}"); pg.wait_for_timeout(1500)
    if 'vignettes' in quoi:
        for v, c in COUL.items():
            if not os.path.exists(os.path.join(R, 'jeux', 'karhba2', '3d', v.replace('taxibleu', 'louage') + '.glb')) or (SEUL and v not in SEUL): continue
            for q in ([c] if v in ('louage', 'taxi', 'taxibleu') else PEINT):
              u = pg.evaluate("""async([v,c,q0])=>{const e=__karhba2.REN;await e.montre(v,c);await new Promise(o=>setTimeout(o,q0));e.taille(960,540);e.r.setClearColor('#000',0);e.dernier='x';e.plG.rotation.y=2.35;e.SG.children.forEach(o=>{if(o.geometry&&o.geometry.type==='RingGeometry')o.visible=false;});e.camG.fov=30;e.camG.updateProjectionMatrix();e.camG.position.set(0,2.1,9.2);e.camG.lookAt(0,.78,0);e.r.render(e.SG,e.camG);return e.cv.toDataURL('image/png')}""", [v, q, 600 if q == PEINT[0] or v == 'louage' else 0])
              im = img(u); im = im.crop(im.getchannel('A').point(lambda x: 255 if x > 90 else 0).getbbox()); k = min(400 / im.width, 225 / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); f = Image.new('RGBA', (400, 225), (0, 0, 0, 0)); f.paste(im, ((400 - im.width) // 2, 225 - im.height)); f.save(os.path.join(O, f'g_{v}_{q}.webp'), quality=84, method=5)
              if q == c: f.save(os.path.join(O, f'g_{v}.webp'), quality=86, method=6)
            print(v)
    if 'affiches' in quoi:
        # des voitures qui arrivent vers nous, sur la corniche ; [modèle, couleur, x, z, angle]
        for nom, monde, L, cam, taille, dep, cia in (('menu', 2, [('rih', 'rouge', -1.6, -1, .16), ('foulla', 'jaune', 3.3, -7.5, -.1), ('louage', 'blanc', -5.2, -11, .1), ('jmal', 'vert', 1.6, -18, 0), ('jedda', 'turquoise', 6.6, -17, -.12)], (2.6, .95, 7.2, -.2, 1.35), (1600, 900), 330, float(os.environ.get('CIEL', '.5'))), ('rallye', 19, [('ramla', 'orange', -2.9, -2, .2), ('jmal', 'turquoise', 2.7, -3.5, -.16), ('sqar', 'violet', 5.9, -7, -.25), ('foulla', 'rose', .1, -9, 0), ('barq', 'bleu', -5.6, -8, .2)], (.8, 1.15, 7.4, .6, .9), (1500, 520), 30, 0)):
            L = [q for q in L if os.path.exists(os.path.join(R, 'jeux', 'karhba2', '3d', q[0] + '.glb'))]
            pg.evaluate("([m,v,c])=>{const K=__karhba;K.sv.voit=v;K.sv.coul=c;K.setChoix(m);K.depart();}", [monde, L[0][0], L[0][1]]); pg.wait_for_function('!__karhba.C.attend', timeout=60000)
            u = pg.evaluate("""async([L,cam,t,dep,cia])=>{const K=__karhba,e=__karhba2.REN,R=await import('/jeux/karhba/regles.js'),C=K.C;C.rivaux=[];for(const v of e.VR.values())v.g.visible=false;C.t=5;e.ciA=cia;C.moi.x=0;C.moi.d=dep*200;C.moi.v=9000;C.ciel=R.meteo(C);C.ciel.nuit=0;C.ciel.pluie=0;e.taille(t[0],t[1]);e.dessine(C,.016,{},true);
              const G=[];for(const q of L){const g=await e.auto(q[0],q[1]);g.position.set(q[2],0,q[3]);g.rotation.y=Math.PI+q[4];e.S.add(g);G.push(g);} e.VJ.g.visible=false;e.omb.c=0;for(const q of L)e.met(e.omb,q[2],.03,q[3],q[4],2.8,1,5.2);e.omb.o.count=e.omb.c;e.omb.o.instanceMatrix.needsUpdate=true;
              for(const q of L)for(let i=0;i<7;i++){const a=Math.random();e.part(e.pou,q[2]+(i%2?-1:1)*.9+(a-.5),.3+a*.5,q[3]-2.6-i*.7,0,0,0,1,1.7+a,.82,.74,.62,.3,1);} e.effets(C,.0001,0,{},0,C.c,0,9,0);
              e.sol.target.position.set(0,0,-6);e.sol.position.set(14,22,22);e.sol.shadow.camera.left=-16;e.sol.shadow.camera.right=16;e.sol.shadow.camera.updateProjectionMatrix();e.cam.fov=t[0]/t[1]>2?30:38;e.cam.updateProjectionMatrix();e.cam.position.set(cam[0],cam[1],cam[2]);e.cam.lookAt(cam[3],cam[4],-9);e.dome.position.copy(e.cam.position);e.r.render(e.S,e.cam);const u=e.cv.toDataURL('image/jpeg',.95);G.forEach(g=>e.S.remove(g));e.VJ.g.visible=true;return u}""", [L, cam, taille, dep, cia])
            im = img(u).convert('RGB'); im.save(os.path.join(O, nom + '.webp'), quality=84, method=6); print(nom)
            if nom == 'menu': w, h = im.size; im.resize((800, 450), Image.LANCZOS).save(os.path.join(O, 'couverture.webp'), quality=82, method=6)
            pg.evaluate("()=>__karhba.quitte()")
    b.close()
