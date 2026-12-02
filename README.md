# Site Lyrtech

Site vitrine de Lyrtech SARL (Dar Bouazza, Casablanca) : courant fort, courant faible, audiovisuel, solaire et domotique.

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Three.js avec React Three Fiber.

## Démarrer

```bash
npm install
cp .env.example .env.local   # puis compléter les variables
npm run dev                  # http://localhost:3000
npm run build && npm start   # version de production
npm run lint
```

Node.js 20.9 ou plus récent.

## Pages

| Route | Contenu |
|---|---|
| `/` | Séquence 3D épinglée (villa et bâtiment de bureaux mis sous tension couche par couche), engagements, métiers, méthode, réalisations, contact |
| `/metiers/courant-fort` | Armoire électrique 3D : la porte s'ouvre, les disjoncteurs s'enclenchent, chacun est cliquable |
| `/metiers/courant-faible` | Baie 19 pouces 3D : vue éclatée, équipements identifiés au survol |
| `/metiers/audiovisuel` | Salle de réunion 3D : modes Présentation, Visio et Projection |
| `/metiers/solaire-domotique` | Toiture solaire 3D : curseur d'heure, production, batterie, volets et éclairage automatiques |
| `/realisations` | Chantiers filtrables par métier |
| `/a-propos` | Le logo expliqué, Lyrtech en bref, méthode |
| `/contact` | Demande de devis (formulaire, téléphone, WhatsApp) ; `?metier=audiovisuel` précoche le métier |
| `/mentions-legales` | Modèle à compléter |
| page 404 | La fiche débranchée |

## Modifier le contenu

Tous les textes sont dans `src/content/site.ts` : coordonnées, métiers, prestations, méthode, réalisations.

Éléments à compléter ou à valider avant la mise en ligne (repérés par des crochets `[ ... ]` sur le site) :

- **Réalisations** : remplacer les six chantiers d'exemple par de vrais projets (`projects`). Tant qu'il n'y a pas de photo, chaque carte affiche une illustration générée selon le type de bâtiment et les métiers.
- **À propos** : année de création, taille de l'équipe.
- **Contact** : horaires (`company.hours`) et zone d'intervention (`company.serviceArea`).
- **Mentions légales** : RC, ICE, IF, patente, capital, directeur de publication, durée de conservation des données, déclaration CNDP éventuelle.
- **Textes des métiers** : rédigés à partir des services affichés sur la page Facebook de Lyrtech ; à relire avec l'équipe.

## Formulaire de contact

`POST /api/contact` valide la demande (nom, téléphone, message ; champ piège contre les robots) puis l'envoie par e-mail via l'API Resend.

1. Créer un compte sur resend.com et vérifier le domaine d'envoi.
2. Renseigner `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` et, si besoin, `CONTACT_TO_EMAIL`.

Sans clé, l'API répond 503 et le formulaire propose d'appeler ou d'écrire sur WhatsApp.

## Déployer sur Vercel

1. Pousser ce dépôt sur GitHub, puis l'importer dans Vercel (framework détecté automatiquement).
2. Ajouter les variables d'environnement de `.env.example`.
3. Brancher le nom de domaine, puis renseigner `NEXT_PUBLIC_SITE_URL`.

## Organisation du code

```
src/
  app/                    routes, métadonnées, sitemap, robots, manifest, icônes, API contact
  content/site.ts         tout le contenu éditorial
  components/
    brand/                logo vectorisé, symboles du logo, logo annoté
    layout/               en-tête (menu métiers, menu mobile) et pied de page
    home/                 séquence 3D d'accueil, câble fil conducteur, sections
    metier/               visuel 3D des pages métiers
    three/                scène d'accueil, objets 3D des métiers, outils communs (kit.tsx)
    ui/                   bouton disjoncteur, connecteurs, prise, égaliseur, fiche débranchée
    contact/, realisations/
  hooks/                  visibilité à l'écran, préférences (mouvement réduit, pointeur)
scripts/gen_brand.py      régénère logo, icônes et image Open Graph depuis la police Outfit
public/brand/             fichiers du logo (SVG) pour les autres supports
```

## Charte

| Rôle | Couleur |
|---|---|
| Fond des scènes | `#072E23` |
| Vert Lyrtech (texte sur fond clair, surfaces) | `#0B4F3A` |
| Vert clair : réservé à l'état « sous tension » | `#B5D334` |
| Fond clair | `#EEF2EC` |
| Courant fort / courant faible / audiovisuel / solaire | `#F5B83D` / `#4CC3FF` / `#A98BFF` / `#B5D334` |

Les couleurs des métiers servent uniquement à les repérer (câbles 3D, connecteurs, puces). Police : Outfit, auto-hébergée et réduite aux caractères latins et français (`src/app/fonts`).

## 3D et performances

- Three.js n'est chargé qu'après l'affichage de la page (import dynamique, sans rendu serveur) : le titre et les textes s'affichent immédiatement.
- Les scènes ne calculent aucune image lorsqu'elles sont hors de l'écran.
- La résolution est plafonnée (1,75 sur ordinateur, 1,5 sur mobile) ; pas de post-traitement, les halos sont des sprites.
- Les objets sont modélisés dans le code : aucun fichier `.glb` à télécharger.
- Si WebGL est indisponible, la scène est masquée et la page reste complète.
- Avec « réduire les animations » activé : pas de séquence épinglée, scènes fixes et entièrement allumées, animations CSS coupées.

Réglages utiles :

- Points de vue de la caméra d'accueil : `KEYFRAMES` dans `src/components/three/HeroScene.tsx`.
- Tracés des câbles de la maquette : constantes en tête du même fichier (coordonnées en mètres).
- Durée de la séquence d'accueil : hauteur `560svh` dans `src/components/home/HeroSequence.tsx`.

## Animations de l'interface

- **Câble fil conducteur** (accueil, à partir de la tablette) : il se dessine au défilement, allume chaque section au passage et se branche dans la prise du bloc contact ; il se débranche quand on remonte.
- **Prises** : la fiche de chaque carte métier se branche à son arrivée à l'écran (fiche de puissance, RJ45, HDMI, MC4).
- **Bouton disjoncteur** : la manette passe sur ON au survol ou au focus clavier.
- **Égaliseur** : page audiovisuel, animé seulement quand il est visible.
- **Fiche débranchée** : page 404 et erreur d'envoi du formulaire.
