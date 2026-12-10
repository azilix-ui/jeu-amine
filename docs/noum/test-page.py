# Essai de la page Noum (Playwright) : python3 -m http.server 8794 à la racine, puis python3 docs/noum/test-page.py
import asyncio
from playwright.async_api import async_playwright
URL = 'http://127.0.0.1:8794/salma/noum.html'
ETAT = "(() => { const q = __noum.P.liste[__noum.P.k]; return { e:__noum.etape, type:q.type, inf:q.P ? q.P.inf : null, v:q.P ? q.P.v : null, gs:q.P ? q.P.gs : null, bon:q.bon }; })()"
async def repond(pg, juste=True):
    s = await pg.evaluate(ETAT); await pg.wait_for_timeout(1300)
    e = s['e']
    if e == 'infinitif':
        if juste: await pg.click(f'[data-c="{s["inf"]}"]')
        else: await pg.locator('[data-c]').filter(has_not_text=s['inf']).first.click()
    elif e == 'coupe': await pg.click('[data-i="%d"]' % (s['bon'] if juste else 0))
    elif e == 'verbe': await pg.click('[data-m="%d"]' % (s['v'] if juste else s['v'] + 1))
    elif e == 'sujet':
        idx = list(range(s['gs'][0], s['gs'][1] + 1)) if juste else [s['v'] + 1]
        for i in idx: await pg.click('[data-m="%d"]' % i)
        await pg.click('#verif')
    await pg.wait_for_timeout(500); await pg.evaluate("speechSynthesis.cancel()"); await pg.wait_for_timeout(500)
async def main():
  async with async_playwright() as pw:
    b = await pw.chromium.launch()
    for nom, vp, nivs in [('portrait', {'width':820, 'height':1180}, [1, 4]), ('paysage', {'width':1180, 'height':820}, [2, 3, 5])]:
      c = await b.new_context(viewport=vp); await c.add_init_script("localStorage.setItem('famille-joueur', JSON.stringify('Salma'))")
      pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
      await pg.goto(URL); await pg.wait_for_timeout(800)
      for i in range(7):
        await pg.evaluate(f"__noum.montreDiapo({i})"); await pg.wait_for_timeout(400)
        if i in (1, 4, 6): await pg.screenshot(path=f'cap/noum_{nom}_lecon{i}.png', full_page=True)
      for n in nivs:
        await pg.evaluate("__noum.onglet('jeu'); __noum.commence(%d)" % n); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'cap/noum_{nom}_n{n}.png', full_page=True)
        await repond(pg, False); await repond(pg, False)          # deux fautes : aide, puis correction
        await pg.screenshot(path=f'cap/noum_{nom}_n{n}_faute.png', full_page=True)
        await pg.click('#compris'); k = 0
        while await pg.evaluate("!!__noum.P") and k < 60:
          await repond(pg); k += 1
          await pg.wait_for_timeout(1200)
        print(nom, 'niveau', n, 'réponses', k, await pg.evaluate("JSON.stringify(__noum.sv.niv[%d])" % n))
      await pg.screenshot(path=f'cap/noum_{nom}_fin.png', full_page=True)
      print('erreurs', errs); await c.close()
    await b.close()
asyncio.run(main())
