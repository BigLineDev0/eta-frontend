# Images du site

## `photos/` : visuels utilisés par le site

Recadrés depuis les planches fournies par ELITE TECH ACADEMY (dossier parent du projet) :

| Fichier                       | Source                                     | Utilisation                      |
| ----------------------------- | ------------------------------------------ | -------------------------------- |
| `hero-apprenante-classe.webp` | Former l’élite technologique de demain.png | Héro, slide 1                    |
| `hero-groupe-projet.webp`     | Académie technologique en action-2.png     | Héro, slide 2                    |
| `hero-accompagnement.webp`    | Académie technologique en action-2.png     | Héro, slide 3                    |
| `poster-presentation.webp`    | Bannières de l’Académie Tech d’Élite-1.png | Miniature de la vidéo (accueil)  |
| `formation-dev-web.webp`      | Former l’élite technologique de demain.png | Formation Développement Web      |
| `formation-informatique.webp` | Former l’élite technologique de demain.png | Formation Informatique et outils |
| `formation-infographie.webp`  | Former l’élite technologique de demain.png | Formation Infographie et design  |
| `formation-renforcement.webp` | Bannières de l’Académie Tech d’Élite-1.png | Cours de renforcement            |
| `formation-initiation.webp`   | Bannières de l’Académie Tech d’Élite-1.png | Initiation au numérique          |

Les recadrages excluent le texte incrusté, les pictogrammes flottants, les formes décoratives
et les trames de points des planches. La résolution d’origine est conservée (pas d’agrandissement) :
des fichiers sources plus grands amélioreront la netteté sur les écrans haute densité.

## Remplacer une photo

1. Déposer le fichier dans `photos/` (WebP ou JPG, 1600 px de large maximum).
2. Mettre à jour l’import et le texte `alt` dans `src/data/` (ou `HistorySection.jsx` pour l’équipe).
3. `position` (facultatif) règle le cadrage, par exemple `'center 25%'` pour garder les visages.

Sans `src`, le site affiche un emplacement « Photo à fournir ».
