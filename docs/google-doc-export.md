# Prérequis

- Première version du jeu déployée sur la borne (ex : un seul niveau). 

# Questions posées

- Qu’est ce qui différencie votre jeu de \[*jeu similaire trouvé par une IA*\] ?

—

Meuzeret : “J'analyserai le jeu avec une IA” \-\> on peut piéger son IA. 

# Site web

## Front public

Contenu :

- Présentation du jeu.   
- Classement.   
- Voir en direct les joueurs sur borne.   
- Déclencher des actions qui auront des conséquences en direct sur la borne.   
- Intégration Unity pour pouvoir jouer au jeu sur le site.   
- Quelques statistiques.   
- Présentation de l’équipe et du processus de production/création.   
- Lien vers Sparkly.   
- Lore / bestiaire.   
- Commentaires sur le jeu (pour mettre un commentaire : via un QRcode sur la borne ou directement sur le site).   
- Affluence de la borne. 

## Admin

Contenu : 

- Statistiques de fréquentation (site et jeu).   
- Statistiques métier (chiffres, cartographie avec heatmaps, etc).   
- Interrupteurs (désactiver certains niveaux, fonctionnalités, etc).   
- Variables modifiables (pour l’équilibrage).   
- Modération des avis / profils.   
- Voir les détails de chaque partie. 

## Autres features

Internationalisation. 

# Lore

Les anciens, première race apparue sur Terre, née pour alimenter la planète, en développant des concepts, en clair : des êtres vivants.

La création et l’aboutissement de ces projets demandait beaucoup de ressources, les moyens de récupération 

Les industries sont présentes ici pour récupérer les ressources précieuses des anciens, ils s’en récupèrent une énergie illimité et des métaux rares, 

La zone accueille une mine, une fonderie et un laboratoire ; travaillant tous ensembles ils s'autoalimente  

Le pourquoi du jeu : les anciens vénéraient et nourrissait un dieu, en contrepartie, il les protégeait, cependant, depuis leur disparition, Ce dieu viens à être abandonné depuis des centaines de millions d’années,La perte de son peuple plus la faim vinrent corrompre l’énergie de ce dieu qui commença à corrompre à son tour la faune et la flore de ce monde, et 3 entités en particulier furent touchées bien plus que les autres, ils devinrent alors les 3 Piliers (Nos 3 boss) de cette corrosion, à leur tour, ils commencèrent à corrompre les zones dans lesquels ils se trouvaient, une fois ces 3 entitées vaincu, la voie vers l’épreuve final s’ouvrira et décidera du destin du monde, et de ce que les anciens ont laissé derrière eux…

