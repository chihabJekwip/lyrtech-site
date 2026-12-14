import type { ContentPage } from "../types.ts";

/** Cocon courant fort, moyenne et basse tension : public B2B (promoteurs, industriels, tertiaire, bureaux d'études, entreprises générales) */
export const courantFortPages: ContentPage[] = [
  {
    path: "/courant-fort/postes-de-transformation",
    cocon: "courant-fort",
    kind: "prestation",
    name: "Postes de transformation MT/BT",
    summary: "Postes de livraison et de transformation MT/BT : cellules, transformateur, liaisons, mise à la terre et mise sous tension.",
    keyword: "poste de transformation électrique",
    audience: "Industriels, promoteurs, maîtres d'ouvrage et bureaux d'études",
    serviceType: "Réalisation de postes de transformation MT/BT",
    seo: {
      title: "Poste de transformation électrique MT/BT",
      description:
        "Réalisation de postes de transformation MT/BT au Maroc : poste de livraison, cellules moyenne tension, transformateur, raccordement au TGBT et mise sous tension.",
    },
    h1: "Poste de transformation électrique MT/BT",
    lead:
      "Un poste de transformation abaisse la moyenne tension du réseau de distribution, en général 22 kV au Maroc, à la basse tension utilisée par le bâtiment. Lyrtech réalise les postes MT/BT des sites industriels, tertiaires et résidentiels collectifs : cellules moyenne tension, transformateur, liaisons, mise à la terre et raccordement au TGBT, jusqu'à la mise sous tension avec le distributeur.",
    essentials: [
      "Un site passe en moyenne tension quand sa puissance dépasse ce que le réseau basse tension peut lui fournir",
      "Le poste comprend les cellules MT, le transformateur, les liaisons, la terre et le départ vers le TGBT",
      "Le projet est soumis au distributeur de la région, qui raccorde et met sous tension",
      "Exploitation et maintenance réservées à du personnel habilité",
    ],
    sections: [
      {
        id: "quand",
        title: "Quand un site a-t-il besoin d'un poste de transformation ?",
        blocks: [
          "Un logement ou un petit local est alimenté directement en basse tension par le réseau public. Au-delà d'une certaine puissance, fixée par le gestionnaire du réseau, le site est raccordé en moyenne tension et doit disposer de son propre poste pour abaisser la tension. C'est le cas de la plupart des usines, des entrepôts, des immeubles de bureaux, des hôtels, des établissements de santé et de nombreux ensembles résidentiels.",
          "Le besoin se déduit de la puissance dont le projet aura besoin, extensions comprises. Cette puissance fixe aussi celle du transformateur et le calibre du [TGBT](/courant-fort/tgbt-distribution) qu'il alimente.",
        ],
      },
      {
        id: "types",
        title: "Poste de livraison, poste de transformation, poste préfabriqué",
        blocks: [
          {
            defs: [
              { term: "Poste de livraison", text: "Point de raccordement du site au réseau moyenne tension public. Il contient les cellules d'arrivée, la protection générale et, selon le contrat, le comptage en moyenne tension." },
              { term: "Poste de transformation", text: "Il abaisse la moyenne tension en basse tension. Sur un petit site, il est réuni avec le poste de livraison dans un même local ; sur un grand site, plusieurs postes de transformation sont alimentés par un réseau moyenne tension interne." },
              { term: "Poste maçonné", text: "Local construit dans ou à côté du bâtiment, aménagé selon les prescriptions du distributeur : accès, ventilation, fosse de rétention, cheminement des câbles." },
              { term: "Poste préfabriqué", text: "Enveloppe livrée assemblée, en béton ou en métal, posée sur une fouille préparée. Les postes préfabriqués relèvent de la norme CEI 62271-202." },
            ],
          },
          "Le choix dépend de la place disponible, des exigences du distributeur, de l'accès pour ses équipes et des contraintes du site (inondabilité, voisinage, esthétique).",
        ],
      },
      {
        id: "composition",
        title: "Ce que contient un poste MT/BT",
        blocks: [
          {
            list: [
              "les cellules moyenne tension : arrivée et départ du réseau, protection du transformateur par disjoncteur avec relais ou par combiné interrupteur-fusibles, comptage le cas échéant (voir notre page [cellules et réseaux moyenne tension](/courant-fort/moyenne-tension)) ;",
              "le transformateur, immergé dans l'huile ou de type sec enrobé, dimensionné en kVA selon la puissance nécessaire au site ;",
              "les liaisons : câbles moyenne tension avec leurs extrémités entre cellules et transformateur, liaison basse tension entre transformateur et TGBT ;",
              "la mise à la terre : terre des masses du poste, terre du neutre basse tension selon le régime retenu, liaisons équipotentielles ;",
              "les équipements de sécurité et d'exploitation : verrouillages entre appareils, éclairage, schéma et consignes affichés, matériel de manœuvre et de protection individuelle ;",
              "la ventilation du local et, pour un transformateur à huile, un bac ou une fosse de rétention.",
            ],
          },
        ],
      },
      {
        id: "transformateur",
        title: "Choisir le transformateur",
        blocks: [
          {
            table: {
              caption: "Transformateur immergé ou sec",
              head: ["Critère", "Immergé dans l'huile", "Sec enrobé"],
              rows: [
                ["Installation", "Extérieur, poste dédié, local avec rétention d'huile", "Intérieur de bâtiment, proximité des locaux occupés"],
                ["Entretien", "Surveillance et analyse périodique de l'huile", "Dépoussiérage et contrôle des connexions"],
                ["Risque incendie", "Liquide combustible : rétention et éloignement à prévoir", "Pas de liquide, comportement au feu meilleur"],
              ],
            },
          },
          "La puissance se choisit dans les valeurs normalisées des transformateurs de distribution, avec une réserve pour les extensions. Les pertes à vide et en charge, la tension de court-circuit et le couplage sont vérifiés avec le bureau d'études : ils conditionnent les courants de court-circuit en aval et donc le choix des appareils du [TGBT](/guides/tgbt). Les transformateurs de puissance relèvent de la série de normes CEI 60076.",
        ],
      },
      {
        id: "raccordement",
        title: "Le raccordement au réseau de distribution",
        blocks: [
          "Au Maroc, la loi 83-21 a confié la distribution d'eau et d'électricité à des sociétés régionales multiservices (SRM), mises en place région par région depuis fin 2024 : elles remplacent les régies et les gestionnaires délégués et reprennent l'activité de distribution de l'ONEE, qui exploite le réseau de transport en haute et très haute tension. Le distributeur de la région fixe les conditions du raccordement en moyenne tension : point de raccordement, type de poste de livraison, équipements imposés, comptage, pièces du dossier.",
          "Dans les grandes lignes, le projet est présenté au distributeur, qui communique ses conditions techniques ; le poste est ensuite réalisé selon ses prescriptions, puis le distributeur raccorde le site et le met sous tension.",
          { note: "Les prescriptions techniques varient d'un distributeur à l'autre : elles sont demandées et appliquées dès l'étude, avant de commander les équipements." },
        ],
      },
      {
        id: "exploitation",
        title: "Exploitation, maintenance et mise à niveau",
        blocks: [
          "Un poste de transformation ne s'exploite pas comme un tableau basse tension : les manœuvres en moyenne tension sont réservées à du personnel habilité, avec consignation et matériel de sécurité adaptés. La maintenance périodique comprend en général l'inspection du local, le contrôle des connexions, la thermographie infrarouge, l'essai des protections et, pour un transformateur à huile, l'analyse de l'huile.",
          "Un poste ancien peut devenir insuffisant à la suite d'une extension, ou présenter des écarts relevés lors d'un contrôle. Le diagnostic et la remise à niveau suivent la démarche de notre page [mise en conformité électrique](/courant-fort/mise-en-conformite). Pour situer le poste dans l'ensemble du lot électricité, voir notre [guide CFO/CFA](/guides/cfo-cfa).",
        ],
      },
    ],
    faq: [
      {
        q: "À partir de quelle puissance faut-il un poste de transformation ?",
        a: "Le seuil est fixé par le distributeur de la région selon le réseau disponible. Estimer tôt la puissance du projet permet de savoir si le site sera raccordé en basse tension ou en moyenne tension.",
      },
      {
        q: "Quelle est la tension du réseau moyenne tension au Maroc ?",
        a: "La distribution en moyenne tension se fait en général en 22 kV. La tension exacte du point de raccordement est communiquée par le distributeur avec ses conditions techniques.",
      },
      {
        q: "Qui raccorde le poste au réseau public ?",
        a: "Le distributeur de la région. Le poste est réalisé selon ses prescriptions, puis le distributeur raccorde le site et le met sous tension.",
      },
      {
        q: "Transformateur à huile ou transformateur sec ?",
        a: "Le transformateur à huile convient aux postes dédiés et à l'extérieur, avec une rétention d'huile. Le transformateur sec enrobé s'installe plus facilement à l'intérieur d'un bâtiment, près des locaux occupés.",
      },
      {
        q: "Peut-on augmenter la puissance d'un poste existant ?",
        a: "Oui, après étude : puissance disponible au raccordement, capacité des cellules et des câbles, place dans le local, ventilation. Selon le cas, on remplace le transformateur, on en ajoute un, ou on crée un nouveau poste.",
      },
    ],
    related: ["/courant-fort/moyenne-tension", "/courant-fort/tgbt-distribution", "/guides/tgbt", "/courant-fort/mise-en-conformite"],
    published: "2026-12-14",
    updated: "2026-12-14",
  },
  {
    path: "/courant-fort/moyenne-tension",
    cocon: "courant-fort",
    kind: "prestation",
    name: "Cellules et réseaux moyenne tension",
    summary: "Cellules MT d'arrivée, de protection et de comptage, câbles et boucles moyenne tension, protections et sélectivité.",
    keyword: "cellule moyenne tension",
    audience: "Industriels, grands sites tertiaires, bureaux d'études et entreprises générales",
    serviceType: "Travaux de moyenne tension : cellules et réseaux MT",
    seo: {
      title: "Cellules et réseaux moyenne tension (MT)",
      description:
        "Travaux de moyenne tension au Maroc : cellules MT d'arrivée, de protection et de comptage, câbles et boucles MT des grands sites, protections et sélectivité.",
    },
    h1: "Cellules et réseaux moyenne tension",
    lead:
      "La moyenne tension (HTA) couvre les tensions de 1 à 50 kV ; au Maroc, les réseaux de distribution fonctionnent en général en 22 kV. Lyrtech réalise les installations moyenne tension des sites raccordés à ces réseaux : tableaux de cellules MT, câbles et boucles internes qui desservent plusieurs postes de transformation, protections et mise en service.",
    essentials: [
      "Cellules MT : arrivée, départ, protection, comptage, assemblées en tableau",
      "Réseau interne en antenne ou en boucle pour desservir plusieurs postes",
      "Protections réglées pour la sélectivité avec le réseau public et la basse tension",
      "Appareillage relevant de la série de normes CEI 62271",
    ],
    sections: [
      {
        id: "definition",
        title: "La moyenne tension dans un bâtiment",
        blocks: [
          "Dans la classification des tensions alternatives, la moyenne tension, appelée HTA, va de 1 000 V à 50 000 V. Elle se situe entre la basse tension des installations intérieures et la haute tension du réseau de transport (60 kV et plus au Maroc, exploité par l'ONEE). Les domaines de tension sont détaillés dans notre [guide CFO/CFA](/guides/cfo-cfa).",
          "Un site raccordé en moyenne tension dispose d'installations qui lui appartiennent entre le point de livraison et les transformateurs : c'est ce périmètre que traite cette page. L'abaissement en basse tension est décrit sur notre page [postes de transformation](/courant-fort/postes-de-transformation).",
        ],
      },
      {
        id: "cellules",
        title: "Les cellules moyenne tension",
        blocks: [
          "Une cellule est une unité d'appareillage sous enveloppe métallique, qui assure une fonction. Les cellules sont assemblées côte à côte en tableau, selon le schéma du poste. L'appareillage sous enveloppe métallique relève de la norme CEI 62271-200.",
          {
            table: {
              caption: "Fonctions courantes des cellules MT",
              head: ["Cellule", "Rôle"],
              rows: [
                ["Arrivée et départ", "Interrupteur qui raccorde le tableau au réseau ou à la boucle, avec sectionneur de mise à la terre"],
                ["Protection par disjoncteur", "Disjoncteur commandé par un relais de protection, pour les transformateurs de forte puissance ou les départs vers d'autres postes"],
                ["Protection par interrupteur-fusibles", "Combiné interrupteur et fusibles, solution courante pour protéger un transformateur de puissance modérée"],
                ["Comptage", "Transformateurs de courant et de tension pour le comptage en moyenne tension"],
                ["Remontée de barres et couplage", "Liaison entre deux parties de tableau, ou entre deux sources"],
              ],
            },
          },
          "Le choix porte aussi sur la technologie d'isolation et de coupure (dans l'air, sous gaz ou sous vide), l'indice de service, la tenue à l'arc interne et l'encombrement disponible dans le local.",
        ],
      },
      {
        id: "architecture",
        title: "Réseaux MT internes : antenne ou boucle",
        blocks: [
          "Sur un grand site (usine, zone logistique, campus, ensemble immobilier), un seul poste de livraison alimente plusieurs postes de transformation répartis au plus près des consommations. Le réseau moyenne tension qui les relie peut être organisé de deux façons :",
          {
            table: {
              caption: "Architectures de réseau MT interne",
              head: ["Architecture", "Principe", "Conséquence"],
              rows: [
                ["Antenne", "Chaque poste est alimenté par un câble unique depuis le poste de livraison", "Simple et économique, mais un défaut sur le câble prive le poste d'alimentation"],
                ["Boucle", "Les postes sont reliés en anneau ; chaque poste peut être alimenté par l'un ou l'autre côté", "Un tronçon en défaut est isolé et l'alimentation est rétablie par l'autre côté"],
              ],
            },
          },
          "Distribuer en moyenne tension sur un grand site réduit les sections de câbles et les chutes de tension par rapport à une distribution en basse tension depuis un poste unique. Les tableaux basse tension de chaque poste alimentent ensuite la distribution décrite sur notre page [TGBT et distribution](/courant-fort/tgbt-distribution).",
        ],
      },
      {
        id: "cables",
        title: "Câbles, extrémités et jonctions",
        blocks: [
          {
            list: [
              "câbles à isolant synthétique, choisis pour la tension du réseau, le courant de court-circuit et le mode de pose (enterré, en caniveau, sur chemin de câbles) ;",
              "tracé et profondeur des tranchées, grillage avertisseur, fourreaux aux traversées de voirie, chambres de tirage ;",
              "extrémités et jonctions réalisées selon les instructions du fabricant, dans un environnement propre et sec ;",
              "repérage des câbles le long du tracé.",
            ],
          },
        ],
      },
      {
        id: "protections",
        title: "Protections et sélectivité",
        blocks: [
          "Les relais de protection des cellules à disjoncteur détectent surintensités et défauts à la terre. Leurs réglages sont coordonnés à la fois avec la protection du réseau public, communiquée par le distributeur, et avec les protections basse tension en aval. L'objectif est le même qu'en basse tension : un défaut ne doit couper que la partie concernée de l'installation.",
          "Les courants de court-circuit calculés à chaque niveau fixent le pouvoir de coupure des appareils et la tenue des jeux de barres, en moyenne comme en basse tension. Ces notions sont expliquées côté basse tension dans notre [guide du TGBT](/guides/tgbt).",
        ],
      },
      {
        id: "execution",
        title: "Réalisation et mise en service",
        blocks: [
          "Les travaux de moyenne tension se préparent avec le distributeur, dont les conditions techniques s'imposent, et avec le bureau d'études du projet. Le génie civil des locaux et des tranchées se coordonne avec le gros œuvre, et la mise sous tension se fait avec le distributeur.",
          "Sur une installation existante, l'ajout d'un poste ou d'une cellule se prépare avec des coupures planifiées, comme pour nos travaux de [mise en conformité](/courant-fort/mise-en-conformite).",
        ],
      },
    ],
    faq: [
      {
        q: "Qu'est-ce qu'une cellule moyenne tension ?",
        a: "Une unité d'appareillage sous enveloppe métallique qui remplit une fonction : arrivée, départ, protection d'un transformateur, comptage. Les cellules s'assemblent en tableau selon le schéma du poste.",
      },
      {
        q: "Quelle différence entre moyenne tension et HTA ?",
        a: "Aucune : HTA est le nom normalisé du domaine de tension de 1 à 50 kV, couramment appelé moyenne tension.",
      },
      {
        q: "Faut-il une boucle moyenne tension sur un grand site ?",
        a: "Ce n'est pas obligatoire, mais une boucle permet de rétablir l'alimentation d'un poste par l'autre côté en cas de défaut sur un câble. Le choix se fait avec le maître d'ouvrage, selon l'exigence de continuité de service.",
      },
      {
        q: "Qui règle les protections moyenne tension ?",
        a: "Les réglages sont définis à partir des données du distributeur et du bureau d'études, puis appliqués avant la mise sous tension.",
      },
    ],
    related: ["/courant-fort/postes-de-transformation", "/courant-fort/electricite-industrielle-tertiaire", "/guides/cfo-cfa", "/courant-fort/tgbt-distribution"],
    published: "2026-12-14",
    updated: "2026-12-14",
  },
  {
    path: "/courant-fort/tgbt-distribution",
    cocon: "courant-fort",
    kind: "prestation",
    name: "TGBT et distribution",
    summary: "Conception, montage et raccordement du TGBT, des tableaux divisionnaires et de la distribution basse tension.",
    keyword: "tgbt électrique",
    audience: "Promoteurs, industriels, bureaux d'études et entreprises générales",
    serviceType: "Réalisation de TGBT et distribution électrique basse tension",
    seo: {
      title: "TGBT électrique et distribution basse tension",
      description:
        "Réalisation de TGBT, tableaux divisionnaires et distribution électrique basse tension : dimensionnement, sélectivité, montage, raccordement. Partout au Maroc.",
    },
    h1: "TGBT électrique et distribution basse tension",
    lead:
      "Le TGBT reçoit l'énergie à l'entrée du bâtiment et la répartit vers chaque tableau d'étage, de zone ou de machine. Lyrtech dimensionne, monte et raccorde le TGBT et la distribution qui en part, des colonnes montantes jusqu'aux tableaux divisionnaires.",
    essentials: [
      "Dimensionnement selon la puissance, les courants de court-circuit et la sélectivité recherchée",
      "Tableaux conçus avec une réserve de place et de puissance pour les extensions",
      "Distribution par câbles ou canalisations préfabriquées, sur chemins de câbles repérés",
      "Interventions planifiées sur les sites en activité",
    ],
    sections: [
      {
        id: "role",
        title: "Le rôle du TGBT dans l'installation",
        blocks: [
          "Le tableau général basse tension est le point de départ de toute l'installation intérieure. Il reçoit l'alimentation du distributeur ou du [poste de transformation](/courant-fort/postes-de-transformation) du site, protège la liaison qui le précède et distribue l'énergie vers les tableaux divisionnaires, les équipements techniques et les départs directs.",
          "Un TGBT bien conçu se reconnaît à trois choses : un défaut sur un départ ne coupe pas tout le bâtiment, chaque départ est identifiable sans ouvrir les gaines, et il reste de la place pour l'extension que personne n'avait prévue. Pour les notions de base (composition, formes, normes), consultez notre [guide complet du TGBT](/guides/tgbt).",
        ],
      },
      {
        id: "dimensionnement",
        title: "Les règles de dimensionnement d'un TGBT",
        blocks: [
          "Le choix des appareils d'un TGBT découle de quelques notions qui conditionnent la sécurité et la continuité de service.",
          {
            defs: [
              {
                term: "Puissance",
                text: "La puissance appelée par le bâtiment, avec une réserve pour les extensions, fixe le calibre de l'arrivée, du jeu de barres et des départs principaux.",
              },
              {
                term: "Courants de court-circuit",
                text: "Calculés à l'arrivée et à chaque tableau aval, ils déterminent le pouvoir de coupure des disjoncteurs et la tenue des jeux de barres.",
              },
              {
                term: "Sélectivité et filiation",
                text: "Les réglages des protections sont coordonnés pour que seule la protection la plus proche du défaut déclenche. La filiation, lorsqu'elle est retenue, s'appuie sur les tableaux de coordination du fabricant.",
              },
              {
                term: "Sections et chutes de tension",
                text: "Chaque câble est dimensionné selon son courant d'emploi, son mode de pose, le regroupement et la température, puis vérifié en chute de tension jusqu'au récepteur.",
              },
              {
                term: "Schéma des liaisons à la terre",
                text: "Le régime de neutre (TT, TN ou IT) imposé par le site conditionne le choix des protections différentielles et la coupure des défauts d'isolement.",
              },
            ],
          },
        ],
      },
      {
        id: "composition",
        title: "Ce que comprend un TGBT réalisé par Lyrtech",
        blocks: [
          "La composition dépend du bâtiment et du cahier des charges. Un TGBT de bâtiment tertiaire ou industriel comprend en général :",
          {
            list: [
              "un appareil d'arrivée (disjoncteur général ou interrupteur-sectionneur) et, le cas échéant, un inverseur de sources normal et secours vers un groupe électrogène ;",
              "un jeu de barres dimensionné pour le courant nominal et la tenue au court-circuit ;",
              "des départs protégés vers les tableaux divisionnaires, la climatisation, les ascenseurs, les pompes et les équipements techniques ;",
              "une protection contre les surtensions (parafoudre) adaptée à l'exposition du site ;",
              "une centrale de mesure ou des compteurs par usage, utiles pour le suivi des consommations ;",
              "un emplacement pour la compensation de l'énergie réactive lorsque l'installation le justifie ;",
              "un repérage gravé des départs et un schéma conforme à l'exécution, rangé dans le tableau.",
            ],
          },
          "Les tableaux divisionnaires suivent la même logique à l'échelle d'un étage, d'un plateau, d'un atelier ou d'une machine.",
        ],
      },
      {
        id: "distribution",
        title: "La distribution, du TGBT aux tableaux divisionnaires",
        blocks: [
          "La distribution transporte l'énergie du TGBT vers les tableaux d'étage ou de zone. Le choix du support dépend des puissances, des longueurs et de l'architecture du bâtiment.",
          {
            table: {
              caption: "Supports de distribution les plus courants",
              head: ["Support", "Usage typique", "Point d'attention"],
              rows: [
                ["Câbles sur chemins de câbles", "Distribution horizontale en faux plafond, locaux techniques, ateliers", "Taux de remplissage, regroupement et séparation des courants faibles"],
                ["Colonnes montantes en gaine technique", "Immeubles de bureaux et résidentiels collectifs", "Accessibilité, recoupement coupe-feu aux traversées de planchers"],
                ["Canalisations électriques préfabriquées", "Fortes intensités, ateliers et lignes de production évolutives", "Points de dérivation prévus pour les machines futures"],
                ["Conduits encastrés ou en apparent", "Distribution terminale, locaux sans faux plafond", "Rayon de courbure et tirage des câbles"],
              ],
            },
          },
          "Les chemins de câbles courant fort et courant faible sont séparés et repérés. Cette séparation, et la répartition des tâches entre les deux lots, sont détaillées dans notre [guide CFO/CFA](/guides/cfo-cfa).",
        ],
      },
      {
        id: "execution",
        title: "Travaux en site occupé",
        blocks: [
          "Sur un site en activité, le raccordement d'un nouveau TGBT ou le basculement des départs se prépare circuit par circuit, sur des créneaux de coupure convenus avec l'exploitant. Les mêmes principes s'appliquent à nos travaux d'[électricité industrielle et tertiaire](/courant-fort/electricite-industrielle-tertiaire).",
        ],
      },
      {
        id: "remplacement",
        title: "Remplacer ou compléter un TGBT existant",
        blocks: [
          "Un tableau ancien n'est pas forcément à remplacer. Le diagnostic porte sur l'état des appareils, leur pouvoir de coupure face au courant de court-circuit actuel, les échauffements, la place disponible et la qualité du repérage. Selon le résultat, nous complétons le tableau, nous le scindons ou nous le remplaçons. Cette démarche est décrite sur notre page [mise en conformité électrique](/courant-fort/mise-en-conformite).",
        ],
      },
    ],
    faq: [
      {
        q: "Quelle différence entre TGBT et tableau divisionnaire ?",
        a: "Le TGBT est le tableau principal, en tête de l'installation basse tension. Les tableaux divisionnaires sont alimentés par lui et desservent un étage, une zone ou un équipement. Ils suivent les mêmes règles de dimensionnement à leur échelle.",
      },
      {
        q: "Pouvez-vous réaliser le TGBT à partir des plans de notre bureau d'études ?",
        a: "Oui. Nous travaillons à partir du dossier du bureau d'études et lui posons nos questions techniques avant les travaux.",
      },
      {
        q: "Peut-on intégrer un groupe électrogène ?",
        a: "Oui. Le TGBT reçoit alors un inverseur de sources, manuel ou automatique, et les départs à secourir sont regroupés pour que le groupe n'alimente que les usages prioritaires.",
      },
      {
        q: "Faut-il prévoir une réserve ?",
        a: "Oui. Une réserve de place et de puissance dans le TGBT et les tableaux divisionnaires évite de remplacer un tableau à la première extension. Elle est fixée avec le maître d'ouvrage selon les projets du site.",
      },
      {
        q: "Comment se passe le raccordement sur un site en activité ?",
        a: "Le nouveau tableau est monté et essayé hors tension, puis les départs sont basculés un par un sur des créneaux convenus. Les coupures sont annoncées, courtes et limitées aux zones concernées.",
      },
    ],
    related: ["/guides/tgbt", "/courant-fort/postes-de-transformation", "/courant-fort/electricite-industrielle-tertiaire", "/courant-fort/mise-en-conformite", "/guides/cfo-cfa"],
    published: "2026-12-13",
    updated: "2026-12-14",
  },
  {
    path: "/courant-fort/electricite-industrielle-tertiaire",
    cocon: "courant-fort",
    kind: "prestation",
    name: "Électricité industrielle et tertiaire",
    summary: "Lot électricité des bureaux, commerces, ateliers, entrepôts et lignes de production.",
    keyword: "électricité industrielle",
    audience: "Industriels, promoteurs tertiaires, bureaux d'études et entreprises générales",
    serviceType: "Travaux d'électricité industrielle et tertiaire",
    seo: {
      title: "Électricité industrielle et tertiaire : travaux",
      description:
        "Travaux d'électricité industrielle et tertiaire : distribution, éclairage, prises de force, alimentation des machines et des équipements. Partout au Maroc.",
    },
    h1: "Électricité industrielle et tertiaire",
    lead:
      "Lyrtech réalise le lot électricité des bâtiments professionnels : plateaux de bureaux, commerces, hôtels, établissements recevant du public, ateliers, entrepôts et lignes de production. Nous prenons en charge la distribution, l'éclairage, les prises de courant et de force et l'alimentation des équipements, en neuf comme en site occupé.",
    essentials: [
      "Tertiaire : distribution par plateau, éclairage, prises de courant, alimentation de la climatisation et des équipements",
      "Industrie : alimentation des machines, prises de force, éclairage des grands volumes, canalisations évolutives",
      "Coordination avec les lots CVC, plomberie, courant faible et cloisonnement",
      "Interventions planifiées en site occupé pour préserver l'activité",
    ],
    sections: [
      {
        id: "tertiaire",
        title: "Électricité tertiaire : bureaux, commerces, hôtels",
        blocks: [
          "Dans un bâtiment tertiaire, l'électricité doit suivre l'aménagement. Les plateaux de bureaux sont recloisonnés, les commerces changent d'agencement, les hôtels rénovent par étage. L'installation est donc conçue pour être modifiée sans tout reprendre.",
          {
            list: [
              "Tableaux divisionnaires par étage ou par plateau, avec des départs séparés pour l'éclairage, les prises, la climatisation et les équipements informatiques ;",
              "distribution en faux plafond ou en plancher technique, prises en goulottes, en boîtes de sol ou en colonnettes selon l'aménagement ;",
              "éclairage des bureaux, des circulations, des sanitaires et des parkings, avec détection de présence là où elle réduit la consommation ;",
              "éclairage de sécurité des issues et des cheminements d'évacuation ;",
              "alimentation des unités de climatisation et de ventilation, des ascenseurs, des portes automatiques et des équipements de cuisine.",
            ],
          },
        ],
      },
      {
        id: "industrie",
        title: "Électricité industrielle : ateliers, entrepôts, production",
        blocks: [
          "Dans un site industriel, l'électricité est un outil de production. Une coupure non sélective, un câble sous-dimensionné ou une prise de force mal placée se mesurent en heures d'arrêt.",
          {
            list: [
              "alimentation des machines et des lignes de production depuis des départs dédiés, protégés et repérés ;",
              "prises de force et coffrets de chantier aux postes de travail et aux quais ;",
              "canalisations préfabriquées dans les ateliers appelés à évoluer, avec dérivations aux emplacements des machines ;",
              "éclairage des grands volumes et des zones de stockage, adapté à la hauteur et aux tâches ;",
              "alimentation des compresseurs, des pompes, des ponts roulants et des équipements de manutention ;",
              "mise à la terre des structures et liaisons équipotentielles des masses métalliques.",
            ],
          },
          "En amont, la qualité de la distribution dépend du TGBT et des tableaux principaux, traités sur notre page [TGBT et distribution](/courant-fort/tgbt-distribution), et, pour les sites raccordés en moyenne tension, du [poste de transformation](/courant-fort/postes-de-transformation) et du [réseau MT interne](/courant-fort/moyenne-tension) qui alimentent les ateliers.",
        ],
      },
      {
        id: "coordination",
        title: "Coordination avec les autres lots",
        blocks: [
          "Le lot électricité est en interface avec presque tous les autres : il alimente la climatisation, la plomberie (pompes, surpresseurs), les ascenseurs, les portails, le courant faible et la sécurité. Les points de raccordement, les puissances et les protections de chaque équipement sont arrêtés avec les autres entreprises avant l'exécution, pas découverts au moment du raccordement.",
          "Les réservations dans le gros œuvre, les trémies et les traversées de planchers sont transmises à temps. Les cheminements courant fort et courant faible sont séparés dès la synthèse : notre [guide CFO/CFA](/guides/cfo-cfa) détaille ce partage des lots.",
        ],
      },
      {
        id: "site-occupe",
        title: "Travaux en site occupé",
        blocks: [
          "Une grande partie des travaux d'électricité professionnelle se fait dans des bâtiments en activité. Nous préparons ces interventions comme un chantier à part entière :",
          {
            list: [
              "relevé de l'existant et identification des circuits avant toute intervention ;",
              "planning des coupures validé avec l'exploitant, travaux bruyants ou coupures sur des créneaux convenus ;",
              "alimentations provisoires pour les équipements qui ne peuvent pas s'arrêter ;",
              "zones de travail balisées et remise en ordre chaque jour.",
            ],
          },
        ],
      },
    ],
    faq: [
      {
        q: "Intervenez-vous sur tout le lot électricité ou sur une partie seulement ?",
        a: "Les deux. Nous pouvons réaliser le lot complet, ou une partie définie : un TGBT, la distribution d'un plateau, l'alimentation d'une nouvelle ligne de production, l'éclairage d'un entrepôt.",
      },
      {
        q: "Travaillez-vous sur plans de bureau d'études ?",
        a: "Oui. Nous travaillons à partir des pièces écrites et des plans. Lorsqu'il n'y a pas de bureau d'études, nous étudions le projet avec vous.",
      },
      {
        q: "Pouvez-vous alimenter une nouvelle machine dans un atelier existant ?",
        a: "Oui. Nous vérifions la puissance disponible au tableau, la protection amont et la section du câble, puis nous créons un départ dédié repéré, avec l'arrêt d'urgence et la coupure de proximité nécessaires.",
      },
      {
        q: "Prenez-vous aussi le courant faible ?",
        a: "Oui. Lyrtech réalise aussi le [courant faible](/metiers/courant-faible) : câblage informatique, vidéosurveillance, contrôle d'accès, interphonie. Un même intervenant simplifie les cheminements communs.",
      },
      {
        q: "Comment limitez-vous l'arrêt de l'activité ?",
        a: "En préparant les coupures : nouveaux circuits posés et essayés avant le basculement, coupures courtes sur des créneaux validés, alimentations provisoires pour les équipements critiques.",
      },
    ],
    related: ["/courant-fort/tgbt-distribution", "/courant-fort/moyenne-tension", "/courant-fort/mise-en-conformite", "/guides/cfo-cfa", "/guides/tgbt"],
    published: "2026-12-13",
    updated: "2026-12-14",
  },
  {
    path: "/courant-fort/mise-en-conformite",
    cocon: "courant-fort",
    kind: "prestation",
    name: "Mise en conformité électrique",
    summary: "Diagnostic d'une installation existante, traitement des écarts et remise à niveau des tableaux et des circuits.",
    keyword: "conformité installation électrique",
    audience: "Exploitants, gestionnaires de bâtiments, industriels et propriétaires",
    serviceType: "Mise en conformité d'installation électrique",
    seo: {
      title: "Mise en conformité d'une installation électrique",
      description:
        "Diagnostic et mise en conformité électrique des bâtiments professionnels : levée des réserves d'un bureau de contrôle, remise à niveau des tableaux.",
    },
    h1: "Mise en conformité d'une installation électrique",
    lead:
      "Une mise en conformité électrique commence par un diagnostic : ce qui est dangereux, ce qui n'est plus adapté et ce qui peut être conservé. Lyrtech traite ensuite les écarts par ordre de priorité, tableau par tableau, sans arrêter le bâtiment plus que nécessaire.",
    essentials: [
      "Diagnostic sur place : tableaux, protections, terre, câbles, repérage",
      "Traitement des observations d'un rapport de bureau de contrôle",
      "Priorité aux risques pour les personnes, puis à la continuité de service",
      "Travaux découpés par tableau et par circuit pour limiter les coupures",
    ],
    sections: [
      {
        id: "quand",
        title: "Quand faut-il mettre une installation en conformité ?",
        blocks: [
          "Plusieurs situations conduisent à reprendre une installation existante :",
          {
            list: [
              "un rapport de vérification d'un bureau de contrôle relève des observations à lever ;",
              "le bâtiment change d'usage, d'exploitant ou d'aménagement ;",
              "une extension (nouvelle machine, climatisation, étage) dépasse ce que le tableau peut accepter ;",
              "des défauts se répètent : déclenchements intempestifs, échauffements, odeurs, appareils qui chauffent ;",
              "l'installation est ancienne, mal repérée, et plus personne ne sait ce que protège chaque disjoncteur.",
            ],
          },
        ],
      },
      {
        id: "diagnostic",
        title: "Ce que vérifie le diagnostic",
        blocks: [
          {
            defs: [
              { term: "Protection des personnes", text: "Présence et fonctionnement des dispositifs différentiels, continuité des conducteurs de protection, valeur de la prise de terre, liaisons équipotentielles." },
              { term: "Tableaux", text: "État des appareils et des jeux de barres, serrages, échauffements, pouvoirs de coupure, accessibilité, protection contre les contacts directs, repérage." },
              { term: "Canalisations", text: "Sections adaptées aux protections, état des isolants, modes de pose, traversées de parois, séparation des courants faibles." },
              { term: "Matériels", text: "Indice de protection adapté aux locaux humides ou poussiéreux, prises et appareillages endommagés, éclairage de sécurité." },
              { term: "Documentation", text: "Existence et exactitude des schémas, cohérence entre le tableau et le terrain." },
            ],
          },
          "Lorsqu'il est utile, un relevé par thermographie infrarouge des tableaux en charge permet de localiser les connexions qui chauffent avant qu'elles ne cèdent. Sur un site raccordé en moyenne tension, le diagnostic s'étend au [poste de transformation](/courant-fort/postes-de-transformation) : état des cellules, du transformateur, des liaisons et de la mise à la terre.",
        ],
      },
      {
        id: "priorites",
        title: "Un plan de travaux par priorités",
        blocks: [
          "Le diagnostic aboutit à une liste d'écarts classés. Tout ne se traite pas en même temps, ni au même coût :",
          {
            table: {
              caption: "Exemple de hiérarchie des travaux",
              head: ["Priorité", "Nature des écarts", "Exemples"],
              rows: [
                ["1. Immédiate", "Risque direct pour les personnes", "Absence de différentiel, parties actives accessibles, masse non reliée à la terre"],
                ["2. Rapide", "Risque d'incendie ou de destruction", "Connexions qui chauffent, câble sous-protégé, appareil au pouvoir de coupure insuffisant"],
                ["3. Programmée", "Continuité de service et exploitation", "Absence de sélectivité, tableau saturé, repérage absent, schémas faux"],
              ],
            },
          },
          "Cette hiérarchie permet de lever d'abord les dangers, puis d'étaler le reste selon le budget et le planning d'exploitation.",
        ],
      },
      {
        id: "travaux",
        title: "Les travaux de remise à niveau",
        blocks: [
          {
            list: [
              "ajout ou remplacement de protections différentielles et de disjoncteurs ;",
              "reprise ou remplacement de tableaux, avec un nouveau repérage ;",
              "remplacement de câbles sous-dimensionnés ou dégradés ;",
              "amélioration de la prise de terre et des liaisons équipotentielles ;",
              "remplacement des matériels inadaptés aux locaux ;",
              "remise à jour des schémas.",
            ],
          },
          "Lorsque le tableau principal doit être remplacé, nous le traitons comme un nouveau TGBT : voir notre page [TGBT et distribution](/courant-fort/tgbt-distribution). Les notions utiles pour comprendre un tableau sont dans notre [guide du TGBT](/guides/tgbt).",
        ],
      },
    ],
    faq: [
      {
        q: "Faut-il refaire toute l'installation ?",
        a: "Rarement. Le diagnostic identifie ce qui doit être repris et ce qui peut être conservé. Les travaux sont ensuite hiérarchisés : dangers d'abord, continuité de service ensuite.",
      },
      {
        q: "Pouvez-vous lever les observations d'un rapport de contrôle ?",
        a: "Oui. Transmettez-nous le rapport : nous vérifions les observations sur place et proposons les travaux correspondants.",
      },
      {
        q: "Les travaux imposent-ils de couper tout le bâtiment ?",
        a: "Non. Les interventions sont découpées par tableau et par circuit, et les coupures sont planifiées avec vous sur des créneaux convenus.",
      },
      {
        q: "Une installation conforme hier l'est-elle encore aujourd'hui ?",
        a: "Pas forcément. Une extension, un changement d'usage ou le vieillissement des matériels peuvent la rendre inadaptée. Une vérification périodique permet de le savoir avant l'incident.",
      },
    ],
    related: ["/courant-fort/tgbt-distribution", "/courant-fort/postes-de-transformation", "/courant-fort/electricite-industrielle-tertiaire", "/guides/tgbt"],
    published: "2026-12-13",
    updated: "2026-12-14",
  },
  {
    path: "/guides/cfo-cfa",
    cocon: "courant-fort",
    kind: "guide",
    name: "Guide CFO/CFA",
    summary: "Courants forts et courants faibles : définitions, contenu de chaque lot, interfaces et documents.",
    keyword: "cfo cfa",
    audience: "Maîtres d'ouvrage, bureaux d'études, architectes et entreprises",
    seo: {
      title: "CFO CFA : courants forts et faibles, le guide",
      description:
        "CFO et CFA : définitions, ce que contient chaque lot, domaines de tension, interfaces entre lots et pièces du marché. Guide pour maîtres d'ouvrage.",
    },
    h1: "CFO et CFA : comprendre les lots courants forts et courants faibles",
    lead:
      "CFO désigne les courants forts, qui transportent l'énergie (TGBT, distribution, éclairage, prises), et CFA les courants faibles, qui transportent l'information (réseau informatique, vidéosurveillance, contrôle d'accès, interphonie, sécurité). Ce guide explique ce que contient chaque lot, où se situent leurs interfaces et comment les décrire dans un dossier de consultation.",
    essentials: [
      "CFO : produire, distribuer et protéger l'énergie électrique du bâtiment",
      "CFA : transporter des signaux et des données pour communiquer, surveiller et contrôler",
      "Les deux lots partagent les cheminements, les locaux techniques et des interfaces : à définir dès la conception",
      "Un même intervenant pour CFO et CFA réduit les zones grises entre lots",
    ],
    sections: [
      {
        id: "definitions",
        title: "Définitions : courants forts et courants faibles",
        blocks: [
          "Dans le bâtiment, on distingue les installations selon ce qu'elles transportent plutôt que selon la seule tension.",
          {
            defs: [
              {
                term: "Courants forts (CFO)",
                text: "Installations qui transportent de l'énergie pour faire fonctionner des récepteurs : éclairage, prises, moteurs, climatisation. Elles fonctionnent en basse tension (230/400 V ou 220/380 V selon les réseaux) et, en amont des sites raccordés au réseau de distribution, en moyenne tension, en général 22 kV au Maroc.",
              },
              {
                term: "Courants faibles (CFA)",
                text: "Installations qui transportent des signaux et des données : réseau informatique, téléphonie, vidéosurveillance, contrôle d'accès, interphonie, alarme, sonorisation, télévision. Elles fonctionnent en très basse tension et consomment peu, mais leur bon fonctionnement dépend de l'alimentation fournie par le lot courant fort.",
              },
            ],
          },
          "Les sigles CFO et CFA viennent des pièces écrites des marchés de bâtiment, où ils nomment les lots. On rencontre aussi « lot électricité courants forts » et « lot courants faibles », ou un lot unique « électricité CFO/CFA ».",
        ],
      },
      {
        id: "tensions",
        title: "Les domaines de tension",
        blocks: [
          "Les normes d'installation, dont la norme internationale CEI 60364, classent les tensions en domaines. Les valeurs ci-dessous concernent le courant alternatif.",
          {
            table: {
              caption: "Domaines de tension en courant alternatif",
              head: ["Domaine", "Tension", "Exemples dans le bâtiment"],
              rows: [
                ["Très basse tension (TBT)", "Jusqu'à 50 V", "Réseaux courant faible, alimentation des caméras par PoE, bus domotiques, sécurité"],
                ["Basse tension (BT)", "De 50 V à 1 000 V", "TGBT, distribution, éclairage, prises, moteurs (230 / 400 V)"],
                ["Haute tension A (HTA, dite moyenne tension)", "De 1 000 V à 50 000 V", "Réseau de distribution, en général 22 kV au Maroc ; [cellules MT](/courant-fort/moyenne-tension) et [postes de transformation](/courant-fort/postes-de-transformation)"],
              ],
            },
          },
        ],
      },
      {
        id: "contenu",
        title: "Ce que contient chaque lot",
        blocks: [
          { h3: "Lot courants forts (CFO)" },
          {
            list: [
              "poste de livraison et [poste de transformation MT/BT](/courant-fort/postes-de-transformation) lorsque le site est raccordé en moyenne tension ;",
              "TGBT et tableaux divisionnaires (voir notre [guide du TGBT](/guides/tgbt)) ;",
              "colonnes montantes, chemins de câbles et distribution ;",
              "éclairage normal, éclairage extérieur et éclairage de sécurité ;",
              "prises de courant et prises de force ;",
              "alimentation des équipements des autres lots : climatisation, ventilation, pompes, ascenseurs, portails ;",
              "groupe électrogène, onduleurs centraux et inverseurs de sources lorsqu'ils sont prévus ;",
              "mise à la terre, liaisons équipotentielles et parafoudres.",
            ],
          },
          { h3: "Lot courants faibles (CFA)" },
          {
            list: [
              "câblage informatique structuré, baies de brassage, fibre optique et Wi-Fi ;",
              "téléphonie et réception de télévision ;",
              "vidéosurveillance, contrôle d'accès, interphonie et alarme anti-intrusion ;",
              "sonorisation et, selon les projets, audiovisuel des salles ;",
              "détection incendie lorsqu'elle n'est pas confiée à un lot spécifique ;",
              "gestion technique du bâtiment (GTB) lorsqu'elle est rattachée à ce lot.",
            ],
          },
          { note: "La répartition varie d'un projet à l'autre : la GTB, la détection incendie ou l'audiovisuel peuvent faire l'objet de lots séparés. Le dossier de consultation doit le dire explicitement." },
        ],
      },
      {
        id: "interfaces",
        title: "Les interfaces entre CFO et CFA",
        blocks: [
          "Les litiges de chantier naissent rarement au cœur d'un lot ; ils naissent à la frontière entre deux lots. Entre courants forts et courants faibles, les interfaces à préciser sont toujours les mêmes :",
          {
            defs: [
              { term: "Alimentation des équipements CFA", text: "Qui fournit le départ protégé de la baie informatique, de la centrale d'alarme, des platines d'interphonie ? En général le lot CFO, jusqu'à un point défini." },
              { term: "Cheminements", text: "Chemins de câbles séparés ou cloisonnés, distances entre câbles d'énergie et câbles de données, traversées de planchers : qui fournit, qui pose ?" },
              { term: "Locaux techniques", text: "Local TGBT, local informatique, gaines techniques : dimensions, ventilation, éclairage et prises de service." },
              { term: "Onduleurs et secours", text: "Quels équipements de sûreté et de réseau doivent rester alimentés pendant une coupure, et par quel moyen." },
              { term: "Asservissements", text: "Déverrouillage des portes en cas d'alarme incendie, coupure de la ventilation, commandes d'éclairage par la GTB : signaux échangés et responsabilités." },
            ],
          },
          "Confier les deux lots à un même intervenant réduit ces zones grises. C'est le choix que proposent les entreprises qui, comme Lyrtech, réalisent à la fois le [courant fort](/metiers/courant-fort) et le [courant faible](/metiers/courant-faible).",
        ],
      },
      {
        id: "pieces",
        title: "Les pièces d'un dossier CFO/CFA",
        blocks: [
          "Dans un marché de bâtiment au Maroc, le lot électricité est décrit par des pièces écrites et graphiques. Leur précision conditionne la qualité des offres reçues et des travaux.",
          {
            list: [
              "le cahier des prescriptions spéciales (CPS) ou le cahier des clauses techniques particulières (CCTP), qui décrit les exigences et la frontière entre lots ;",
              "le bordereau des prix et le détail estimatif (BPDE) ou la décomposition du prix global et forfaitaire (DPGF), qui liste les ouvrages et les quantités ;",
              "les plans d'implantation par niveau, les synoptiques de distribution courant fort et courant faible, les schémas des tableaux.",
            ],
          },
        ],
      },
      {
        id: "verifications",
        title: "Vérifications avant mise en service",
        blocks: [
          "Chaque lot est vérifié avant la mise en service : mesures électriques pour le courant fort, tests du câblage et essais de fonctionnement des systèmes pour le courant faible. Pour le câblage informatique, voir notre page [câblage informatique](/courant-faible/cablage-informatique).",
        ],
      },
    ],
    faq: [
      {
        q: "Que signifient CFO et CFA ?",
        a: "CFO signifie courants forts : l'énergie électrique du bâtiment. CFA signifie courants faibles : les réseaux qui transportent de l'information (données, image, son, signaux de sécurité).",
      },
      {
        q: "La détection incendie fait-elle partie du lot CFA ?",
        a: "Cela dépend du projet. Elle est parfois intégrée au lot courants faibles, parfois traitée dans un lot sécurité incendie séparé. Le dossier de consultation doit trancher.",
      },
      {
        q: "Faut-il séparer les chemins de câbles courant fort et courant faible ?",
        a: "Oui. Les câbles d'énergie perturbent les signaux s'ils cheminent trop près des câbles de données. On utilise des chemins séparés ou cloisonnés, et on croise les câbles à angle droit.",
      },
      {
        q: "Vaut-il mieux confier CFO et CFA à une seule entreprise ?",
        a: "Ce n'est pas obligatoire, mais cela réduit les interfaces à coordonner : alimentations, cheminements, locaux techniques et asservissements sont traités par la même équipe.",
      },
    ],
    related: ["/guides/tgbt", "/courant-fort/postes-de-transformation", "/courant-fort/tgbt-distribution", "/courant-fort/electricite-industrielle-tertiaire"],
    published: "2026-12-13",
    updated: "2026-12-14",
  },
  {
    path: "/guides/tgbt",
    cocon: "courant-fort",
    kind: "guide",
    name: "Guide du TGBT",
    summary: "Le tableau général basse tension : rôle, composition, formes, dimensionnement, local et maintenance.",
    keyword: "tgbt",
    audience: "Maîtres d'ouvrage, exploitants, bureaux d'études et architectes",
    seo: {
      title: "TGBT : définition, composition et dimensionnement",
      description:
        "Le TGBT expliqué : rôle du tableau général basse tension, composition, formes de séparation, normes, dimensionnement, local technique et maintenance.",
    },
    h1: "TGBT : le tableau général basse tension expliqué",
    lead:
      "Le TGBT (tableau général basse tension) est le tableau principal d'une installation électrique : il reçoit l'énergie du réseau ou du transformateur et la répartit, en la protégeant, vers tous les circuits du bâtiment. Ce guide décrit sa composition, les règles de sa conception et ce qu'il faut vérifier pour l'exploiter.",
    essentials: [
      "Le TGBT est la tête de l'installation basse tension, en aval du comptage ou du transformateur",
      "Il est conçu selon la série de normes CEI 61439 sur les ensembles d'appareillage",
      "Son dimensionnement repose sur le bilan de puissance, les courants de court-circuit et la sélectivité",
      "Un TGBT s'entretient : contrôle visuel, serrages, thermographie, essais des protections",
    ],
    sections: [
      {
        id: "definition",
        title: "Qu'est-ce qu'un TGBT ?",
        blocks: [
          "Dans une maison, un seul tableau suffit. Dans un immeuble, un bâtiment tertiaire ou un site industriel, l'installation est organisée en arborescence : un tableau général en tête, des tableaux divisionnaires par étage, par zone ou par équipement, puis les circuits terminaux.",
          "Le TGBT est ce tableau de tête. Il se trouve dans un local technique, en aval du point de livraison du distributeur ou, sur les sites alimentés en moyenne tension, du transformateur du [poste MT/BT](/courant-fort/postes-de-transformation). Tout le bâtiment en dépend : sa conception conditionne la sécurité, la continuité de service et la capacité d'évolution.",
        ],
      },
      {
        id: "composition",
        title: "La composition d'un TGBT",
        blocks: [
          {
            defs: [
              { term: "Arrivée", text: "Disjoncteur général ou interrupteur-sectionneur qui reçoit l'alimentation et permet d'isoler tout le tableau." },
              { term: "Jeu de barres", text: "Conducteurs en cuivre ou en aluminium qui distribuent le courant aux départs, dimensionnés pour le courant nominal et la tenue au court-circuit." },
              { term: "Départs", text: "Disjoncteurs ou ensembles interrupteurs-fusibles qui protègent chaque liaison vers les tableaux divisionnaires et les gros récepteurs." },
              { term: "Inverseur de sources", text: "Bascule l'alimentation de tout ou partie du tableau entre le réseau normal et une source de secours, en général un groupe électrogène." },
              { term: "Mesure et comptage", text: "Centrale de mesure ou compteurs par départ, pour suivre puissances, consommations et qualité de l'énergie." },
              { term: "Protection contre les surtensions", text: "Parafoudre coordonné avec ceux des tableaux aval, selon l'exposition du bâtiment." },
              { term: "Compensation d'énergie réactive", text: "Batterie de condensateurs, intégrée ou dans une armoire voisine, lorsque les charges inductives le justifient." },
            ],
          },
        ],
      },
      {
        id: "normes",
        title: "Normes et formes de séparation",
        blocks: [
          "Un TGBT est un « ensemble d'appareillage à basse tension » au sens de la série de normes CEI 61439 (la partie 2 traite des ensembles de puissance). Ces normes définissent les vérifications de conception et les essais individuels que doit subir chaque tableau : échauffement, tenue au court-circuit, distances d'isolement, propriétés diélectriques.",
          "Elles définissent aussi les formes de séparation internes, qui conditionnent ce que l'on peut faire tableau sous tension :",
          {
            table: {
              caption: "Formes de séparation internes (CEI 61439-2)",
              head: ["Forme", "Principe", "Conséquence pour l'exploitation"],
              rows: [
                ["Forme 1", "Aucune séparation interne", "Intervention sur un départ : tableau hors tension en pratique"],
                ["Forme 2", "Jeux de barres séparés des unités fonctionnelles", "Protection contre le contact avec les barres lors d'une intervention"],
                ["Forme 3", "Barres séparées et unités fonctionnelles séparées entre elles", "Intervention sur un départ sans exposer les autres"],
                ["Forme 4", "Comme la forme 3, avec bornes de sortie séparées", "Raccordement d'un câble de départ sans exposer les voisins"],
              ],
            },
          },
          "Les règles d'installation à l'intérieur du bâtiment relèvent, elles, de la norme CEI 60364 et des prescriptions du cahier des charges.",
        ],
      },
      {
        id: "dimensionnement",
        title: "Comment se dimensionne un TGBT",
        blocks: [
          {
            ol: [
              "Bilan de puissance : puissances installées, coefficients d'utilisation et de simultanéité, puissance appelée, réserve pour l'avenir.",
              "Courant nominal de l'arrivée et du jeu de barres, déduit du bilan.",
              "Courant de court-circuit présumé au point d'installation, qui fixe le pouvoir de coupure des appareils et la tenue du tableau.",
              "Sélectivité entre l'arrivée, les départs et les protections aval, pour qu'un défaut ne coupe que le circuit concerné.",
              "Schéma des liaisons à la terre (TT, TN ou IT), qui détermine les protections contre les défauts d'isolement.",
              "Choix de la forme de séparation, de l'indice de protection et de la disposition, selon l'exploitation et le local.",
            ],
          },
          "Ces étapes sont détaillées, côté réalisation, sur notre page [TGBT et distribution](/courant-fort/tgbt-distribution).",
        ],
      },
      {
        id: "local",
        title: "Le local TGBT",
        blocks: [
          "Le local qui accueille le TGBT est souvent sous-dimensionné dans les plans. Quelques règles simples évitent les mauvaises surprises :",
          {
            list: [
              "un dégagement suffisant devant le tableau pour ouvrir les portes et manœuvrer les appareils ;",
              "un accès réservé au personnel autorisé ;",
              "une ventilation adaptée à la chaleur dissipée par les appareils ;",
              "aucune canalisation d'eau au-dessus du tableau ;",
              "un éclairage de sécurité et une prise de service ;",
              "de la place pour l'extension du tableau.",
            ],
          },
        ],
      },
      {
        id: "maintenance",
        title: "Exploitation et maintenance",
        blocks: [
          "Un TGBT vieillit : les connexions se desserrent sous l'effet des cycles thermiques, la poussière s'accumule, les extensions successives le saturent. Une maintenance périodique comprend en général :",
          {
            list: [
              "une inspection visuelle et un dépoussiérage hors tension ;",
              "le contrôle des serrages au couple ;",
              "une thermographie infrarouge en charge pour repérer les points chauds ;",
              "l'essai des protections différentielles et des inverseurs de sources ;",
              "la mise à jour du repérage et des schémas après chaque modification.",
            ],
          },
          "Lorsqu'un tableau présente des écarts, la démarche de reprise est décrite sur notre page [mise en conformité électrique](/courant-fort/mise-en-conformite).",
        ],
      },
    ],
    faq: [
      {
        q: "Que veut dire TGBT ?",
        a: "Tableau général basse tension : le tableau principal de l'installation électrique d'un bâtiment, qui alimente et protège tous les tableaux et circuits situés en aval.",
      },
      {
        q: "Quelle est la différence entre un TGBT et un tableau divisionnaire ?",
        a: "Le TGBT est en tête de l'installation ; les tableaux divisionnaires sont alimentés par lui et desservent une partie du bâtiment (étage, zone, machine).",
      },
      {
        q: "Où placer le TGBT ?",
        a: "Dans un local technique dédié, au plus près de l'arrivée d'énergie, accessible au seul personnel autorisé, ventilé, et à l'écart des canalisations d'eau.",
      },
      {
        q: "Qu'est-ce que la sélectivité ?",
        a: "C'est la coordination des protections : en cas de défaut, seule la protection située immédiatement en amont déclenche, et le reste de l'installation reste alimenté.",
      },
      {
        q: "Un TGBT a-t-il besoin d'entretien ?",
        a: "Oui. Les serrages, la propreté, les échauffements et le fonctionnement des protections se vérifient périodiquement. La thermographie infrarouge permet de détecter une connexion défaillante avant la panne.",
      },
    ],
    related: ["/courant-fort/tgbt-distribution", "/courant-fort/postes-de-transformation", "/guides/cfo-cfa", "/courant-fort/mise-en-conformite"],
    published: "2026-12-13",
    updated: "2026-12-14",
  },
];
