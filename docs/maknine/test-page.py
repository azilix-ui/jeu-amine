# Maknine dans la page (python3 -m http.server 8792 à la racine du dépôt) : portrait et paysage, geste tactile, annulation,
# rotation, boutons, victoire du niveau 1, déblocage, rechargement, pas d'erreur ni de débordement horizontal.
import asyncio, json
from playwright.async_api import async_playwright
B = 'http://127.0.0.1:8792/jeux/maknine.html'
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for nom, vp in [('paysage', {'width': 1180, 'height': 820}), ('portrait', {'width': 820, 'height': 1180})]:
            c = await b.new_context(viewport=vp, has_touch=True)
            await c.route('**/fonts.g*/**', lambda r: r.abort())
            await c.add_init_script("localStorage.setItem('famille-joueur', JSON.stringify('Salma'))")
            pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(B); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'cap/mak_acc_{nom}.png')
            await pg.click('#bJouer'); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'cap/mak_carte_{nom}.png')
            await pg.click('.niv >> nth=0'); await pg.wait_for_timeout(800)
            # le geste : où est l'oiseau à l'écran ?
            pos = await pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect(), G=__maknine.G; const s=r.width/ (document.getElementById('cv').width/ (window.devicePixelRatio||1)); return null})()")
            o = await pg.evaluate("""(()=>{ const cv=document.getElementById('cv'), r=cv.getBoundingClientRect(), R=__maknine.R;
              for (let x=r.left; x<r.right; x+=2) { const p=__maknine.versMonde(x, r.top+r.height/2); if (p.x>=R.REPOS.x) { for (let y=r.top; y<r.bottom; y+=2){ const q=__maknine.versMonde(x,y); if(q.y>=R.REPOS.y) return [x,y]; } } } })()""")
            print(nom, 'oiseau à', o)
            # 1. un petit geste : annulé, rien n'est consommé
            await pg.mouse.move(o[0], o[1]); await pg.mouse.down(); await pg.mouse.move(o[0] - 5, o[1] + 3, steps=3); await pg.mouse.up(); await pg.wait_for_timeout(200)
            u = await pg.evaluate("__maknine.G.m.utilises"); print(nom, 'après un petit geste :', u); assert u == 0
            # 2. un geste interrompu (pointercancel) : rien n'est consommé
            await pg.evaluate(f"""(()=>{{ const cv=document.getElementById('cv'); const e=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{{pointerId:7,clientX:x,clientY:y,bubbles:true,pointerType:'touch'}}));
               e('pointerdown',{o[0]},{o[1]}); e('pointermove',{o[0]-80},{o[1]+50}); e('pointercancel',{o[0]-80},{o[1]+50}); }})()""")
            await pg.wait_for_timeout(200); u = await pg.evaluate("[__maknine.G.m.utilises, !!__maknine.G.geste]"); print(nom, 'après pointercancel :', u); assert u == [0, False]
            # 3. la rotation pendant le geste annule aussi
            await pg.evaluate(f"""(()=>{{ const cv=document.getElementById('cv'); cv.dispatchEvent(new PointerEvent('pointerdown',{{pointerId:8,clientX:{o[0]},clientY:{o[1]},bubbles:true,pointerType:'touch'}})); dispatchEvent(new Event('orientationchange')); }})()""")
            u = await pg.evaluate("[__maknine.G.m.utilises, !!__maknine.G.geste]"); print(nom, 'après rotation :', u); assert u == [0, False]
            # 4. le vrai geste au doigt (souris tactile) : tirer vers l'arrière, à plat → tir du niveau 1
            ref = await pg.evaluate("__maknine.NIVEAUX[0].ref[0]")
            tr = await pg.evaluate(f"(()=>{{ const t=__maknine.R.tractionDepuisTir({json.dumps(ref)}); return [t.dx, t.dy]; }})()")
            sc = await pg.evaluate("(()=>{ const cv=document.getElementById('cv'); const a=__maknine.versMonde(0,0), b=__maknine.versMonde(100,0); return 100/(b.x-a.x); })()")
            await pg.mouse.move(o[0], o[1]); await pg.mouse.down()
            await pg.mouse.move(o[0] + tr[0] * sc / 0.7, o[1] + tr[1] * sc / 0.7, steps=8)
            vis = await pg.evaluate("[__maknine.G.vise, __maknine.G.pts.length]"); print(nom, 'visée pendant le geste', vis)
            await pg.screenshot(path=f'cap/mak_vise_{nom}.png')
            await pg.mouse.up(); await pg.wait_for_timeout(300)
            u = await pg.evaluate("[__maknine.G.m.utilises, __maknine.G.m.etat]"); print(nom, 'après le tir :', u); assert u[0] == 1
            await pg.wait_for_timeout(500); await pg.screenshot(path=f'cap/mak_vol_{nom}.png')
            for k in range(40):
                await pg.wait_for_timeout(300)
                if await pg.evaluate("document.getElementById('vFin').classList.contains('on')"): break
            f = await pg.evaluate("[document.getElementById('finTitre').textContent, document.getElementById('finEt').innerText, __maknine.G.m.etat, __maknine.G.m.utilises]"); print(nom, 'fin', f)
            await pg.screenshot(path=f'cap/mak_fin_{nom}.png')
            if f[2] != 'gagne':
                # le doigt n'a pas visé exactement le tir de référence : on finit le niveau avec les boutons (tir de référence)
                print(nom, '(le geste n\'a pas gagné, on rejoue avec les boutons)')
                await pg.click('#bRefaire' if f[2] == 'perdu' else '#bRejoue'); await pg.wait_for_timeout(400)
            else:
                await pg.click('#bRefaire'); await pg.wait_for_timeout(400)
            # 5. les boutons : régler l'angle et la puissance jusqu'au tir de référence, puis Lancer
            g = await pg.evaluate("__maknine.G.vise")
            while abs(g['angle'] - ref['angle']) > 0.5:
                await pg.click('#angP' if g['angle'] < ref['angle'] else '#angM'); g = await pg.evaluate("__maknine.G.vise")
            while abs(g['puissance'] - ref['puissance']) > 0.01:
                await pg.click('#puiP' if g['puissance'] < ref['puissance'] else '#puiM'); g = await pg.evaluate("__maknine.G.vise")
            print(nom, 'boutons →', g); await pg.click('#bFeu')
            for k in range(50):
                await pg.wait_for_timeout(300)
                if await pg.evaluate("document.getElementById('vFin').classList.contains('on')"): break
            f = await pg.evaluate("[document.getElementById('finTitre').textContent, document.getElementById('finEt').innerText, __maknine.G.m.etat]"); print(nom, 'fin (boutons)', f); assert f[2] == 'gagne'
            # 6. le niveau 2 est ouvert, et le reste après un rechargement
            await pg.click('#bVersCarte'); await pg.wait_for_timeout(300)
            d = await pg.evaluate("[...document.querySelectorAll('.niv')].slice(0,3).map(b=>b.disabled)"); print(nom, 'niveaux 1-3 fermés ?', d); assert d == [False, False, True]
            await pg.reload(); await pg.wait_for_timeout(900); await pg.click('#bJouer'); await pg.wait_for_timeout(300)
            d = await pg.evaluate("[...document.querySelectorAll('.niv')].slice(0,3).map(b=>b.disabled)"); print(nom, 'après rechargement', d); assert d == [False, False, True]
            # 7. clavier : flèches + Espace
            await pg.click('.niv >> nth=1'); await pg.wait_for_timeout(400)
            a0 = await pg.evaluate("__maknine.G.vise.angle"); await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowUp'); a1 = await pg.evaluate("__maknine.G.vise.angle"); assert a1 == a0 + 4
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(200); assert await pg.evaluate("__maknine.G.m.utilises") == 1
            await pg.screenshot(path=f'cap/mak_niv2_{nom}.png')
            dep = await pg.evaluate("document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth"); print(nom, 'débordement horizontal', dep); assert not dep
            print(nom, 'erreurs', errs); assert not errs
            await c.close()
        await b.close()
asyncio.run(main())