- Téléporteurs : technologie d’attrac  
- Tion (pour utiliser la mécanique d’aimants).   
- Utiliser du billboarding pour faire par exemple les arbres du décors (= uniquement un plan 2D qui s’oriente en direct face à la caméra, donc économie totale de géométrie 3D). C’est ce que fait par exemple [https\://slowroads.io/](https://slowroads.io/#A2-c2b4d896@0.78)  

[sparkly.lbalocchi.fr](http://sparkly.lbalocchi.fr) 

Imposés : 

- Support : borne d’arcade.   
- Personnage : aimant.   
- Emotion : défoulement.   
- Type de jeu : donjon / aventure. 

Un jeu de type aventure avec du démontage de monstres sur la borne d’arcade avec (aimant), Boss, Boss cachés.

personnage:   
pouvoirs magnétique  
Attirer des objets métalliques et les repousser.   
créer des explosions magnétique  
attaque ultime: Magne-Nova

Jeu en 3D en TPS. 3 niveaux à difficulté croissante et 1 niveau Ultime (caché)  
Univers / thème : forêt / industriel / anciens. 

ID nom du jeu :   
FerrousWarrior, NervousField, Fantasik, FerrousKnight, MagnetRuins, Runitic, IronRune, Feryfield.   
Caméra:  
![][image1]  
mapping:

Demande assets 3D :   

Etan :  
Pilier géant penché remix de : 

Arches géante incomplète remix de : 

Ulysse :  
Monolithes (rôle de tours de garde, surveillance, dans des tons noir/violet) ![][image2]

# Lobby / Intro

La Ville  
Ville de départ avec zone de tutoriel rapide environ 1 minutes   
test de mécanique attaque, mouvement, combat.  
Une fois passé on arrive à la zone ouverte avec les trois donjon directement pour être lancé dans le jeu le plus vite possible   
Les donjons peuvent être fait des n’importe quel ordre

# Zone Première / Easy

Croisement entre nature (paysages de fjords scandinaves brumeux, meurtris par l’exploitation des ressources naturelles) et industries progressives (plusieurs petits bâtiments et/ou une industrie souterraine). \-\> Départ dans un environnement naturel ouvert (niv 1\) et avancée progressive dans les tréfonds des industries (niv suivants). Quelques montres en surface, au début du niveau. 

Map : 

1. Chemin en forêt, montant légèrement.   
2. Plateau avec vue large sur les montagnes, les fjords et des carrières.   
3. Forêt à nouveau, sur un chemin descendant, devenant de plus en plus inquiétant.  
4. Entrée dans la grotte industrielle. 

Le niveau est ponctué de débris métalliques et de monstres. 

Demandes prioritaires créa :   
Design du niveau (taille, chemins), forêt scandinave, entrée de grotte industrielle, rails et chariot. 

**Ennemis :** 

**Robot de surveillance**

Des unités de surveillance autonomes réparties sur l'ensemble de la carte. Leur fonction principale est de détecter toute intrusion et de protéger les infrastructures d'exploitation.

* **Détection :** restent en veille jusqu'à ce qu'un joueur entre dans leur champ de vision.  
* **Attaque :** utilisent des armes à distance intégrées à leur structure pour tirer sur les intrus détectés.  
* **Apparence :** machines de surveillance de taille humaine, au design non humanoïde. Leur partie supérieure volumineuse regroupe plusieurs caméras, capteurs et systèmes d'armement. Elles peuvent être montées sur un châssis mécanique mobile.

**Robot minier**

Des unités industrielles initialement conçues pour l'extraction de minerai et l'excavation dans les carrières. Bien qu'elles ne soient pas destinées au combat, leurs outils de forage représentent un danger majeur à courte portée.

* **Attaque :** utilisent leurs foreuses hydrauliques et leurs pinces pour infliger de lourds dégâts au corps à corps, tout en projetant des éclats de roche.  
* **Apparence :** engins mécaniques non humanoïdes de taille humaine, montés sur chenilles, équipés de bras articulés terminés par des foreuses rotatives, des projecteurs haute intensité et un blindage industriel usé par la poussière.

**Robot d’intervention**

De petites unités autonomes déployées en groupes de dix depuis des spawners. Elles constituent la seconde ligne de défense des sites d'exploitation et interviennent lorsqu'une intrusion est confirmée.

* **Déploiement :** apparaissent par essaims de dix unités à partir de structures de génération dédiées.  
* **Comportement :** poursuivent activement les intrus et les attaquent au contact.  
* **Apparence :** petits robots compacts et non humanoïdes, conçus pour se déplacer rapidement. Leur structure basse et robuste privilégie la mobilité, avec des appendices mécaniques adaptés aux attaques rapprochées.

![][image3] 

![][image4]![][image5]  
![][image6]![][image7]  
![][image8]![][image9]![][image10]![][image11]

—

# Zone Medium

\*  
**Cénote de Génésia (Caverne/Laboratoire en ruine des anciens)**

Inspiration Mapping :  
**![FFXIV 5.2 : des images de l'épopée, du raid d'Éden et du donjon – Final  Fantasy World][image12]![FFXIV 4.1 : des images de l'épopée, du donjon et du retour à Ivalice –  Final Fantasy World][image13]![Amaurot FFXIV][image14]![Stuck on this puzzle need help plz : r/Aniimo][image15]**  
Inspiration Boss :  
**![Zodiark \| Villains Wiki \| Fandom][image16]![Néo-Bahamut FF7 Rebirth : Comment battre et obtenir cette matéria  d'invocation au chapitre 10, dans la région de Cosmo Canyon ? - Millenium][image17]**

Boss : Proto-Skörmr 

Premier essaie des anciens dans la création d’un monstre de type “Dragon”, jugé défaillant, il fût scellé par les anciens dans le cénote de Genesia en attendant de trouver une solution pour le contrôler, hélas, les anciens disparurent bien avant que quoi que ce soit ne soit mis en place dans ce but.

attaque de base : Draco-fouet (coup de queue circulaire)  
attaque de base : Coup de griffe 

attaque chargé : Super-Flare (Lance-flamme de couleur bleu-violet)

Attaque ultime : Méga Atomnium (Plusieurs météores suivent le joueur jusqu'à toucher quelque chose, chaque explosion de météore crée une aoe de quelques mètres autour de l’impact)

Attaque ultime (2) : Final Phantasmagoria (Énorme explosion couvrant toute la map, laisse le joueur à 1pv, n’est utilisable par le boss qu’une fois par combat, après utilisation, stun du boss de 5 secondes)

Map : 

# Zone Hard

La Fonderie

Éléments: 

Pilier Centrale, Fournaise Géante, Chaudron \+ Lave, Étincelle, Dans une forêt, 3 étages, Grand balcon, Jardin externe \+ décharge (entré ou sortie).

Salle du boss : Zone expérimental, boss accrocher au mur, réseau de liquide, 10 piliers centraux, pas de lumière extérieur, grille au sol, cascade de lave.

Boss: Robot de guerre, expérience (style mewtwo), défaillant, attaque laser, missiles, charge en chute.

Concept IA:    
(très peu satisfaisant)

inspiration:  
![][image18]![][image19]![][image20]

![][image21]![][image22]![][image23]  
description map: départ dans la décharge  / Atelier / Balcon / Stockage / Fonderie / Jardin / Boss / Retour Jardin / Sortie par Ouest. 

Mapping: 

Bossroom:  
![][image24]

Ennemies: 

Forgeur: ennemie lourd se trouvant dans les ateliers et la fonderie, sont peu nombreux, beaucoup de vie, lent et ont un grand marteau, sont des sorte d’ogre ou cyclop avec des transformation corporel mécanique

transporteur: petit robot au sol avec des chenilles ayant des petit bras avec un plateau, vitesse moyenne, peu de pv, sont très nombreux, attaque en chargeant se trouve dans le stockage et la fonderie (je l’ai fait)

broyeur: similaire au transporteur visuellement, plus lourd ennemi moyen, moins rapide. Lui se trouve dans la décharge à l’entrée il attaque avec son broyeur

Fondeur: ennemie très lourd se trouvant uniquement dans la fonderie, énorme robot rouillé qui attaque avec ses poing, peu nombreux, énormément de pv, extrêmement lent et très grand (je l’ai fait)

Robot gardien model light: petit robot de défense avec des armes type pistolet, se trouve partout dans le donjon sauf la décharge

Robot gardien model heavy:  même que l’autre gardien, avec des lasers et attaque au corp à corp

Liste Créa:

Table de forge, caisse en métal, outils de déco (pinces, marteau, masse), étagère de stockage avec caisse en bois, chariot de transport, passerelle en métal (balcon), moule de forge, chaudron de lave, enclume, porte en arche triangulaire néon vert, jardin avec arbre, bûche etc… , pilier géant thème ancien et arche géante thème ancien.  
Essayer d’imaginer plus précisément la salle du boss

description chaque zone

Décharge: des hautes montagnes de déchets avec des conteneurs rouillés, on doit zigzaguer entre ces déchets où des petit robot transporte les déchets à travers la zone.

Atelier: Lieu de transformation, découpe, ajustement des détails de pièces après la fonte ; des ouvriers géant y travaille sur des grande table en métal et bloc de pierre, passez entre les pièces géantes, les outils, les caisses et les ennemies.

Balcon: zone à l’extérieur donnant un point de vue grandiose sur les prairies, vallée et la mer, il s’y trouve des robots de défenses surveillant les alentours. Juste une grande passerelle de transition.

Stockage: zone active où beaucoup de véhicules passent vite, des grandes étagères avec des caisses et des montagnes de stock de pièces terminées, il y a des convoyeurs, des robots de transport et des robots de défense qui transportent des objets.

Fonderie: zone un peu plus sombre où se trouvent des grands chaudrons remplis de métal fondu, où des ouvriers géants les versent dans des moules et fond de grandes pièces de métal. Au bout, une grande ouverture d’aération menant au jardin.

Jardin: zone de transition vaste naturel un peu brûlé par endroit avec quelque bout de métal qui traîne et au bout une grande porte qui descend sous terre menant au boss de la zone.

Boss Room: salle souterraine éclairée par des lumières verte et blanche, zone d'entraînement pour des robots de guerre, grandes vitres d’observation sur le côté Ouest et au fond de la pièce un grand robot insectoïde accroché à mur. Grille au sol avec de lave dessous, grand pilier lumineux noir et vert, emplacement d’autre robot vide et cable abimer fesant des étincelles.

# Zone Secrète

      **Aglaïa (Cité des Anciens)**

                       Symbole de la gloire passé des anciens  
De haut gratte-ciels atteignant le sommet de la caverne, des ruines de tous les côtés, des monstres échappés des labos, et le gardien de la cité, autrefois protecteur de ce peuple, maintenant seul vestige et héritage vivant des anciens. 

**Boss Final : Skatkrörmr** **\[Gardien d’Aglaia et Dieu primordial des anciens\]**

Actu 1:

Nous avons terminé de réfléchir sur la boucle du gameplay.

Le jeu commencera dans une zone de départ (=lobby) afin d’apprendre les mécaniques essentielles. Une fois cette zone terminée, le joueur arrivera dans une grande prairie où se trouvent les 3 donjons différents ; un facile, un moyen et un difficile, chacun avec leur propre thème :

- Une mine (site d'extraction de ressources).  
- Un laboratoire antique.  
- Une forge d'alliage militaire.

Chaque donjon a ses propres ennemis, qui sont majoritairement des robots ouvriers et de combat.

Chaque donjon possède un boss de fin. Une fois les boss de tous les niveaux vaincus, un quatrième donjon, auparavant caché, apparaîtra à l’entrée du lobby. Ce donjon pourra être fait en boucle, ce qui permettra de le rejouer indéfiniment pour obtenir des scores sans limites.

Chaque niveau à été dessiné et se traverse de manière linéaire, de l'entrée à la sortie, avec un boss à la fin. 

Pour le combat, nous avons fait un mapping des touches permettant 3 attaques différentes (attaque simple, attaque magnétique pour attirer et projeter des objets, et attaque ultime qui crée une explosion devant le joueur). 

Enfin, nous avons écrit un lore pour le jeu, afin de donner une cohérence à notre boucle de gameplay. Le voici, en bref : notre personnage, dernier survivant d’un peuple supérieur appelé “les anciens”, a pour mission de sauver le monde de ses ruines. En effet, le Dieu de ce monde, privé de la présence de ses fidèles, a fini par se corrompre, ce qui a mené à la corrosion du monde et des divinités qui le composent (qui sont matérialisées dans le jeu par les boss).

Inspirations : 

Ulysse :   
Strava / Squadrats / Statshunters (statistiques poussées, amas de stats presque sans fin)   
Minecraft (liberté, contemplatif)   
Jet Punk (accumuler des vraies connaissances en s’amusant, l'aspect communautaire extrêmement poussé)  
Neal.fun (ingéniosité / originalité des concepts, interfaces propres et modernes)  
Geoguessr (géographie, calque sur la réalité)  
Globalement tous les jeux .io (accessibilité, simplicité, rapidité)

Etan:   
Ultrakill (Action)  
Hollow Knight (Style/beauté)  
Geometry dash (mécaniques)  
Just Shapes and Beats (simplicité efficace)  
Trackmania (caméra, rapidité, précision)

Valentin :   
Final Fantasy (History, graphics, Ancients architecture, 3D models, Places, Designs)  
Pokémon/Showdown (monsters’s appearence,mechanic)  
Dragon Ball Xenoverse 1, 2   
Monster hunter  
Undertale

Jeu du cours 19/10 : One step from Eden (gameplay logique quadrillé et actif) 

Jeux du cours intéressants 20/10 : 

- Ape Out “Jeu avec le gorille” (dynamisme, vue du dessus).   
- Hollow knight  
- Shovel knight  
- Inside

Jeux du cours intéressants 21/10 : 

- Cuphead

Rassemblement:   
Jeu dynamique, juice pas en surplus, beaucoup de stats/scores, pas de platformer, jeu difficile, beaucoup de style dans le gameplay, récompenser les prises de risques, histoire développé(identité mémorable), jouer seul ou à plusieurs, 

Id qui pond etan:  
DoomCircle

Un jeu 3D première person qui est un jeu de survie dans un cercle (type arène en métal) où des boules de feu, de l’électricité, plein d’attaque et faut survivre, il y a des améliorations entre des phases  
Valentin (Trouver musique similaire aux liens)

- Labo : [https\://www\.youtube.com/watch?v=qbRgcKRiCF4\&list=RDqbRgcKRiCF4\&start\_radio=1](https://www.youtube.com/watch?v=qbRgcKRiCF4&list=RDqbRgcKRiCF4&start_radio=1)

proposition: [Terraria Calamity Soundtrack \| Treasures Within the Abomination (Astral Underground Theme) Extended](https://www.youtube.com/watch?v=SNNqNcofuu4)  
	      [Terraria Calamity Mod Music - "Interstellar Stomper" - Theme of Astrum Aureus](https://www.youtube.com/watch?v=-NKaXqLhN3c)

- Cité des anciens : [https\://www\.youtube.com/watch?v=iW7b8Mo\_SFU\&list=RDiW7b8Mo\_SFU\&start\_radio=1](https://www.youtube.com/watch?v=iW7b8Mo_SFU&list=RDiW7b8Mo_SFU&start_radio=1)

- Boss du Labo : (UTILISABLE)  
  https\://www\.youtube.com/watch?v=U\_ybevICAv8\&list=RDU\_ybevICAv8\&start\_radio=1

- Boss Final : 

Etan

- niveau forge fonderie : [See You In Hell](https://www.youtube.com/watch?v=x5x22Hk_Vuo)

- Forge Boss : [Terraria Calamity Mod Music - "Open Frenzy" - Theme of Ravager](https://www.youtube.com/watch?v=pSclJ-tjkYg) 