# Khayl dans la page (python3 -m http.server 8794 à la racine du dépôt) : la préparation pour de vrai (licol, pansage zoomé, seller),
# une leçon de dressage, la détente du CSO, le bénévolat, un concours ; portrait et paysage ; pas d'erreur.
import asyncio, sys
from playwright.async_api import async_playwright
B = 'http://127.0.0.1:8794/essil/khayl.html'
async def drag(pg, a, b):
    await pg.mouse.move(*a); await pg.mouse.down(); await pg.mouse.move(*b, steps=10); await pg.mouse.up(); await pg.wait_for_timeout(250)
async def harn_pose(pg, nom, ids):
    for id in ids:
        k = await pg.evaluate(f"""[...document.querySelectorAll('#hTray .hobj')].findIndex(b => b.querySelector('img').src.endsWith('o_{id}.webp') && b.textContent.includes('de {nom}'))""")
        assert k >= 0, ('pas trouvé', id)
        r = await pg.evaluate(f"(()=>{{ const r=document.querySelectorAll('#hTray .hobj')[{k}].getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; }})()")
        c = await pg.evaluate(f"__harn.cibleEcran('{id}')")
        await drag(pg, r, c)
        for _ in range(6):
            g = await pg.evaluate("__harn.gesteEcran()")
            if not g: break
            await pg.mouse.click(*g); await pg.wait_for_timeout(150)
