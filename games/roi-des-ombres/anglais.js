// Le jeu en anglais. Le code reste écrit en français : les textes sont traduits au moment de les afficher.
// Une ligne : français|anglais. # : un nombre. @ : un morceau, traduit à son tour. (s) : pluriel, réglé sur le premier nombre.
// La casse suit celle du français. Les lignes précises avant les générales.
const TABLE = `
Gobelin ferrailleur|Scrap goblin
Baron des rails|Rail baron
Loup d’acier|Steel wolf
Fenrage|Fenrage
Croc de guerre|War fang
Père des meutes|Father of packs
Rôdeur masqué|Masked prowler
Prince des voleurs|Prince of thieves
Fileuse de lune|Moon spinner
Dame aux mille fils|Lady of a thousand threads
Reine pourpre|Crimson queen
Impératrice des fils|Empress of threads
Loup du blizzard|Blizzard wolf
Roi du blizzard|Blizzard king
Chanteuse du gel|Frost singer
Diva de l’hiver|Winter diva
Colosse des cimes|Peak colossus
Montagne qui marche|Walking mountain
Garde d’honneur|Guard of honour
Rempart vivant|Living rampart
Veilleur aux lanternes|Lantern watcher
Phare des égarés|Beacon of the lost
Chevalier aux grands bois|Great-antlered knight
Seigneur-cerf|Stag lord
Golem de forge|Forge golem
Haut-fourneau|Blast furnace
Danseur de cendre|Ash dancer
Phénix noirci|Blackened phoenix
Forgeron des enfers|Infernal smith
Cœur de volcan|Volcano heart
Faucheur d’étoiles|Star reaper
Mante des nébuleuses|Nebula mantis
Dragon des vents|Wind dragon
Dragon tempête|Storm dragon
Dragon à deux têtes|Two-headed dragon
Dragon des trois néants|Dragon of three voids
1re évolution|1st evolution
2e évolution|2nd evolution
Son serment grandit|The oath grows stronger
@ devient|@ becomes
Niv. # : @|Lv. #: @
Bois|Wood
Loup|Wolf
II|II
III|III
IV|IV
VI|VI
VII|VII
VIII|VIII
Étain|Tin
Bronze|Bronze
Argent|Silver
Platine|Platinum
Astral|Astral
Rang Platine : le sommet.|Platinum rank: the top.
Au rang Platine : @|At Platinum rank: @
« Mes ailes n’obéissaient qu’au vent.|“My wings obeyed only the wind.
Elles t’obéiront. »|They will obey you.”
« Mes racines tiennent le monde.|“My roots hold up the world.
Elles te tiendront debout. »|They will hold you up.”
« Toutes les mers m’écoutent.|“All the seas listen to me.
Moi, je t’écoute. »|And I listen to you.”
« Personne ne m’avait éteint.|“No one had ever put me out.
Ordonne, et je brûle. »|Command, and I burn.”
« Je viens pour tout le monde.|“I come for everyone.
Pour toi, j’attendrai. »|For you, I will wait.”
« Je rallume le jour.|“I light the day again.
Désormais, c’est toi qui le commandes. »|From now on, it is yours to command.”
Il ne te craint plus.|It no longer fears you.
Il te suit.|It follows you.
Les six dieux s’inclinent devant toi|The six gods bow before you
Crédits et vie privée|Credits and privacy
Qui a fait quoi, et ce que le jeu garde|Who made what, and what the game keeps
Sceau # sur #|Seal # of #
à # : attaque, vie et or ×#|at #: attack, health and gold ×#
Sceau # sur # : attaque, vie et or ×# !|Seal # of #: attack, health and gold ×#!
Un sceau en plus dès le portail #|One more seal from gate #
# sceaux|# seals
il en reste #|# left
Attaque, vie, or ×#|Attack, health, gold ×#
Attaque, vie et or ×#|Attack, health and gold ×#
Attaque, vie et or, pour toujours|Attack, health and gold, forever
Attaque, vie et or ×#, et plus d’éclats|Attack, health and gold ×#, and more shards
Sceaux brisés|Seals broken
Sceaux et couronnes|Seals and crowns
Tout ×#|Everything ×#
Prochaine récompense : # sceaux|Next reward: # seals
Un sceau par Éveil, si tu vas assez loin|One seal per Awakening, if you go far enough
Faveurs doublées|Doubled Favours
Ciel doublé|Doubled sky
Vœux doublés|Doubled Vows
Tes Faveurs donnent deux fois plus|Your Favours give twice as much
Tes constellations donnent deux fois plus|Your constellations give twice as much
Tes Vœux rapportent deux fois plus d’éclats|Your Vows bring twice as many extra shards
# talents doublés|# talents doubled
Effet ×#|Effect ×#
Au rang # : effet ×#|At rank #: effect ×#
Encore ×# dans # rangs|Another ×# in # ranks
Talent sans limite|Unlimited talent
Talents sans limite|Unlimited talents
Tes rangs déjà appris comptent|Ranks you already have count
×# tous les # rangs|×# every # ranks
Moins chers : la différence t’est rendue en éclats|Cheaper: you get the difference back in shards
Record ! +# éclat(s)|Record! +# shard(s)
# couronne(s)|# crown~
Le Couronnement|The Coronation
Couronnement|Coronation
Le Couronnement est prêt|The Coronation is ready
Voir le Couronnement|See the Coronation
Couronne n° #|Crown no. #
record demandé : portail #|record needed: gate #
Record : portail #|Record: gate #
Tu reçois, pour toujours|You receive, forever
Éclats ×# à chaque Éveil|Shards ×# at each Awakening
Et tout ce que donne un Éveil|And everything an Awakening gives
Tu donnes|You give up
Talents sans limite : la moitié des rangs|Unlimited talents: half of the ranks
Éclats non placés : la moitié|Unspent shards: half
Et tu repars du portail 1|And you restart from gate 1
Tous tes autres talents|All your other talents
Tes compagnons, tes tenues, tes sceaux|Your companions, outfits and seals
Il manque # portails à ton record|Your record is # gates short
Me couronner|Crown me
Touche encore|Tap again
Te voilà couronné|You are crowned
Sceaux|Seals
Éclats de record|Record shards
Chaque Éveil fait aux trois quarts de ton record, ou plus loin, donne un sceau. Tous les cinq sceaux : attaque, vie et or ×2 pour toujours.|Each Awakening at three quarters of your record, or further, gives a seal. Every five seals: attack, health and gold ×2 forever.
Tous les dix rangs, leur effet double. « Mon plan » achète d’abord le moins cher.|Every ten ranks, their effect doubles. “My plan” buys the cheapest first.
Chaque nouveau portail record te donne des éclats tout de suite, sans attendre l’Éveil.|Each new record gate gives you shards right away, without waiting for the Awakening.
Au portail record 300 : attaque, vie et or ×1000 pour toujours, et plus d’éclats. En échange, la moitié des rangs sans limite et des éclats non placés.|At record gate 300: attack, health and gold ×1000 forever, and more shards. In exchange, half of your unlimited ranks and unspent shards.
Dompteur de dieux|God Tamer
Commencer|Start
Reprendre|Resume
Pause|Paused
Continuer|Continue
Fermer|Close
Annuler|Cancel
Oui|Yes
Non|No
Ouvrir|Open
Langue|Language
Français|French
Anglais|English
Vitesse ×#|Speed ×#
Jusqu’au portail #, déjà exploré|Up to gate #, already explored
Après un Éveil, sur les portails déjà explorés|After an Awakening, on explored gates
Garder l’écran allumé|Keep screen on
Tant que le jeu est ouvert|While the game is open
Pas disponible sur cet appareil|Not available on this device
Économie de batterie|Battery saver
S’assombrit après une minute sans toucher|Dims after a minute without a touch
Moins d’effets|Fewer effects
Sans flash ni secousse|No flashes, no shaking
Son|Sound
Bruitages du jeu|Game sound effects
Sauvegarde|Save
Exporter ou importer ta partie|Export or import your game
Automatique|Automation
Les liens, les achats et les rencontres|Bonds, purchases and encounters
Rencontres|Encounters
Rencontres automatiques|Automatic encounters
Choisis une fois ce que tu réponds au marchand, aux portails fêlés, aux coffres et au rival : le jeu le fera tout seul.|Choose once how you answer the merchant, cracked gates, chests and your rival: the game will do it for you.
« Demander » : tu choisis à chaque fois, comme avant.|“Ask”: you choose every time, as before.
Dans Automatique, « Rencontres » répond pour toi au marchand, aux portails fêlés, aux coffres abandonnés et au rival.|Under Automatic, “Encounters” answers the merchant, cracked gates, abandoned chests and your rival for you.
Le jeu répond à ta place aux rencontres d’un portail.|The game answers a gate’s encounters for you.
Tes choix restent après un Éveil.|Your choices stay after an Awakening.
Le jeu achète avec ton or, sauf ta réserve.|The game buys with your gold, except your reserve.
Pas assez d’or : rien n’est acheté.|Not enough gold: nothing is bought.
Les portails fêlés|Cracked gates
« Si je suis prêt » : seulement si tu peux battre le chef.|“If I’m ready”: only if you can beat the chief.
Si tu tombes, tu ne perds rien.|If you fall, you lose nothing.
Les coffres abandonnés|Abandoned chests
Un sur trois est une Mimique : le combat se lance tout seul.|One in three is a Mimic: the fight starts by itself.
Si tu perds contre elle, tu ne perds rien.|If you lose to it, you lose nothing.
Si je suis prêt|If I’m ready
Un duel sans tes compagnons : 1 éclat et une étoile si tu gagnes.|A duel without your companions: 1 shard and a star if you win.
Si tu perds, il s’en va, rien de plus.|If you lose, he leaves, nothing more.
Étoile|Star
Répondre tout seul|Answer automatically
Nouvelle partie|New game
Tout recommencer depuis le début|Start all over again
Retour à l’atelier|Back to the arcade
Réglages|Settings
Menu|Menu
Mettre à jour|Update
Mes stats|My stats
Quitter|Leave
Partie importée|Game imported

Sauvegarde partagée.|Save shared.
Partager|Share
Le partage n’a pas marché. Enregistre plutôt le fichier.|Sharing failed. Save the file instead.
Enregistrer le fichier|Save the file
Fichier « @ » envoyé dans tes téléchargements.|File “@” sent to your downloads.
Copier le code|Copy the code
Code copié. Colle-le dans un message ou une note.|Code copied. Paste it in a message or a note.
Copie impossible ici : le code est affiché en bas, copie-le à la main.|Copying is blocked here: the code is shown below, copy it by hand.
Colle le code ici|Paste the code here
Code de sauvegarde|Save code
Ce fichier est trop gros pour être une sauvegarde.|This file is too big to be a save.
Impossible de lire ce fichier.|This file can’t be read.
Choisir un fichier|Choose a file
Lire le code|Read the code
Exporter ta partie|Export your game
Importer une partie|Import a game
Reprendre la partie d’avant (portail #)|Restore the previous game (gate #)
En ce moment|Right now
À importer|To import
Remplacer ma partie|Replace my game
Pas assez de place sur l’appareil. Ta partie n’a pas changé.|Not enough space on the device. Your game has not changed.
Remplacer ta partie ?|Replace your game?
Sauvegarde du|Save from
date inconnue|unknown date
Ta partie actuelle est gardée de côté : tu pourras la reprendre depuis cet écran.|Your current game is set aside: you can restore it from this screen.
Nouvelle partie ?|New game?
Tout repart de zéro : portail, or, armes, tenues, compagnons, refuge et guilde. Voici ta partie en ce moment :|Everything restarts from zero: gate, gold, weapons, outfits, companions, refuge and guild. Here is your game right now:
Elle est gardée de côté : tu pourras la reprendre dans Réglages, Sauvegarde.|It is set aside: you can restore it in Settings, Save.
Une seule partie est gardée. Celle du portail #, déjà de côté, sera perdue.|Only one game is kept. The one from gate #, already set aside, will be lost.
Garder ma partie|Keep my game
Oui, tout recommencer|Yes, start over
Vraiment tout recommencer ?|Really start over?
Tu es au portail #. Tu vas revenir au portail 1, sans rien.|You are at gate #. You will go back to gate 1 with nothing.
Non, garder ma partie|No, keep my game
Rien à lire : colle le code ou choisis un fichier.|Nothing to read: paste the code or choose a file.
Ce n’est pas une sauvegarde de Dompteur de dieux.|This is not a God Tamer save.
Le code est incomplet ou abîmé. Exporte-le une nouvelle fois.|The code is incomplete or damaged. Export it again.
Le code est abîmé.|The code is damaged.
Cette sauvegarde est abîmée.|This save is damaged.
Cette sauvegarde vient d’une version plus récente. Recharge le jeu puis réessaie.|This save comes from a newer version. Reload the game and try again.
Cette sauvegarde contient des choses inconnues ici. Recharge le jeu puis réessaie.|This save contains things unknown here. Reload the game and try again.
Portail|Gate
Record|Best
Niveau du héros|Hero level
Meilleur compagnon|Best companion
Éveils|Awakenings
Étage de la Tour|Tower floor

Affichage et confort|Display and comfort
Écran, batterie, effets, dégâts, symboles, une main|Screen, battery, effects, damage, symbols, one hand
Chiffres de dégâts|Damage numbers
Tous les coups|Every hit
Seulement les critiques et la Technique|Only criticals and the Skill
Aucun chiffre sur les monstres|No numbers on monsters
Tous|All
Gros|Big
Aucun|None
Symboles|Symbols
Un signe en plus de la couleur|A sign on top of the colour
Jeu à une main|One-handed play
Les boutons du haut viennent sous le pouce|Top buttons move under your thumb
Boutons sous le pouce gauche|Buttons under your left thumb
Boutons sous le pouce droit|Buttons under your right thumb
Gauche|Left
Droite|Right
Retour|Back
Bestiaire|Bestiary
# / # cartes|# / # cards
Légendaires|Legendary
Épiques|Epic
Rares|Rare
Bestiaire complet !|Bestiary complete!
Page complète !|Page complete!
Tenue portée|Outfit worn
Porter cette tenue|Wear this outfit
Meilleure|Best
Déjà la meilleure !|Already the best!
Meilleure équipe|Best team
Pour @|For @
Touche pour passer|Tap to skip
On ne dompte pas un dieu.|No one can tame a god.
Personne ne le lui avait dit.|Nobody had told the tamer.
Le menu|The menu
Tous les lieux sont ici, et un point rouge dit qu’une récompense t’attend.|Every place is here, and a red dot means a reward is waiting.
Comment jouer|How to play
Ton héros se bat tout seul. Dépense ton or dans Force et Vitalité, et tape l’ennemi pour aider. Garde le doigt sur « Améliorer » pour acheter vite.|Your hero fights alone. Spend your gold on Strength and Vitality, and tap the enemy to help. Hold your finger on “Upgrade” to buy fast.
Quand la Technique est pleine, touche-la. Quand un gardien est vaincu, apprivoise-le : il te suivra.|When the Skill is full, tap it. When a guardian is beaten, tame it: it will follow you.
Change ici ce que tu vois et comment tu tiens l’appareil.|Change what you see and how you hold the device.
Rien de tout cela ne change la difficulté.|None of this changes the difficulty.
Choisis ce que devient chaque monstre vaincu qui veut te suivre : demander, garder ou libérer.|Choose what happens to each beaten monster that wants to follow you: ask, keep or set free.
Pratique quand tu laisses le jeu tourner.|Handy when you leave the game running.
Achats automatiques|Automatic purchases
Le jeu achète pour toi ce que tu coches, la moins chère d’abord.|The game buys what you tick, cheapest first.
Tu peux mettre une part de ton or de côté pour le marchand.|You can set aside a share of your gold for the merchant.
Chaque monde a cinq portails, et un gardien au cinquième.|Each world has five gates, with a guardian at the fifth.
Après le sixième monde, le voyage recommence avec des monstres plus forts.|After the sixth world, the journey starts again with stronger monsters.
Une carte par monstre apprivoisé. Touche une carte pour la voir en grand.|One card per tamed monster. Tap a card to see it larger.
Un compagnon|A companion
Un compagnon gagne de l’XP au combat et évolue aux niveaux 10 et 25.|A companion earns XP in battle and evolves at levels 10 and 25.
Finis les trois pour gagner le coffre. Le septième est doré : tout y est doublé. Pas finies ? Elles t’attendent un jour de plus.|Finish all three to earn the chest. The seventh is golden: everything is doubled. Not done? They wait one more day.
Glisse ton doigt sur la carte pour la faire pencher.|Slide your finger over the card to tilt it.
Glisse ton doigt sur la carte pour la faire pencher. Le cœur en fait une favorite : « Meilleure » la garde toujours.|Slide your finger on the card to tilt it. The heart makes it a favorite: “Best” always keeps it.
Ton héros|Your hero
Regarde tes tenues en grand, et porte celle que tu veux.|See your outfits up close, and wear the one you like.
Le bonus se choisit à part : porte l’une, garde le bonus d’une autre.|The bonus is a separate choice: wear one, keep the bonus of another.
Un bonus grandit à chaque nouvelle tenue.|A bonus grows with each new outfit.
Bonus gardé|Bonus kept
Tu gardes le bonus : @|You keep the bonus: @
La porter|Wear it
Prendre son bonus|Take its bonus
Si tu prends son bonus|If you take its bonus
Bonus|Bonus
Des dompteurs frappent à la porte quand tu avances. Chacun donne un bonus permanent.|Tamers knock at the door as you advance. Each one gives a permanent bonus.
Ils montent de rang en travaillant, même quand tu ne joues pas.|They rank up by working, even while you’re not playing.
Les quêtes|Quests
Trois quêtes par jour, et tu peux en changer une.|Three quests a day, and you can change one.
Un combat par étage, avec une règle spéciale à chaque fois.|One fight per floor, with a special rule each time.
Tous les dix étages, une relique au bonus permanent. Perdre ne coûte rien.|Every ten floors, a relic with a permanent bonus. Losing costs nothing.
Dix salles à la suite, sans reprendre de vie. Tu choisis tes portes et tes pouvoirs.|Ten rooms in a row, with no healing between. You choose your doors and powers.
Trois pouvoirs de la même famille donnent un pacte très fort.|Three powers of the same family give a very strong pact.
Les duels|Duels
Glisse pour esquiver, touche quand l’anneau se ferme pour parer.|Swipe to dodge, tap when the ring closes to parry.
Ta force ne compte pas : seule ton adresse.|Your power doesn’t count: only your skill.
Le siège|The siege
Tous tes compagnons se battent ensemble : trois vagues, puis un chef.|All your companions fight together: three waves, then a chief.
Remplis la jauge et lance l’assaut au bon moment.|Fill the gauge and charge at the right moment.
Enregistre jusqu’à quatre équipes et sors-les d’un seul toucher.|Save up to four teams and send them out with one tap.
Deux compagnons d’un duo sortis ensemble donnent un bonus en plus.|Two companions of a duo sent out together give an extra bonus.
Tes compagnons au repos partent pour toi, même jeu fermé : or, bénédiction ou niveaux et liens.|Your resting companions leave for you, even with the game closed: gold, a blessing, or levels and bonds.
Ceux qui sont à l’aise dans un lieu rapportent moitié plus. « Récupérer et renvoyer » fait repartir les mêmes.|Those at ease in a place bring back half as much again. “Collect and resend” sends the same ones out again.
De l’or, comme si tu combattais à deux endroits|Gold, as if you were fighting in two places
Une bénédiction pour tous tes compagnons|A blessing for all your companions
Ils rattrapent ton équipe et ramènent un lien|They catch up with your team and bring back a bond
Récupérer et renvoyer|Collect and resend
Tout envoyer|Send them all
Bénédiction : compagnons +25 % encore @|Blessing: companions +25% for @ more
Compagnons +25 % pendant @|Companions +25% for @
Bénédiction|Blessing
TES COMPAGNONS FRAPPENT 25 % PLUS FORT|YOUR COMPANIONS HIT 25% HARDER
Autant que @ de tes combats|As much as @ of your fights
@ passe du niveau # au #|@ goes from level # to #
# lien(s), # % d’en avoir un nouveau|# bond~, #% chance of a new one
À l’aise : @ ou @|At ease: @ or @
@ niv. # → #, et # autres|@ lv. # → #, and # more
@ niv. # → #, et # autre|@ lv. # → #, and # more
@ niv. # → #|@ lv. # → #
Voir la fresque|See the mural
Mur d’armes|Weapon wall
Tes seize armes. Un creux dans la pierre attend celle qu’il te manque.|Your sixteen weapons. A hollow in the stone waits for each one you’re missing.
Touche une arme pour voir sa force et sa Technique, puis porte-la si tu veux.|Tap a weapon to see its power and its Skill, then wear it if you like.
Toutes tes armes sont là !|All your weapons are here!
Les creux attendent encore leur arme|The hollows still wait for their weapon
Portée|Worn
C’est celle que tu portes|This is the one you wear
Comparer|Compare
Deux compagnons face à face. Le vert montre le meilleur des deux.|Two companions face to face. Green shows the better of the two.
Si l’une est sortie et l’autre au repos, tu peux les échanger d’un doigt.|If one is out and the other resting, you can swap them with one tap.
Au repos|Resting
Sortir @ à la place|Bring out @ instead
# expéditions rentrées : touche ici|# expeditions back: tap here
Expédition rentrée : touche ici|Expedition back: tap here
# équipes rentrées|# teams are back
TOUT EST RÉCUPÉRÉ, ELLES REPARTENT|ALL COLLECTED, THEY SET OFF AGAIN
Chercher dans l’aide|Search the help
Un mot : essence, éveil, or…|A word: essence, gold…
Mot à chercher|Word to search
Rien trouvé. Essaie un autre mot, ou touche un sujet :|Nothing found. Try another word, or tap a topic:
Ou touche un sujet :|Or tap a topic:
Libérer un monstre donne de l’essence, et chaque essence rend ton attaque plus forte pour toujours.|Setting a monster free gives essence, and each essence makes your attack stronger forever.
Un gardien vaincu peut te suivre. Apprivoise-le pour en faire un compagnon, ou libère-le pour gagner de l’essence.|A beaten guardian can follow you. Tame it to make it a companion, or set it free for essence.
La jauge se remplit au combat. Quand elle est pleine, touche le bouton : un énorme coup, avec un nom différent pour chaque arme.|The gauge fills as you fight. When it’s full, tap the button: a huge blow, with a different name for each weapon.
Forge et étoiles|Forging and stars
La forge s’achète avec de l’or. Une étoile se gagne en trouvant une arme que tu as déjà. À 8 étoiles, l’arme s’éveille : son aura double et un œil s’ouvre.|Forging costs gold. You earn a star by finding a weapon you already own. At 8 stars the weapon awakens: its aura doubles and an eye opens.
S’ÉVEILLE : SON ŒIL S’OUVRE|AWAKENS: ITS EYE OPENS
Éléments|Elements
« Craint » en haut de l’écran dit quel élément fait plus de dégâts dans ce monde. Sors un compagnon de cet élément.|“Weak to” at the top tells which element deals more damage in this world. Bring out a companion of that element.
Évolutions|Evolutions
Un compagnon évolue aux niveaux 10 et 25. Il change de nom et devient bien plus fort à chaque fois.|A companion evolves at levels 10 and 25. It changes its name and gets much stronger each time.
Un compagnon en double|A duplicate companion
Apprivoiser un monstre que tu as déjà nourrit le tien : il gagne beaucoup d’XP.|Taming a monster you already have feeds yours: it gains a lot of XP.
Un monstre marqué d’un sceau d’or, plus rare. Il frappe plus fort que les autres de son espèce.|A rarer monster, marked with a golden seal. It hits harder than others of its kind.
Le cœur sur la carte d’un compagnon. « Meilleure » et le mode automatique ne le rangent jamais.|The heart on a companion’s card. “Best” and automatic mode never put it away.
Ouvre la carte d’un compagnon, puis « Comparer ». Le vert montre le meilleur.|Open a companion’s card, then “Compare”. Green shows the better one.
Le sanctuaire la donne : tous tes compagnons frappent 25 % plus fort. Elle ne s’use que quand tu joues.|The sanctuary gives it: all your companions hit 25% harder. It only runs down while you play.
Portail trop dur|Gate too hard
Trône fendu|Cracked throne
Trône fendu : il grandit au #er Éveil|Cracked throne: it grows at Awakening #
Trône éveillé|Awakened throne
Trône éveillé : il grandit au #e Éveil|Awakened throne: it grows at Awakening #
Trône d’épines|Throne of blades
Trône d’épines : il grandit au #e Éveil|Throne of blades: it grows at Awakening #
Trône ailé|Winged throne
Trône ailé : il grandit au #e Éveil|Winged throne: it grows at Awakening #
Trône du dompteur|Tamer’s throne
Trône du dompteur : il est à son sommet|Tamer’s throne: it is at its peak
# ÉVEIL  ·  TON TRÔNE GRANDIT|# AWAKENING  ·  YOUR THRONE GROWS
# ÉVEILS  ·  TON TRÔNE GRANDIT|# AWAKENINGS  ·  YOUR THRONE GROWS
+# niv.|+# lv.
Acheter vite|Buy fast
Garde le doigt sur « Améliorer » : les niveaux s’enchaînent, de plus en plus vite. Lâche pour arrêter.|Hold your finger on “Upgrade”: levels keep coming, faster and faster. Let go to stop.
Trône|Throne
Une fois posé au refuge, il grandit avec tes Éveils : au 1er, au 3e, au 6e et au 10e.|Once placed in the refuge, it grows with your Awakenings: at 1, 3, 6 and 10.
Ma journée|My day
Et ta journée|And your day
En vert : mieux qu’hier|In green: better than yesterday
Reviens demain pour comparer avec aujourd’hui|Come back tomorrow to compare with today
Portails passés|Gates cleared
Gardiens vaincus|Guardians beaten
Niveaux gagnés|Levels gained
Armes trouvées|Weapons found
Or gagné|Gold earned
Compagnons apprivoisés|Companions tamed
hier : @|yesterday: @
Ton plus beau moment|Your best moment
Il est encore à écrire|Still to be written
Compagnons apprivoisés aujourd’hui|Companions tamed today
Aucun pour l’instant. Le bestiaire te dit où chercher.|None yet. The bestiary tells you where to look.
et # de plus|and # more
Tout ce que tu as fait depuis minuit : portails, monstres, compagnons et or.|All you have done since midnight: gates, monsters, companions and gold.
En vert, ce qui dépasse déjà ta journée d’hier.|In green, what already beats yesterday.
Dans le menu, ouvre le Journal puis « Ma journée » : tout ce que tu as fait aujourd’hui, comparé à hier.|In the menu, open the Journal then “My day”: all you did today, compared with yesterday.
Verrouiller|Lock
Verrou d’écran|Screen lock
Un monstre attend ton choix|A monster awaits your choice
Garde le doigt sur le cadenas pour déverrouiller|Keep your finger on the padlock to unlock
Dans les réglages, « Verrouiller » laisse le jeu tourner seul sans que les touches comptent. Garde le doigt sur le cadenas pour revenir.|In settings, “Lock” lets the game run on its own while touches do nothing. Keep your finger on the padlock to come back.
Bon moment pour l’Éveil|Right time to awaken
Réserve d’or|Gold reserve
Aucune|None
Mon plan|My plan
Actif|On
Arrêté|Off
Plan conseillé|Suggested plan
Remplacer par le plan conseillé|Replace with the suggested plan
Au plan : rang #|To plan: rank #
Tes éclats achètent ces talents tout seuls, de haut en bas.|Your shards buy these talents by themselves, top to bottom.
# à # sur #|# to # of #
Touche « Au plan » sous un talent pour l’ajouter ici.|Tap “To plan” under a talent to add it here.
Jusqu’au rang #  ·  # éclat(s)|Up to rank #  ·  # shards
D’abord : @|First: @
Le plan est arrêté : touche « Arrêté » pour le lancer.|The plan is off: tap “Off” to start it.
Plan de talents|Talent plan
# talents appris|# talents learned
Un talent appris|One talent learned
Ton plan : # talents appris|Your plan: # talents learned
Ton plan : un talent appris|Your plan: one talent learned
Les mondes ont changé : @|The worlds have changed: @
Lune rouge|Red moon
Grand hiver|Great winter
Monde brisé|Broken world
Nuit d’étoiles|Starry night
Mondes changés|Changed worlds
Choisis l’ordre une fois : tes éclats achètent ces talents tout seuls, dès qu’il y en a assez.|Choose the order once: your shards buy these talents by themselves, as soon as there are enough.
« Plan conseillé » remplit la liste pour toi. Tu peux toujours apprendre un talent à la main.|“Suggested plan” fills the list for you. You can still learn a talent by hand.
Dans l’Éveil, « Mon plan » achète tes talents tout seul, dans l’ordre que tu as choisi.|In the Awakening, “My plan” buys your talents by itself, in the order you chose.
Après chaque Éveil, les mondes prennent un autre visage : lune rouge, grand hiver, monde brisé, nuit d’étoiles.|After each Awakening, the worlds change: red moon, great winter, broken world, starry night.
C’est le bon moment|Now is the right time
Tu es tombé au portail # : t’éveiller maintenant te fait avancer plus vite.|You fell at gate #: awakening now moves you forward faster.
Encore environ # éclat(s) à gagner, vers le portail #.|About # more shard(s) to earn, around gate #.
Continue jusqu’à ta première défaite : c’est là que l’Éveil rapporte le plus.|Keep going until your first defeat: that is when awakening pays most.
Tu as # éclat(s). Ils achètent la suite tout seuls, de haut en bas.|You have # shard(s). They buy the rest by themselves, top to bottom.
L’Éveil s’ouvre au portail #|Awakening opens at gate #
C’est le moment : l’Éveil te donne +# éclat(s)|Now is the time: awakening gives you +# shard(s)
Encore environ # éclat(s) avant le bon moment  ·  Éveil : +#|About # more shard(s) before the right time  ·  Awakening: +#
Continue jusqu’à ta première défaite  ·  Éveil : +#|Keep going until your first defeat  ·  Awakening: +#
C’est le bon moment pour t’éveiller|Now is the right time to awaken
Comme tu veux|Up to you
Pousse encore un peu|Push a little further
Tes portails ralentissent : recommencer te rendra plus fort, plus vite.|Your gates are slowing down: starting over will make you stronger, faster.
Réserve : l’or que le jeu ne touche jamais|Reserve: gold the game never touches
Il n’achète qu’avec le reste. Revient à zéro après un Éveil.|It only buys with the rest. Resets to zero after an Awakening.
Tout mon or|All my gold
Protégé : @ or sur @|Protected: @ gold out of @
Dans Automatique, « Réserve » garde une somme que les achats automatiques ne touchent jamais.|Under Automatic, “Reserve” keeps a sum that automatic purchases never touch.
Avant de t’éveiller, le jeu te dit s’il vaut mieux le faire maintenant ou pousser encore, et pourquoi.|Before you awaken, the game tells you whether to do it now or push further, and why.
Tu peux mettre de côté une part de ton or, ou une somme fixe que le jeu ne touche pas.|You can set aside a share of your gold, or a fixed sum the game never touches.
Ce qui t’attend|What awaits you
Record : portail #|Best: gate #
Avance encore pour le découvrir|Go further to discover it
Des étages de plus en plus durs|Harder and harder floors
D’autres dompteurs te rejoignent|Other tamers join you
Tout recommencer, en plus fort|Start over, but stronger
Un nouveau monde et son gardien|A new world and its guardian
Son gardien revient, plus fort|Its guardian returns, stronger
Les mondes changent de visage|The worlds change their look
Voyage #|Journey #
Cauchemar : @|Nightmare: @
Éveil n° #|Awakening no. #
Étage #|Floor #
Les Quêtes|Quests
Les Duels|Duels
Le Refuge|The Refuge
La Guilde|The Guild
Le Donjon|The Dungeon
@ t’attendait|@ was waiting for you
Pendant ton absence, ce compagnon a trouvé quelque chose|While you were away, this companion found something
Un sac oublié|A forgotten bag
Une fiole d’essence|A vial of essence
Une prière ancienne|An ancient prayer
# min de bénédiction|# min of blessing
Merci !|Thank you!
Il se souvient de toi|It remembers you
Encore blessé de ta dernière vie : −# %|Still wounded from your last life: −# %
Gardien blessé|Wounded guardian
Le gardien qui arrête ta vie garde ses blessures après l’Éveil : il revient plus faible, jusqu’à 60 % en moins.|The guardian that ends your run keeps its wounds after the Awakening: it comes back weaker, by up to 60 %.
Jeu fermé, tes compagnons continuent : 70 % des gains, pendant 12 heures au plus. Après une demi-heure, l’un d’eux t’attend avec une surprise.|With the game closed, your companions carry on: 70 % of the gains, for up to 12 hours. After half an hour, one of them awaits you with a surprise.
Dans la Carte des mondes : les prochaines nouveautés, dans l’ordre.|In the World map: the next new things, in order.
Ta nouvelle vie|Your new life
Ta vie en cours|Your current life
Ta Faveur|Your Favour
Faveur|Favour
La Faveur|The Favour
Vœu|Vow
Le Vœu|The Vow
Un Vœu ?|A Vow?
Un bonus jusqu’au prochain Éveil|A bonus until your next Awakening
Un bonus gratuit jusqu’au prochain Éveil|A free bonus until your next Awakening
Un bonus à choisir pour ta nouvelle vie|A bonus to pick for your new life
Une contrainte, contre plus d’éclats|A constraint, for more shards
Une contrainte à accepter, contre plus d’éclats|A constraint to accept, for more shards
À choisir au début d’une vie|Chosen at the start of a life
À l’Éveil n° #|At Awakening no. #
Tes coups à toi|Your own hits
Dégâts des compagnons|Companion damage
Vœu du trio|Vow of the trio
Trois compagnons sortis au plus|Three companions out at most
Vœu de verre|Vow of glass
Ta vie est réduite de moitié|Your health is halved
Vœu de pauvreté|Vow of poverty
Tu gagnes un tiers d’or en moins|You earn a third less gold
Aucun vœu|No vow
Une vie sans contrainte|A life without constraint
Renoncer au vœu|Give up the vow
Touche encore pour renoncer|Tap again to give up
Valider|Confirm
Plus tard|Later
Choisir ma Faveur|Pick my Favour
Touche pour choisir ta Faveur|Tap to pick your Favour
À chaque Éveil, choisis un bonus gratuit : tes coups, tes compagnons ou ton or. Il dure jusqu’au prochain Éveil. Dès le 5e, tu en choisis deux. Tes talents restent tous ouverts.|At each Awakening, pick a free bonus: your hits, your companions or your gold. It lasts until the next Awakening. From the 5th, you pick two. All your talents stay open.
Dès le 3e Éveil : accepte une contrainte au début d’une vie pour gagner plus d’éclats. Tu peux y renoncer à tout moment.|From the 3rd Awakening: accept a constraint at the start of a life to earn more shards. You can give it up at any time.
Le bonus choisi à ton dernier Éveil|The bonus picked at your last Awakening
La contrainte que tu as acceptée pour cette vie|The constraint you accepted for this life
L’arme de réserve|The reserve weapon
Arme de réserve|Reserve weapon
Sa Technique part juste après la tienne|Its Technique fires right after yours
La Constellation|The Constellation
Constellation|Constellation
Chaque gardien vaincu allume une étoile|Each guardian beaten lights a star
Deux Faveurs|Two Favours
Tu en choisis deux à chaque vie|You pick two for each life
Choisis-en deux|Pick two
Une étoile s’allume|A star lights up
Constellation : # / 6|Constellation: # / 6
Constellation complète !|Constellation complete!
Attaque, vie et or : +# % pour toujours|Attack, health and gold: +# % forever
Constellation # / 6  ·  attaque, vie et or +# %|Constellation # / 6  ·  attack, health and gold +# %
Constellation # / 6  ·  un gardien, une étoile|Constellation # / 6  ·  one guardian, one star
Six gardiens de monde vaincus, et un bonus pour toujours|Six world guardians beaten, and a bonus forever
En réserve  ·  si tu l’équipes : attaque @|In reserve  ·  if equipped: attack @
Reprendre mes # éclats placés|Take back my # spent shards
Reprendre # éclats|Take back # shards
Touche encore pour valider|Tap again to confirm
Reprendre ses éclats|Take back shards
Quêtes d’hier, gardées pour toi|Yesterday’s quests, kept for you
Prends-les toutes : celles d’aujourd’hui arrivent aussitôt|Claim them all: today’s arrive right away
Dès le 2e Éveil, ta meilleure autre arme lance sa Technique juste après la tienne. Rien à régler.|From the 2nd Awakening, your best other weapon fires its Technique right after yours. Nothing to set up.
Dès le 4e Éveil, chaque gardien de monde vaincu allume une étoile sur la Carte. Six étoiles : attaque, vie et or +5 % pour toujours, puis on recommence.|From the 4th Awakening, each world guardian beaten lights a star on the Map. Six stars: attack, health and gold +5 % forever, then it starts again.
Au début d’une vie, l’écran Faveur rend tous les éclats placés dans les talents, pour les replacer autrement.|At the start of a life, the Favour screen gives back every shard spent on talents, so you can spend them differently.
Trop faible pour ton équipe : à faire grandir|Too weak for your team: raise it first
Ton équipe n’y gagne rien pour l’instant|Your team gains nothing for now
Elle rendrait ton équipe plus forte : @|It would make your team stronger: @
Ta meilleure équipe : @|Your best team: @
Voir @|See @
Plus loin|Further on
Son boss te la donnera|Its boss will give it to you
Encore # portail(s) avant celui-là|# more gate(s) before that one
C’est le prochain boss !|That’s the next boss!
Elle vient avec une tenue : @|It comes with an outfit: @
Une arme qui manque|A missing weapon
Touche une arme ou une tenue grisée : le jeu dit quel boss la donnera.|Tap a greyed weapon or outfit: the game says which boss will give it.
Où la trouver|Where to find it
Tu affrontes directement son maître.|You face its master right away.
Ensuite, tu reviens à ton portail, au même point.|Then you return to your gate, right where you left.
Tu n’es pas encore passé par là.|You haven’t been there yet.
Continue d’avancer : tu vas la croiser.|Keep going: you will meet it.
Tu as déjà son lien en réserve !|You already have its bond in reserve!
Il ne reste qu’à l’apprivoiser, dans l’onglet Troupe.|Just tame it, in the Troop tab.
Finis d’abord ce que tu es en train de faire,|First finish what you are doing,
puis reviens ici.|then come back here.
Elle est déjà dans ta troupe.|It is already in your troop.
C’est le gardien de ce monde|It is the guardian of this world
C’est le dernier ennemi de ces portails|It is the last enemy of these gates
Portails # et #|Gates # and #
Y aller maintenant|Go there now
Voir mes compagnons|See my companions
Tout marquer vu (#)|Mark all seen (#)
EN CHASSE  ·  PORTAIL #|HUNTING  ·  GATE #
Touche une carte vide pour savoir où la trouver.|Tap an empty card to see where to find it.
Un compagnon qu’il te manque, et le portail où il vit.|A companion you are missing, and the gate where it lives.
« Y aller maintenant » t’emmène devant son maître, puis te ramène à ton portail.|“Go there now” takes you to its master, then brings you back to your gate.
Touche une case vide : le jeu te dit où chercher, et peut t’y emmener.|Tap an empty slot: the game tells you where to look, and can take you there.
« Tout récupérer » prend tout d’un coup. « Tout marquer vu » efface les marques déjà vues.|“Claim all” takes everything at once. “Mark all seen” clears the marks you have already seen.
Compagnon manquant|Missing companion
Dans le bestiaire ou la fresque, touche un compagnon qu’il te manque : le jeu te dit où il vit et peut t’y emmener.|In the bestiary or the mural, tap a companion you are missing: the game tells you where it lives and can take you there.
Rien n’est perdu quand tu tombes. Améliore Force et Vitalité, sors ta meilleure équipe, ou envoie des compagnons en expédition.|Nothing is lost when you fall. Upgrade Strength and Vitality, bring out your best team, or send companions on expeditions.
Gagner de l’or|Earning gold
Chaque monstre en donne, même jeu fermé. La mine d’or et les compagnons avec un bonus d’or en rapportent plus.|Every monster gives some, even with the game closed. The gold mine and companions with a gold bonus bring in more.
Jeu fermé|Game closed
Tes compagnons continuent sans toi. Au retour, un bilan montre ce qu’ils ont gagné.|Your companions carry on without you. When you return, a summary shows what they earned.
Changer de téléphone|Changing phones
Réglages, puis Sauvegarde : copie le code ici et colle-le sur l’autre appareil.|Settings, then Save: copy the code here and paste it on the other device.
Batterie et chaleur|Battery and heat
Réglages, puis Affichage et confort : l’économie de batterie assombrit l’écran, « Moins d’effets » allège l’image.|Settings, then Display and comfort: battery saver dims the screen, “Fewer effects” lightens the picture.
La fresque|The mural
Ma troupe|My troop
Ta troupe est au complet !|Your troop is complete!
Chaque compagnon s’allume à sa place|Each companion lights up in its place
Technique : @|Skill: @
Étoiles|Stars
Touche une stat pour voir d’où elle vient, ailleurs pour fermer|Tap a stat to see where it comes from, elsewhere to close
Ce qui compte le plus en premier|What matters most comes first
Onglet Héros : améliore la Force|Hero tab: upgrade Strength
Onglet Héros : améliore la Vitalité|Hero tab: upgrade Vitality
Onglet Héros : améliore l’Agilité|Hero tab: upgrade Agility
Onglet Héros : améliore l’Instinct|Hero tab: upgrade Instinct
Onglet Armes : forge et étoiles|Weapons tab: forging and stars
Monte tout seul en battant des monstres|Rises by itself as you beat monsters
Libère des monstres|Set monsters free
Le bonus des compagnons que tu sors|The bonus of the companions you bring out
Une tenue par rang d’arme|One outfit per weapon rank
Talents achetés avec des éclats|Talents bought with shards
Reliques, tous les dix étages|Relics, every ten floors
Expédition au sanctuaire|Expedition to the sanctuary
Ce que tu as depuis le début|What you have from the start
Dernier espoir|Last hope
Lame du devoir|Blade of duty
Morsure du loup|Wolf’s bite
Danse jumelle|Twin dance
Voile coupé|Severed veil
Fil de la mort|Thread of death
Zéro absolu|Absolute zero
Double foudre|Twin lightning
Parole tranchée|Broken word
Moisson noire|Black harvest
Règne de sang|Reign of blood
Moisson de minuit|Midnight harvest
Mille coupures|A thousand cuts
Percée des enfers|Hell thrust
Jugement de braise|Ember judgment
Les expéditions|Expeditions
Tes compagnons au repos partent chercher de l’or, de l’essence ou des liens.|Your resting companions go looking for gold, essence or bonds.
Ceux qui sont à l’aise dans un lieu rapportent davantage.|Those at ease in a place bring back more.
Le refuge|The refuge
Tes compagnons au repos vivent ici. Touche-les : certains ont un cadeau.|Your resting companions live here. Touch them: some have a gift.
Décore le refuge avec ton or. Le trône, lui, grandit avec tes Éveils.|Decorate the refuge with your gold. The throne grows with your Awakenings.
Tu repars du portail 1, mais tu gardes tes compagnons et tu gagnes des éclats.|You restart from gate 1, but you keep your companions and earn shards.
Les éclats achètent des talents permanents : tu vas plus loin à chaque fois.|Shards buy permanent talents: you go further each time.

Des récompenses t’attendent|Rewards are waiting
Voir l’Éveil|See the Awakening
Tes éclats peuvent acheter un talent|Your shards can buy a talent
Tu peux t’éveiller et repartir plus fort|You can awaken and restart stronger
Aller à la guilde|Go to the guild
Trier tes liens|Sort your bonds
Liens en attente : #|Bonds waiting: #
Améliorer ton héros|Upgrade your hero
Ton or peut le rendre plus fort|Your gold can make your hero stronger
Elles ont gagné des niveaux|They gained levels
et # de plus|and # more
Tes compagnons ont gagné de l’XP|Your companions earned XP
# expéditions terminées|# expeditions finished
1 expédition terminée|1 expedition finished
À faire en premier|Do this first

Journal|Journal
Ce qui s’est passé|What happened
Livret de dompteur|Tamer’s book
LIVRET DE DOMPTEUR|TAMER’S BOOK
Rien pour l’instant : tes aventures s’écriront ici.|Nothing yet: your adventures will be written here.
Rien pour l’instant|Nothing yet
Arme trouvée : @|Weapon found: @
Nouvelle tenue : @|New outfit: @
Tu atteins le niveau #|You reach level #
Tu arrives ici : @|You arrive at: @
Tombé au portail #|Fell at gate #
Nouveau compagnon : @|New companion: @
Lignée d’or : @|Golden line: @
Compagnon nourri : @|Companion fed: @
Monstre libéré : @|Monster set free: @
@ évolue : @|@ evolves: @
@ devient @|@ becomes @
Expédition rentrée : @|Expedition back: @
La Tour : étage # gagné|The Tower: floor # cleared
Coffre du Carnet ouvert|Journal chest opened
Un dompteur rejoint la guilde|A tamer joins the guild
Duel gagné : @|Duel won: @
Duel perdu : @|Duel lost: @
Siège gagné|Siege won
Siège perdu|Siege lost
Donjon terminé|Dungeon cleared
Donjon perdu|Dungeon lost
Tu t’éveilles : +# éclat(s)|You awaken: +# shard(s)
Tu t’éveilles : +# éclats|You awaken: +# shards
Tes compagnons ont veillé : @|Your companions kept watch: @
à l’instant|just now
il y a # min|# min ago
il y a # h|# h ago
il y a # j|# d ago
Dompteur|Tamer
Éveillé|Awakened
Voyageur des limbes|Limbo traveler
Chef de guerre|Warlord
Grimpeur de la Tour|Tower climber
Vainqueur du donjon|Dungeon conqueror
Ami de toutes les bêtes|Friend of all beasts
Changer de titre|Change title
RANG|RANK
Monstres vaincus|Monsters beaten
Duels gagnés|Duels won
Temps de jeu|Play time
Temps de jeu depuis le #/#|Play time since #/#
Le journal|The journal
Tout ce qui s’est passé, le plus récent en haut, même quand le jeu tournait seul.|Everything that happened, latest first, even while the game ran on its own.
Il garde les soixante dernières lignes.|It keeps the last sixty lines.
Ton livret de dompteur|Your tamer’s book
Ton rang, ton parcours et ton titre.|Your rank, your journey and your title.
Les titres se gagnent en duel, à la Tour, au donjon… « Changer de titre » passe au suivant.|Titles are earned in duels, in the Tower, in the dungeon… “Change title” moves to the next one.
Rareté|Rarity
Élément|Element
Si tu l’équipes : attaque @|If you equip it: attack @
Si tu la portes|If you wear it
Rien ne change|Nothing changes
Je sens ta peur d’ici.|I can smell your fear.
Encore toi ? Ma meute a faim.|You again? My pack is hungry.
Rends-moi mon frère !|Give me back my brother!
Mes crocs ont repoussé.|My fangs grew back.
Approche… ma toile est douce.|Come closer… my web is soft.
Tu es revenu t’y prendre.|You came back to get caught.
Tu tires mes propres fils ?|Pulling my own threads?
J’ai tissé plus solide.|I wove it stronger.
Trop… petit.|Too… small.
Encore… petit.|Still… small.
Pourquoi… mon frère… te suit ?|Why… does my brother… follow you?
La glace… n’oublie pas.|Ice… never forgets.
Montre-moi ta garde.|Show me your guard.
Debout. On recommence.|Get up. Again.
Mon frère a choisi un bon maître.|My brother chose a good master.
J’attendais ce combat.|I was waiting for this fight.
Tu vas finir en cendres.|You will end in ashes.
Il restait des braises de toi.|Some of your embers were left.
Ma flamme, entre tes mains ?|My flame, in your hands?
On n’éteint pas un volcan.|You cannot put out a volcano.
Un dompteur ? Je ne vois qu’une proie.|A tamer? I only see prey.
Le vide te rappelle.|The void calls you back.
Deux dragons. Un seul ciel.|Two dragons. One sky.
J’ai dévoré des mondes, depuis.|I have devoured worlds since.

Nouveau|New
Une place de plus !|One more slot!
TU PEUX SORTIR # COMPAGNONS|YOU CAN BRING # COMPANIONS
Nouvelle place dans l’équipe : #|New team slot: #
Touche un compagnon, puis Sortir|Tap a companion, then Send out
# places libres : sors tes compagnons|# free slots: bring your companions
Place libre : sors un compagnon|Free slot: bring a companion
dans @|in @
# s|# s
ÉVOLUTION|EVOLUTION
et son bonus grandit|and its bonus grows

Tes compagnons te ramènent|Your companions carry you back
Prendre la meilleure équipe|Use the best team
Une équipe plus forte t’attend|A stronger team is waiting

CARNET|JOURNAL
Quêtes du jour|Daily quests
Favorite|Favorite
Spectacle|Show mode
Touche pour revenir|Tap to return

DUEL|DUEL
Parfait !|Perfect!
Paré !|Parried!
Esquivé !|Dodged!
−# vies|−# lives
Touché|Hit
Garde brisée !|Guard broken!
Vaincu !|Defeated!
Tu tombes|You fall
Tu ne perds rien|You lose nothing
Rang #|Rank #
Rang @|Rank @
Remplis la jauge jaune pour briser sa garde|Fill the yellow gauge to break the guard
Frappe !|Strike!
Touche quand l’anneau se ferme|Tap when the ring closes
Glisse à droite|Swipe right
Glisse à gauche|Swipe left
Glisse sur le côté|Swipe sideways
Reprendre le duel|Retry the duel
Défier|Challenge
Duel gagné !|Duel won!
Il t’a eu|You were beaten
@ · rang #|@ · rank #
Déjà gagné : pour le plaisir|Already won: just for fun
Nouveau titre : @|New title: @
# s · # parade(s) parfaite(s) · # vie(s) en reste|# s · # perfect parries · # lives left
# parade(s) parfaite(s)|# perfect parry
# vie(s) en reste|# life left
Il lui restait # % de vie|# % health was left
Tu n’as rien perdu.|You lost nothing.
Duels|Duels
Seul face à un gardien. Ta force ne compte pas, seule ton adresse.|Alone against a guardian. Your power doesn’t count, only your skill.
à vaincre d’abord|beat it first
Déjà gagné à ce rang|Already won at this rank
Gain : 1 éclat d’Éveil et le titre « @ »|Reward: 1 Awakening shard and the title “@”
Gain : @|Reward: @
# vies. Coups lents, gestes expliqués.|# lives. Slow attacks, moves explained.
# vies. Plus rapide, nouveaux enchaînements.|# lives. Faster, new combos.
# vies. Très rapide. Pour les meilleurs.|# lives. Very fast. For the best.
Coups lents, gestes expliqués.|Slow attacks, moves explained.
Plus rapide, nouveaux enchaînements.|Faster, new combos.
Très rapide. Pour les meilleurs.|Very fast. For the best.
Glisse pour esquiver, touche pour parer et frapper.|Swipe to dodge, tap to parry and strike.
Dompteur de loups|Wolf tamer
Coupe-fils|Threadcutter
Brise-glace|Icebreaker
Lame d’honneur|Blade of honour
Marche-braise|Emberwalker
Tueur de dragons|Dragon slayer
Il mord en rafale|Bites in bursts
Ses fils ferment les côtés|Webs close off the sides
Lent, mais il écrase|Slow, but crushing
Il feinte : attends le vrai coup|Feints: wait for the real blow
Ses flammes tombent en série|Flames fall in series
Son souffle balaie l’arène|Breath sweeps the arena

Siège n° #|Siege no. #
Toute ta troupe accourt|Your whole troop comes running
Vague # sur 3|Wave # of 3
Vague #|Wave #
# ennemis|# enemies
Le chef du siège|The siege chief
Siège brisé !|Siege broken!
Ta troupe triomphe|Your troop triumphs
La troupe recule|The troop falls back
La troupe a reculé|The troop fell back
Ta troupe|Your troop
# compagnon(s)|# companion(s)
À l’assaut !|Charge!
toute la troupe frappe d’un coup|the whole troop strikes at once
# compagnon a gagné au moins un niveau|# companion gained at least one level
# compagnons ont gagné au moins un niveau|# companions gained at least one level
XP pour tous tes compagnons|XP for all your companions
Une nouvelle bannière flotte dans ta troupe|A new banner flies in your troop
Il restait # % de vie au chef|The chief had # % health left
Tombée à la vague #|Fell at wave #
Fais monter tes compagnons, puis retente quand tu veux.|Level up your companions, then retry anytime.
Ta troupe est prête|Your troop is ready
Ce sera serré|It will be close
Trop tôt, renforce tes compagnons|Too soon, strengthen your companions
Prochain siège : passe le portail #|Next siege: clear gate #
Tes # compagnons se battent tous ensemble|Your # companions all fight together
3 vagues, puis un chef géant. Rien à perdre.|3 waves, then a giant chief. Nothing to lose.
Gains : or, XP pour toutes, une bannière|Rewards: gold, XP for all, a banner
Bannières|Banners
La meute|The pack
Tes compagnons chassent les loups d’abord|Your companions hunt the wolves first
Pluie de cocons|Cocoon rain
Tape pour délivrer tes compagnons|Tap to free your companions
Mur de glace|Ice wall
Tape ou lance l’assaut pour le briser|Tap or charge to break it
Défi du chevalier|Knight’s challenge
Toi seul : tes coups font ×4|You alone: your hits deal ×4
Pluie de feu|Rain of fire
Tape ou lance l’assaut pour l’arrêter|Tap or charge to stop it
Compagnons volés|Stolen companions
Tape pour les reprendre|Tap to take them back
Siège en vue !|Siege ahead!
Toute ta troupe est attendue|Your whole troop is needed
Voir le siège suivant|See the next siege
Livrer bataille|Go to battle
Battre en retraite|Retreat
Retraite|Retreat

Carte des mondes|World map
les gardiens sont revenus plus forts|the guardians are back, stronger
Six mondes, six gardiens|Six worlds, six guardians
Monde inconnu|Unknown world
Portails # à #|Gates # to #
Attaque|Attack
Coups/s|Hits/s
Critique|Critical
Bonus critique|Crit bonus
Bonus @|@ bonus

Le donjon|The dungeon
Difficulté # vaincue|Difficulty # cleared
Difficulté #|Difficulty #
# salles|# rooms
Pacte : @|Pact: @
+# vie|+# health
Donjon vaincu !|Dungeon cleared!
Fin de la descente|End of the descent
Tu gardes tout ce que tu as gagné|You keep everything you earned
Arrêter la descente ?|Stop the descent?
Arrêter|Stop
Accepter|Accept
Refuser|Refuse
Revenir à l’aventure|Back to the adventure
Recommencer|Start again
Descendre|Descend
Déclenche le pacte !|Triggers the pact!
Tu en as #|You have #
Famille @|@ family
Vie # %|Health # %
Pacte actif|Pact active
Bats ce monstre pour gagner ton premier pouvoir.|Beat this monster to earn your first power.
Tape sur l’ennemi et garde ta technique pour les durs.|Tap the enemy and save your skill for tough ones.
Choisis un pouvoir|Choose a power
L’autel de sang|The blood altar
Prix : # % de la vie qu’il te reste|Price: # % of your remaining health
La dernière porte|The last door
Un gardien t’attend|A guardian awaits you
Salle # : choisis une porte|Room #: choose a door
Salle # atteinte|Reached room #
Salle # sur #|Room # of #
Première victoire en difficulté # : la suivante est ouverte|First win at difficulty #: the next one is open
Première victoire du jour|First win of the day
Les éclats du jour sont déjà pris|Today’s shards are already claimed
Tout ce que tu as gagné est à toi|Everything you earned is yours
Tes pouvoirs|Your powers
Aucun pouvoir cette fois|No powers this time
difficulté #|difficulty #
Jamais vaincu|Never cleared
Pas encore vaincue|Not cleared yet
Déjà vaincue|Already cleared
Dix salles. Ta vie ne remonte pas entre elles.|Ten rooms. Your health doesn’t refill between them.
Chaque combat gagné : un pouvoir au choix parmi trois.|Each fight won: pick one of three powers.
Trois pouvoirs d’une même famille scellent un pacte.|Three powers of one family seal a pact.
Les monstres sont à ta force : ce sont tes choix qui comptent.|Monsters match your power: your choices are what count.
Victoire : +# éclats|Win: +# shards
Éclats du jour déjà pris|Today’s shards already claimed
De l’or et de l’essence à chaque salle, gardés même si tu perds|Gold and essence in every room, kept even if you lose
Sang|Blood
Chaque ennemi vaincu rend 15 % de vie|Each enemy beaten restores 15 % health
Foudre|Lightning
Un éclair frappe toutes les 3 secondes|A bolt strikes every 3 seconds
Compagnon|Companion
Tes compagnons font +60 % de dégâts|Your companions deal +60 % damage
Attaque +40 %, or des salles ×2|Attack +40 %, room gold ×2
Commun|Common
Rare|Rare
Légendaire|Legendary
Soif de sang|Bloodthirst
Un coup critique rend 0,4 % de vie, une fois par seconde|A critical hit restores 0,4 % health, once per second
Peau de fer|Iron skin
Grand cœur|Big heart
Vie maximum +25 %|Max health +25 %
Fiole de sang|Blood vial
Rend 25 % de vie tout de suite|Restores 25 % health right away
Sang vif|Quick blood
Rend 0,3 % de vie par seconde|Restores 0,3 % health per second
Rage|Rage
Plus ta vie est basse, plus tu frappes fort (jusqu’à ×2)|The lower your health, the harder you hit (up to ×2)
Ronces|Brambles
Chaque coup reçu est rendu : 250 % de ton attaque|Every hit taken is returned: 250 % of your attack
Dernier souffle|Last breath
Sous 30 % de vie, tes dégâts sont triplés|Below 30 % health, your damage is tripled
Lame vive|Swift blade
Œil d’orage|Storm eye
Coup critique +10 %|Critical hit +10 %
Vif-argent|Quicksilver
Vitesse d’attaque +25 %|Attack speed +25 %
Condensateur|Capacitor
La technique se charge deux fois plus vite|Your skill charges twice as fast
Surtension|Overload
Dégâts de la technique +80 %|Skill damage +80 %
Point faible|Weak spot
Les coups critiques font +70 % de dégâts|Critical hits deal +70 % damage
Arc électrique|Electric arc
Un coup sur cinq déclenche un éclair à 400 %|One hit in five triggers a 400 % bolt
Tonnerre|Thunder
Technique ×2, et prête au début de chaque salle|Skill ×2, and ready at the start of each room
Appel de la meute|Call of the pack
Griffes noires|Black claws
Coup critique des compagnons +20 %|Companion critical hits +20 %
Voile de brume|Mist veil
12 % de chance d’éviter un coup|12 % chance to dodge a hit
Frappe double|Double strike
Une fois sur deux, tes compagnons frappent deux fois|Half the time, your companions strike twice
Serment|Oath
Attaque +15 % par compagnon sorti|Attack +15 % per active companion
Moisson|Harvest
Dégâts des compagnons +15 % par combat gagné ici|Companion damage +15 % per fight won here
Embuscade|Ambush
Dégâts des compagnons ×2 pendant les 6 premières secondes|Companion damage ×2 for the first 6 seconds
Troupe fantôme|Ghost troop
Un double de ton meilleur compagnon combat aussi|A copy of your best companion fights too
Main d’or|Golden hand
Attaque +12 %, or des salles +80 %|Attack +12 %, room gold +80 %
Bouclier doré|Golden shield
Annule un coup au début de chaque salle|Blocks one hit at the start of each room
Poing d’or|Golden fist
Tes frappes au doigt font ×3|Your taps deal ×3
Bonne route|Safe travels
Chaque porte franchie rend 8 % de vie|Each door passed restores 8 % health
Fortune|Fortune
Attaque +10 % par combat gagné ici|Attack +10 % per fight won here
Bonne étoile|Lucky star
Les pouvoirs rares sortent bien plus souvent|Rare powers appear far more often
Midas|Midas
Attaque +70 %, or des salles ×3|Attack +70 %, room gold ×3
Combat|Fight
Un monstre, puis un pouvoir|A monster, then a power
Champion|Champion
Plus dur, pouvoir rare garanti|Harder, rare power guaranteed
Repos|Rest
Rend 30 % de vie|Restores 30 % health
Autel|Altar
Un pouvoir fort contre 30 % de ta vie|A strong power for 30 % of your health
Trésor|Treasure
Beaucoup d’or… ou une Mimique|Lots of gold… or a Mimic
Gardien|Guardian
Un gardien barre la route|A guardian blocks the way
Le Roi creux|The Hollow King
DIEU DOMPTÉ|TAMED GOD
Le Séraphin|The Seraph
Séraphin|Seraph
Celui qui a éteint l’aube|He who put out the dawn
La Sylve|The Dryad
Sylve|Dryad
Celle dont les racines tiennent le monde|She whose roots hold the world
Le Roi des abysses|King of the Abyss
Abysses|Abyss
Celui que toutes les mers écoutent|He whom every sea obeys
Le Brasier|The Blaze
Brasier|Blaze
Celui qui a allumé les volcans|He who lit the volcanoes
La Faucheuse|The Reaper
Faucheuse|Reaper
Celle qui vient à la fin|She who comes at the end
L’Aurore|The Dawn
Celle qui rallume le jour|She who brings back the day
Dieu dompté : @|Tamed god: @
Mythique|Mythic
Mythiques|Mythics
Lames de vent|Wind blades
Frappe de loin, plus de deux fois plus vite que les autres dieux|Strikes from afar, over twice as fast as the other gods
Rempart|Rampart
Tu reçois quatre fois moins de dégâts|You take four times less damage
Raz-de-marée|Tidal wave
Sa vague touche tous les ennemis : ils arrivent avec la moitié de leur vie|His wave hits every enemy: they arrive with half their health
Brûlure|Burn
Ses coups brûlent, et font encore deux fois leurs dégâts|His blows burn for twice their damage again
Fauche|Reap
Fauché !|Reaped!
Achève tout ennemi qui n’a plus qu’un quart de sa vie|Finishes any enemy down to a quarter of its health
Lumière|Light
Tous tes compagnons frappent trois fois plus fort, et ta vie remonte|All your companions strike three times harder, and you heal
Le Panthéon|The Pantheon
Les six dieux sont à toi|The six gods are yours
Les six dieux ensemble : attaque, vie et or ×20|The six gods together: attack, health and gold ×20
Tempête|Storm
Racines|Roots
Mur d’eau|Water wall
Brise-le avec la Technique|Break it with the Technique
Éruption|Eruption
Dernier souffle|Last breath
Jugement|Judgement
Un dieu garde ce portail. À toi de le gagner|A god guards this gate. Go and win it
Bats ce dieu : il te jure fidélité, sans tirage|Beat this god: it swears loyalty to you, no draw
Dieux domptés|Tamed gods
Six dieux gardent les portails 200, 300, 400, 500, 600 et 700. Bats-les : ils te jurent fidélité, au niveau de ton meilleur compagnon. Chacun a son pouvoir, et les six ensemble donnent attaque, vie et or ×20.|Six gods guard gates 200, 300, 400, 500, 600 and 700. Beat them: they swear loyalty to you, at the level of your best companion. Each has a power, and all six together give attack, health and gold ×20.
Lieux lointains|Faraway places
Dès le portail 100, la flèche en haut des expéditions mène à la faille, à la forge perdue et au temple : éclats, étoiles d’arme, niveaux des dieux.|From gate 100, the arrow at the top of the expeditions leads to the rift, the lost forge and the temple: shards, weapon stars, god levels.
Au portail 100, la flèche en haut mène à trois lieux lointains : éclats, étoiles d’arme, niveaux des dieux.|At gate 100, the arrow at the top leads to three faraway places: shards, weapon stars, god levels.
Des éclats, sans faire d’Éveil|Shards, without an Awakening
La forge perdue|The lost forge
Des étoiles pour ton arme|Stars for your weapon
Le temple|The temple
Des niveaux pour tous tes dieux|Levels for all your gods
S’ouvre avec ton premier dieu, au portail 200|Opens with your first god, at gate 200
Tous tes dieux : +# niveaux|All your gods: +# levels
Tous tes dieux : +# niveau|All your gods: +# level
Tout récupérer|Collect all
Le maître du donjon|The dungeon master
Bloqué|Blocked
Évité|Dodged
Maître du donjon|Dungeon master
Gardien du donjon|Dungeon guardian

Couteau rouillé|Rusty knife
Dague de service|Service dagger
Croc du loup|Wolf fang
Les Jumelles|The Twins
Katana de brume|Mist katana
Lance de soie|Silk spear
Fendeur de givre|Frost cleaver
Crocs de l’orage|Storm fangs
Serment brisé|Broken oath
Faux de la veuve|Widow’s scythe
Katana de braise|Ember katana
La Dévoreuse|The Devourer
Éclipse|Eclipse
Griffes des abysses|Claws of the Abyss
Trident des enfers|Hell trident
Faux de minuit|Midnight scythe
Épée du dernier volcan|Sword of the last volcano
Apprenti|Apprentice
Un début à tout|A first step
Or des salles|Room gold
Vie par porte|Health per door
Coups annulés|Hits blocked
Frappes au doigt|Finger strikes
Coups rendus|Hits returned
Compagnons : coup double|Companions: double hit
Critique des compagnons|Companion critical
Charge|Charge
Vie par critique|Health per critical
Vie par seconde|Health per second
Coups évités|Hits dodged
Vitesse d’attaque|Attack speed
Vie maximum|Max health
Presque tout +# %|Almost everything +# %
Compagnons +# %|Companions +# %
Dégâts critiques +# %|Critical damage +# %
Attaque +# %|Attack +# %
Vie +# %|Health +# %
Critique +# %|Critical +# %
Or +# %|Gold +# %
SS|SS
FR|FR
EN|EN
Pisteur|Tracker
Gardien des brumes|Mist keeper
Critique +5 %|Critical +5 %
Meneur de meute|Pack leader
Dompteur d’orage|Storm tamer
Dompteur de braise|Ember tamer
Maître des bêtes|Master of beasts
Dompteur de dieux|God Tamer
Presque tout +50 %|Almost everything +50 %
Épique|Epic
Gobelin du tunnel|Tunnel goblin
Loup de rouille|Rust wolf
Vieux Croc|Old Fang
Tisseuse|Weaver
Pilleur des bois|Woods raider
Reine des fils|Queen of Threads
Loup des neiges|Snow wolf
Plainte gelée|Frozen wail
Colosse de givre|Frost colossus
Garde creux|Hollow guard
Veilleur blême|Pale watcher
Le Chevalier-cerf|The Stag Knight
Golem de scorie|Slag golem
Diablotin de cendre|Ash imp
Seigneur du brasier|Lord of the Blaze
Rôdeur du vide|Void prowler
Jeune dragon|Young dragon
Dragon du néant|Void Dragon
Le métro englouti|The sunken subway
La forêt pourpre|The crimson forest
Le col blanc|The white pass
Le château vide|The empty castle
La gorge de braise|The ember gorge
La faille|The rift
Lame|Blade
Tranchant|Sharpness
Précision|Precision
Coups critiques ×#, pour toi et tes compagnons|Critical hits ×#, for you and your companions
Rafale|Flurry
Tu frappes # % plus vite|You strike # % faster
Concentration|Focus
La Technique charge # % plus vite|Your Skill charges # % faster
Œil vif|Keen eye
Chance de critique +# %|Critical chance +# %
Bourreau|Executioner
Tes coups contre les chefs et les gardiens +# %|Your hits on chiefs and guardians +# %
Déferlante|Surge
Dégâts de la Technique +# %|Skill damage +# %
Lame éternelle|Eternal blade
Compagnons|Companions
Troupe|Troop
Mémoire|Memory
Meute|Pack
Dégâts des compagnons +# % par compagnon apprivoisé|Companion damage +# % per companion tamed
La cour|The court
# place de compagnon en plus, dès le départ (6 au plus)|# extra companion slot from the start (6 at most)
# places de compagnon en plus, dès le départ (6 au plus)|# extra companion slots from the start (6 at most)
Une place de compagnon au départ|One companion slot at the start
Veillée|Vigil
Au refuge, les compagnons au repos gagnent # % de l’XP|In the refuge, resting companions earn # % of the XP
Lien du sang|Blood bond
Compagnons de l’élément craint : dégâts ×#|Companions of the feared element: damage ×#
Compagnon jumeau|Twin companion
Le premier compagnon de l’équipe frappe deux fois|The team’s first companion strikes twice
Chaque compagnon frappe une fois|Each companion strikes once
Légion éternelle|Eternal legion
Butin|Loot
Pillage|Plunder
Marchandage|Haggling
Améliorations et forge : prix −# %|Upgrades and forge: price −# %
Primes|Bounties
Or des chefs et des gardiens +# %|Gold from chiefs and guardians +# %
Traque|Hunt
# monstres avant le boss d’un portail|# monsters before a gate boss
# monstre avant le boss d’un portail|# monster before a gate boss
Flair|Flair
# % de chance de trouver une arme sur un monstre|# % chance to find a weapon on a monster
Dormeur|Sleeper
Gains pendant ton absence : # % du rythme normal|Earnings while away: # % of the normal rate
Héritage|Legacy
Tu gardes ton arme équipée à chaque Éveil|You keep your equipped weapon at each Awakening
Tu repars avec le couteau rouillé|You restart with the rusty knife
Trésor sans fond|Bottomless treasure
Survie|Survival
Cuir épais|Thick hide
Garde haute|High guard
Dégâts reçus|Damage taken
Sève|Sap
Chaque monstre vaincu te rend # % de ta vie|Each monster beaten restores # % of your health
Second souffle|Second wind
Une fois par portail, tu te relèves avec # % de ta vie|Once per gate, you rise again with # % of your health
Tomber, c’est se replier|Falling means retreating
Épines|Thorns
Quand on te touche, tu renvoies # % de ton attaque|When hit, you return # % of your attack
Sang-froid|Cool head
Pièges des gardiens : dégâts −# %|Guardian traps: damage −# %
Revanche|Revenge
Après une défaite, # monstres avant de revoir le chef|After a defeat, # monsters before the chief returns
Cœur éternel|Eternal heart
Vie|Health
Éveil|Awakening
Éclats gagnés à chaque Éveil +# %|Shards earned at each Awakening +# %
Élan|Momentum
Tu repars avec # niveaux de Force et de Vitalité|You restart with # levels of Strength and Vitality
Savoir ancien|Ancient lore
XP du héros|Hero XP
XP des compagnons|Companion XP
Sillage|Wake
À l’Éveil, tu gardes # % de ton essence|At the Awakening, you keep # % of your essence
Grimpeur|Climber
La Tour : # secondes de plus par étage|The Tower: # more seconds per floor
Chercheur d’or|Gold seeker
Lignées d’or dans les Cauchemars : +# % de chance|Golden lines in Nightmares: +# % chance
Libérer un monstre rapporte # essence(s) de plus|Setting a monster free gives # more essence
Destin|Fate
Attaque, vie et or|Attack, health and gold
Bête|Beast
Toile|Web
Givre|Frost
Acier|Steel
Feu|Fire
Vide|Void
Le nid|The nest
Grand hiver|Deep winter
Garde royale|Royal guard
Le brasier|The blaze
Sang de dragon|Dragon blood
Les voleurs|The thieves
Voix des morts|Voices of the dead
Tape pour chasser les loups|Tap to drive off the wolves
Cocon|Cocoon
Tape pour délivrer ton compagnon|Tap to free your companion
Armure de glace|Ice armour
Brise-la avec la Technique|Break it with your Skill
Toi seul : tes coups font ×1,5|You alone: your hits deal ×1,5
Explosion|Explosion
Tape ou lance la Technique pour l’arrêter|Tap or use your Skill to stop it
Sceau du vide|Void seal
Tape pour garder ton pouvoir|Tap to keep your power
Compagnon volé|Stolen companion
Tape pour la reprendre|Tap to take it back
Mimique|Mimic
Le Rival|The Rival
Marchand des limbes|Limbo merchant
La mine d’or|The gold mine
Le sanctuaire|The sanctuary
Le champ des morts|The field of the dead
Nuit noire|Pitch dark
Tape pour éclairer, sinon tu rates|Tap for light, or you miss
Gardiens jumeaux|Twin guardians
Un second boss suit le premier|A second boss follows the first
Lune de sang|Blood moon
Les monstres se soignent|Monsters heal
Tempête noire|Black storm
La foudre endort tes compagnons|Lightning puts your companions to sleep
Tes critiques te blessent|Your criticals hurt you
Orage|Storm
La foudre frappe les monstres|Lightning strikes monsters
Tes compagnons et les monstres enragent|Your companions and the monsters rage
Pluie de cendres|Ash rain
Les monstres brûlent|Monsters burn
Aurore|Aurora
Brouillard|Fog
Monstres coriaces, or ×2|Tough monsters, gold ×2
Silence|Silence
Pas de Technique|No Skill
Petit comité|Small party
Seuls tes 2 premiers compagnons combattent|Only your first 2 companions fight
À la main|By hand
Tape : tes touches font ×5, le reste moitié moins|Tap: your taps deal ×5, the rest half as much
Sablier|Hourglass
Deux fois moins de temps|Half the time
Tout ou rien|All or nothing
Seuls les coups critiques blessent vraiment|Only critical hits really hurt
Face à face|Face to face
Toi seul, sans tes compagnons|You alone, without your companions
Peau de verre|Glass skin
Tu reçois deux fois plus de dégâts|You take twice the damage
Marionnettiste|Puppeteer
Seuls tes compagnons blessent l’ennemi|Only your companions hurt the enemy
L’ennemi se soigne sans arrêt|The enemy keeps healing
Anneau du veilleur|Watcher’s ring
Cœur de pierre|Stone heart
Bourse sans fond|Bottomless purse
Masque de la meute|Pack mask
Œil du faucon|Falcon eye
Dégâts critiques|Critical damage
Sablier fêlé|Cracked hourglass
Technique 25 % plus rapide|Skill 25 % faster
Lanterne des liens|Bond lantern
Griffe du dragon|Dragon claw
Sceau royal|Royal seal
Couronne brisée|Broken crown
Grâce du guerrier|Warrior’s grace
Grâce de la meute|Pack’s grace
Grâce du temps|Grace of time
Vitesse ×4 au lieu de ×3|Speed ×4 instead of ×3
Grâce du dragon|Dragon’s grace
Grâce des liens|Bonds’ grace
Grâce du géant|Giant’s grace
Grâce du trésor|Treasure’s grace
Grâce de la nuit|Night’s grace
Grâce des dieux|Gods’ grace
Couronne du sommet|Summit crown
Attaque, vie, or et compagnons ×2|Attack, health, gold and companions ×2

Dégâts|Damage
Brann|Brann
Ysée|Ysée
Tamo|Tamo
Odile|Odile
Aldric|Aldric
Lira|Lira
Nox|Nox
Séla|Séla
Doran|Doran
Célène|Célène
Forgeron|Blacksmith
Forger coûte # % de moins|Forging costs # % less
Guérisseuse|Healer
+# % de vie après chaque monstre|+# % health after each monster
Expéditions # % plus courtes|Expeditions # % shorter
Marchande|Merchant
+# % d’or en ton absence|+# % gold while you are away
Maître d’armes|Weapon master
Tu gagnes # % d’XP en plus|You earn # % more XP
Dresseuse|Tamer
Tes compagnons gagnent # % d’XP en plus|Your companions earn # % more XP
Alchimiste|Alchemist
# % de chance de doubler l’essence d’un monstre libéré|# % chance to double the essence of a monster set free
Cartographe|Cartographer
+# s à chaque étage de la Tour|+# s on each Tower floor
Graveur de runes|Rune carver
Ta technique se charge # % plus vite|Your skill charges # % faster
Astrologue|Astrologer
+# % d’éclats à chaque Éveil|+# % shards at each Awakening
Sans-Nom|Nameless
Lame errante|Wandering blade
+# % de dégâts contre les gardiens|+# % damage against guardians
On frappe à la porte|A knock at the door
Un dompteur légendaire !|A legendary tamer!
La guilde a une place libre|The guild has a free slot
Recruter|Recruit
Passer le rang @|Reach rank @
Toc toc !|Knock knock!
Libre|Free
Prêt pour l’examen !|Ready for the exam!
Son travail|Work done
Chaque monstre vaincu le fait avancer, même en ton absence.|Every monster beaten counts, even while you are away.
Un chef compte pour dix.|A chief counts for ten.
Rang S : le sommet.|Rank S: the top.
Son bonus est au maximum, pour toujours.|This bonus is at its maximum, forever.
La guilde est au complet !|The guild is full!
Plus de place pour l’instant|No more room for now
Personne à la porte|Nobody at the door
Tous les dompteurs t’ont rejoint.|All the tamers have joined you.
Fais monter tes dompteurs de rang : niveau # à # points.|Raise your tamers’ ranks: level # at # points.
On frappera quand tu auras franchi un portail.|Someone will knock once you clear a gate.
Qui entre d’abord ? L’autre reviendra.|Who comes in first? The other will return.
Un légendaire frappe à ta porte !|A legendary hunter is at your door!
On frappe à ta porte|Someone is at your door
Au rang S : @|At rank S: @
Rang @ : @|Rank @: @
La guilde|The guild
# dompteur(s) · encore # rang pour une place de plus|# tamer(s) · # more rank for a new slot
# dompteur(s) · encore # rangs pour une place de plus|# tamer(s) · # more ranks for a new slot
encore # rang(s) pour une place de plus|# more rank(s) for a new slot
# dompteurs sur #|# tamers out of #
# dompteur(s)|# tamer(s)

Fidèle|Loyal
Vaillant|Valiant
Éternel #|Eternal #
Éternel|Eternal
Paliers des compagnons|Companion milestones
Au niveau 50, puis tous les 25 niveaux : dégâts ×1,5 et 5 niveaux offerts. Aux niveaux 100, 200, 300… : dégâts ×10 et bonus ×5 !|At level 50, then every 25 levels: damage ×1.5 and 5 free levels. At levels 100, 200, 300…: damage ×10 and bonus ×5!
Critique et vitesse au maximum|Maxed critical and speed
Au-delà de 100 % de critique, le surplus augmente les dégâts des critiques. Au-delà de 20 coups par seconde, il augmente tes dégâts.|Above 100 % critical, the surplus raises critical damage. Above 20 hits per second, it raises your damage.
Ancestral #|Ancestral #
Ancestral|Ancestral
Divin #|Divine #
Divin|Divine
Dieu de l’air|God of Air
Déesse de la terre|Goddess of Earth
Dieu des eaux|God of the Waters
Dieu du feu|God of Fire
Déesse de la mort|Goddess of Death
Déesse de la vie|Goddess of Life
Absolu #|Absolute #
Absolu|Absolute
NIVEAU #|LEVEL #
Dégâts ×#|Damage ×#
Son bonus ×#  ·  +# niveaux|Its bonus ×#  ·  +# levels
Force|Strength
Arme|Weapon
Essence|Essence
Tenue|Outfit
Tour|Tower
Vitalité|Vitality
Agilité|Agility
Base|Base
Instinct|Instinct
Niveau #|Level #
Niveau|Level
Or|Gold
Puissance +# %|Power +# %
Puissance #|Power #
Cauchemar #|Nightmare #
@ : +1 étoile|@: +1 star
Évolution : @|Evolution: @
Elle résiste…|It resists…
Il s’échappe|It escapes
Bien joué !|Well done!
Portail fêlé|Cracked gate
Un coffre…|A chest…
Le marchand|The merchant
Ton rival · tu mènes # à 0|Your rival · you lead # to 0
tu mènes # à 0|you lead # to 0
Ton rival|Your rival
Rencontre|Encounter
Monstres plus forts, butin ×#|Stronger monsters, loot ×#
Il se referme|It closes
Tu continues par le portail normal|You carry on through the normal gate
Mimique vaincue|Mimic defeated
+# or et une étoile|+# gold and a star
Trésor !|Treasure!
Rival battu|Rival beaten
+1 éclat et une étoile|+1 shard and a star
Portail fêlé conquis|Cracked gate conquered
Arme en plus, +# essence|Extra weapon, +# essence
Équipe # enregistrée|Team # saved
+# XP chacune|+# XP each
Lignée d’or : dégâts ×1,5|Golden line: damage ×1,5
Raté|Missed
Foudroyée|Struck
Étage perdu|Floor lost
Vers la Tour|To the Tower
DÈS QUE C’EST FINI ICI|AS SOON AS THIS IS DONE
Il s’en va|It leaves
Elle s’échappe|It escapes
Repli !|Fall back!
Deviens plus fort et reviens|Get stronger and come back
L’Éveil|The Awakening
Nouveau pouvoir débloqué|New power unlocked
Tu te relèves|You rise again
Jamais exploré|Never explored
vitesse normale|normal speed
Max|Max
Demander|Ask
Lien|Bond
Libérer|Set free
Toujours apprivoisé|Always tamed
Toujours libéré|Always set free
prochaine à #|next at #
prochain à #|next at #
Au maximum|At maximum
Forge|Forge
Éveillée|Awakened
Éveil à # ★|Awakens at # ★
@, forge #|@, forge #
Rien|Nothing
Un quart|A quarter
La moitié|Half
Le Carnet|The Journal
Trois nouvelles quêtes|Three new quests
Coffre prêt !|Chest ready!
Quête terminée|Quest complete
Héros|Hero
Armes|Weapons
Tenues|Outfits
Coups par seconde|Hits per second
Coup critique|Critical hit
Quêtes|Quests
Une récompense est prête|A reward is ready
Trois quêtes et un coffre par jour|Three quests and a chest every day
Guilde|Guild
On t’attend à la guilde|The guild is waiting for you
Refuge|Refuge
Tes compagnons ont un cadeau pour toi|Your companions have a gift for you
Tes compagnons s’y reposent|Your companions rest there
La Tour|The Tower
Étage # à tenter|Floor # to try
Donjon|Dungeon
Dix salles à la suite|Ten rooms in a row
Toi seul contre un gardien|You alone against a guardian
Portail #, record #|Gate #, best #
Siège|Siege
les Quêtes s’ouvrent|Quests open
les Duels s’ouvrent|Duels open
la Tour s’ouvre|the Tower opens
le Refuge s’ouvre|the Refuge opens
la Guilde s’ouvre|the Guild opens
le Donjon s’ouvre|the Dungeon opens
l’Éveil t’attend|the Awakening awaits
Un nouveau monde|A new world
quête|quest
expédition|expedition
expéditions|expeditions
or|gold
éclat|shard
éclats|shards
essence|essence
essences|essence
étoile|star
étoiles|stars
lien|bond
liens|bonds
étage|floor
monstres|monsters
+# lien(s) à apprivoiser|+# bond(s) to tame
+# étoile(s) pour ton arme|+# star(s) for your weapon
+1 éclat d’Éveil|+1 Awakening shard
1 éclat d’Éveil|1 Awakening shard
Liens : #|Bonds: #
Liens|Bonds
Achats|Purchases
Pas encore|Not yet
M’éveiller|Awaken
Apprendre|Learn
S’éveiller : portail #|Awaken: gate #
S’éveiller : +# éclat(s)|Awaken: +# shard(s)
Tout récupérer (#)|Claim all (#)
Rien à récupérer|Nothing to claim
Prendre|Take
Changer|Change
Ouvrir (# coffres)|Open (# chests)
Ouvrir le coffre|Open the chest
Monter à l’étage #|Climb to floor #
Retenter|Try again
Enregistrer|Save
Sortie|Out
Sortir|Send out
Récupérer|Claim
Rappeler|Recall
Envoyer|Send
Abandonner|Give up
Entrer|Enter
Se battre|Fight
Contourner|Go around
Laisser|Leave it
L’ignorer|Ignore
Non merci|No thanks
Toujours prendre|Always take
Toujours libérer|Always set free
Garder pour plus tard (#)|Keep for later (#)
Défier le boss|Fight the boss
Auto|Auto
Équiper|Equip
En mission|On a mission
Ranger|Put away
Équipe #/#|Team #/#
Équipe #|Team #
Expéditions|Expeditions
La Tour, étage #|The Tower, floor #
C’était un piège|It was a trap
Le jumeau arrive|The twin arrives
Lignée d’or|Golden line
Gardien du monde|World guardian
Boss du portail|Gate boss
Suis-moi|Follow me
Lignée d’or apprivoisée|Golden line tamed
Nouveau compagnon|New companion
@ doré|Golden @
Craint : @|Weak to: @
Tape pour reprendre : @|Tap to take back: @
Il scelle « @ » : tape !|Sealing “@”: tap!
Tape ! #|Tap! #
Infini|Infinite
Arme trouvée|Weapon found
Équipée|Equipped
Rangée dans tes armes|Stored with your weapons
Gobelin|Goblin
Pilleur|Raider
Reine|Queen
Loup neiges|Snow wolf
Plainte|Wail
Colosse|Colossus
Garde|Guard
Veilleur|Watcher
Chevalier|Knight
Scorie|Slag
Diablotin|Imp
Seigneur|Lord
Rôdeur|Prowler
J. dragon|Y. dragon
Dragon|Dragon
Vitesse|Speed
Niv. # : évolue en @|Lv. #: evolves into @
Niv. # : +# niveaux, dégâts ×#|Lv. #: +# levels, damage ×#
+# niveaux, dégâts ×#|+# levels, damage ×#
Niv. # → #|Lv. # → #
Niv. #, et continue de monter|Lv. #, and still climbing
Niv. #|Lv. #
à apprivoiser|to tame
Un lien|A bond
Une étoile|A star
Nouvelle, à capturer|New, to capture
Déjà à toi : niv. # → #|Already yours: lv. # → #
Déjà à toi : la nourrit|Already yours: feeds it
pour toujours, sans risque|forever, no risk
pour toujours|forever
Dégâts/s en moyenne|Average damage/s
Dégâts/s|Damage/s
Toi|You
Maximum|Maximum
Améliorer|Upgrade
Technique|Skill
Arme de rang @|Rank @ weapon
à trouver|to be found
Dorer le tien|Gild yours
Plus forte, pour toujours|Stronger, forever
Son bonus @ ×#|Its @ bonus ×#
Nourrir le tien|Feed yours
+# XP, sans risque|+# XP, no risk
Devient @ !|Becomes @!
Évolue en @ !|Evolves into @!
L’apprivoiser|Tame it
# % de chance|# % chance
Lignée d’or : dégâts ×1,5|Golden line: damage ×1,5
Elle combat avec toi|It fights by your side
@ +# % dans l’équipe|Team @ +# %
Un portail fêlé|A cracked gate
Des monstres bien plus forts jusqu’au bout de ce portail.|Much stronger monsters until the end of this gate.
Or ×2,5, XP des compagnons ×2, une arme et 3 essences au boss.|Gold ×2,5, companion XP ×2, a weapon and 3 essence at the boss.
Si tu tombes, il se referme et tu ne perds rien.|If you fall, it closes and you lose nothing.
Un coffre abandonné|An abandoned chest
Laisser (#)|Leave it (#)
Contourner (#)|Go around (#)
L’ignorer (#)|Ignore them (#)
Non merci (#)|No thanks (#)
Le plus souvent, il déborde d’or.|Most of the time, it overflows with gold.
Mais une fois sur trois, c’est une Mimique…|But one time in three, it’s a Mimic…
Bats-la et elle laisse de l’or et une étoile.|Beat it and it drops gold and a star.
Il veut un duel, sans tes compagnons.|Your rival wants a duel, without your companions.
Gagne : 1 éclat et une étoile d’arme.|Win: 1 shard and a weapon star.
Perds : il s’en va, rien de plus.|Lose: your rival leaves, nothing more.
Le marchand des limbes|The limbo merchant
Un seul achat, puis il disparaît.|One purchase only, then the merchant vanishes.
Tu l’as déjà, et de la lignée d’or|You already have it, from the golden line
Une lignée d’or !|A golden line!
Tu as déjà ce compagnon|You already have this companion
Il veut te suivre|It wants to follow you
Que fais-tu de ce monstre en plus ?|What will you do with this extra monster?
Que fais-tu de son pouvoir ?|What will you do with its power?
Bats un gardien pour avoir ton premier compagnon|Beat a guardian to tame your first companion
Nouvelle tenue|New outfit
Touche pour continuer|Tap to continue
Aucun bonus pour l’instant|No bonus yet
Tenue : @|Outfit: @
Chance de critique|Critical chance
Dégâts d’un critique|Critical hit damage
soit # par coup critique|that’s # per critical hit
# fois ton attaque, en un seul coup|# times your attack, in a single blow
Touche pour fermer|Tap to close
# min|# min
Dès que tu as l’or, le jeu achète la moins chère|As soon as you have the gold, the game buys the cheapest
des améliorations cochées. Tes choix restent après un Éveil.|of the ticked upgrades. Your choices survive an Awakening.
Or mis de côté, pour le marchand|Gold set aside, for the merchant
Une part de tout l’or gagné. Tu peux le dépenser à la main.|A share of all gold earned. You can spend it by hand.
De côté : # or sur #|Set aside: # gold of #
Tu as # or|You have # gold
Quêtes du jour|Daily quests
nouvelles dans @|new ones in @
Quête déjà changée aujourd’hui|Quest already changed today
Tu peux en changer une par jour|You can change one per day
Prise|Claimed
Coffre doré : tout en double|Golden chest: everything doubled
Coffre du Carnet|Journal chest
Prêt !|Ready!
# / 3 quêtes|# / 3 quests
Une lignée d’or, et une surprise :|A golden line, and a surprise:
Et une surprise :|And a surprise:
étoile d’arme # %|weapon star # %
lien de gardien # %|guardian bond # %
lignée d’or # %|golden line # %
pluie d’éclats # %|shard shower # %
Le doré !|Golden!
Doré dans #|Golden in #
Coffre doré|Golden chest
@ : +# étoile(s)|@: +# star(s)
Pluie d’éclats : +# !|Shard shower: +#!
Lignée d’or, dans ta réserve|Golden line, in your reserve
Lien, dans ta réserve|Bond, in your reserve
Mes équipes|My teams
@ craint l’élément @ : dégâts ×#|@ is weak to @: damage ×#
Vide. Enregistre ici ton équipe du moment.|Empty. Save your current team here.
Duos : sors les deux ensemble|Duos: send both out together
Envoie tes compagnons au repos, même quand tu ne joues pas|Send out resting companions, even while you’re not playing
À l’aise : bonus @|At ease: @ bonus
@ ou @|@ or @
Elles sont revenues !|They are back!
Encore @|@ left
# lien(s), # % de légendaire|# bond(s), # % legendary
# % de légendaire|# % legendary
+# XP pour chaque compagnon|+# XP for each companion
Aucun compagnon au repos disponible|No resting companion available
Un combat par étage, une règle par combat|One fight per floor, one rule per fight
Sommet atteint|Summit reached
La Tour est à toi|The Tower is yours
grand gardien|great guardian
Gain|Reward
Relique et @ : @|Relic and @: @
Relique : @|Relic: @
XP pour tes compagnons|XP for your companions
Ton équipe|Your team
Aucun compagnon sorti|No companion out
Reliques #|Relics #
étage # : @|floor #: @
toutes trouvées|all found
Étage # conquis !|Floor # conquered!
Temps écoulé, retente !|Time’s up, try again!
Tu es tombé, retente !|You fell, try again!
Éveillé # fois|Awakened # times
record : portail #|best: gate #
Recommence plus fort, garde tes compagnons|Start again stronger, keep your companions
Rang #, sans limite|Rank #, no limit
# h #|# h #
Rang # / #|Rank # / #
sans limite|no limit
Maintenant|Now
Au prochain rang|At the next rank
Demande : @|Requires: @
Il manque # éclat(s)|# more shard(s) needed
Complet|Complete
Tout est à toi !|Everything is yours!
T’éveiller ?|Awaken?
Portail #. Plus tu vas loin, plus tu gagnes d’éclats.|Gate #. The further you go, the more shards you earn.
Tu gardes|You keep
Tes compagnons et leurs niveaux|Your companions and their levels
Tes tenues|Your outfits
Tes éclats et tes talents|Your shards and talents
Ton arme : @|Your weapon: @
Tu recommences|You restart
Portail 1, niveau 1|Gate 1, level 1
L’or et les améliorations|Gold and upgrades
Tes autres armes, l’essence|Your other weapons, essence
Tes armes et l’essence|Your weapons and essence
Tes # liens en attente : perdus|Your # waiting bonds: lost
Les places de compagnon, à rouvrir|Companion slots, to reopen
Tu renais plus fort|You are reborn stronger
Touche pour choisir tes talents|Tap to choose your talents
Tes compagnons ont veillé|Your companions kept watch
# h # min d’absence|# h # min away
# min d’absence|# min away
# monstres vaincus|# monsters beaten
Touche un lien pour changer. Un nouveau compagnon ou une lignée d’or|Tap a bond to change it. A new companion or a golden line
n’est jamais libéré sans te demander.|is never set free without asking you.
Toutes :|All:
Ton héros se bat tout seul.|Your hero fights alone.
Rends-le plus fort, trouve ses armes|Make your hero stronger, find weapons
et apprivoise les monstres que tu vaincs.|and tame the monsters you beat.

Ruine|Ruin
Vieille salle|Old hall
Grand hall|Great hall
Grand refuge|Grand refuge
Nuit|Night
Royal|Royal
Cristal|Crystal
Le trône|The throne
Le tapis|The rug
Le vitrail|The stained glass
Les statues|The statues
Les tentures|The drapes
Les lustres|The chandeliers
La cheminée|The fireplace
Le grand coussin|The big cushion
Le râtelier d’armes|The weapon rack
La bibliothèque|The library
La table du conseil|The council table
La fontaine|The fountain
Facile|Easy
Moyenne|Medium
Longue|Long
Vaincs # monstres|Beat # monsters
Vaincs # boss de portail|Beat # gate bosses
Porte # coups critiques|Land # critical hits
Gagne # niveaux d’amélioration|Gain # upgrade levels
Forge ton arme # fois|Forge your weapon # times
Apprivoise ou libère # monstres|Tame or set free # monsters
Lance ta technique # fois|Use your skill # times
Frappe # fois du doigt|Strike # times by tapping
Fais # rencontre(s)|Have # encounter~
Envoie # expédition(s)|Send # expedition~
Tente # étage(s) de la Tour|Try # Tower floor~
Gagne # duel(s)|Win # duel~
Caresse # compagnon(s) au refuge|Pet # companion~ in the refuge
Fais une descente au donjon|Descend into the dungeon
Livre un siège|Fight a siege
Le refuge est achevé|The refuge is complete
Le refuge renaît|The refuge rises again
# meuble(s) sur #|# furnishing(s) of #
Tout est posé|Everything is in place
# siège(s) gagné(s)|# siege(s) won
# étoiles de duel|# duel stars
étage # de la Tour|Tower floor #
# compagnon a un cadeau pour toi|# companion has a gift for you
# compagnons ont un cadeau pour toi|# companions have a gift for you
Touche un compagnon, il te répondra|Touch a companion, it will answer
Toute ta troupe est au combat|Your whole troop is fighting
Aucun compagnon ici pour l’instant|No companion here yet
Glisse pour visiter. Ceux au repos gagnent un peu d’XP.|Swipe to look around. Resting companions earn a little XP.
Encore # meuble(s) pour devenir « @ »|# more furnishing(s) to become “@”
Ton refuge est achevé|Your refuge is complete
Posé|Placed
À toi|Yours
Gagné !|Won!
Décorer|Decorate
Terminé|Done
Touche un style pour changer quand tu veux|Tap a style to change anytime
Cristal : @, puis c’est gratuit|Crystal: @, then it’s free

Portail # : @|Gate #: @
Portail #|Gate #
@ #/#|@ #/#
@ : @|@: @
@ + @|@ + @
@, @|@, @
@ niv. #|@ lv. #
@ +# %|@ +# %
@ −# %|@ −# %
@ +#|@ +#
@ ×#|@ ×#
@ #|@ #
@ II|@ II
@ III|@ III
@ IV|@ IV
+# @|+# @
# @|# @
@ !|@!
@ ?|@?`;

