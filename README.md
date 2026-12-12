# 墨 SUMI-NO-SHIRO — La Citadelle d'Encre

> *Jeu incrémental de construction de cité isométrique et autobattler roguelike dans l'univers du Japon féodal et du lavis d'encre Sumi-e.*

Incarnez le **Sumi-Shi** (Maître-Scribe), tracez vos édifices sur un rouleau de papier *washi* et repoussez la corruption vermillon (*Kegare*) en mêlant **city-building isométrique persistant** et **combats stratégiques par paliers avec fusion de talismans (*Ofuda*)**.

---

## ✨ Fonctionnalités principales

### 🏯 Le Sanctuaire (City-Building Isométrique Persistant)
- **Plateau isométrique 2.5D extensible** : Bâtissez votre cité sur une grille initiale de `6×6` cases, extensible jusqu'à `12×12` grâce aux *Parchemins Vierges*.
- **Synergies d'adjacence & Chemins d'Encre** : Reliez vos quartiers par des *Chemins d'Encre* et des *Ponts Calligraphiques* pour transmettre des bonus de production et de combat à distance, matérialisés par des filets d'encre animés.
- **Évolution architecturale (Niv. 1 → 5)** : Chaque niveau d'amélioration enrichit visuellement vos bâtiments (soubassement en pierre, lanternes, toits pagode à étages, bannières vermillon et ornements à la feuille d'or).
- **Atelier d'Estampes & Autel des Reliques** : Gravez définitivement le rang de vos familles de cartes et collectionnez les **6 Reliques permanentes** obtenues sur les Boss.

### ⚔️ L'Expédition (Combat AFK à 3 Voies & Tapis d'Assemblage)
- **Champ de bataille à 3 voies** : Déployez vos unités sur les voies *Haute*, *Centrale* et *Basse* pour contrer les menaces télégraphiées et défendre le Torii du Sanctuaire.
- **Flux continu & Fusion de rangs (`R.1 → R.4`)** : Les cartes *Ofuda* arrivent automatiquement sur le tapis ; fusionnez les paires (glisser-déposer, clic-clic ou bouton *Fusionner tout*) pour faire évoluer vos guerriers (ex. *Ashigaru → Samouraï → Général Shogun → Shogun Céleste*).
- **Glyphes élémentaires & Harmonie** : Infusez vos unités (*Foudre*, *Pierre*, *Vent*, *Vermillon*, *Brume*), déclenchez des sorts immédiats, et remplissez la jauge d'**Harmonie** à 100 % pour invoquer le **Trait du Dragon**.
- **6 Actes progressifs & Repli Stratégique** : Affrontez 6 Actes complets jusqu'à *L'Empereur du Néant Vermillon*, ou rentrez au Sanctuaire à tout moment via le *Repli Stratégique* en conservant **100 % du butin**.

### 📜 Progression, Encyclopédie & Ergonomie
- **Niveaux de Maîtrise du Scribe** : Gagnez de l'XP en construisant, fusionnant et combattant pour débloquer progressivement les bâtiments avancés, les Merveilles `2×2` et les Actes IV à VI.
- **Grimoire & Manuel du Maître-Scribe** : Grimoire des recettes à découvrir, tutoriel interactif pas-à-pas et guide encyclopédique en **4 onglets**.
- **Sauvegarde locale automatique** : Progression persistante en `localStorage` (`sumi-no-shiro-save-v1`).
- **Interface responsive PC & Mobile** : Panoramique tactile, *pinch-to-zoom* à deux doigts, *bottom-sheets*, boutons de déploiement direct par voie et menu burger mobile.

### 🎵 Architecture Audio Hybride
- **Synthétiseur Web Audio API intégré** (zéro dépendance externe) : coups de pinceau secs, tambours *Taiko*, cloches cristallines *Suzu* et nappe ambiante générative de *Koto* sur gamme pentatonique japonaise.
- **Support de fichiers audio personnalisés** avec bascule automatique sur le synthétiseur si les fichiers sont absents.