async def main(vp, nom):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        c = await b.new_context(viewport=vp, has_touch=False)
        await c.route('**/fonts.g*/**', lambda r: r.abort())
        await c.add_init_script("localStorage.setItem('famille-joueur', JSON.stringify('Essil'))")
        pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.dismiss())
        await pg.goto(B); await pg.wait_for_timeout(1200)
        await pg.click('#enter'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'cap/kh_carte_{nom}.png')
        await pg.evaluate("(()=>{ const K=__khayl; K.S.pieces=500; K.S.libre=K.K.jourCle(); K.S.lecChoix=null; })()")
        await pg.evaluate("__khayl.go('affiche')"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'cap/kh_affiche_{nom}.png', full_page=True)
        # le cours de dressage s'il y en a un, sinon le premier
        ci = await pg.evaluate("(()=>{ const A=__khayl.aff(); const d=A.cours.find(c=>c.disc==='dressage'); return (d||A.cours[0]).c; })()")
        await pg.evaluate(f"__khayl.commencePrep({ci})"); await pg.wait_for_timeout(300)
        h = await pg.evaluate(f"(()=>{{ const co=__khayl.aff().cours[{ci}-1]; return [co.cheval, __khayl.K.PAR_ID[co.cheval].n, co.disc, co.ep.lecon||''] }})()"); print(nom, 'cours', h)
        await pg.screenshot(path=f'cap/kh_prep_{nom}.png')
        # 1. le licol : la sellerie puis pour de vrai
        await pg.click('[data-e=licol]'); await pg.wait_for_timeout(300)
        for o in ['licol', 'longe']: await pg.click(f'#selObjs [data-o={o}][data-n="{h[1]}"]'); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(1100); await pg.screenshot(path=f'cap/kh_licol0_{nom}.png')
        await harn_pose(pg, h[1], ['licol']); await pg.screenshot(path=f'cap/kh_licol1_{nom}.png')
        await harn_pose(pg, h[1], ['longe']); await pg.wait_for_timeout(1200)
        ok = await pg.evaluate("__khayl.S.prep.ok"); print(nom, 'licol', ok); assert ok.get('licol')
        # 2. le pansage zoomé
        await pg.click('[data-e=pansage]'); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'cap/kh_pansage_{nom}.png')
        vus = set(); n = 0
        while n < 40:
            t = await pg.evaluate("__khayl.ph.prochaineTache()")
            if not t: break
            await pg.click(f"#ecPanel [data-t={t['need']}]"); await pg.wait_for_timeout(150)
            await pg.mouse.click(t['x'], t['y']); await pg.wait_for_timeout(500)
            if t['kind'] not in vus:
                vus.add(t['kind']); await pg.screenshot(path=f"cap/kh_zoom_{t['kind']}_{nom}.png")
                if t['kind'] == 'boue':   # un vrai geste : de petits cercles avec l'étrille
                    import math
                    r = await pg.evaluate("(()=>{const r=document.getElementById('zCan').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2, Math.min(r.width,r.height)]})()")
                    await pg.mouse.move(r[0], r[1]); await pg.mouse.down()
                    for i in range(140): a = i * .35; rr = r[2] * (.05 + .2 * (i / 140)); await pg.mouse.move(r[0] + math.cos(a) * rr, r[1] + math.sin(a) * rr)
                    await pg.mouse.up(); await pg.wait_for_timeout(400)
                    print(nom, 'étrille en cercles → barre', await pg.evaluate("document.getElementById('zP').style.width"))
                    await pg.screenshot(path=f'cap/kh_zoom_boue2_{nom}.png')
            await pg.evaluate("__zoom.finit()"); await pg.wait_for_timeout(1600); n += 1
        ok = await pg.evaluate("__khayl.S.prep.ok"); print(nom, 'pansage', n, 'zooms', sorted(vus), ok); assert ok.get('pansage')
        await pg.wait_for_timeout(800)
        # 3. seller pour de vrai
        await pg.click('[data-e=seller]'); await pg.wait_for_timeout(600)
        need = await pg.evaluate(f"__khayl.K.aSellerLecon('{h[2]}', '{h[3]}' || null)")
        await harn_pose(pg, h[1], need[:3]); await pg.screenshot(path=f'cap/kh_selle_{nom}.png')
        await harn_pose(pg, h[1], need[3:]); await pg.wait_for_timeout(1200)
        ok = await pg.evaluate("__khayl.S.prep.ok"); print(nom, 'seller', need, ok); assert ok.get('seller')
        await pg.click('[data-e=tenue]'); await pg.click('#tOk'); await pg.wait_for_timeout(300)
        # 4. le cours
        await pg.click('[data-e=cours]'); await pg.wait_for_timeout(5000); await pg.screenshot(path=f'cap/kh_cours_{nom}.png')
        await pg.evaluate("__khayl.rideEnd({ kind:'dressage', rank:0, pct:82, pen:0 })"); await pg.wait_for_timeout(1600); await pg.screenshot(path=f'cap/kh_fin_{nom}.png')
        print(nom, 'leçons', await pg.evaluate("__khayl.S.dresOK"), 'pièces', await pg.evaluate("__khayl.S.pieces"))
        await pg.click('#fOk'); await pg.wait_for_timeout(400)
        await pg.click('[data-e=apres]'); await pg.wait_for_timeout(300); await pg.click('[data-x=desseller]'); await pg.wait_for_timeout(600)
        for _ in range(8):
            if await pg.evaluate("__harn.fini"): break
            p = await pg.evaluate("__harn.cibleEcran(__harn.pose[__harn.pose.length-1])"); await pg.mouse.click(*p); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(1300)
        if await pg.evaluate("!!document.querySelector('[data-x=couverture]')"):
            await pg.click('[data-x=couverture]'); await pg.wait_for_timeout(600); await harn_pose(pg, h[1], ['couverture']); await pg.wait_for_timeout(300); await pg.screenshot(path=f'cap/kh_couv_{nom}.png'); await pg.wait_for_timeout(1200)
        for x in ['friandise', 'box']: await pg.click(f'[data-x={x}]'); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(1500); print(nom, 'après', await pg.evaluate("__khayl.S.prep"))
        # 5. leçons en 3D : sans étriers, la pesade ; la détente du CSO ; un autre cross
        for lec in ['L2', 'L9']:
            await pg.evaluate(f"""(()=>{{ const K=__khayl.K, L=K.LECON['{lec}'], h=K.PAR_ID['{h[0]}']; __khayl.lanceRide({{ type:'cours', co:__khayl.aff().cours[0], h, disc:'dressage', ep:{{ id:'dres1', k:'dressage', moves:L.moves }}, moniteur:'sonia', lecon:L }}); }})()""")
            await pg.wait_for_timeout(4500)
            if lec == 'L2': await pg.click('[data-etr=sans]')
            else: await pg.click('[data-cabre]')
            await pg.wait_for_timeout(1200); await pg.screenshot(path=f'cap/kh_{lec}_{nom}.png')
            print(nom, lec, await pg.evaluate("(()=>{const r=__khayl.world.ride(); return [r.etr, r.cabre>0, r.c.moves.length]})()"))
        await pg.evaluate(f"""(()=>{{ const K=__khayl.K, h=K.PAR_ID['{h[0]}']; __khayl.lanceRide({{ type:'cours', co:__khayl.aff().cours[0], h, disc:'saut', ep:K.epreuve('saut', 2, {{ sauts:2 }}), moniteur:'karim' }}); }})()""")
        await pg.wait_for_timeout(5000); await pg.screenshot(path=f'cap/kh_cso_{nom}.png')
        await pg.evaluate(f"""(()=>{{ const K=__khayl.K, h=K.PAR_ID['{h[0]}']; __khayl.lanceRide({{ type:'cours', co:__khayl.aff().cours[0], h, disc:'cross', ep:K.epreuve('cross', 2, {{ var:2 }}), moniteur:'leila' }}); }})()""")
        await pg.wait_for_timeout(5000); await pg.screenshot(path=f'cap/kh_cross_{nom}.png')
        await pg.evaluate("__khayl.world.stop()")
        # 6. le bénévolat
        await pg.evaluate("__khayl.go('benevolat')"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'cap/kh_benev_{nom}.png')
        for j in ['crottins', 'sable', 'nourrir']:
            p0 = await pg.evaluate("__khayl.S.pieces")
            await pg.click(f'[data-b={j}]'); await pg.wait_for_timeout(1200); await pg.screenshot(path=f'cap/kh_b_{j}_{nom}.png')
            if j == 'sable':
                r = await pg.evaluate("(()=>{const r=document.querySelector('#bZone canvas').getBoundingClientRect(); return [r.left,r.top,r.width,r.height]})()")
                for fx, fy in [[.22, .3], [.72, .28], [.3, .72], [.78, .7]]: await pg.mouse.click(r[0] + fx * r[2], r[1] + fy * r[3]); await pg.wait_for_timeout(120)
                await drag(pg, [r[0] + 40, r[1] + r[3] * .4], [r[0] + r[2] - 40, r[1] + r[3] * .45]); await pg.wait_for_timeout(300)
                await pg.screenshot(path=f'cap/kh_b_sable2_{nom}.png')
            if j == 'nourrir':
                g = await pg.evaluate("(()=>{ const K=__khayl.K; return K.ration(K.PAR_ID[K.chevauxANourrir(K.jourCle())[0]]).granules })()")
                await pg.click('[data-f=foin]'); await pg.click('[data-f=eau]')
                for _ in range(g): await pg.click('[data-f=granules]')
                await pg.click('#nDonne'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'cap/kh_b_nourrir2_{nom}.png')
            await pg.evaluate("__benev.test()"); await pg.wait_for_timeout(2800)
            print(nom, 'bénévolat', j, await pg.evaluate("__khayl.S.pieces") - p0)
            await pg.evaluate("document.getElementById('modal').classList.remove('on')")
        # 7. un concours
        await pg.evaluate("__khayl.go('concours')"); await pg.wait_for_timeout(300); await pg.click('[data-ins=k0]'); await pg.click('#mok'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'cap/kh_conc_{nom}.png')
        await pg.click('[data-monte=k0]'); await pg.wait_for_timeout(300); await pg.click('.pchoix button >> nth=0'); await pg.wait_for_timeout(700)
        nc = await pg.evaluate("document.querySelector('#hT').textContent.replace('Seller ','')")
        await harn_pose(pg, nc, ['tapis', 'amortisseur', 'selle', 'filet', 'guetres', 'cloches']); await pg.wait_for_timeout(5500)
        await pg.screenshot(path=f'cap/kh_conc_ride_{nom}.png')
        await pg.evaluate("__khayl.rideEnd({ kind:'cso', rank:0, pen:0 })"); await pg.wait_for_timeout(500); await pg.screenshot(path=f'cap/kh_conc_fin_{nom}.png')
        print(nom, 'concours', await pg.evaluate("[JSON.stringify(__khayl.S.conc), JSON.stringify(__khayl.S.flots)]"))
        print(nom, 'ERREURS', errs); await b.close(); return errs
async def tout():
    e = []
    for nom, vp in [('paysage', {'width': 1180, 'height': 820}), ('portrait', {'width': 820, 'height': 1180})][: (1 if len(sys.argv) > 1 else 2)]:
        e += await main(vp, nom)
    assert not e, e
asyncio.run(tout())
