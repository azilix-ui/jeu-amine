"""Khayl (04/12) : les 55 nouveaux chevaux du centre équestre (les 25 chevaux des Écuries sont repris tels quels).
python3 docs/khayl/chevaux.py → essil/khayl/chevaux.js (NOUVEAUX) et docs/khayl/prompts.json (consignes ComfyUI, graines 9701+)."""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ROBE = { 'alezan':'chestnut', 'bai':'bay with black mane, tail and lower legs', 'noir':'jet black', 'gris':'dapple grey', 'blanc':'light grey almost white',
  'isabelle':'buckskin with black mane and tail', 'palomino':'palomino golden with a white mane', 'pie':'black and white piebald', 'tachete':'white leopard-spotted appaloosa',
  'cremelave':'chestnut with a flaxen blond mane', 'dun':'dun with a dark dorsal stripe', 'rouan':'strawberry roan', 'grulla':'grulla mouse-grey dun', 'baibrun':'dark bay brown',
  'piebai':'bay and white skewbald pinto', 'dore':'shiny golden buckskin' }
T = { 'Shetland':.64, 'Poney français de selle':.84, 'Welsh':.8, 'Connemara':.86, 'Haflinger':.84, 'Fjord':.84, 'Barbe':.92, 'Arabe-barbe':.92, 'Pur-sang arabe':.94,
  'Selle français':1.04, 'KWPN':1.06, 'Holsteiner':1.06, 'Hanovrien':1.05, 'Pure race espagnole':1.0, 'Lusitanien':1.0, 'Frison':1.04, 'Quarter Horse':.95, 'Appaloosa':.95,
  'Trotteur français':1.02, 'Pur-sang anglais':1.06, 'Irish Cob':.92, 'Mérens':.9, 'Camargue':.84, 'Anglo-arabe':1.02, 'Akhal-Teke':1.02, 'Percheron':1.16, 'Paint Horse':.95, 'Islandais':.82 }