---

## 🎮 Comment jouer (Prise en main rapide)

### Ressources clés
| Symbole | Ressource | Rôle & Sources |
| :---: | :--- | :--- |
| **墨** | **Encre Pure** | Construire et améliorer les bâtiments. Produite par les *Pierres à Encre (Suzuri)* et en Expédition. |
| **杉** | **Bois de Cèdre** | Charpentes, ponts et bâtiments militaires. Produit par les *Forêts de Bambous* et en Expédition. |
| **印** | **Sceaux Vermillon** | Bâtiments avancés, Merveilles et gravures de l'*Atelier d'Estampes*. Obtenus sur les vagues, Boss et *Fonderie de Cloches*. |
| **巻** | **Parchemins Vierges** | Agrandir le Sanctuaire (`6×6 → 12×12`). Obtenus sur les Boss ou via 100 fragments de la *Papeterie de Mûrier*. |

### Raccourcis clavier en Expédition
- `1`, `2`, `3` : Déployer la carte sélectionnée sur la **Voie Haute**, **Centrale** ou **Basse**.
- `Espace` : Mettre le combat en **Pause / Reprendre**.

---

## 🛠️ Installation & Lancement en local

### Prérequis
- **Node.js 18+** et **npm**

### Commandes
```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement
npm run dev

# 3. Compiler le build de production (TypeScript + Vite)
npm run build

# 4. Prévisualiser le build de production en local
npm run preview
```

---

## 🎨 Personnalisation Audio & Visuelle

Vous pouvez enrichir le jeu avec vos propres musiques et illustrations sans modifier le code :

### Audio personnalisé (`public/audio/`)
Déposez vos fichiers `.mp3` dans `public/audio/`. Si un fichier est absent, le synthétiseur Web Audio API prend automatiquement le relais :
- `bgm_sanctuary.mp3` — Musique d'ambiance du Sanctuaire
- `bgm_expedition.mp3` — Musique de combat en Expédition
- `sfx_build.mp3` — Pose / déplacement d'un bâtiment ou pioche
- `sfx_merge.mp3` — Fusion de cartes ou gravure d'estampe
- `sfx_hit.mp3` — Impact de combat
- `sfx_victory.mp3` — Victoire de vague ou passage de niveau

### Illustrations personnalisées (`public/assets/`)
Déposez vos images `.png` dans `public/assets/` pour remplacer les décors procéduraux *Sumi-e* :
- `bg_sanctuary.png` — Arrière-plan du Sanctuaire
- `bg_battle.png` — Arrière-plan du Rouleau de Combat
- `sakura.png` — Élément décoratif de cerisier
- `torii.png` — Portail Torii

---

## 🚀 Déploiement sur GitHub Pages

Le projet est déjà configuré pour GitHub Pages (`base: './'` dans `vite.config.ts` et chemins relatifs via `import.meta.env.BASE_URL` pour `public/audio/` et `public/assets/`).

```bash
# Construire le dossier dist/ puis publier sur la branche gh-pages
npm run build
npm run deploy
```

> **Note :** Vérifiez dans les paramètres de votre dépôt GitHub (*Settings → Pages*) que la source de déploiement pointe bien vers la branche `gh-pages`.

---

## 🧱 Stack Technique

- **Frontend :** React 18, TypeScript, Tailwind CSS v4, Lucide React
- **Build & Tooling :** Vite 6, `gh-pages`
- **Rendu Graphique :** HTML5 Canvas 2D (projection isométrique 2.5D, effets de lavis *Sumi-e*, particules d'encre) & SVG procéduraux
- **Audio :** Web Audio API (synthèse procédurale *Taiko*, *Suzu*, *Koto*) + lecteur HTML5 Audio hybride
- **Persistance :** `localStorage`
