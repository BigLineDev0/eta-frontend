# ELITE TECH ACADEMY — Frontend public

Site institutionnel de ELITE TECH ACADEMY (phase 1). React 19, Vite 8, Tailwind CSS 4, React Router 7.
Le site fonctionne sans serveur Django : les données viennent de `src/data/` tant que `VITE_USE_MOCK_DATA=true`.

## Démarrage

```bash
cd frontend
npm install
cp .env.example .env      # première fois uniquement
npm run dev               # http://localhost:5173
```

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production dans `dist/` |
| `npm run preview` | Sert le build de production en local |
| `npm run lint` | Analyse statique (oxlint) |
| `npm run format` / `format:check` | Mise en forme (Prettier) |

Node.js 20.19+ ou 22.12+ est requis (Vite 8).

## Variables d'environnement

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | URL de l'API Django REST (phase 3) |
| `VITE_USE_MOCK_DATA` | `true` | `true` : données temporaires de `src/data`. `false` : appels à l'API |
| `VITE_MOCK_DELAY_MS` | `0` | Latence simulée, pour vérifier les états de chargement |
| `VITE_ENABLE_DEMO_SPACES` | `false` | Mode local uniquement : `true` ouvre le prototype des espaces (données fictives) depuis `/connexion`. Sans effet quand `VITE_USE_MOCK_DATA=false` : les espaces sont alors les espaces réels |

Toute variable `VITE_*` est publique (embarquée dans le bundle) : n'y mettez jamais de secret.

## Brancher le site sur l'API (étape 6)

1. Backend : base neuve, `migrate`, `seed_demo`, `runserver` (voir `backend/README.md`).
2. Frontend : dans `.env`, `VITE_USE_MOCK_DATA=false` (et `VITE_API_BASE_URL` si le backend n'est pas sur le port 8000), puis `npm run dev`.

Ce qui est relié à l'API : catalogue et fiches formation, tarifs et prérequis (Admissions, À propos),
préinscription (avec choix de la session ouverte et numéro de demande), contact, vérification d'attestation,
connexion, mot de passe oublié, réinitialisation et définition du mot de passe (liens reçus par e-mail ;
en développement, l'e-mail s'affiche dans la console du backend), déconnexion et gardes des espaces.

La session repose sur des cookies HttpOnly posés par l'API : aucun jeton n'est lu ni stocké en JavaScript.
Les menus des espaces suivent le profil renvoyé par `auth/me/` (type de compte, fonctions, permissions),
mais chaque route de l'API vérifie elle-même les droits. Les écrans des espaces qui ne sont pas encore
reliés affichent « Écran en cours de raccordement », sans aucune donnée d'exemple.

En mode API, un visiteur non connecté provoque deux réponses 401 attendues dans l'onglet Réseau
(`auth/me/` puis `auth/refresh/`) : c'est la vérification de session au chargement.

## Prototype des espaces privés

Disponible seulement en mode local (`VITE_USE_MOCK_DATA=true`) avec `VITE_ENABLE_DEMO_SPACES=true`.

Maquette navigable des tableaux de bord, destinée à recueillir les retours de l'équipe **avant** le
backend. Rien n'est enregistré : les données sont fictives et se réinitialisent au rechargement.

- Accès : `/connexion` → choisir un profil de démonstration. Le sélecteur « Voir en tant que » change
  de profil sans revenir à l'accueil. Chaque écran porte la mention « Prototype · données d'exemple fictives ».
- Espaces : apprenant (`/espace/apprenant`), formateur (`/espace/formateur`), équipe (`/espace/equipe`).
  L'espace équipe est unique ; ses modules dépendent du rôle (pédagogie, gestion financière, direction).
- Droits de l'exemple (`can()` dans `src/demo/profiles.js`) : la gestion enregistre les paiements et
  met à jour les demandes ; la pédagogie valide les attestations et agit sur les alertes ; la direction
  consulte tout sans modifier.
- Code : `src/demo/` (profils, données `fixtures.js`, actions `reducer.js`, calculs `selectors.js`),
  `src/components/app/` (composants des espaces, graphiques dans `charts/`), `src/pages/Space/`.
- Les dates sont calculées par rapport au jour courant, la démonstration reste donc toujours « à jour ».
- À la phase d'intégration, `src/demo/` sera remplacé par les services API ; les pages ne lisent les
  données que par les sélecteurs, ce qui limite les changements.

Choix à faire valider : moyens de paiement (Wave, Orange Money, espèces), seuil d'assiduité pour
l'attestation (80 % dans l'exemple), statuts des demandes, matrice des droits par rôle, regroupement
gestion + direction dans un seul espace équipe.

## Architecture

