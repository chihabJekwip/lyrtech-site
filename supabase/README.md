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
6. `20261214000700_captures_provider.sql` : fournisseur d'IA, hôte de l'API et coût estimé de chaque capture
   (colonnes facultatives `provider`, `api_host`, `cost_usd` ; les lectures déjà faites sont attribuées à Anthropic)

Puis les migrations de la V2, **dans cet ordre**, sur une base où les quatre premières sont déjà appliquées :

5. `20261214000500_v2_schema.sql` : référentiels TVA et unités, colonnes et tables nouvelles (échéanciers, révisions,
   avenants, marché, natures de facture, situations, retenue de garantie, pièces jointes, libérations de retenue,
   clôtures, journal d'audit) ; reprise des données existantes (voir plus bas)
6. `20261214000510_v2_rules.sql` : règles de gestion (déclencheurs) et fonctions appelées par l'application
7. `20261214000520_v2_storage.sql` : compartiment de stockage **privé** `documents` et ses politiques
8. `20261214000530_v2_security.sql` : Row Level Security et droits des nouveaux objets (rien pour `anon`)

Elles s'appliquent comme les précédentes (`npx supabase db push` ou SQL Editor, dans l'ordre). Elles doivent être
exécutées par le propriétaire des tables (rôle `postgres`, cas de la CLI et du SQL Editor) : la reprise des données
suspend brièvement deux déclencheurs de la V1. Faire une sauvegarde (ou une branche Supabase) avant de les appliquer
en production.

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
| `CAPTURE_PROVIDER`, `CAPTURE_BASE_URL`, `CAPTURE_API_KEY`, `CAPTURE_MODEL`, `CAPTURE_JSON_MODE` | facultatives : fournisseur d'IA de la capture photo (voir 6). Clé marquée *Sensitive*, jamais préfixée `NEXT_PUBLIC_` |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | facultatives, ancienne configuration toujours acceptée (voir 6) |

Puis **redéployer** : les variables `NEXT_PUBLIC_` sont intégrées au moment du build. Les variables de la capture sont
lues à l'exécution, mais Vercel ne les donne qu'aux déploiements créés après leur ajout : redéployer aussi.

## 6. Capture photo de documents (IA)

Depuis le téléphone, `/lyrtechadmin/capture` photographie un bon de commande client, une liste manuscrite, un plan
annoté ou un devis fournisseur. La photo est lue par un modèle d'IA « vision », puis l'utilisateur relit les lignes
proposées (client, quantités, unités, prix, article du catalogue rapproché) avant de créer un **brouillon** de devis avec
`public.save_document`. Rien n'est émis ni envoyé automatiquement. Le brouillon reçoit son numéro DEV dès sa création,
comme tout devis.

### Choisir le fournisseur d'IA (variables d'environnement)

Le fournisseur se change **sans toucher au code**, par les variables Vercel (*Settings > Environment Variables*,
Production et Preview), puis un redéploiement :

