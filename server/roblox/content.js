/**
 * NOX ROBLOX LAB — contenu pédagogique.
 *
 * Chaque défi (challenge) est un projet réel à construire dans Roblox Studio.
 * Les objectifs sont déclaratifs et vérifiés côté serveur par analyse du fichier
 * .rbxlx exporté (arbres d'instances + sources des scripts) : l'élève ne peut pas
 * valider un défi en important une map déjà faite.
 */

/** Modèles de départ vierges proposés au téléchargement. */
export const starterTemplates = {
  'terrain-vierge': {
    name: 'Terrain vierge — baseplate + Spawn',
    description:
      'Une baseplate, un point d’apparition et un Terrain vide : à vous de construire tout le reste.',
    withTerrain: false,
    folders: [],
  },
  'parcelle-tycoon': {
    name: 'Parcelle vierge — Tycoon',
    description: 'Une baseplate, un Spawn et un dossier Assets vide pour vos droppers et boutons.',
    withTerrain: false,
    folders: ['Assets'],
  },
  'sim-base': {
    name: 'Monde vierge — Simulator',
    description: 'Baseplate, Spawn et Terrain vide : le monde de collecte est entièrement à créer.',
    withTerrain: false,
    folders: ['Collectibles'],
  },
  'survie-base': {
    name: 'Terrain de survie vierge',
    description: 'Baseplate, Spawn et Terrain vide pour sculpter votre île de survie.',
    withTerrain: false,
    folders: ['Resources'],
  },
  'jeu-base': {
    name: 'Projet vierge — Jeu complet',
    description: 'Baseplate, Spawn, Terrain vide, ServerScriptService et StarterGui prêts à remplir.',
    withTerrain: false,
    folders: ['ServerScriptService', 'StarterGui'],
  },
};

/** Niveaux de progression (XP cumulés des défis validés). */
export const levels = [
  { level: 1, name: 'Explorateur', minXp: 0 },
  { level: 2, name: 'Bâtisseur', minXp: 150 },
  { level: 3, name: 'Apprenti développeur', minXp: 420 },
  { level: 4, name: 'Créateur de mondes', minXp: 800 },
  { level: 5, name: 'Développeur confirmé', minXp: 1300 },
  { level: 6, name: 'Architecte de jeux', minXp: 2000 },
  { level: 7, name: 'Maître NOX', minXp: 2900 },
];

/** Badges débloqués automatiquement. */
export const badges = [
  {
    id: 'premier-defi',
    name: 'Premier défi validé',
    description: 'Votre première construction a passé la vérification complète.',
    icon: 'check',
    requirement: { type: 'validated', count: 1 },
  },
  {
    id: 'lua-apprenti',
    name: 'Apprenti Lua',
    description: 'Trois exercices Lua validés dans vos projets.',
    icon: 'code',
    requirement: { type: 'lua', count: 3 },
  },
  {
    id: 'lua-maitre',
    name: 'Plume Lua',
    description: 'Dix exercices Lua validés, sans code copié.',
    icon: 'bolt',
    requirement: { type: 'lua', count: 10 },
  },
  {
    id: 'obby',
    name: 'Architecte d’Obby',
    description: 'Parcours « Construire un Obby » terminé de bout en bout.',
    icon: 'gamepad',
    requirement: { type: 'track', track: 'obby' },
  },
  {
    id: 'tycoon',
    name: 'Magnat du Tycoon',
    description: 'Parcours « Construire un Tycoon » terminé de bout en bout.',
    icon: 'chart',
    requirement: { type: 'track', track: 'tycoon' },
  },
  {
    id: 'simulator',
    name: 'Créateur de Simulator',
    description: 'Parcours « Construire un Simulator » terminé de bout en bout.',
    icon: 'spark',
    requirement: { type: 'track', track: 'simulator' },
  },
  {
    id: 'survie',
    name: 'Survivant',
    description: 'Parcours « Créer un jeu de survie » terminé de bout en bout.',
    icon: 'shield',
    requirement: { type: 'track', track: 'survie' },
  },
  {
    id: 'jeu-complet',
    name: 'Studio complet',
    description: 'Parcours « Jeu complet avec sauvegarde et interface » terminé.',
    icon: 'star',
    requirement: { type: 'track', track: 'complet' },
  },
  {
    id: 'cinq-defis',
    name: 'Bâtisseur sérieux',
    description: 'Cinq défis de construction validés.',
    icon: 'cube',
    requirement: { type: 'validated', count: 5 },
  },
  {
    id: 'dix-defis',
    name: 'Constructeur confirmé',
    description: 'Dix défis validés avec preuves vérifiées.',
    icon: 'layout',
    requirement: { type: 'validated', count: 10 },
  },
];

/* ------------------------------------------------------------------ helpers */

const construction = (objectives, extra = {}) => ({
  kind: 'construction',
  objectives,
  ...extra,
});

const luaObjective = (example, label) => ({
  type: 'scriptPattern',
  pattern: example,
  example,
  label,
});

/* -------------------------------------------------------------------- tracks */

