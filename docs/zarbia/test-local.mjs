// Zarbia sans internet : l'arbitre local, le lien en morceaux et le résumé du QR code (node docs/zarbia/test-local.mjs)
import { lienHote, lienInvite, resume, deplie } from '../../jeux/zarbia/local.js';
let ok = 0, ko = 0; const t = (n, c) => { c ? ok++ : (ko++, console.log('ÉCHEC', n)); };
const a = { readyState:'open', send(s){ if(s.length > 12001) throw new Error('trop gros'); setTimeout(() => b.onmessage({ data:s })); } }, b = { readyState:'open', send(s){ setTimeout(() => a.onmessage({ data:s })); } };
const H = lienHote(a), I = lienInvite(b), refuse = p => p.then(() => false, () => true);
t('rejoindre avant la création', await refuse(I.demande({ action:'join', client:'inv' })));
const st = { etat:'attente', joueurs:[{ client:'hot', nom:'Essil' }] }; await H.demande({ action:'create', client:'hot', state:st });
const j = await I.demande({ action:'join', client:'inv', name:'Salma', couleur:'#fff', motif:4 }); t('rejoindre', j.state.joueurs.length === 2 && j.host === 'hot'); t('l\'état donné n\'est pas partagé', st.joueurs.length === 1);
t('seul le créateur lance', await refuse(I.demande({ action:'update', client:'inv', state:{} })));
const s0 = await H.demande({ action:'sync', client:'hot', since:0, msgs:{ p:[], e:[] } }); t('premier numéro', s0.id > 0 && !s0.msgs.length);
const gros = 'é'.repeat(50000); await I.demande({ action:'sync', client:'inv', since:1, msgs:{ gros } }); const s1 = await H.demande({ action:'sync', client:'hot', since:s0.id, msgs:{} }); t('gros message', s1.msgs.length === 1 && s1.msgs[0].c === 'inv' && s1.msgs[0].m.gros === gros);
t('pas ses propres messages', !(await H.demande({ action:'sync', client:'hot', since:s0.id, msgs:{} })).msgs.some(m => m.c === 'hot'));
b.readyState = 'closed'; t('lien coupé', await refuse(I.demande({ action:'hello' })));
const fp = Array.from({ length:32 }, (_, i) => (i * 7 % 256).toString(16).padStart(2, '0').toUpperCase()).join(':');
const sdp = ['v=0', 'a=ice-ufrag:ab+/', 'a=ice-pwd:' + 'x'.repeat(24), 'a=fingerprint:sha-256 ' + fp, 'a=mid:0', 'a=candidate:1 1 udp 2113937151 192.168.1.20 54321 typ host generation 0', 'a=candidate:2 1 udp 2113937150 0b9c-1.local 5000 typ host', 'a=candidate:3 1 tcp 1518280447 192.168.1.20 9 typ host'].join('\r\n') + '\r\n';
const r = resume('offer', sdp), d = deplie(r); t('résumé court', r.length < 200); t('retour', d.type === 'offer' && d.sdp.includes(fp) && d.sdp.includes('192.168.1.20 54321') && d.sdp.includes('0b9c-1.local 5000') && !d.sdp.includes(' 9 typ'));
t('autre QR code refusé', deplie('https://exemple.tn') === null && deplie(r.replace('192.168.1.20', 'x\r\na=y')).sdp.includes('a=y') === false);
console.log(ok + ' ok, ' + ko + ' échec(s)'); process.exit(ko ? 1 : 0);
