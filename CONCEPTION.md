# Dernier Lacet : document de conception

Version exportée le 13 décembre 2026.

> **Consignes pour Claude Code**
>
> - Lire ce document en entier avant d'écrire du code.
> - Code, noms de fichiers et commentaires en anglais ; textes affichés dans le jeu en français.
> - Commencer par l'étape 1 du plan (le prototype) et demander avant de passer à la suite.

## Le jeu en bref

Un jeu de cyclisme original, centré sur la carrière d'un coureur qui part simple équipier et vise le rôle de leader.

**Nom :** Dernier Lacet.

- **Univers :** nom, équipes et coureurs inventés, sans la marque Tour de France. Les niveaux s'inspirent du peloton réel, sans copier de base de données, et un éditeur permet de renommer les coureurs.
- **Support :** PC, dans le navigateur, avec manette en option. La PS5 n'est pas visée au départ, car elle demande l'agrément de Sony.
- **Style :** des graphismes un peu dessinés plutôt que réalistes.

**Boucle de jeu :** préparer (entraînement, choix du vélo) → courir (course jouée ou simulée) → récolter (expérience, moral, matériel, confiance) → progresser (points d'aptitude, rang dans l'équipe) → course suivante.

## La carrière

Le coureur gravit la hiérarchie de son équipe en gagnant la confiance du directeur sportif.

1. **Équipier :** chercher les bidons, protéger le leader, rouler en tête du peloton.
2. **Équipier de confiance :** droit de prendre les échappées sur certaines étapes.
3. **Co-leader :** certaines courses sont pour lui, avec des tensions avec le leader en place.
4. **Leader :** l'équipe roule pour lui et il donne des ordres à ses équipiers et pèse sur le recrutement.

Désobéir aux consignes fait baisser la confiance. Une victoire arrachée ainsi peut toutefois rendre populaire et attirer d'autres équipes.

Le rôle d'équipier doit rester amusant, avec des missions courtes et claires.

### Une histoire sans cinématiques

- Un briefing avant la course, la radio pendant, les titres de presse après.
- Un rival que l'on retrouve d'année en année.
- Des moments forts : première victoire, première sélection pour le grand tour, prise de la place du leader.

### Des victoires qui rapportent

- **Matériel** lié à l'exploit : cadre léger après une arrivée au sommet, roues aéro après un chrono.
- **Sponsors personnels :** des objectifs à remplir et du matériel exclusif.
- **Équipe :** un meilleur contrat, un équipier fidèle au choix.
- **Public :** des pancartes et le nom du coureur peint sur la route des cols.
- **Style :** peinture du vélo, casque, lunettes.

### Les contrats

Un contrat fixe des conditions concrètes plutôt qu'un simple salaire :

- le rôle et les courses où le coureur est leader ;
- le nombre d'équipiers à son service ;
- la qualité du matériel et des stages.

Une grande équipe offre un meilleur matériel, mais on y passe après les stars. Une petite donne tout de suite le rôle de leader, avec peu de soutien.

## La progression du coureur

L'expérience se gagne en course et se dépense librement en points d'aptitude. Chaque point coûte plus cher que le précédent.

- Une course simulée rapporte nettement moins d'expérience qu'une course jouée.
- L'entraînement ne donne aucun point d'aptitude.
- Tout maximiser est impossible : il faut choisir un profil (grimpeur, sprinteur, puncheur…).
- Des objectifs dépassent les notes : les trois grands tours, les grandes classiques, un rival.
- Des exploits débloquent des talents, par exemple « descendeur » après une victoire acquise en descente.

## La forme et l'entraînement

Deux jauges visibles remplacent le hasard : la condition et la fatigue.

- L'entraînement (stages en altitude, blocs d'intensité, repos) agit sur ces jauges et permet de planifier ses pics de forme.
- Une course simulée entretient le rythme, sans aucun malus.
- Une course jouée et réussie ajoute un bonus de moral.

### Le moral

Le moral est un bonus temporaire, affiché clairement :

- la jauge d'attaque se recharge un peu plus vite ;
- le coureur tient mieux au bord de la défaillance.

Il monte avec une victoire ou un objectif réussi en course jouée, puis revient au neutre en quelques courses. Il reste modeste, pour ne pas éclipser la forme et les aptitudes.

