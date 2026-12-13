# Site Lyrtech

Site vitrine de Lyrtech SARL : courant fort, courant faible, audiovisuel, solaire et domotique.

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Three.js avec React Three Fiber.

## Démarrer

```bash
npm install
cp .env.example .env.local   # puis compléter les variables
npm run dev                  # http://localhost:3000
npm run build && npm start   # version de production
npm run lint
npm test                     # tests unitaires (calculs, capture photo) ; tests de la base si TEST_DATABASE_URL est défini
```

Node.js 20.9 ou plus récent.

## Pages

| Route | Contenu |
|---|---|
| `/` | Séquence d'accueil épinglée (l'ampoule 3D, puis chaque métier qui passe devant), bande de preuves et d'engagements, métiers, méthode, contact |
| `/metiers/courant-fort` | Ampoule 3D avec le métier devant, prestations, domaines, questions fréquentes |
| `/metiers/courant-faible` | Idem |
| `/metiers/audiovisuel` | Idem |
| `/metiers/solaire-domotique` | Idem |
| `/realisations` | Chantiers filtrables par métier |
| `/a-propos` | Lyrtech en bref, méthode, métiers |
| `/contact` | Demande de devis (formulaire, téléphone, WhatsApp) ; `?metier=audiovisuel` précoche le métier |
| `/mentions-legales` | Modèle à compléter |
| page 404 | Message et liens vers les métiers |
| `/lyrtechadmin` | Administration (non indexée, installable sur téléphone) : devis (révisions, avenants, échéancier), bons de commande, factures d'acompte, de situation et de solde, avoirs, retenue de garantie, dossiers de chantier et pièces jointes, recherche, export comptable et clôture, capture photo de documents. Voir [supabase/README.md](supabase/README.md) |

## Modifier le contenu

Tous les textes sont dans `src/content/site.ts` : coordonnées, métiers, prestations, méthode, réalisations.

Éléments à compléter ou à valider avant la mise en ligne (repérés par des crochets `[ ... ]` sur le site) :

- **Réalisations** : ajouter les vrais chantiers dans `projects`, avec leurs photos (`image`, `imageAlt`). Tant que la liste est vide, la page l'annonce et sort du menu.
- **À propos** : année de création, taille de l'équipe.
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

## Administration

`/lyrtechadmin` : devis, bons de commande, factures et avoirs (PDF, montant en lettres), clients, chantiers,
catalogue, paiements, tableau de bord. Base Supabase (Postgres) et connexion Google réservée aux comptes
@lyrtech.ma et @ekwip.ma inscrits dans la liste blanche. Mise en route : [supabase/README.md](supabase/README.md).

