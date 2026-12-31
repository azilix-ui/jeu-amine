/* Pilote l'appli installée dans le téléphone simulé, par l'outil de mise au point du WebView (appli de mise au point seulement). */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const adb = (c) => execSync('adb ' + c).toString(), dors = (n) => new Promise((o) => setTimeout(o, n)); let rate = 0;
const v = (ok, t) => { console.log(ok ? 'ok  ' : 'RATÉ', t); if (!ok) rate++; }, photo = (n) => fs.writeFileSync(`captures/android-${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer:5e7 }));
const pid = adb('shell pidof com.missaouifamily.jasmin2').trim(); adb(`forward tcp:9222 localabstract:webview_devtools_remote_${pid}`);
const cible = (await (await fetch('http://127.0.0.1:9222/json')).json()).find((x) => x.type === 'page'), ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise((o) => { ws.onopen = o; });
let n = 0; const attente = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (attente[d.id]) attente[d.id](d); };
const js = (expression) => new Promise((ok) => { attente[++n] = (d) => ok(d.result.exceptionDetails ? 'ERREUR ' + JSON.stringify(d.result.exceptionDetails).slice(0, 300) : d.result.result.value); ws.send(JSON.stringify({ id:n, method:'Runtime.evaluate', params:{ expression, awaitPromise:true, returnByValue:true } })); });
v(await js('NATIF.natif && NATIF.plateforme') === 'android', 'l\'appli tourne avec Capacitor'); v(await js('innerWidth > innerHeight'), 'écran couché'); v(await js('navigator.onLine') === false, 'sans réseau');
await js('JOUEURS.ajoute("Yanis", "moyen"); localStorage.setItem("appli-joueur", JSON.stringify("Yanis")); setPlayer("Yanis"); save.monture = "lion"; persist(); renderMenu(); 1');
await js('startLevel(1); 1'); await dors(1500); const x0 = await js('G0.hero.x'); await js('__jasmin.keys.r = true; 1'); await dors(1500); const x1 = await js('G0.hero.x'); v(x1 > x0 + 60, `le héros court (${Math.round(x0)} → ${Math.round(x1)})`); photo('2-jeu'); await js('__jasmin.keys.r = false; 1');
adb('shell input keyevent 4'); for (let i = 0; i < 20 && await js('state') !== 'pause'; i++) await dors(300); photo('3-pause'); if (await js('state') !== 'pause') console.log(adb('shell dumpsys window').split('\n').filter((l) => /mCurrentFocus|mFocusedApp/.test(l)).join()); v(await js('state') === 'pause', 'le bouton Retour met en pause');
const manque = await js('(async () => { const x = []; for (const w of WORLDS) if (!(await fetch(w.img).then((r) => r.ok, () => false))) x.push(w.img); return x.join(); })()'); v(manque === '', 'les images des 38 mondes sont dans l\'appli ' + manque);
await js('G0 = null; state = "menu"; show("menu"); BOUTIQUE.ouvre(); 1'); await dors(1200); photo('4-boutique'); v(await js('document.querySelectorAll(".mobRayon [data-p]").length') === 9, 'la boutique montre 9 montures');
await js('document.querySelector("dialog[open]").close(); 1'); adb('shell am force-stop com.missaouifamily.jasmin2'); adb('shell am start -W -n com.missaouifamily.jasmin2/.MainActivity'); await dors(12000); photo('5-relance');
process.exit(rate ? 1 : 0);