export const robloxTracks = [
  {
    slug: 'obby',
    title: 'Construire un Obby',
    tagline: 'Un parcours d’obstacles aérien, jouable de bout en bout.',
    description:
      'Vous construisez votre propre Obby : plateformes, checkpoints, pièges et script de progression. Le projet final est un niveau complet que vous pouvez publier sur Roblox.',
    project:
      'Projet final : un Obby de 25 pièces minimum avec 4 checkpoints, 3 pièges et un script de chrono/progression.',
    level: 'Débutant',
    accent: 'amber',
    icon: 'gamepad',
    starter: 'terrain-vierge',
    isPremium: false,
    challenges: [
      {
        slug: 'obby-socle',
        title: 'Socle et parcours aérien',
        summary: 'Construire la baseplate, un Spawn et vos premières plateformes à plusieurs hauteurs.',
        minutes: 40,
        xp: 120,
        brief: [
          'Un Obby commence par une base solide : une baseplate assez grande pour accueillir tout le parcours, un Spawn bien placé et une série de plateformes qui montent.',
          'Dans cet atelier, vous ne téléchargez aucune map : vous partez du terrain vierge fourni et vous construisez chaque plateforme vous-même.',
          'Astuce de pro : utilisez la grille (View → Grid) et le snap de rotation pour aligner les plateformes au quart de stud.',
        ],
        steps: [
          'Téléchargez le terrain vierge et ouvrez-le dans Roblox Studio (File → Open).',
          'Renommez la baseplate « Baseplate » et agrandissez-la si besoin (propriété Size).',
          'Créez 3 plateformes ou plus, nommées Platform1, Platform2, Platform3… (propriété Name).',
          'Placez-les à au moins deux hauteurs différentes pour créer une montée.',
          'Ajoutez un script dans ServerScriptService qui souhaite la bienvenue au joueur.',
          'Exportez le projet en .rbxlx (File → Save to File As → Roblox Location Files) et envoyez-le.',
        ],
        objectives: [
          { id: 'parts', type: 'partCount', min: 8, label: 'Au moins 8 pièces construites (baseplate incluse)' },
          {
            id: 'platforms',
            type: 'namePattern',
            pattern: '^Platform\\d+$',
            sampleName: 'Platform1',
            min: 3,
            label: '3 plateformes nommées Platform1, Platform2, Platform3…',
          },
          { id: 'spawn', type: 'classCount', className: 'SpawnLocation', min: 1, label: 'Un point d’apparition (SpawnLocation)' },
          { id: 'heights', type: 'heightVariety', min: 2, label: 'Au moins 2 hauteurs différentes entre les pièces' },
          { id: 'scripts', type: 'scriptCount', min: 1, label: 'Au moins un script Lua dans le projet' },
        ],
        luaExercise: {
          title: 'Script : message de bienvenue',
          prompt:
            'Écrivez un script serveur qui écoute l’arrivée d’un joueur et affiche un message de bienvenue dans la console du serveur.',
          starterCode:
            '-- Message de bienvenue pour chaque joueur\nlocal Players = game:GetService("Players")\n\n-- À vous : écoutez PlayerAdded puis affichez un message\n',
          minLines: 4,
          patterns: [
            { pattern: 'Players', label: 'Utilise le service Players' },
            { pattern: 'PlayerAdded', label: 'Écoute l’événement PlayerAdded' },
            { pattern: 'print|SendNotification|TextLabel', label: 'Affiche un message au joueur' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['plateforme', 'hauteur', 'spawn', 'baseplate'] },
        hints: [
          'Une plateforme standard mesure 4×1×4 studs et reste Anchored = true.',
          'Pour une montée douce, montez de 2 à 4 studs entre deux plateformes.',
        ],
      },
      {
        slug: 'obby-checkpoints',
        title: 'Checkpoints et respawn',
        summary: 'Créer 4 checkpoints qui font réapparaître le joueur à l’endroit atteint.',
        minutes: 50,
        xp: 140,
        brief: [
          'Un Obby sans checkpoint est injouable. Vous allez créer des checkpoints nommés et un script qui déplace le point de réapparition du joueur.',
          'Le script doit détecter le contact (Touched) et retrouver le personnage du joueur (HumanoidRootPart) pour changer son point de spawn.',
        ],
        steps: [
          'Dupliquez votre plateforme de départ pour créer 4 checkpoints nommés Checkpoint1 → Checkpoint4.',
          'Ajoutez un script serveur « CheckpointHandler ».',
          'Dans le script, connectez Touched sur chaque checkpoint.',
          'Vérifiez que c’est bien un joueur qui touche (HumanoidRootPart + Humanoid).',
          'Déplacez le SpawnLocation (ou une valeur partagée) au checkpoint atteint.',
          'Exportez et envoyez votre projet avec une capture du parcours et une capture de l’explorateur montrant vos checkpoints.',
        ],
        objectives: [
          {
            id: 'checkpoints',
            type: 'namePattern',
            pattern: '^Checkpoint\\d+$',
            sampleName: 'Checkpoint1',
            min: 4,
            label: '4 checkpoints nommés Checkpoint1 → Checkpoint4',
          },
          { id: 'touch', type: 'scriptPattern', pattern: 'Touched', example: 'checkpoint.Touched:Connect(function(hit)', label: 'Un script relié à l’événement Touched' },
          {
            id: 'player',
            type: 'scriptPattern',
            pattern: 'HumanoidRootPart',
            example: 'local character = hit.Parent',
            label: 'Le script identifie le personnage du joueur',
          },
          { id: 'parts', type: 'partCount', min: 14, label: 'Au moins 14 pièces (parcours + checkpoints)' },
          { id: 'spawn', type: 'classCount', className: 'SpawnLocation', min: 1, label: 'Un point d’apparition dans la scène' },
        ],
        luaExercise: {
          title: 'Script : changement de point de réapparition',
          prompt:
            'Écrivez la fonction qui, quand un checkpoint est touché, déplace le SpawnLocation du niveau vers la position du checkpoint.',
          starterCode:
            'local checkpoint = script.Parent\nlocal spawnPad = workspace:WaitForChild("SpawnLocation")\n\n-- À vous : détectez le contact et déplacez spawnPad\n',
          minLines: 5,
          patterns: [
            { pattern: 'Touched', label: 'Utilise Touched' },
            { pattern: 'Humanoid', label: 'Vérifie qu’il s’agit d’un personnage' },
            { pattern: 'Position|CFrame', label: 'Déplace le point d’apparition' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['checkpoint', 'respawn', 'touched', 'script'] },
        hints: ['hit.Parent peut être un accessoire : remontez jusqu’au Model contenant un Humanoid.'],
      },
      {
        slug: 'obby-pieges',
        title: 'Pièges et difficulté',
        summary: 'Ajouter 3 pièges nommés et un script qui inflige des dégâts.',
        minutes: 55,
        xp: 160,
        brief: [
          'La difficulté d’un Obby vient de ses pièges : plaques qui font mal, blocs qui tombent, zones qui ralentissent.',
          'Vous créez au moins 3 pièges nommés Trap1, Trap2, Trap3 et un script serveur qui retire de la vie au joueur au contact.',
        ],
        steps: [
          'Créez 3 pièces nommées Trap1, Trap2, Trap3 (couleur rouge, Anchored = true).',
          'Ajoutez un script serveur « TrapDamage ».',
          'Connectez Touched et vérifiez la présence d’un Humanoid.',
          'Utilisez Humanoid:TakeDamage(25) ou réduisez Health.',
          'Ajoutez un délai (debounce) pour ne pas tuer instantanément.',
          'Exportez, puis envoyez 2 captures : vue d’ensemble + explorateur avec les pièges.',
        ],
        objectives: [
          { id: 'traps', type: 'namePattern', pattern: '^Trap\\d+$', sampleName: 'Trap1', min: 3, label: '3 pièges nommés Trap1, Trap2, Trap3' },
          { id: 'damage', type: 'scriptPattern', pattern: 'TakeDamage|Health', example: 'humanoid:TakeDamage(25)', label: 'Le script inflige des dégâts (TakeDamage ou Health)' },
          { id: 'touch', type: 'scriptPattern', pattern: 'Touched', example: 'trap.Touched:Connect(function(hit)', label: 'Un script relié à Touched' },
          { id: 'parts', type: 'partCount', min: 18, label: 'Au moins 18 pièces dans le niveau' },
          { id: 'scripts', type: 'scriptCount', min: 2, label: 'Au moins 2 scripts (checkpoints + pièges)' },
        ],
        luaExercise: {
          title: 'Script : dégâts avec anti-spam',
          prompt: 'Complétez le script de piège avec un debounce pour ne pas infliger 60 dégâts par seconde.',
          starterCode:
            'local trap = script.Parent\nlocal damage = 25\nlocal cooldown = 1\nlocal lastHit = {}\n\n-- À vous : Touched + vérification du Humanoid + debounce\n',
          minLines: 6,
          patterns: [
            { pattern: 'Touched', label: 'Utilise Touched' },
            { pattern: 'TakeDamage|Health', label: 'Retire de la vie' },
            { pattern: 'os.time|tick|task.wait|cooldown', label: 'Gère un délai entre deux dégâts' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['piège', 'dégâts', 'touched', 'debounce'] },
        hints: ['Un debounce par joueur évite de vider la vie instantanément.'],
      },
      {
        slug: 'obby-momentum',
        title: 'Plateforme mobile et chrono',
        summary: 'Animer une plateforme avec TweenService et afficher un chrono en jeu.',
        minutes: 60,
        xp: 180,
        brief: [
          'Les meilleurs Obby utilisent le mouvement. Vous créez une plateforme mobile nommée MovingPlatform1 animée par TweenService.',
          'Vous ajoutez aussi un affichage de chrono pour le joueur (TextLabel ou leaderstats).',
        ],
        steps: [
          'Créez une pièce nommée MovingPlatform1.',
          'Ajoutez un script serveur « MovingPlatform ».',
          'Utilisez TweenService avec un TweenInfo en boucle (Reverses = true ou boucle manuelle).',
          'Ajoutez un ScreenGui avec un TextLabel nommé Timer dans StarterGui.',
          'Reliez le chrono au script serveur via une valeur (NumberValue) ou un RemoteEvent.',
          'Exportez et envoyez votre projet avec captures de l’interface et du script.',
        ],
        objectives: [
          { id: 'moving', type: 'namePattern', pattern: '^MovingPlatform\\d*$', sampleName: 'MovingPlatform1', min: 1, label: 'Une plateforme nommée MovingPlatform1' },
          { id: 'tween', type: 'scriptPattern', pattern: 'TweenService', example: 'local TweenService = game:GetService("TweenService")', label: 'Le script utilise TweenService' },
          { id: 'loop', type: 'scriptPattern', pattern: 'task.wait|while true|Reverses', example: 'task.wait(1)', label: 'L’animation tourne en boucle' },
          { id: 'timer', type: 'uiElements', className: 'TextLabel', min: 1, label: 'Un TextLabel pour le chrono' },
          { id: 'parts', type: 'partCount', min: 20, label: 'Au moins 20 pièces dans le niveau' },
        ],
        luaExercise: {
          title: 'Script : tween en boucle',
          prompt: 'Écrivez le script qui déplace la plateforme de 20 studs vers le haut puis revient, indéfiniment.',
          starterCode:
            'local TweenService = game:GetService("TweenService")\nlocal platform = script.Parent\nlocal startPos = platform.Position\n\n-- À vous : créez le tween et la boucle\n',
          minLines: 7,
          patterns: [
            { pattern: 'TweenService', label: 'Utilise TweenService' },
            { pattern: 'TweenInfo', label: 'Configure un TweenInfo' },
            { pattern: 'while|Reverses|task.wait', label: 'Répète le mouvement' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 220, keywords: ['tween', 'plateforme', 'chrono', 'boucle'] },
        hints: ['TweenService:Create(part, info, {Position = ...}) renvoie un tween à démarrer avec :Play().'],
      },
      {
        slug: 'obby-final',
        title: 'Projet final : votre Obby publiable',
        summary: 'Assembler un Obby complet de 25 pièces avec checkpoints, pièges, finish et progression.',
        minutes: 90,
        xp: 240,
        brief: [
          'C’est le projet final du parcours : un Obby complet, cohérent et publiable.',
          'Il doit contenir au moins 25 pièces, 4 checkpoints, 3 pièges, 2 points d’apparition (départ et zone de repos), une plateforme d’arrivée nommée Finish et un suivi de progression via leaderstats.',
          'Envoyez le fichier .rbxlx, 3 captures (vue d’ensemble, checkpoints, interface) et une explication de vos choix de level design.',
        ],
        steps: [
          'Assemblez tout ce que vous avez construit dans les défis précédents.',
          'Ajoutez une pièce nommée Finish (plateforme d’arrivée).',
          'Créez un dossier leaderstats avec un IntValue (par exemple « Etapes »).',
          'Ajoutez un TextLabel affichant la progression du joueur.',
          'Vérifiez que le niveau est terminable sans saut impossible.',
          'Exportez et envoyez le projet avec 3 captures et votre explication.',
        ],
        objectives: [
          { id: 'parts', type: 'partCount', min: 25, label: 'Au moins 25 pièces dans le niveau' },
          { id: 'checkpoints', type: 'namePattern', pattern: '^Checkpoint\\d+$', sampleName: 'Checkpoint1', min: 4, label: '4 checkpoints nommés' },
          { id: 'traps', type: 'namePattern', pattern: '^Trap\\d+$', sampleName: 'Trap1', min: 3, label: '3 pièges nommés' },
          { id: 'finish', type: 'namePattern', pattern: '^Finish', sampleName: 'Finish', min: 1, label: 'Une zone d’arrivée nommée Finish' },
          { id: 'spawns', type: 'classCount', className: 'SpawnLocation', min: 2, label: 'Deux points d’apparition' },
          { id: 'leaderstats', type: 'scriptPattern', pattern: 'leaderstats', example: 'local leaderstats = Instance.new("Folder")', label: 'Un script crée leaderstats' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 1, label: 'Un affichage de progression (TextLabel)' },
          { id: 'scripts', type: 'scriptCount', min: 3, label: 'Au moins 3 scripts serveur' },
        ],
        luaExercise: {
          title: 'Script : progression et arrivée',
          prompt: 'Écrivez le script qui compte les checkpoints atteints dans leaderstats et félicite le joueur à l’arrivée.',
          starterCode:
            'local Players = game:GetService("Players")\n\n-- À vous : leaderstats + compteur + message d’arrivée\n',
          minLines: 8,
          patterns: [
            { pattern: 'leaderstats', label: 'Crée un dossier leaderstats' },
            { pattern: 'IntValue', label: 'Ajoute une valeur numérique de progression' },
            { pattern: 'Finish|Touched', label: 'Détecte l’arrivée' },
          ],
        },
        proof: { minScreenshots: 3, minExplanation: 300, keywords: ['obby', 'checkpoint', 'finish', 'leaderstats'] },
        hints: ['Testez toujours votre Obby en mode Play (F5) avant d’exporter.'],
      },
    ],
  },
  {
    slug: 'tycoon',
    title: 'Construire un Tycoon',
    tagline: 'Une parcelle, des droppers, des boutons d’achat et une sauvegarde.',
    description:
      'Vous construisez un Tycoon complet : parcelle attribuée au joueur, droppers qui génèrent des pièces, boutons d’achat et sauvegarde de la progression.',
    project: 'Projet final : un Tycoon avec parcelle, 3 droppers, 3 boutons d’achat, interface et sauvegarde DataStore.',
    level: 'Intermédiaire',
    accent: 'blue',
    icon: 'chart',
    starter: 'parcelle-tycoon',
    isPremium: false,
    challenges: [
      {
        slug: 'tycoon-parcelle',
        title: 'Parcelle et droppers',
        summary: 'Construire la parcelle du joueur et les premiers droppers de pièces.',
        minutes: 50,
        xp: 150,
        brief: [
          'Un Tycoon repose sur une parcelle réservée au joueur. Vous créez un Model nommé Plot1 qui contient la base, les murs et deux droppers.',
          'Les droppers sont les machines qui font apparaître des pièces : ils doivent être nommés Dropper1, Dropper2…',
        ],
        steps: [
          'Partez du modèle « Parcelle vierge — Tycoon ».',
          'Créez un Model nommé Plot1 contenant le sol de la parcelle.',
          'Ajoutez deux machines nommées Dropper1 et Dropper2.',
          'Ajoutez un SpawnLocation sur la parcelle.',
          'Exportez le projet et envoyez 2 captures (parcelle + explorateur).',
        ],
        objectives: [
          { id: 'models', type: 'modelCount', min: 1, label: 'Un Model de parcelle (Plot1)' },
          { id: 'plot', type: 'namePattern', pattern: '^Plot\\d*$', sampleName: 'Plot1', min: 1, label: 'Une parcelle nommée Plot1' },
          { id: 'droppers', type: 'namePattern', pattern: '^Dropper\\d+$', sampleName: 'Dropper1', min: 2, label: 'Deux droppers nommés Dropper1, Dropper2' },
          { id: 'spawn', type: 'classCount', className: 'SpawnLocation', min: 1, label: 'Un point d’apparition sur la parcelle' },
          { id: 'parts', type: 'partCount', min: 12, label: 'Au moins 12 pièces construites' },
        ],
        luaExercise: {
          title: 'Script : attribuer la parcelle',
          prompt: 'Écrivez le script qui clone la parcelle pour chaque nouveau joueur et la place devant lui.',
          starterCode:
            'local Players = game:GetService("Players")\nlocal template = game.ServerStorage:WaitForChild("Plot1")\n\n-- À vous : clonez la parcelle pour chaque joueur\n',
          minLines: 5,
          patterns: [
            { pattern: 'PlayerAdded', label: 'Écoute l’arrivée des joueurs' },
            { pattern: 'Clone', label: 'Clone la parcelle' },
            { pattern: 'Parent', label: 'Place la parcelle dans le monde' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['parcelle', 'dropper', 'model', 'spawn'] },
        hints: ['Nommez vos Models avec un préfixe stable : c’est ce que la vérification analyse.'],
      },
      {
        slug: 'tycoon-droppers',
        title: 'Droppers qui génèrent des pièces',
        summary: 'Script de dropper : création, chute et nettoyage des pièces.',
        minutes: 55,
        xp: 170,
        brief: [
          'Un dropper doit créer une pièce à intervalle régulier, la laisser tomber et la supprimer après un moment pour éviter de saturer le jeu.',
          'Vous ajoutez un troisième dropper et le script serveur correspondant.',
        ],
        steps: [
          'Ajoutez Dropper3 et nommez proprement les trois machines.',
          'Ajoutez un template de pièce (Part nommée Coin) dans ServerStorage.',
          'Créez un script serveur « Dropper » qui clone la pièce et la place sous le dropper.',
          'Nettoyez les pièces avec Debris ou Destroy après quelques secondes.',
          'Exportez et envoyez 2 captures avec la console du serveur visible.',
        ],
        objectives: [
          { id: 'droppers', type: 'namePattern', pattern: '^Dropper\\d+$', sampleName: 'Dropper1', min: 3, label: 'Trois droppers nommés Dropper1 → Dropper3' },
          { id: 'clone', type: 'scriptPattern', pattern: 'Clone', example: 'local coin = template:Clone()', label: 'Le script clone une pièce' },
          { id: 'cleanup', type: 'scriptPattern', pattern: 'Debris|Destroy', example: 'Debris:AddItem(coin, 15)', label: 'Les pièces sont nettoyées après un délai' },
          { id: 'loop', type: 'scriptPattern', pattern: 'task.wait|while', example: 'task.wait(2)', label: 'La génération est répétée dans le temps' },
          { id: 'parts', type: 'partCount', min: 18, label: 'Au moins 18 pièces sur la parcelle' },
        ],
        luaExercise: {
          title: 'Script : boucle de génération',
          prompt: 'Écrivez la boucle qui fait tomber une pièce toutes les 2 secondes depuis le dropper.',
          starterCode:
            'local dropper = script.Parent\nlocal template = game.ServerStorage:WaitForChild("Coin")\n\n-- À vous : boucle de génération\n',
          minLines: 6,
          patterns: [
            { pattern: 'Clone', label: 'Clone la pièce' },
            { pattern: 'CFrame|Position', label: 'Positionne la pièce sous le dropper' },
            { pattern: 'while|task.wait|Debris', label: 'Répète et nettoie' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['dropper', 'pièce', 'clone', 'nettoyage'] },
        hints: ['Debris:AddItem(coin, 15) évite les fuites de mémoire.'],
      },
      {
        slug: 'tycoon-boutons',
        title: 'Boutons d’achat et monnaie',
        summary: 'Créer 3 boutons d’achat reliés à la monnaie du joueur.',
        minutes: 60,
        xp: 190,
        brief: [
          'Le cœur d’un Tycoon : dépenser de l’argent pour débloquer du contenu. Vous créez trois boutons nommés Buy1, Buy2, Buy3 et une monnaie dans leaderstats.',
          'Chaque bouton vérifie le solde, débite le joueur puis débloque un objet.',
        ],
        steps: [
          'Créez trois boutons nommés Buy1, Buy2, Buy3.',
          'Ajoutez un script qui crée leaderstats avec un IntValue « Cash ».',
          'Sur Touched, vérifiez le solde du joueur.',
          'Débitez le montant et rendez visible l’objet acheté.',
          'Ajoutez un TextButton affichant le solde dans StarterGui.',
          'Exportez et envoyez vos captures avec l’interface visible.',
        ],
        objectives: [
          { id: 'buttons', type: 'namePattern', pattern: '^Buy\\d+$', sampleName: 'Buy1', min: 3, label: 'Trois boutons nommés Buy1 → Buy3' },
          { id: 'leaderstats', type: 'scriptPattern', pattern: 'leaderstats', example: 'local leaderstats = Instance.new("Folder")', label: 'Le script crée leaderstats' },
          { id: 'cash', type: 'scriptPattern', pattern: 'IntValue', example: 'local cash = Instance.new("IntValue")', label: 'La monnaie est un IntValue' },
          { id: 'ui', type: 'uiElements', className: 'TextButton', min: 1, label: 'Un TextButton dans l’interface' },
          { id: 'parts', type: 'partCount', min: 22, label: 'Au moins 22 pièces sur la parcelle' },
        ],
        luaExercise: {
          title: 'Script : achat sécurisé',
          prompt: 'Écrivez la vérification d’achat : solde suffisant, débit, déblocage, message au joueur.',
          starterCode:
            'local button = script.Parent\nlocal price = 100\n\n-- À vous : vérifiez le solde, débitez, débloquez\n',
          minLines: 7,
          patterns: [
            { pattern: 'Touched', label: 'Utilise Touched sur le bouton' },
            { pattern: 'leaderstats|Cash', label: 'Accède à la monnaie du joueur' },
            { pattern: 'Value', label: 'Modifie la valeur du solde' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 220, keywords: ['bouton', 'achat', 'monnaie', 'leaderstats'] },
        hints: ['Toujours vérifier le solde côté serveur : le client ne décide jamais d’un achat.'],
      },
      {
        slug: 'tycoon-sauvegarde',
        title: 'Sauvegarde DataStore',
        summary: 'Sauvegarder et recharger la progression du joueur entre deux sessions.',
        minutes: 65,
        xp: 220,
        brief: [
          'Un Tycoon sans sauvegarde perd tout. Vous ajoutez un DataStore qui enregistre la monnaie et les achats.',
          'Le script doit charger les données à l’arrivée, sauvegarder régulièrement et à la déconnexion, et protéger chaque appel avec pcall.',
        ],
        steps: [
          'Créez un script serveur « SaveService ».',
          'Utilisez DataStoreService:GetDataStore("TycoonData").',
          'Chargez les données dans PlayerAdded (GetAsync + pcall).',
          'Sauvegardez avec SetAsync ou UpdateAsync.',
          'Sauvegardez aussi à PlayerRemoving.',
          'Exportez et envoyez votre projet avec le script complet visible.',
        ],
        objectives: [
          { id: 'datastore', type: 'scriptPattern', pattern: 'DataStoreService', example: 'local DataStoreService = game:GetService("DataStoreService")', label: 'Le script utilise DataStoreService' },
          { id: 'save', type: 'scriptPattern', pattern: 'SetAsync|UpdateAsync', example: 'store:SetAsync(key, data)', label: 'Les données sont réellement écrites (SetAsync/UpdateAsync)' },
          { id: 'pcall', type: 'scriptPattern', pattern: 'pcall', example: 'local ok, err = pcall(function()', label: 'Les appels DataStore sont protégés par pcall' },
          { id: 'leave', type: 'scriptPattern', pattern: 'PlayerRemoving', example: 'Players.PlayerRemoving:Connect(function(player)', label: 'Sauvegarde à la déconnexion' },
          { id: 'parts', type: 'partCount', min: 24, label: 'Au moins 24 pièces sur la parcelle' },
        ],
        luaExercise: {
          title: 'Script : charger et sauvegarder',
          prompt: 'Écrivez le service de sauvegarde complet : chargement, sauvegarde périodique et sauvegarde à la déconnexion.',
          starterCode:
            'local DataStoreService = game:GetService("DataStoreService")\nlocal store = DataStoreService:GetDataStore("TycoonData")\n\n-- À vous : chargement + sauvegarde protégée\n',
          minLines: 10,
          patterns: [
            { pattern: 'GetDataStore', label: 'Ouvre un DataStore' },
            { pattern: 'pcall', label: 'Protège les appels' },
            { pattern: 'SetAsync|UpdateAsync', label: 'Écrit les données' },
            { pattern: 'PlayerRemoving|PlayerAdded', label: 'Gère le cycle de vie du joueur' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 240, keywords: ['datastore', 'sauvegarde', 'pcall', 'déconnexion'] },
        hints: ['En Studio, activez API Services (Game Settings → Security) pour tester DataStore.'],
      },
      {
        slug: 'tycoon-final',
        title: 'Projet final : Tycoon complet',
        summary: 'Un Tycoon publiable : parcelle, 3 droppers, 3 achats, interface et sauvegarde.',
        minutes: 100,
        xp: 280,
        brief: [
          'Assemblez votre Tycoon complet et publiable : parcelle, machines, économie, interface et sauvegarde.',
          'Envoyez 3 captures (parcelle complète, interface, explorateur) et une explication de votre économie : prix, revenus, temps de progression.',
        ],
        steps: [
          'Assemblez parcelle, droppers et boutons d’achat.',
          'Ajoutez une interface avec au moins 2 TextLabel (solde, revenus).',
          'Ajoutez le service de sauvegarde DataStore.',
          'Équilibrez les prix pour 10 minutes de jeu.',
          'Testez avec deux joueurs simultanés.',
          'Exportez et envoyez le projet final.',
        ],
        objectives: [
          { id: 'parts', type: 'partCount', min: 32, label: 'Au moins 32 pièces dans le projet' },
          { id: 'plot', type: 'namePattern', pattern: '^Plot\\d*$', sampleName: 'Plot1', min: 1, label: 'Une parcelle nommée Plot1' },
          { id: 'droppers', type: 'namePattern', pattern: '^Dropper\\d+$', sampleName: 'Dropper1', min: 3, label: 'Trois droppers' },
          { id: 'buttons', type: 'namePattern', pattern: '^Buy\\d+$', sampleName: 'Buy1', min: 3, label: 'Trois boutons d’achat' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 2, label: 'Deux TextLabel dans l’interface' },
          { id: 'datastore', type: 'scriptPattern', pattern: 'DataStoreService', example: 'local DataStoreService = game:GetService("DataStoreService")', label: 'Sauvegarde DataStore présente' },
          { id: 'spawn', type: 'classCount', className: 'SpawnLocation', min: 1, label: 'Un point d’apparition' },
          { id: 'scripts', type: 'scriptCount', min: 3, label: 'Au moins 3 scripts serveur' },
        ],
        luaExercise: {
          title: 'Script : boucle économique complète',
          prompt: 'Écrivez la boucle qui verse les revenus des droppers possédés au solde du joueur, puis sauvegarde.',
          starterCode:
            '-- Revenus passifs + sauvegarde\nlocal Players = game:GetService("Players")\n\n-- À vous : boucle de revenus et sauvegarde\n',
          minLines: 9,
          patterns: [
            { pattern: 'leaderstats', label: 'Utilise leaderstats' },
            { pattern: 'while|task.wait', label: 'Boucle de revenus' },
            { pattern: 'DataStoreService', label: 'Sauvegarde les gains' },
          ],
        },
        proof: { minScreenshots: 3, minExplanation: 300, keywords: ['tycoon', 'économie', 'sauvegarde', 'interface'] },
        hints: ['Un Tycoon équilibré donne une première amélioration en moins de 60 secondes.'],
      },
    ],
  },
  {
    slug: 'simulator',
    title: 'Construire un Simulator',
    tagline: 'Collecte, force, rebirths et interface de statistiques.',
    description:
      'Vous construisez un Simulator complet : orbes à collecter, économie de force, zones de téléportation, rebirths et sauvegarde de la progression.',
    project: 'Projet final : un Simulator avec 5 orbes, 3 zones, interface de stats, rebirth et sauvegarde.',
    level: 'Intermédiaire',
    accent: 'violet',
    icon: 'spark',
    starter: 'sim-base',
    isPremium: false,
    challenges: [
      {
        slug: 'sim-noyau',
        title: 'Orbes à collecter',
        summary: 'Créer 5 orbes collectables qui disparaissent au contact.',
        minutes: 45,
        xp: 150,
        brief: [
          'Un Simulator tourne autour de la collecte : le joueur touche des objets, ils disparaissent et augmentent sa puissance.',
          'Vous créez au moins 5 orbes nommés Orb1 → Orb5 et un script qui les fait disparaître au contact du joueur.',
        ],
        steps: [
          'Créez 5 sphères nommées Orb1 à Orb5.',
          'Placez-les à des endroits différents du monde.',
          'Ajoutez un script serveur « OrbCollect ».',
          'Sur Touched, vérifiez qu’il s’agit d’un joueur puis détruisez l’orbe.',
          'Faites réapparaître l’orbe après quelques secondes (optionnel mais recommandé).',
          'Exportez et envoyez 2 captures.',
        ],
        objectives: [
          { id: 'orbs', type: 'namePattern', pattern: '^Orb\\d+$', sampleName: 'Orb1', min: 5, label: 'Cinq orbes nommés Orb1 → Orb5' },
          { id: 'touch', type: 'scriptPattern', pattern: 'Touched', example: 'orb.Touched:Connect(function(hit)', label: 'Un script utilise Touched' },
          { id: 'destroy', type: 'scriptPattern', pattern: 'Destroy', example: 'orb:Destroy()', label: 'L’orbe est détruit au contact' },
          { id: 'parts', type: 'partCount', min: 12, label: 'Au moins 12 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : collecte d’orbe',
          prompt: 'Écrivez le script qui détruit l’orbe quand un joueur le touche et le fait réapparaître 5 secondes plus tard.',
          starterCode:
            'local orb = script.Parent\nlocal respawnTime = 5\n\n-- À vous : Touched + Destroy + réapparition\n',
          minLines: 6,
          patterns: [
            { pattern: 'Touched', label: 'Utilise Touched' },
            { pattern: 'Destroy', label: 'Détruit l’orbe' },
            { pattern: 'task.wait|Debris|Clone', label: 'Gère la réapparition' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['orbe', 'collecte', 'touched', 'réapparition'] },
        hints: ['Nommer vos orbes Orb1…Orb5 permet de les vérifier et de les référencer dans le code.'],
      },
      {
        slug: 'sim-economie',
        title: 'Économie de force',
        summary: 'Créer leaderstats avec Cash et Strength, et les afficher.',
        minutes: 50,
        xp: 170,
        brief: [
          'La force (Strength) détermine ce que le joueur peut casser ; la monnaie (Cash) sert à acheter des améliorations.',
          'Vous créez les deux valeurs dans leaderstats et un affichage d’interface.',
        ],
        steps: [
          'Ajoutez un script serveur qui crée leaderstats avec deux IntValue : Cash et Strength.',
          'Initialisez Strength à 1 et Cash à 0.',
          'Ajoutez un TextLabel qui affiche Strength et Cash.',
          'Mettez à jour l’affichage quand les valeurs changent (GetPropertyChangedSignal).',
          'Exportez et envoyez vos captures avec l’interface visible.',
        ],
        objectives: [
          { id: 'leaderstats', type: 'scriptPattern', pattern: 'leaderstats', example: 'local leaderstats = Instance.new("Folder")', label: 'Le script crée leaderstats' },
          { id: 'strength', type: 'scriptPattern', pattern: 'Strength', example: 'local strength = Instance.new("IntValue")', label: 'Une valeur Strength existe' },
          { id: 'cash', type: 'scriptPattern', pattern: 'Cash', example: 'local cash = Instance.new("IntValue")', label: 'Une valeur Cash existe' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 1, label: 'Un TextLabel affichant les statistiques' },
          { id: 'parts', type: 'partCount', min: 14, label: 'Au moins 14 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : mise à jour de l’interface',
          prompt: 'Écrivez le script qui met à jour le TextLabel quand Strength change.',
          starterCode:
            'local label = script.Parent\nlocal player = game.Players.LocalPlayer\n\n-- À vous : suivez Strength et mettez à jour le label\n',
          minLines: 6,
          patterns: [
            { pattern: 'leaderstats|Strength', label: 'Accède à Strength' },
            { pattern: 'Changed|GetPropertyChangedSignal', label: 'Réagit au changement' },
            { pattern: 'Text', label: 'Met à jour le texte affiché' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 200, keywords: ['force', 'cash', 'leaderstats', 'interface'] },
        hints: ['value.Changed:Connect(...) ou value:GetPropertyChangedSignal("Value"):Connect(...)'],
      },
      {
        slug: 'sim-zones',
        title: 'Zones et téléportation',
        summary: 'Créer 3 zones de téléportation avec effets visuels.',
        minutes: 55,
        xp: 190,
        brief: [
          'Les Simulator progressent par zones : chaque zone propose des orbes plus puissants.',
          'Vous créez trois zones nommées Zone1, Zone2, Zone3 avec des pads de téléportation.',
        ],
        steps: [
          'Créez 3 zones nommées Zone1, Zone2, Zone3.',
          'Ajoutez un pad de téléportation dans chaque zone.',
          'Ajoutez un script serveur qui téléporte le joueur au contact.',
          'Utilisez CFrame pour définir la destination.',
          'Vérifiez qu’un joueur ne peut pas sortir de la carte.',
          'Exportez et envoyez 2 captures.',
        ],
        objectives: [
          { id: 'zones', type: 'namePattern', pattern: '^Zone\\d+$', sampleName: 'Zone1', min: 3, label: 'Trois zones nommées Zone1 → Zone3' },
          { id: 'teleport', type: 'scriptPattern', pattern: 'CFrame|PivotTo', example: 'character:PivotTo(target.CFrame + Vector3.new(0, 5, 0))', label: 'Le script téléporte via CFrame' },
          { id: 'touch', type: 'scriptPattern', pattern: 'Touched', example: 'pad.Touched:Connect(function(hit)', label: 'Le pad réagit au contact' },
          { id: 'spawn', type: 'classCount', className: 'SpawnLocation', min: 1, label: 'Un point d’apparition' },
          { id: 'parts', type: 'partCount', min: 18, label: 'Au moins 18 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : pad de téléportation',
          prompt: 'Écrivez le script qui téléporte le personnage vers la zone suivante quand il touche le pad.',
          starterCode:
            'local pad = script.Parent\nlocal destination = workspace:WaitForChild("Zone2")\n\n-- À vous : téléportez le personnage\n',
          minLines: 6,
          patterns: [
            { pattern: 'Touched', label: 'Utilise Touched' },
            { pattern: 'CFrame|PivotTo', label: 'Déplace le personnage' },
            { pattern: 'Humanoid|HumanoidRootPart', label: 'Travaille sur le personnage du joueur' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 210, keywords: ['zone', 'téléportation', 'cframe', 'pad'] },
        hints: ['PivotTo déplace proprement un Model (personnage) sans casser les joints.'],
      },
      {
        slug: 'sim-rebirth',
        title: 'Rebirth et multiplicateurs',
        summary: 'Réinitialiser la progression contre un bonus permanent.',
        minutes: 60,
        xp: 220,
        brief: [
          'Le rebirth est la boucle de progression d’un Simulator : le joueur repart de zéro avec un multiplicateur permanent.',
          'Vous ajoutez un compteur de rebirths et un multiplicateur appliqué aux gains.',
        ],
        steps: [
          'Ajoutez une valeur Rebirths dans leaderstats.',
          'Créez un bouton ou un pad de rebirth.',
          'Vérifiez le palier de force requis avant d’accepter.',
          'Réinitialisez Strength et Cash, puis augmentez Rebirths.',
          'Appliquez un multiplicateur de gain basé sur Rebirths.',
          'Exportez et envoyez vos captures avec le résultat visible.',
        ],
        objectives: [
          { id: 'rebirth', type: 'scriptPattern', pattern: 'Rebirths', example: 'local rebirths = Instance.new("IntValue")', label: 'Une valeur Rebirths existe' },
          { id: 'multiplier', type: 'scriptPattern', pattern: 'multiplier|Multiplier|\\*', example: 'local multiplier = 1 + rebirths.Value * 0.5', label: 'Un multiplicateur de gains est appliqué' },
          { id: 'reset', type: 'scriptPattern', pattern: 'Value = 0|Value = 1', example: 'strength.Value = 1', label: 'La progression est réinitialisée' },
          { id: 'ui', type: 'uiElements', className: 'TextButton', min: 1, label: 'Un bouton de rebirth dans l’interface' },
          { id: 'parts', type: 'partCount', min: 20, label: 'Au moins 20 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : rebirth sécurisé',
          prompt: 'Écrivez la fonction de rebirth : vérification du palier, réinitialisation, incrément et nouveau multiplicateur.',
          starterCode:
            'local requiredStrength = 100\n\n-- À vous : vérifiez, réinitialisez, incrémentez\n',
          minLines: 8,
          patterns: [
            { pattern: 'Rebirths', label: 'Incrémente Rebirths' },
            { pattern: 'Value', label: 'Modifie les statistiques' },
            { pattern: 'multiplier|Multiplier|\\*', label: 'Calcule le multiplicateur' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 230, keywords: ['rebirth', 'multiplicateur', 'réinitialisation', 'progression'] },
        hints: ['Un multiplicateur = 1 + rebirths * 0.5 est un bon point de départ.'],
      },
      {
        slug: 'sim-final',
        title: 'Projet final : Simulator complet',
        summary: 'Un Simulator publiable avec collecte, zones, rebirth, interface et sauvegarde.',
        minutes: 100,
        xp: 280,
        brief: [
          'Le projet final rassemble tout : monde de collecte, économie, zones, rebirth et sauvegarde.',
          'Envoyez 3 captures (monde, interface, explorateur) et une explication de votre boucle de gameplay.',
        ],
        steps: [
          'Assemblez orbes, zones et économie.',
          'Ajoutez une interface avec 2 TextLabel et 1 TextButton.',
          'Ajoutez la sauvegarde DataStore des valeurs Strength, Cash et Rebirths.',
          'Vérifiez la progression sur 10 minutes de jeu.',
          'Testez la sauvegarde en quittant et revenant.',
          'Exportez et envoyez le projet final.',
        ],
        objectives: [
          { id: 'parts', type: 'partCount', min: 28, label: 'Au moins 28 pièces dans le monde' },
          { id: 'orbs', type: 'namePattern', pattern: '^Orb\\d+$', sampleName: 'Orb1', min: 5, label: 'Cinq orbes nommés' },
          { id: 'zones', type: 'namePattern', pattern: '^Zone\\d+$', sampleName: 'Zone1', min: 3, label: 'Trois zones nommées' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 2, label: 'Deux TextLabel dans l’interface' },
          { id: 'button', type: 'uiElements', className: 'TextButton', min: 1, label: 'Un TextButton (rebirth / boutique)' },
          { id: 'datastore', type: 'scriptPattern', pattern: 'DataStoreService', example: 'local DataStoreService = game:GetService("DataStoreService")', label: 'Sauvegarde DataStore présente' },
          { id: 'scripts', type: 'scriptCount', min: 3, label: 'Au moins 3 scripts serveur' },
        ],
        luaExercise: {
          title: 'Script : sauvegarde du Simulator',
          prompt: 'Écrivez la sauvegarde complète : Strength, Cash et Rebirths, chargés et enregistrés avec pcall.',
          starterCode:
            'local DataStoreService = game:GetService("DataStoreService")\n\n-- À vous : sauvegarde des trois valeurs\n',
          minLines: 10,
          patterns: [
            { pattern: 'DataStoreService', label: 'Utilise DataStoreService' },
            { pattern: 'pcall', label: 'Protège les appels' },
            { pattern: 'Strength|Cash|Rebirths', label: 'Sauvegarde les statistiques du jeu' },
          ],
        },
        proof: { minScreenshots: 3, minExplanation: 300, keywords: ['simulator', 'orbes', 'rebirth', 'sauvegarde'] },
        hints: ['Sauvegardez un tableau unique : plus simple à faire évoluer qu’une clé par valeur.'],
      },
    ],
  },
  {
    slug: 'survie',
    title: 'Créer un jeu de survie',
    tagline: 'Carte sculptée, cycle jour/nuit, ressources et ennemis.',
    description:
      'Vous créez un jeu de survie : terrain sculpté à la main, cycle jour/nuit, ressources à récolter, ennemis avec IA simple et interface de vie.',
    project: 'Projet final : une carte de survie avec 3 zones, 6 ressources, un ennemi, un cycle jour/nuit et une sauvegarde.',
    level: 'Avancé',
    accent: 'green',
    icon: 'shield',
    starter: 'survie-base',
    isPremium: false,
    challenges: [
      {
        slug: 'survie-carte',
        title: 'Sculpter la carte',
        summary: 'Créer un terrain avec montagnes, plage et 3 zones distinctes.',
        minutes: 60,
        xp: 160,
        brief: [
          'Un jeu de survie vit par sa carte. Vous sculptez le terrain vous-même (outils Terrain de Studio) : collines, plage, eau.',
          'Vous délimitez ensuite trois zones nommées Zone1, Zone2, Zone3 et deux points d’apparition.',
        ],
        steps: [
          'Partez du terrain de survie vierge.',
          'Utilisez l’éditeur Terrain (Region/Add/Subtract) pour créer du relief et de l’eau.',
          'Créez 3 zones nommées Zone1, Zone2, Zone3 (Models ou dossiers).',
          'Ajoutez 2 SpawnLocation à des endroits différents.',
          'Ajoutez au moins 14 pièces (rochers, arbres, cabane).',
          'Exportez et envoyez 3 captures de votre carte.',
        ],
        objectives: [
          { id: 'terrain', type: 'terrain', min: 2, label: 'Un terrain réellement sculpté (matériaux voxel présents)' },
          { id: 'zones', type: 'namePattern', pattern: '^Zone\\d+$', sampleName: 'Zone1', min: 3, label: 'Trois zones nommées Zone1 → Zone3' },
          { id: 'spawns', type: 'classCount', className: 'SpawnLocation', min: 2, label: 'Deux points d’apparition' },
          { id: 'parts', type: 'partCount', min: 14, label: 'Au moins 14 pièces (rochers, arbres, constructions)' },
        ],
        luaExercise: {
          title: 'Script : téléportation entre zones',
          prompt: 'Écrivez le script qui place aléatoirement le joueur dans l’une des trois zones au démarrage.',
          starterCode:
            'local zones = { workspace:WaitForChild("Zone1"), workspace:WaitForChild("Zone2") }\n\n-- À vous : choisissez une zone et téléportez le joueur\n',
          minLines: 5,
          patterns: [
            { pattern: 'Zone', label: 'Référence vos zones' },
            { pattern: 'math.random', label: 'Choisit une zone aléatoire' },
            { pattern: 'CFrame|PivotTo', label: 'Déplace le joueur' },
          ],
        },
        proof: { minScreenshots: 3, minExplanation: 240, keywords: ['terrain', 'zone', 'carte', 'relief'] },
        hints: ['L’outil Region de l’éditeur Terrain permet de peindre des matériaux sur de grandes surfaces.'],
      },
      {
        slug: 'survie-jour-nuit',
        title: 'Cycle jour / nuit',
        summary: 'Animer Lighting.ClockTime pour créer un cycle continu.',
        minutes: 45,
        xp: 180,
        brief: [
          'Le cycle jour/nuit change toute l’ambiance d’un jeu de survie : il rythme la journée du joueur.',
          'Vous animez Lighting.ClockTime en boucle et ajustez la luminosité.',
        ],
        steps: [
          'Ajoutez un script serveur « DayNight ».',
          'Récupérez Lighting via GetService.',
          'Faites avancer ClockTime de 0 à 24 en boucle.',
          'Ajustez Brightness et Ambient selon l’heure.',
          'Exportez et envoyez 2 captures (jour et nuit).',
        ],
        objectives: [
          { id: 'lighting', type: 'scriptPattern', pattern: 'Lighting', example: 'local Lighting = game:GetService("Lighting")', label: 'Le script pilote le service Lighting' },
          { id: 'clock', type: 'scriptPattern', pattern: 'ClockTime', example: 'Lighting.ClockTime = 14', label: 'Le script modifie ClockTime' },
          { id: 'loop', type: 'scriptPattern', pattern: 'task.wait|while|TweenService', example: 'task.wait(0.1)', label: 'Le cycle tourne en continu' },
          { id: 'parts', type: 'partCount', min: 16, label: 'Au moins 16 pièces sur la carte' },
        ],
        luaExercise: {
          title: 'Script : cycle complet',
          prompt: 'Écrivez la boucle qui fait passer la journée de 6h à 18h puis la nuit, en boucle.',
          starterCode:
            'local Lighting = game:GetService("Lighting")\n\n-- À vous : boucle jour/nuit\n',
          minLines: 7,
          patterns: [
            { pattern: 'ClockTime', label: 'Modifie ClockTime' },
            { pattern: 'while|for', label: 'Utilise une boucle' },
            { pattern: 'task.wait|wait', label: 'Attend entre deux étapes' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 220, keywords: ['jour', 'nuit', 'lighting', 'cycle'] },
        hints: ['Lighting.ClockTime = 14 correspond à 14 h en jeu.'],
      },
      {
        slug: 'survie-ressources',
        title: 'Récolte de ressources',
        summary: 'Créer 6 ressources récoltables avec script de récolte.',
        minutes: 55,
        xp: 200,
        brief: [
          'Le joueur doit récolter du bois, de la pierre, de la nourriture. Vous créez 6 ressources nommées Resource1 → Resource6.',
          'Le script de récolte donne une ressource au joueur puis détruit l’objet, avec réapparition.',
        ],
        steps: [
          'Créez 6 objets nommés Resource1 → Resource6.',
          'Ajoutez un script serveur « Harvest ».',
          'Sur Touched, ajoutez la ressource à l’inventaire du joueur.',
          'Détruisez puis faites réapparaître l’objet après un délai.',
          'Ajoutez un TextLabel affichant la quantité récoltée.',
          'Exportez et envoyez vos captures.',
        ],
        objectives: [
          { id: 'resources', type: 'namePattern', pattern: '^Resource\\d+$', sampleName: 'Resource1', min: 6, label: 'Six ressources nommées Resource1 → Resource6' },
          { id: 'touch', type: 'scriptPattern', pattern: 'Touched', example: 'node.Touched:Connect(function(hit)', label: 'Un script utilise Touched' },
          { id: 'inventory', type: 'scriptPattern', pattern: 'leaderstats|Inventory|IntValue', example: 'local wood = Instance.new("IntValue")', label: 'La ressource est comptée pour le joueur' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 1, label: 'Un TextLabel affichant l’inventaire' },
          { id: 'parts', type: 'partCount', min: 20, label: 'Au moins 20 pièces sur la carte' },
        ],
        luaExercise: {
          title: 'Script : récolte et réapparition',
          prompt: 'Écrivez le script de récolte : crédit de ressource, destruction, réapparition après 10 secondes.',
          starterCode:
            'local node = script.Parent\nlocal amount = 1\n\n-- À vous : récolte + réapparition\n',
          minLines: 7,
          patterns: [
            { pattern: 'Touched', label: 'Utilise Touched' },
            { pattern: 'Destroy', label: 'Détruit la ressource' },
            { pattern: 'task.wait|Debris', label: 'Gère la réapparition' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 220, keywords: ['ressource', 'récolte', 'inventaire', 'réapparition'] },
        hints: ['Une réapparition par Clone du modèle évite de perdre les réglages.'],
      },
      {
        slug: 'survie-ia',
        title: 'Ennemi et IA simple',
        summary: 'Créer un ennemi qui poursuit le joueur le plus proche.',
        minutes: 65,
        xp: 230,
        brief: [
          'Vos ennemis doivent bouger : vous créez un Model nommé Enemy avec un Humanoid et un script d’IA qui poursuit le joueur le plus proche.',
          'L’IA doit trouver le joueur, calculer la direction et utiliser Humanoid:MoveTo.',
        ],
        steps: [
          'Créez un Model nommé Enemy avec Humanoid et HumanoidRootPart.',
          'Ajoutez un script serveur « EnemyAI ».',
          'Trouvez le joueur le plus proche (Players:GetPlayers).',
          'Déplacez l’ennemi avec Humanoid:MoveTo.',
          'Ajoutez des dégâts au contact du joueur.',
          'Exportez et envoyez 2 captures avec l’ennemi visible.',
        ],
        objectives: [
          { id: 'enemy', type: 'namePattern', pattern: '^Enemy', sampleName: 'Enemy', min: 1, label: 'Un Model ennemi nommé Enemy' },
          { id: 'humanoid', type: 'classCount', className: 'Humanoid', min: 1, label: 'L’ennemi possède un Humanoid' },
          { id: 'ai', type: 'scriptPattern', pattern: 'MoveTo', example: 'humanoid:MoveTo(target.Position)', label: 'Le script utilise Humanoid:MoveTo' },
          { id: 'damage', type: 'scriptPattern', pattern: 'TakeDamage|Health', example: 'humanoid:TakeDamage(10)', label: 'L’ennemi inflige des dégâts' },
          { id: 'parts', type: 'partCount', min: 24, label: 'Au moins 24 pièces sur la carte' },
        ],
        luaExercise: {
          title: 'Script : poursuite du joueur',
          prompt: 'Écrivez l’IA qui trouve le joueur le plus proche et le poursuit toutes les secondes.',
          starterCode:
            'local enemy = script.Parent\nlocal humanoid = enemy:WaitForChild("Humanoid")\n\n-- À vous : trouver le joueur le plus proche et avancer\n',
          minLines: 9,
          patterns: [
            { pattern: 'MoveTo', label: 'Utilise MoveTo' },
            { pattern: 'GetPlayers|Character', label: 'Trouve un joueur cible' },
            { pattern: 'while|task.wait', label: 'Boucle de poursuite' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 240, keywords: ['ennemi', 'ia', 'poursuite', 'humanoid'] },
        hints: ['(target.Position - enemy.Position).Magnitude donne la distance.'],
      },
      {
        slug: 'survie-final',
        title: 'Projet final : jeu de survie complet',
        summary: 'Carte, cycle jour/nuit, ressources, ennemi, interface et sauvegarde.',
        minutes: 110,
        xp: 300,
        brief: [
          'Le projet final : un jeu de survie jouable et publiable.',
          'Il doit réunir carte sculptée, 3 zones, 6 ressources, un ennemi, un cycle jour/nuit, une interface de vie et une sauvegarde.',
          'Envoyez 3 captures minimum et une explication de vos mécaniques de survie.',
        ],
        steps: [
          'Assemblez tous les éléments des défis précédents.',
          'Ajoutez une interface de vie (TextLabel) et une barre de faim (optionnel).',
          'Ajoutez la sauvegarde DataStore de l’inventaire.',
          'Équilibrez la difficulté (nourriture, dégâts, vitesse).',
          'Testez 10 minutes de jeu complet.',
          'Exportez et envoyez le projet final.',
        ],
        objectives: [
          { id: 'terrain', type: 'terrain', min: 2, label: 'Terrain sculpté (matériaux voxel présents)' },
          { id: 'zones', type: 'namePattern', pattern: '^Zone\\d+$', sampleName: 'Zone1', min: 3, label: 'Trois zones nommées' },
          { id: 'resources', type: 'namePattern', pattern: '^Resource\\d+$', sampleName: 'Resource1', min: 6, label: 'Six ressources nommées' },
          { id: 'enemy', type: 'namePattern', pattern: '^Enemy', sampleName: 'Enemy', min: 1, label: 'Un ennemi nommé Enemy' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 1, label: 'Une interface de vie' },
          { id: 'datastore', type: 'scriptPattern', pattern: 'DataStoreService', example: 'local DataStoreService = game:GetService("DataStoreService")', label: 'Sauvegarde DataStore présente' },
          { id: 'spawns', type: 'classCount', className: 'SpawnLocation', min: 2, label: 'Deux points d’apparition' },
          { id: 'parts', type: 'partCount', min: 30, label: 'Au moins 30 pièces sur la carte' },
        ],
        luaExercise: {
          title: 'Script : sauvegarde de l’inventaire',
          prompt: 'Écrivez la sauvegarde de l’inventaire du survivant (bois, pierre, nourriture) avec pcall.',
          starterCode:
            'local DataStoreService = game:GetService("DataStoreService")\n\n-- À vous : sauvegarde de l’inventaire\n',
          minLines: 9,
          patterns: [
            { pattern: 'DataStoreService', label: 'Utilise DataStoreService' },
            { pattern: 'pcall', label: 'Protège les appels' },
            { pattern: 'Inventory|wood|stone|food', label: 'Sauvegarde les ressources du joueur' },
          ],
        },
        proof: { minScreenshots: 3, minExplanation: 320, keywords: ['survie', 'ressources', 'ennemi', 'sauvegarde'] },
        hints: ['Un jeu de survie lisible affiche toujours vie, faim et inventaire en même temps.'],
      },
    ],
  },
  {
    slug: 'complet',
    title: 'Créer un jeu complet avec sauvegarde et interface',
    tagline: 'Menu, boutique, manches, sauvegarde et boucle de jeu.',
    description:
      'Le parcours le plus complet : vous assemblez un vrai jeu Roblox avec menu, boutique, manches, RemoteEvents, sauvegarde DataStore et boucle de jeu.',
    project: 'Projet final : un jeu publiable avec menu, boutique, manches, sauvegarde et interface complète.',
    level: 'Avancé',
    accent: 'slate',
    icon: 'star',
    starter: 'jeu-base',
    isPremium: false,
    challenges: [
      {
        slug: 'complet-menu',
        title: 'Menu principal et interface',
        summary: 'Créer un menu avec 3 boutons fonctionnels.',
        minutes: 55,
        xp: 190,
        brief: [
          'Un jeu complet commence par une interface : menu, boutons, affichage. Vous créez un ScreenGui avec 3 TextButton nommés Play, Shop et Settings.',
          'Les boutons doivent être reliés à un LocalScript (MouseButton1Click).',
        ],
        steps: [
          'Ajoutez un ScreenGui dans StarterGui.',
          'Ajoutez 3 TextButton nommés Play, Shop, Settings.',
          'Ajoutez un LocalScript qui écoute MouseButton1Click.',
          'Masquez ou affichez les panneaux selon le bouton cliqué.',
          'Exportez et envoyez 2 captures de l’interface.',
        ],
        objectives: [
          { id: 'gui', type: 'classCount', className: 'ScreenGui', min: 1, label: 'Un ScreenGui dans StarterGui' },
          {
            id: 'buttons',
            type: 'namePattern',
            pattern: '^(Play|Shop|Settings|Boutique|Reglages)$',
            sampleName: 'Play',
            min: 3,
            label: 'Trois boutons nommés Play, Shop, Settings',
          },
          { id: 'click', type: 'scriptPattern', pattern: 'MouseButton1Click', example: 'button.MouseButton1Click:Connect(function()', label: 'Un LocalScript écoute les clics' },
          { id: 'parts', type: 'partCount', min: 10, label: 'Au moins 10 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : navigation du menu',
          prompt: 'Écrivez le LocalScript qui cache le menu et affiche le panneau Boutique au clic.',
          starterCode:
            'local gui = script.Parent\nlocal shopButton = gui:WaitForChild("Shop")\n\n-- À vous : reliez le bouton au panneau\n',
          minLines: 5,
          patterns: [
            { pattern: 'MouseButton1Click', label: 'Écoute le clic' },
            { pattern: 'Visible', label: 'Affiche ou masque un panneau' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 220, keywords: ['menu', 'bouton', 'interface', 'screengui'] },
        hints: ['Un ScreenGui bien nommé simplifie tous vos scripts d’interface.'],
      },
      {
        slug: 'complet-sauvegarde',
        title: 'Sauvegarde de profil joueur',
        summary: 'Un service de sauvegarde robuste avec UpdateAsync.',
        minutes: 70,
        xp: 240,
        brief: [
          'La sauvegarde est ce qui distingue un prototype d’un vrai jeu. Vous créez un service de profil avec chargement, mise à jour et sauvegarde protégée.',
          'Utilisez UpdateAsync pour éviter d’écraser les données d’un autre serveur, et protégez chaque appel avec pcall.',
        ],
        steps: [
          'Créez un script serveur « ProfileService ».',
          'Chargez le profil avec GetAsync ou UpdateAsync.',
          'Exposez les données via un ModuleScript ou un attribut joueur.',
          'Sauvegardez toutes les 60 secondes et à la déconnexion.',
          'Protégez chaque appel avec pcall et journalisez les erreurs.',
          'Exportez et envoyez le script complet visible en capture.',
        ],
        objectives: [
          { id: 'datastore', type: 'scriptPattern', pattern: 'DataStoreService', example: 'local DataStoreService = game:GetService("DataStoreService")', label: 'Utilise DataStoreService' },
          { id: 'update', type: 'scriptPattern', pattern: 'UpdateAsync|SetAsync', example: 'store:UpdateAsync(key, function(old)', label: 'Écrit les données (UpdateAsync/SetAsync)' },
          { id: 'pcall', type: 'scriptPattern', pattern: 'pcall', example: 'local ok, result = pcall(function()', label: 'Chaque appel est protégé par pcall' },
          { id: 'remove', type: 'scriptPattern', pattern: 'PlayerRemoving', example: 'Players.PlayerRemoving:Connect(function(player)', label: 'Sauvegarde à la déconnexion' },
          { id: 'parts', type: 'partCount', min: 20, label: 'Au moins 20 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : profil complet',
          prompt: 'Écrivez le service de profil : chargement, sauvegarde périodique, sauvegarde à la déconnexion, pcall partout.',
          starterCode:
            'local DataStoreService = game:GetService("DataStoreService")\nlocal profiles = DataStoreService:GetDataStore("Profiles")\n\n-- À vous : profil complet\n',
          minLines: 12,
          patterns: [
            { pattern: 'GetDataStore', label: 'Ouvre un DataStore' },
            { pattern: 'pcall', label: 'Protège les appels' },
            { pattern: 'UpdateAsync|SetAsync', label: 'Écrit les données' },
            { pattern: 'PlayerRemoving', label: 'Sauvegarde à la déconnexion' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 260, keywords: ['profil', 'sauvegarde', 'datastore', 'pcall'] },
        hints: ['Une sauvegarde toutes les 60 s limite la perte de données en cas de crash.'],
      },
      {
        slug: 'complet-boutique',
        title: 'Boutique et RemoteEvents',
        summary: 'Relier interface client et logique serveur avec RemoteEvent.',
        minutes: 65,
        xp: 240,
        brief: [
          'La boutique est le lien entre l’interface (client) et l’économie (serveur). Vous créez un RemoteEvent nommé BuyItem.',
          'Le client demande un achat, le serveur vérifie et répond : le client ne décide jamais du prix.',
        ],
        steps: [
          'Créez un RemoteEvent nommé BuyItem dans ReplicatedStorage.',
          'Ajoutez un LocalScript qui envoie la demande d’achat.',
          'Ajoutez un script serveur qui écoute OnServerEvent.',
          'Vérifiez le solde côté serveur puis débitez.',
          'Ajoutez deux boutons d’achat nommés Buy1 et Buy2.',
          'Exportez et envoyez vos captures.',
        ],
        objectives: [
          { id: 'remote', type: 'classCount', className: 'RemoteEvent', min: 1, label: 'Un RemoteEvent (BuyItem)' },
          { id: 'server', type: 'scriptPattern', pattern: 'OnServerEvent', example: 'remote.OnServerEvent:Connect(function(player, item)', label: 'Le serveur écoute OnServerEvent' },
          { id: 'client', type: 'scriptPattern', pattern: 'FireServer', example: 'remote:FireServer("potion")', label: 'Le client envoie FireServer' },
          { id: 'buttons', type: 'namePattern', pattern: '^Buy\\d+$', sampleName: 'Buy1', min: 2, label: 'Deux boutons d’achat Buy1, Buy2' },
          { id: 'parts', type: 'partCount', min: 26, label: 'Au moins 26 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : achat via RemoteEvent',
          prompt: 'Écrivez les deux côtés : le client qui demande l’achat et le serveur qui vérifie puis débite.',
          starterCode:
            '-- Côté client\nlocal remote = game.ReplicatedStorage:WaitForChild("BuyItem")\n\n-- À vous : FireServer puis gestion côté serveur\n',
          minLines: 8,
          patterns: [
            { pattern: 'FireServer', label: 'Le client envoie la demande' },
            { pattern: 'OnServerEvent', label: 'Le serveur reçoit la demande' },
            { pattern: 'Value|leaderstats', label: 'Vérifie et modifie le solde' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 240, keywords: ['boutique', 'remoteevent', 'serveur', 'achat'] },
        hints: ['Ne faites jamais confiance au client : le prix et la vérification vivent sur le serveur.'],
      },
      {
        slug: 'complet-boucle',
        title: 'Boucle de jeu et manches',
        summary: 'Organiser des manches avec compte à rebours et annonces.',
        minutes: 70,
        xp: 260,
        brief: [
          'Un jeu complet a un rythme : manche, compte à rebours, fin de manche, récompense.',
          'Vous créez la boucle serveur et les annonces envoyées aux clients via RemoteEvent.',
        ],
        steps: [
          'Créez un RemoteEvent nommé RoundEvent.',
          'Écrivez une boucle de manches (while true).',
          'Affichez un compte à rebours aux joueurs (FireAllClients).',
          'Terminez la manche et récompensez les joueurs.',
          'Reliez l’affichage à un TextLabel.',
          'Exportez et envoyez vos captures.',
        ],
        objectives: [
          { id: 'remote', type: 'classCount', className: 'RemoteEvent', min: 1, label: 'Un RemoteEvent pour les manches' },
          { id: 'broadcast', type: 'scriptPattern', pattern: 'FireAllClients|FireClient', example: 'remote:FireAllClients("Manche terminée")', label: 'Le serveur annonce aux clients' },
          { id: 'loop', type: 'scriptPattern', pattern: 'while|for ', example: 'for i = 10, 1, -1 do', label: 'Une boucle gère les manches' },
          { id: 'wait', type: 'scriptPattern', pattern: 'task.wait|wait\\(', example: 'task.wait(1)', label: 'Un compte à rebours temporisé' },
          { id: 'parts', type: 'partCount', min: 30, label: 'Au moins 30 pièces dans le monde' },
        ],
        luaExercise: {
          title: 'Script : boucle de manches',
          prompt: 'Écrivez la boucle : 30 s de jeu, annonce de fin, récompense, 10 s d’attente, nouvelle manche.',
          starterCode:
            'local remote = game.ReplicatedStorage:WaitForChild("RoundEvent")\n\n-- À vous : boucle de manches\n',
          minLines: 10,
          patterns: [
            { pattern: 'while|for ', label: 'Boucle de manches' },
            { pattern: 'FireAllClients|FireClient', label: 'Annonce aux joueurs' },
            { pattern: 'task.wait|wait\\(', label: 'Gère les durées' },
          ],
        },
        proof: { minScreenshots: 2, minExplanation: 240, keywords: ['manche', 'boucle', 'annonce', 'remote'] },
        hints: ['Une machine à états (attente → manche → résultats) évite les bugs de boucle.'],
      },
      {
        slug: 'complet-final',
        title: 'Projet final : votre jeu complet',
        summary: 'Un jeu publiable : menu, boutique, manches, sauvegarde et interface complète.',
        minutes: 120,
        xp: 340,
        brief: [
          'C’est le projet final du NOX ROBLOX LAB : un jeu complet, cohérent et publiable.',
          'Il doit réunir menu (3 boutons), interface (2 TextLabel), boutique avec RemoteEvent, manches, sauvegarde DataStore, deux points d’apparition et un monde de 40 pièces minimum.',
          'Envoyez 3 captures (menu, jeu, boutique) et une explication complète de l’architecture : client, serveur, données.',
        ],
        steps: [
          'Assemblez menu, boutique et boucle de manches.',
          'Ajoutez la sauvegarde du profil joueur.',
          'Ajoutez 2 TextLabel (objectif, argent) et 3 TextButton.',
          'Vérifiez que tout fonctionne avec 2 joueurs.',
          'Testez la sauvegarde et le retour en jeu.',
          'Exportez et envoyez le projet final avec vos captures.',
        ],
        objectives: [
          { id: 'parts', type: 'partCount', min: 40, label: 'Au moins 40 pièces dans le monde' },
          { id: 'ui', type: 'uiElements', className: 'TextLabel', min: 2, label: 'Deux TextLabel dans l’interface' },
          { id: 'buttons', type: 'uiElements', className: 'TextButton', min: 3, label: 'Trois TextButton' },
          { id: 'remote', type: 'classCount', className: 'RemoteEvent', min: 1, label: 'Un RemoteEvent' },
          { id: 'datastore', type: 'scriptPattern', pattern: 'DataStoreService', example: 'local DataStoreService = game:GetService("DataStoreService")', label: 'Sauvegarde DataStore présente' },
          { id: 'spawns', type: 'classCount', className: 'SpawnLocation', min: 2, label: 'Deux points d’apparition' },
          { id: 'terrain', type: 'terrain', min: 1, label: 'Un terrain sculpté' },
          { id: 'scripts', type: 'scriptCount', min: 4, label: 'Au moins 4 scripts' },
        ],
        luaExercise: {
          title: 'Script : architecture complète',
          prompt: 'Écrivez l’orchestrateur serveur : chargement du profil, boucle de manches, achat sécurisé, sauvegarde.',
          starterCode:
            'local DataStoreService = game:GetService("DataStoreService")\nlocal remote = game.ReplicatedStorage:WaitForChild("BuyItem")\n\n-- À vous : architecture complète\n',
          minLines: 14,
          patterns: [
            { pattern: 'DataStoreService', label: 'Sauvegarde les profils' },
            { pattern: 'OnServerEvent', label: 'Gère les achats serveur' },
            { pattern: 'FireAllClients|FireClient', label: 'Annonce les manches' },
            { pattern: 'while|for ', label: 'Boucle de jeu' },
          ],
        },
        proof: { minScreenshots: 3, minExplanation: 350, keywords: ['jeu complet', 'menu', 'boutique', 'sauvegarde', 'manche'] },
        hints: ['Séparez toujours : logique serveur (scripts), interface (LocalScripts), données (ModuleScript).'],
      },
    ],
  },
];

/** Règles globales de recevabilité des preuves (utilisées par le moteur). */
export const proofRules = {
  minPlaceBytes: 400,
  maxPlaceBytes: 8 * 1024 * 1024,
  maxParts: 4000,
  maxScreenshots: 3,
  maxScreenshotBytes: 2 * 1024 * 1024,
  maxLuaBytes: 20000,
  maxExplanationChars: 4000,
  /** Import de modèles / maps depuis le catalogue Roblox : refusé d'office. */
  forbiddenPatterns: [
    { pattern: 'InsertService\\s*:\\s*LoadAsset', label: 'Import d’un modèle du catalogue (InsertService:LoadAsset)' },
    { pattern: 'GetObjects\\s*\\(', label: 'Import d’asset Roblox (GetObjects)' },
    { pattern: 'AssetService\\s*:\\s*CreatePlaceAsync', label: 'Copie de place existante (CreatePlaceAsync)' },
    { pattern: 'LoadAssetVersion', label: 'Import d’une version d’asset (LoadAssetVersion)' },
    { pattern: 'game:HttpGet|request\\s*\\(', label: 'Téléchargement externe de map (HttpGet/request)' },
  ],
};

export const allChallenges = robloxTracks.flatMap((track) =>
  track.challenges.map((challenge, index) => ({
    ...challenge,
    trackSlug: track.slug,
    trackTitle: track.title,
    index,
    order: index + 1,
    starter: challenge.starter || track.starter,
  })),
);

export function findTrack(trackSlug) {
  return robloxTracks.find((track) => track.slug === trackSlug) || null;
}

export function findChallenge(trackSlug, challengeSlug) {
  return allChallenges.find((c) => c.trackSlug === trackSlug && c.slug === challengeSlug) || null;
}

export const totalChallengeCount = allChallenges.length;