```
src/
├── app/            App (providers) et router (pages secondaires chargées à la demande)
├── layouts/        PublicLayout : header, contenu, CTA final, footer
├── pages/          Une page par dossier, ses sections dans sections/ ou components/
├── components/
│   ├── ui/         Briques de design system : Button, Media, Eyebrow, Alert, form/…
│   ├── common/     Composants métier réutilisables : CourseCard, VideoBlock, Logo…
│   └── layout/     Navbar, MobileMenu, Footer, FinalCta
├── config/         site.js (identité, coordonnées, navigation), routes.js, env.js
├── data/           DONNÉES TEMPORAIRES, à remplacer par l'API
├── services/       Accès aux données : api/ (Axios, erreurs, endpoints) + un service par domaine
├── hooks/          useAsync, useCourses, useForm, useCarousel, useDocumentMeta…
├── animations/     Variantes Framer Motion, Reveal, provider Lenis
├── styles/         index.css : tokens de la charte (@theme Tailwind), utilitaires de marque
└── utils/          Validation, formatage (FCFA), cn()
```

### Flux de données

`Page → hook (useCourses) → service (courseService) → données temporaires OU apiClient (Axios)`

Les composants n'importent jamais Axios et ne contiennent aucune URL d'API. Pour passer à l'API :
`VITE_USE_MOCK_DATA=false`. Les services appellent alors les endpoints de `services/api/endpoints.js`.
Les erreurs sont normalisées en `ApiError` (message lisible, `status`, `fieldErrors` au format DRF).
Les formulaires reportent automatiquement les `fieldErrors` sur les champs concernés.

### Système de styles

- Les tokens viennent de la charte et du design system v1.1 (`src/styles/index.css`).
- Les palettes et rayons par défaut de Tailwind sont désactivés : seules les couleurs de la charte existent
  (`blue-800`, `orange-500`, `surface`…), et les rayons sont limités à 4, 6, 8 et 12 px.
- Typographie : Montserrat 800 pour les titres, Inter pour le texte. Les polices sont auto-hébergées, sans requête vers un service tiers.
- L'orange n'est jamais une couleur de texte sur fond clair : utiliser `text-orange-700` (#A84E00, contraste 5,6:1).

### Animations

- Framer Motion, en `LazyMotion` avec `m.*` : apparitions (`Reveal`), carrousel, menu mobile, survol des cartes.
- Lenis assure le défilement fluide. Il est désactivé si l'utilisateur a activé « réduire les animations ».
- `MotionConfig reducedMotion="user"` neutralise alors aussi les transformations.

## Modifier les contenus

| Contenu | Où |
| --- | --- |
| Coordonnées, réseaux sociaux | `src/config/site.js` (une valeur `null` n'est pas affichée ; un réseau sans `url` est masqué) |
| Photos et bannières | `src/assets/images/photos/`, importées dans `src/data/*.js` et les pages (voir le README du dossier) |
| Vidéo de présentation | `ABOUT_PREVIEW.video.youtubeId` dans `src/data/institution.js` (sans identifiant : la photo seule) |
| Témoignages | `src/data/testimonials.js` : la section de l'accueil apparaît dès qu'un témoignage authentique y est ajouté |
| Programmes, tarifs | `src/data/courses.js` |
| Équipe (page À propos) | `src/data/team.js` ; portraits 4:5 dans `src/assets/images/equipes/` |
| Questions fréquentes | `src/data/faq.js` : rubriques (`FAQ_CATEGORIES`), questions (`category`), sélection de l'accueil (`FAQ_HOME`) |
| Page Pédagogie | `src/data/pedagogy.js` (principes, déroulement, accompagnement, attestation) |
| Page Admissions | `src/data/admissions.js` (étapes, avertissement préinscription) ; tarifs et prérequis lus dans `src/data/courses.js` |
| Menu, liens du pied de page | `MAIN_NAV` (`mobileOnly` : absent de la barre desktop) et `HELP_NAV` dans `src/config/site.js` |
| Pages légales | `src/pages/Legal/` |

Tant que le backend n'est pas branché (`VITE_USE_MOCK_DATA=true`), les formulaires de contact et de
préinscription ne stockent rien : une fois validés, ils ouvrent la messagerie du visiteur avec un e-mail
déjà rédigé à l'adresse de l'académie.

La page « Vérifier une attestation » (`/verifier-attestation?code=…`, lien adapté à un QR code) interroge
`GET /certificates/verify/{code}/` (`src/services/certificateService.js`). Sans backend, elle indique que la
vérification en ligne arrive bientôt et oriente vers l'académie : aucun résultat n'est simulé.

### Menu et bannières

- Le header est transparent en haut de page, puis devient une capsule flottante en verre dépoli au défilement.
- Une route posée sur une bannière bleue déclare `handle: { headerOnDark: true }` (menu en blanc tant qu'il est transparent).
- `PageHeader` affiche une bannière photo avec la prop `image` ; la première section d'une page remonte sous le header (`-mt-20 pt-20`).

Les photos peuvent être placées dans `src/assets/images/` puis importées (optimisation et hash par Vite),
ou référencées par URL une fois servies par l'API.
