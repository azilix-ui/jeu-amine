# Essai de la page Mia (Playwright) : python3 -m http.server 8794 à la racine, puis python3 docs/mia/test-page.py
import asyncio
from playwright.async_api import async_playwright
URL = 'http://127.0.0.1:8794/salma/mia.html'
REP = """(() => { const q = __mia.P.liste[__mia.P.k]; return { d:q.demande, bon:q.bon, t:q.texte }; })()"""
async def joue(pg, faute=False):
    q = await pg.evaluate(REP)
    await pg.wait_for_timeout(1600)
    if faute:   # deux fautes : l'aide, puis la correction ; la question revient à la fin
        for _ in range(2):
            if q['d'] == 'nombre':
                for ch in str(q['bon'] + 10): await pg.click(f'#pave button:text-is("{ch}")')
                await pg.click('#ok')
            elif q['d'] == 'signe': await pg.click('[data-s="%s"]' % ('-' if q['bon'] == '+' else '+'))
            else: await pg.click('[data-i="%d"]' % ((q['bon'] + 1) % 3))
            await pg.wait_for_timeout(300)
            await pg.evaluate("speechSynthesis.cancel()")
            await pg.wait_for_timeout(600)
        await pg.wait_for_selector('#compris'); await pg.click('#compris'); return
    if q['d'] == 'nombre':
        for ch in str(q['bon']): await pg.click(f'#pave button:text-is("{ch}")')
        await pg.click('#ok')
    elif q['d'] == 'signe': await pg.click('[data-s="%s"]' % q['bon'])
    else: await pg.click('[data-i="%d"]' % q['bon'])
    await pg.wait_for_timeout(2200)
async def main():
  async with async_playwright() as pw:
    b = await pw.chromium.launch()
    for nom, vp in [('portrait', {'width':820, 'height':1180}), ('paysage', {'width':1180, 'height':820})]:
      c = await b.new_context(viewport=vp); await c.add_init_script("localStorage.setItem('famille-joueur', JSON.stringify('Salma'))")
      pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
      await pg.goto(URL); await pg.wait_for_timeout(800)
      for i in range(5):
        await pg.evaluate(f"__mia.montreDiapo({i})"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelectorAll('#diapo [id^=pl],#diapo [id^=tb]').length")
        if nom == 'portrait' or i in (1, 3): await pg.screenshot(path=f'cap/mia_{nom}_lecon{i}.png', full_page=True)
      await pg.evaluate("__mia.onglet('jeu'); __mia.commence(%d)" % (1 if nom == 'portrait' else 4))
      await pg.wait_for_timeout(500); await pg.screenshot(path=f'cap/mia_{nom}_q1.png', full_page=True)
      n = await pg.evaluate("__mia.P.liste.length")
      await joue(pg, faute=True); await pg.screenshot(path=f'cap/mia_{nom}_q2.png', full_page=True)
      k = 0
      while await pg.evaluate("!!__mia.P") and k < 30:
        await joue(pg); k += 1
      await pg.screenshot(path=f'cap/mia_{nom}_fin.png', full_page=True)
      print(nom, 'questions', n, '+1 revue, jouées', k + 1, 'sauvegarde', await pg.evaluate("JSON.stringify(__mia.sv.niv)"), 'erreurs', errs)
      await c.close()
    await b.close()
asyncio.run(main())
