"""La couverture de Gattous (le haut du refuge, avec trois chats) : python3 docs/gattous/couverture.py (php -S 127.0.0.1:8773 en marche)"""
from playwright.sync_api import sync_playwright as P
from PIL import Image
with P() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 960, 'height': 960}); g.goto('http://127.0.0.1:8773/docs/gattous/')
    g.set_content('<body style="margin:0">'); g.evaluate("""async()=>{const m=await import('/jeux/gattous/refuge.js');const r={};for(let k=1;k<10;k++)r[k]={nom:'',coussin:''};document.body.innerHTML=m.dessineRefuge(r)}"""); g.screenshot(path='/tmp/couv.png', clip={'x': 60, 'y': 0, 'width': 840, 'height': 580})
Image.open('/tmp/couv.png').convert('RGB').save('jeux/gattous/couverture.webp', quality=86)
