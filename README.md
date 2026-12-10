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
| `/` | Séquence d'accueil épinglée (le bâtiment, puis une photo par métier), bande de preuves et d'engagements, métiers, méthode, contact |
| `/metiers/courant-fort` | Photo, prestations, domaines, questions fréquentes |
| `/metiers/courant-faible` | Idem |
| `/metiers/audiovisuel` | Idem |
| `/metiers/solaire-domotique` | Idem |
| `/realisations` | Chantiers filtrables par métier |
| `/a-propos` | Lyrtech en bref, méthode, métiers |
| `/contact` | Demande de devis (formulaire, téléphone, WhatsApp) ; `?metier=audiovisuel` précoche le métier |
| `/mentions-legales` | Modèle à compléter |
| page 404 | Message et liens vers les métiers |

## Modifier le contenu

Tous les textes sont dans `src/content/site.ts` : coordonnées, métiers, prestations, méthode, réalisations.

Éléments à compléter ou à valider avant la mise en ligne (repérés par des crochets `[ ... ]` sur le site) :

- **Réalisations** : ajouter les vrais chantiers dans `projects`, avec leurs photos (`image`, `imageAlt`). Tant que la liste est vide, la page l'annonce et sort du menu.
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
    layout/               en-tête (menu métiers, menu mobile) et pied de page
    home/                 séquence d'accueil, sections
    ui/                   bouton, sections, cartes, en-têtes de page
    contact/, realisations/
  hooks/                  visibilité à l'écran, préférences (mouvement réduit, pointeur)
scripts/gen_brand.py      régénère logo, icônes et image Open Graph
public/brand/             fichiers du logo (SVG) pour les autres supports
```

## Charte

Sobre et architecturale : fonds béton clair et vert profond, filets fins, angles vifs (2 px), beaucoup d'air, photographie réelle.

| Rôle | Couleur |
|---|---|
| Fond béton clair (et ses deux nuances) | `#ECEDEA` · `#E1E3DF` · `#C9CCC6` |
| Vert profond (sections sombres, pied de page) | `#0A2A21` |
| Texte vert encre (et texte secondaire) | `#0E2A22` · `#4A5E56` |
| Vert Lyrtech (boutons) | `#0B4F3A` |
| Lime : logo uniquement | `#B5D334` |
| Repère des métiers : une seule teinte | `#0A2A21` |

Police : Archivo (variable, chasse 75 à 100 %), auto-hébergée et réduite aux caractères latins et français (`src/app/fonts`). Titres semi-condensés, texte courant en chasse normale. Boutons rectangulaires, vert plein ou blanc, sans pictogramme.

## Images et performances

Le site n'utilise plus de 3D temps réel : three.js et ses dépendances ont été retirés.

- **Hero** : cinq images se succèdent au défilement (`src/components/home/HeroSequence.tsx`). La première (`public/photos/batiment.webp`) est un rendu photoréaliste d'illustration, préchargé ; les quatre suivantes sont les photos des métiers, chargées ensuite.
- **Photos des métiers** : `public/photos/*.webp`, déclarées dans `src/content/site.ts` (`photo.src`, `photo.alt`, `photo.position` pour le cadrage). Ce sont des photos de banque d'images (Freepik, licence gratuite avec attribution) en attendant les photos de chantiers Lyrtech.
- **Preuves et engagements** : `proofs` et `engagements` dans `src/content/site.ts`. Une preuve sans valeur s'affiche « À fournir ».
- **Réalisations** : `projects` est vide tant que les vrais chantiers ne sont pas fournis ; la page l'annonce, n'est pas indexée et sort du menu. Elle revient d'elle-même dès qu'une fiche est ajoutée.
- **FAQ** : `faq` de chaque métier, affichée sur sa page avec ses données structurées (`FAQPage`, `Service`).
- **Versions** : `deploymentId` (dans `next.config.ts`) force un rechargement complet si un onglet resté ouvert reçoit une page d'une nouvelle version.
- Durée de la séquence d'accueil : hauteur `460svh` dans `HeroSequence.tsx`.