MARQ = ['', ' and a white blaze on the face', ' and a small white star on the forehead', ' and two white socks', ' and a white stripe on the face', '']
# id, nom, race, robe, stats [vitesse, saut, dressage, endurance], caractère ; club = chevaux du centre, sinon propriétaire
CLUB = [
 ('zitouna','Zitouna','Barbe','gris',[3,3,3,5],'Calme et sûre : la jument préférée des débutants.'),
 ('bsissa','Bsissa','Haflinger','cremelave',[2,2,3,4],'Gourmande, elle cherche les carottes dans les poches.'),
 ('chems','Chems','Arabe-barbe','alezan',[4,3,3,5],'Son nom veut dire « soleil » : vif et lumineux.'),
 ('qamar','Qamar','Pur-sang arabe','blanc',[4,3,4,5],'Qamar, la lune : un cheval blanc tout en finesse.'),
 ('tabouna','Tabouna','Connemara','isabelle',[2,4,2,3],'Une petite sauteuse qui adore les barres.'),
 ('makroud','Makroud','Welsh','bai',[3,3,2,3],'Petit, malin, un peu têtu au début de la reprise.'),
 ('loulou','Loulou','Shetland','pie',[1,1,2,4],'Le plus petit du centre, le plus câlin aussi.'),
 ('sahara','Sahara','Barbe','isabelle',[3,2,3,5],'Infatigable en balade : on ne la fatigue jamais.'),
 ('douz','Douz','Arabe-barbe','gris',[4,3,3,5],'Né près du désert, il aime les grands espaces.'),
 ('noor','Nour','Poney français de selle','palomino',[3,3,3,3],'Doux et régulier : parfait pour le dressage.'),
 ('harissa','Harissa','Selle français','alezan',[4,4,2,3],'Pleine d\'énergie : il faut bien la tenir au galop !'),
 ('kesra','Kesra','Connemara','gris',[2,3,3,3],'Une ponette gentille qui ne refuse jamais.'),
 ('bambalouni','Bambalouni','Haflinger','palomino',[2,2,3,4],'Rond comme un beignet et toujours de bonne humeur.'),
 ('figuier','Figuier','Selle français','baibrun',[3,4,3,4],'Un cheval d\'école sérieux, qui sait tout faire.'),
 ('mimosa','Mimosa','Welsh','alezan',[3,3,3,3],'Une petite jument vive aux crins dorés.'),
 ('cumin','Cumin','Fjord','dun',[2,2,3,4],'Tranquille, avec sa crinière en brosse.'),
 ('safran','Safran','Anglo-arabe','alezan',[4,4,3,4],'Rapide et franc à l\'obstacle.'),
 ('olive','Olive','Barbe','noir',[3,3,3,5],'Une jument noire très sage en balade.'),
 ('caroube','Caroube','Irish Cob','piebai',[2,2,3,4],'Un gros nounours pie qui adore les caresses.'),
 ('tozeur','Tozeur','Pur-sang arabe','gris',[4,2,4,5],'Fin et endurant, il flotte au trot.'),
 ('perle','Perle','Camargue','blanc',[3,2,2,4],'Elle n\'a peur de rien, même pas des flaques.'),
 ('cannelle2','Pistache','Poney français de selle','rouan',[3,3,3,3],'Rigolote, elle secoue la tête quand elle est contente.'),
 ('grenade','Grenade','Selle français','alezan',[4,4,3,3],'Une jument rouge feu qui adore sauter.'),
 ('kairouan','Kairouan','Barbe','bai',[3,3,3,5],'Le doyen du centre : il connaît toutes les reprises.'),
 ('chebika','Chebika','Mérens','noir',[2,3,3,5],'Le petit cheval noir de montagne, sûr de son pied.'),
 ('tabarka','Tabarka','Connemara','gris',[3,4,2,3],'Une ponette courageuse sur le cross.'),
 ('jebba','Jebba','Appaloosa','tachete',[3,3,2,3],'On la reconnaît de loin avec ses taches.'),
]
PROP = [
 ('saphir','Saphir','KWPN','bai',[4,5,4,4],'Mme Ben Salah','Un grand sauteur qui prépare les concours.'),
 ('etoile','Étoile Filante','Holsteiner','gris',[4,5,3,4],'M. Trabelsi','Une jument de saut pleine de classe.'),
 ('rubis','Rubis','Hanovrien','alezan',[3,3,5,4],'Dr Karoui','Un cheval de dressage très élégant.'),
 ('baraka','Baraka','Pure race espagnole','noir',[3,3,5,4],'Mme Jaziri','Sa crinière ondulée fait sensation.'),
 ('azur','Azur','Lusitanien','gris',[3,3,5,4],'M. Ben Ammar','Il danse au piaffer.'),
 ('ombre','Ombre','Frison','noir',[2,2,5,3],'Mme Gharbi','Majestueux comme dans un conte.'),
 ('cactus','Cactus','Quarter Horse','alezan',[5,2,2,3],'M. Chaabane','Le roi du western du centre.'),
 ('mirage','Mirage','Akhal-Teke','dore',[5,4,3,5],'Mme Mestiri','Sa robe brille comme de l\'or.'),
 ('flamenco','Flamenco','Pure race espagnole','gris',[3,3,5,4],'Mlle Sassi','Il fait des pas de danse.'),
 ('tempete','Tempête','Pur-sang anglais','bai',[5,4,2,3],'M. Bouzid','Une ancienne championne de course.'),
 ('praline','Praline','Poney français de selle','palomino',[3,4,3,3],'La famille Hamdi','La ponette des petits Hamdi.'),
 ('ivoire','Ivoire','Pur-sang arabe','blanc',[4,3,4,5],'M. Cherif','Une jument d\'endurance, 160 km au compteur !'),
 ('pacha','Pacha','Selle français','baibrun',[4,5,3,4],'Mme Ayari','Il saute 1,20 m sans forcer.'),
 ('domingo','Domingo','Paint Horse','piebai',[4,3,2,4],'M. Ferchichi','Un cow-boy tout gentil.'),
 ('caprice','Caprice','Anglo-arabe','alezan',[4,4,3,4],'Mlle Toumi','Elle n\'en fait qu\'à sa tête… sauf à l\'obstacle.'),
 ('orage','Orage','KWPN','noir',[4,5,4,4],'M. Khelifi','Un athlète noir corbeau.'),
 ('vanila','Vanilla','Islandais','palomino',[2,2,3,5],'Mme Ben Youssef','Elle connaît le tölt, une allure magique.'),
 ('titou','Titou','Shetland','alezan',[1,1,2,4],'La famille Riahi','Un poney grand comme un chien et têtu comme un âne.'),
 ('sultan','Sultan','Percheron','gris',[1,2,3,5],'M. Mahjoub','Un géant gris tout doux.'),
 ('gazelle','Gazelle','Pur-sang arabe','alezan',[5,3,4,5],'Mme Dridi','Légère comme une gazelle du désert.'),
 ('reglisse2','Moka Noir','Mérens','noir',[2,3,3,5],'M. Saidi','Le compagnon de balade de son propriétaire.'),
 ('topaze','Topaze','Holsteiner','isabelle',[4,5,3,4],'Mme Ben Hamida','Une sauteuse isabelle à la crinière noire.'),
 ('zephyr','Zéphyr','Trotteur français','bai',[4,2,2,5],'M. Jebali','Il trotte plus vite que le vent.'),
 ('nacre','Nacre','Lusitanien','isabelle',[3,3,5,4],'Mme Kammoun','Une jument couleur de miel.'),
 ('rocky','Rocky','Appaloosa','tachete',[4,3,2,4],'M. Ouertani','Toujours prêt pour une balade.'),
 ('cerise','Cerise','Welsh','rouan',[3,4,3,3],'La famille Zouari','La ponette rouanne des petits Zouari.'),
 ('ambre','Ambre','Hanovrien','alezan',[3,4,5,4],'Mme Hachicha','Elle prépare le dressage niveau Amateur.'),
 ('kamel','Kamel','Barbe','grulla',[3,3,3,5],'M. Gaddour','Un barbe gris souris, rustique et fier.'),
]
out, prompts = [], {}
for k, (id, n, race, robe, s, d) in enumerate(CLUB):
    out.append({ 'id':id, 'n':n, 'race':race, 'robe':robe, 't':T[race], 's':s, 'd':d })