## Le vélo et le matériel

Chaque pièce a un avantage et un défaut, pour qu'aucun montage ne soit le meilleur partout. Le choix se fait avant chaque étape.

- **Roues hautes :** rapides sur le plat, instables par vent de côté.
- **Pneus tendres :** accrocheurs sous la pluie, mais plus fragiles.
- **Poids :** minimum réglementaire de 6,8 kg ; une fois atteint, on travaille l'aérodynamisme.

Les résultats et les sponsors débloquent les pièces.

## Le personnage

Un éditeur par éléments permet de composer son coureur : forme du visage, yeux, nez, cheveux, barbe et morphologie.

Le style un peu dessiné rend cette variété réalisable, contrairement à des visages réalistes.

## La course

Le plaisir de rouler passe en premier : sans lui, la carrière ne tient pas. Chaque course peut être jouée ou simulée.

- Un peloton crédible : relais, échappées et une aspiration visible, qui montre l'énergie économisée à l'abri.
- Du vent et des bordures qui obligent à bien se placer.
- Deux jauges, pour les efforts longs et pour les attaques, rechargées par des gels. Vider les deux provoque la défaillance.
- Des décisions nettes : suivre une attaque ou non, quand manger, quand lancer le sprint.
- Une radio d'équipe qui donne les écarts et les consignes.
- Une météo qui change vraiment la course.
- Un bon tutoriel pour les nouveaux venus.

### Les ordres du leader

Une fois leader, le joueur donne des ordres à ses équipiers. Les ordres disponibles :

- rouler en tête du peloton ;
- protéger le leader ;
- aller chercher les bidons ;
- partir en échappée ou en reprendre une ;
- emmener le sprint.

### Les commandes

| Action                        | Manette PS5            | Clavier (AZERTY)       |
| ----------------------------- | ---------------------- | ---------------------- |
| Se placer                     | Stick gauche           | Q / D                  |
| Doser l'effort                | R2, progressif         | Z / S, par paliers     |
| Bloquer l'allure              | Triangle               | Automatique avec Z / S |
| Freiner                       | L2                     | Maj                    |
| Attaquer, sprinter            | Croix, maintenue       | Espace                 |
| Prendre la roue devant        | R1                     | E                      |
| Position aéro                 | Rond                   | A                      |
| Gel effort long / attaque     | Flèche gauche / droite | 1 / 2                  |
| Ordres aux équipiers (leader) | L1 + stick droit       | R + 1 à 5              |

- Bloquer l'allure évite de tenir la gâchette pendant toute une étape.
- Prendre la roue garde automatiquement le coureur à l'abri.
- Au sprint, on maintient la touche : le moment du lancement et la roue choisie comptent.
- La course ralentit tant que la radio des ordres est ouverte.

## Le plan et les points ouverts

La conception se termine avant d'écrire du code. Le développement suivra ensuite cet ordre :

1. Un prototype : une étape, une 3D simple, l'aspiration, l'énergie et le sprint.
2. La tactique : consignes aux équipiers, échappées, bordures.
3. Le relief, les décors et la météo.
4. Plusieurs étapes et le mode carrière.

Le prototype se contente d'une étape courte (8 à 10 km). Les étapes suivantes auront une longueur réelle, avec une accélération du temps réglable pendant la course jouée.

### Le stack technique envisagé

| Brique                      | Choix                                                  |
| --------------------------- | ------------------------------------------------------ |
| Langage                     | TypeScript                                             |
| 3D                          | Three.js                                               |
| Menus et écrans de carrière | React                                                  |
| Outil de développement      | Vite                                                   |
| Sauvegardes                 | Dans le navigateur (IndexedDB), avec export en fichier |
| Tests                       | Vitest                                                 |
| Suivi du code               | Dépôt GitHub, développé avec Claude Code               |

Le moteur de course (effort, aspiration, adversaires) reste séparé de l'affichage. Il sert ainsi aux courses jouées comme aux courses simulées, et se teste sans la 3D.

### Écarté pour l'instant

- Tout système lié à l'âge : ni apogée, ni déclin.
- La possibilité de simuler une course puis d'en jouer seulement le final.