| Variable | Valeur |
|---|---|
| `CAPTURE_PROVIDER` | `anthropic` (API Messages d'Anthropic) ou `openai` (toute API compatible OpenAI *Chat Completions* acceptant des images) |
| `CAPTURE_BASE_URL` | adresse de l'API, sans `/chat/completions` : obligatoire pour `openai` ; pour `anthropic`, `https://api.anthropic.com/v1` par défaut |
| `CAPTURE_API_KEY` | clé du fournisseur (*Sensitive*). Pour `anthropic`, `ANTHROPIC_API_KEY` convient aussi |
| `CAPTURE_MODEL` | identifiant du modèle chez ce fournisseur : obligatoire pour `openai` ; pour `anthropic`, `claude-haiku-5-5` par défaut |
| `CAPTURE_JSON_MODE` | facultative, `openai` seulement : `json_schema` (par défaut), `json_object` ou `none` |

Exemples (identifiants de modèles relevés le 13/12/2026, à revérifier dans le catalogue du fournisseur) :

| Fournisseur | `CAPTURE_PROVIDER` | `CAPTURE_BASE_URL` | `CAPTURE_MODEL` |
|---|---|---|---|
| Anthropic en direct | `anthropic` | (vide) | `claude-haiku-5-5` |
| Vercel AI Gateway | `openai` | `https://ai-gateway.vercel.sh/v1` | `anthropic/claude-haiku-5.5`, `zai/glm-4.6v`, `alibaba/qwen3-vl-instruct`… |
| OpenRouter | `openai` | `https://openrouter.ai/api/v1` | `anthropic/claude-haiku-5.5`, `z-ai/glm-4.6v`… |
| Alibaba Model Studio (Qwen) | `openai` | `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` (Singapour) | `qwen3-vl-plus`, `qwen3-vl-flash` |
| Z.ai (GLM) | `openai` | `https://api.z.ai/api/paas/v4` | `glm-4.6v` |
| Moonshot (Kimi) | `openai` | à relever dans la documentation de Moonshot (non vérifiée ici) | `kimi-k2.6` |

Les identifiants Qwen `qwen3-vl-flash` / `qwen3-vl-plus` n'apparaissaient **pas** au catalogue de Vercel AI Gateway ni
sur openrouter.ai le 13/12/2026 (Vercel propose `alibaba/qwen3-vl-instruct` et `alibaba/qwen3-vl-thinking`) : pour ces
deux modèles, passer par Alibaba Model Studio en direct, ou vérifier le catalogue au moment du choix.

**Rétrocompatibilité** : sans `CAPTURE_PROVIDER`, la seule variable `ANTHROPIC_API_KEY` suffit (fournisseur Anthropic).
Le modèle par défaut est désormais `claude-haiku-5-5` (environ 20 fois moins cher que `claude-sonnet-5-5`) ;
`ANTHROPIC_MODEL` reste accepté : **si `ANTHROPIC_MODEL=claude-sonnet-5-5` est défini sur Vercel, le supprimer** pour
passer à Haiku. Sans aucune clé, la capture fonctionne quand même : la photo est enregistrée et l'écran affiche
« Capture IA non configurée » (ou la variable manquante si la configuration est incomplète) ; les lignes se saisissent à
la main, photo à l'appui. Une fois le fournisseur configuré, *Relancer la lecture* traite les photos déjà reçues.

Fonctionnement commun aux deux formats (`src/lib/admin/capture/providers.ts`) :

- mêmes consignes, même schéma JSON et **même validation stricte** (`src/lib/admin/capture/extraction.ts`) ;
- Anthropic : sorties structurées (`output_config.format` = schéma JSON), réponse exigée en JSON pur ;
- compatible OpenAI : `response_format` `json_schema` (strict) ; si le service le refuse (400 ou 422), nouvel essai en
  `json_object`, puis sans format imposé (une requête refusée n'est pas facturée). Le schéma est aussi joint aux
  consignes, car tous les modèles ne respectent pas `response_format`. Un objet JSON entouré de texte, d'un bloc
  ` ```json `, d'un raisonnement `<think>` ou des balises de GLM est accepté, puis validé aussi strictement ;
- erreurs traitées : délai dépassé (110 s), 429 (limite, avec le délai annoncé), 402 (crédit épuisé), clé refusée,
  modèle introuvable, service surchargé, refus du modèle, réponse tronquée : la capture passe « Lecture impossible »
  avec un message clair, sans relance automatique ;
- chaque capture enregistre le fournisseur, l'hôte de l'API, le modèle, les jetons d'entrée et de sortie et le **coût
  estimé** (colonnes de la migration 700, affichés sur la page de la capture). Si la migration 700 n'est pas encore
  appliquée, le résultat est enregistré sans ces trois colonnes (la capture ne reste pas bloquée).

### Créer une clé

**Vercel AI Gateway** (le compte Vercel de Lyrtech suffit, une seule clé pour tous les modèles du catalogue) :

1. Tableau de bord Vercel, équipe de Lyrtech > **AI Gateway** > **API Keys** > **Create API Key** (nom :
   « lyrtech-capture »). Copier la clé (affichée une seule fois).
2. **AI Gateway** > bouton du solde en haut à droite : acheter des crédits (*Continue to Payment*). Selon la
   documentation de Vercel (consultée le 13/12/2026) : pas de marge sur le prix des jetons (prix catalogue du
   fournisseur), frais de paiement éventuels à la charge du client, un niveau gratuit limité à certains modèles et à
   un débit plus faible.
3. Fixer un **budget** (par équipe, projet ou clé : *Budgets*) pour plafonner la dépense.
4. Variables Vercel du projet : `CAPTURE_PROVIDER=openai`, `CAPTURE_BASE_URL=https://ai-gateway.vercel.sh/v1`,
   `CAPTURE_API_KEY=<clé>` (*Sensitive*), `CAPTURE_MODEL=anthropic/claude-haiku-5.5` (par exemple), puis redéployer.

Une clé créée par un membre de l'équipe est désactivée par Vercel si ce membre quitte l'équipe : la créer depuis un
compte durable de Lyrtech.

**OpenRouter** : créer un compte sur openrouter.ai, acheter des crédits (*Credits* ; frais de 5,5 % par carte, 0,80 $
au minimum, selon leur FAQ du 13/12/2026), puis créer une clé (*Keys*) avec une limite de crédit.
`CAPTURE_BASE_URL=https://openrouter.ai/api/v1`.

**Anthropic en direct** : compte d'organisation sur [platform.claude.com](https://platform.claude.com), crédits
(*Billing*), limite de dépense mensuelle, *API keys > Create key*, puis `ANTHROPIC_API_KEY` (ou `CAPTURE_PROVIDER=anthropic`
et `CAPTURE_API_KEY`).

### Coût indicatif par capture

La table des prix est dans `src/lib/admin/capture/pricing.ts` (USD par million de jetons, **indicatifs et à mettre à
jour à la main**) : `claude-haiku-5-5` 0,10 / 0,50 ; `claude-sonnet-5-5` 2 / 10 ; `qwen3-vl-flash` 0,063 / 0,50 ;
`qwen3-vl-plus` 0,20 / 1,60 ; `glm-4.6v` 0,30 / 0,90 ; `kimi-k2.6` 0,95 / 4,00. Les noms de passerelle
(`anthropic/claude-haiku-5.5`, `z-ai/glm-4.6v`) et les versions datées y sont rapportés. Un modèle absent de la table
affiche « coût inconnu ». Prix relevés en parallèle le 13/12/2026, pour mémoire : Vercel affiche `moonshotai/kimi-k2.6`
à 0,75 / 3,40 ; Alibaba affiche `qwen3-vl-plus` en yuans (1 / 10 CNY par million à Pékin, ≤ 32 k jetons) ; les prix
dépendent de la passerelle et de la région.

Ordre de grandeur (calcul, pas une mesure) : une photo 2 000 × 1 500 px compte 3 888 jetons chez Anthropic
(⌈l/28⌉ × ⌈h/28⌉) ; avec les consignes, environ 5 200 jetons d'entrée et 900 de sortie pour une liste courte, soit
**≈ 0,001 $ avec Haiku contre ≈ 0,019 $ avec Sonnet**. La réponse est plafonnée à 8 000 jetons (au plus 0,004 $ de sortie
avec Haiku). Avec une API compatible OpenAI, le schéma ajouté aux consignes représente environ 2 200 caractères de plus.
Chaque fournisseur compte les jetons d'image à sa façon : le coût réel s'observe sur les premières captures (page de la
capture) ou avec le banc d'essai.

### Banc d'essai : comparer les modèles sur de vraies photos

`scripts/bench-capture.ts` envoie les mêmes photos à plusieurs modèles, avec exactement les consignes, le schéma et la
validation de l'application, et mesure temps, jetons, coût, validité du JSON et, si la vérité terrain est fournie,
la qualité de lecture.

1. Mettre les photos dans `bench-images/` (JPEG ou PNG, idéalement réduites à 2 000 px comme sur le téléphone ; le
   rapport signale les images plus grandes). Ce dossier et `bench-out/` sont ignorés par git : **ne jamais versionner
   ces photos** (données de clients).
2. Facultatif, pour chaque photo `liste-12.jpg`, une vérité terrain `liste-12.attendu.json`, au format de la réponse
   demandée au modèle (seul `lignes` est obligatoire ; clés commençant par `_` ignorées) :

   ```json
   { "type_document": "liste", "lignes": [
     { "designation": "Câble U1000 R2V 3G2,5", "quantite": 100, "unite": "ml", "prix_unitaire": 12.5 },
     { "designation": "Disjoncteur 16A", "quantite": 3, "unite": "u" } ] }
   ```

3. Adapter `bench.config.json` (fourni : Anthropic en direct, Vercel AI Gateway, OpenRouter, Alibaba Model Studio ;
   `variable_cle` est le **nom** de la variable qui porte la clé, jamais la clé ; une configuration sans sa variable
   est ignorée ; `prix_usd_par_million` fixe le prix d'un modèle absent de la table ; `actif: false` la désactive).
4. Lancer (Node.js 22.18 ou plus récent) :

   ```bash
   export AI_GATEWAY_API_KEY=…   # et/ou OPENROUTER_API_KEY, ANTHROPIC_API_KEY, DASHSCOPE_API_KEY
   npm run bench:capture -- --images bench-images [--type liste] [--seulement gateway-glm-4.6v,gateway-claude-haiku-5.5] [--repetitions 3]
   ```

Résultats dans `bench-out/` : `rapport-<date>.md` (synthèse par modèle : réussite, JSON lisible, temps moyen et
médian, jetons, coût moyen et pour 1 000 captures, lignes trouvées / manquées / en trop, quantités, unités et prix
exacts, ressemblance des désignations ; détail par image ; lignes manquées et en trop), `resultats-<date>.csv`
(tableur français) et les réponses brutes par modèle et par image. Le rapprochement des lignes avec la vérité terrain
utilise la même ressemblance que le rapprochement avec le catalogue (`similarity`, seuil 0,5). Chaque appel est
facturé par le fournisseur et les photos partent chez lui (voir ci-dessous). Le script a été vérifié contre de faux
serveurs locaux (`tests/bench-capture.test.ts`), pas contre les vraies API.

### Ce qui part chez le fournisseur d'IA

L'image seule, réduite à 2 000 px de côté sur le téléphone et débarrassée de ses métadonnées (EXIF, position GPS, XMP ;
nettoyage refait sur le serveur), avec des consignes fixes et le type de document choisi. La note saisie, la liste des
clients et le catalogue ne sont **pas** transmis : le rapprochement client / catalogue se fait sur le serveur
(`src/lib/admin/capture/matching.ts`). **Mais l'image elle-même peut contenir des données personnelles** : nom,
téléphone, e-mail, adresse d'un client particulier sur un bon de commande ou un devis.

### Données qui sortent du Maroc (loi 09-08, CNDP)

Tous les fournisseurs envisagés traitent l'image **hors du Maroc**. La loi 09-08 encadre le transfert de données
personnelles vers un pays étranger : il est permis vers un État qui assure une protection suffisante, et sinon soumis
à l'autorisation de la CNDP, sauf exceptions prévues par la loi (par exemple un transfert nécessaire à l'exécution d'un
contrat avec la personne concernée). Le traitement lui-même (gestion des devis et des clients) relève des formalités
auprès de la CNDP. **Ceci n'est pas un avis juridique** : faire valider par le conseil de Lyrtech ou la CNDP, en lui
indiquant le fournisseur et la région retenus. Repères à vérifier au moment du choix :

| Fournisseur | Où l'image est traitée (selon leur documentation, à confirmer) | Leviers |
|---|---|---|
| Anthropic en direct | hors du Maroc, principalement aux États-Unis (à confirmer dans la documentation d'Anthropic) | politique de conservation de l'API d'Anthropic ; pas d'entraînement sur les données de l'API selon Anthropic |
| Vercel AI Gateway | passerelle Vercel (région non fixée par l'adresse par défaut) **puis** le fournisseur du modèle (Anthropic, Alibaba, Z.ai…) | hébergement régional en beta (`eu.ai-gateway.vercel.sh`, offre Pro, +5 %), *Zero Data Retention* et inférence régionale, selon la documentation de Vercel du 13/12/2026 ; non configurés dans l'application |
| OpenRouter | passerelle OpenRouter (États-Unis) **puis** le fournisseur choisi par le routage | selon leur FAQ : prompts non journalisés par défaut, option ZDR, routage européen par `eu.openrouter.ai` (offre Business) |
| Alibaba Model Studio | région choisie : Singapour, Virginie (États-Unis), Pékin, Hong Kong, ou Francfort (Allemagne, adresse propre à l'espace de travail) | la région Francfort garde l'image dans l'UE ; éviter Pékin |
| Z.ai (Zhipu), Moonshot | non vérifié ici (sociétés d'origine chinoise) | lire leurs conditions avant tout usage avec des données de clients |

Bon réflexe, quel que soit le fournisseur : préférer une région européenne, ne pas photographier plus que nécessaire
(cadrer sur les lignes), et mentionner ce sous-traitant dans le registre / la déclaration CNDP de Lyrtech.

### Contrôles

- Seuls les administrateurs autorisés (session Google + domaine + liste blanche) peuvent envoyer une photo ou lancer la
  lecture : route `/lyrtechadmin/captures/envoi` et actions serveur, puis RLS sur `captures` et `storage.objects`.
- Taille : 6 Mo au plus à l'envoi (10 Mo au plus dans le bucket). Type vérifié sur les octets : JPEG ou PNG uniquement ;
  dimensions entre 200 et 8 000 px.
- Réponse de l'IA : format JSON demandé par le mécanisme du fournisseur, puis **revalidé strictement** par
  `src/lib/admin/capture/extraction.ts` (clé inconnue ou manquante, type inattendu : rejet). Les valeurs aberrantes
  (quantité négative ou démesurée, prix hors bornes ou au millime, taux de TVA non marocain, ICE mal formé, devise
  étrangère) sont refusées et signalées à la relecture. Montants convertis en centimes sans flottants.
- La clé du fournisseur n'est lue que sur le serveur ; les messages d'erreur citent le nom de la variable, jamais la clé.
- Bucket `captures` **privé** : aucune URL publique ; la photo est servie par `/lyrtechadmin/captures/[id]/photo`
  (session vérifiée, `Cache-Control: private, no-store`).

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

## V2 : devis, marché, facturation de chantier

### Échéancier de paiement

Trois modèles : paiement intégral à la commande ; 50 % à la commande et 50 % à la livraison ; échéancier personnalisé
(N lignes : pourcentage + déclencheur parmi « à la commande », « au démarrage des travaux », « à X % d'avancement »,
« à la livraison », « à la réception provisoire », « à N jours », texte libre). **Total exactement 100 %** : contrôle
dans l'interface, dans l'action serveur et en base (déclencheur différé `payment_schedule_total`, vérifié en fin de
transaction, et contrôle à la sortie du brouillon). L'échéancier est imprimé sur le devis, recopié sur le BC et sur les
factures, et chaque échéance d'un devis accepté génère en un clic sa facture d'acompte (`create_deposit_invoice`).

### Révisions, duplication, avenants

- **Révision** (`create_revision`) : même numéro suivi d'un indice. **Choix : l'original n'a pas d'indice**
  (`DEV-2026-0012`), la première révision est `-A`, puis `-B`… jusqu'à `-Z`. Le numéro déjà envoyé au client reste
  ainsi valable tel quel. Les versions précédentes passent au statut « remplacé » : consultables, en lecture seule,
  plus aucune transition possible. Seule la dernière version peut être acceptée ; une révision ne se supprime pas
  (la marquer refusée ou en créer une autre).
- **Duplication** (`duplicate_document`) : nouveau numéro, nouveau dossier (sans chantier ni lien avec l'original).
- **Devis accepté = figé** (en-tête, lignes, échéancier, retenue).
- **Avenant** (`create_amendment`) : devis rattaché au devis d'origine accepté (`contract_id`), numéroté dans la série
  des devis, affiché « Avenant n° k », même client et même chantier (imposés par la base).
- Le **marché** d'un devis accepté = le devis d'origine + ses avenants acceptés.

### Bon de commande

Le BC établi depuis le devis accepté porte la référence et la date du **bon de commande du client**
(`client_order_number`, `client_order_date`, modifiables même après validation du BC) et, en pièce jointe, le BC
signé. La référence est recopiée sur les factures du marché.

### Factures d'un marché

`documents.invoice_kind` : `standard` (facture libre ou saisie), `acompte`, `situation`, `solde`. Les factures
d'acompte, de situation et de solde sont **calculées par la base** (leurs lignes ne se saisissent pas).

- **Acompte** : % de l'échéance appliqué au HT du devis (ou de l'avenant), taux de TVA par taux de TVA. Une échéance
  ne se facture qu'une fois (sauf si sa facture est entièrement annulée par avoir).
- **Situation** (`save_progress_invoice`) : avancement **cumulé**, global ou ligne par ligne (saisie par lot dans
  l'interface) sur toutes les lignes du marché. Travaux de la période = cumul − cumul de la dernière situation émise.
  Les acomptes émis sont **remboursés au prorata de l'avancement**, taux par taux
  (cumul remboursé = acomptes × travaux cumulés / marché). Une seule situation en brouillon par marché ; si un
  acompte est émis ou annulé entre le calcul et l'émission, l'émission est refusée jusqu'au recalcul.
- **Solde / clôture** (`create_closing_invoice`, aussi utilisé par « devis accepté → facture » et « BC validé →
  facture ») : toutes les lignes du marché (devis et avenants), puis « À déduire » chaque facture émise du marché,
  nette de ses avoirs, par taux.
- **Avoir** : rattaché à une facture émise, plafonné au restant de cette facture (règle de la V1).

Contrôles bloquants (en base) : total facturé du marché, avoirs déduits, **≤ devis + avenants acceptés**, comparé en
**HT** (choix : la TVA étant arrondie facture par facture, un plafond TTC pourrait bloquer à un centime près) ;
**l'avancement d'une ligne ne recule jamais** ; avoir ≤ reste de la facture d'origine. Le **reste à facturer** est
calculé par `contract_status` et affiché sur le devis, ses factures et le chantier. Numérotation sans trou et pièces
émises figées : inchangées depuis la V1.

### Retenue de garantie

Désactivée par défaut : **aucun taux imposé**. Elle se règle sur le devis d'origine (valeurs proposées par le
chantier, facultatives) : taux %, plafond facultatif en % du marché (devis + avenants acceptés), base HT ou TTC.
**Base par défaut : TTC** ; c'est la pratique la plus courante, et la retenue est prélevée sur la somme que le client
paie (net à payer = TTC − retenue), ce qui évite de surestimer ce qui est exigible. À ajuster au cas par cas selon le
contrat (CPS / CCAP). Elle s'applique par défaut aux factures de situation, de solde et aux factures saisies du marché,
pas aux factures d'acompte (case à cocher par facture). Calcul en base (`private.compute_retention`), définitif à
l'émission ; le plafond tient compte des retenues des autres factures émises. Le restant dû et les paiements
excluent la retenue non libérée (`invoice_balances.retention_held_cents`). **Libération** : après dépôt du **PV de
réception définitive** signé du chantier, `release_project_retention` crée une libération par facture
(`retention_releases`) ; le montant libéré redevient exigible.

### Pièces jointes et dossier de chantier

- Compartiment Supabase Storage **privé** `documents` (25 Mo par fichier ; PDF, images, Word, Excel), créé par la
  migration 520. Lecture, dépôt et suppression : `private.is_authorized()` ; aucune mise à jour (pas d'écrasement).
- Dépôt direct du navigateur vers le stockage avec un **jeton de dépôt signé** (le fichier ne passe pas par Vercel),
  puis enregistrement dans `attachments` : la base vérifie que le fichier existe et rattache la pièce au chantier du
  document. Affichage par **URL signée de 60 secondes** (`/lyrtechadmin/pieces/<id>`), miniatures 5 minutes.
- Une pièce liée à une **facture ou un avoir émis ne peut plus être supprimée** (ni renommée) ; le fichier d'une pièce
  enregistrée ne peut pas être supprimé du stockage (politique `documents : suppression`).
- Le dépôt du **PV de réception provisoire** passe le chantier en « réceptionné » (et le retrait du PV le remet
  en cours) ; le **PV définitif** permet la libération de la retenue.
- Page chantier : chronologie devis (révisions) → avenants → BC → factures → paiements → avoirs → PV → pièces.
- Recherche globale (`search_admin`) : client, ICE, numéro, objet, montant (TTC, HT ou net), référence et BC client,
  référence de paiement, pièce jointe.

### Clôture de période et journal d'audit

- `closed_periods` : un **mois échu** clôturé n'accepte plus aucune émission (facture, avoir) ni aucun paiement daté
  de ce mois (ajout, modification, suppression), ni libération de retenue. **Définitive depuis l'application** ; une
  réouverture exceptionnelle se fait en SQL par le propriétaire de la base (suspendre le déclencheur
  `closed_periods_guard`, supprimer la ligne, le réactiver), ce qui laisse une trace dans `audit_log`.
- `audit_log` : qui (e-mail du jeton), quoi (table, action, valeurs modifiées), quand, pour les documents, lignes,
  échéances, avancements, paiements, pièces jointes, libérations de retenue, clôtures et chantiers. Alimenté
  uniquement par des déclencheurs ; lecture seule pour les administrateurs, aucune écriture possible.

### Export comptable

`/lyrtechadmin/comptabilite` → ZIP d'une période : PDF de toutes les factures et de tous les avoirs émis ;
`ventes_<période>.csv` (UTF-8 avec BOM, séparateur point-virgule, virgule décimale) : numéro, type, date, client, ICE,
HT et TVA par taux, TTC, retenue, payé et reste dû **à la date de fin**, statut (avoirs en négatif) ;
`paiements_<période>.csv` : date, facture, client, montant, mode, référence et **TVA correspondante ventilée au prorata**
de la facture (régime de droit commun : TVA exigible à l'encaissement ; **le régime de Lyrtech reste à confirmer par
le comptable**) ; `recapitulatif_<période>.xlsx` avec les deux tableaux (montants numériques, dates réelles).

### Préparé pour la suite (non implémenté)

- **Module comptable** : `tax_rates.sales_account` et `tax_rates.vat_account` (comptes par taux),
  `clients.accounting_code` (compte auxiliaire) ; les écritures se déduiront des pièces émises (figées), des
  paiements et des libérations de retenue, tous journalisés.
- **Facturation électronique (UBL)** : identifiant `documents.id` (UUID) et numéro, `currency` (MAD), type de facture
  `private.ubl_invoice_type_code` (380 facture, 386 acompte, 875 situation, 877 solde, 381 avoir), catégorie de TVA
  `tax_rates.ubl_category` (S pour 20, 14, 10 et 7 % ; 0 % à qualifier : exonération ou taux zéro), unité
  `document_lines.unit_code` (UN/ECE Rec. 20, d'après `units`), ICE du vendeur et de l'acheteur dans les copies figées,
  références de commande (`client_order_number`), de marché (`contract_id`) et de facture d'origine (`source_id`).

### Reprise des données de la V1 (migration 500)

Toute facture existante devient `standard` ; le `contract_id` des BC, factures et avoirs existants est retrouvé par
leur chaîne d'origine (devis accepté → BC → facture → avoir). Numéros, montants, dates et pièces émises ne sont pas
modifiés (vérifié par `tests/db/v2.test.ts`).

## Tests

```bash
npm test                                                   # calculs, montants en lettres, numérotation, domaines
TEST_DATABASE_URL=postgres://postgres:<mot de passe>@127.0.0.1:5432/postgres npm run test:db
```

Node.js 22.18 ou plus récent (exécution directe du TypeScript par `node --test`).

`test:db` crée des bases temporaires sur un Postgres 16 local, y applique `tests/db/supabase-stub.sql` (rôles, schéma
`auth` et schéma `storage` simulés) puis les migrations, et vérifie RLS, numérotation concurrente, cycle devis → BC →
facture → avoir, paiements et concordance des totaux SQL / TypeScript (`database.test.ts`), puis chaque contrôle
bloquant de la V2 (`v2.test.ts`) : échéancier à 100 %, révisions, avenants, plafond facturé, avancement non
décroissant, retenue et sa libération, clôture, pièces jointes non supprimables, journal d'audit, recherche,
concordance de l'aperçu des situations avec la base, reprise des données de la V1.
`tests/db/captures.test.ts` vérifie les captures photo (bucket privé, politiques de stockage, contraintes, lien avec le
brouillon) et la migration 700 (fournisseur, hôte, coût ; reprise des lectures antérieures sans autre changement).

Capture photo, sans base ni réseau (`npm test`) : `tests/capture-extraction.test.ts` (validation stricte),
`tests/capture-providers.test.ts` (choix du fournisseur par variables, requêtes et réponses Anthropic et compatibles
OpenAI, repli du format JSON, erreurs 429 / 401 / 402 / délai / refus / troncature, coût) et
`tests/bench-capture.test.ts` (banc d'essai exécuté contre un faux serveur compatible OpenAI et un faux serveur
Anthropic). Aucun test n'appelle une vraie API.
