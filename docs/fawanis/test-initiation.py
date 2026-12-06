import asyncio, sys
from playwright.async_api import async_playwright
B='http://127.0.0.1:8792/jeux/fawanis.html'
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        c = await b.new_context(viewport={'width':1180,'height':820}, has_touch=True)
        await c.route('**/fonts.g*/**', lambda r: r.abort())
        pg = await c.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append('c:'+m.text) if m.type=='error' else None)
        await pg.goto(B); await pg.wait_for_timeout(800); await pg.screenshot(path='cap/fw_acc.png')
        await pg.click('#bInit'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='cap/fw_init0.png')
        # marcher jusqu'à l'atelier avec le clavier : haut par la traverse
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(2600); await pg.keyboard.up('ArrowUp')
        await pg.screenshot(path='cap/fw_init1.png')
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(450); await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(400)
        print(await pg.evaluate("[__fawanis.moi.x, __fawanis.moi.y, __fawanis.INIT.etape]"))
        await pg.click('#bAct'); await pg.wait_for_timeout(400); await pg.screenshot(path='cap/fw_tache.png')
        but = await pg.evaluate("__fawanis.R.defi('carreaux',4242).but")
        for i,ch in enumerate(but):
            if ch=='1': await pg.click(f'#tZone .grille:not(.modele) button:nth-child({i+1})')
        await pg.click('#tValide'); await pg.wait_for_timeout(3200)
        await pg.screenshot(path='cap/fw_reu.png')
        await pg.click('.modeles button >> nth=1'); await pg.click('.modeles button >> nth=2'); await pg.click('.modeles button >> nth=1')
        await pg.wait_for_timeout(26000); await pg.screenshot(path='cap/fw_vote.png')
        await pg.click('#rJoueurs .jcarte >> nth=3'); await pg.wait_for_timeout(4500); await pg.screenshot(path='cap/fw_initfin.png')
        print(await pg.evaluate("document.getElementById('fTitre').textContent"))
        print(errs[:5]); await b.close()
asyncio.run(main())
