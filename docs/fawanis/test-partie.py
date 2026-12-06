import asyncio, json
from playwright.async_api import async_playwright
B='http://127.0.0.1:8791/jeux/fawanis.html'
NOMS=['Anis','Salma','Essil','Amine']
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); ctxs=[]; pgs=[]; errs=[]
        for i,n in enumerate(NOMS):
            vp = {'width':820,'height':1180} if i==3 else {'width':1180,'height':820}
            c = await b.new_context(viewport=vp, has_touch=(i==3)); await c.route('**/fonts.g*/**', lambda r: r.abort())
            await c.add_init_script("localStorage.setItem('famille-joueur', JSON.stringify('Anis'))")
            pg = await c.new_page(); pg.on('pageerror', lambda e, n=n: errs.append(n+': '+str(e)))
            await pg.goto(B); await pg.wait_for_timeout(500)
            await pg.click(f'#noms button:text-is("{n}")'); ctxs.append(c); pgs.append(pg)
        h = pgs[0]; await h.click('#bCree'); await h.wait_for_timeout(800)
        code = (await h.text_content('#codeGrand')).strip(); print('code', code)
        await pgs[1].fill('#code','ZZZZ'); await pgs[1].click('#bRejoint'); await pgs[1].wait_for_timeout(600)
        print('code invalide :', await pgs[1].text_content('#errAcc'))
        for pg in pgs[1:]: await pg.fill('#code', code); await pg.click('#bRejoint'); await pg.wait_for_timeout(400)
        for pg in pgs: await pg.click('#bPret')
        await h.wait_for_timeout(1600); await h.screenshot(path='cap/m_salon.png')
        await h.click('#bLance'); await h.wait_for_timeout(1800)
        await pgs[3].screenshot(path='cap/m_role_portrait.png')
        for pg in pgs:
            if await pg.is_visible('#bRoleOk'): await pg.click('#bRoleOk')
        roles = [await pg.evaluate('__fawanis.V.role') for pg in pgs]; print('rôles', roles)
        f = pgs[roles.index('farceur')]; G = [pgs[i] for i,r in enumerate(roles) if r=='gardien']
        A = G[0]
        # une tâche, au doigt dans l'interface
        t = await A.evaluate('__fawanis.V.taches[0]')
        await A.evaluate(f"__fawanis.NET.action({{k:'va', x:{t['x']}, y:{t['y']}}})"); await A.wait_for_timeout(900)
        print('bouton', await A.text_content('#bAct'))
        await A.click('#bAct'); await A.wait_for_timeout(300); await A.screenshot(path='cap/m_tache.png')
        d = await A.evaluate(f"__fawanis.R.defi('{t['type']}', {t['graine']})")
        if t['type']=='carreaux':
            for i,ch in enumerate(d['but']):
                if ch=='1': await A.click(f'#tZone .grille:not(.modele) button:nth-child({i+1})')
        elif t['type']=='lanterne':
            k = d['but']-d['depart']
            for _ in range(abs(k)): await A.click('#tZone .gros >> nth=%d' % (1 if k>0 else 0))
        else:
            for i,ch in enumerate(d['but']):
                for _ in range(int(ch)): await A.click(f'#tZone .vasque >> nth={i}')
        await A.click('#tValide'); await A.wait_for_timeout(900)
        print('progrès', await A.evaluate('__fawanis.V.jeu.progres'), await A.text_content('#progTxt'))
        # parcours au doigt (joystick) + rotation sur la tablette en portrait
        T = pgs[3]
        if roles[3]=='gardien':
            p0 = await T.evaluate('JSON.stringify(__fawanis.V.pos.find(p=>p.id===__fawanis.V.moi))')
            bb = await T.locator('#joy').bounding_box(); cx=bb['x']+bb['width']/2; cy=bb['y']+bb['height']/2
            await T.mouse.move(cx,cy); await T.mouse.down(); await T.mouse.move(cx+60,cy,steps=4); await T.wait_for_timeout(1200); await T.mouse.up(); await T.wait_for_timeout(900)
            p1 = await T.evaluate('JSON.stringify(__fawanis.V.pos.find(p=>p.id===__fawanis.V.moi))'); print('joystick', p0, '→', p1)
        await T.set_viewport_size({'width':1180,'height':820}); await T.wait_for_timeout(600); await T.screenshot(path='cap/m_paysage.png')
        await T.set_viewport_size({'width':820,'height':1180}); await T.wait_for_timeout(600); await T.screenshot(path='cap/m_portrait.png')
        # coupure réseau sur une tablette
        await ctxs[2].set_offline(True); await pgs[2].wait_for_timeout(2500); print('hors ligne :', await pgs[2].text_content('#reseau'))
        await ctxs[2].set_offline(False); await pgs[2].wait_for_timeout(3500); print('revenu :', await pgs[2].text_content('#reseau'))
        # la farce après 30 s
        await f.evaluate("__fawanis.NET.action({k:'decale', s:31})"); await f.wait_for_timeout(800)
        B2 = G[1]
        pb = json.loads(await B2.evaluate('JSON.stringify(__fawanis.V.pos.find(p=>p.id===__fawanis.V.moi))'))
        await f.evaluate(f"__fawanis.NET.action({{k:'va', x:{pb['x']}, y:{pb['y']}+30}})")
        await f.wait_for_timeout(1200); print('farce :', await f.text_content('#bFarce'))
        await f.click('#bFarce'); await f.wait_for_timeout(1200)
        print('B endormi :', await B2.evaluate('__fawanis.V.etat'), await B2.is_visible('#obsBand'))
        # A va voir et signale
        await A.evaluate(f"__fawanis.NET.action({{k:'va', x:{pb['x']}+40, y:{pb['y']}}})"); await A.wait_for_timeout(1200)
        print('A :', await A.text_content('#bAct')); await A.click('#bAct'); await A.wait_for_timeout(1500)
        await A.screenshot(path='cap/m_reu.png')
        await A.click('.modeles button >> nth=3'); await A.wait_for_timeout(200)
        fid = await f.evaluate('__fawanis.V.moi'); fnom = await f.evaluate('__fawanis.V.joueurs.find(p=>p.id===__fawanis.V.moi).nom')
        await A.click(f'.modeles button:text-is("{fnom}")'); await A.wait_for_timeout(1000)
        await A.evaluate("__fawanis.NET.action({k:'decale', s:21})"); await A.wait_for_timeout(1500)
        for pg in pgs:
            if await pg.evaluate('__fawanis.V.etat') == 'actif':
                if pg == f: await pg.click('#rOutils .btn')
                else: await pg.click(f'#rJoueurs .jcarte:has-text("{fnom}")')
        await A.wait_for_timeout(2500); await A.screenshot(path='cap/m_resultat.png')
        await A.evaluate("__fawanis.NET.action({k:'decale', s:7})"); await A.wait_for_timeout(2500)
        print('fin :', [await pg.text_content('#fTitre') for pg in pgs])
        await pgs[3].screenshot(path='cap/m_fin_portrait.png')
        H = [pg for pg in pgs if await pg.evaluate('__fawanis.V.hote')][0]; await H.click('#bRevanche'); await H.wait_for_timeout(2500)
        print('revanche :', [await pg.evaluate('__fawanis.V.phase + " " + __fawanis.V.code') for pg in pgs])
        print('erreurs', errs[:5]); await b.close()
asyncio.run(main())
