# Administration Lyrtech : base Supabase et connexion Google

Le panneau `/lyrtechadmin` (devis, bons de commande, factures, avoirs, clients, chantiers, catalogue) s'appuie sur
une base Postgres hébergée par Supabase et sur Supabase Auth (fournisseur Google). Tant que les variables
d'environnement ne sont pas renseignées, `/lyrtechadmin/connexion` affiche « base de données non configurée » et
le site public fonctionne normalement.

## 1. Créer le projet Supabase (choix de formule)

Sur [supabase.com](https://supabase.com) : *New project*, région européenne la plus proche du Maroc (Paris `eu-west-3`
ou Francfort `eu-central-1`), mot de passe de base fort conservé hors du dépôt.

Formule à décider (tarifs publiés sur supabase.com/pricing, décembre 2026) :

| | Free (0 $) | Pro (à partir de 25 $/mois) |
|---|---|---|
| Mise en pause | après 1 semaine sans activité | jamais |
| Sauvegardes automatiques | aucune | quotidiennes, conservées 7 jours |
| Taille de base | 500 Mo | 8 Go inclus |

La base va contenir l'historique comptable (factures numérotées, paiements) : la formule **Pro** est recommandée dès
l'usage réel, au minimum pour les sauvegardes quotidiennes. Le Free suffit pour essayer.

## 2. Appliquer les migrations

Les fichiers de `supabase/migrations/` s'appliquent dans l'ordre :

1. `…000100_base.sql` : administrateurs, paramètres, clients, catalogue, chantiers
2. `…000200_documents.sql` : documents, lignes, paiements, numérotation, règles de gestion
3. `…000300_security.sql` : Row Level Security, droits, hook d'inscription
4. `…000400_seed.sql` : les deux administrateurs et les informations légales connues
5. `20261214000600_captures.sql` : captures photo (table `captures`, bucket Storage privé `captures` et ses politiques)

Avec la CLI Supabase (recommandé) :

```bash
npx supabase login
npx supabase link --project-ref <référence-du-projet>
npx supabase db push
```

Sans CLI : *SQL Editor* du tableau de bord, coller puis exécuter chaque fichier, dans l'ordre.

## 3. Identifiant OAuth Google

Dans [Google Cloud Console](https://console.cloud.google.com) (compte de l'entreprise) :

1. Créer un projet « Lyrtech admin ».
2. *APIs & Services > OAuth consent screen* : type **External** (les comptes @lyrtech.ma et @ekwip.ma relèvent de
   deux domaines), nom « Lyrtech administration », e-mail d'assistance, domaine autorisé `lyrtech.ma`.
   Portées : `openid`, `email`, `profile` uniquement. Publier l'application (ces portées ne demandent pas de
   vérification Google) ou, tant qu'elle reste en test, ajouter les deux adresses comme utilisateurs de test.
