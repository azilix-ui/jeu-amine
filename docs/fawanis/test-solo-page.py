# Fawanis : une partie contre l'ordinateur dans la page (sans serveur : python3 -m http.server 8792 à la racine du dépôt).
import asyncio, sys
from playwright.async_api import async_playwright
B='http://127.0.0.1:8792/jeux/fawanis.html'
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for nom, vp, role in [('paysage', {'width':1180,'height':820}, 'gardien'), ('portrait', {'width':820,'height':1180}, 'farceur')]:
            c = await b.new_context(viewport=vp, has_touch=True)
            await c.route('**/fonts.g*/**', lambda r: r.abort())
            pg = await c.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(B); await pg.wait_for_timeout(700)
            await pg.click('#noms button >> text=Salma'); await pg.click('#nbRobots button >> text=5')
            await pg.click('#soloRole button >> nth=' + ('1' if role=='gardien' else '2'))
            await pg.screenshot(path=f'cap/fws_acc_{nom}.png')
            await pg.click('#bSolo'); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'cap/fws_role_{nom}.png')
            r = await pg.evaluate("[__fawanis.V.role, __fawanis.V.joueurs.length, document.getElementById('vRole').classList.contains('on')]"); print(nom, 'rôle', r)
            assert r[0]==role and r[1]==6 and r[2]
            # tant que la fenêtre du rôle est ouverte, la partie attend
            t0 = await pg.evaluate("__fawanis.NET.P.S.g.actif"); await pg.wait_for_timeout(800); t1 = await pg.evaluate("__fawanis.NET.P.S.g.actif"); assert t0 == t1, (t0, t1)
            await pg.click('#bRoleOk')
            p0 = await pg.evaluate("Object.values(__fawanis.NET.P.S.j).filter(j=>j.bot).map(j=>[j.x,j.y])")
            await pg.wait_for_timeout(4000)
            p1 = await pg.evaluate("Object.values(__fawanis.NET.P.S.j).filter(j=>j.bot).map(j=>[j.x,j.y])")
            bougent = sum(1 for a,b2 in zip(p0,p1) if abs(a[0]-b2[0])+abs(a[1]-b2[1])>5); print(nom, 'robots qui bougent', bougent, '/', len(p0)); assert bougent >= 3
            # marcher au clavier
            m0 = await pg.evaluate("[__fawanis.moi.x,__fawanis.moi.y]"); await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(1200); await pg.keyboard.up('ArrowUp')
            m1 = await pg.evaluate("[__fawanis.moi.x,__fawanis.moi.y, __fawanis.NET.P.S.j.j1.y]"); print(nom, 'je marche', m0, m1); assert m1[1] < m0[1]-40 and abs(m1[2]-m1[1]) < 30
            await pg.screenshot(path=f'cap/fws_jeu_{nom}.png')
            await pg.click('#bAideJeu'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'cap/fws_aide_{nom}.png'); await pg.click('#bAideOk')
            # avancer la partie (les robots jouent) jusqu'à une réunion, puis jusqu'à la fin
            vu_reu = False
            for k in range(400):
                ph = await pg.evaluate("(s)=>{const N=__fawanis.NET; for(let i=0;i<50;i++){ N.P.pas(0.1); if(N.P.S.phase==='fin' || (s && N.P.S.phase==='reunion')) break; } N.envoie(); return N.P.S.phase; }", not vu_reu)
                if ph == 'reunion' and not vu_reu:
                    vu_reu = True; await pg.wait_for_timeout(300)
                    await pg.evaluate("(()=>{const N=__fawanis.NET; for(let i=0;i<120;i++) N.P.pas(0.1); N.envoie();})()"); await pg.wait_for_timeout(400)
                    await pg.screenshot(path=f'cap/fws_reu_{nom}.png')
                    print(nom, 'réunion', await pg.evaluate("[__fawanis.V.reu.phase, __fawanis.V.reu.msgs.length, document.getElementById('rFil').innerText.slice(0,200)]"))
                if ph == 'fin': break
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'cap/fws_fin_{nom}.png')
            f = await pg.evaluate("[document.getElementById('vFin').classList.contains('on'), document.getElementById('fTitre').textContent, getComputedStyle(document.getElementById('bRevanche')).display]"); print(nom, 'fin', f); assert f[0]
            await pg.click('#bRevanche'); await pg.wait_for_timeout(500)
            r2 = await pg.evaluate("[__fawanis.V.phase, document.getElementById('vRole').classList.contains('on'), document.getElementById('vFin').classList.contains('on'), __fawanis.V.jeu.manche]"); print(nom, 'revanche', r2); assert r2[0]=='jeu' and r2[1] and not r2[2] and r2[3]==2
            await pg.click('#bRoleOk'); await pg.click('#bAideJeu'); await pg.click('#bAideOk')
            print(nom, 'erreurs', errs); assert not errs
            await c.close()
        await b.close()
asyncio.run(main())
