# Hnach en ligne à deux navigateurs (php -S 127.0.0.1:8795 à la racine) : Amine crée la partie (l'hôte), Salma la rejoint (l'invitée).
# Le même pilote (vers la perle la plus proche, en évitant le bord) conduit les deux serpents ; on compare ce que chacun mange.
# 10/12 : Salma trouvait qu'elle était défavorisée : avant le correctif, l'invitée mangeait beaucoup moins (l'hôte décidait avec du retard).
import asyncio, sys
from playwright.async_api import async_playwright
B = 'http://127.0.0.1:8795/jeux/hnach.html'
PILOTE = """window.__pilote = 1; setInterval(() => { const G = __hnach.G; if(!G || !G.moi || !G.moi.vivant) return; const s = G.moi, W = G.W; let b = null, bd = 1e9;
  for(const p of W.perles.values()){ const d = Math.hypot(p.x - s.x, p.y - s.y) - p.v * 8; if(d < bd && Math.hypot(p.x, p.y) < W.R - 160){ bd = d; b = p; } }
  if(Math.hypot(s.x, s.y) > W.R - 300) s.vise = Math.atan2(-s.y, -s.x); else if(b) s.vise = Math.atan2(b.y - s.y, b.x - s.x); }, 60);"""
async def main(duree):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); pg = {}; errs = []
        for n in ['Amine', 'Salma']:
            c = await b.new_context(viewport={'width':1180, 'height':820}); await c.route('**/fonts.g*/**', lambda r: r.abort())
            await c.add_init_script(f"localStorage.setItem('famille-joueur', JSON.stringify('{n}'))")
            async def lent(r):   # une vraie connexion : 250 ms aller-retour vers le serveur
                await asyncio.sleep(.25); await r.continue_()
            await c.route('**/api/hnach.php*', lent)
            p = await c.new_page(); p.on('pageerror', lambda e, n=n: errs.append(n + ': ' + str(e))); await p.goto(B); await p.wait_for_timeout(1500); pg[n] = p
        A, S = pg['Amine'], pg['Salma']
        await A.evaluate("__hnach.NET.ouvreSalon ? __hnach.NET.ouvreSalon() : 0"); await A.evaluate("__hnach.NET.cree()"); await A.wait_for_timeout(1200)
        code = await A.evaluate("__hnach.NET.code"); print('code', code)
        await S.evaluate(f"__hnach.NET.rejoindre('{code}')"); await S.wait_for_timeout(2500)
        await A.evaluate("(()=>{ const r = __hnach.NET.room; r.bots = 0; })()")
        await A.click('#sGo'); await A.wait_for_timeout(6000)
        for p in (A, S): await p.evaluate(PILOTE)
        m0 = {n: await p.evaluate("__hnach.G.moi.mange") for n, p in pg.items()}
        await A.wait_for_timeout(duree * 1000)
        res = {}
        for n, p in pg.items(): res[n] = await p.evaluate("(()=>{ const G = __hnach.G, m = G.moi; return { mange:m.mange, masse:Math.round(m.masse), vivant:m.vivant, perles:G.st.perles } })()")
        hs = await A.evaluate("__hnach.G.W.serpents.filter(s=>!s.bot).map(s=>({nom:s.nom, masse:Math.round(s.masse), vivant:s.vivant}))")
        print('vu par chaque tablette :', res); print('chez l\'hôte :', hs); print('erreurs', errs)
        # Salma fonce dans le bord : sa tablette la fait tomber, l'hôte pose ses perles et la fait renaître (mode Rigolo)
        n0 = await S.evaluate("__hnach.G.moi.n || 0")
        await S.evaluate("(()=>{ window.__fonce = setInterval(() => { const m = __hnach.G.moi; if(m.vivant) m.vise = Math.atan2(m.y, m.x); }, 30); })()")
        await S.wait_for_timeout(9000); await S.evaluate("clearInterval(window.__fonce)")
        n1 = await S.evaluate("[__hnach.G.moi.n || 0, __hnach.G.moi.vivant]"); nh = await A.evaluate("(()=>{ const s = __hnach.G.W.serpents.find(q => q.nom === 'Salma'); return [s.n || 0, s.vivant] })()")
        print('chute et renaissance de Salma : avant', n0, 'chez elle', n1, 'chez l\'hôte', nh)
        await A.screenshot(path='cap/hn_hote.png'); await S.screenshot(path='cap/hn_invite.png')
        await b.close(); return res, hs, errs
asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 25))
