# NOX ACADEMY

Plateforme éducative premium, responsive (PC et mobile), construite en Node.js + React avec une base de données SQLite.

## Fonctionnalités

- **Comptes** : inscription, connexion, déconnexion. Mots de passe hachés avec `scrypt`, sessions opaques stockées en base et cookie `httpOnly`, limitation du nombre de tentatives.
- **Catalogue** : 8 parcours — Python, HTML, CSS, JavaScript (gratuits) et Roblox, Unreal Engine, design graphique, modélisation 3D (Premium).
- **Leçons** : contenu structuré (texte, listes, exemples de code, conseils) et **exercices interactifs** corrigés côté client avec solution.
- **Quiz** : une évaluation par cours, correction détaillée, score minimum et meilleur score conservé.
- **Progression** : leçons terminées, pourcentage par cours, score moyen, temps d'apprentissage estimé, historique d'activité.
- **Espace membre** : tableau de bord personnalisé, reprise du parcours, profil éditable (nom, initiales, objectif).
- **Premium** : offres mensuelle et annuelle, comparaison des avantages, verrouillage réel des contenus Premium et **demande d'abonnement enregistrée** (paiement en ligne à venir).

## Démarrage

```bash
npm install
npm run build      # construit l'interface dans dist/
npm start          # serveur sur http://localhost:3000
```

Développement de l'interface :

```bash
npm run server     # API sur :3000
npm run dev        # Vite sur :5173 avec proxy /api
```

## Vérification

```bash
npm run check      # build + parcours API de bout en bout (inscription, leçons, quiz, premium)
```

## Configuration

| Variable   | Défaut        | Rôle                                              |
| ---------- | ------------- | ------------------------------------------------- |
| `PORT`     | `3000`        | Port d'écoute                                     |
| `DATA_DIR` | `./data`      | Dossier du fichier SQLite (`nox-academy.db`)      |

Le schéma et le catalogue sont créés automatiquement au premier démarrage. Les identifiants de compte ne sont jamais stockés en clair ; le contenu Premium est refusé par l'API (HTTP 403) pour les comptes gratuits, pas seulement masqué dans l'interface.