const NOMBRE = '[\\d.,/]+(?:[a-zA-Z]{1,2}(?![a-zà-ÿ]))?';
const exact = new Map();
const motifs = [];
for (const l of TABLE.split('\n')) {
  const [fr, en] = l.split('|');
  if (!en) continue;
  if (!/[#@]/.test(fr)) { if (!exact.has(fr.toLowerCase())) exact.set(fr.toLowerCase(), en); continue; }
  const jetons = fr.match(/[#@]/g);
  const source = fr.replace(/\(s\)/g, '\u0001').replace(/[.*+?^${}()[\]\\]/g, '\\$&').replace(/\u0001/g, 's?').replace(/#/g, `(${NOMBRE})`).replace(/@/g, '(.+?)').replace(/ +/g, '\\s+');
  motifs.push([new RegExp(`^${source}$`, 'i'), en, jetons]);
}

const lettres = /[A-Za-zÀ-ÿŒœ]{2}/;
const chiffres = (s) => s.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)Md\b/g, '$1B').replace(/(\d)[ \u00a0]%/g, '$1%').replace(/%\s+%/g, '%');
/** Rend au texte anglais la casse du texte français. */
function casse(fr, en) {
  const l = fr.match(/[A-Za-zÀ-ÿŒœ]/g);
  if (!l) return en;
  if (l.length > 2 && fr === fr.toUpperCase()) return en.toUpperCase();
  if (l[0] !== l[0].toLowerCase()) return /^[a-zà-ÿœ]/i.test(fr) ? en.replace(/^[a-z]/, (c) => c.toUpperCase()) : en;
  return exact.get(fr.toLowerCase()) === en ? en.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()) : en;
}
/** Traduit, ou rend null si rien ne correspond. */
function cherche(s, prof = 0) {
  if (!lettres.test(s) || /^[\d.,+−×/ ]+[a-zA-Z]{1,2}$/.test(s)) return s;
  const e = exact.get(s.toLowerCase());
  if (e) return casse(s, e);
  if (prof > 4) return null;
  if (/\s·\s|\s{3}/.test(s)) { // d'abord la phrase entière, puis chaque morceau
    const v = motif(s, prof, true);
    if (v) return v;
    let ok = true;
    const r = s.split(/(\s+·\s+|\s{3,})/).map((m) => { const x = cherche(m, prof + 1); if (x === null) ok = false; return x ?? m; }).join('');
    return ok ? r : prof ? null : (manque(s), r);
  }
  return motif(s, prof, false);
}
function motif(s, prof, entier) {
  for (const [re, en, jetons] of motifs) {
    if (entier && !re.source.includes('·')) continue;
    const m = re.exec(s);
    if (!m) continue;
    let premier = null;
    const parts = { '#': [], '@': [] };
    let ok = true;
    jetons.forEach((j, i) => {
      const v = m[i + 1];
      if (j === '#') { premier ??= v; parts['#'].push(v); } else { const x = cherche(v, prof + 1); if (x === null) ok = false; parts['@'].push(x ?? v); }
    });
    if (!ok) continue;
    const un = premier === '1';
    return casse(s, en.replace(/\(s\)|~/g, un ? '' : 's').replace(/[#@]/g, (j) => parts[j].shift()));
  }
  return null;
}

const FAIT = '\u2060';
let actif = false;
const deja = new Map();
/** Textes restés en français : lus par les tests. */
export const oublis = new Set();
const manque = (s) => { if (oublis.size < 500) oublis.add(s); };
export const anglais = (v) => { actif = v; if (globalThis.document) document.documentElement.lang = v ? 'en' : 'fr'; };
export const enAnglais = () => actif;
export function tr(s) {
  if (!actif || typeof s !== 'string' || !s) return s;
  if (s.includes(FAIT)) return s.replaceAll(FAIT, '');
  let r = deja.get(s);
  if (r !== undefined) return r;
  r = s.includes('\n') ? s.split('\n').map(tr).join('\n') : cherche(s.replace(/\u00a0/g, ' '));
  if (r === null) { manque(s); r = s; }
  r = chiffres(r);
  if (deja.size > 3000) deja.clear();
  deja.set(s, r);
  return r;
}
/** Mots d'un texte à couper en lignes : déjà traduits, et marqués pour ne pas l'être deux fois. */
export const mots = (s) => { const l = tr(s).replace(/ (?=[%!?:×])/g, '\u00a0').split(' '); return actif ? l.map((m) => FAIT + m) : l; };
/** Tout ce qui s'écrit sur ce canvas passe par la traduction. */
export function traduis(c) {
  for (const k of ['fillText', 'strokeText']) { const f = c[k].bind(c); c[k] = (s, x, y, l) => (l === undefined ? f(tr(s), x, y) : f(tr(s), x, y, l)); }
  const m = c.measureText.bind(c);
  c.measureText = (s) => m(tr(s));
}