3. *Credentials > Create credentials > OAuth client ID* : type **Web application**.
   - *Authorized JavaScript origins* : `https://www.lyrtech.ma`
   - *Authorized redirect URIs* : `https://<référence-du-projet>.supabase.co/auth/v1/callback`
     (l'adresse exacte est affichée dans Supabase, fournisseur Google).
4. Noter le *Client ID* et le *Client secret*.

## 4. Configurer Supabase Auth

*Authentication* dans le tableau de bord Supabase :

1. *Sign In / Providers* : activer **Google** (Client ID et secret de l'étape 3). Désactiver **Email** et tout autre
   fournisseur. Laisser les inscriptions ouvertes : le premier passage par Google crée le compte, le hook ci-dessous
   filtre.
2. *URL Configuration* :
   - *Site URL* : `https://www.lyrtech.ma`
   - *Redirect URLs* : `https://www.lyrtech.ma/lyrtechadmin/auth/callback`,
     `https://*-<équipe-vercel>.vercel.app/lyrtechadmin/auth/callback` (prévisualisations Vercel),
     `http://localhost:3000/lyrtechadmin/auth/callback` (développement).
3. *Hooks* : *Before User Created* > type Postgres > fonction `public.hook_before_user_created`.
   Un compte hors @lyrtech.ma / @ekwip.ma ou absent de la liste blanche n'est alors même pas créé.

## 5. Variables d'environnement Vercel

*Vercel > Project > Settings > Environment Variables*, pour **Production** et **Preview** :

| Variable | Valeur (Supabase > Project Settings > API) |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<référence-du-projet>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé publique (*anon* ou *publishable*) |
| `SUPABASE_SERVICE_ROLE_KEY` | facultative, non utilisée par la V1 ; si ajoutée : clé *service_role* / *secret*, marquée *Sensitive*, jamais préfixée `NEXT_PUBLIC_` |

| `ANTHROPIC_API_KEY` | facultative : clé d'API Anthropic pour la capture photo (voir plus bas). Marquée *Sensitive*, jamais préfixée `NEXT_PUBLIC_` |
| `ANTHROPIC_MODEL` | facultative : modèle de lecture, `claude-sonnet-5-5` par défaut |

Puis **redéployer** : les variables `NEXT_PUBLIC_` sont intégrées au moment du build.

## 6. Capture photo de documents (IA)

Depuis le téléphone, `/lyrtechadmin/capture` photographie un bon de commande client, une liste manuscrite, un plan
annoté ou un devis fournisseur. La photo est lue par l'API d'Anthropic (modèle vision), puis l'utilisateur relit les
lignes proposées (client, quantités, unités, prix, article du catalogue rapproché) avant de créer un **brouillon** de
devis avec `public.save_document`. Rien n'est émis ni envoyé automatiquement. Le brouillon reçoit son numéro DEV dès sa
création, comme tout devis.

### Clé d'API à créer par Lyrtech

1. Créer un compte d'organisation sur [platform.claude.com](https://platform.claude.com) (compte de l'entreprise),
   acheter des crédits (*Billing* ; pas d'offre gratuite pour l'API, achat minimal 5 $ selon la documentation
   d'Anthropic consultée le 13/12/2026) et fixer une limite de dépense mensuelle.
2. *API keys* > *Create key* (nom : « lyrtech-admin-vercel »).
3. Vercel > *Settings > Environment Variables* : `ANTHROPIC_API_KEY` (Production et Preview, *Sensitive*), puis
   redéployer.

Sans cette variable, la capture fonctionne quand même : la photo est enregistrée et l'écran affiche « Capture IA non
configurée » ; les lignes se saisissent alors à la main, photo à l'appui. Une fois la clé ajoutée, le bouton
*Relancer la lecture* traite les photos déjà reçues.

### Ce qui part chez Anthropic

L'image seule, réduite à 2 000 px de côté sur le téléphone et débarrassée de ses métadonnées (EXIF, position GPS, XMP ;
nettoyage refait sur le serveur), avec des consignes fixes et le type de document choisi. La note saisie, la liste des
clients et le catalogue ne sont **pas** transmis : le rapprochement client / catalogue se fait sur le serveur
(`src/lib/admin/capture/matching.ts`). La documentation d'Anthropic indique que les images envoyées à l'API ne servent
pas à entraîner les modèles ; la durée de conservation relève de leur politique de données
(*API and data retention*).

### Contrôles

- Seuls les administrateurs autorisés (session Google + domaine + liste blanche) peuvent envoyer une photo ou lancer la
  lecture : route `/lyrtechadmin/captures/envoi` et actions serveur, puis RLS sur `captures` et `storage.objects`.
- Taille : 6 Mo au plus à l'envoi (10 Mo au plus dans le bucket). Type vérifié sur les octets : JPEG ou PNG uniquement ;
  dimensions entre 200 et 8 000 px.
- Réponse de l'IA : format JSON imposé (sorties structurées) puis **revalidé strictement** par
  `src/lib/admin/capture/extraction.ts` (clé inconnue ou manquante, type inattendu, texte hors JSON : rejet). Les valeurs
  aberrantes (quantité négative ou démesurée, prix hors bornes ou au millime, taux de TVA non marocain, ICE mal formé,
  devise étrangère) sont refusées et signalées à la relecture. Montants convertis en centimes sans flottants.
- Bucket `captures` **privé** : aucune URL publique ; la photo est servie par `/lyrtechadmin/captures/[id]/photo`
  (session vérifiée, `Cache-Control: private, no-store`).

### Coût indicatif par capture

Calcul fait à partir de la documentation d'Anthropic consultée le 13/12/2026 (pages *Pricing* et *Vision*) :

- Modèle par défaut `claude-sonnet-5-5` : 2 $ par million de jetons en entrée, 10 $ par million en sortie.
- Image : ⌈largeur/28⌉ × ⌈hauteur/28⌉ jetons. Une photo 2 000 × 1 500 px (format 4:3 après réduction) = 3 888 jetons,
  soit environ 0,008 $.
- Consignes et schéma : environ 3 500 caractères de texte, donc au plus quelques milliers de jetons (moins de 0,01 $).
- Réponse (raisonnement compris) plafonnée à 8 000 jetons, soit au plus 0,08 $.

**Plafond : environ 0,10 $ par capture.** Le coût réel dépend surtout de la longueur de la réponse : chaque capture
enregistre les jetons facturés renvoyés par l'API et sa page affiche le coût correspondant. Aucun appel réel n'a été
fait pendant le développement (pas de clé) : le coût moyen reste à constater sur les premières captures.

### File d'attente hors ligne

Une photo prise sans réseau reste sur le téléphone (IndexedDB, base `lyrtech-admin`) et part au retour de la connexion :
dès qu'une page de l'administration est ouverte, et en arrière-plan sur Android (Background Sync de Chrome). L'envoi est
idempotent (`client_key` unique) : une photo renvoyée après une coupure ne crée pas de doublon. La photo est effacée du
téléphone dès que le serveur l'a reçue.

## Sécurité : trois verrous indépendants

1. **Proxy Next** (`src/proxy.ts`) : toute requête `/lyrtechadmin/*` sans session, avec un e-mail hors domaines
   autorisés ou une connexion autre que Google est redirigée avant tout rendu.
2. **Couche d'accès serveur** (`src/lib/admin/auth.ts`) : chaque page, action et route revérifie la session
   (jeton validé par Supabase), le domaine, Google et la présence active dans `admin_users`.
3. **Row Level Security** : chaque table n'est lisible et modifiable que si `private.is_authorized()` est vrai
   (Google + domaine + liste blanche active). Le rôle `anon` n'a aucun droit. Les règles comptables (numérotation,
   pièces émises figées, paiements plafonnés) sont des déclencheurs Postgres : elles s'appliquent quel que soit le
   chemin d'accès.

