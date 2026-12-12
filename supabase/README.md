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

Puis **redéployer** : les variables `NEXT_PUBLIC_` sont intégrées au moment du build.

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
schéma `auth` simulés) puis les migrations, et vérifie RLS, numérotation concurrente, cycle devis → BC → facture →
avoir, paiements et concordance des totaux SQL / TypeScript.
