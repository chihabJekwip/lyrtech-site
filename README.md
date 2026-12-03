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
| `/` | Maquette 3D réaliste épinglée (villa et immeuble de bureaux, de jour, mis sous tension couche par couche en vue rayons X), puis métiers, méthode, réalisations et contact reliés par le câble |
| `/metiers/courant-fort` | Armoire électrique 3D : la porte s'ouvre, les disjoncteurs s'enclenchent, chacun est cliquable |
| `/metiers/courant-faible` | Baie 19 pouces 3D : vue éclatée, équipements identifiés au survol |
| `/metiers/audiovisuel` | Salle de réunion 3D : modes Présentation, Visio et Projection |
| `/metiers/solaire-domotique` | Toiture solaire 3D : curseur d'heure, production, batterie, volets et éclairage automatiques |
| `/realisations` | Chantiers filtrables par métier |
| `/a-propos` | Lyrtech en bref, méthode, métiers |
| `/contact` | Demande de devis (formulaire, téléphone, WhatsApp) ; `?metier=audiovisuel` précoche le métier |
| `/mentions-legales` | Modèle à compléter |
| page 404 | Rendu 3D de la fiche débranchée |

## Modifier le contenu

Tous les textes sont dans `src/content/site.ts` : coordonnées, métiers, prestations, méthode, réalisations.

Éléments à compléter ou à valider avant la mise en ligne (repérés par des crochets `[ ... ]` sur le site) :

- **Réalisations** : remplacer les six chantiers d'exemple par de vrais projets (`projects`), avec leurs photos (`image`, `imageAlt`). En attendant, chaque carte affiche un rendu 3D d'illustration de la maquette.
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
    brand/                logo vectorisé
    cable/                câble fil conducteur : tracé orthogonal, appareils à chaque arrêt
    layout/               en-tête (menu métiers, menu mobile) et pied de page
    home/                 séquence 3D d'accueil, sections
    metier/               visuel 3D des pages métiers
    three/
      HeroScene.tsx       maquette d'accueil : ciel, soleil, post-traitement, caméra
      hero/               bâtiments, abords, matériaux, réseaux des quatre métiers
      devices/            appareils du câble modélisés en millimètres (rendus par le studio)
      objects/            scènes 3D des pages métiers
    studio/               studio de rendu (route /studio, développement uniquement)
    ui/                   bouton, sections, cartes, en-têtes de page
    contact/, realisations/
  hooks/                  visibilité à l'écran, préférences (mouvement réduit, pointeur)
scripts/gen_textures.py   textures et environnement HDR de la maquette (public/3d)
scripts/render_studio.py  capture les rendus du studio (public/renders)
scripts/gen_brand.py      régénère logo, icônes et image Open Graph
public/brand/             fichiers du logo (SVG) pour les autres supports
```

## Charte

Sobre et architecturale : fonds béton clair et vert profond, filets fins, angles vifs (2 px), beaucoup d'air, images en rendu 3D réaliste.

| Rôle | Couleur |
|---|---|
| Fond béton clair (et ses deux nuances) | `#ECEDEA` · `#E1E3DF` · `#C9CCC6` |
| Vert profond (sections sombres, pied de page) | `#0A2A21` |
| Texte vert encre (et texte secondaire) | `#0E2A22` · `#4A5E56` |
| Vert Lyrtech (boutons) | `#0B4F3A` |
| Lime : uniquement les voyants et le câble sous tension | `#B5D334` |
| Repères des réseaux dans la 3D : fort, faible, audiovisuel, solaire | `#E8A23A` · `#3FA3E0` · `#8F7CF0` · `#9CBF2A` |

Police : Archivo (variable, chasse 75 à 100 %), auto-hébergée et réduite aux caractères latins et français (`src/app/fonts`). Titres semi-condensés, texte courant en chasse normale. Boutons rectangulaires, vert plein ou blanc, sans pictogramme.

## 3D et performances