for k, (id, n, race, robe, s, prop, d) in enumerate(PROP):
    out.append({ 'id':id, 'n':n, 'race':race, 'robe':robe, 't':T[race], 's':s, 'd':d, 'prop':prop })
for k, h in enumerate(out):
    pony = h['t'] < .9
    prompts['ch_' + h['id']] = (f"Photorealistic photo of a {'pony, ' if pony else ''}{h['race'].replace('Pur-sang arabe','Arabian').replace('Barbe','Barb').replace('Arabe-barbe','Arab-Barb').replace('Selle français','Selle Francais').replace('Pure race espagnole','Andalusian').replace('Frison','Friesian').replace('Trotteur français','French Trotter').replace('Pur-sang anglais','Thoroughbred').replace('Poney français de selle','French riding pony').replace('Mérens','Merens').replace('Islandais','Icelandic').replace('Hanovrien','Hanoverian')} horse with a {ROBE[h['robe']]} coat{MARQ[k % 6]}, "
        "standing calmly in full side profile facing right, the whole horse visible from ears to hooves with margin around it, no saddle, no bridle, no halter, "
        "isolated on a flat uniform pure green (#00ff00) background, soft even studio lighting, no shadow on the background, no text")
open(os.path.join(R, 'essil', 'khayl', 'chevaux.js'), 'w').write('// fabriqué par docs/khayl/chevaux.py : les 55 nouveaux chevaux du centre (27 chevaux de club, 28 chevaux de propriétaires)\nexport const NOUVEAUX = ' + json.dumps(out, ensure_ascii=False) + ';\n')
json.dump(prompts, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prompts.json'), 'w'), ensure_ascii=False, indent=0)
print(len(out), sum(1 for h in out if 'prop' in h))