Ajouter ou retirer un administrateur : *Paramètres > Accès à l'administration* (seules les adresses @lyrtech.ma et
@ekwip.ma sont acceptées, par l'interface comme par la base). Pour un nouveau rôle, élargir la contrainte
`admin_users_role_check` puis adapter les politiques.

## Règles de gestion appliquées par la base

- Numérotation annuelle continue par type : `DEV-2026-0001`, `BC-2026-0001`, `FAC-2026-0001`, `AV-2026-0001`.
  Compteur incrémenté dans la transaction (verrou de ligne) : pas de doublon en concurrence, pas de trou si la
  transaction échoue.
- Devis et BC : numéro dès la création. Seul le dernier numéro d'une série peut être supprimé (brouillon), ce qui
  libère le numéro. Sinon : refusé, expiré ou annulé.
- Factures et avoirs : brouillon sans numéro, puis **émission** qui attribue le numéro, impose l'ordre chronologique
  des dates, copie les coordonnées du client et de l'entreprise et fige la pièce (seule la note interne reste
  modifiable). Une erreur se corrige par un avoir.
- Paiements : uniquement sur facture émise, sans dépasser le restant dû (TTC − avoirs − paiements). Statut de
  paiement calculé par la vue `invoice_balances` : non payée, partiellement payée, payée.
- Totaux : HT de ligne arrondi au centime, TVA arrondie par taux, TTC = HT + TVA ; même règle en SQL
  (`private.refresh_document_totals`) et en TypeScript (`src/lib/admin/totals.ts`), vérifiée par les tests.

## Tests

```bash
npm test                                                   # calculs, montants en lettres, numérotation, domaines
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm run test:db
```

Node.js 22.18 ou plus récent (exécution directe du TypeScript par `node --test`).

`test:db` crée une base temporaire sur un Postgres 15+ local, y applique `tests/db/supabase-stub.sql` (rôles et
schéma `auth` simulés) et `tests/db/supabase-stub-storage.sql` (schéma `storage` simulé), puis les migrations, et
vérifie RLS, numérotation concurrente, cycle devis → BC → facture → avoir, paiements, concordance des totaux SQL /
TypeScript, et les captures photo (bucket privé, politiques de stockage, contraintes, lien avec le brouillon).