- **Hero partagé** : le texte est posé sur une colonne béton pleine (toujours lisible), la maquette occupe la zone de droite (le haut de l'écran sur mobile).
- **Rendu à la demande** : la maquette ne calcule une image que pendant le défilement et les transitions. Au repos, aucun calcul.
- **Ombres figées** : le soleil et les bâtiments ne bougent pas, la carte d'ombres est calculée au chargement puis seulement quand les façades passent en vue rayons X.
- **Moins d'appels de rendu** : voyants et plafonniers sont regroupés en maillages instanciés, le champ solaire est fusionné (environ 190 appels par image au lieu de 520).
- **Qualité selon la machine** (`src/lib/gpu.ts`) : carte graphique dédiée, occlusion ambiante à mi-résolution et résolution 1,25 ; puce intégrée ou mobile, sans occlusion et en résolution 1 ; rendu logiciel, pas de 3D du tout, les rendus fixes de chaque étape (`public/renders/hero-0…4.webp`) se succèdent au défilement. Si la cadence chute pendant le défilement, la qualité baisse d'elle-même. Pour vérifier un niveau : `/?gpu=high`, `/?gpu=low` ou `/?gpu=none`.
- **Affiche immédiate** : le rendu fixe de la première étape s'affiche tout de suite ; la 3D prend le relais en fondu une fois prête.
- Three.js n'est chargé qu'après l'affichage de la page (import dynamique, sans rendu serveur). Les scènes ne calculent rien lorsqu'elles sont hors de l'écran. Si WebGL est indisponible, l'image fixe reste.
- Avec « réduire les animations » activé : pas de séquence épinglée ni de 3D, l'image fixe de la maquette, animations CSS coupées.
- **Versions** : `deploymentId` (dans `next.config.ts`) force un rechargement complet si un onglet resté ouvert reçoit une page d'une nouvelle version, au lieu de mélanger l'ancien style et les nouvelles pages.

Réglages utiles :

- Points de vue de la caméra d'accueil : `KEYFRAMES` dans `src/components/three/HeroScene.tsx` (réglés pour un cadre presque carré ; la caméra recule si le cadre est plus étroit).
- Bâtiments et abords : `src/components/three/hero/Site.tsx` ; tracés des réseaux : `hero/Networks.tsx` (coordonnées en mètres).
- Durée de la séquence d'accueil : hauteur `560svh` dans `src/components/home/HeroSequence.tsx`.
- Après une modification de la maquette, régénérer les images fixes du hero : `mode=hero&p=0` à `p=4` en 960 × 1100 (voir ci-dessous).

## Rendus 3D fixes (studio)

Les images de `public/renders` (cartes métiers, rendus des domaines et des réalisations, appareils du câble, page 404) sont produites par la route `/studio`, disponible uniquement avec `npm run dev`, puis capturées par `scripts/render_studio.py` (Playwright).

```bash
npm run dev -- -p 3100
python3 scripts/render_studio.py http://localhost:3100 /tmp/apercu.png 1200 750 "mode=hero&p=1.5"
python3 scripts/render_studio.py http://localhost:3100 --batch rendus.json
```

Modes : `mode=hero&p=…` (maquette à une progression donnée), `mode=shot&name=…` (prises de vue de `src/components/studio/shots.ts`), `mode=device&name=…&state=on|off&layer=all|base|slide` (appareils du câble, fond transparent), `mode=object&name=…` (scènes des pages métiers). Pour les appareils, le script affiche les points d'entrée et de sortie du câble à reporter dans `src/content/stops.ts`.

## Le câble fil conducteur

Sur l'accueil (à partir de 1024 px), le câble descend dans une gouttière, traverse la page dans l'espace entre deux sections, puis repart de l'autre côté. Il se dessine au défilement ; son âme passe au lime quand il est sous tension. À chaque arrêt, un appareil rendu en 3D agit au passage du câble :

1. **Connecteur à levier** (métiers) : les leviers se ferment.
2. **Disjoncteur** (méthode) : la manette passe sur I, le témoin vire au rouge.
3. **Prolongateur** (réalisations) : le socle remonte et se raccorde à la fiche ; le câble continue.
4. **Prise** (contact) : la fiche entre dans la prise, puis le voyant s'allume.

Le tracé est calculé à partir des points d'ancrage `[data-cable]` posés dans les sections (`src/components/cable`). Sur mobile et sur les pages intérieures, seule la prise du bloc contact s'anime, à son arrivée à l'écran.