V2 (migrations `20261214000500` à `…0530`, détail des règles dans [supabase/README.md](supabase/README.md#v2--devis-marché-facturation-de-chantier)) :

- **Devis** : échéancier de paiement (intégral, 50/50 ou personnalisé, total exactement 100 %), révisions
  (`DEV-2026-0012-A`, `-B`… ; versions précédentes « remplacées », en lecture seule), duplication, avenants.
- **Marché** (devis accepté + avenants acceptés) : BC avec référence du bon de commande client et BC signé joint,
  factures d'acompte générées depuis l'échéancier, factures de situation (avancement cumulé global, par lot ou par
  ligne, acomptes remboursés au prorata), facture de solde, avoirs ; reste à facturer toujours affiché ; plafond,
  avancement non décroissant et avoirs contrôlés par la base.
- **Retenue de garantie** paramétrable par devis (défauts par chantier), désactivée par défaut, libérée après dépôt du
  PV de réception définitive.
- **Dossier de chantier** : chronologie complète, PV et photos dans un stockage Supabase privé (URL signées courtes).
- **Recherche globale** (`/lyrtechadmin/recherche`) et **comptabilité** (`/lyrtechadmin/comptabilite`) : export ZIP
  d'une période (PDF + ventes et paiements en CSV et XLSX), clôture des mois, journal d'audit.

### Application mobile (PWA) et capture photo

L'administration s'installe comme une application sur le téléphone (« Lyrtech Admin »). Le manifeste
(`public/lyrtechadmin/manifest.webmanifest`) et le service worker (`public/lyrtechadmin/sw.js`) sont limités à la
portée `/lyrtechadmin` : le site public n'est ni contrôlé par ce service worker, ni concerné par ce manifeste.
Icônes : `public/lyrtechadmin/icons/`, générées depuis le symbole du logo par `python3 scripts/gen_admin_icons.py`.

**Installer sur Android (Chrome)** : ouvrir `https://www.lyrtech.ma/lyrtechadmin`, se connecter, puis menu ⋮ >
*Installer l'application* (ou *Ajouter à l'écran d'accueil*). L'icône « Lyrtech Admin » s'ouvre en plein écran ; un appui
long propose les raccourcis *Capturer* et *Nouveau devis*.

**Installer sur iPhone (Safari)** : ouvrir `https://www.lyrtech.ma/lyrtechadmin` dans Safari, bouton *Partager* >
*Sur l'écran d'accueil* > *Ajouter*. L'application installée a ses propres cookies, séparés de Safari : il faut s'y
connecter une fois avec Google.

**Capture d'un document** : bouton *Capturer* (barre du bas sur téléphone). Photo d'un bon de commande, d'une liste
manuscrite, d'un plan annoté ou d'un devis fournisseur → lecture par l'IA → relecture (client, lignes, article du
catalogue proposé) → brouillon de devis, puis éditeur habituel. Fournisseur d'IA interchangeable par variables
(`CAPTURE_PROVIDER`, `CAPTURE_BASE_URL`, `CAPTURE_API_KEY`, `CAPTURE_MODEL`, ou l'ancienne `ANTHROPIC_API_KEY`), coût, banc
d'essai des modèles (`npm run bench:capture`), données hors du Maroc et contrôles :
[supabase/README.md](supabase/README.md#6-capture-photo-de-documents-ia).

**Hors ligne** : la page de capture reste utilisable sans réseau ; les photos attendent sur le téléphone et partent au
retour de la connexion. Les autres pages affichent « Pas de connexion ».

Ce que le service worker garde en cache : uniquement les fichiers `/_next/static` (code public), les icônes et la page de
capture (sans aucune donnée). Jamais les pages de données, les PDF, les photos envoyées ni les réponses de Supabase. Les
caches sont vidés à la déconnexion. Les connexions Google et Supabase ne passent pas par le service worker.

Limites connues :

- **iPhone** : pas d'envoi en arrière-plan (Background Sync absent de Safari) : les photos en attente partent quand
  l'application est ouverte. Les données d'un site *non installé* peuvent être effacées par Safari après quelques jours
  sans visite : installer l'application et envoyer les photos sans tarder.
- **Android** : l'envoi en arrière-plan dépend de Chrome (Background Sync) ; sinon, envoi à la prochaine ouverture.
- La connexion Google depuis l'application installée n'a pas pu être essayée sur de vrais téléphones pendant le
  développement (essais faits dans Chrome en émulation de téléphone) : à vérifier sur un Android et un iPhone.

Le gabarit PDF est provisoire et isolé dans `src/pdf/DocumentTemplate.tsx` : il ne fait qu'afficher les données
préparées par `src/pdf/data.ts`, ce qui permet de le remplacer par les modèles de Lyrtech sans toucher aux calculs.
`PdfData` fournit aussi l'échéancier, la retenue de garantie et le net à payer, le tableau d'avancement des
situations (cumul, précédent, période, remboursement des acomptes) et les lignes de déduction.

## Organisation du code

```
src/
  app/(site)/             pages publiques (habillage : scène 3D, en-tête, pied de page)
  app/lyrtechadmin/       administration (sans habillage public)
  app/                    layout racine, métadonnées, sitemap, robots, manifest, icônes, API contact
  proxy.ts                garde de /lyrtechadmin (session Supabase, domaine, Google)
  lib/admin/              calculs (totaux, échéancier, situations, retenue, montants en lettres), accès aux données,
                          actions serveur, export comptable (lib/admin/export : ZIP, CSV, XLSX sans dépendance)
  lib/admin/capture/      capture photo : contrôle d'image, appel et validation de l'IA, rapprochement, file hors ligne
  pdf/                    données imprimables et gabarit PDF (react-pdf)
  content/site.ts         tout le contenu éditorial
  components/
    admin/                interface de l'administration (éditeur de documents, formulaires, tableaux)
    brand/                logo vectorisé
    layout/               en-tête (menu métiers, menu mobile) et pied de page
    home/                 séquence d'accueil, sections
    ui/                   bouton, sections, cartes, en-têtes de page
    contact/, realisations/
  hooks/                  visibilité à l'écran, préférences (mouvement réduit, pointeur)
scripts/gen_brand.py      régénère logo, icônes et image Open Graph
scripts/gen_admin_icons.py  icônes de l'application installable /lyrtechadmin
public/brand/             fichiers du logo (SVG) pour les autres supports
public/lyrtechadmin/      manifeste, service worker et icônes de l'application installable
supabase/migrations/      schéma SQL versionné (RLS, numérotation, règles de gestion)
tests/                    tests unitaires (node --test) et tests de la base (tests/db)
```

## Charte

Sombre et cinématographique : fond vert presque noir, texte clair, une seule source de lumière (le filament, ambre), lime de la marque pour l'action principale, angles vifs (2 px).

| Rôle | Couleur |
|---|---|
| Fond (et ses deux nuances) | `#06110D` · `#0A1A14` · `#1C3028` |
| Sections contrastées, pied de page | `#0B2019` |
| Texte (et texte secondaire) | `#EEF2ED` · `#A3B3AA` |
| Lime : boutons principaux, logo | `#B5D334` |
| Ambre du filament : repères, pictogrammes, filets | `#F0B062` |

Police : Archivo (variable, chasse 75 à 100 %), auto-hébergée et réduite aux caractères latins et français (`src/app/fonts`). Titres semi-condensés, texte courant en chasse normale. Boutons rectangulaires, lime plein ou contour clair, sans pictogramme.

## Scène 3D

Une seule scène temps réel, fixée derrière tout le site (`src/components/stage/`) : une ampoule à filament suspendue à son câble, modélisée à l'échelle (globe de 6 cm, culot E27, douille en bakélite), et les quatre métiers en plaques de verre qui gravitent autour.

- **Comment la page la pilote** : chaque bloc porte `data-stage`. `hero` (avec `data-steps`) fait défiler les métiers un par un, `metier:<slug>` met ce métier devant, `left` et `right` placent l'ampoule d'un côté pendant que le contenu occupe l'autre (`data-tiles="1"` montre les plaques, `data-focus` en met une devant), `off` marque un bloc à fond plein : s'il couvre l'écran, la scène ne calcule plus rien.
- **Plaques cliquables** : un lien suit chaque plaque à l'écran et mène à la page du métier. Survoler une carte métier fait passer sa plaque devant.
- **Mobile** : l'ampoule est grande à l'ouverture, puis elle remonte et rapetisse en haut de l'écran dès que le défilement commence. Les blocs s'affichent en entier (grilles à deux colonnes) et se dissolvent avant d'atteindre l'ampoule (`--lamp-y`, tenu à jour par `MobileStage.tsx`). La méthode devient une frise horizontale à faire glisser, dont le trait s'allume tout seul de la première à la dernière étape (`.wire[data-live]`).
- **Blocs** : plaques de verre (`.plate`), câble de la méthode (`.wire`), éléments qui s'éclairent en entrant dans l'écran (`.lit`), dans `globals.css`.
- **Réalisme** : verre en transmission, laiton et bakélite, environnement de studio généré, halo (bloom), mur de fond qui reçoit la lumière. Réglages dans `engine.ts` (`poseFor` pour les positions, intensités dans la boucle `frame`).
- **Vie** : mise sous tension au chargement, léger balancement au défilement et au pointeur.
- **Poids** : three.js seul (sans React Three Fiber), chargé après l'affichage de la page. Aucun modèle ni texture à télécharger : tout est généré.
- **Repli** : sans carte graphique (rendu logiciel) ou si le chargement échoue, l'image `public/stage/ampoule.webp` prend la place. `?gpu=none` force ce repli, `?gpu=on` force la 3D. Si la cadence chute, la résolution baisse d'elle-même.
- **Animations réduites** : pas de balancement ni de séquence épinglée.
- Pictogrammes des métiers : `src/content/icons.ts` (les mêmes tracés dans la page et sur les plaques).
- **Engagements** : `engagements` dans `src/content/site.ts`.
- **Réalisations** : `projects` est vide tant que les vrais chantiers ne sont pas fournis ; la page l'annonce, n'est pas indexée et sort du menu.
- **FAQ** : `faq` de chaque métier, avec ses données structurées (`FAQPage`, `Service`).

