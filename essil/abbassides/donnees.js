/* Le monde de l'islam (VIIe-XIIIe siècle) et l'empire abbasside — cours d'Essil (5e), d'après son chapitre 3 d'histoire.
   Les textes suivent le cours de sa professeure (mêmes mots, mêmes dates) ; les « Le savais-tu ? » ajoutent un peu de Tunisie et de Bagdad.
   Images : img/<nom>.webp (ComfyUI, docs/abbassides/build_images.py). Aucune image du Prophète ﷺ ni des compagnons. */
window.ABB = {

/* ---------- la carte mentale ---------- */
centre: { t:'Le monde de l’islam', s:'VIIe – XIIIe siècle', ar:'العالم الإسلامي' },

/* ---------- les 6 parties du cours ---------- */
parties: [
{ id:1, ico:'🐪', coul:'#b5652a', titre:'L’Arabie avant l’islam', court:'L’Arabie avant l’islam', pb:'Qu’est-ce que l’Arabie avant l’islam ?',
  feuilles:['Un vaste désert, des oasis', 'Un carrefour commercial', 'Entre Byzantins et Perses sassanides', 'Polythéistes, chrétiens, juifs', 'La Mecque : commerce et pèlerinage'],
  cartes:[
    { img:'desert', t:'Un vaste désert', txt:'Au <b>VIIe siècle</b>, la péninsule arabique est un vaste <b>désert</b>, ponctué de quelques <b>oasis</b> et traversé par des <b>caravanes</b> de commerçants.' },
    { img:'oasis', t:'Un carrefour commercial', txt:'L’Arabie est placée entre deux grands empires : l’<b>Empire byzantin</b> au nord-ouest et l’<b>Empire perse sassanide</b> au nord-est. Les caravanes y transportent épices, encens et tissus : c’est un <b>carrefour commercial</b>.' },
    { img:'oasis', t:'Des croyances différentes', txt:'La population arabe est surtout <b>polythéiste</b> : elle croit en plusieurs dieux. Il y a aussi quelques communautés <b>chrétiennes</b> et <b>juives</b>. <b>La Mecque</b> est déjà un <b>centre commercial</b> et un <b>lieu de pèlerinage</b>.' } ],
  mots:[['Péninsule', 'Terre entourée d’eau sur trois côtés.'], ['Oasis', 'Endroit du désert où l’on trouve de l’eau et des palmiers.'], ['Caravane', 'Groupe de marchands qui voyagent ensemble avec des chameaux.'], ['Polythéiste', 'Qui croit en plusieurs dieux (« poly » = plusieurs).'], ['Pèlerinage', 'Voyage vers un lieu saint.']],
  quiz:[
    { q:'Quel est le milieu naturel dominant de la péninsule arabique ?', c:['Le désert', 'La forêt', 'La montagne enneigée', 'La savane'], ind:'Pense aux caravanes de chameaux et aux oasis.', ex:'Un vaste désert, ponctué de quelques oasis.' },
    { q:'Quels sont les deux empires qui bordent l’Arabie ?', c:['L’Empire byzantin et l’Empire perse sassanide', 'L’Empire romain et l’Empire chinois', 'Le royaume des Francs et l’Empire byzantin', 'L’Empire mongol et l’Empire perse'], ind:'L’un a pour capitale Constantinople, l’autre est en Perse.', ex:'Les Byzantins au nord-ouest, les Perses sassanides au nord-est.' },
    { q:'Pourquoi peut-on dire que l’Arabie est un carrefour commercial ?', c:['Des caravanes la traversent entre de grands empires', 'Elle a de grands ports en Europe', 'Elle produit beaucoup de blé', 'Elle a beaucoup de mines d’or'], ind:'Qui traverse le désert avec des chameaux ?', ex:'Les caravanes y passent et y échangent épices, encens et tissus.' },
    { q:'Avant l’islam, la population arabe est surtout…', c:['polythéiste', 'chrétienne', 'juive', 'bouddhiste'], ind:'« Poly » veut dire plusieurs.', ex:'Elle croit en plusieurs dieux ; il y a aussi quelques communautés chrétiennes et juives.' },
    { q:'Quel est le rôle de La Mecque avant l’islam ?', c:['Un centre commercial et un lieu de pèlerinage', 'La capitale d’un empire', 'Un port de pêche', 'Une forteresse romaine'], ind:'Deux rôles : on y vend, et on y vient en voyage religieux.', ex:'La Mecque est déjà un centre commercial et un lieu de pèlerinage.' } ] },

{ id:2, ico:'🌙', coul:'#2f7d5b', titre:'Les débuts de l’islam', court:'Les débuts de l’islam', pb:'Comment se construit le premier État arabo-musulman ?',
  feuilles:['Muhammad ﷺ, le Prophète', '622 : l’Hégire, à Médine', 'Début du calendrier musulman', '630 : La Mecque', 'Chef politique, militaire et religieux', 'Le Coran, livre sacré'],
  cartes:[
    { img:'nuit', t:'Une nouvelle religion', txt:'L’islam est une religion que <b>Muhammad</b> ﷺ affirme révélée par Dieu, <b>Allah</b>, dont il est le <b>messager</b>, le <b>Prophète</b>. Il veut réunir les Arabes en une <b>communauté de croyants</b> : les <b>musulmans</b>.' },
    { img:'medine', t:'622 : l’Hégire', txt:'Devant l’hostilité des Mecquois, il part pour <b>Médine</b> en <b>622</b> : c’est l’<b>Hégire</b>. Cette date est le <b>début de l’ère et du calendrier musulmans</b>.' },
    { img:'livre', t:'630 : La Mecque', txt:'En <b>630</b>, il prend La Mecque et impose l’islam à la péninsule arabique, dont il devient le chef <b>politique</b>, <b>militaire</b> et <b>religieux</b>. Après lui, les premiers <b>califes</b> font mettre par écrit le message qu’il a transmis : c’est le <b>Coran</b>, le livre sacré. L’État qu’ils créent a une <b>religion officielle</b>, un livre sacré et des pratiques religieuses obligatoires.' } ],
  mots:[['Islam', 'Religion des musulmans, fondée sur la croyance en un Dieu unique, Allah.'], ['Prophète', 'Messager qui transmet la parole de Dieu.'], ['Hégire', 'Départ de La Mecque pour Médine, en 622 : an 1 du calendrier musulman.'], ['Calife', 'Successeur du Prophète, chef politique et religieux.'], ['Coran', 'Le livre sacré des musulmans.']],
  quiz:[
    { q:'En quelle année a lieu l’Hégire ?', c:['622', '630', '632', '750'], ind:'C’est l’an 1 du calendrier musulman, quelques années avant 630.', ex:'622 : le départ de La Mecque pour Médine.' },
    { q:'Où part Muhammad ﷺ en 622 ?', c:['À Médine', 'À Damas', 'À Bagdad', 'À Jérusalem'], ind:'Une ville d’Arabie, au nord de La Mecque.', ex:'Il part à Médine : c’est l’Hégire.' },
    { q:'Que se passe-t-il en 630 ?', c:['Muhammad ﷺ prend La Mecque', 'Bagdad est fondée', 'Les Mongols prennent Bagdad', 'La mosquée de Damas est construite'], ind:'Il revient dans sa ville natale.', ex:'En 630, il prend La Mecque et impose l’islam à la péninsule arabique.' },
    { q:'Le Prophète ﷺ devient un chef…', c:['politique, militaire et religieux', 'seulement religieux', 'seulement militaire', 'seulement commerçant'], ind:'Il y a trois mots dans la bonne réponse.', ex:'Il est à la fois chef politique, militaire et religieux.' },
    { q:'Comment s’appelle le livre sacré des musulmans ?', c:['Le Coran', 'La Bible', 'La Torah', 'Le Talmud'], ind:'Les premiers califes l’ont fait mettre par écrit.', ex:'Le Coran.' } ] },

{ id:3, ico:'🗺️', coul:'#1f3c88', titre:'L’expansion et l’empire', court:'L’expansion', pb:'Comment fonctionne l’empire musulman ?',
  feuilles:['Conquêtes à partir de 632', 'Asie de l’Ouest, Maghreb, Espagne', 'Remplace les Sassanides, repousse les Byzantins', 'Damas (Omeyyades) puis Bagdad (Abbassides)', 'Villes saintes : La Mecque, Médine, Jérusalem'],
  cartes:[
    { img:'carte', t:'Les conquêtes', txt:'À partir de <b>632</b>, les conquêtes arabo-musulmanes partent de la péninsule arabique. Le califat s’étend sur l’<b>Asie de l’Ouest</b>, le <b>Maghreb</b> et l’<b>Espagne</b> (Al-Andalus). Il <b>remplace l’Empire perse sassanide</b> et <b>repousse l’Empire byzantin</b>.' },
    { img:'bagdad', t:'Deux grandes dynasties', txt:'Deux califats se succèdent : les <b>Omeyyades</b>, avec pour capitale <b>Damas</b> (661-750), puis les <b>Abbassides</b>, avec pour capitale <b>Bagdad</b> (750-1258). Plus tard, d’autres califes s’installent au <b>Caire</b> (Fatimides, 909-1171) et à <b>Cordoue</b> (Al-Andalus, 929-1031).' },
    { img:'kairouan', t:'Les trois villes saintes', txt:'Les trois <b>villes saintes</b> de l’islam sont <b>La Mecque</b>, <b>Médine</b> et <b>Jérusalem</b>.', savais:'Kairouan, en Tunisie, est fondée en <b>670</b>. De <b>800 à 909</b>, les émirs <b>aghlabides</b> y gouvernent l’Ifriqiya (la Tunisie) au nom du calife abbasside de Bagdad, et font rebâtir la Grande Mosquée que tu vois ici.' } ],
  mots:[['Califat', 'Territoire gouverné par un calife.'], ['Dynastie', 'Suite de souverains d’une même famille.'], ['Omeyyades', 'Dynastie de califes à Damas (661-750).'], ['Abbassides', 'Dynastie de califes à Bagdad (750-1258).'], ['Al-Andalus', 'L’Espagne musulmane.']],
  table:{ titre:'Les capitales des califats', lignes:[['Damas', 'Omeyyades', '661-750'], ['Bagdad', 'Abbassides', '750-1258'], ['Le Caire', 'Fatimides', '909-1171'], ['Cordoue', 'Al-Andalus', '929-1031']] },
  quiz:[
    { q:'À partir de quelle année commencent les conquêtes ?', c:['632', '622', '661', '750'], ind:'C’est l’année de la mort du Prophète ﷺ, deux ans après 630.', ex:'À partir de 632.' },
    { q:'Quelle est la capitale des Abbassides ?', c:['Bagdad', 'Damas', 'Le Caire', 'Cordoue'], ind:'Une ville au bord du Tigre, en Irak.', ex:'Bagdad, capitale abbasside de 750 à 1258.' },
    { q:'Quelle est la capitale des Omeyyades ?', c:['Damas', 'Bagdad', 'Médine', 'Kairouan'], ind:'Une ville de Syrie, avec une très célèbre grande mosquée.', ex:'Damas, de 661 à 750.' },
    { q:'Quel empire l’empire arabo-musulman remplace-t-il ?', c:['L’Empire perse sassanide', 'L’Empire byzantin', 'Le royaume des Francs', 'L’Empire romain d’Occident'], ind:'Les Byzantins, eux, sont seulement repoussés.', ex:'Il remplace les Sassanides et repousse les Byzantins.' },
    { q:'Laquelle n’est PAS une ville sainte de l’islam ?', c:['Bagdad', 'La Mecque', 'Médine', 'Jérusalem'], ind:'Les villes saintes : deux en Arabie, une en Palestine.', ex:'Les villes saintes sont La Mecque, Médine et Jérusalem. Bagdad est une capitale politique.' },
    { q:'Combien de temps dure le califat abbasside ?', c:['De 750 à 1258', 'De 661 à 750', 'De 909 à 1171', 'De 622 à 632'], ind:'Il commence quand les Omeyyades s’arrêtent, et finit avec les Mongols.', ex:'De 750 à 1258 : plus de 500 ans !' } ] },

{ id:4, ico:'👑', coul:'#8a2a4a', titre:'Le calife dirige l’empire', court:'Le calife', pb:'Quel est le rôle du calife ?',
  feuilles:['Successeur du Prophète ﷺ', 'Chef politique et religieux', 'Dynasties héréditaires dès 661', 'Le vizir et l’administration', 'Émirs (gouverneurs) et cadis (juges)', 'Juifs et chrétiens protégés contre un impôt'],
  cartes:[
    { img:'calife', t:'Le chef de l’empire', txt:'Le <b>calife</b>, successeur du Prophète Muhammad ﷺ, est le <b>chef politique et religieux</b> de l’empire musulman. À partir de <b>661</b>, les califes se succèdent en <b>dynasties</b> : des souverains <b>héréditaires</b> d’une même famille.' },
    { img:'bagdad', t:'Gouverner depuis la capitale', txt:'Le calife dirige depuis sa capitale avec son premier ministre, le <b>vizir</b>, et son <b>administration</b>. Dans les provinces, il nomme des <b>émirs</b> (gouverneurs) et des <b>cadis</b> (juges).', savais:'Bagdad est fondée en <b>762</b> par le calife abbasside <b>al-Mansour</b>. C’est une <b>ville ronde</b> : deux remparts en cercle, quatre portes, et au centre le palais à la coupole verte et la grande mosquée.' },
    { img:'souk', t:'Les autres religions', txt:'Après les conquêtes, les califes convertissent les <b>païens</b>, mais <b>protègent les juifs et les chrétiens</b> en échange d’un <b>impôt</b>.' } ],
  mots:[['Vizir', 'Premier ministre du calife.'], ['Émir', 'Gouverneur d’une province.'], ['Cadi', 'Juge.'], ['Héréditaire', 'Qui se transmet de parent à enfant.'], ['Administration', 'Ensemble des fonctionnaires qui font fonctionner l’État.']],
  quiz:[
    { q:'Qui est le premier ministre du calife ?', c:['Le vizir', 'L’émir', 'Le cadi', 'Le muezzin'], ind:'Il travaille avec le calife dans la capitale.', ex:'Le vizir.' },
    { q:'Qui gouverne une province au nom du calife ?', c:['L’émir', 'Le vizir', 'Le cadi', 'L’imam'], ind:'Un gouverneur.', ex:'L’émir est le gouverneur d’une province.' },
    { q:'Qu’est-ce qu’un cadi ?', c:['Un juge', 'Un gouverneur', 'Un marchand', 'Un soldat'], ind:'Il rend la justice.', ex:'Le cadi est un juge.' },
    { q:'Que font les califes pour les juifs et les chrétiens ?', c:['Ils les protègent en échange d’un impôt', 'Ils les chassent de l’empire', 'Ils les obligent à se convertir', 'Ils leur interdisent le commerce'], ind:'Il y a un impôt dans la réponse.', ex:'Ils les protègent en échange d’un impôt.' },
    { q:'Une dynastie, c’est…', c:['des souverains d’une même famille', 'une armée de cavaliers', 'un livre de lois', 'une grande mosquée'], ind:'Le pouvoir passe de parent à enfant.', ex:'Une suite de souverains héréditaires d’une même famille.' } ] },

{ id:5, ico:'🏙️', coul:'#a07a12', titre:'La ville arabo-musulmane', court:'La ville', pb:'Quels sont les lieux et monuments d’une ville arabo-musulmane ?',
  feuilles:['Politique : citadelle, remparts', 'Économique : souks, fondouks', 'Religieuse : mosquées, églises, synagogues', 'Culturelle : bibliothèques, madrasas', 'Les hammams'],
  cartes:[
    { img:'bagdad', t:'Une capitale politique', txt:'Damas, capitale des Omeyyades, comme Bagdad, capitale des Abbassides, est une <b>capitale politique</b> : on y voit la <b>citadelle</b> et les <b>remparts</b>.' },
    { img:'souk', t:'Une capitale économique', txt:'De nombreuses <b>voies de commerce</b> y arrivent, avec une rivière et des canaux. On y trouve les <b>souks</b> (les marchés)…' },
    { img:'fondouk', t:'Les fondouks', txt:'… et les <b>fondouks</b>, les <b>entrepôts</b> où les marchands déposent leurs marchandises et logent avec leurs bêtes.' },
    { img:'damas', t:'Une capitale religieuse', txt:'C’est une <b>capitale religieuse</b> : la <b>Grande mosquée</b> du calife, de nombreuses <b>mosquées</b>, mais aussi des <b>églises</b> et des <b>synagogues</b>, car juifs et chrétiens y vivent aussi.' },
    { img:'sagesse', t:'Une capitale culturelle', txt:'C’est une <b>capitale culturelle</b> : des <b>bibliothèques</b> et des <b>madrasas</b>, les écoles religieuses et de droit.' },
    { img:'sciences', t:'Le savoir à Bagdad', txt:'À Bagdad, la <b>Maison de la sagesse</b> est une immense bibliothèque.', savais:'Des savants y traduisent en arabe les livres grecs, perses et indiens, et font avancer les <b>mathématiques</b> (le mot « algèbre » vient de l’arabe <i>al-jabr</i>), l’<b>astronomie</b> (avec l’astrolabe) et la <b>médecine</b>. Le <b>papier</b>, venu de Chine, s’y répand.' },
    { img:'hammam', t:'Les hammams', txt:'On y trouve aussi de nombreux <b>bains publics</b> : les <b>hammams</b>.' } ],
  mots:[['Souk', 'Marché.'], ['Fondouk', 'Entrepôt des marchands (on y loge aussi).'], ['Madrasa', 'École religieuse et de droit.'], ['Hammam', 'Bain public.'], ['Citadelle', 'Forteresse qui protège la ville et le pouvoir.']],
  tri:{ consigne:'Range chaque lieu selon sa fonction.', cols:['Politique', 'Économique', 'Religieuse', 'Culturelle et loisir'], items:[['Citadelle', 0], ['Remparts', 0], ['Souk', 1], ['Fondouk', 1], ['Grande mosquée', 2], ['Église', 2], ['Synagogue', 2], ['Bibliothèque', 3], ['Madrasa', 3], ['Hammam', 3]] },
  quiz:[
    { q:'Qu’est-ce qu’un souk ?', c:['Un marché', 'Un bain public', 'Une école', 'Une forteresse'], ind:'On y achète des épices et des tissus.', ex:'Le souk est le marché.' },
    { q:'Qu’est-ce qu’un fondouk ?', c:['Un entrepôt des marchands', 'Une salle de prière', 'Un tribunal', 'Un palais'], ind:'Les caravanes y déchargent leurs marchandises.', ex:'Un entrepôt où les marchands déposent leurs marchandises.' },
    { q:'Qu’est-ce qu’un hammam ?', c:['Un bain public', 'Une bibliothèque', 'Un marché couvert', 'Un rempart'], ind:'Il y a de la vapeur et de l’eau chaude.', ex:'Un bain public.' },
    { q:'Pourquoi trouve-t-on des églises et des synagogues à Damas ?', c:['Des chrétiens et des juifs y vivent aussi', 'Ce sont des musées', 'Les califes y prient', 'Ce sont des entrepôts'], ind:'Souviens-toi : les califes protègent certaines religions.', ex:'Des chrétiens et des juifs vivent dans la ville.' },
    { q:'Une madrasa est…', c:['une école religieuse et de droit', 'un bain public', 'un marché', 'une porte de la ville'], ind:'On y étudie.', ex:'Une école religieuse et de droit.' } ] },

{ id:6, ico:'🕌', coul:'#0e7c86', titre:'La mosquée des Omeyyades', court:'La mosquée', pb:'Quel est le plan classique d’une mosquée ?',
  feuilles:['Fondée par al-Walid Ier (706-715)', 'Fontaine aux ablutions', 'Minaret et muezzin', 'Mur de la qibla, vers La Mecque', 'Mihrab et minbar', '1258 : les Mongols prennent Bagdad'],
  cartes:[
    { img:'damas', t:'Une mosquée de calife', txt:'La <b>mosquée de Damas</b> a été fondée par <b>al-Walid Ier</b>, calife de la première dynastie musulmane, les <b>Omeyyades</b>, dans sa capitale, entre <b>706 et 715</b>. Sa cour est entourée d’arcades et décorée de <b>mosaïques dorées</b> : des arbres, des rivières, des palais, mais <b>ni hommes ni animaux</b>.' },
    { img:'ablutions', t:'La cour', txt:'Dans la cour, la <b>fontaine aux ablutions</b> donne l’eau pour se purifier avant la prière. Le <b>minaret</b> est la tour d’où le <b>muezzin</b> appelle à la prière.' },
    { img:'priere', t:'La salle de prière', txt:'Dans la salle de prière, le <b>mur de la qibla</b> indique la direction de <b>La Mecque</b>. Dans ce mur, le <b>mihrab</b> est une niche qui symbolise la présence du Prophète Muhammad ﷺ. À côté, le <b>minbar</b> est la chaire d’où l’<b>imam</b> fait le prêche.' },
    { img:'fin', t:'Conclusion : 1258', txt:'En <b>1258</b>, les <b>Mongols</b> prennent <b>Bagdad</b> et mettent fin à l’<b>empire abbasside</b>.' } ],
  mots:[['Ablutions', 'Lavage pour se purifier avant la prière.'], ['Minaret', 'Tour d’où le muezzin appelle à la prière.'], ['Qibla', 'Direction de La Mecque.'], ['Mihrab', 'Niche dans le mur de la qibla.'], ['Minbar', 'Chaire de l’imam pour le prêche.']],
  plan:true,
  quiz:[
    { q:'Qui a fondé la mosquée de Damas ?', c:['Le calife al-Walid Ier', 'Le calife al-Mansour', 'Les Mongols', 'L’empereur byzantin'], ind:'Un calife omeyyade, au début du VIIIe siècle.', ex:'Al-Walid Ier, entre 706 et 715.' },
    { q:'À quoi sert le minaret ?', c:['À appeler à la prière', 'À se laver', 'À faire le prêche', 'À montrer la direction de La Mecque'], ind:'C’est une tour, le muezzin y monte.', ex:'C’est la tour d’où le muezzin appelle à la prière.' },
    { q:'Que montre le mur de la qibla ?', c:['La direction de La Mecque', 'L’entrée de la mosquée', 'Le palais du calife', 'Le marché'], ind:'Les fidèles prient tournés vers lui.', ex:'La direction de La Mecque.' },
    { q:'Le minbar est…', c:['la chaire de l’imam pour le prêche', 'la niche dans le mur de la qibla', 'la fontaine de la cour', 'la tour de l’appel'], ind:'Un escalier en bois, à côté du mihrab.', ex:'La chaire d’où l’imam fait le prêche.' },
    { q:'Le mihrab est…', c:['une niche dans le mur de la qibla', 'une tour', 'une fontaine', 'une chaire en bois'], ind:'Il est creusé dans le mur.', ex:'Une niche dans le mur de la qibla.' },
    { q:'Qui met fin à l’empire abbasside en 1258 ?', c:['Les Mongols', 'Les Byzantins', 'Les Francs', 'Les Omeyyades'], ind:'Des cavaliers venus des steppes d’Asie.', ex:'Les Mongols prennent Bagdad en 1258.' } ] }
],

/* ---------- le tableau du calife (page 39 du livre) ---------- */
calife:{ consigne:'Range chaque étiquette dans la bonne ligne du tableau.', cols:['Pouvoirs du calife', 'Prestige du calife', 'Gouvernement dans la capitale', 'Gouvernement dans les provinces'],
  items:[['Conquérant militaire', 0], ['Protéger et répandre l’islam', 0], ['Fonder des villes', 0], ['Recevoir le peuple en audience', 0], ['Nommer les fonctionnaires', 0],
         ['Victoires militaires', 1], ['Reçoit des impôts', 1], ['Crée une capitale monumentale', 1], ['Le peuple lui obéit', 1],
         ['Gouverne avec le vizir et une administration', 2], ['Nomme les émirs', 3], ['Nomme les cadis', 3]] },

/* ---------- la frise ---------- */
frise:[
  [622, 'L’Hégire : départ pour Médine'], [630, 'Muhammad ﷺ prend La Mecque'], [632, 'Début des conquêtes'], [661, 'Les Omeyyades à Damas'],
  [706, 'Début de la mosquée de Damas'], [750, 'Les Abbassides au pouvoir'], [762, 'Fondation de Bagdad'], [800, 'Les Aghlabides à Kairouan'],
  [909, 'Les Fatimides (Le Caire)'], [929, 'Le califat de Cordoue'], [1258, 'Les Mongols prennent Bagdad'] ],

/* ---------- la carte : ce qu'il faut savoir placer ---------- */
carte:[['Bagdad', 'la capitale des Abbassides'], ['Damas', 'la capitale des Omeyyades'], ['La Mecque', 'une ville sainte'], ['Médine', 'la ville de l’Hégire'], ['Jérusalem', 'une ville sainte'],
  ['Le Caire', 'la capitale des Fatimides'], ['Cordoue', 'la capitale d’Al-Andalus'], ['Kairouan', 'la ville des Aghlabides, en Tunisie'], ['Constantinople', 'la capitale de l’Empire byzantin']],

/* ---------- le plan de la mosquée ---------- */
plan:[['Fontaine aux ablutions', 'Eau pour se purifier à l’entrée'], ['Minaret', 'Tour d’appel à la prière par le muezzin'], ['Mur de la qibla', 'Mur indiquant la direction de La Mecque'],
  ['Minbar', 'Chaire pour le prêche de l’imam'], ['Mihrab', 'Niche dans le mur de la qibla'], ['Cour', 'Grand espace à ciel ouvert, entouré d’arcades'], ['Salle de prière', 'Grande salle aux colonnes, tournée vers la qibla']]
};
